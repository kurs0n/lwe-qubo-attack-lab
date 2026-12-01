import { QUBO } from "../qubo/converter";
import { resolveSeed, SeededRandom } from "../random/seeded-random";
import { flipCoefficients } from "./annealing-schedule";
import {
  buildSolverResult,
  checkCancellation,
  createProgressContext,
  hammingDistance,
  now,
  TraceCollector,
  validateBinaryVector,
  validatePositiveInteger,
  validateTrueSecret,
  type TraceEvent,
} from "./common";
import type {
  SolverProgressContext,
  SolverResult,
  SolverRuntimeOptions,
} from "./types";

/** Parameters of the tabu search algorithm. */
export interface TabuSearchParameters {
  /**
   * Number of moves per read; one move = choosing and applying the best
   * non-tabu single-bit flip across all variables (default 1000).
   */
  readonly numIterations?: number;
  /**
   * How many subsequent moves a flipped variable is forbidden from being
   * flipped again (default: `floor(sqrt(n))`).
   */
  readonly tenure?: number;
}

export interface TabuSearchOptions
  extends SolverRuntimeOptions,
    TabuSearchParameters {
  /** Independent restarts from random states (default 1). */
  readonly numReads?: number;
}

export interface TabuMovesOptions extends TabuSearchParameters {
  /** Run seed. With the same seed, moves match the solver's first read exactly. */
  readonly seed: number;
  /** Starting state; defaults to the same random state the solver would use. */
  readonly initialState?: readonly number[];
}

/**
 * One tabu-search move, as seen by a learner stepping through a read.
 * `move = 0` is the starting state before any move (move fields are null).
 */
export interface TabuMove {
  readonly move: number;
  /** Bit flipped by this move. */
  readonly variable: number | null;
  /** Energy change of the chosen flip. */
  readonly deltaE: number | null;
  /** Energy change of flipping each bit, evaluated before the move. */
  readonly candidates: readonly number[] | null;
  /** Bits that were forbidden when this move was chosen. */
  readonly tabu: readonly number[];
  /** Whether a forbidden flip was taken because it reached a new best energy. */
  readonly aspiration: boolean;
  /** State after the move. */
  readonly state: readonly number[];
  /** QUBO energy (including offset) after the move. */
  readonly energy: number;
  /** Lowest energy seen so far. */
  readonly bestEnergy: number;
}

/** Outcome of one independent read. */
export interface TabuSample {
  readonly read: number;
  /** State at the end of the read. */
  readonly state: readonly number[];
  readonly energy: number;
  /** Lowest-energy state visited during the read (may beat `state`). */
  readonly bestSeenState: readonly number[];
  readonly bestSeenEnergy: number;
  readonly isCorrect: boolean | null;
  readonly hammingDistance: number | null;
}

export interface TabuSearchResult extends SolverResult {
  /** One entry per read, sorted by final energy (ties by read index). */
  readonly samples: readonly TabuSample[];
}

function resolveTabuTenure(n: number, tenure?: number): number {
  if (tenure === undefined) {
    return Math.max(1, Math.floor(Math.sqrt(n)));
  }
  return tenure;
}

function randomState(random: SeededRandom, size: number): number[] {
  return Array.from({ length: size }, () => random.bit());
}

/** Independent, deterministic random stream for each read of a run. */
function readRandom(seed: number, read: number): SeededRandom {
  const mixed = (seed + Math.imul(read, 0x9e37_79b9)) >>> 0;
  return new SeededRandom(new SeededRandom(mixed).nextUint32());
}

/** One move, with a *live* reference to the mutable state (internal). */
interface RawTabuMove {
  readonly move: number;
  readonly variable: number;
  readonly deltaE: number;
  readonly candidates: readonly number[];
  readonly tabu: readonly number[];
  readonly aspiration: boolean;
  /** Bits forbidden for the next move. */
  readonly nextTabu: readonly number[];
  readonly state: readonly number[];
  readonly energy: number;
  readonly bestEnergy: number;
}

/**
 * Searches one read. Every move evaluates all single-bit flips and applies the
 * best non-tabu one; the flipped bit is then forbidden for `tenure` moves.
 * A forbidden flip is still taken when it would beat `bestEnergy`, the lowest
 * energy seen so far (aspiration).
 *
 * `field[i] = Σ_{j≠i} W_ij · x_j` is kept up to date after every flip, so
 * computing `ΔE_i = (1 − 2x_i) · (Q_ii + field[i])` is O(1).
 */
function* runRead(
  qubo: QUBO,
  tenure: number,
  numIterations: number,
  initial: readonly number[],
  initialBest: number,
): Generator<RawTabuMove, void, undefined> {
  const n = qubo.size;
  const { diagonal, coupling } = flipCoefficients(qubo);
  const state = [...initial];
  const field = Array.from({ length: n }, (_, i) =>
    state.reduce((sum, bit, j) => sum + (coupling[i]?.[j] ?? 0) * bit, 0),
  );
  let energy = qubo.energy(initial);
  let bestEnergy = Math.min(initialBest, energy);

  // tabuExpiry[v] = last move at which variable v is still forbidden.
  const tabuExpiry = new Array<number>(n).fill(0);

  for (let move = 1; move <= numIterations; move += 1) {
    const candidates = state.map(
      (bit, v) => (1 - 2 * bit) * ((diagonal[v] ?? 0) + (field[v] ?? 0)),
    );
    const tabu = candidates.flatMap((_, v) => ((tabuExpiry[v] ?? 0) >= move ? [v] : []));

    // Best admissible flip, and the best tabu flip that would beat the best energy.
    let bestVar = -1;
    let bestTabuVar = -1;
    candidates.forEach((deltaE, v) => {
      if (!tabu.includes(v)) {
        if (bestVar === -1 || deltaE < candidates[bestVar]!) {
          bestVar = v;
        }
      } else if (
        energy + deltaE < bestEnergy &&
        (bestTabuVar === -1 || deltaE < candidates[bestTabuVar]!)
      ) {
        bestTabuVar = v;
      }
    });

    const aspiration = bestTabuVar !== -1;
    let variable = aspiration ? bestTabuVar : bestVar;
    if (variable === -1) {
      // Entire neighbourhood is tabu and no aspiration — pick the
      // least-harmful tabu move to avoid stalling.
      candidates.forEach((deltaE, v) => {
        if (variable === -1 || deltaE < candidates[variable]!) {
          variable = v;
        }
      });
      if (variable === -1) {
        return; // Degenerate QUBO with no variables.
      }
    }

    const deltaE = candidates[variable]!;
    const direction = 1 - 2 * (state[variable] ?? 0);
    state[variable] = 1 - (state[variable] ?? 0);
    energy += deltaE;
    for (let j = 0; j < n; j += 1) {
      field[j] = (field[j] ?? 0) + (coupling[j]?.[variable] ?? 0) * direction;
    }
    tabuExpiry[variable] = move + tenure;
    bestEnergy = Math.min(bestEnergy, energy);

    yield {
      move,
      variable,
      deltaE,
      candidates,
      tabu,
      aspiration,
      nextTabu: tabuExpiry.flatMap((expiry, v) => (expiry > move ? [v] : [])),
      state,
      energy,
      bestEnergy,
    };
  }
}

/**
 * Lazily replays every move of the first tabu-search read.
 *
 * Intended for step-by-step explanations on small instances: each yielded
 * {@link TabuMove} carries the energy change of every candidate flip, the
 * bits that were tabu, whether aspiration overrode them, and the resulting
 * state. The first value (`move = 0`) is the starting state. With the same
 * `seed` and parameters, the moves are identical to the first read of
 * {@link TabuSearchSolver.solve}.
 *
 * Parameters are validated eagerly, before the first `next()` call.
 */
export function tabuMoves(
  qubo: QUBO,
  options: TabuMovesOptions,
): Generator<TabuMove, void, undefined> {
  const numIterations = options.numIterations ?? 1000;
  validatePositiveInteger(numIterations, "numIterations");
  if (options.tenure !== undefined) {
    validatePositiveInteger(options.tenure, "tenure");
  }
  const tenure = resolveTabuTenure(qubo.size, options.tenure);
  const random = readRandom(resolveSeed(options.seed), 0);
  const initial =
    options.initialState === undefined
      ? randomState(random, qubo.size)
      : [...validateBinaryVector(options.initialState, qubo.size, "initialState")];

  function* generate(): Generator<TabuMove, void, undefined> {
    const initialEnergy = qubo.energy(initial);
    yield Object.freeze({
      move: 0,
      variable: null,
      deltaE: null,
      candidates: null,
      tabu: Object.freeze([]),
      aspiration: false,
      state: Object.freeze([...initial]),
      energy: initialEnergy,
      bestEnergy: initialEnergy,
    });
    for (const raw of runRead(qubo, tenure, numIterations, initial, initialEnergy)) {
      yield Object.freeze({
        move: raw.move,
        variable: raw.variable,
        deltaE: raw.deltaE,
        candidates: Object.freeze(raw.candidates),
        tabu: Object.freeze(raw.tabu),
        aspiration: raw.aspiration,
        state: Object.freeze([...raw.state]),
        energy: raw.energy,
        bestEnergy: raw.bestEnergy,
      });
    }
  }

  return generate();
}

/**
 * Tabu search for QUBO problems.
 *
 * Each of `numReads` independent reads starts from a random binary state.
 * At every step, all single-bit flips are evaluated and the best non-tabu
 * one is selected. A flipped variable is added to the tabu list for `tenure`
 * subsequent steps. An aspiration criterion overrides the tabu restriction
 * when accepting a move would produce a new global best energy.
 *
 * The reported `solution` is the lowest-energy state seen across reads.
 * Results are reproducible for a given seed.
 */
export class TabuSearchSolver {
  async solve(
    qubo: QUBO,
    options: TabuSearchOptions = {},
  ): Promise<TabuSearchResult> {
    const numReads = options.numReads ?? 1;
    validatePositiveInteger(numReads, "numReads");
    const numIterations = options.numIterations ?? 1000;
    validatePositiveInteger(numIterations, "numIterations");
    if (options.tenure !== undefined) {
      validatePositiveInteger(options.tenure, "tenure");
    }
    const tenure = resolveTabuTenure(qubo.size, options.tenure);
    const seed = resolveSeed(options.seed);
    const trueSecret = validateTrueSecret(qubo, options.trueSecret);

    const totalIterations = numReads * numIterations;
    if (!Number.isSafeInteger(totalIterations)) {
      throw new RangeError("tabu search run length exceeds the safe integer range");
    }
    const context: SolverProgressContext = {
      ...options,
      totalIterations,
    };
    const progress = createProgressContext(context);
    const yieldEvery = options.yieldEvery ?? 256;
    // Trace: each read has numIterations + 1 entries (initial state + one per move).
    const trace = new TraceCollector(
      numReads * (numIterations + 1),
      options.traceLimit ?? 2048,
      options.onStep,
    );
    const started = now();

    let globalBest = Number.POSITIVE_INFINITY;
    let completed = 0;
    const samples: TabuSample[] = [];

    for (let read = 0; read < numReads; read += 1) {
      checkCancellation(context);
      const random = readRandom(seed, read);
      const initial = randomState(random, qubo.size);
      const initialEnergy = qubo.energy(initial);
      let state: readonly number[] = initial;
      let bestSeenState: readonly number[] = [...initial];
      let bestSeenEnergy = initialEnergy;

      // iterBase makes iteration numbers globally unique across reads.
      const iterBase = read * (numIterations + 1);

      if (initialEnergy < globalBest) {
        globalBest = initialEnergy;
      }

      // Record the initial state of this read.
      trace.record(
        {
          iter: iterBase,
          state: [...initial],
          energy: initialEnergy,
          bestEnergy: globalBest,
          flipped: null,
          deltaE: null,
          temperature: null,
          accepted: null,
          tabu: [],
          read,
        },
        read === 0 ? "initial" : "read-start",
      );

      for (const move of runRead(qubo, tenure, numIterations, initial, globalBest)) {
        state = move.state;
        if (move.energy < bestSeenEnergy) {
          bestSeenEnergy = move.energy;
          bestSeenState = [...move.state];
        }
        const improved = move.energy < globalBest;
        globalBest = move.bestEnergy;

        completed += 1;
        const isLast = move.move === numIterations;
        const event: TraceEvent | undefined = isLast
          ? read === numReads - 1
            ? "final"
            : "read-end"
          : improved
            ? "best"
            : undefined;

        trace.record(
          {
            iter: iterBase + move.move,
            state: [...move.state],
            energy: move.energy,
            bestEnergy: globalBest,
            flipped: move.variable,
            deltaE: move.deltaE,
            temperature: null,
            accepted: true,
            tabu: move.nextTabu,
            read,
          },
          event,
        );

        if (completed % yieldEvery === 0 || completed === totalIterations) {
          checkCancellation(context);
          progress.report(completed, globalBest);
        }
        const yieldTask = progress.yieldIfNeeded(completed);
        if (yieldTask !== undefined) {
          await yieldTask;
        }
      }

      const finalState = Object.freeze([...state]);
      const finalBestSeenState = Object.freeze([...bestSeenState]);
      const distance =
        trueSecret === null
          ? null
          : hammingDistance(finalState, trueSecret);
      samples.push(
        Object.freeze({
          read,
          state: finalState,
          energy: qubo.energy(finalState),
          bestSeenState: finalBestSeenState,
          bestSeenEnergy: qubo.energy(finalBestSeenState),
          isCorrect: distance === null ? null : distance === 0,
          hammingDistance: distance,
        }),
      );
    }

    samples.sort((left, right) => left.energy - right.energy || left.read - right.read);
    const best = samples[0];
    if (best === undefined) {
      throw new Error("Tabu search produced no samples");
    }
    const result = buildSolverResult(
      qubo,
      best.state,
      now() - started,
      trueSecret,
      {
        seed,
        numReads,
        numIterations,
        tenure,
      },
      trace,
    );
    return Object.freeze({
      ...result,
      samples: Object.freeze(samples),
    });
  }
}


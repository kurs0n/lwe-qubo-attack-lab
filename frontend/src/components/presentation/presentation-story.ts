import { generateLWEInstance } from '@lwe-qubo/core'
import { annealingRun, boardOf, grayIndex, tabuRun } from '../article/annealing-landscape'

/**
 * The frozen instance behind the talk. Seed 1394 has a unique optimum that equals the secret
 * (111100, E = 4), exactly one trap (011001, E = 15), and QUBO coefficients of at most ±14.
 */
export const instance = generateLWEInstance({ n: 6, m: 6, noiseBound: 1, coefficientBound: 2, seed: 1394 })
export const board = boardOf(instance)
export const { qubo, energyRange } = board

/** Both heuristics start from 010011, fall into the trap, and climb out of it. */
const RUN_SEED = 264
const ANNEALING_SWEEPS = 8

const flip = (bits: readonly number[], index: number) => bits.map((bit, i) => (i === index ? 1 - bit : bit))
export const optimum = energyRange.min
export const secret = instance.secret.join('')

/** A local minimum other than the global one: every single flip goes uphill. */
export function isTrap(state: readonly number[]) {
  const energy = qubo.energy(state)
  return energy > optimum && state.every((_, i) => qubo.energy(flip(state, i)) > energy)
}

const gray = (value: number) => value ^ (value >> 1)
const columnBits = Math.ceil(instance.n / 2)
export const gridColumns = 2 ** columnBits

/** All candidates in Gray-code order, so each step flips one bit. */
export const candidates = Array.from({ length: 2 ** instance.n }, (_, index) => {
  const bits = Array.from(gray(index).toString(2).padStart(instance.n, '0'), Number)
  return { bits, energy: qubo.energy(bits) }
})
/** Scan position of each grid tile, on the same layout as the 3D landscape. */
export const tiles = candidates.map((_, index) =>
  grayIndex((gray(index >> columnBits) << columnBits) | gray(index & (gridColumns - 1))))

export const annealing = annealingRun(board, RUN_SEED, ANNEALING_SWEEPS)
export const annealingHit = annealing.steps.findIndex(step => step.energy === optimum)

/** The tabu run, stopped at the optimum: it would otherwise keep wandering. */
const fullTabu = tabuRun(board, RUN_SEED)
export const tabuHit = fullTabu.steps.findIndex(step => step.energy === optimum)
export const tabu = { ...fullTabu, steps: fullTabu.steps.slice(0, tabuHit + 1) }

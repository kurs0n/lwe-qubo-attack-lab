import {
  annealingMoves, generateLWEInstance, lweToQUBO, SeededRandom, tabuMoves, type AnnealingMove, type TabuMove,
} from '@lwe-qubo/core'

export const BIT_LENGTHS = [2, 4, 6, 8] as const
export const DEFAULT_BITS = 6
export const DEFAULT_RUN_SEED = 10
const SWEEPS = 30
export const SEGMENT_POINTS = 16

/**
 * Instance seeds whose landscape has a unique global minimum at the secret, several single-flip
 * local minima, and an annealing run from `DEFAULT_RUN_SEED` that escapes them.
 */
const INSTANCE_SEEDS: Record<number, number> = { 2: 44, 4: 345, 6: 17, 8: 177 }
const HEIGHT = 2.6
const LIFT = 0.12
const BOARD_SIZE = 8
const MESH_PER_CELL = 10

/** The core generator starts at four bits, so smaller boards draw the instance the same way here. */
function instanceOf(n: number) {
  const options = { n, m: n + 2, noiseBound: 1, coefficientBound: 4, seed: INSTANCE_SEEDS[n] }
  if (n >= 4) return generateLWEInstance(options)
  const random = new SeededRandom(options.seed)
  const A = Array.from({ length: options.m }, () =>
    Array.from({ length: n }, () => random.integer(-options.coefficientBound, options.coefficientBound)))
  const secret = Array.from({ length: n }, () => random.bit())
  const b = A.map(row => row.reduce((sum, a, i) => sum + a * secret[i], random.integer(-options.noiseBound, options.noiseBound)))
  return { A, b }
}

export interface Cell {
  row: number
  col: number
}

const valueOf = (bits: readonly number[]) => bits.reduce((value, bit) => value * 2 + bit, 0)

/** Position of a value in the reflected Gray code, where neighbours differ in exactly one bit. */
export function grayIndex(value: number) {
  let index = value
  for (let shift = value >> 1; shift; shift >>= 1) index ^= shift
  return index
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const catmullRom = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))

/**
 * The n-bit energy landscape: the first ⌊n/2⌋ bits pick the row and the rest the column, each in
 * Gray-code order, scaled so the longer side always spans the same width.
 */
function buildBoard(n: number) {
  const { A, b } = instanceOf(n)
  const qubo = lweToQUBO(A, b)
  const rowBits = Math.floor(n / 2)
  const rows = 2 ** rowBits
  const cols = 2 ** (n - rowBits)
  const cellSize = BOARD_SIZE / Math.max(rows, cols)

  const cellOf = (state: readonly number[]): Cell =>
    ({ row: grayIndex(valueOf(state.slice(0, rowBits))), col: grayIndex(valueOf(state.slice(rowBits))) })

  const states = Array.from({ length: 2 ** n }, (_, index) => Array.from({ length: n }, (_, bit) => (index >> (n - 1 - bit)) & 1))
  const energies = states.map(state => qubo.energy(state))
  const energyRange = { min: Math.min(...energies), max: Math.max(...energies) }
  const levels = Array.from({ length: rows }, () => Array<number>(cols).fill(0))
  states.forEach((state, index) => {
    const { row, col } = cellOf(state)
    levels[row][col] = (energies[index] - energyRange.min) / (energyRange.max - energyRange.min)
  })

  const levelAtCell = (row: number, col: number) => levels[clamp(row, 0, rows - 1)][clamp(col, 0, cols - 1)]
  /** Smooth energy level in [0, 1] between cell centres. */
  const levelAt = (x: number, z: number) => {
    const gx = clamp(x / cellSize + (cols - 1) / 2, 0, cols - 1)
    const gz = clamp(z / cellSize + (rows - 1) / 2, 0, rows - 1)
    const col = Math.min(cols - 2, Math.floor(gx))
    const row = Math.min(rows - 2, Math.floor(gz))
    const across = (r: number) => catmullRom(
      levelAtCell(r, col - 1), levelAtCell(r, col), levelAtCell(r, col + 1), levelAtCell(r, col + 2), gx - col)
    return clamp(catmullRom(across(row - 1), across(row), across(row + 1), across(row + 2), gz - row), 0, 1)
  }
  const heightAt = (x: number, z: number) => levelAt(x, z) * HEIGHT
  const centreOf = ({ row, col }: Cell): [number, number, number] => {
    const x = (col - (cols - 1) / 2) * cellSize
    const z = (row - (rows - 1) / 2) * cellSize
    return [x, heightAt(x, z) + LIFT, z]
  }

  const meshCols = cols * MESH_PER_CELL + 1
  const meshRows = rows * MESH_PER_CELL + 1
  const step = cellSize / MESH_PER_CELL
  const points = new Float32Array(meshCols * meshRows * 4)
  const normals = new Float32Array(meshCols * meshRows * 4)
  for (let i = 0; i < meshRows; i += 1) {
    for (let j = 0; j < meshCols; j += 1) {
      const x = (j * step) - (cols * cellSize) / 2
      const z = (i * step) - (rows * cellSize) / 2
      const level = levelAt(x, z)
      const dx = (heightAt(x + step, z) - heightAt(x - step, z)) / (2 * step)
      const dz = (heightAt(x, z + step) - heightAt(x, z - step)) / (2 * step)
      const length = Math.hypot(dx, 1, dz)
      points.set([x, level * HEIGHT, z, level], (i * meshCols + j) * 4)
      normals.set([-dx / length, 1 / length, -dz / length, 0], (i * meshCols + j) * 4)
    }
  }
  const indices = new Uint32Array((meshCols - 1) * (meshRows - 1) * 6)
  for (let i = 0; i < meshRows - 1; i += 1) {
    for (let j = 0; j < meshCols - 1; j += 1) {
      const corner = i * meshCols + j
      indices.set([corner, corner + meshCols, corner + 1, corner + 1, corner + meshCols, corner + meshCols + 1],
        (i * (meshCols - 1) + j) * 6)
    }
  }

  /**
   * Points of a move between two cells. A flip that lands on a neighbouring cell follows the
   * surface; one that jumps across the map arcs over it.
   */
  const movePoints = (from: Cell, to: Cell) => {
    const [ax, ay, az] = centreOf(from)
    const [bx, by, bz] = centreOf(to)
    const adjacent = Math.abs(from.row - to.row) + Math.abs(from.col - to.col) === 1
    const arc = adjacent ? 0 : 0.3 + 0.25 * Math.hypot(bx - ax, bz - az)
    return Array.from({ length: SEGMENT_POINTS }, (_, i) => {
      const t = i / (SEGMENT_POINTS - 1)
      const x = ax + (bx - ax) * t
      const z = az + (bz - az) * t
      const ground = heightAt(x, z) + LIFT
      return [x, adjacent ? ground : Math.max(ground, ay + (by - ay) * t + arc * Math.sin(Math.PI * t)), z]
    }).flat()
  }

  return {
    n,
    qubo,
    rows,
    cols,
    cellSize,
    moves: n * SWEEPS,
    energyRange,
    mesh: { points, normals, indices },
    cells: states.map(state => centreOf(cellOf(state))),
    globalMinimum: centreOf(cellOf(states[energies.indexOf(energyRange.min)])),
    cellOf,
    movePoints,
    markerOf: (state: readonly number[]) => centreOf(cellOf(state)),
  }
}

export type Board = ReturnType<typeof buildBoard>

const boards = new Map<number, Board>()
export function boardOf(n: number) {
  let board = boards.get(n)
  if (!board) boards.set(n, (board = buildBoard(n)))
  return board
}

export interface PathSegment {
  points: number[]
  uphill: boolean
}

export interface AnnealingStep extends AnnealingMove {
  previousState: readonly number[]
  bestState: readonly number[]
  /** Accepted moves drawn as the path up to and including this step. */
  pathLength: number
  proposal: PathSegment | null
  jump: boolean
}

export function annealingRun(board: Board, seed: number) {
  const { qubo, cellOf, movePoints } = board
  const moves = [...annealingMoves(qubo, { seed, numSweeps: SWEEPS })]
  const segments: PathSegment[] = []
  let bestState = moves[0].state
  const steps = moves.map((move, index): AnnealingStep => {
    const previousState = moves[index - 1]?.state ?? move.state
    if (move.energy < qubo.energy(bestState)) bestState = move.state
    if (move.variable === null) {
      return { ...move, previousState, bestState, pathLength: 0, proposal: null, jump: false }
    }
    const proposed = previousState.map((bit, i) => (i === move.variable ? 1 - bit : bit))
    const from = cellOf(previousState)
    const to = cellOf(proposed)
    const proposal = { points: movePoints(from, to), uphill: (move.deltaE ?? 0) > 0 }
    if (move.accepted) segments.push(proposal)
    const jump = Math.abs(from.row - to.row) + Math.abs(from.col - to.col) !== 1
    return { ...move, previousState, bestState, pathLength: segments.length, proposal, jump }
  })
  return { steps, segments }
}

/** Start whose run climbs out of a local minimum and uses aspiration on the default board. */
export const DEFAULT_TABU_SEED = 8
const TABU_MOVES_PER_BIT = 5

export interface TabuFlip extends PathSegment {
  tabu: boolean
}

export interface TabuStep extends TabuMove {
  bestState: readonly number[]
  /** Moves drawn as the path up to and including this step. */
  pathLength: number
  /** Every single-bit flip considered at this step, indexed by bit. */
  flips: TabuFlip[]
}

/** Tabu search with a tenure of half the bits, so a flipped bit stays locked long enough to see. */
export function tabuRun(board: Board, seed: number) {
  const { n, qubo, cellOf, movePoints } = board
  const tenure = Math.max(1, n / 2)
  const moves = [...tabuMoves(qubo, { seed, tenure, numIterations: n * TABU_MOVES_PER_BIT })]
  const segments: PathSegment[] = []
  let bestState = moves[0].state
  const steps = moves.map((move, index): TabuStep => {
    if (move.energy < qubo.energy(bestState)) bestState = move.state
    if (move.variable === null || move.candidates === null) return { ...move, bestState, pathLength: 0, flips: [] }
    const previousState = moves[index - 1].state
    const from = cellOf(previousState)
    const flips = move.candidates.map((deltaE, bit) => ({
      points: movePoints(from, cellOf(previousState.map((value, i) => (i === bit ? 1 - value : value)))),
      uphill: deltaE > 0,
      tabu: move.tabu.includes(bit),
    }))
    segments.push(flips[move.variable])
    return { ...move, bestState, pathLength: segments.length, flips }
  })
  return { steps, segments, tenure }
}

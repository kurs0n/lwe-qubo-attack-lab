export const weights = [
  [2, 1, 3, 1],
  [1, 3, 2, 2],
  [3, 2, 1, 2],
  [2, 4, 1, 3],
]

export function weightedSums(bits: readonly number[]) {
  return weights.map(row => row.reduce((sum, weight, col) => sum + weight * bits[col], 0))
}

export const fixedNoise = [1, -1, 0, 1] as const
export const observations = weightedSums([1, 0, 1, 1]).map((value, row) => value + fixedNoise[row])
export const openingGuess = [0, 1, 0, 1]

export function scoreGuess(guess: readonly number[]) {
  const predicted = weightedSums(guess)
  const differences = predicted.map((value, i) => value - observations[i])
  const squares = differences.map(value => value ** 2)
  const energy = squares.reduce((sum, square) => sum + square, 0)
  return { predicted, differences, squares, energy }
}

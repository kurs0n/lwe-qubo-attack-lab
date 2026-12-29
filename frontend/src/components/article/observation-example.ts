export function weightedSums(A: readonly (readonly number[])[], bits: readonly number[]) {
  return A.map(row => row.reduce((sum, weight, col) => sum + weight * (bits[col] ?? 0), 0))
}

export function scoreGuess(
  A: readonly (readonly number[])[],
  observations: readonly number[],
  guess: readonly number[],
) {
  const predicted = weightedSums(A, guess)
  const differences = predicted.map((value, i) => value - (observations[i] ?? 0))
  const squares = differences.map(value => value ** 2)
  const energy = squares.reduce((sum, square) => sum + square, 0)
  return { predicted, differences, squares, energy }
}

export function enumerateCandidates(
  size: number,
  score: (bits: readonly number[]) => number,
) {
  return Array.from({ length: 2 ** size }, (_, index) => {
    const binary = index.toString(2).padStart(size, '0')
    const bits = Array.from(binary, Number)
    return { binary, bits, energy: score(bits) }
  })
}

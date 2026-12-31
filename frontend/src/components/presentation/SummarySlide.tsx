import { annealingHit, candidates, instance, secret, tabuHit } from './presentation-story'

const rows = [
  ['Strategy', 'check everything', 'randomness', 'memory'],
  ['Work in this run', `${candidates.length} candidates`, `${annealingHit} moves`, `${tabuHit} moves × ${instance.n} flips`],
  ['Finds the optimum', 'always', 'not guaranteed', 'not guaranteed'],
]

export function SummarySlide() {
  return (
    <div className="grid h-full content-center justify-items-center gap-10 text-center">
      <h1 className="deck-title">Same secret, three strategies</h1>
      <table className="deck-table">
        <thead>
          <tr><td /><th scope="col">Brute force</th><th scope="col">Simulated annealing</th><th scope="col">Tabu search</th></tr>
        </thead>
        <tbody>
          {rows.map(([label, ...cells]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {cells.map((cell, index) => <td key={index}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="deck-message max-w-[46rem]">
        All three recovered <strong className="font-mono text-optimal">{secret}</strong>. Real LWE is
        far larger, so this shows the mechanism, not a break.
      </p>
    </div>
  )
}

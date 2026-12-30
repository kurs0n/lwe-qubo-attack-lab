import { useState } from 'react'
import { motion } from 'motion/react'
import { SPRINGS } from '../../design/motion'
import { ArticleParagraph } from '../ui/ArticleParagraph'
import { CandidateVector } from '../ui/CandidateVector'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { useLweLab } from './lwe-lab-context'
import { enumerateCandidates, scoreGuess } from './observation-example'

export function CandidateEnergies() {
  const { instance } = useLweLab()
  const { A, b } = instance
  const [guess, setGuess] = useState(() => Array(instance.n).fill(0))
  const [order, setOrder] = useState<'Binary' | 'Search'>('Binary')
  const [highlight, setHighlight] = useState(false)
  const selectedBits = guess.join('')
  const candidates = enumerateCandidates(instance.n, bits => scoreGuess(A, b, bits).energy)
  const energies = candidates.map(({ energy }) => energy)
  const energyRange = { min: Math.min(...energies), max: Math.max(...energies) }
  const byEnergy = [...candidates].sort((a, b) => a.energy - b.energy)
  const { differences, energy } = scoreGuess(A, b, guess)
  const terms = differences.map(v => v < 0 ? `(${v})^2` : `${v}^2`)

  return (
    <section aria-labelledby="candidate-energies-heading" className="mx-auto mt-16 max-w-3xl">
      <h2 id="candidate-energies-heading" className="article-heading mb-6 font-medium">
        Seeing every possibility at once
      </h2>

      <ArticleParagraph>
        With {instance.n} bits in the secret, there are just{' '}
        <MathExpr tex={`2^{${instance.n}} = ${2 ** instance.n}`} /> possible
        keys, which is small enough to score every single one at once.
      </ArticleParagraph>

      <ArticleParagraph>
        Below is the full search space for the shared instance. Click any card
        to inspect its squared differences, switch the order from{' '}
        <strong className="font-semibold text-ink">Binary</strong> to{' '}
        <strong className="font-semibold text-ink">Search</strong> to sort by
        energy, and toggle <MathExpr tex="E_{\min}" /> to highlight the winner
        at the minimum energy.
      </ArticleParagraph>

      <FigureFrame title="Explore the search space" toolbar={
        <FigureButton icon="reset" label="Reset search space" onClick={() => {
          setGuess(Array(instance.n).fill(0))
          setOrder('Binary')
          setHighlight(false)
        }} />
      }>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Candidate energies">
          {(order === 'Binary' ? candidates : byEnergy).map(({ binary, bits, energy: value }) => {
            const selected = binary === selectedBits
            const marked = highlight && value === energyRange.min
            return (
              <motion.button type="button" key={binary} layout="position" layoutDependency={order}
                transition={{ layout: SPRINGS.smooth }} aria-pressed={selected} onClick={() => setGuess(bits)}
                aria-label={`${binary}, energy ${value}${marked ? ', minimum' : ''}`}
                className={`candidate-card ${marked ? 'minimum' : ''}`}>
                <span className="flex justify-center gap-0.5" aria-hidden="true">
                  {bits.map((bit, i) => (
                    <span key={i} className="rounded bg-subtle px-1 font-mono text-xs text-ink-secondary">{bit}</span>
                  ))}
                </span>
                <span className="my-1 block font-mono text-xl font-semibold">{value}</span>
                <span className="block overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                  <span className="energy-bar" style={{ width: `${energyRange.max === 0 ? 0 : 100 * value / energyRange.max}%` }} />
                </span>
              </motion.button>
            )
          })}
        </div>
        <div className="my-4 flex flex-wrap items-center justify-end gap-3 text-sm text-ink-secondary">
          <div role="group" aria-label="Candidate order" data-order={order} className="candidate-order relative isolate grid grid-cols-2 rounded-full bg-subtle p-1">
            <span aria-hidden="true" className="order-pill absolute left-1 inset-y-1 -z-10 rounded-full bg-surface shadow-xs" />
            {(['Binary', 'Search'] as const).map(mode => (
              <button key={mode} type="button" aria-pressed={order === mode}
                title={mode === 'Search' ? 'Lowest energy first' : 'Binary counting order'}
                onClick={() => setOrder(mode)}
                className="cursor-pointer rounded-full px-4 py-1 aria-pressed:text-ink">
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-border-subtle pt-4" role="status">
          <CandidateVector bits={selectedBits} />
          <div className="flex flex-wrap items-baseline gap-2">
            <MathExpr tex={`E(\\candidate) = ${terms.join(' + ')} =`} />
            <EnergyValue value={energy} range={energyRange} />
          </div>
        </div>
        <label className="mt-4 ml-auto flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-secondary">
          <MathExpr tex="E_{\min}" />
          <input type="checkbox" role="switch" aria-label="Highlight minimum energy" checked={highlight}
            onChange={e => setHighlight(e.target.checked)} className="minimum-switch" />
        </label>
      </FigureFrame>
    </section>
  )
}

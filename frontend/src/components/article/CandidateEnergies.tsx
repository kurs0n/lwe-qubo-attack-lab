import { useState } from 'react'
import { motion } from 'motion/react'
import { SPRINGS } from '../../design/motion'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { AnimatedValue } from '../ui/AnimatedValue'
import { openingGuess, scoreGuess } from './observation-example'

const candidates = Array.from({ length: 16 }, (_, index) => {
  const binary = index.toString(2).padStart(4, '0')
  const bits = Array.from(binary, Number)
  return { binary, bits, energy: scoreGuess(bits).energy }
})
const byEnergy = [...candidates].sort((a, b) => a.energy - b.energy)
const minimum = byEnergy[0].energy
const maximum = byEnergy[byEnergy.length - 1].energy

export function CandidateEnergies({ guess, onGuess }: { guess: number[], onGuess: (bits: number[]) => void }) {
  const [order, setOrder] = useState<'Binary' | 'Search'>('Binary')
  const [highlight, setHighlight] = useState(false)
  const { differences, energy } = scoreGuess(guess)
  const terms = differences.map(v => v < 0 ? `(${v})^2` : `${v}^2`)

  return (
    <div className="mx-auto max-w-3xl">
      <FigureFrame title="Explore the search space" toolbar={
        <FigureButton icon="reset" label="Reset search space" onClick={() => {
          onGuess(openingGuess)
          setOrder('Binary')
          setHighlight(false)
        }} />
      }>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Candidate energies">
          {(order === 'Binary' ? candidates : byEnergy).map(({ binary, bits, energy: value }) => {
            const selected = binary === guess.join('')
            const marked = highlight && value === minimum
            return (
              <motion.button type="button" key={binary} layout="position" layoutDependency={order}
                transition={{ layout: SPRINGS.smooth }} aria-pressed={selected} onClick={() => onGuess(bits)}
                aria-label={`${binary}, energy ${value}${marked ? ', minimum' : ''}`}
                className={`candidate-card ${marked ? 'minimum' : ''}`}>
                <span className="flex justify-center gap-0.5" aria-hidden="true">
                  {bits.map((bit, i) => (
                    <span key={i} className="rounded bg-subtle px-1 font-mono text-xs text-ink-secondary">{bit}</span>
                  ))}
                </span>
                <span className="my-1 block font-mono text-xl font-semibold">{value}</span>
                <span className="block overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                  <span className="energy-bar" style={{ width: `${100 * value / maximum}%` }} />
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
          <MathExpr tex={`\\candidate = [${guess.join('\\;')}]`} />
          <div className="flex flex-wrap items-baseline gap-2">
            <MathExpr tex={`E(\\candidate) = ${terms.join(' + ')} =`} />
            <strong className="font-mono text-2xl text-brand"><AnimatedValue value={energy} /></strong>
          </div>
        </div>
        <label className="mt-4 ml-auto flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-secondary">
          <MathExpr tex="E_{\min}" />
          <input type="checkbox" role="switch" aria-label="Highlight minimum energy" checked={highlight}
            onChange={e => setHighlight(e.target.checked)} className="minimum-switch" />
        </label>
      </FigureFrame>
    </div>
  )
}

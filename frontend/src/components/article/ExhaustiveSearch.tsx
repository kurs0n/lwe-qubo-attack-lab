import { useState } from 'react'
import { energyColorStyle } from '../../design/tokens'
import { CandidateVector } from '../ui/CandidateVector'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'

// Diagonal QUBO and offset for the six-bit energy landscape in the reference.
const diagonal = [-3, 5, -2, -6, 4, -1]
const offset = 12
const candidates = Array.from({ length: 2 ** diagonal.length }, (_, index) => {
  const bits = index.toString(2).padStart(diagonal.length, '0')
  const energy = diagonal.reduce((sum, weight, bit) => sum + weight * Number(bits[bit]), offset)
  return { bits, energy }
})
const energies = candidates.map(({ energy }) => energy)
const energyRange = { min: Math.min(...energies), max: Math.max(...energies) }

export function ExhaustiveSearch() {
  const [step, setStep] = useState(0)
  const { bits, energy } = candidates[step]
  const spacedBits = Array.from(bits).join(' ')
  const minimum = Math.min(...energies.slice(0, step + 1))

  return (
    <div id="exhaustive-search" className="mx-auto max-w-3xl">
      <FigureFrame title="Exhaustive search"
        toolbar={<FigureButton icon="reset" label="Reset exhaustive search" onClick={() => setStep(0)} />}
        caption={<>Scrub through the six-bit candidates in binary order. <MathExpr tex="E_{\min}" /> is the lowest energy seen so far.</>}
      >
        <div className="exhaustive-landscape">
          <input type="range" min={0} max={candidates.length - 1} step={1} value={step}
            aria-label="Exhaustive search progress" aria-orientation="vertical"
            aria-valuetext={`${step + 1} of ${candidates.length} states explored. Candidate ${spacedBits}. Current energy ${energy}. Minimum energy ${minimum}.`}
            onChange={event => setStep(event.currentTarget.valueAsNumber)}
            className="exhaustive-slider w-7 cursor-pointer accent-brand" />
          <div className="exhaustive-grid" aria-hidden="true">
            {candidates.map(({ bits, energy }, index) => (
              <div key={bits} className="exhaustive-tile" data-visited={index <= step} data-current={index === step}
                style={energyColorStyle(energy, energyRange)}>
                {energy}
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-5 flex max-w-lg flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border-subtle pt-4 text-sm">
          <CandidateVector bits={bits} className="basis-full sm:basis-auto" />
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="E_{\mathrm{current}} =" />
            <EnergyValue value={energy} range={energyRange} className="min-w-[2ch]" />
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="E_{\min} =" />
            <EnergyValue value={minimum} range={energyRange} className="min-w-[2ch]" />
          </span>
        </div>
      </FigureFrame>
    </div>
  )
}

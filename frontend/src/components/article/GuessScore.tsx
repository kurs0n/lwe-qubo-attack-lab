import { useState } from 'react'
import { FigureButton } from '../ui/FigureButton'
import { AnimatedValue } from '../ui/AnimatedValue'
import { BitSwitch } from '../ui/BitSwitch'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { exampleEnergyRange, fixedNoise, observations, openingGuess, scoreGuess, weightedSums } from './observation-example'

// All weights are positive, so each prediction ranges from zero to its full row sum.
const maxDifference = Math.max(...weightedSums([1, 1, 1, 1]).map((sum, i) =>
  Math.max(Math.abs(observations[i]), Math.abs(sum - observations[i]))))

export function GuessScore() {
  const [guess, setGuess] = useState(openingGuess)
  const { predicted, differences, squares, energy } = scoreGuess(guess)

  return (
    <div id="score-a-guess" className="mx-auto max-w-3xl scroll-mt-20">
      <FigureFrame
        title="Score a guess"
        toolbar={
          <FigureButton icon="reset" label="Retry with the opening guess" onClick={() => setGuess(openingGuess)} />
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="guess-controls operand-secret" role="group" aria-label="Candidate bits">
            <span><MathExpr tex="\candidate =" /></span>
            <div className="operand-brackets">
              {guess.map((bit, col) => (
                <BitSwitch key={col} bit={bit} label={`Candidate bit ${col + 1}`}
                  onToggle={() => setGuess(bits => bits.map((v, i) => i === col ? 1 - v : v))} />
              ))}
            </div>
          </div>
          <span className="guess-noise operand-noise" role="group" aria-label="Fixed error">
            <MathExpr tex="e =" />
            <span className="operand-brackets">
              {fixedNoise.map((value, i) => (
                <span key={i}>{String(value).replace('-', '−')}</span>
              ))}
            </span>
          </span>
        </div>
        <table className="guess-table" aria-label="Squared differences for the four observations">
          <thead>
            <tr>
              <th scope="col">Predicted<br /><MathExpr tex="\weights\candidate" /></th>
              <th scope="col">Observed<br /><MathExpr tex="\observed" /></th>
              <th scope="col">Difference<br /><MathExpr tex="\weights\candidate-\observed" /></th>
              <th scope="col">Squared<br /><MathExpr tex="(\weights\candidate-\observed)_i^2" /></th>
            </tr>
          </thead>
          <tbody>
            {differences.map((difference, i) => (
              <tr key={i}>
                <td><AnimatedValue value={predicted[i]} /></td>
                <td><AnimatedValue value={observations[i]} /></td>
                <td>
                  <AnimatedValue value={difference} />
                  <div className="difference-track" aria-hidden="true">
                    <span className={difference < 0 ? 'negative' : 'positive'}
                      style={{ width: `${Math.abs(difference) / maxDifference * 50}%` }} />
                  </div>
                </td>
                <td><AnimatedValue value={squares[i]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-baseline justify-end gap-3 border-t border-border-subtle pt-4" role="status">
          <EnergyValue value={energy} range={exampleEnergyRange} className="min-w-[3ch] text-right" />
        </div>
      </FigureFrame>
    </div>
  )
}

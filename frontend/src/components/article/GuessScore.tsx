import { useState } from 'react'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { FigureButton } from '../ui/FigureButton'
import { AnimatedValue } from '../ui/AnimatedValue'
import { BitSwitch } from '../ui/BitSwitch'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { useLweLab } from './lwe-lab-context'
import { enumerateCandidates, scoreGuess } from './observation-example'

export function GuessScore() {
  const { instance } = useLweLab()
  const { A, b, error } = instance
  const [guess, setGuess] = useState(() => Array(instance.n).fill(0))
  const { predicted, differences, squares, energy } = scoreGuess(A, b, guess)
  const maximumDifference = Math.max(1, ...A.map((row, i) => {
    const minPrediction = row.reduce((sum, value) => sum + Math.min(0, value), 0)
    const maxPrediction = row.reduce((sum, value) => sum + Math.max(0, value), 0)
    return Math.max(Math.abs(minPrediction - (b[i] ?? 0)), Math.abs(maxPrediction - (b[i] ?? 0)))
  }))
  const candidateEnergies = enumerateCandidates(instance.n, bits => scoreGuess(A, b, bits).energy)
    .map(candidate => candidate.energy)
  const energyRange = { min: Math.min(...candidateEnergies), max: Math.max(...candidateEnergies) }

  return (
    <section id="score-a-guess" aria-labelledby="guess-score-heading" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
      <h2 id="guess-score-heading" className="article-heading mb-6 font-medium">
        Turning guessing into a score
      </h2>

      <ArticleParagraph>
        Now look at the problem from the attacker&rsquo;s side. You are given
        the public matrix <MathExpr tex="\weights" /> and the noisy observations{' '}
        <MathExpr tex="\observed" />, while the true secret{' '}
        <MathExpr tex="\secret" /> stays hidden from the solver.
      </ArticleParagraph>

      <ArticleParagraph>
        You can&rsquo;t invert the equation directly, so instead you test a
        candidate guess <MathExpr tex="\candidate" />: multiply{' '}
        <MathExpr tex="\weights\candidate" /> to see what it predicts, subtract
        the real <MathExpr tex="\observed" /> row by row, square each difference
        so positive and negative misses don&rsquo;t cancel out, and add them up.
        That single sum is our <Highlight>energy</Highlight>:
      </ArticleParagraph>

      <MathExpr
        display
        tex="E(\candidate) = \|\weights\candidate - \observed\|^2 = \sum_{i} (\weights\candidate - \observed)_i^2"
      />

      <ArticleParagraph>
        The closer a guess comes to matching the observations, the lower its
        energy drops.
      </ArticleParagraph>

      <FigureFrame
        title="Score a guess"
        toolbar={
          <FigureButton icon="reset" label="Reset candidate" onClick={() => setGuess(Array(instance.n).fill(0))} />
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
          <span className="guess-noise operand-noise" role="group" aria-label="Generated error vector">
            <MathExpr tex="e =" />
            <span className="operand-brackets">
              {error.map((value, i) => (
                <span key={i}>{String(value).replace('-', '−')}</span>
              ))}
            </span>
          </span>
        </div>
        <table className="guess-table" aria-label={`Squared differences for the ${instance.m} observations`}>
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
                <td><AnimatedValue value={predicted[i] ?? 0} /></td>
                <td><AnimatedValue value={b[i] ?? 0} /></td>
                <td>
                  <AnimatedValue value={difference} />
                  <div className="difference-track" aria-hidden="true">
                    <span className={difference < 0 ? 'negative' : 'positive'}
                      style={{ width: `${Math.abs(difference) / maximumDifference * 50}%` }} />
                  </div>
                </td>
                <td><AnimatedValue value={squares[i] ?? 0} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-baseline justify-end gap-3 border-t border-border-subtle pt-4" role="status">
          <EnergyValue value={energy} range={energyRange} className="min-w-[3ch] text-right" />
        </div>
      </FigureFrame>

      <ArticleParagraph>
        Try flipping the bits of <MathExpr tex="\candidate" /> above until the
        energy reaches its minimum. When the candidate matches the true secret,
        the residual energy is exactly <MathExpr tex="\|\noise\|^2" />.
        Cracking the key is therefore a search for the guess with minimum
        energy.
      </ArticleParagraph>
    </section>
  )
}

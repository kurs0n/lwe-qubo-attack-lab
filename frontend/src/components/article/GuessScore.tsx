import { useState } from 'react'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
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
    <section id="score-a-guess" aria-labelledby="guess-score-heading" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
      <h2 id="guess-score-heading" className="article-heading mb-6 font-medium">
        Turning guessing into a score
      </h2>

      <ArticleParagraph>
        Now look at the problem from the attacker&rsquo;s side. You are given
        the public matrix <MathExpr tex="\weights" /> and the noisy observations{' '}
        <MathExpr tex="\observed" />, while the true secret{' '}
        <MathExpr tex="\secret" /> stays hidden.
      </ArticleParagraph>

      <ArticleParagraph>
        You can&rsquo;t invert the equation directly, so instead you test a
        candidate guess{' '}
        <MathExpr tex="\candidate" />: multiply{' '}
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

      <ArticleParagraph>
        Try flipping the bits of <MathExpr tex="\candidate" /> above until the
        energy reaches its minimum. In this example, even the best guess scores{' '}
        <code className="text-[0.9em] text-ink">3</code>, not{' '}
        <code className="text-[0.9em] text-ink">0</code>.
      </ArticleParagraph>

      <ArticleParagraph>
        When{' '}
        <MathExpr tex="\candidate" /> matches the true secret{' '}
        <MathExpr tex="\secret" /> bit for bit, the hidden{' '}
        <span className="observation-noise font-semibold">noise</span> still
        separates <MathExpr tex="\weights\candidate" /> from{' '}
        <MathExpr tex="\observed" /> by <MathExpr tex="-\noise" />, leaving a
        floor of{' '}
        <MathExpr tex="\|\noise\|^2 = 1^2 + (-1)^2 + 0^2 + 1^2 = 3" />. As long
        as the noise stays small, the true secret still has the lowest score.
        Cracking the key is therefore a search for the guess with minimum
        energy.
      </ArticleParagraph>
    </section>
  )
}

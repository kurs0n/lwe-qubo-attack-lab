import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { MathExpr } from '../ui/MathExpr'
import { FigureButton } from '../ui/FigureButton'
import { useState, type ReactNode } from 'react'
import { FigureFrame } from '../ui/FigureFrame'
import { BitSwitch } from '../ui/BitSwitch'
import { AnimatedValue } from '../ui/AnimatedValue'
import { weights, weightedSums } from './observation-example'

const initialBits = [1, 0, 0, 0]

function Operand({ symbol, label, area, children }: {
  symbol: string
  label: string
  area: string
  children: ReactNode
}) {
  return (
    <div className={`operand operand-${area}`} style={{ gridArea: area }} role="group" aria-label={label}>
      <MathExpr tex={symbol} className="operand-label" />
      <div className="operand-brackets">{children}</div>
    </div>
  )
}

export function ObservationPreview() {
  const [bits, setBits] = useState(initialBits)
  const [amplitude, setAmplitude] = useState(0)
  const signal = weightedSums(bits)
  const noise = [amplitude, -amplitude, 0, amplitude]
  const observations = signal.map((value, row) => value + noise[row])

  function reset() {
    setBits(initialBits)
    setAmplitude(0)
  }

  return (
    <section aria-labelledby="observation-heading" className="mx-auto mt-16 max-w-3xl">
      <h2 id="observation-heading" className="article-heading mb-6 font-medium">
        What goes into one observation?
      </h2>
      <ArticleParagraph>
        Before trying to break anything, let&rsquo;s build a small LWE instance
        and inspect it visually.
      </ArticleParagraph>

      <ArticleParagraph>
        Think of the public matrix{' '}
        <MathExpr tex="\weights" /> as a grid of known weights, and the secret
        bits <MathExpr tex="\secret" /> as switches sitting on top of its
        columns. Flip a bit to <code className="text-[0.9em] text-ink">1</code>{' '}
        and its column lights up, adding its numbers into each row&rsquo;s{' '}
        <Highlight>weighted sum</Highlight>{' '}
        <MathExpr tex="\weights\secret" />; leave it at{' '}
        <code className="text-[0.9em] text-ink">0</code> and that column is
        skipped.
      </ArticleParagraph>

      <ArticleParagraph>
        Before publishing the result as{' '}
        <MathExpr tex="\observed" />, we nudge each sum slightly with a tiny,
        hidden error from <MathExpr tex="\noise" />. Try toggling a few bits of{' '}
        <MathExpr tex="\secret" /> below and dragging the{' '}
        <span className="observation-noise font-semibold">noise</span> slider to
        see how <MathExpr tex="\observed" /> reacts.
      </ArticleParagraph>

      <FigureFrame
        title="Build an LWE observation"
        toolbar={<FigureButton icon="reset" label="Reset observation" onClick={reset} />}
        caption="Switch on a secret bit to include its column. The slider adds noise to the signal."
      >
        <div className="overflow-x-auto">
          <div className="observation-equation">
            <Operand area="secret" symbol="s" label="Secret bits">
              {bits.map((bit, col) => (
                <BitSwitch key={col} bit={bit} label={`Secret bit ${col + 1}`}
                  onToggle={() => setBits(previous => previous.map((v, i) => i === col ? 1 - v : v))} />
              ))}
            </Operand>
            <Operand area="weights" symbol="A" label="Public matrix A">
              {weights.map((row, i) => (
                <div className="weight-row" key={i}>
                  {row.map((value, col) => (
                    <span key={col} className={bits[col] ? 'included-weight' : undefined}>{value}</span>
                  ))}
                </div>
              ))}
            </Operand>
            <Operand area="signal" symbol="\weights\secret" label="Signal">
              {signal.map((value, row) => <AnimatedValue key={row} value={value} />)}
            </Operand>
            <span className="equation-operator" style={{ gridArea: 'plus' }}>+</span>
            <Operand area="noise" symbol="e" label="Noise vector">
              {noise.map((value, row) => <AnimatedValue key={row} value={value} />)}
            </Operand>
            <span className="equation-operator" style={{ gridArea: 'equals' }}>=</span>
            <Operand area="output" symbol="b" label="Public output">
              {observations.map((value, row) => <AnimatedValue key={row} value={value} />)}
            </Operand>
          </div>
        </div>
        <div className="mt-6 border-t border-border-subtle pt-4">
          <label htmlFor="noise-amplitude" className="flex items-baseline justify-between text-sm font-medium">
            Noise amplitude <span className="figure-value observation-noise"><AnimatedValue value={amplitude} /></span>
          </label>
          <input id="noise-amplitude" type="range" min="0" max="4" step="1" value={amplitude}
            onChange={event => setAmplitude(event.currentTarget.valueAsNumber)}
            className="mt-2 block h-7 w-full cursor-pointer accent-noise" />
        </div>
        <p className="sr-only" role="status">Public output: {observations.join(', ')}.</p>
      </FigureFrame>

      <ArticleParagraph>
        Leave the <span className="observation-noise font-semibold">noise</span>{' '}
        at <code className="text-[0.9em] text-ink">0</code>, and there
        isn&rsquo;t much of a secret at all:
      </ArticleParagraph>

      <ArticleParagraph>
        <MathExpr tex="\weights\secret = \observed" /> is just an ordinary
        system of linear equations that Gaussian elimination solves immediately,
        even for large matrices.
      </ArticleParagraph>

      <ArticleParagraph>
        As soon as you move that slider above{' '}
        <code className="text-[0.9em] text-ink">0</code>, that exact solution
        disappears. Each number in <MathExpr tex="\observed" /> is slightly off,
        so an attacker who knows only <MathExpr tex="\weights" /> and{' '}
        <MathExpr tex="\observed" /> cannot separate the real signal from the
        hidden error <MathExpr tex="\noise" />.
      </ArticleParagraph>

      <ArticleParagraph>
        Direct linear algebra no longer gives us the secret. To recover{' '}
        <MathExpr tex="\secret" />, we need to search for the binary candidate
        that explains the observations best.
      </ArticleParagraph>
    </section>
  )
}

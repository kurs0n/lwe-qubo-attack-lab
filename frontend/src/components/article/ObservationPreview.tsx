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
        Each row of the public matrix <MathExpr tex="A" className="text-qubo-neg" /> supplies weights for
        the secret bits in <MathExpr tex="s" className="text-brand" />. A bit of 1 includes its weight.
        A bit of 0 skips it. Each public observation in <MathExpr tex="b" className="text-qubo-neg" /> is
        that <Highlight>weighted sum</Highlight> plus a little{' '}
        <span className="observation-noise font-semibold">noise</span> from <MathExpr tex="e" className="text-noise" />.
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
    </section>
  )
}

import { type CSSProperties, type ReactNode } from 'react'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { AnimatedValue } from '../ui/AnimatedValue'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { useLweLab } from './lwe-lab-context'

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
  const { instance } = useLweLab()
  const { A, b, error, secret } = instance
  const signal = A.map(row => row.reduce((sum, weight, col) => sum + weight * (secret[col] ?? 0), 0))

  return (
    <section aria-labelledby="observation-heading" className="mx-auto mt-16 max-w-3xl">
      <h2 id="observation-heading" className="article-heading mb-6 font-medium">
        What goes into one observation?
      </h2>
      <ArticleParagraph>
        The parameters above generate one LWE instance. Its public matrix{' '}
        <MathExpr tex="\weights" /> contains the known weights, while the
        binary secret <MathExpr tex="\secret" /> selects which columns
        contribute to each <Highlight>weighted sum</Highlight>{' '}
        <MathExpr tex="\weights\secret" />.
      </ArticleParagraph>
      <ArticleParagraph>
        The generated error vector <MathExpr tex="\noise" /> is added to those
        sums to produce the public observations <MathExpr tex="\observed" />.
        These same values are used by every exercise and solver below.
      </ArticleParagraph>

      <FigureFrame
        title="The shared LWE observation"
        caption="Change the parameters at the start of the article to generate a new instance."
      >
        <div className="overflow-x-auto">
          <div className="observation-equation" style={{
            '--matrix-columns': instance.n,
            '--matrix-rows': instance.m,
          } as CSSProperties}>
            <Operand area="secret" symbol="s" label="Secret bits">
              {secret.map((bit, col) => <span key={col} className="font-mono">{bit}</span>)}
            </Operand>
            <Operand area="weights" symbol="A" label="Public matrix A">
              {A.map((row, i) => (
                <div className="weight-row" key={i}>
                  {row.map((value, col) => (
                    <span key={col} className={secret[col] ? 'included-weight' : undefined}>{value}</span>
                  ))}
                </div>
              ))}
            </Operand>
            <Operand area="signal" symbol="\weights\secret" label="Signal">
              {signal.map((value, row) => <AnimatedValue key={row} value={value} />)}
            </Operand>
            <span className="equation-operator" style={{ gridArea: 'plus' }}>+</span>
            <Operand area="noise" symbol="e" label="Error vector">
              {error.map((value, row) => <AnimatedValue key={row} value={value} />)}
            </Operand>
            <span className="equation-operator" style={{ gridArea: 'equals' }}>=</span>
            <Operand area="output" symbol="b" label="Public observations">
              {b.map((value, row) => <AnimatedValue key={row} value={value} />)}
            </Operand>
          </div>
        </div>
        <p className="sr-only" role="status">Public output: {b.join(', ')}.</p>
      </FigureFrame>

      <ArticleParagraph>
        With zero error, <MathExpr tex="\weights\secret = \observed" /> is an
        exact system of linear equations. When the configured error is nonzero,
        the attacker sees only the noisy observations and must search for the
        binary candidate that best explains them.
      </ArticleParagraph>
    </section>
  )
}

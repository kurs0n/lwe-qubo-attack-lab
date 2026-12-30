import { useId } from 'react'
import { AnimatedValue } from '../ui/AnimatedValue'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { useLweLab } from './lwe-lab-context'

const maxTileBits = 12
const secretCount = new Intl.NumberFormat('en-US')

export function SearchSpace() {
  const { instance } = useLweLab()
  const length = instance.n
  const patternId = useId()
  const secret = instance.secret.join('')
  const total = 2 ** length
  const tileBits = Math.min(length, maxTileBits)
  const tileCount = 2 ** tileBits
  const columns = 2 ** Math.ceil(tileBits / 2)
  const rows = tileCount / columns
  const perTile = total / tileCount

  return (
    <section aria-labelledby="search-space-heading" className="mx-auto mt-16 max-w-3xl">
      <h2 id="search-space-heading" className="article-heading mb-6 font-medium">
        Why brute force hits a wall
      </h2>

      <ArticleParagraph>
        Checking a few candidates is easy, but that doesn&rsquo;t last once the
        secret gets longer. Every extra bit you add to{' '}
        <MathExpr tex="\secret" /> <Highlight>doubles</Highlight> the number of
        candidates, turning <MathExpr tex="n" /> bits into{' '}
        <MathExpr tex="2^n" /> possibilities.
      </ArticleParagraph>

      <ArticleParagraph>
        The grid below reflects the secret length selected at the beginning of
        the article. At 12 bits there are already 4,096 candidates; real
        post-quantum keys are far beyond what any computer can enumerate.
      </ArticleParagraph>

      <FigureFrame
        title="The combinatorial explosion"
        caption={<>The grid shows the {length}-bit secret <MathExpr tex="\secret" /> configured above. Each additional bit doubles the number of candidates.</>}
      >
        <div className="secret-register" role="img" aria-label={`Example secret s, ${secret}`}>
          <MathExpr tex="\secret =" />
          <span className="register-digits" aria-hidden="true">
            {Array.from(secret, (bit, index) => (
              <span key={index} className="register-slot" data-active={index < length}>
                <span>{bit}</span>
              </span>
            ))}
          </span>
        </div>

        <div className="secret-tiles" aria-hidden="true">
          <svg viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="none">
            <defs>
              <pattern id={patternId} width="1" height="1" patternUnits="userSpaceOnUse">
                <rect x=".04" y=".04" width=".92" height=".92" rx=".045" />
              </pattern>
            </defs>
            <rect width={columns} height={rows} fill={`url(#${patternId})`} />
          </svg>
          {length <= 5 && (
            <div className="tile-labels" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
              {Array.from({ length: tileCount }, (_, index) => (
                <span key={index}>{index.toString(2).padStart(length, '0')}</span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 text-center text-sm text-ink-secondary" role="status">
          <strong className="figure-value text-ink"><AnimatedValue value={total} format={secretCount.format} /></strong> possible secrets
        </div>
        <p id="tile-legend" className="mt-1 text-center text-sm text-ink-secondary">
          {perTile === 1
            ? 'Each tile represents one possible secret.'
            : `Each tile represents ${perTile.toLocaleString('en-US')} secrets with the same first 12 bits.`}
        </p>

      </FigureFrame>

      <ArticleParagraph>
        When checking every candidate is out of the question, we need algorithms
        that search for good solutions <em>without</em> visiting the whole
        space. Classical heuristics like simulated annealing and tabu search, as
        well as quantum-inspired optimizers, are built for this, as long as we
        write the problem in a format they accept. For binary optimization, that
        standard format is <Highlight>QUBO</Highlight>.
      </ArticleParagraph>
    </section>
  )
}

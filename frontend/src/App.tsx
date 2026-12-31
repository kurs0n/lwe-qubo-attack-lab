import { lazy, Suspense } from 'react'
import { SearchSpace } from './components/article/SearchSpace'
import { CandidateEnergies } from './components/article/CandidateEnergies'
import { MotionConfig } from 'motion/react'
import { ObservationPreview } from './components/article/ObservationPreview'
import { GuessScore } from './components/article/GuessScore'
import { QuboScore } from './components/article/QuboScore'
import { ExhaustiveSearch } from './components/article/ExhaustiveSearch'
import { AnnealingLandscape } from './components/article/AnnealingLandscape'
import { TabuLandscape } from './components/article/TabuLandscape'
import { ArticleLayout } from './components/layout/ArticleLayout'
import { ArticleParagraph, Highlight } from './components/ui/ArticleParagraph'
import { MathExpr } from './components/ui/MathExpr'
import { LweLabProvider } from './components/article/LweLabContext'
import { useLweLab } from './components/article/lwe-lab-context'
import { LweSetup } from './components/article/LweSetup'
import { useViewMode } from './hooks/useViewMode'

const Presentation = lazy(() => import('./components/presentation/Presentation'))

export function App() {
  const { mode, toggleMode } = useViewMode()
  return (
    <LweLabProvider>
      {mode === 'presentation' ? (
        <Suspense fallback={null}><Presentation onToggleMode={toggleMode} /></Suspense>
      ) : (
        <Article onToggleMode={toggleMode} />
      )}
    </LweLabProvider>
  )
}

function Article({ onToggleMode }: { onToggleMode: () => void }) {
  return (
    <MotionConfig reducedMotion="user">
      <ArticleLayout onToggleMode={onToggleMode}>
        <header className="mx-auto max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-soft px-3 py-1 font-mono text-xs font-medium text-brand">
            Post-Quantum Cryptography · Interactive Explainer
          </div>

          <h1 className="text-4xl font-medium tracking-tight text-ink sm:text-5xl sm:leading-[1.08]">
            Attacking Learning With Errors via{' '}
            <span className="text-brand">QUBO Optimization</span>
          </h1>

          <p className="mt-5 font-sans text-lg leading-relaxed text-ink-muted sm:text-xl">
            How a little bit of noise protects post-quantum encryption, and what
            happens when we try to break it by turning it into an optimization
            problem.
          </p>

          <div className="mt-10 space-y-6">
            <ArticleParagraph>
              Looking at the latest headlines around cryptographic security,
              it&rsquo;s fair to ask whether today&rsquo;s internet is really safe,
              and for how much longer.
            </ArticleParagraph>

            <ArticleParagraph>
              Rapid progress in quantum computing, increasingly sped up by
              AI-assisted research, raises real questions about how long
              today&rsquo;s public-key encryption will hold up. The next
              generation of algorithms is{' '}
              <Highlight>post-quantum cryptography</Highlight>, built in large
              part around <Highlight>Learning With Errors (LWE)</Highlight>.
            </ArticleParagraph>

            <ArticleParagraph>
              In its full form, LWE powers modern standards like ML-KEM
              (formerly CRYSTALS-Kyber). The core idea behind it is surprisingly
              simple: hide a secret inside linear equations by adding a small
              amount of{' '}
              <span className="observation-noise font-semibold">noise</span>.
            </ArticleParagraph>

            <ArticleParagraph>
              In this article, we&rsquo;ll tackle a simplified version of that
              problem.
            </ArticleParagraph>

            <ArticleParagraph>
              Full LWE is built around the equation{' '}
              <MathExpr tex="\weights\secret + \noise \equiv \observed \pmod q" />,
              which is used in asymmetric cryptography, where{' '}
              <MathExpr tex="(\weights, \observed)" /> serves as the public key
              and <MathExpr tex="\secret" /> stays private.
            </ArticleParagraph>

            <ArticleParagraph>
              Here, we&rsquo;ll drop the modular arithmetic and keep the secret
              small and binary, working directly with{' '}
              <MathExpr tex="\weights\secret + \noise = \observed" /> so we can
              actually see every bit and every valley.
            </ArticleParagraph>

            <ArticleParagraph>
              From there, we&rsquo;ll rewrite the problem as a{' '}
              <Highlight>QUBO</Highlight> matrix, treat recovering the key as
              finding the lowest point on an energy landscape, and watch
              different solvers search for it.
            </ArticleParagraph>
          </div>
        </header>
        <LweSetup />
        <ConfiguredArticleSections />

        <section aria-labelledby="closing-heading" className="mx-auto mt-16 max-w-3xl border-t border-border-subtle pt-12">
          <h2 id="closing-heading" className="article-heading mb-6 font-medium">
            Finding the minimum isn&rsquo;t always finding the secret
          </h2>

          <div className="space-y-6">
            <ArticleParagraph>
              It is worth separating two different outcomes here.
            </ArticleParagraph>

            <ArticleParagraph>
              Every solver on this page minimizes the QUBO energy{' '}
              <MathExpr tex="\|\weights\candidate - \observed\|^2" />, not the
              distance to the hidden key directly.
            </ArticleParagraph>

            <ArticleParagraph>
              When the{' '}
              <span className="observation-noise font-semibold">noise</span>{' '}
              <MathExpr tex="\noise" /> is small, the true secret{' '}
              <MathExpr tex="\secret" /> sits at the lowest point, so finding
              the global minimum recovers <MathExpr tex="\secret" />.
            </ArticleParagraph>

            <ArticleParagraph>
              If the noise gets large enough, however, a wrong candidate{' '}
              <MathExpr tex="\candidate" /> can end up closer to{' '}
              <MathExpr tex="\observed" /> than the true secret did. In that
              case, even an exact brute-force solver finds the global minimum
              and still returns the wrong key.
            </ArticleParagraph>

            <ArticleParagraph>
              That brings us back to real-world post-quantum cryptography.
              Standards like ML-KEM don&rsquo;t just scale the secret up to
              hundreds of dimensions; they also use non-binary secrets and
              perform every operation modulo a prime <MathExpr tex="q" />.
            </ArticleParagraph>

            <ArticleParagraph>
              Wrapping values around a modulus breaks plain Euclidean distance{' '}
              <MathExpr tex="\|\weights\candidate - \observed\|^2" />{' '}
              altogether, because two numbers that look far apart as integers
              can sit right next to each other on the clock face.
            </ArticleParagraph>

            <ArticleParagraph>
              Still, working with a small binary version makes the core
              mechanism easy to see.
              Adding a small amount of{' '}
              <span className="observation-noise font-semibold">noise</span>{' '}
              turns straightforward linear algebra into a hard combinatorial
              search problem, where brute force quickly runs out of steam and
              heuristic solvers have to navigate a landscape full of local
              traps.
            </ArticleParagraph>
          </div>
        </section>
      </ArticleLayout>
    </MotionConfig>
  )
}

function ConfiguredArticleSections() {
  const { instanceKey } = useLweLab()
  return (
    <div key={instanceKey}>
      <ObservationPreview />
      <GuessScore />
      <CandidateEnergies />
      <SearchSpace />
      <QuboScore />
      <ExhaustiveSearch />
      <AnnealingLandscape />
      <TabuLandscape />
    </div>
  )
}

export default App

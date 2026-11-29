import { useState } from 'react'
import { SearchSpace } from './components/article/SearchSpace'
import { CandidateEnergies } from './components/article/CandidateEnergies'
import { openingGuess } from './components/article/observation-example'
import { MotionConfig } from 'motion/react'
import { ObservationPreview } from './components/article/ObservationPreview'
import { GuessScore } from './components/article/GuessScore'
import { ArticleLayout } from './components/layout/ArticleLayout'
import { ArticleParagraph } from './components/ui/ArticleParagraph'

export function App() {
  const [guess, setGuess] = useState(openingGuess)

  return (
    <MotionConfig reducedMotion="user">
      <ArticleLayout>
        <header className="mx-auto max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-soft px-3 py-1 font-mono text-xs font-medium text-brand">
            Post-Quantum Cryptography · Interactive Explainer &amp; Lab
          </div>

          <h1 className="text-4xl font-medium tracking-tight text-ink sm:text-5xl sm:leading-[1.08]">
            Attacking Learning With Errors via{' '}
            <span className="text-brand">QUBO Optimization</span>
          </h1>

          <ArticleParagraph className="mt-5">
            An interactive visual walkthrough of reducing simplified binary LWE
            instances to Quadratic Unconstrained Binary Optimization, followed
            by a live solver and benchmarking lab.
          </ArticleParagraph>
        </header>
        <ObservationPreview />
        <GuessScore guess={guess} onGuess={setGuess} />
        <CandidateEnergies guess={guess} onGuess={setGuess} />
        <SearchSpace />
      </ArticleLayout>
    </MotionConfig>
  )
}

export default App

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useReducer } from 'react'
import { AppHeader } from '../layout/AppHeader'
import { BruteForceSlide } from './BruteForceSlide'
import { LweSlide } from './LweSlide'
import { deckReducer, initialDeck } from './presentation-deck'
import { annealing, annealingHit, candidates, isTrap, tabu } from './presentation-story'
import { QuboSlide } from './QuboSlide'
import { AnnealingSlide, TabuSlide } from './SolverSlides'
import { SummarySlide } from './SummarySlide'
import './presentation.css'

/** How long an annealing step stays on screen: linger in the trap, hurry once it has settled. */
function annealingDelay(step: number) {
  if (step >= annealingHit) return 120
  return isTrap(annealing.steps[step].state) ? 1000 : 320
}

const slides = [
  { label: 'LWE', last: 0, delay: () => 0 },
  { label: 'QUBO', last: 0, delay: () => 0 },
  { label: 'Brute force', last: candidates.length - 1, delay: () => 110 },
  { label: 'Annealing', last: annealing.steps.length - 1, delay: annealingDelay },
  { label: 'Tabu', last: tabu.steps.length - 1, delay: () => 1900 },
  { label: 'Summary', last: 0, delay: () => 0 },
]
const reducer = deckReducer(slides.map(slide => slide.last))

const nextKeys = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter']
const previousKeys = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace']

export default function Presentation({ onToggleMode }: { onToggleMode: () => void }) {
  const [{ slide, step, playing }, dispatch] = useReducer(reducer, initialDeck)
  const { last } = slides[slide]

  // Every size in the app is in rem, so scaling the root fits slides to any projector.
  useLayoutEffect(() => {
    document.documentElement.classList.add('presenting')
    return () => document.documentElement.classList.remove('presenting')
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => dispatch({ type: 'tick' }), slides[slide].delay(step))
    return () => clearTimeout(timer)
  }, [playing, slide, step])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      // Space and Enter belong to a focused button.
      const onButton = event.target instanceof HTMLElement && event.target.closest('button') !== null
      if (onButton && (event.key === ' ' || event.key === 'Enter')) return
      if (nextKeys.includes(event.key)) dispatch({ type: 'next' })
      else if (previousKeys.includes(event.key)) dispatch({ type: 'previous' })
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const playback = {
    step,
    last,
    playing,
    onSeek: (target: number) => dispatch({ type: 'seek', step: target }),
    onToggle: () => dispatch({ type: 'toggle' }),
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh flex-col bg-page text-ink">
        <AppHeader mode="presentation" onToggleMode={onToggleMode} />
        <main className="deck-stage" aria-label={`Slide ${slide + 1} of ${slides.length}`}>
          {slide === 0 && <LweSlide />}
          {slide === 1 && <QuboSlide />}
          {slide === 2 && <BruteForceSlide {...playback} />}
          {slide === 3 && <AnnealingSlide {...playback} />}
          {slide === 4 && <TabuSlide {...playback} />}
          {slide === 5 && <SummarySlide />}
        </main>
        <nav className="deck-nav" aria-label="Slides">
          <button type="button" className="figure-button" aria-label="Back" title="Back (←)"
            disabled={slide === 0} onClick={() => dispatch({ type: 'previous' })}>
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <ol>
            {slides.map(({ label }, index) => (
              <li key={label}>
                <button type="button" aria-current={index === slide ? 'step' : undefined}
                  onClick={() => dispatch({ type: 'open', slide: index })}>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="figure-button" aria-label="Continue" title="Continue (→)"
            disabled={slide === slides.length - 1} onClick={() => dispatch({ type: 'next' })}>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </MotionConfig>
  )
}

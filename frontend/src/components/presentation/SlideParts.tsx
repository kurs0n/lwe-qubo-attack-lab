import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { FigureButton } from '../ui/FigureButton'

export interface AnimatedSlideProps {
  step: number
  last: number
  playing: boolean
  onSeek: (step: number) => void
  onToggle: () => void
}

/** Title and one short message on the left, one visual on the right. */
export function SplitSlide({ title, message, side, children }: {
  title: string
  message: ReactNode
  side?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="deck-split">
      <div className="grid content-center gap-6">
        <h1 className="deck-title">{title}</h1>
        <p className="deck-message">{message}</p>
        {side}
      </div>
      <div className="grid min-w-0 content-center justify-items-center gap-4">{children}</div>
    </div>
  )
}

export function Readout({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm text-ink-secondary">{label}</dt>
      <dd className="deck-value">{children}</dd>
    </div>
  )
}

/** The candidate as large cells, with the flipped bit highlighted and tabu bits locked. */
export function BitRow({ bits, flipped = null, locked = [] }: {
  bits: readonly number[]
  flipped?: number | null
  locked?: readonly number[]
}) {
  const lockedNames = locked.map(bit => bit + 1).join(', ')
  return (
    <div className="deck-bits" role="img"
      aria-label={`Candidate ${bits.join(' ')}${lockedNames && `, locked bits ${lockedNames}`}`}>
      {bits.map((bit, index) => (
        <span key={index} data-flipped={index === flipped} data-locked={locked.includes(index)}>
          {bit}
          {locked.includes(index) && <Lock className="deck-lock" aria-hidden="true" />}
        </span>
      ))}
    </div>
  )
}

export type StatusTone = 'neutral' | 'trap' | 'found'

export function Status({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <p className="deck-status" data-tone={tone}>{children}</p>
}

export function PlaybackControls({ step, last, playing, onSeek, onToggle }: AnimatedSlideProps) {
  return (
    <div className="flex items-center gap-2">
      <FigureButton icon="minus" label="Previous step" disabled={step === 0} onClick={() => onSeek(step - 1)} />
      <FigureButton icon={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Play'} onClick={onToggle} />
      <FigureButton icon="plus" label="Next step" disabled={step === last} onClick={() => onSeek(step + 1)} />
      <FigureButton icon="reset" label="Back to the start" disabled={step === 0} onClick={() => onSeek(0)} />
      <span className="ml-1 font-mono text-sm text-ink-secondary">{step}/{last}</span>
    </div>
  )
}

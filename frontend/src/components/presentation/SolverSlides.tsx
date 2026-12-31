import { Rotate3d } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { LandscapeCanvas } from '../article/LandscapeCanvas'
import type { AnnealingStep, TabuStep } from '../article/annealing-landscape'
import type { SceneStep } from '../article/annealing-scene'
import { EnergyValue } from '../ui/EnergyValue'
import { MathExpr } from '../ui/MathExpr'
import { annealing, board, energyRange, isTrap, optimum, tabu } from './presentation-story'
import {
  BitRow, PlaybackControls, Readout, SplitSlide, Status, type AnimatedSlideProps, type StatusTone,
} from './SlideParts'

/** Shows the whole map, with the trap behind the ridge and the global minimum in front. */
const START_ROTATION = 110
const DEGREES_PER_PIXEL = 0.45
/** Far enough to keep every corner of the map in view at any angle. */
const CAMERA_DISTANCE = 16
const signed = (value: number) => (value > 0 ? `+${value}` : String(value).replace('-', '−'))

interface StatusText {
  tone: StatusTone
  text: string
}

function annealingStatus(step: AnnealingStep): StatusText {
  if (step.energy === optimum) return { tone: 'found', text: 'Secret found: the lowest point on the map.' }
  if (isTrap(step.state)) return { tone: 'trap', text: 'In a trap: every flip goes uphill.' }
  if (step.deltaE === null) return { tone: 'neutral', text: 'Random start, high temperature.' }
  if (step.deltaE <= 0) return { tone: 'neutral', text: `Downhill (${signed(step.deltaE)}): always accepted.` }
  return { tone: 'neutral', text: `Uphill (${signed(step.deltaE)}): ${step.accepted ? 'accepted by chance' : 'rejected'}.` }
}

function tabuStatus(step: TabuStep): StatusText {
  if (step.energy === optimum) return { tone: 'found', text: 'Secret found: the lowest point on the map.' }
  if (isTrap(step.state)) return { tone: 'trap', text: 'In a trap: every flip goes uphill.' }
  if (step.deltaE === null) return { tone: 'neutral', text: 'Same start as before.' }
  if (step.deltaE > 0) return { tone: 'neutral', text: `Smallest climb out (${signed(step.deltaE)}). The locks block the way back.` }
  return { tone: 'neutral', text: `Best allowed flip (${signed(step.deltaE)}).` }
}

function Landscape({ segments, step, bits, energy, dashedLabel, description }: {
  segments: typeof annealing.segments
  step: SceneStep
  bits: string
  energy: number
  dashedLabel: string
  description: string
}) {
  const [rotation, setRotation] = useState(START_ROTATION)
  const viewRef = useRef<HTMLDivElement>(null)

  // A trackpad pinch arrives as Ctrl + wheel, or as a gesture in Safari, and would zoom the page.
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const blockPinch = (event: Event) => {
      if (!(event instanceof WheelEvent) || event.ctrlKey) event.preventDefault()
    }
    const events = ['wheel', 'gesturestart', 'gesturechange']
    events.forEach(name => view.addEventListener(name, blockPinch, { passive: false }))
    return () => events.forEach(name => view.removeEventListener(name, blockPinch))
  }, [])

  const turn = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const degrees = event.movementX * DEGREES_PER_PIXEL
    setRotation(angle => angle - degrees)
  }

  return (
    <div className="deck-landscape">
      <div ref={viewRef} className="deck-turntable" onPointerMove={turn}
        onPointerDown={event => {
          if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId)
        }}>
        <LandscapeCanvas board={board} segments={segments} step={step} rotation={rotation} distance={CAMERA_DISTANCE}
          label={`${bits} · E = ${energy}`} description={description} />
      </div>
      <ul className="annealing-legend" aria-label="Legend">
        <li className="border-qubo-neg-border bg-qubo-neg-soft text-qubo-neg"><span className="swatch-line bg-qubo-neg" />downhill</li>
        <li className="border-qubo-pos-border bg-qubo-pos-soft text-qubo-pos"><span className="swatch-line bg-qubo-pos" />uphill</li>
        <li className="border-border-strong bg-subtle text-ink-secondary"><span className="swatch-line swatch-dashed" />{dashedLabel}</li>
        <li className="deck-hint"><Rotate3d size="1rem" aria-hidden="true" />drag to rotate</li>
      </ul>
    </div>
  )
}

export function AnnealingSlide(props: AnimatedSlideProps) {
  const step = annealing.steps[props.step]
  const status = annealingStatus(step)
  const scene: SceneStep = {
    move: step.move,
    pathLength: step.pathLength,
    proposals: step.proposal ? [{ ...step.proposal, dashed: step.accepted === false, faint: false }] : [],
    glide: step.accepted && step.proposal ? step.proposal.points : null,
    start: board.markerOf(annealing.steps[0].state),
    best: board.markerOf(step.bestState),
    current: board.markerOf(step.state),
  }

  return (
    <SplitSlide
      title="Simulated annealing"
      message="Sometimes go uphill, less often as it cools."
      side={<>
        <MathExpr display className="my-0 text-[1.35rem]" tex="P(\text{uphill}) = e^{-\Delta E / T}" />
        <BitRow bits={step.state} flipped={step.accepted ? step.variable : null} />
        <dl className="flex gap-10">
          <Readout label="temperature">{step.temperature.toFixed(1)}</Readout>
          <Readout label="energy"><EnergyValue value={step.energy} range={energyRange} /></Readout>
        </dl>
        <Status tone={status.tone}>{status.text}</Status>
      </>}
    >
      <Landscape segments={annealing.segments} step={scene} bits={step.state.join('')} energy={step.energy}
        dashedLabel="rejected" description="Energy landscape with the annealing path" />
      <PlaybackControls {...props} />
    </SplitSlide>
  )
}

export function TabuSlide(props: AnimatedSlideProps) {
  const step = tabu.steps[props.step]
  const status = tabuStatus(step)
  const chosen = step.variable === null ? null : step.flips[step.variable]
  const scene: SceneStep = {
    move: step.move,
    pathLength: step.pathLength,
    proposals: [
      ...step.flips.filter(flip => flip !== chosen).map(flip => ({ ...flip, dashed: flip.tabu, faint: true })),
      ...(chosen ? [{ ...chosen, dashed: false, faint: false }] : []),
    ],
    glide: chosen ? chosen.points : null,
    start: board.markerOf(tabu.steps[0].state),
    best: board.markerOf(step.bestState),
    current: board.markerOf(step.state),
  }

  return (
    <SplitSlide
      title="Tabu search"
      message="Take the best allowed flip, then lock that bit."
      side={<>
        <BitRow bits={step.state} flipped={step.variable} locked={step.tabu} />
        <dl className="flex gap-10">
          <Readout label="bit stays locked">{tabu.tenure} moves</Readout>
          <Readout label="energy"><EnergyValue value={step.energy} range={energyRange} /></Readout>
        </dl>
        <Status tone={status.tone}>{status.text}</Status>
      </>}
    >
      <Landscape segments={tabu.segments} step={scene} bits={step.state.join('')} energy={step.energy}
        dashedLabel="locked" description="Energy landscape with the tabu search path" />
      <PlaybackControls {...props} />
    </SplitSlide>
  )
}

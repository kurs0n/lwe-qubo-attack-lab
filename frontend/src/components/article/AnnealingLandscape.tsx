import { useEffect, useRef, useState } from 'react'
import * as web from '@typegpu/kit/web'
import { ArticleParagraph } from '../ui/ArticleParagraph'
import { BitLengthPicker } from '../ui/BitLengthPicker'
import { CandidateVector } from '../ui/CandidateVector'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import {
  BIT_LENGTHS, DEFAULT_BITS, DEFAULT_RUN_SEED, annealingRun, boardOf, type AnnealingStep, type Board,
} from './annealing-landscape'
import { createScene, type ScenePalette } from './annealing-scene'

const PLAYBACK_MS = 100
const supportsWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator

const legend = [
  { label: 'current', chip: 'border-brand-border bg-brand-soft text-brand', swatch: 'swatch-dot bg-brand' },
  { label: 'best so far', chip: 'border-border-strong bg-subtle text-ink', swatch: 'swatch-dot bg-ink' },
  { label: 'start', chip: 'border-border-strong bg-subtle text-ink-secondary', swatch: 'swatch-dot swatch-ring' },
  { label: 'global minimum', chip: 'border-optimal-border bg-optimal-soft text-optimal', swatch: 'swatch-dot bg-optimal' },
  { label: 'downhill', chip: 'border-qubo-neg-border bg-qubo-neg-soft text-qubo-neg', swatch: 'swatch-line bg-qubo-neg' },
  { label: 'uphill', chip: 'border-qubo-pos-border bg-qubo-pos-soft text-qubo-pos', swatch: 'swatch-line bg-qubo-pos' },
  { label: 'rejected', chip: 'border-border-strong bg-subtle text-ink-secondary', swatch: 'swatch-line swatch-dashed' },
]

function readPalette(): ScenePalette {
  const style = getComputedStyle(document.documentElement)
  const rgb = (name: string) => {
    const hex = style.getPropertyValue(name).trim().slice(1)
    return [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number]
  }
  return {
    low: rgb('--qubo-negative'),
    high: rgb('--qubo-positive'),
    surface: rgb('--bg-surface'),
    ink: rgb('--ink-primary'),
    brand: rgb('--accent-brand'),
    optimal: rgb('--optimal-accent'),
  }
}

function hostLandscape(
  canvas: HTMLCanvasElement,
  board: Board,
  labels: { current: HTMLElement; minimum: HTMLElement },
  onError: (error: unknown) => void,
) {
  const at = [0, 0, 0]
  const options = {
    landscape: board,
    palette: readPalette(),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  return web.host(createScene, options, {
    canvas,
    alphaMode: 'premultiplied',
    onError,
    onFrame: ({ scene }) => {
      for (const [label, point] of [[labels.current, scene.current], [labels.minimum, scene.pinTop]] as const) {
        label.hidden = !scene.view.projectAt(point, at)
        label.style.left = `${at[0] * 100}%`
        label.style.top = `${at[1] * 100}%`
      }
    },
  })
}

function describe(step: AnnealingStep) {
  if (step.variable === null || step.deltaE === null) {
    return 'A random starting guess. The temperature is high, so even large uphill moves are often accepted.'
  }
  const bit = `bit ${step.variable + 1}`
  const jump = step.jump ? ' This neighbour sits elsewhere on the map, so the move arcs over the surface.' : ''
  if (step.deltaE <= 0) {
    return `Flipping ${bit} lowers the energy by ${-step.deltaE}, so the move is always accepted.${jump}`
  }
  const chance = `${((step.acceptanceProbability ?? 0) * 100).toFixed(1)}%`
  const draw = (step.randomDraw ?? 0).toFixed(3)
  return step.accepted
    ? `Flipping ${bit} raises the energy by ${step.deltaE}. At this temperature the chance is ${chance}; the draw ${draw} is below it, so the uphill move is accepted anyway.${jump}`
    : `Flipping ${bit} would raise the energy by ${step.deltaE}. The chance is ${chance}; the draw ${draw} is above it, so the move is rejected and the state stays.${jump}`
}

export function AnnealingLandscape() {
  const [length, setLength] = useState(DEFAULT_BITS)
  const [seed, setSeed] = useState(DEFAULT_RUN_SEED)
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rotation, setRotation] = useState(40)
  const [error, setError] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const currentLabelRef = useRef<HTMLSpanElement>(null)
  const minimumLabelRef = useRef<HTMLSpanElement>(null)
  const hostedRef = useRef<ReturnType<typeof hostLandscape> | null>(null)
  const board = boardOf(length)
  const { energyRange, markerOf } = board
  const run = annealingRun(board, seed)
  const last = run.steps.length - 1
  const step = run.steps[stepIndex]
  const isPlaying = playing && stepIndex < last
  const bits = step.state.join('')

  useEffect(() => {
    const canvas = canvasRef.current
    const current = currentLabelRef.current
    const minimum = minimumLabelRef.current
    if (!canvas || !current || !minimum) return
    const hosted = hostLandscape(canvas, board, { current, minimum }, cause => setError(String(cause)))
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? hosted.resume() : hosted.pause()))
    const theme = new MutationObserver(() => hosted.send(({ scene }) => scene.setPalette(readPalette())))
    visibility.observe(canvas)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    hostedRef.current = hosted
    return () => {
      visibility.disconnect()
      theme.disconnect()
      hosted.destroy()
      hostedRef.current = null
    }
  }, [board])

  useEffect(() => {
    hostedRef.current?.send(({ scene }) => scene.showRun(run.segments))
  }, [run])

  useEffect(() => {
    hostedRef.current?.send(({ scene }) => scene.showStep({
      move: step.move,
      pathLength: step.pathLength,
      proposal: step.proposal && { ...step.proposal, rejected: step.accepted === false },
      start: markerOf(run.steps[0].state),
      best: markerOf(step.bestState),
      current: markerOf(step.state),
    }))
  }, [run, step, markerOf])

  useEffect(() => {
    hostedRef.current?.send(({ scene }) => scene.setYaw((rotation * Math.PI) / 180))
  }, [rotation])

  useEffect(() => {
    if (!isPlaying) return
    const timer = setInterval(() => setStepIndex(index => Math.min(index + 1, last)), PLAYBACK_MS)
    return () => clearInterval(timer)
  }, [isPlaying, last])

  const goTo = (index: number) => {
    setPlaying(false)
    setStepIndex(index)
  }
  const togglePlayback = () => {
    if (!isPlaying && stepIndex === last) setStepIndex(0)
    setPlaying(!isPlaying)
  }
  const retry = () => {
    setSeed(value => value + 1)
    goTo(0)
  }
  const changeLength = (next: number) => {
    setLength(next)
    goTo(0)
  }

  return (
    <div id="simulated-annealing" className="mx-auto max-w-3xl">
      <ArticleParagraph>
        Press play to watch the annealer search, or drag the slider beside the landscape to step through its moves
        one at a time. The slider underneath turns the view.
      </ArticleParagraph>
      <FigureFrame title="Simulated annealing" badge={`seed ${seed}`}
        toolbar={<>
          <FigureButton icon="minus" label="Previous move" disabled={stepIndex === 0} onClick={() => goTo(stepIndex - 1)} />
          <FigureButton icon={isPlaying ? 'pause' : 'play'} label={isPlaying ? 'Pause simulation' : 'Simulate'}
            onClick={togglePlayback} />
          <FigureButton icon="plus" label="Next move" disabled={stepIndex === last} onClick={() => goTo(stepIndex + 1)} />
          <FigureButton icon="reset" label="Retry with a new seed" onClick={retry} />
        </>}
        caption={<>Each of the {2 ** length} cells is one candidate <MathExpr tex="\candidate" />, its height the energy. Rows and columns follow a Gray code, so neighbouring cells differ in one bit; flips that land elsewhere on the map arc over the surface.</>}
      >
        <div className="annealing-landscape">
          <input type="range" min={0} max={last} step={1} value={stepIndex}
            aria-label="Annealing move" aria-orientation="vertical"
            aria-valuetext={`Move ${stepIndex} of ${last}. Candidate ${bits}. Energy ${step.energy}. Lowest energy ${step.bestEnergy}.`}
            onChange={event => goTo(event.currentTarget.valueAsNumber)}
            className="exhaustive-slider w-7 cursor-pointer accent-brand" />
          <div className="annealing-view">
            {supportsWebGPU && !error ? (
              <>
                <canvas ref={canvasRef} aria-label="Energy landscape with the annealing path" role="img" />
                <span ref={currentLabelRef} className="annealing-label border-brand-border text-brand" hidden aria-hidden="true">
                  {bits} · E = {step.energy}
                </span>
                <span ref={minimumLabelRef} className="annealing-label border-optimal-border text-optimal" hidden aria-hidden="true">
                  global min
                </span>
              </>
            ) : (
              <p className="annealing-fallback">{error ?? 'The 3D landscape needs a browser with WebGPU, such as Chrome, Edge or Safari 26.'}</p>
            )}
          </div>
          <BitLengthPicker value={length} options={BIT_LENGTHS} onChange={changeLength} />
        </div>

        <label className="mx-auto mt-4 flex max-w-lg items-center gap-3 font-mono text-xs text-ink-secondary">
          rotate
          <input type="range" min={-180} max={180} step={1} value={rotation}
            onChange={event => setRotation(event.currentTarget.valueAsNumber)}
            className="lab-slider flex-1" />
        </label>

        <ul className="annealing-legend" aria-label="Legend">
          {legend.map(({ label, chip, swatch }) => (
            <li key={label} className={chip}><span className={swatch} />{label}</li>
          ))}
        </ul>

        <div className="mx-auto mt-5 flex max-w-lg flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border-subtle pt-4 text-sm">
          <CandidateVector bits={bits} highlight={step.variable} className="basis-full sm:basis-auto" />
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="T =" />
            <strong className="figure-value">{step.temperature.toFixed(1)}</strong>
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="E_{\mathrm{current}} =" />
            <EnergyValue value={step.energy} range={energyRange} className="min-w-[3ch]" />
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="E_{\min} =" />
            <EnergyValue value={step.bestEnergy} range={energyRange} className="min-w-[3ch]" />
          </span>
        </div>
        <p className="mx-auto mt-3 min-h-[3lh] max-w-lg text-sm leading-relaxed text-ink-secondary" aria-live="polite">
          <span className="mr-2 font-mono text-xs text-ink-muted">move {stepIndex}/{last}</span>
          {describe(step)}
        </p>
      </FigureFrame>
    </div>
  )
}

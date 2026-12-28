import { useState } from 'react'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { BitLengthPicker } from '../ui/BitLengthPicker'
import { CandidateVector } from '../ui/CandidateVector'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { BIT_LENGTHS, DEFAULT_BITS, DEFAULT_RUN_SEED, annealingRun, boardOf, type AnnealingStep } from './annealing-landscape'
import { usePlayback } from '../../hooks/usePlayback'
import { LandscapeCanvas } from './LandscapeCanvas'

const legend = [
  { label: 'current', chip: 'border-brand-border bg-brand-soft text-brand', swatch: 'swatch-dot bg-brand' },
  { label: 'best so far', chip: 'border-border-strong bg-subtle text-ink', swatch: 'swatch-dot bg-ink' },
  { label: 'start', chip: 'border-border-strong bg-subtle text-ink-secondary', swatch: 'swatch-dot swatch-ring' },
  { label: 'global minimum', chip: 'border-optimal-border bg-optimal-soft text-optimal', swatch: 'swatch-dot bg-optimal' },
  { label: 'downhill', chip: 'border-qubo-neg-border bg-qubo-neg-soft text-qubo-neg', swatch: 'swatch-line bg-qubo-neg' },
  { label: 'uphill', chip: 'border-qubo-pos-border bg-qubo-pos-soft text-qubo-pos', swatch: 'swatch-line bg-qubo-pos' },
  { label: 'rejected', chip: 'border-border-strong bg-subtle text-ink-secondary', swatch: 'swatch-line swatch-dashed' },
]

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
  const [rotation, setRotation] = useState(40)
  const board = boardOf(length)
  const { energyRange, markerOf } = board
  const run = annealingRun(board, seed)
  const last = run.steps.length - 1
  const { stepIndex, isPlaying, goTo, toggle } = usePlayback(last)
  const step = run.steps[stepIndex]
  const bits = step.state.join('')
  const sceneStep = {
    move: step.move,
    pathLength: step.pathLength,
    proposals: step.proposal ? [{ ...step.proposal, dashed: step.accepted === false, faint: false }] : [],
    glide: step.accepted && step.proposal ? step.proposal.points : null,
    start: markerOf(run.steps[0].state),
    best: markerOf(step.bestState),
    current: markerOf(step.state),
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
    <section id="simulated-annealing" aria-labelledby="simulated-annealing-heading" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
      <h2 id="simulated-annealing-heading" className="article-heading mb-6 font-medium">
        Escaping traps with randomness
      </h2>

      <div className="space-y-6">
        <ArticleParagraph>
          Turn that 2D grid into a 3D surface where height represents energy,
          and the problem becomes clear. The landscape isn&rsquo;t one smooth
          bowl; it is full of ridges and false valleys. A simple greedy solver
          that only accepts downhill bit flips will slide into the nearest dip
          and stop there, stuck in a <Highlight>local minimum</Highlight> that
          isn&rsquo;t the real secret.
        </ArticleParagraph>

        <ArticleParagraph>
          <Highlight>Simulated annealing</Highlight> is inspired by metallurgy:
          heat a material up, then cool it slowly. From a random starting guess,
          the solver proposes flipping one bit at a time. Any move that lowers
          energy (<MathExpr tex="\Delta E \le 0" />) is always accepted. Moves
          that go <em>uphill</em> (<MathExpr tex="\Delta E > 0" />) can still be
          accepted, with probability:
        </ArticleParagraph>

        <MathExpr display tex="P(\text{accept}) = e^{-\Delta E / T}" />

        <ArticleParagraph>
          While the temperature <MathExpr tex="T" /> is high, even steep climbs
          get accepted often enough to escape local traps. As{' '}
          <MathExpr tex="T" /> cools, uphill moves become rare and the search
          settles into a deep valley. Because a 6-bit state has 6 single-bit
          neighbors (more than the 4 adjacent cells on a flat grid), flips to
          non-adjacent cells are drawn as arcs over the surface.
        </ArticleParagraph>

        <ArticleParagraph>
          Press play to watch the annealer search, or drag the slider beside the
          landscape to step through its moves one at a time. The slider
          underneath turns the view.
        </ArticleParagraph>
      </div>
      <FigureFrame title="Simulated annealing" badge={`seed ${seed}`}
        toolbar={<>
          <FigureButton icon="minus" label="Previous move" disabled={stepIndex === 0} onClick={() => goTo(stepIndex - 1)} />
          <FigureButton icon={isPlaying ? 'pause' : 'play'} label={isPlaying ? 'Pause simulation' : 'Simulate'}
            onClick={toggle} />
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
          <LandscapeCanvas board={board} segments={run.segments} step={sceneStep} rotation={rotation}
            label={`${bits} · E = ${step.energy}`} description="Energy landscape with the annealing path" />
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
    </section>
  )
}

import { Fragment, useState, type CSSProperties } from 'react'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { BitLengthPicker } from '../ui/BitLengthPicker'
import { CandidateVector } from '../ui/CandidateVector'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { BIT_LENGTHS, DEFAULT_BITS, DEFAULT_TABU_SEED, boardOf, tabuRun, type TabuStep } from './annealing-landscape'
import { usePlayback } from '../../hooks/usePlayback'
import { LandscapeCanvas } from './LandscapeCanvas'

const legend = [
  { label: 'current', chip: 'border-brand-border bg-brand-soft text-brand', swatch: 'swatch-dot bg-brand' },
  { label: 'best so far', chip: 'border-border-strong bg-subtle text-ink', swatch: 'swatch-dot bg-ink' },
  { label: 'start', chip: 'border-border-strong bg-subtle text-ink-secondary', swatch: 'swatch-dot swatch-ring' },
  { label: 'global minimum', chip: 'border-optimal-border bg-optimal-soft text-optimal', swatch: 'swatch-dot bg-optimal' },
  { label: 'downhill', chip: 'border-qubo-neg-border bg-qubo-neg-soft text-qubo-neg', swatch: 'swatch-line bg-qubo-neg' },
  { label: 'uphill', chip: 'border-qubo-pos-border bg-qubo-pos-soft text-qubo-pos', swatch: 'swatch-line bg-qubo-pos' },
  { label: 'tabu', chip: 'border-border-strong bg-subtle text-ink-secondary', swatch: 'swatch-line swatch-dashed' },
]

const bitList = (bits: readonly number[]) => {
  const names = bits.map(bit => String(bit + 1))
  return names.length === 1 ? `Bit ${names[0]}` : `Bits ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

function describe(step: TabuStep, n: number, tenure: number) {
  if (step.variable === null || step.deltaE === null) {
    return `A random starting guess. Every move, tabu search checks all ${n} single-bit flips, takes the best allowed one, and then locks that bit for ${tenure} ${tenure === 1 ? 'move' : 'moves'}.`
  }
  const bit = `bit ${step.variable + 1}`
  const locked = step.tabu.length === 0
    ? ''
    : ` ${bitList(step.tabu)} ${step.tabu.length === 1 ? 'is' : 'are'} tabu, so the search can't simply undo a recent flip.`
  if (step.aspiration) {
    return `Bit ${step.variable + 1} is tabu, but flipping it reaches E = ${step.energy}, lower than anything seen so far, so aspiration lets the move through.`
  }
  if (step.tabu.includes(step.variable)) {
    return `Every bit is tabu, so the least harmful flip, ${bit} (${step.deltaE > 0 ? '+' : ''}${step.deltaE}), is taken.`
  }
  if (step.deltaE <= 0) {
    return `Flipping ${bit} lowers the energy by ${-step.deltaE}, the best of the allowed flips.${locked}`
  }
  return `Every allowed flip goes uphill, a dead end for a greedy search. Tabu search climbs anyway, taking the smallest rise: ${bit} (+${step.deltaE}).${locked}`
}

export function TabuLandscape() {
  const [length, setLength] = useState(DEFAULT_BITS)
  const [seed, setSeed] = useState(DEFAULT_TABU_SEED)
  const [rotation, setRotation] = useState(40)
  const board = boardOf(length)
  const { energyRange, markerOf } = board
  const run = tabuRun(board, seed)
  const last = run.steps.length - 1
  const { stepIndex, isPlaying, goTo, toggle } = usePlayback(last)
  const step = run.steps[stepIndex]
  const bits = step.state.join('')
  const chosen = step.variable === null ? null : step.flips[step.variable]
  const sceneStep = {
    move: step.move,
    pathLength: step.pathLength,
    proposals: [
      ...step.flips.filter(flip => flip !== chosen).map(flip => ({ ...flip, dashed: flip.tabu, faint: true })),
      ...(chosen ? [{ ...chosen, dashed: false, faint: false }] : []),
    ],
    glide: chosen ? chosen.points : null,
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
    <section id="tabu-search" aria-labelledby="tabu-search-heading" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
      <h2 id="tabu-search-heading" className="article-heading mb-6 font-medium">
        Escaping traps with memory
      </h2>

      <div className="space-y-6">
        <ArticleParagraph>
          Randomness isn&rsquo;t the only way out of a local minimum.{' '}
          <Highlight>Tabu search</Highlight> uses short-term memory instead.
        </ArticleParagraph>

        <ArticleParagraph>
          From a starting guess, it checks <em>every</em> single-bit flip at
          once and takes the best allowed move, even when every option goes
          uphill. To prevent an immediate retreat into the valley it just left,
          the flipped bit goes onto a{' '}
          <strong className="font-semibold text-ink">tabu list</strong>, locking
          it out for a fixed number of moves called the{' '}
          <strong className="font-semibold text-ink">tenure</strong>.
        </ArticleParagraph>

        <ArticleParagraph>
          There is one exception, called <Highlight>aspiration</Highlight>: if
          flipping a locked bit would beat the lowest energy seen so far in the
          run, the solver overrides the lock and takes it anyway.
        </ArticleParagraph>

        <ArticleParagraph>
          Step through the search below to see every flip it evaluates on the
          surface (faint lines were passed over, dashed lines were tabu).
        </ArticleParagraph>

        <ArticleParagraph>
          The timeline underneath shows which bits are locked at each move. On
          the default 6-bit board, watch the search climb out of a local
          minimum and trigger an aspiration override.
        </ArticleParagraph>
      </div>
      <FigureFrame title="Tabu search" badge={`seed ${seed}`}
        toolbar={<>
          <FigureButton icon="minus" label="Previous move" disabled={stepIndex === 0} onClick={() => goTo(stepIndex - 1)} />
          <FigureButton icon={isPlaying ? 'pause' : 'play'} label={isPlaying ? 'Pause search' : 'Search'} onClick={toggle} />
          <FigureButton icon="plus" label="Next move" disabled={stepIndex === last} onClick={() => goTo(stepIndex + 1)} />
          <FigureButton icon="reset" label="Retry from a new starting guess" onClick={retry} />
        </>}
        caption={<>Faint lines are the flips tabu search weighed and passed over; dashed ones were tabu. From a given starting guess the search is deterministic, so Retry picks a new start.</>}
      >
        <div className="annealing-landscape">
          <input type="range" min={0} max={last} step={1} value={stepIndex}
            aria-label="Tabu search move" aria-orientation="vertical"
            aria-valuetext={`Move ${stepIndex} of ${last}. Candidate ${bits}. Energy ${step.energy}. Lowest energy ${step.bestEnergy}.`}
            onChange={event => goTo(event.currentTarget.valueAsNumber)}
            className="exhaustive-slider w-7 cursor-pointer accent-brand" />
          <LandscapeCanvas board={board} segments={run.segments} step={sceneStep} rotation={rotation}
            label={`${bits} · E = ${step.energy}`} description="Energy landscape with the tabu search path" />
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

        <div className="mx-auto mt-5 max-w-lg">
          <div className="tabu-timeline" aria-hidden="true" style={{ '--moves': last } as CSSProperties}>
            {Array.from({ length: board.n }, (_, bit) => (
              <Fragment key={bit}>
                <span className="tabu-timeline-label">{bit + 1}</span>
                {run.steps.slice(1).map(move => (
                  <span key={move.move} data-tabu={move.tabu.includes(bit)} data-flipped={move.variable === bit}
                    data-aspiration={move.aspiration && move.variable === bit}
                    data-current={move.move === stepIndex} data-future={move.move > stepIndex} />
                ))}
              </Fragment>
            ))}
          </div>
         
        </div>

        <div className="mx-auto mt-5 flex max-w-lg flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border-subtle pt-4 text-sm">
          <CandidateVector bits={bits} highlight={step.variable} className="basis-full sm:basis-auto" />
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="\text{tenure} =" />
            <strong className="figure-value">{run.tenure}</strong>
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
          {describe(step, board.n, run.tenure)}
        </p>
      </FigureFrame>
    </section>
  )
}

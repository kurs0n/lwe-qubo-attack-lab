import { useState, type CSSProperties } from 'react'
import { energyColorStyle } from '../../design/tokens'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { BitLengthPicker } from '../ui/BitLengthPicker'
import { CandidateVector } from '../ui/CandidateVector'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { BIT_LENGTHS, DEFAULT_BITS, boardOf, grayIndex } from './annealing-landscape'

const gray = (value: number) => value ^ (value >> 1)

/**
 * Candidates in Gray-code order, so each step flips one bit, and the scan position of each tile.
 * Tiles share the annealing landscape's layout: the first half of the bits picks the row and the
 * rest the column, both in Gray-code order.
 */
function candidatesOf(length: number) {
  const { qubo, energyRange } = boardOf(length)
  const candidates = Array.from({ length: 2 ** length }, (_, index) => {
    const bits = gray(index).toString(2).padStart(length, '0')
    return { bits, energy: qubo.energy(Array.from(bits, Number)) }
  })
  const columnBits = Math.ceil(length / 2)
  const tiles = Array.from({ length: 2 ** length }, (_, index) =>
    grayIndex((gray(index >> columnBits) << columnBits) | gray(index & (2 ** columnBits - 1))))
  return { candidates, tiles, energies: candidates.map(({ energy }) => energy), energyRange }
}

export function ExhaustiveSearch() {
  const [length, setLength] = useState(DEFAULT_BITS)
  const [step, setStep] = useState(0)
  const { candidates, tiles, energies, energyRange } = candidatesOf(length)
  const columns = 2 ** Math.ceil(length / 2)
  const { bits, energy } = candidates[step]
  const spacedBits = Array.from(bits).join(' ')
  const minimum = Math.min(...energies.slice(0, step + 1))

  return (
    <section id="exhaustive-search" aria-labelledby="exhaustive-search-heading" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
      <h2 id="exhaustive-search-heading" className="article-heading mb-6 font-medium">
        Mapping the search space
      </h2>

      <div className="space-y-6">
        <ArticleParagraph>
          Before running heuristics on{' '}
          <MathExpr tex="Q" className="text-qubo-neg" />, it helps to see what
          the search space looks like. Most binary solvers explore by flipping
          one bit at a time, so instead of listing candidates in a flat row, we
          can fold them onto a 2D grid using a <Highlight>Gray code</Highlight>.
        </ArticleParagraph>

        <ArticleParagraph>
          A Gray code is an ordering where neighboring cells differ by just a
          single bit. Now{' '}
          <span className="font-semibold text-qubo-neg">blue</span> pockets mark
          low-energy valleys and{' '}
          <span className="font-semibold text-qubo-pos">red</span> patches mark
          high-energy peaks.
        </ArticleParagraph>

        <ArticleParagraph>
          Our baseline is <Highlight>exhaustive search</Highlight> (brute
          force): start at one corner, step through every single candidate, and
          remember the lowest energy <MathExpr tex="E_{\min}" /> seen along the
          way.
        </ArticleParagraph>

        <ArticleParagraph>
          For small secrets (<MathExpr tex="n \le 16" />), it is guaranteed to
          find the true global optimum, which makes it our ground truth for
          testing smarter solvers.
        </ArticleParagraph>

        <ArticleParagraph>
          Scrub the slider on the left, then switch between 4, 6, and 8 bits on
          the right. Notice how it has to check every high-energy region one by
          one just to be certain it didn&rsquo;t miss anything.
        </ArticleParagraph>
      </div>

      <FigureFrame title="Exhaustive search"
        toolbar={<FigureButton icon="reset" label="Reset exhaustive search" onClick={() => setStep(0)} />}
        caption={<>Scrub through the {length}-bit candidates in Gray-code order, flipping one bit per step, on the same layout as the annealing landscape below. <MathExpr tex="E_{\min}" /> is the lowest energy seen so far.</>}
      >
        <div className="exhaustive-landscape">
          <input type="range" min={0} max={candidates.length - 1} step={1} value={step}
            aria-label="Exhaustive search progress" aria-orientation="vertical"
            aria-valuetext={`${step + 1} of ${candidates.length} states explored. Candidate ${spacedBits}. Current energy ${energy}. Minimum energy ${minimum}.`}
            onChange={event => setStep(event.currentTarget.valueAsNumber)}
            className="exhaustive-slider w-7 cursor-pointer accent-brand" />
          <div className="exhaustive-board">
            <div className="exhaustive-grid" aria-hidden="true" style={{ '--columns': columns } as CSSProperties}>
              {tiles.map(order => (
                <div key={order} className="exhaustive-tile" data-visited={order <= step} data-current={order === step}
                  style={energyColorStyle(energies[order], energyRange)}>
                  {energies[order]}
                </div>
              ))}
            </div>
          </div>
          <BitLengthPicker value={length} options={BIT_LENGTHS} onChange={next => {
            setLength(next)
            setStep(0)
          }} />
        </div>
        <div className="mx-auto mt-5 flex max-w-lg flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border-subtle pt-4 text-sm">
          <CandidateVector bits={bits} className="basis-full sm:basis-auto" />
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="E_{\mathrm{current}} =" />
            <EnergyValue value={energy} range={energyRange} className="min-w-[3ch]" />
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <MathExpr tex="E_{\min} =" />
            <EnergyValue value={minimum} range={energyRange} className="min-w-[3ch]" />
          </span>
        </div>
      </FigureFrame>
    </section>
  )
}

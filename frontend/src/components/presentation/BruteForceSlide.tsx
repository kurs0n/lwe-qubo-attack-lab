import type { CSSProperties } from 'react'
import { energyColorStyle } from '../../design/tokens'
import { EnergyValue } from '../ui/EnergyValue'
import { MathExpr } from '../ui/MathExpr'
import { candidates, energyRange, gridColumns, instance, secret, tiles } from './presentation-story'
import { BitRow, PlaybackControls, Readout, SplitSlide, Status, type AnimatedSlideProps } from './SlideParts'

export function BruteForceSlide(props: AnimatedSlideProps) {
  const { step, last } = props
  const best = candidates.slice(0, step + 1).reduce((low, next) => (next.energy < low.energy ? next : low))
  const done = step === last

  return (
    <SplitSlide
      title="Brute force"
      message={<>
        Check all <MathExpr tex={`2^{${instance.n}} = ${candidates.length}`} /> candidates.
        Each extra bit doubles the work.
      </>}
      side={<>
        <div className="grid gap-2">
          <span className="text-sm text-ink-secondary">best so far</span>
          <BitRow bits={best.bits} />
        </div>
        <dl className="flex gap-10">
          <Readout label="checked">{step + 1} / {candidates.length}</Readout>
          <Readout label="lowest energy"><EnergyValue value={best.energy} range={energyRange} /></Readout>
        </dl>
        <Status tone={done ? 'found' : 'neutral'}>
          {done ? `Lowest of all ${candidates.length}, and it ${best.bits.join('') === secret ? 'is' : 'is not'} the secret.` : 'Certain only after checking everything.'}
        </Status>
      </>}
    >
      <div className="deck-grid exhaustive-grid" aria-hidden="true" style={{ '--columns': gridColumns } as CSSProperties}>
        {tiles.map(order => {
          const visited = order <= step
          const { bits, energy } = candidates[order]
          return (
            <div key={order} className="exhaustive-tile" data-visited={visited} data-current={order === step && !done}
              data-found={done && bits === best.bits} data-unknown={!visited}
              style={visited ? energyColorStyle(energy, energyRange) : undefined}>
              {visited && energy}
            </div>
          )
        })}
      </div>
      <PlaybackControls {...props} />
    </SplitSlide>
  )
}

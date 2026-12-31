import { useState, type CSSProperties } from 'react'
import { BitSwitch } from '../ui/BitSwitch'
import { EnergyValue } from '../ui/EnergyValue'
import { MathExpr } from '../ui/MathExpr'
import { energyRange, instance, qubo, annealing } from './presentation-story'
import { SplitSlide } from './SlideParts'

const formatted = (value: number) => String(value).replace('-', '−')

export function QuboSlide() {
  const [guess, setGuess] = useState<readonly number[]>(annealing.steps[0].state)
  const energy = qubo.energy(guess)
  const active = energy - qubo.offset

  return (
    <SplitSlide
      title="Rewriting the attack as QUBO"
      message="The best guess has the lowest energy."
      side={<>
        <MathExpr display className="my-0 text-[1.35rem]"
          tex="\begin{aligned}E(\candidate) &= \|\weights\candidate - \observed\|^2 \\ &= \candidate^T Q\,\candidate + \observed^T\observed\end{aligned}" />
        <div className="deck-sum" role="status" aria-atomic="true">
          <span><small>offset</small>{qubo.offset}</span>
          <span>{active < 0 ? '−' : '+'}</span>
          <span><small>active cells</small>{Math.abs(active)}</span>
          <span>=</span>
          <span><small>energy</small><EnergyValue value={energy} range={energyRange} /></span>
        </div>
      </>}
    >
      <div className="qubo-equation deck-qubo" style={{ '--qubo-size': instance.n } as CSSProperties}>
        <div className="qubo-bits operand-secret" role="group" aria-label="Candidate bits">
          {guess.map((bit, col) => (
            <div key={col} className="grid justify-items-center">
              <BitSwitch bit={bit} label={`Candidate bit ${col + 1}`}
                onToggle={() => setGuess(bits => bits.map((value, i) => (i === col ? 1 - value : value)))} />
            </div>
          ))}
        </div>
        <div className="qubo-row-labels text-brand" aria-hidden="true">
          {guess.map((bit, row) => <span key={row}>{bit}</span>)}
        </div>
        <div className="operand-brackets qubo-matrix">
          <table className="qubo-table" aria-label="QUBO matrix Q">
            <tbody>
              {qubo.matrix.map((row, i) => (
                <tr key={i}>
                  {row.map((value, j) => (
                    <td key={j} data-lower={j < i} data-sign={value < 0 ? 'negative' : 'positive'}
                      data-active={j >= i && guess[i] === 1 && guess[j] === 1}>
                      {j >= i && formatted(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <MathExpr tex="Q" className="qubo-equation-label operand-label" />
      </div>
    </SplitSlide>
  )
}

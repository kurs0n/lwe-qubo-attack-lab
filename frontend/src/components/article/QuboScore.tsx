import { useState } from 'react'
import { lweToQUBO } from '@lwe-qubo/core/qubo'
import { AnimatedValue } from '../ui/AnimatedValue'
import { BitSwitch } from '../ui/BitSwitch'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { observations, openingGuess, weights } from './observation-example'

const qubo = lweToQUBO(weights, observations)
const cells = qubo.matrix.map((row, i) => row.map((value, j) => ({
  row: i, col: j, value,
  signed: value === 0 ? '0' : `${value < 0 ? '−' : '+'}${Math.abs(value)}`,
})))

export function QuboScore() {
  const [guess, setGuess] = useState(openingGuess)
  const active = cells.map(row => row.map(cell =>
    cell.row <= cell.col && guess[cell.row] === 1 && guess[cell.col] === 1))
  const terms = cells.flat().filter(cell => active[cell.row][cell.col])
  const orderedTerms = [...terms.filter(cell => cell.row === cell.col), ...terms.filter(cell => cell.row !== cell.col)]
  const energy = terms.reduce((sum, cell) => sum + cell.value, qubo.offset)

  return (
    <div id="qubo-score" className="mx-auto max-w-3xl scroll-mt-20">
      <FigureFrame title="Score a guess with QUBO" toolbar={
        <FigureButton icon="reset" label="Retry with the opening guess" onClick={() => setGuess(openingGuess)} />
      }>
        <table className="qubo-table operand-secret" aria-label="QUBO coefficients by bit">
          <thead>
            <tr>
              <td />
              {guess.map((bit, col) => (
                <th key={col} scope="col">
                  <div className="grid justify-items-center gap-2">
                    <BitSwitch bit={bit} label={`Candidate bit ${col + 1}`}
                      onToggle={() => setGuess(bits => bits.map((value, i) => i === col ? 1 - value : value))} />
                    Bit {col + 1}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cells.map((row, i) => (
              <tr key={i}>
                <th scope="row">Bit {i + 1}</th>
                {row.map(cell => (
                  <td key={cell.col} data-active={active[i][cell.col]} data-lower={cell.col < i}
                    data-sign={cell.value < 0 ? 'negative' : 'positive'}>
                    {cell.signed}
                    {cell.col >= i && <span className="sr-only">{active[i][cell.col] ? ', included' : ', inactive'}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="qubo-sum flex flex-wrap items-end justify-center gap-x-2 gap-y-3 border-t border-border-subtle pt-4 font-mono" role="status" aria-atomic="true">
          <span className="grid justify-items-center"><small>Offset</small>{qubo.offset}</span>
          {orderedTerms.map(cell => (
            <span key={`${cell.row}-${cell.col}`} className="grid justify-items-center"
              data-sign={cell.value < 0 ? 'negative' : 'positive'}>
              <small>Q<sub>{cell.row + 1}{cell.col + 1}</sub></small>{cell.signed}
            </span>
          ))}
          <span>=</span>
          <span className="grid justify-items-center">
            <small>Energy</small>
            <strong className="text-xl leading-6 text-brand"><AnimatedValue value={energy} /></strong>
          </span>
        </div>
      </FigureFrame>
    </div>
  )
}

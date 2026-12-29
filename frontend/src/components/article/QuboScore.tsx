import { useState, type CSSProperties } from 'react'
import { ArticleParagraph, Highlight } from '../ui/ArticleParagraph'
import { BitSwitch } from '../ui/BitSwitch'
import { EnergyValue } from '../ui/EnergyValue'
import { FigureButton } from '../ui/FigureButton'
import { FigureFrame } from '../ui/FigureFrame'
import { MathExpr } from '../ui/MathExpr'
import { useLweLab } from './lwe-lab-context'
import { enumerateCandidates } from './observation-example'

export function QuboScore() {
  const { qubo, instance } = useLweLab()
  const cells = qubo.matrix.map((row, i) => row.map((value, j) => ({
    row: i, col: j, value,
    signed: value === 0 ? '0' : `${value < 0 ? '−' : '+'}${Math.abs(value)}`,
  })))
  const energyRange = (() => {
    const energies = enumerateCandidates(instance.n, bits => qubo.energy(bits)).map(candidate => candidate.energy)
    return { min: Math.min(...energies), max: Math.max(...energies) }
  })()
  const [guess, setGuess] = useState(() => Array(instance.n).fill(0))
  const active = cells.map(row => row.map(cell =>
    cell.row <= cell.col && guess[cell.row] === 1 && guess[cell.col] === 1))
  const terms = cells.flat().filter(cell => active[cell.row][cell.col])
  const orderedTerms = [...terms.filter(cell => cell.row === cell.col), ...terms.filter(cell => cell.row !== cell.col)]
  const energy = terms.reduce((sum, cell) => sum + cell.value, qubo.offset)

  return (
    <section id="qubo-score" aria-labelledby="qubo-score-heading" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
      <h2 id="qubo-score-heading" className="article-heading mb-6 font-medium">
        Rewriting the attack as QUBO
      </h2>

      <ArticleParagraph>
        <Highlight>QUBO</Highlight> stands for <em>Quadratic Unconstrained Binary
        Optimization</em>: minimize a quadratic score over binary variables,
        with everything packed into a single square matrix{' '}
        <MathExpr tex="Q" className="text-qubo-neg" />. Our energy formula is
        already almost there. Expand the squared norm the same way you would
        expand <MathExpr tex="(x - y)^2" />:
      </ArticleParagraph>

      <MathExpr
        display
        tex="\|\weights\candidate - \observed\|^2 = \candidate^T(\weights^T\weights)\candidate - 2(\weights^T\observed)^T\candidate + \observed^T\observed"
      />

      <ArticleParagraph>
        Look at the three pieces. First,{' '}
        <MathExpr tex="\observed^T\observed" /> doesn&rsquo;t depend on{' '}
        <MathExpr tex="\candidate" /> at all. It is just a constant offset (
        <code className="text-[0.9em] text-ink">{qubo.offset}</code> for this
        instance) that shifts every guess by the same amount without changing
        which one wins.
      </ArticleParagraph>

      <ArticleParagraph>
        Second, because every bit is{' '}
        <code className="text-[0.9em] text-ink">0</code> or{' '}
        <code className="text-[0.9em] text-ink">1</code>, squaring it does
        nothing: <MathExpr tex="\candidate_i^2 = \candidate_i" />. That lets us
        fold the linear <MathExpr tex="-2(\weights^T\observed)_i\candidate_i" />{' '}
        terms directly onto the diagonal of{' '}
        <MathExpr tex="Q" className="text-qubo-neg" />, and combine each
        symmetric off-diagonal pair{' '}
        <MathExpr tex="(\weights^T\weights)_{ij}" /> and{' '}
        <MathExpr tex="(\weights^T\weights)_{ji}" /> into the upper triangle:
      </ArticleParagraph>

      <MathExpr
        display
        tex="Q_{ii} = (\weights^T\weights)_{ii} - 2(\weights^T\observed)_i, \qquad Q_{ij} = 2(\weights^T\weights)_{ij} \;\;(i < j)"
      />

      <ArticleParagraph className="mt-6">
        With that, the entire attack collapses into{' '}
        <MathExpr tex="E(\candidate) = \candidate^T Q \candidate + \observed^T\observed" />.
        In the matrix below, switching a bit{' '}
        <MathExpr tex="\candidate_i" /> to{' '}
        <code className="text-[0.9em] text-ink">1</code> activates its{' '}
        <span className="font-semibold text-qubo-neg">diagonal cell</span>{' '}
        <MathExpr tex="Q_{ii}" /> (pulling the energy down), while switching on{' '}
        <em>two</em> bits also activates their{' '}
        <span className="font-semibold text-qubo-pos">coupling cell</span>{' '}
        <MathExpr tex="Q_{ij}" /> (penalizing overshooting{' '}
        <MathExpr tex="\observed" />). Toggle any guess below and compare the
        total with{' '}
        <a href="#score-a-guess" className="underline decoration-border-strong underline-offset-4 hover:decoration-brand">Score a guess</a>{' '}
        above. It gives the exact same energy every time.
      </ArticleParagraph>

      <FigureFrame title="Score a guess with QUBO" toolbar={
        <FigureButton icon="reset" label="Reset candidate" onClick={() => setGuess(Array(instance.n).fill(0))} />
      }>
        <div className="qubo-equation" style={{ '--qubo-size': instance.n } as CSSProperties}>
          <div className="qubo-bits operand-secret" role="group" aria-label="Candidate bits">
            {guess.map((bit, col) => (
              <div key={col} className="grid justify-items-center gap-2">
                <BitSwitch bit={bit} label={`Candidate bit ${col + 1}`}
                  onToggle={() => setGuess(bits => bits.map((value, i) => i === col ? 1 - value : value))} />
                <span aria-hidden="true"><MathExpr tex={`\\candidate_{${col + 1}}`} className="text-brand" /></span>
              </div>
            ))}
          </div>
          <div className="qubo-row-labels" aria-hidden="true">
            {cells.map((_, row) => (
              <MathExpr key={row} tex={`\\candidate_{${row + 1}}`} className="text-brand" />
            ))}
          </div>
          <div className="operand-brackets qubo-matrix">
            <table className="qubo-table" aria-label={`QUBO coefficients for ${instance.n} candidate bits`}>
              <tbody>
                {cells.map((row, i) => (
                  <tr key={i}>
                    {row.map(cell => (
                      <td key={cell.col} data-active={active[i][cell.col]} data-lower={cell.col < i}
                        data-sign={cell.value < 0 ? 'negative' : 'positive'}>
                        {cell.signed.replace(/^\+/, '')}
                        {cell.col >= i && <span className="sr-only">{active[i][cell.col] ? ', included' : ', inactive'}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <MathExpr tex="Q" className="qubo-equation-label operand-label" />
        </div>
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
            <EnergyValue value={energy} range={energyRange} />
          </span>
        </div>
      </FigureFrame>
    </section>
  )
}

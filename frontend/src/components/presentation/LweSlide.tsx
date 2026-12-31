import type { CSSProperties, ReactNode } from 'react'
import { MathExpr } from '../ui/MathExpr'
import { instance } from './presentation-story'

const formatted = (value: number) => String(value).replace('-', '−')

function Operand({ symbol, kind, note, children }: {
  symbol: string
  kind: 'weights' | 'secret' | 'noise' | 'output'
  note: string
  children: ReactNode
}) {
  return (
    <div className={`operand operand-${kind}`} role="group" aria-label={note}>
      <MathExpr tex={symbol} className="operand-label" />
      <div className="operand-brackets">{children}</div>
      <span className="deck-note">{note}</span>
    </div>
  )
}

const entries = (values: readonly number[]) => values.map((value, row) => (
  <span key={row}>{formatted(value)}</span>
))

export function LweSlide() {
  const { A, secret, error, b, n, m } = instance
  return (
    <div className="grid h-full content-center justify-items-center gap-8 text-center">
      <h1 className="deck-title">The LWE instance</h1>
      <p className="deck-message">
        <MathExpr tex="\weights" /> and <MathExpr tex="\observed" /> are public.
        Goal: recover the secret <MathExpr tex="\secret" />.
      </p>
      <div className="deck-equation" style={{ '--matrix-columns': n, '--matrix-rows': m } as CSSProperties}>
        <Operand symbol="\weights" kind="weights" note="public">
          {A.map((row, i) => (
            <div className="weight-row" key={i}>
              {entries(row)}
            </div>
          ))}
        </Operand>
        <span className="deck-operator">·</span>
        <Operand symbol="\secret" kind="secret" note="secret bits">{entries(secret)}</Operand>
        <span className="deck-operator">+</span>
        <Operand symbol="\noise" kind="noise" note="noise">{entries(error)}</Operand>
        <span className="deck-operator">=</span>
        <Operand symbol="\observed" kind="output" note="public">{entries(b)}</Operand>
      </div>
    </div>
  )
}

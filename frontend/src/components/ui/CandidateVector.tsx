import { cn } from '../../lib/cn'
import { MathExpr } from './MathExpr'

interface CandidateVectorProps {
  bits: string
  /** Index of a bit to highlight, such as the one a solver proposes to flip. */
  highlight?: number | null
  className?: string
}

export function CandidateVector({ bits, highlight, className }: CandidateVectorProps) {
  const spacedBits = bits.split('').join(' ')

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm', className)} role="img" aria-label={`Candidate ${spacedBits}`}>
      <MathExpr tex="\candidate =" />
      <span className="operand-brackets operand-secret font-mono text-base font-semibold whitespace-pre">
        <span>
          {Array.from(bits, (bit, index) => (
            <span key={index}>
              {index > 0 && ' '}
              <span className="candidate-bit" data-highlight={index === highlight}>{bit}</span>
            </span>
          ))}
        </span>
      </span>
    </span>
  )
}

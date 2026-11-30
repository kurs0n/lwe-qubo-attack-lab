import { cn } from '../../lib/cn'
import { MathExpr } from './MathExpr'

interface CandidateVectorProps {
  bits: string
  className?: string
}

export function CandidateVector({ bits, className }: CandidateVectorProps) {
  const spacedBits = bits.split('').join(' ')

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm', className)} role="img" aria-label={`Candidate ${spacedBits}`}>
      <MathExpr tex="\candidate =" />
      <span className="operand-brackets operand-secret font-mono text-base font-semibold whitespace-pre">{spacedBits}</span>
    </span>
  )
}

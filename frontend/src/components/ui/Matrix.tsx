import { MathExpr } from './MathExpr'
import { cn } from '../../lib/cn'

interface MatrixProps {
  values: readonly (readonly number[])[]
  className?: string
}

export function Matrix({ values, className }: MatrixProps) {
  const rows = values.map((row) => row.join(' & ')).join(' \\\\ ')
  return (
    <MathExpr
      tex={`\\begin{bmatrix}${rows}\\end{bmatrix}`}
      className={cn('article-matrix', className)}
    />
  )
}

export function Vector({ values, className }: { values: readonly number[]; className?: string }) {
  return <Matrix values={values.map((value) => [value])} className={className} />
}

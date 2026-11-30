import { energyColorStyle, type EnergyRange } from '../../design/tokens'
import { cn } from '../../lib/cn'
import { AnimatedValue } from './AnimatedValue'

interface EnergyValueProps {
  value: number
  range: EnergyRange
  className?: string
}

export function EnergyValue({ value, range, className }: EnergyValueProps) {
  return (
    <strong className={cn('figure-value energy-value', className)} style={energyColorStyle(value, range)}>
      <AnimatedValue value={value} />
    </strong>
  )
}

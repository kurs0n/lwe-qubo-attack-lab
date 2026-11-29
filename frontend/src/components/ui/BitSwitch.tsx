import { motion, useReducedMotion } from 'motion/react'
import { SPRINGS } from '../../design/motion'

interface BitSwitchProps {
  bit: number
  label: string
  onToggle: () => void
}

export function BitSwitch({ bit, label, onToggle }: BitSwitchProps) {
  const reducedMotion = useReducedMotion()
  return (
    <motion.button
      whileTap={reducedMotion ? undefined : { scale: 0.92 }}
      transition={SPRINGS.snappy}
      type="button"
      className="secret-bit"
      aria-label={label}
      aria-pressed={Boolean(bit)}
      onClick={onToggle}
    >
      <span className="bit-window" aria-hidden="true">
        <span className="bit-reel">
          <span>0</span><span>1</span>
        </span>
      </span>
    </motion.button>
  )
}

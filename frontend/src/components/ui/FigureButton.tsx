import { Minus, Plus, RotateCw } from 'lucide-react'

const icons = { reset: RotateCw, plus: Plus, minus: Minus }

interface FigureButtonProps {
  icon: keyof typeof icons
  label: string
  onClick: () => void
  disabled?: boolean
}

export function FigureButton({ icon, label, onClick, disabled }: FigureButtonProps) {
  const Icon = icons[icon]

  return (
    <button
      type="button"
      className="figure-button motion-safe:enabled:active:scale-95"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  )
}

import { useState } from 'react'

const formatValue = (value: number) => String(value).replace('-', '−')

export function AnimatedValue({ value, format = formatValue }: { value: number, format?: (value: number) => string }) {
  const [roll, setRoll] = useState({ from: value, to: value })
  if (value !== roll.to) setRoll({ from: roll.to, to: value })

  return (
    <span className="value-window">
      <span key={value} className="changing-value" data-roll={
        roll.from === value ? undefined : value > roll.from ? 'up' : 'down'
      }>
        {roll.from !== value && (
          <span className="outgoing-value" aria-hidden="true"
            data-value={format(roll.from)} />
        )}
        {format(value)}
      </span>
    </span>
  )
}

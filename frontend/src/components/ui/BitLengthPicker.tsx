interface BitLengthPickerProps {
  value: number
  options: readonly number[]
  onChange: (length: number) => void
}

export function BitLengthPicker({ value, options, onChange }: BitLengthPickerProps) {
  return (
    <div className="bit-length-picker" role="group" aria-label="Secret length in bits">
      {options.map(length => (
        <button key={length} type="button" className="figure-button motion-safe:enabled:active:scale-95"
          aria-pressed={length === value} aria-label={`${length} bits`} title={`${length} bits`}
          onClick={() => onChange(length)}>
          {length}
        </button>
      ))}
    </div>
  )
}

import { formatCm } from '@/core/lib/units'
import { onlyNumber, parseNumber } from '@/core/lib/numbers'
import { TextField } from '@/design'

export interface Limits {
  min: number
  max: number
}

/** `null` si está vacío o fuera de lo posible. */
export function parseCm(text: string, { min, max }: Limits): number | null {
  const value = parseNumber(text)
  return value !== null && value >= min && value <= max ? value : null
}

interface CmFieldProps {
  label: string
  hint?: string
  text: string
  limits: Limits
  autoFocus?: boolean
  onChange: (text: string) => void
}

export function CmField({ label, hint, text, limits, autoFocus, onChange }: CmFieldProps) {
  const wrong = parseNumber(text) !== null && parseCm(text, limits) === null
  return (
    <TextField
      label={`${label} en cm`}
      inputMode="decimal"
      autoComplete="off"
      maxLength={5}
      autoFocus={autoFocus}
      value={text}
      hint={wrong ? `Entre ${limits.min} y ${formatCm(limits.max)}.` : hint}
      onChange={(event) => onChange(onlyNumber(event.target.value))}
    />
  )
}

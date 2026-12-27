import type { ActivityKind } from '@/core/db/schema'
import { fieldNumber, onlyNumber, parseNumber } from '@/core/lib/numbers'
import { Stepper, TextField } from '@/design'
import { activities } from '../domain/activities'
import css from './Activities.module.css'

export function DurationField({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  return (
    <div className={css.duration}>
      <span>Duración</span>
      <Stepper label="minutos" unit="min" step={5} min={5} max={900} value={minutes} onChange={onChange} />
    </div>
  )
}

const perUnit = (kind: ActivityKind) => (activities[kind].distance === 'm' ? 1 : 1000)

export const distanceText = (meters: number, kind: ActivityKind) => fieldNumber(meters / perUnit(kind))
export const distanceMeters = (text: string, kind: ActivityKind) => Math.round((parseNumber(text) ?? 0) * perUnit(kind))

interface DistanceFieldProps {
  kind: ActivityKind
  value: string
  onChange: (text: string) => void
}

/** Solo aparece en las actividades que se miden en distancia. */
export function DistanceField({ kind, value, onChange }: DistanceFieldProps) {
  const unit = activities[kind].distance
  if (!unit) return null
  return (
    <TextField
      label={`Distancia en ${unit === 'm' ? 'metros' : 'kilómetros'}, si la sabes`}
      inputMode="decimal"
      enterKeyHint="done"
      autoComplete="off"
      maxLength={6}
      value={value}
      onChange={(event) => onChange(onlyNumber(event.target.value))}
    />
  )
}

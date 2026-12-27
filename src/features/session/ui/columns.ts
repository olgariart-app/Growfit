import type { Equipment, SessionExercise, SetRecord, WeightUnit } from '@/core/db/schema'
import { displayWeight, fromUnit, weightStep } from '@/core/lib/units'

export interface Column {
  key: 'weightKg' | 'reps' | 'minutes' | 'seconds' | 'meters'
  title: string
  whole?: boolean
  max: number
  read: (set: SetRecord) => number
  write: (value: number, set: SetRecord) => Partial<SetRecord>
  /** Salto de los botones de más y menos. */
  step: (value: number, equipment: Equipment, unit: WeightUnit) => number
}

export function columnsFor(measure: SessionExercise['measure'], unit: WeightUnit): Column[] {
  const reps: Column = { key: 'reps', title: 'Reps', whole: true, max: 999, read: (set) => set.reps, write: (value) => ({ reps: value }), step: () => 1 }
  const weight: Column = {
    key: 'weightKg',
    title: measure === 'assisted' ? `Ayuda (${unit})` : unit,
    max: 2000,
    read: (set) => displayWeight(set.weightKg, unit),
    write: (value) => ({ weightKg: fromUnit(value, unit) }),
    step: (value, equipment) => weightStep(equipment, fromUnit(value, unit), unit),
  }
  switch (measure) {
    case 'load':
    case 'assisted':
      return [weight, reps]
    case 'reps':
      return [reps]
    case 'time':
      return [{ key: 'seconds', title: 'Segundos', whole: true, max: 7200, read: (set) => set.seconds ?? 0, write: (seconds) => ({ seconds }), step: () => 5 }]
    case 'cardio':
      return [
        {
          key: 'minutes',
          title: 'Minutos',
          max: 600,
          read: (set) => Math.round((set.seconds ?? 0) / 6) / 10,
          write: (minutes) => ({ seconds: Math.round(minutes * 60) }),
          step: () => 1,
        },
        {
          key: 'meters',
          title: 'km',
          max: 500,
          read: (set) => (set.meters ?? 0) / 1000,
          write: (km) => ({ meters: Math.round(km * 1000) }),
          step: () => 0.1,
        },
      ]
  }
}

/** El peso nuevo pasa a las series siguientes sin marcar: casi siempre se repite. */
export function writeSet(sets: SetRecord[], index: number, column: Column, value: number): SetRecord[] {
  const edited = sets[index]
  if (!edited) return sets
  const changes = column.write(value, edited)
  const carries = column.key === 'weightKg' && edited.kind === 'normal' && !edited.done
  return sets.map((set, other) =>
    other === index || (carries && other > index && !set.done && set.kind === 'normal') ? { ...set, ...changes } : set,
  )
}

export function addSet(sets: SetRecord[]): SetRecord[] {
  const model = sets.at(-1)
  if (!model) return [{ kind: 'normal', weightKg: 0, reps: 8, done: false }]
  const { doneAt: _doneAt, ...values } = model
  return [...sets, { ...values, kind: 'normal', done: false }]
}

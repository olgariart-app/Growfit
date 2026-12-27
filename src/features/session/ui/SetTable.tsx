import { Minus, Plus } from '@phosphor-icons/react'
import type { SessionExercise, SetRecord, WeightUnit } from '@/core/db/schema'
import { displayWeight, fromUnit } from '@/core/lib/units'
import { CheckToggle, cx } from '@/design'
import { effectiveSets, type PastExercise } from '../domain/history'
import { NumberField } from './NumberField'
import css from './Session.module.css'

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

interface SetTableProps {
  entry: SessionExercise
  /** La vez anterior, para verla junto a lo de hoy. */
  last?: PastExercise
  unit: WeightUnit
  onChangeSets: (change: (sets: SetRecord[]) => SetRecord[]) => void
  onToggle: (index: number, done: boolean) => void
}

interface Column {
  key: 'weightKg' | 'reps' | 'minutes' | 'seconds' | 'meters'
  title: string
  whole?: boolean
  max: number
  read: (set: SetRecord) => number
  write: (value: number, set: SetRecord) => Partial<SetRecord>
}

function columnsFor(measure: SessionExercise['measure'], unit: WeightUnit): Column[] {
  const reps: Column = { key: 'reps', title: 'Reps', whole: true, max: 999, read: (set) => set.reps, write: (value) => ({ reps: value }) }
  const weight: Column = {
    key: 'weightKg',
    title: measure === 'assisted' ? `Ayuda (${unit})` : unit,
    max: 2000,
    read: (set) => displayWeight(set.weightKg, unit),
    write: (value) => ({ weightKg: fromUnit(value, unit) }),
  }
  switch (measure) {
    case 'load':
    case 'assisted':
      return [weight, reps]
    case 'reps':
      return [reps]
    case 'time':
      return [{ key: 'seconds', title: 'Segundos', whole: true, max: 7200, read: (set) => set.seconds ?? 0, write: (seconds) => ({ seconds }) }]
    case 'cardio':
      return [
        {
          key: 'minutes',
          title: 'Minutos',
          max: 600,
          read: (set) => Math.round((set.seconds ?? 0) / 6) / 10,
          write: (minutes) => ({ seconds: Math.round(minutes * 60) }),
        },
        {
          key: 'meters',
          title: 'km',
          max: 500,
          read: (set) => (set.meters ?? 0) / 1000,
          write: (km) => ({ meters: Math.round(km * 1000) }),
        },
      ]
  }
}

export function SetTable({ entry, last, unit, onChangeSets, onToggle }: SetTableProps) {
  const columns = columnsFor(entry.measure, unit)
  const before = last ? effectiveSets(last.exercise) : []
  let position = 0

  /** El peso nuevo pasa a las series siguientes sin marcar: casi siempre se repite. */
  const write = (index: number, column: Column, value: number) =>
    onChangeSets((sets) => {
      const edited = sets[index]
      if (!edited) return sets
      const changes = column.write(value, edited)
      const carries = column.key === 'weightKg' && edited.kind === 'normal' && !edited.done
      return sets.map((set, other) =>
        other === index || (carries && other > index && !set.done && set.kind === 'normal') ? { ...set, ...changes } : set,
      )
    })

  const addSet = () =>
    onChangeSets((sets) => {
      const model = sets.at(-1)
      if (!model) return [{ kind: 'normal', weightKg: 0, reps: 8, done: false }]
      const { doneAt: _doneAt, ...values } = model
      return [...sets, { ...values, kind: 'normal', done: false }]
    })

  return (
    <div className={css.table} style={{ '--columns': columns.length } as React.CSSProperties}>
      <div className={css.tableHead} aria-hidden="true">
        <span />
        {columns.map(({ key, title }) => (
          <span key={key}>{title}</span>
        ))}
        <span />
      </div>
      {entry.sets.map((set, index) => {
        const warmup = set.kind === 'warmup'
        if (!warmup) position += 1
        const name = warmup ? 'Calentamiento' : `Serie ${position}`
        const past = warmup ? undefined : before[position - 1]
        return (
          <div key={index} className={cx(css.set, set.done && css.setDone)} role="group" aria-label={name}>
            <button
              type="button"
              className={cx(css.setNumber, warmup && css.warmup)}
              aria-label={`${name}. ${warmup ? 'Cambiar a serie normal' : 'Cambiar a calentamiento'}`}
              onClick={() =>
                onChangeSets((sets) =>
                  sets.map((other, i) => (i === index ? { ...other, kind: warmup ? 'normal' : 'warmup' } : other)),
                )
              }
            >
              {warmup ? 'C' : position}
            </button>
            {columns.map((column) => (
              <NumberField
                key={column.key}
                label={`${column.title}, ${name.toLowerCase()}`}
                value={column.read(set)}
                max={column.max}
                whole={column.whole}
                caption={past ? `antes ${number.format(column.read(past))}` : undefined}
                onChange={(value) => write(index, column, value)}
              />
            ))}
            <CheckToggle label={`${name} hecha`} checked={set.done} onChange={(done) => onToggle(index, done)} />
          </div>
        )
      })}
      <div className={css.setButtons}>
        <button type="button" disabled={entry.sets.length <= 1} onClick={() => onChangeSets((sets) => sets.slice(0, -1))}>
          <Minus size={16} weight="bold" aria-hidden="true" /> Quitar serie
        </button>
        <button type="button" onClick={addSet}>
          <Plus size={16} weight="bold" aria-hidden="true" /> Añadir serie
        </button>
      </div>
    </div>
  )
}

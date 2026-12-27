import { Minus, Plus } from '@phosphor-icons/react'
import type { SessionExercise, SetRecord, WeightUnit } from '@/core/db/schema'
import { CheckToggle, cx } from '@/design'
import { effectiveSets, type PastExercise } from '../domain/history'
import { addSet, columnsFor, writeSet } from './columns'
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

export function SetTable({ entry, last, unit, onChangeSets, onToggle }: SetTableProps) {
  const columns = columnsFor(entry.measure, unit)
  const before = last ? effectiveSets(last.exercise) : []
  let position = 0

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
                onChange={(value) => onChangeSets((sets) => writeSet(sets, index, column, value))}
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
        <button type="button" onClick={() => onChangeSets(addSet)}>
          <Plus size={16} weight="bold" aria-hidden="true" /> Añadir serie
        </button>
      </div>
    </div>
  )
}

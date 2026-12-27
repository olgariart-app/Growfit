import { Check, Equals, Minus, Plus, PushPin, TrendDown, TrendUp } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import type { Exercise, SessionExercise, SetRecord, TrainingProfile, WeightUnit } from '@/core/db/schema'
import { daysAgo } from '@/core/lib/dates'
import { formatSets } from '@/core/lib/sets'
import { SingleChips, cx } from '@/design'
import { useExerciseNote } from '@/features/exercises/data'
import { ExerciseDemo } from '@/features/exercises/ui/ExerciseArt'
import { effectiveSets, type PastExercise } from '../domain/history'
import { isDone } from '../domain/session'
import { suggestWeight } from '../domain/suggest'
import { addSet, columnsFor, writeSet } from './columns'
import { NumberField } from './NumberField'
import css from './Session.module.css'

const effort = [0, 1, 2, 3, 4].map((value) => ({ value, label: value === 4 ? '4 o más' : String(value) }))
const changeIcons = { up: TrendUp, same: Equals, down: TrendDown }

interface FocusEntryProps {
  entry: SessionExercise
  exercise: Exercise | undefined
  history: PastExercise[]
  profile: TrainingProfile
  unit: WeightUnit
  now: Date
  /** Serie que se está apuntando o corrigiendo. */
  selected: number
  rest: ReactNode
  onSelect: (index: number) => void
  onDetails: () => void
  onChangeSets: (change: (sets: SetRecord[]) => SetRecord[]) => void
  onEffort: (reps: number | null) => void
}

function Advice({ entry, exercise, history, profile, unit }: Pick<FocusEntryProps, 'entry' | 'exercise' | 'history' | 'profile' | 'unit'>) {
  if (history.length === 0) {
    const weighted = entry.measure === 'load' || entry.measure === 'assisted'
    if (!weighted || !entry.plan?.repsMin) return null
    return <p className={css.advice}>Elige un peso con el que completes {entry.plan.repsMin} repeticiones con buena técnica.</p>
  }
  const suggestion =
    profile.suggestWeights && entry.plan && exercise ? suggestWeight(history, entry.plan, exercise.equipment, unit) : null
  if (!suggestion) return null
  const Icon = changeIcons[suggestion.change]
  return (
    <p className={cx(css.advice, css[`advice-${suggestion.change}`])}>
      <Icon size={20} weight="bold" aria-hidden="true" />
      <span>{suggestion.reason}</span>
    </p>
  )
}

/** El ejercicio en curso, con las cifras de una sola serie a la vez en grande. */
export function FocusEntry(props: FocusEntryProps) {
  const { entry, exercise, history, profile, unit, now, selected, rest, onSelect, onDetails, onChangeSets, onEffort } = props
  const note = useExerciseNote(entry.exerciseId)
  const columns = columnsFor(entry.measure, unit)
  const set = entry.sets[selected]
  const last = history[0]
  const lastSets = last ? effectiveSets(last.exercise) : []
  const asksEffort = profile.askEffort && isDone(entry) && entry.measure !== 'time' && entry.measure !== 'cardio'

  let position = 0
  const names = entry.sets.map(({ kind }) => (kind === 'warmup' ? 'C' : String(++position)))
  const target = entry.plan && entry.plan.repsMax > 0 ? entry.plan : null

  return (
    <section className={css.focus} aria-label={entry.name}>
      <div className={css.hero}>
        {exercise && exercise.frames > 0 && (
          <button type="button" className={css.figure} aria-label={`Técnica de ${entry.name}`} onClick={onDetails}>
            <ExerciseDemo exercise={exercise} plain />
          </button>
        )}
        <div>
          <h2>{entry.name}</h2>
          <p>
            {last ? (
              <>
                La última vez, {daysAgo(last.day, now)}
                <strong>{formatSets(lastSets, entry.measure, unit)}</strong>
              </>
            ) : (
              'Primera vez con este ejercicio'
            )}
          </p>
          <button type="button" onClick={onDetails}>
            Técnica y cambios
          </button>
        </div>
      </div>

      {note && (
        <p className={css.note}>
          <PushPin size={18} weight="fill" aria-hidden="true" />
          {note}
        </p>
      )}
      <Advice {...props} />

      <div className={css.sets} role="group" aria-label="Series">
        {entry.sets.map(({ done, kind }, index) => {
          const current = index === selected
          const name = kind === 'warmup' ? 'Calentamiento' : `Serie ${names[index]}`
          return (
            <button
              key={index}
              type="button"
              className={cx(done && !current && css.setChecked)}
              aria-current={current ? 'step' : undefined}
              aria-label={done ? `${name}, hecha` : name}
              onClick={() => onSelect(index)}
            >
              {current ? (
                entry.sets.length > 5 || kind === 'warmup' ? names[index] : name
              ) : done ? (
                <Check size={18} weight="bold" />
              ) : (
                names[index]
              )}
            </button>
          )
        })}
        <button type="button" className={css.addSet} aria-label="Añadir serie" onClick={() => onChangeSets(addSet)}>
          <Plus size={19} weight="bold" />
        </button>
      </div>

      {set && (
        <div className={css.cards}>
          {columns.map((column) => {
            const value = column.read(set)
            const step = column.step(value, exercise?.equipment ?? 'barbell', unit)
            const change = (next: number) =>
              onChangeSets((sets) => writeSet(sets, selected, column, Math.min(column.max, Math.max(0, Math.round(next * 100) / 100))))
            const title = column.key === 'weightKg' ? (entry.measure === 'assisted' ? 'Ayuda' : 'Peso') : column.key === 'reps' ? 'Repeticiones' : column.title
            return (
              <div key={column.key} className={css.bigCard}>
                <span>{title}</span>
                <NumberField
                  // Al pasar de serie se descarta lo que quedara a medio escribir.
                  key={selected}
                  big
                  label={title}
                  value={value}
                  max={column.max}
                  whole={column.whole}
                  onChange={(next) => onChangeSets((sets) => writeSet(sets, selected, column, next))}
                />
                {column.key === 'weightKg' && <span>{unit}</span>}
                {column.key === 'reps' && (
                  <span>
                    {target
                      ? `objetivo: ${target.repsMin === target.repsMax ? target.repsMin : `${target.repsMin}–${target.repsMax}`}`
                      : 'hechas'}
                  </span>
                )}
                <div className={css.steps}>
                  <button type="button" aria-label={`Bajar ${title.toLowerCase()}`} onClick={() => change(value - step)}>
                    <Minus size={24} weight="bold" />
                  </button>
                  <button type="button" aria-label={`Subir ${title.toLowerCase()}`} onClick={() => change(value + step)}>
                    <Plus size={24} weight="bold" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {rest}

      {set && (
        <div className={css.setButtons}>
          <button
            type="button"
            onClick={() =>
              onChangeSets((sets) =>
                sets.map((other, i) => (i === selected ? { ...other, kind: other.kind === 'warmup' ? 'normal' : 'warmup' } : other)),
              )
            }
          >
            {set.kind === 'warmup' ? 'Contar como serie normal' : 'Es de calentamiento'}
          </button>
          <button
            type="button"
            disabled={entry.sets.length <= 1}
            onClick={() => onChangeSets((sets) => sets.filter((_, index) => index !== selected))}
          >
            <Minus size={16} weight="bold" aria-hidden="true" /> Quitar serie
          </button>
        </div>
      )}

      {entry.comment && <p className={css.comment}>{entry.comment}</p>}
      {asksEffort && (
        <div className={css.effort}>
          <h3>¿Cuántas más podrías haber hecho?</h3>
          <SingleChips
            label="Repeticiones que te quedaban"
            clearable
            options={effort}
            value={entry.repsInReserve ?? null}
            onChange={onEffort}
          />
        </div>
      )}
    </section>
  )
}

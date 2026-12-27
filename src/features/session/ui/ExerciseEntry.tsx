import { CaretRight, CheckCircle, Equals, PushPin, TrendDown, TrendUp } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import type { Exercise, SessionExercise, SetRecord, TrainingProfile, WeightUnit } from '@/core/db/schema'
import { daysAgo, formatClock } from '@/core/lib/dates'
import { Button, SingleChips, cx } from '@/design'
import { useExerciseNote } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import type { PastExercise } from '../domain/history'
import { suggestWeight } from '../domain/suggest'
import { SetTable } from './SetTable'
import css from './Session.module.css'

const effort = [0, 1, 2, 3, 4].map((value) => ({ value, label: value === 4 ? '4 o más' : String(value) }))
const changeIcons = { up: TrendUp, same: Equals, down: TrendDown }

const isDone = ({ sets }: SessionExercise) => sets.every((set) => set.done || set.kind === 'warmup')

const planText = ({ plan }: SessionExercise) => {
  if (!plan) return ''
  const target = plan.seconds
    ? formatClock(plan.seconds)
    : plan.repsMin === plan.repsMax
      ? plan.repsMin
      : `${plan.repsMin}–${plan.repsMax}`
  return `${plan.sets} × ${target}`
}

interface ExerciseEntryProps {
  entry: SessionExercise
  exercise: Exercise | undefined
  history: PastExercise[]
  profile: TrainingProfile
  unit: WeightUnit
  now: Date
  open: boolean
  isLast: boolean
  onOpen: () => void
  onDetails: () => void
  onNext: () => void
  onChangeSets: (change: (sets: SetRecord[]) => SetRecord[]) => void
  onToggle: (index: number, done: boolean) => void
  onEffort: (reps: number | null) => void
}

function Advice({ entry, exercise, history, profile, unit, now }: Pick<ExerciseEntryProps, 'entry' | 'exercise' | 'history' | 'profile' | 'unit' | 'now'>) {
  const last = history[0]
  const weighted = entry.measure === 'load' || entry.measure === 'assisted'
  if (!last) {
    const reps = entry.plan?.repsMin
    return (
      <p className={css.advice}>
        {weighted && reps ? `Primera vez. Elige un peso con el que completes ${reps} repeticiones con buena técnica.` : 'Primera vez con este ejercicio.'}
      </p>
    )
  }
  const suggestion =
    profile.suggestWeights && entry.plan && exercise ? suggestWeight(history, entry.plan, exercise.equipment, unit) : null
  if (!suggestion) return <p className={css.advice}>Lo hiciste {daysAgo(last.day, now)}.</p>
  const Icon = changeIcons[suggestion.change]
  return (
    <p className={cx(css.advice, css[`advice-${suggestion.change}`])}>
      <Icon size={20} weight="bold" aria-hidden="true" />
      <span>{suggestion.reason}</span>
    </p>
  )
}

export function ExerciseEntry(props: ExerciseEntryProps) {
  const { entry, exercise, profile, open, isLast, onOpen, onDetails, onNext, onChangeSets, onToggle, onEffort } = props
  const note = useExerciseNote(entry.exerciseId)
  const normal = entry.sets.filter(({ kind }) => kind === 'normal')
  const done = normal.filter((set) => set.done).length
  const complete = isDone(entry)
  const asksEffort = profile.askEffort && complete && entry.measure !== 'time' && entry.measure !== 'cardio'

  // Al abrirlo o completarlo, lo siguiente que hay que tocar queda a la vista y por encima del descanso.
  const section = useRef<HTMLElement>(null)
  const shown = useRef(false)
  useEffect(() => {
    if (open && shown.current) section.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    shown.current = true
  }, [open, complete])

  if (!open) {
    return (
      <button type="button" className={css.closed} onClick={onOpen} aria-expanded={false}>
        <ExerciseThumb exercise={exercise} size={48} />
        <span className={css.entryText}>
          <strong>{entry.name}</strong>
          <span>{done > 0 ? `${done} de ${normal.length} series` : planText(entry)}</span>
        </span>
        {complete && <CheckCircle size={26} weight="fill" className={css.complete} aria-label="Completado" />}
      </button>
    )
  }

  return (
    <section ref={section} className={css.open} aria-label={entry.name}>
      <button type="button" className={css.openHeader} onClick={onDetails}>
        <ExerciseThumb exercise={exercise} size={64} />
        <span className={css.entryText}>
          <strong>{entry.name}</strong>
          <span>
            {planText(entry)}
            {entry.plan && entry.plan.restSeconds > 0 && `, descanso ${formatClock(entry.plan.restSeconds)}`}
          </span>
        </span>
        <CaretRight size={16} weight="bold" className={css.caret} aria-hidden="true" />
      </button>
      {note && (
        <p className={css.note}>
          <PushPin size={18} weight="fill" aria-hidden="true" />
          {note}
        </p>
      )}
      <Advice {...props} />
      <SetTable entry={entry} last={props.history[0]} unit={props.unit} onChangeSets={onChangeSets} onToggle={onToggle} />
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
      {complete && !isLast && (
        <Button block variant="secondary" onClick={onNext}>
          Siguiente ejercicio
        </Button>
      )}
    </section>
  )
}

export { isDone }

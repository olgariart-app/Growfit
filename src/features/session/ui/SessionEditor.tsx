import { Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import type { Exercise, Session, SessionExercise, WeightUnit } from '@/core/db/schema'
import { useTraining } from '@/core/db/settings'
import { toDayKey } from '@/core/lib/dates'
import { Button, IconButton, Stepper, TextArea, TextField } from '@/design'
import { ExercisePicker } from '@/features/exercises/ui/ExercisePicker'
import { newRoutineExercise } from '@/features/routines/domain/routine'
import { useSessions } from '../data'
import { exerciseHistory } from '../domain/history'
import { allDone, planExercise, sessionMinutes, timesOn } from '../domain/session'
import { SetTable } from './SetTable'
import css from './Session.module.css'

interface SessionEditorProps {
  session: Session
  unit: WeightUnit
  /** Recibe el cambio como función para no perder toques seguidos. */
  onChange: (change: (session: Session) => Partial<Session>) => void
}

/** Todo lo que se puede corregir de un entreno ya hecho. Sirve para una sesión guardada y para una sin guardar. */
export function SessionEditor({ session, unit, onChange }: SessionEditorProps) {
  const sessions = useSessions()
  const profile = useTraining()
  const [adding, setAdding] = useState(false)
  const today = toDayKey(new Date())

  const changeEntry = (id: string, change: (entry: SessionExercise) => Partial<SessionExercise>) =>
    onChange(({ exercises }) => ({
      exercises: exercises.map((entry) => (entry.id === id ? { ...entry, ...change(entry) } : entry)),
    }))
  const setMinutes = (minutes: number) =>
    onChange(({ startedAt }) => ({ finishedAt: new Date(Date.parse(startedAt) + minutes * 60_000).toISOString() }))
  const setDay = (day: string) => {
    if (day && day <= today) onChange((current) => ({ day, ...timesOn(day, sessionMinutes(current), new Date()) }))
  }

  const toggle = (exercise: Exercise) => {
    if (!sessions || !profile) return
    if (session.exercises.some(({ exerciseId }) => exerciseId === exercise.id)) {
      onChange(({ exercises }) => ({ exercises: exercises.filter(({ exerciseId }) => exerciseId !== exercise.id) }))
      return
    }
    const entry = planExercise(exercise, newRoutineExercise(exercise, profile.objective, profile.level), {
      history: exerciseHistory(sessions, exercise.id, session),
      profile: { ...profile, suggestWeights: false },
      unit,
    })
    onChange(({ exercises }) => ({ exercises: [...exercises, allDone(entry)] }))
  }

  return (
    <div className={css.section}>
      <TextField label="Día" type="date" required max={today} value={session.day} onChange={(event) => setDay(event.target.value)} />
      <div className={css.field}>
        Duración
        <Stepper label="minutos" unit="min" step={5} min={1} max={600} value={sessionMinutes(session)} onChange={setMinutes} />
      </div>
      {session.exercises.map((entry) => (
        <div key={entry.id} className={css.editItem}>
          <div className={css.editHeader}>
            <h2>{entry.name}</h2>
            <IconButton
              label={`Quitar ${entry.name}`}
              onClick={() => onChange(({ exercises }) => ({ exercises: exercises.filter(({ id }) => id !== entry.id) }))}
            >
              <Trash size={18} />
            </IconButton>
          </div>
          <SetTable
            entry={entry}
            unit={unit}
            onChangeSets={(change) => changeEntry(entry.id, ({ sets }) => ({ sets: change(sets) }))}
            onToggle={(index, done) =>
              changeEntry(entry.id, ({ sets }) => ({ sets: sets.map((set, i) => (i === index ? { ...set, done } : set)) }))
            }
          />
          <TextArea
            label="Comentario"
            rows={2}
            maxLength={300}
            defaultValue={entry.comment ?? ''}
            onBlur={(event) => {
              const comment = event.target.value.trim() || undefined
              changeEntry(entry.id, () => ({ comment }))
            }}
          />
        </div>
      ))}
      <Button variant="soft" block icon={<Plus size={20} weight="bold" />} onClick={() => setAdding(true)}>
        Añadir ejercicio
      </Button>
      <ExercisePicker
        open={adding}
        selected={session.exercises.map(({ exerciseId }) => exerciseId)}
        onPick={toggle}
        onClose={() => setAdding(false)}
      />
    </div>
  )
}

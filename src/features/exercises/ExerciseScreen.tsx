import { PencilSimple, Trash, WarningCircle } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import type { Exercise, Routine, WeightUnit } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { daysAgo } from '@/core/lib/dates'
import { difficultyNames, equipmentNames, joinMuscles, levelNames, muscleNames, roleNames } from '@/core/lib/labels'
import { formatSets } from '@/core/lib/sets'
import { useNow } from '@/core/lib/useNow'
import { Button, ConfirmDialog, IconButton, ListGroup, ListRow, Screen, Sheet, toast } from '@/design'
import { createRoutine, updateRoutine, useRoutines } from '@/features/routines/data'
import { newRoutineExercise } from '@/features/routines/domain/routine'
import { useSessions } from '@/features/session/data'
import { effectiveSets, exerciseHistory } from '@/features/session/domain/history'
import { deleteOwnExercise, useExercises } from './data'
import { ExerciseDemo } from './ui/ExerciseArt'
import { ExerciseNoteField } from './ui/ExerciseNoteField'
import { OwnExerciseSheet } from './ui/OwnExerciseSheet'
import css from './ui/Exercises.module.css'

const HISTORY_SIZE = 8

function History({ exercise, unit }: { exercise: Exercise; unit: WeightUnit }) {
  const now = useNow()
  const sessions = useSessions()
  if (!sessions) return null
  const history = exerciseHistory(sessions, exercise.id).slice(0, HISTORY_SIZE)
  return (
    <section className={css.section}>
      <h2>Tu historial</h2>
      {history.length === 0 ? (
        <p className={css.lead}>Aún no lo has hecho. Cuando lo registres, aquí verás cada sesión.</p>
      ) : (
        <ul className={css.history}>
          {history.map((past) => (
            <li key={past.exercise.id}>
              <span>{daysAgo(past.day, now)}</span>
              <strong>
                {formatSets(effectiveSets(past.exercise), past.exercise.measure, unit)}
              </strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ExerciseScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const exercises = useExercises()
  const routines = useRoutines()
  const training = useTraining()
  const unit = usePreferences()?.weightUnit
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (!exercises || !training || !unit) return <Screen title="Ejercicio" back="/entrenamientos/ejercicios">{null}</Screen>
  const exercise = exercises.map.get(id)
  if (!exercise) {
    return (
      <Screen title="Ejercicio" back="/entrenamientos/ejercicios">
        <p className={css.lead}>Este ejercicio ya no existe.</p>
      </Screen>
    )
  }

  const addTo = async (routine: Routine | null) => {
    try {
      const routineId = routine?.id ?? (await createRoutine('Rutina nueva'))
      const item = newRoutineExercise(exercise, training.objective, training.level)
      await updateRoutine(routineId, (current) => ({ exercises: [...current.exercises, item] }))
      setAdding(false)
      toast.success(`Añadido a ${routine?.name ?? 'una rutina nueva'}`)
    } catch {
      toast.error('No se ha podido añadir.')
    }
  }

  const remove = async () => {
    setDeleting(false)
    try {
      await deleteOwnExercise(exercise.id)
      navigate('/entrenamientos/ejercicios', { replace: true })
    } catch {
      toast.error('No se ha podido borrar.')
    }
  }

  return (
    <Screen
      title={exercise.name}
      subtitle={exercise.about || undefined}
      back="/entrenamientos/ejercicios"
      action={
        exercise.custom && (
          <IconButton label="Editar ejercicio" onClick={() => setEditing(true)}>
            <PencilSimple size={20} weight="bold" />
          </IconButton>
        )
      }
      footer={
        <Button block onClick={() => setAdding(true)}>
          Añadir a una rutina
        </Button>
      }
    >
      <ExerciseDemo exercise={exercise} />

      <dl className={css.facts}>
        <dt>Trabaja</dt>
        <dd>{muscleNames[exercise.primaryMuscle]}</dd>
        {exercise.secondaryMuscles.length > 0 && (
          <>
            <dt>También</dt>
            <dd>{joinMuscles(exercise.secondaryMuscles)}</dd>
          </>
        )}
        <dt>Material</dt>
        <dd>{equipmentNames[exercise.equipment]}</dd>
        <dt>Tipo</dt>
        <dd>{roleNames[exercise.role]}</dd>
        <dt>Dificultad</dt>
        <dd>
          {difficultyNames[exercise.difficulty]}, desde nivel {levelNames[exercise.level].toLowerCase()}
        </dd>
      </dl>

      {exercise.steps.length > 0 && (
        <section className={css.section}>
          <h2>Cómo se hace</h2>
          <ol className={css.steps}>
            {exercise.steps.map((step) => (
              <li key={step}>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {exercise.mistakes.length > 0 && (
        <section className={css.section}>
          <h2>Errores habituales</h2>
          <ul className={css.mistakes}>
            {exercise.mistakes.map((mistake) => (
              <li key={mistake}>
                <WarningCircle size={22} weight="fill" aria-hidden="true" />
                {mistake}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ExerciseNoteField id={exercise.id} />
      <History exercise={exercise} unit={unit} />

      {exercise.custom && (
        <Button variant="secondary" icon={<Trash size={20} />} onClick={() => setDeleting(true)}>
          Borrar ejercicio
        </Button>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Añadir a una rutina">
        <ListGroup title="Tus rutinas">
          {routines?.map((routine) => (
            <ListRow key={routine.id} label={routine.name} onClick={() => void addTo(routine)} />
          ))}
          <ListRow label="Crear una rutina nueva" onClick={() => void addTo(null)} />
        </ListGroup>
      </Sheet>
      <OwnExerciseSheet
        open={editing}
        initial={exercise}
        onClose={() => setEditing(false)}
        onSaved={() => toast.success('Ejercicio guardado')}
      />
      <ConfirmDialog
        open={deleting}
        title="¿Borrar este ejercicio?"
        message={<p>Saldrá de tus rutinas. Las sesiones que ya hiciste con él se conservan.</p>}
        confirmLabel="Borrar"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(false)}
      />
    </Screen>
  )
}

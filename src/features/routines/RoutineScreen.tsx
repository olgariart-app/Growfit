import { DotsThree, Plus, Trash } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import type { Exercise, Routine, RoutineExercise } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { joinMuscles, plural } from '@/core/lib/labels'
import { Button, IconButton, Screen, toast } from '@/design'
import { ActivityScreen } from '@/features/activities/ActivityScreen'
import { useExercises, type ExerciseMap } from '@/features/exercises/data'
import { ExercisePicker } from '@/features/exercises/ui/ExercisePicker'
import { useStartSession } from '@/features/session/useStartSession'
import { updateRoutine, useRoutine } from './data'
import { newRoutineExercise, routineMinutes, routineMuscles } from './domain/routine'
import { DeleteRoutineDialog } from './ui/DeleteRoutineDialog'
import { RoutineColorField } from './ui/RoutineColorField'
import { RoutineItems } from './ui/RoutineItems'
import { RoutineItemSheet } from './ui/RoutineItemSheet'
import { RoutineOptions } from './ui/RoutineOptions'
import { WeekdayPicker } from './ui/WeekdayPicker'
import css from './ui/Routines.module.css'

const failed = () => toast.error('No se ha podido guardar el cambio.')

function Summary({ routine, exercises }: { routine: Routine; exercises: ExerciseMap }) {
  const { primary, secondary } = routineMuscles(routine.exercises, exercises)
  return (
    <div className={css.block}>
      <p className={css.meta}>
        <span>
          <strong>{routineMinutes(routine.exercises)}</strong> min aprox.
        </span>
        <span>
          <strong>{routine.exercises.length}</strong> {routine.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
        </span>
        <span>
          <strong>{plural(routine.exercises.reduce((total, { sets }) => total + sets, 0), 'serie', 'series')}</strong>
        </span>
      </p>
      <p>
        {joinMuscles(primary)}
        {secondary.length > 0 && <span className={css.soft}>. También {joinMuscles(secondary).toLowerCase()}</span>}
      </p>
    </div>
  )
}

export function RoutineScreen() {
  const { id = '' } = useParams()
  const routine = useRoutine(id)
  const exercises = useExercises()
  const training = useTraining()
  const unit = usePreferences()?.weightUnit
  const start = useStartSession()
  const navigate = useNavigate()
  const [options, setOptions] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [picking, setPicking] = useState<'add' | 'swap' | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  // El panel ya se ha cerrado cuando se elige el sustituto: hay que recordar a quién sustituye.
  const [swapId, setSwapId] = useState<string | null>(null)

  /** Si se desmarca por error y se vuelve a marcar, recupera sus series y su peso. */
  const removed = useRef(new Map<string, RoutineExercise>())

  if (routine === null) {
    return (
      <Screen title="Rutina" back="/entrenamientos">
        <p className={css.soft}>Esta rutina ya no existe.</p>
      </Screen>
    )
  }
  if (routine?.activity) return <ActivityScreen routine={routine} plan={routine.activity} />
  if (!routine || !exercises || !training || !unit) return <Screen title="Rutina" back="/entrenamientos">{null}</Screen>

  const update = (change: (current: Routine) => Routine['exercises']) =>
    void updateRoutine(id, (current) => ({ exercises: change(current) })).catch(failed)

  const index = routine.exercises.findIndex((item) => item.id === openId)
  const open = routine.exercises[index]
  const swapping = exercises.map.get(routine.exercises.find((item) => item.id === swapId)?.exerciseId ?? '')

  const pick = (exercise: Exercise) => {
    const fresh = newRoutineExercise(exercise, training.objective, training.level)
    if (picking === 'add') {
      const added = routine.exercises.findLast(({ exerciseId }) => exerciseId === exercise.id)
      if (!added) return update((current) => [...current.exercises, removed.current.get(exercise.id) ?? fresh])
      removed.current.set(exercise.id, added)
      return update((current) => current.exercises.filter((item) => item.id !== added.id))
    }
    // Conserva series y descanso; el peso es de otro ejercicio y no sirve.
    update((current) =>
      current.exercises.map((item) => {
        if (item.id !== swapId) return item
        const sameKind = item.seconds > 0 === fresh.seconds > 0
        return sameKind
          ? { ...fresh, id: item.id, sets: item.sets, repsMin: item.repsMin, repsMax: item.repsMax, restSeconds: item.restSeconds }
          : { ...fresh, id: item.id }
      }),
    )
  }

  const move = (step: -1 | 1) =>
    update(({ exercises: items }) => {
      const from = items.findIndex((item) => item.id === openId)
      const next = [...items]
      const [moved] = next.splice(from, 1)
      if (moved) next.splice(from + step, 0, moved)
      return next
    })

  return (
    <Screen
      title={routine.name}
      back="/entrenamientos"
      action={
        <IconButton label="Opciones de la rutina" onClick={() => setOptions(true)}>
          <DotsThree size={26} weight="bold" />
        </IconButton>
      }
      footer={
        routine.exercises.length > 0 && (
          <Button block onClick={() => void start(routine)}>
            Empezar
          </Button>
        )
      }
    >
      {routine.exercises.length > 0 ? (
        <Summary routine={routine} exercises={exercises.map} />
      ) : (
        <p className={css.soft}>Añade los ejercicios en el orden en que quieras hacerlos.</p>
      )}

      <div className={css.stack}>
        <RoutineItems
          items={routine.exercises}
          exercises={exercises.map}
          onOpen={setOpenId}
          onReorder={(ids) =>
            update(({ exercises: items }) => [...items].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)))
          }
        />
        <Button variant="secondary" block icon={<Plus size={20} weight="bold" />} onClick={() => setPicking('add')}>
          Añadir ejercicios
        </Button>
      </div>

      <WeekdayPicker routine={routine} />
      <RoutineColorField routine={routine} />

      <Button variant="secondary" block icon={<Trash size={20} />} onClick={() => setDeleting(true)}>
        Eliminar rutina
      </Button>
      <DeleteRoutineDialog
        routine={deleting ? routine : null}
        onDeleted={() => navigate('/entrenamientos', { replace: true })}
        onCancel={() => setDeleting(false)}
      />

      <RoutineItemSheet
        item={open}
        exercise={exercises.map.get(open?.exerciseId ?? '')}
        unit={unit}
        position={{ first: index === 0, last: index === routine.exercises.length - 1 }}
        onChange={(changes) =>
          update((current) => current.exercises.map((item) => (item.id === openId ? { ...item, ...changes } : item)))
        }
        onMove={move}
        onSwap={() => {
          setSwapId(openId)
          setOpenId(null)
          setPicking('swap')
        }}
        onRemove={() => {
          update((current) => current.exercises.filter((item) => item.id !== openId))
          setOpenId(null)
        }}
        onClose={() => setOpenId(null)}
      />
      <ExercisePicker
        open={picking !== null}
        title={picking === 'swap' ? 'Cambiar por' : 'Añadir ejercicios'}
        selected={picking === 'add' ? routine.exercises.map(({ exerciseId }) => exerciseId) : undefined}
        muscle={picking === 'swap' ? swapping?.primaryMuscle : undefined}
        onClose={() => setPicking(null)}
        onPick={pick}
      />
      <RoutineOptions routine={routine} open={options} onClose={() => setOptions(false)} />
    </Screen>
  )
}

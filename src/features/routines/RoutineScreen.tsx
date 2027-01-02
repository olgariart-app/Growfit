import { DotsThree, Plus } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import type { Exercise, Routine, RoutineExercise } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { joinMuscles, plural } from '@/core/lib/labels'
import { Button, IconButton, Screen, Tinted, toast } from '@/design'
import { ActivityScreen } from '@/features/activities/ActivityScreen'
import { useExercises, type ExerciseMap } from '@/features/exercises/data'
import { ExercisePicker } from '@/features/exercises/ui/ExercisePicker'
import { newRoutine, useRoutine } from './data'
import { useSessions } from '@/features/session/data'
import { exerciseHistory } from '@/features/session/domain/history'
import { currentWeight } from '@/features/session/domain/session'
import { newRoutineExercise, routineMinutes, routineMuscles } from './domain/routine'
import { LeaveDialog, SaveButton } from './ui/EditorActions'
import { RoutineItems } from './ui/RoutineItems'
import { RoutineItemSheet } from './ui/RoutineItemSheet'
import { RoutineOptions } from './ui/RoutineOptions'
import { weekdaysText } from './ui/WeekdayPicker'
import css from './ui/Routines.module.css'
import { useRoutineEditor } from './useRoutineEditor'

function Summary({ routine, weekdays, exercises }: { routine: Routine; weekdays: number[]; exercises: ExerciseMap }) {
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
      <p className={css.soft}>{weekdaysText(weekdays)}</p>
    </div>
  )
}

function RoutineEditor({ routine: saved, isNew }: { routine: Routine; isNew?: boolean }) {
  const editor = useRoutineEditor(saved, isNew)
  const { routine, weekdays, change } = editor
  const exercises = useExercises()
  const training = useTraining()
  const unit = usePreferences()?.weightUnit
  const sessions = useSessions()
  const [options, setOptions] = useState(false)
  const [picking, setPicking] = useState<'add' | 'swap' | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  // El panel ya se ha cerrado cuando se elige el sustituto: hay que recordar a quién sustituye.
  const [swapId, setSwapId] = useState<string | null>(null)

  /** Si se desmarca por error y se vuelve a marcar, recupera sus series y su peso. */
  const removed = useRef(new Map<string, RoutineExercise>())

  if (!exercises || !training || !unit || !sessions) return <Screen title="Rutina" back="/entrenamientos">{null}</Screen>

  const update = (next: (current: Pick<Routine, 'exercises'>) => Routine['exercises']) =>
    change((current) => ({ exercises: next(current) }))

  const index = routine.exercises.findIndex((item) => item.id === openId)
  const open = routine.exercises[index]
  const swapping = exercises.map.get(routine.exercises.find((item) => item.id === swapId)?.exerciseId ?? '')

  const weightOf = (item: RoutineExercise) => {
    const measure = exercises.map.get(item.exerciseId)?.measure
    return measure === 'load' || measure === 'assisted' ? currentWeight(item, exerciseHistory(sessions, item.exerciseId)) : 0
  }
  const keepItem = async () => {
    if (!(await editor.keep())) return
    setOpenId(null)
    toast.success(editor.isNew ? 'Listo. Falta guardar la rutina' : 'Ejercicio guardado')
  }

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
    <Tinted tint={routine.tint ?? null}>
      <Screen
        title={routine.name}
        rename={editor.rename}
        back="/entrenamientos"
        action={
          <IconButton label="Opciones de la rutina" onClick={() => setOptions(true)}>
            <DotsThree size={26} weight="bold" />
          </IconButton>
        }
        footer={<SaveButton editor={editor} />}
      >
        {routine.exercises.length > 0 ? (
          <Summary routine={routine} weekdays={weekdays} exercises={exercises.map} />
        ) : (
          <p className={css.soft}>Añade los ejercicios en el orden en que quieras hacerlos.</p>
        )}

        <div className={css.stack}>
          <RoutineItems
            items={routine.exercises}
            unit={unit}
            weightOf={weightOf}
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

        <RoutineItemSheet
          item={open}
          exercise={exercises.map.get(open?.exerciseId ?? '')}
          unit={unit}
          weightKg={open ? weightOf(open) : 0}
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
          onSave={() => void keepItem()}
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
        <RoutineOptions editor={editor} open={options} onClose={() => setOptions(false)} />
        <LeaveDialog editor={editor} />
      </Screen>
    </Tinted>
  )
}

/** Desde cero o con los ejercicios de una preparada, que llegan en la navegación. No se guarda hasta aceptarla. */
export function NewRoutineScreen() {
  const { state } = useLocation()
  const [routine] = useState(() => (state as { routine?: Routine } | null)?.routine ?? newRoutine('Rutina nueva'))
  return <RoutineEditor routine={routine} isNew />
}

export function RoutineScreen() {
  const { id = '' } = useParams()
  const routine = useRoutine(id)
  if (routine === undefined) return <Screen title="Rutina" back="/entrenamientos">{null}</Screen>
  if (routine === null) {
    return (
      <Screen title="Rutina" back="/entrenamientos">
        <p className={css.soft}>Esta rutina ya no existe.</p>
      </Screen>
    )
  }
  // Con otra rutina se empieza de nuevo: el borrador es solo de esta.
  return routine.activity ? (
    <ActivityScreen key={id} routine={routine} plan={routine.activity} />
  ) : (
    <RoutineEditor key={id} routine={routine} />
  )
}

import { ArrowsLeftRight, X } from '@phosphor-icons/react'
import { useState } from 'react'
import type { Exercise, MuscleGroup, Routine } from '@/core/db/schema'
import { joinNames, muscleNames, weekdayNames } from '@/core/lib/labels'
import { Button, IconButton, ListRow, Screen, SelectMenu, Surface, Switch } from '@/design'
import type { ExerciseMap } from '@/features/exercises/data'
import { alternatives } from '@/features/exercises/domain/library'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { ExercisePicker } from '@/features/exercises/ui/ExercisePicker'
import { newRoutineExercise, routineMinutes, setsText } from '@/features/routines/domain/routine'
import type { DesignInput } from './domain/design'
import css from './Designer.module.css'

const dayOptions = [1, 2, 3, 4, 5, 6, 0].map((day) => ({ value: String(day), label: weekdayNames[day] ?? '' }))

interface ProposalProps {
  input: DesignInput
  routines: Routine[]
  weekdays: number[]
  missing: MuscleGroup[]
  exercises: { list: Exercise[]; map: ExerciseMap }
  assign: boolean
  replacesPlan: boolean
  onAssign: (assign: boolean) => void
  onWeekdays: (weekdays: number[]) => void
  onChange: (routines: Routine[]) => void
  onBack: () => void
  onSave: () => void
}

/** La propuesta no se guarda hasta que la persona la acepta, y antes puede cambiar cualquier ejercicio. */
export function Proposal(props: ProposalProps) {
  const { input, routines, weekdays, missing, exercises, assign, replacesPlan, onAssign, onWeekdays, onChange, onBack, onSave } = props
  const [swap, setSwap] = useState<{ routineId: string; itemId: string } | null>(null)

  const target = routines.find(({ id }) => id === swap?.routineId)
  const swapping = exercises.map.get(target?.exercises.find(({ id }) => id === swap?.itemId)?.exerciseId ?? '')

  const setExercises = (routineId: string, change: (items: Routine['exercises']) => Routine['exercises']) =>
    onChange(routines.map((routine) => (routine.id === routineId ? { ...routine, exercises: change(routine.exercises) } : routine)))

  /** Si el día elegido ya lo usa otra rutina, se intercambian. */
  const changeDay = (index: number, weekday: number) => {
    const next = [...weekdays]
    const taken = next.indexOf(weekday)
    if (taken >= 0) next[taken] = next[index] ?? weekday
    next[index] = weekday
    onWeekdays(next)
  }

  return (
    <Screen
      title="Tu propuesta"
      subtitle="Cambia lo que quieras. Después podrás editar cada rutina a fondo."
      back="/entrenamientos"
      footer={
        <div className={css.footer}>
          <Button variant="secondary" onClick={onBack}>
            Respuestas
          </Button>
          <Button disabled={routines.every((routine) => routine.exercises.length === 0)} onClick={onSave}>
            Guardar
          </Button>
        </div>
      }
    >
      {missing.length > 0 && (
        <p className={css.soft}>
          Con tu material, tu nivel y los ejercicios que evitas no hay nada para{' '}
          {joinNames.format(missing.map((muscle) => muscleNames[muscle].toLowerCase()))}.
        </p>
      )}

      {routines.map((routine, index) => (
        <section key={routine.id} className={css.routine}>
          <header>
            <div>
              <h2>{routine.name}</h2>
              <p className={css.soft}>{routineMinutes(routine.exercises)} min aprox.</p>
            </div>
            {assign && (
              <SelectMenu
                label={`Día de ${routine.name}`}
                options={dayOptions}
                value={String(weekdays[index])}
                onChange={(day) => changeDay(index, Number(day))}
              />
            )}
          </header>
          <ul>
            {routine.exercises.map((item) => {
              const exercise = exercises.map.get(item.exerciseId)
              return (
                <li key={item.id}>
                  <ExerciseThumb exercise={exercise} />
                  <div className={css.itemText}>
                    <strong>{exercise?.name}</strong>
                    <span>{setsText(item)}</span>
                    {item.reason && <span>{item.reason}</span>}
                  </div>
                  <IconButton label={`Cambiar ${exercise?.name}`} onClick={() => setSwap({ routineId: routine.id, itemId: item.id })}>
                    <ArrowsLeftRight size={18} />
                  </IconButton>
                  <IconButton
                    label={`Quitar ${exercise?.name}`}
                    onClick={() => setExercises(routine.id, (items) => items.filter(({ id }) => id !== item.id))}
                  >
                    <X size={16} weight="bold" />
                  </IconButton>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      <Surface>
        <ListRow
          label="Repartir en la semana"
          detail={replacesPlan ? 'Sustituye los días de tu calendario. Tus rutinas se conservan.' : 'Podrás cambiar los días después'}
          trailing={<Switch label="Repartir en la semana" checked={assign} onChange={onAssign} />}
        />
      </Surface>

      <ExercisePicker
        open={swap !== null}
        title="Cambiar por"
        choices={
          swapping &&
          alternatives(swapping, exercises.list, {
            equipment: input.equipment,
            avoided: input.avoidedExercises,
            exclude: target?.exercises.map(({ exerciseId }) => exerciseId),
          })
        }
        onClose={() => setSwap(null)}
        onPick={(exercise) => {
          if (!swap) return
          setExercises(swap.routineId, (items) =>
            items.map((item) =>
              item.id === swap.itemId
                ? {
                    ...newRoutineExercise(exercise, input.objective, input.level),
                    warmupSets: exercise.measure === 'load' ? item.warmupSets : 0,
                    reason: 'Lo has elegido tú.',
                  }
                : item,
            ),
          )
        }}
      />
    </Screen>
  )
}

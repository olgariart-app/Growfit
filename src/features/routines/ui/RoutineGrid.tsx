import { Trash } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Routine, TrainingProfile } from '@/core/db/schema'
import { cx, toast } from '@/design'
import { planText } from '@/features/activities/domain/activities'
import type { ExerciseMap } from '@/features/exercises/data'
import { orderRoutines } from '../data'
import { routineMinutes } from '../domain/routine'
import { routineColors, routineZone, zoneNames } from '../domain/zones'
import { routineStyle } from './routineColor'
import css from './Routines.module.css'
import { useGridDrag } from './useGridDrag'
import { ZoneIcon } from './ZoneIcon'

interface RoutineGridProps {
  routines: Routine[]
  exercises: ExerciseMap
  figure: TrainingProfile['bodyFigure']
  onDelete: (routine: Routine) => void
}

function detailOf({ activity, exercises: items }: Routine, exercises: ExerciseMap) {
  if (activity) return planText(activity)
  return items.length === 0 ? 'Sin ejercicios' : `${zoneNames[routineZone(items, exercises)]}, ${routineMinutes(items)}\u00a0min`
}

/** Mis rutinas en tarjetas cuadradas, en el orden que se quiera. */
export function RoutineGrid({ routines: saved, exercises, figure, onDelete }: RoutineGridProps) {
  const list = useRef<HTMLUListElement>(null)
  // Al soltar manda el orden nuevo, sin esperar a que la base de datos lo devuelva.
  const [order, setOrder] = useState<string[] | null>(null)
  useEffect(() => setOrder(null), [saved])
  const routines = order ? order.flatMap((id) => saved.find((routine) => routine.id === id) ?? []) : saved
  const { dragging, itemProps } = useGridDrag(
    list,
    routines.map(({ id }) => id),
    (ids) => {
      setOrder(ids)
      void orderRoutines(ids).catch(() => {
        setOrder(null)
        toast.error('No se ha podido guardar el orden.')
      })
    },
  )
  const colors = routineColors(saved, exercises)

  return (
    <ul ref={list} className={css.squares}>
      {routines.map((routine, index) => (
        <li
          key={routine.id}
          className={cx(css.square, dragging === index && css.lifted)}
          {...itemProps(index)}
          style={{ ...routineStyle(colors.get(routine.id) ?? { tint: null, shade: 0 }), ...itemProps(index).style }}
        >
          <Link to={`/entrenamientos/rutina/${routine.id}`} draggable={false}>
            <ZoneIcon routine={routine} exercises={exercises} figure={figure} />
            <strong>{routine.name}</strong>
            <span>{detailOf(routine, exercises)}</span>
          </Link>
          <button type="button" aria-label={`Eliminar ${routine.name}`} onClick={() => onDelete(routine)}>
            <Trash size={20} />
          </button>
        </li>
      ))}
    </ul>
  )
}

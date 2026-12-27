import { useState } from 'react'
import { Link } from 'react-router'
import type { Routine, ScheduleDay, WeekStart } from '@/core/db/schema'
import { toDayKey, weekDays } from '@/core/lib/dates'
import { weekdayNames } from '@/core/lib/labels'
import { ListGroup, ListRow, Sheet, toast } from '@/design'
import { assignRoutine } from '../data'
import css from './Routines.module.css'

interface WeekPlanProps {
  now: Date
  weekStart: WeekStart
  routines: Routine[]
  schedule: ScheduleDay[]
}

export function WeekPlan({ now, weekStart, routines, schedule }: WeekPlanProps) {
  const [editing, setEditing] = useState<number | null>(null)
  const routineOn = (weekday: number) =>
    routines.find(({ id }) => id === schedule.find((day) => day.weekday === weekday)?.routineId)
  const current = editing === null ? undefined : routineOn(editing)

  const assign = async (routineId: string | null) => {
    if (editing === null) return
    try {
      await assignRoutine(editing, routineId)
      setEditing(null)
    } catch {
      toast.error('No se ha podido guardar el cambio.')
    }
  }

  return (
    <>
      <ListGroup title="Plan semanal">
        {weekDays(now, weekStart).map((date) => {
          const weekday = date.getDay()
          const today = toDayKey(date) === toDayKey(now)
          return (
            <ListRow
              key={weekday}
              label={`${weekdayNames[weekday]}${today ? ', hoy' : ''}`}
              detail={routineOn(weekday)?.name ?? 'Descanso'}
              onClick={() => setEditing(weekday)}
            />
          )
        })}
      </ListGroup>
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={weekdayNames[editing ?? 0] ?? ''}>
        <ListGroup title="Qué toca">
          {routines.map((routine) => (
            <ListRow
              key={routine.id}
              label={routine.name}
              detail={routine.id === current?.id ? 'Elegida' : undefined}
              onClick={() => void assign(routine.id)}
            />
          ))}
          <ListRow label="Descanso" detail={current ? undefined : 'Elegido'} onClick={() => void assign(null)} />
        </ListGroup>
        {current && (
          <Link to={`/entrenamientos/rutina/${current.id}`} className={css.link}>
            Abrir {current.name}
          </Link>
        )}
      </Sheet>
    </>
  )
}

import type { Routine } from '@/core/db/schema'
import { usePreferences } from '@/core/db/settings'
import { weekDays } from '@/core/lib/dates'
import { weekdayNames } from '@/core/lib/labels'
import { toast } from '@/design'
import { assignRoutine, usePlan, useRoutines } from '../data'
import css from './Routines.module.css'

export function WeekdayPicker({ routine }: { routine: Routine }) {
  const weekStart = usePreferences()?.weekStart
  const schedule = usePlan()?.schedule
  const routines = useRoutines()
  if (!weekStart || !schedule) return null

  const toggle = async (weekday: number) => {
    const current = schedule.find((day) => day.weekday === weekday)
    const replaced = routines?.find(({ id }) => id === current?.routineId && id !== routine.id)
    try {
      await assignRoutine(weekday, current?.routineId === routine.id ? null : routine.id)
      if (replaced) toast.success(`El ${weekdayNames[weekday]?.toLowerCase()} ya no toca ${replaced.name}`)
    } catch {
      toast.error('No se ha podido guardar el cambio.')
    }
  }

  return (
    <section className={css.block}>
      <div>
        <h2>Días de la semana</h2>
        <p className={css.small}>Se repite cada semana y sale en el calendario.</p>
      </div>
      <div className={css.days}>
        {weekDays(new Date(), weekStart).map((date) => {
          const weekday = date.getDay()
          const name = weekdayNames[weekday] ?? ''
          return (
            <button
              key={weekday}
              type="button"
              className={css.dayButton}
              aria-label={name}
              aria-pressed={schedule.some((day) => day.weekday === weekday && day.routineId === routine.id)}
              onClick={() => void toggle(weekday)}
            >
              {name.startsWith('Mié') ? 'X' : name.charAt(0)}
            </button>
          )
        })}
      </div>
    </section>
  )
}

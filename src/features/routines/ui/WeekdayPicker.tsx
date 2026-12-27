import { usePreferences } from '@/core/db/settings'
import { weekDays } from '@/core/lib/dates'
import { joinNames, weekdayNames } from '@/core/lib/labels'
import { usePlan, useRoutines } from '../data'
import css from './Routines.module.css'

const lower = (weekday: number) => (weekdayNames[weekday] ?? '').toLowerCase()

/** «Los martes y jueves». El domingo va al final. */
export const weekdaysText = (weekdays: number[]) => {
  if (weekdays.length === 0) return 'Sin días fijos en el calendario'
  if (weekdays.length === 7) return 'Todos los días'
  const names = [...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((weekday) => {
    const name = lower(weekday)
    return name.endsWith('s') ? name : `${name}s`
  })
  return `Los ${joinNames.format(names)}`
}

interface WeekdayPickerProps {
  routineId: string
  value: number[]
  onToggle: (weekday: number) => void
}

export function WeekdayPicker({ routineId, value, onToggle }: WeekdayPickerProps) {
  const weekStart = usePreferences()?.weekStart
  const schedule = usePlan()?.schedule
  const routines = useRoutines()
  if (!weekStart || !schedule || !routines) return null

  const replaced = value.flatMap((weekday) => {
    const other = schedule.find((day) => day.weekday === weekday && day.routineId !== routineId)
    const name = routines.find(({ id }) => id === other?.routineId)?.name
    return name ? [`El ${lower(weekday)} ocupará el sitio de ${name}.`] : []
  })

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
              aria-pressed={value.includes(weekday)}
              onClick={() => onToggle(weekday)}
            >
              {name.startsWith('Mié') ? 'X' : name.charAt(0)}
            </button>
          )
        })}
      </div>
      {replaced.length > 0 && <p className={css.small}>{replaced.join(' ')}</p>}
    </section>
  )
}

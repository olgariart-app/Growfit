import type { WeekStart } from '@/core/db/schema'
import { formatWeekday, toDayKey, weekDays } from '@/core/lib/dates'
import css from './WeekStrip.module.css'

/** Semana en curso. En la fase 2 cada día mostrará si hay sesión prevista o completada. */
export function WeekStrip({ now, weekStart }: { now: Date; weekStart: WeekStart }) {
  const today = toDayKey(now)
  return (
    <ol className={css.week} aria-label="Semana en curso">
      {weekDays(now, weekStart).map((day) => {
        const key = toDayKey(day)
        return (
          <li
            key={key}
            className={css.day}
            data-when={key === today ? 'today' : key < today ? 'past' : 'future'}
            aria-current={key === today ? 'date' : undefined}
          >
            <span className={css.name}>{formatWeekday(day)}</span>
            <span className={css.number}>{day.getDate()}</span>
          </li>
        )
      })}
    </ol>
  )
}

import type { Session, WeekStart } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { sessionsIn } from '../domain/stats'
import type { Period } from '../domain/period'
import { MonthCalendar } from './MonthCalendar'
import css from './Progress.module.css'

interface SessionCalendarProps {
  month: Period
  now: Date
  weekStart: WeekStart
  sessions: Session[]
}

/** Las sesiones hechas ese mes. Lo que toca cada día se organiza en Entrenar. */
export function SessionCalendar({ month, now, weekStart, sessions }: SessionCalendarProps) {
  const done = sessionsIn(sessions, month)
  return (
    <MonthCalendar
      month={month.start}
      now={now}
      weekStart={weekStart}
      sessions={done}
      header={
        <header className={css.calendarHeader}>
          <h2 className={css.cardTitle}>Tus sesiones</h2>
          <span>{plural(done.length, 'sesión', 'sesiones')}</span>
        </header>
      }
    />
  )
}

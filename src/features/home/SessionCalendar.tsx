import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useState } from 'react'
import type { Session, WeekStart } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { IconButton } from '@/design'
import { isCurrentPeriod, periodLabel, periodOf, shiftPeriod } from '@/features/progress/domain/period'
import { sessionsIn } from '@/features/progress/domain/stats'
import { MonthCalendar } from '@/features/progress/ui/MonthCalendar'
import css from './HomeScreen.module.css'

interface SessionCalendarProps {
  now: Date
  weekStart: WeekStart
  sessions: Session[]
}

/** Las sesiones hechas, mes a mes. Lo que toca cada día se organiza en Entrenar. */
export function SessionCalendar({ now, weekStart, sessions }: SessionCalendarProps) {
  const [month, setMonth] = useState(() => periodOf('month', now))
  const done = sessionsIn(sessions, month)
  return (
    <section className={css.calendar}>
      <header>
        <h2>Tus sesiones</h2>
        <span aria-live="polite">{plural(done.length, 'sesión', 'sesiones')}</span>
      </header>
      <MonthCalendar
        key={month.start.getTime()}
        month={month.start}
        now={now}
        weekStart={weekStart}
        sessions={done}
        header={
          <div className={css.month}>
            <IconButton label="Mes anterior" onClick={() => setMonth(shiftPeriod(month, -1))}>
              <CaretLeft size={18} weight="bold" />
            </IconButton>
            <h3>{periodLabel(month)}</h3>
            <IconButton
              label="Mes siguiente"
              disabled={isCurrentPeriod(month, now)}
              onClick={() => setMonth(shiftPeriod(month, 1))}
            >
              <CaretRight size={18} weight="bold" />
            </IconButton>
          </div>
        }
      />
    </section>
  )
}

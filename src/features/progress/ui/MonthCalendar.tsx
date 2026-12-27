import { CaretRight } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Session, WeekStart } from '@/core/db/schema'
import { formatLongDate, formatWeekday, startOfWeek, toDayKey, weekDays } from '@/core/lib/dates'
import { Surface, cx } from '@/design'
import { sessionMinutes } from '@/features/session/domain/session'
import css from './Progress.module.css'

interface MonthCalendarProps {
  month: Date
  now: Date
  weekStart: WeekStart
  sessions: Session[]
}

export function MonthCalendar({ month, now, weekStart, sessions }: MonthCalendarProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const today = toDayKey(now)
  const trained = new Set(sessions.map((session) => session.day))
  const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const days = Array.from({ length: total }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1))
  const offset = Math.round((month.getTime() - startOfWeek(month, weekStart).getTime()) / 86_400_000)
  const selectedDate = days.find((day) => toDayKey(day) === selected)
  const selectedSessions = sessions.filter((session) => session.day === selected)

  return (
    <Surface className={css.card}>
      <div className={css.weekdays} aria-hidden="true">
        {weekDays(month, weekStart).map((day) => (
          <span key={day.getDay()}>{formatWeekday(day)}</span>
        ))}
      </div>
      <div className={css.days}>
        {days.map((day, index) => {
          const key = toDayKey(day)
          const done = trained.has(key)
          return (
            <button
              key={key}
              type="button"
              style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={cx(css.day, done && css.trained, key === today && css.today, key === selected && css.selected)}
              disabled={key > today}
              aria-pressed={key === selected}
              aria-label={`${formatLongDate(day)}${done ? ', entrenado' : ''}${key === today ? ', hoy' : ''}`}
              onClick={() => setSelected(key === selected ? null : key)}
            >
              {day.getDate()}
            </button>
          )
        })}
      </div>
      <div className={css.dayDetail} aria-live="polite">
        {selectedDate ? (
          <>
            <strong>{formatLongDate(selectedDate)}</strong>
            {selectedSessions.length === 0 && <p>Sin sesión registrada</p>}
            {selectedSessions.map((session) => (
              <Link key={session.id} to={`/entrenamientos/sesiones/${session.id}`} className={css.sessionLink}>
                {session.title}, {sessionMinutes(session)} min
                <CaretRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            ))}
          </>
        ) : (
          <ul className={css.legend}>
            <li>
              <span className={css.trained} /> Entrenado
            </li>
            <li>
              <span className={css.today} /> Hoy
            </li>
          </ul>
        )}
      </div>
    </Surface>
  )
}

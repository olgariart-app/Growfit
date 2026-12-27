import { Check } from '@phosphor-icons/react'
import type { WeekStart } from '@/core/db/schema'
import { formatWeekday, toDayKey, weekDays } from '@/core/lib/dates'
import css from './WeekStrip.module.css'

interface WeekStripProps {
  now: Date
  weekStart: WeekStart
  /** Días con sesión terminada, AAAA-MM-DD. */
  trained: Set<string>
  /** Días de la semana con rutina asignada. */
  planned: Set<number>
}

/** Semana en curso. Un día previsto que ya pasó no se marca: no hace falta señalar lo que no se hizo. */
export function WeekStrip({ now, weekStart, trained, planned }: WeekStripProps) {
  const today = toDayKey(now)
  return (
    <ol className={css.week} aria-label="Semana en curso">
      {weekDays(now, weekStart).map((day) => {
        const key = toDayKey(day)
        const done = trained.has(key)
        const expected = !done && key >= today && planned.has(day.getDay())
        return (
          <li
            key={key}
            className={css.day}
            data-when={key === today ? 'today' : key < today ? 'past' : 'future'}
            data-done={done || undefined}
            aria-current={key === today ? 'date' : undefined}
          >
            <span className={css.name}>{formatWeekday(day)}</span>
            <span className={css.number}>
              {day.getDate()}
              {done && <Check size={13} weight="bold" className={css.mark} aria-label="entrenado" />}
              {expected && <span className={css.dot} role="img" aria-label="entrenamiento previsto" />}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

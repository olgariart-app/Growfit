import { Check, Pause } from '@phosphor-icons/react'
import { addDays } from '@/core/lib/dates'
import { Surface, cx } from '@/design'
import { goalsMet, type TrainingWeek } from '../domain/evolution'
import css from './Progress.module.css'

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric' })
const dayAndMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

function weekName(start: Date) {
  const end = addDays(start, 6)
  return `${(start.getMonth() === end.getMonth() ? day : dayAndMonth).format(start)} a ${dayAndMonth.format(end)}`
}

function weekNote({ paused, current, done, goal }: TrainingWeek) {
  if (paused) return 'En pausa, no cuenta'
  if (goal === null) return 'Sin objetivo'
  if (done >= goal) return 'Cumplida'
  return current ? 'En curso' : ''
}

/** Al ver el mes, cada semana con sus sesiones. Al ver el año, solo el total: las barras por mes dan el detalle. */
export function Consistency({ weeks, detailed }: { weeks: TrainingWeek[]; detailed: boolean }) {
  const { met, total } = goalsMet(weeks)
  // Las semanas anteriores al primer objetivo y sin sesiones no dicen nada.
  const shown = weeks.filter(({ goal, done }) => goal !== null || done > 0)
  return (
    <Surface className={css.card}>
      <h2 className={css.cardTitle}>Constancia</h2>
      <p className={css.hint}>
        {total === 0
          ? 'Todavía no hay semanas completas con objetivo.'
          : `Has cumplido tu objetivo en ${met} de ${total} ${total === 1 ? 'semana' : 'semanas'}.`}
        {!detailed && ' Las semanas en pausa no cuentan.'}
      </p>
      {detailed && shown.length > 0 && (
        <ul className={css.weeks}>
          {shown.map((week) => {
            const { start, done, goal, paused } = week
            const complete = !paused && goal !== null && done >= goal
            const note = weekNote(week)
            return (
              <li key={start.getTime()}>
                <span className={css.weekName}>
                  {weekName(start)}
                  {note && <small>{note}</small>}
                </span>
                <span className={css.slots} aria-hidden="true">
                  {Array.from({ length: Math.max(goal ?? 0, done) }, (_, index) => (
                    <span key={index} className={cx(css.slot, index < done && css.slotDone)} />
                  ))}
                </span>
                <span className={css.weekValue}>
                  {complete && <Check size={16} weight="bold" aria-hidden="true" />}
                  {paused && <Pause size={16} weight="bold" aria-hidden="true" />}
                  {goal === null ? done : `${done} de ${goal}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Surface>
  )
}

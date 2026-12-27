import { Check } from '@phosphor-icons/react'
import { useState } from 'react'
import type { ActivityKind, Exercise, MuscleGroup, Routine, Session, WeekStart } from '@/core/db/schema'
import { fromDayKey, toDayKey, weekDays } from '@/core/lib/dates'
import { muscleNames, pauseNames, weekdayNames } from '@/core/lib/labels'
import { Button, cx } from '@/design'
import { activities } from '@/features/activities/domain/activities'
import type { WeekProgress } from '@/features/goals/domain/goals'
import { GoalSheet, PauseSheet } from '@/features/goals/ui/GoalEditor'
import { sessionMinutes } from '@/features/session/domain/session'
import css from './HomeScreen.module.css'

interface WeekCardsProps {
  now: Date
  weekStart: WeekStart
  sessions: Session[]
  progress: WeekProgress
  routineFor: (day: Date) => Routine | null
  exercises: Map<string, Exercise>
}

interface Stop {
  day: string | null
  done: boolean
  /** Músculo principal o nombre de la actividad. */
  label?: string
  detail: string
}

const ROOMY = 3

const labelFor = (activity?: { kind: ActivityKind }, muscle?: MuscleGroup) =>
  activity ? activities[activity.kind].name : muscle && muscleNames[muscle]

/** Una pieza de cristal por sesión del objetivo. Nunca señala un día que no se entrenó. */
export function WeekCards({ now, weekStart, sessions, progress, routineFor, exercises }: WeekCardsProps) {
  const [sheet, setSheet] = useState<'goal' | 'pause' | null>(null)
  const { goal, done, pause } = progress
  const today = toDayKey(now)
  const week = weekDays(now, weekStart).map(toDayKey)
  const compact = (goal ?? 0) > ROOMY

  const trained = sessions
    .filter(({ finishedAt, day }) => finishedAt && week.includes(day))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const stops: Stop[] = trained.map((session) => ({
    day: session.day,
    done: true,
    label: labelFor(session.activity, session.exercises[0]?.primaryMuscles[0]),
    detail: `${sessionMinutes(session)} min`,
  }))
  for (const day of week) {
    if (day < today || trained.some((session) => session.day === day)) continue
    const routine = routineFor(fromDayKey(day))
    if (!routine) continue
    const first = exercises.get(routine.exercises[0]?.exerciseId ?? '')
    stops.push({ day, done: false, label: labelFor(routine.activity, first?.primaryMuscle), detail: day === today ? 'pendiente' : 'previsto' })
  }

  const nameOf = (day: string | null, index: number) => {
    if (!day) return compact ? String(index + 1) : `Sesión ${index + 1}`
    if (day === today) return 'Hoy'
    const name = weekdayNames[fromDayKey(day).getDay()] ?? ''
    return compact ? name.slice(0, 3) : name
  }

  return (
    <section className={css.week}>
      <header>
        <h2>Tu semana</h2>
        {goal !== null && (
          <button type="button" className={css.textButton} onClick={() => setSheet('pause')}>
            {pause ? `En pausa: ${pauseNames[pause.reason].toLowerCase()}` : 'Pausar'}
          </button>
        )}
      </header>
      {goal === null ? (
        <div className={css.choose}>
          <p>¿Cuántos días quieres entrenar? Verás aquí cada sesión.</p>
          <Button variant="secondary" size="compact" onClick={() => setSheet('goal')}>
            Elegir
          </Button>
        </div>
      ) : (
        <ol
          className={cx(css.stops, compact && css.compact)}
          style={{ gridTemplateColumns: `repeat(${goal}, minmax(0, 1fr))` }}
          aria-label={`${done} de ${goal} sesiones esta semana`}
        >
          {Array.from({ length: goal }, (_, index) => {
            const stop = stops[index] ?? { day: null, done: false, detail: 'cuando quieras' }
            return (
              <li key={index}>
                {stop.done ? (
                  <span className={css.done}>
                    <Check size={17} weight="bold" aria-label="Hecha" />
                  </span>
                ) : (
                  <span className={css.pending} />
                )}
                <strong>{nameOf(stop.day, index)}</strong>
                {!compact && (
                  <span>
                    {stop.label && (
                      <>
                        {stop.label}
                        <br />
                      </>
                    )}
                    {stop.detail}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      )}
      <GoalSheet open={sheet === 'goal'} weekStart={weekStart} onClose={() => setSheet(null)} />
      <PauseSheet open={sheet === 'pause'} weekStart={weekStart} onClose={() => setSheet(null)} />
    </section>
  )
}

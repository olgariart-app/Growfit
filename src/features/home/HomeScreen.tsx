import { CaretRight } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { usePreferences, useProfile } from '@/core/db/settings'
import { formatLongDate, greeting } from '@/core/lib/dates'
import { useNow } from '@/core/lib/useNow'
import { ListGroup, Screen } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { WeekGoal } from '@/features/goals/ui/WeekGoal'
import { SeedIllustration } from '@/features/growth/SeedIllustration'
import { useRoutines, useSchedule } from '@/features/routines/data'
import { useSessions } from '@/features/session/data'
import { SessionRows } from '@/features/session/ui/SessionRows'
import { WorkoutCard } from '@/features/session/ui/WorkoutCard'
import { WeekStrip } from './WeekStrip'
import css from './HomeScreen.module.css'

const LATEST = 3

export function HomeScreen() {
  const now = useNow()
  const weekStart = usePreferences()?.weekStart
  const name = useProfile()?.name
  const sessions = useSessions()
  const schedule = useSchedule()
  const routines = useRoutines()
  const exercises = useExercises()

  const finished = sessions
    ?.filter(({ finishedAt }) => finishedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const planned = schedule?.filter(({ routineId }) => routines?.some(({ id }) => id === routineId))

  return (
    <Screen title={name ? `${greeting(now)}, ${name}` : greeting(now)} subtitle={formatLongDate(now)}>
      {weekStart && finished && sessions && planned && exercises && (
        <>
          <WeekStrip
            now={now}
            weekStart={weekStart}
            trained={new Set(finished.map(({ day }) => day))}
            planned={new Set(planned.map(({ weekday }) => weekday))}
          />
          <WorkoutCard
            now={now}
            active={sessions.find(({ finishedAt }) => !finishedAt) ?? null}
            sessions={sessions}
            exercises={exercises.map}
          />
          <WeekGoal now={now} weekStart={weekStart} sessions={sessions} />
        </>
      )}

      <Link to="/cultivo" className={css.growth}>
        <SeedIllustration className={css.seed} />
        <span className={css.growthText}>
          <strong>Cultivo</strong>
          <span>Tu primera semilla te espera</span>
        </span>
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </Link>

      {finished && finished.length > 0 && (
        <ListGroup title="Últimas sesiones">
          <SessionRows sessions={finished.slice(0, LATEST)} now={now} />
        </ListGroup>
      )}
    </Screen>
  )
}

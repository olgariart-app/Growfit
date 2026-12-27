import { usePreferences, useProfile } from '@/core/db/settings'
import { formatLongDate, greeting } from '@/core/lib/dates'
import { useNow } from '@/core/lib/useNow'
import { ListGroup, Screen } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { usePlan, useRoutines } from '@/features/routines/data'
import { routineOn } from '@/features/routines/domain/calendar'
import { useSessions } from '@/features/session/data'
import { SessionRows } from '@/features/session/ui/SessionRows'
import { WorkoutCard } from '@/features/session/ui/WorkoutCard'
import { WeekCard } from './WeekCard'

const LATEST = 3

export function HomeScreen() {
  const now = useNow()
  const weekStart = usePreferences()?.weekStart
  const name = useProfile()?.name
  const sessions = useSessions()
  const plan = usePlan()
  const routines = useRoutines()
  const exercises = useExercises()

  const finished = sessions
    ?.filter(({ finishedAt }) => finishedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))

  return (
    <Screen title={name ? `${greeting(now)}, ${name}` : greeting(now)} subtitle={formatLongDate(now)}>
      {weekStart && sessions && plan && routines && exercises && (
        <>
          <WeekCard
            now={now}
            weekStart={weekStart}
            sessions={sessions}
            isPlanned={(day) => routineOn(day, plan, routines) !== null}
          />
          <WorkoutCard
            now={now}
            active={sessions.find(({ finishedAt }) => !finishedAt) ?? null}
            sessions={sessions}
            exercises={exercises.map}
          />
        </>
      )}

      {finished && finished.length > 0 && (
        <ListGroup title="Últimas sesiones">
          <SessionRows sessions={finished.slice(0, LATEST)} now={now} />
        </ListGroup>
      )}
    </Screen>
  )
}

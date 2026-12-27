import type { Goal, Pause, Plant, Session, WeekStart } from '@/core/db/schema'
import { addDays, fromDayKey, startOfWeek, toDayKey } from '@/core/lib/dates'
import { goalForWeek, pauseForWeek } from '@/features/goals/domain/goals'
import { effectiveSets } from '@/features/session/domain/history'
import { sessionRecords } from '@/features/session/domain/session'

export interface ChallengeData {
  sessions: Session[]
  goals: Goal[]
  pauses: Pause[]
  plants: Plant[]
  weekStart: WeekStart
}

/**
 * Lo que ha pasado, como lista de días: el reto de «10 sesiones» se cumple el día de la décima. Así cada reto sabe
 * cuánto lleva y cuándo se consiguió, también con sesiones apuntadas más tarde.
 */
export type Fact = 'sessions' | 'weeks' | 'streak' | 'records' | 'fullRoutines' | 'exercises' | 'muscles' | 'activities' | 'plants'

const byDay = (a: Session, b: Session) => a.day.localeCompare(b.day) || a.startedAt.localeCompare(b.startedAt)

/** Semanas con el objetivo cumplido, por el día en que se cumplió, y la racha más larga. */
function goalWeeks(sessions: Session[], { goals, pauses, weekStart }: ChallengeData, now: Date) {
  const weeks: string[] = []
  let streak = 0
  // El día en que la racha llegó por primera vez a cada longitud.
  const longest: string[] = []
  const first = sessions[0]
  if (!first) return { weeks, longest }
  const current = toDayKey(startOfWeek(now, weekStart))
  const days = new Map<string, string[]>()
  for (const { day } of sessions) {
    const key = toDayKey(startOfWeek(fromDayKey(day), weekStart))
    days.set(key, [...(days.get(key) ?? []), day])
  }
  for (let start = startOfWeek(fromDayKey(first.day), weekStart); toDayKey(start) <= current; start = addDays(start, 7)) {
    const goal = goalForWeek(goals, start)
    const reached = goal ? days.get(toDayKey(start))?.[goal - 1] : undefined
    if (reached) {
      weeks.push(reached)
      streak++
      if (streak > longest.length) longest.push(reached)
    } else if (toDayKey(start) !== current && !pauseForWeek(pauses, start)) {
      // Una pausa no rompe la racha, y la semana en curso aún está a tiempo.
      streak = 0
    }
  }
  return { weeks, longest }
}

const isFull = ({ routineId, exercises }: Session) =>
  routineId !== undefined &&
  exercises.length > 0 &&
  exercises.every((exercise) => effectiveSets(exercise).length >= Math.max(1, exercise.plan?.sets ?? 1))

/** Cada dato se calcula solo si algún reto pendiente lo pide: los récords recorren todo el historial. */
export function factsOf(data: ChallengeData, now: Date): Record<Fact, () => string[]> {
  const today = toDayKey(now)
  const sessions = data.sessions.filter(({ finishedAt, day }) => finishedAt && day <= today).sort(byDay)
  /** El primer día de cada valor distinto. */
  const firsts = (values: (session: Session) => string[]) => {
    const seen = new Map<string, string>()
    for (const session of sessions) for (const value of values(session)) if (!seen.has(value)) seen.set(value, session.day)
    return [...seen.values()]
  }
  const done = (session: Session) => session.exercises.filter((exercise) => effectiveSets(exercise).length > 0)
  return {
    sessions: () => sessions.map(({ day }) => day),
    weeks: () => goalWeeks(sessions, data, now).weeks,
    streak: () => goalWeeks(sessions, data, now).longest,
    records: () => sessions.flatMap((session) => sessionRecords(session, sessions).map(() => session.day)),
    fullRoutines: () => sessions.filter(isFull).map(({ day }) => day),
    exercises: () => firsts((session) => done(session).map(({ exerciseId }) => exerciseId)),
    muscles: () =>
      firsts((session) => done(session).flatMap(({ primaryMuscles }) => primaryMuscles.filter((muscle) => muscle !== 'cardio'))),
    activities: () => sessions.filter(({ activity }) => activity).map(({ day }) => day),
    plants: () => data.plants.flatMap(({ completedOn }) => completedOn ?? []).sort(),
  }
}

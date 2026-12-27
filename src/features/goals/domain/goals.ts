import type { Goal, Pause, Session, WeekStart } from '@/core/db/schema'
import { addDays, startOfWeek, toDayKey } from '@/core/lib/dates'

/**
 * Objetivo vigente en la semana que empieza en `weekStart`. Se mira a mitad de semana para que
 * cambiar el primer día entre lunes y domingo no mueva un objetivo a la semana de al lado.
 */
export function goalForWeek(goals: Goal[], weekStart: Date): number | null {
  const middle = toDayKey(addDays(weekStart, 3))
  const valid = goals.filter(({ effectiveFrom }) => effectiveFrom <= middle)
  const latest = valid.reduce<Goal | null>((a, b) => (!a || b.effectiveFrom > a.effectiveFrom ? b : a), null)
  return latest?.sessionsPerWeek ?? null
}

/** El primer objetivo vale desde esta semana. Los siguientes, desde la próxima. */
export function effectiveDay(goals: Goal[], now: Date, weekStart: WeekStart): string {
  const week = startOfWeek(now, weekStart)
  return toDayKey(goalForWeek(goals, week) === null ? week : addDays(week, 7))
}

export function pauseForWeek(pauses: Pause[], weekStart: Date): Pause | null {
  const from = toDayKey(weekStart)
  const to = toDayKey(addDays(weekStart, 6))
  return pauses.find((pause) => pause.from <= to && (pause.to === undefined || pause.to >= from)) ?? null
}

export interface WeekProgress {
  goal: number | null
  done: number
  pause: Pause | null
  /** De 0 a 1. Pasarse del objetivo no suma más: así no se premia entrenar de más. */
  ratio: number
}

export function weekProgress(
  date: Date,
  weekStart: WeekStart,
  data: { sessions: Session[]; goals: Goal[]; pauses: Pause[] },
): WeekProgress {
  const start = startOfWeek(date, weekStart)
  const from = toDayKey(start)
  const to = toDayKey(addDays(start, 6))
  const goal = goalForWeek(data.goals, start)
  const done = data.sessions.filter(({ day, finishedAt }) => finishedAt && day >= from && day <= to).length
  return { goal, done, pause: pauseForWeek(data.pauses, start), ratio: goal ? Math.min(1, done / goal) : 0 }
}

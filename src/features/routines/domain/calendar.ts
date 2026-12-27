import type { DayPlan, Routine, ScheduleDay, Session } from '@/core/db/schema'
import { addDays, toDayKey } from '@/core/lib/dates'

interface Plan {
  schedule: ScheduleDay[]
  dayPlans: DayPlan[]
}

/** Lo que toca un día: el cambio de esa fecha si lo hay y, si no, lo habitual de ese día de la semana. */
export function routineOn(date: Date, { schedule, dayPlans }: Plan, routines: Routine[]): Routine | null {
  const key = toDayKey(date)
  const change = dayPlans.find(({ day }) => day === key)
  const id = change ? change.routineId : schedule.find(({ weekday }) => weekday === date.getDay())?.routineId
  return routines.find((routine) => routine.id === id) ?? null
}

export interface PlannedWorkout {
  routine: Routine
  date: Date
}

const HORIZON = 28

/** Hoy si toca y aún no se ha entrenado; si no, el siguiente día con rutina. */
export function nextWorkout(plan: Plan, routines: Routine[], sessions: Session[], now: Date): PlannedWorkout | null {
  const trainedToday = sessions.some(({ day, finishedAt }) => finishedAt && day === toDayKey(now))
  for (let offset = trainedToday ? 1 : 0; offset <= HORIZON; offset++) {
    const date = addDays(now, offset)
    const routine = routineOn(date, plan, routines)
    if (routine) return { routine, date }
  }
  return null
}

const CONNECTORS = new Set(['y', 'e', 'de', 'del', 'la', 'el', 'con', 'sin', 'para', 'a'])

/** Hasta tres letras para reconocer la rutina en el calendario: «Pierna y glúteo» → PG, «Espalda» → ESP. */
export function initials(name: string): string {
  const words = name
    .normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word, index, all) => word && (!CONNECTORS.has(word.toLowerCase()) || (word === 'A' && index === all.length - 1)))
  const short = words.length > 1 ? words.map((word) => word.charAt(0)).join('') : (words[0] ?? '?')
  return short.slice(0, 3).toUpperCase()
}

/** Las rutinas creadas antes de que existiera el color usan su posición. */
export const routineColor = (routine: Routine, routines: Routine[]) =>
  (routine.color ?? Math.max(0, routines.indexOf(routine))) % 8

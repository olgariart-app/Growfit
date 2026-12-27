import { MUSCLE_GROUPS, type MuscleGroup, type Session } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { periodRange, type Period } from './period'

export interface Summary {
  sessions: number
  minutes: number
  volumeKg: number
  sessionsPerWeek: number
}

const DAY = 24 * 60 * 60 * 1000
const isFinished = (session: Session) => session.finishedAt !== undefined

// Las fechas se comparan en UTC para que el cambio de hora no sume ni reste un día.
const dayNumber = (key: string) => Date.parse(`${key}T00:00:00Z`) / DAY

export const sessionMinutes = ({ startedAt, finishedAt }: Session) =>
  finishedAt ? Math.max(0, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60_000)) : 0

const doneSets = (session: Session) => session.exercises.flatMap((exercise) => exercise.sets.filter((set) => set.done))

/** Solo cuentan las sesiones terminadas. */
export function sessionsIn(sessions: Session[], period: Period): Session[] {
  const { from, to } = periodRange(period)
  return sessions.filter((session) => isFinished(session) && session.day >= from && session.day <= to)
}

/**
 * La media semanal cuenta desde la primera sesión registrada y hasta hoy: así, empezar
 * a mitad de año o consultar un mes a medias no hunde la cifra.
 */
export function summarize(all: Session[], period: Period, now: Date): Summary {
  const inPeriod = sessionsIn(all, period)
  const { from, to } = periodRange(period)
  const today = toDayKey(now)
  const first = all.filter(isFinished).reduce((earliest, { day }) => (day < earliest ? day : earliest), today)
  const start = first > from ? first : from
  const end = today < to ? today : to
  const weeks = Math.max(1, (dayNumber(end) - dayNumber(start) + 1) / 7)

  return {
    sessions: inPeriod.length,
    minutes: inPeriod.reduce((total, session) => total + sessionMinutes(session), 0),
    volumeKg: inPeriod
      .flatMap(doneSets)
      .reduce((total, set) => total + set.weightKg * set.reps, 0),
    sessionsPerWeek: inPeriod.length / weeks,
  }
}

export interface MuscleShare {
  muscle: MuscleGroup
  sets: number
}

/** Series completadas por grupo principal, de más a menos. Incluye los grupos a cero: también informan. */
export function setsByMuscle(sessions: Session[]): MuscleShare[] {
  const totals = new Map<MuscleGroup, number>(MUSCLE_GROUPS.map((muscle) => [muscle, 0]))
  for (const exercise of sessions.flatMap((session) => session.exercises)) {
    const done = exercise.sets.filter((set) => set.done).length
    for (const muscle of new Set(exercise.primaryMuscles)) totals.set(muscle, (totals.get(muscle) ?? 0) + done)
  }
  return [...totals].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets)
}

export function sessionsByMonth(sessions: Session[], year: number): number[] {
  const months = Array.from({ length: 12 }, () => 0)
  for (const session of sessions) {
    if (!isFinished(session) || !session.day.startsWith(`${year}-`)) continue
    const month = Number(session.day.slice(5, 7)) - 1
    months[month] = (months[month] ?? 0) + 1
  }
  return months
}

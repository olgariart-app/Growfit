import { MUSCLE_GROUPS, type MuscleGroup, type Session } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { effectiveSets } from '@/features/session/domain/history'
import { sessionMinutes, sessionVolume } from '@/features/session/domain/session'
import { periodRange, type Period } from './period'

export interface Summary {
  sessions: number
  minutes: number
  volumeKg: number
  sessionsPerWeek: number
  /** Semanas transcurridas del periodo. Nunca menos de una. */
  weeks: number
}

const DAY = 24 * 60 * 60 * 1000
const isFinished = (session: Session) => session.finishedAt !== undefined

// Las fechas se comparan en UTC para que el cambio de hora no sume ni reste un día.
const dayNumber = (key: string) => Date.parse(`${key}T00:00:00Z`) / DAY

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
    volumeKg: inPeriod.reduce((total, session) => total + sessionVolume(session), 0),
    sessionsPerWeek: inPeriod.length / weeks,
    weeks,
  }
}

export interface MuscleShare {
  muscle: MuscleGroup
  sets: number
}

/** Un ejercicio trabaja menos sus músculos secundarios: cada serie les cuenta media. */
const SECONDARY_SHARE = 0.5

/** Series efectivas por músculo, de más a menos. Incluye los grupos a cero: también informan. */
export function setsByMuscle(sessions: Session[]): MuscleShare[] {
  const totals = new Map<MuscleGroup, number>(MUSCLE_GROUPS.map((muscle) => [muscle, 0]))
  const add = (muscle: MuscleGroup, sets: number) => totals.set(muscle, (totals.get(muscle) ?? 0) + sets)
  for (const exercise of sessions.flatMap((session) => session.exercises)) {
    const done = effectiveSets(exercise).length
    const primary = new Set(exercise.primaryMuscles)
    for (const muscle of primary) add(muscle, done)
    for (const muscle of new Set(exercise.secondaryMuscles)) if (!primary.has(muscle)) add(muscle, done * SECONDARY_SHARE)
  }
  return [...totals].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets)
}

export const weeklySets = (sessions: Session[], weeks: number): MuscleShare[] =>
  setsByMuscle(sessions).map(({ muscle, sets }) => ({ muscle, sets: sets / weeks }))

const SMALL: MuscleGroup[] = ['adductors', 'calves', 'biceps', 'triceps', 'core']

/** Series semanales orientativas para ganar músculo con experiencia previa. El cardio no se mide en series. */
export function weeklyReference(muscle: MuscleGroup): { min: number; max: number } | null {
  if (muscle === 'cardio') return null
  return SMALL.includes(muscle) ? { min: 6, max: 10 } : { min: 10, max: 20 }
}

/** Último día en que cada músculo fue el principal de algún ejercicio. */
export function lastTrained(sessions: Session[]): Map<MuscleGroup, string> {
  const last = new Map<MuscleGroup, string>()
  for (const session of sessions.filter(isFinished)) {
    for (const exercise of session.exercises) {
      if (effectiveSets(exercise).length === 0) continue
      for (const muscle of exercise.primaryMuscles) {
        if (session.day > (last.get(muscle) ?? '')) last.set(muscle, session.day)
      }
    }
  }
  return last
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

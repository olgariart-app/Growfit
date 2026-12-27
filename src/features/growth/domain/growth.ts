import type { Goal, Plant, Session, SpeciesId, WeekStart } from '@/core/db/schema'
import { fromDayKey, startOfWeek, toDayKey } from '@/core/lib/dates'
import { goalForWeek } from '@/features/goals/domain/goals'

export const STAGES = ['seed', 'sprout', 'small', 'growing', 'adult', 'bloom'] as const
export type Stage = (typeof STAGES)[number]

export const LAST_STAGE = STAGES.length - 1

export interface Growth {
  /** Semanas de objetivo cumplido que lleva. Una a medias suma su parte. */
  weeks: number
  /** De 0 (semilla) a 5 (completa), con decimales: la planta también crece entre fases. */
  size: number
  stage: Stage
  completedOn: string | null
}

export interface GrowthData {
  sessions: Session[]
  goals: Goal[]
  weekStart: WeekStart
}

// Tres tercios no suman exactamente uno en coma flotante.
const EPSILON = 1e-6

export const stageOf = (size: number): Stage => STAGES[Math.min(LAST_STAGE, Math.floor(size + EPSILON))]!

/**
 * Cada sesión vale su parte del objetivo de su semana, hasta cumplirlo: quien se propone dos avanza igual que
 * quien se propone cuatro, y pasarse no suma más. Una semana sin entrenar no suma, pero tampoco resta.
 */
export function growthOf(plant: Plant, { sessions, goals, weekStart }: GrowthData): Growth {
  if (plant.completedOn) {
    return { weeks: plant.weeks, size: LAST_STAGE, stage: 'bloom', completedOn: plant.completedOn }
  }

  const counted = new Map<string, number>()
  let weeks = 0
  let completedOn: string | null = null
  const valid = sessions
    .filter(({ id, day, finishedAt }) => finishedAt && day >= plant.plantedOn && !plant.spent.includes(id))
    .sort((a, b) => a.day.localeCompare(b.day))

  for (const { day } of valid) {
    const week = startOfWeek(fromDayKey(day), weekStart)
    const key = toDayKey(week)
    const goal = goalForWeek(goals, week)
    const before = counted.get(key) ?? 0
    if (!goal || before >= goal) continue
    counted.set(key, before + 1)
    weeks += 1 / goal
    if (weeks >= plant.weeks - EPSILON) {
      weeks = plant.weeks
      completedOn = day
      break
    }
  }

  const size = (weeks / plant.weeks) * LAST_STAGE
  return { weeks, size, stage: stageOf(size), completedOn }
}

/** Sesiones que faltan para la fase siguiente si se mantiene el objetivo. */
export function sessionsToNextStage(plant: Plant, { size }: Growth, goal: number): number {
  const next = Math.min(LAST_STAGE, Math.floor(size + EPSILON) + 1)
  return Math.max(0, Math.ceil(((next - size) / LAST_STAGE) * plant.weeks * goal - EPSILON))
}

/** Las sesiones del día que ya completaron una planta no hacen crecer también a la siguiente. */
export function newPlant(id: string, speciesId: SpeciesId, color: string, weeks: number, now: Date, plants: Plant[], sessions: Session[]): Plant {
  const today = toDayKey(now)
  const reused = plants.some(({ completedOn }) => completedOn === today)
  const spent = reused ? sessions.filter(({ day, finishedAt }) => finishedAt && day === today).map((session) => session.id) : []
  return { id, species: speciesId, color, plantedOn: today, weeks, spent, seen: 0 }
}

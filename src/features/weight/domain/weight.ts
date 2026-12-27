import type { BodyWeight } from '@/core/db/schema'
import { periodRange, type Period } from '@/features/progress/domain/period'

export const WEIGHT_LIMITS = { min: 20, max: 400 }

export interface WeightTrend {
  /** El último del periodo. */
  latest: BodyWeight
  /** Los del periodo, y delante el último anterior: es el punto de partida. */
  points: BodyWeight[]
  /** Con signo. `null` si solo hay un registro. */
  changeKg: number | null
}

/** Recibe los registros ordenados por día. */
export function weightTrend(entries: BodyWeight[], period: Period): WeightTrend | null {
  const { from, to } = periodRange(period)
  const inside = entries.filter(({ day }) => day >= from && day <= to)
  const latest = inside.at(-1)
  if (!latest) return null
  const before = entries.filter(({ day }) => day < from).at(-1)
  const points = before ? [before, ...inside] : inside
  const first = points[0]
  return { latest, points, changeKg: first && points.length > 1 ? latest.weightKg - first.weightKg : null }
}

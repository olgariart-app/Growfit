import type { Measure, SetRecord, WeightUnit } from '@/core/db/schema'
import { formatClock } from './dates'
import { decimal } from './labels'
import { formatWeight } from './units'

export const formatDistance = (meters: number) => `${decimal.format(meters / 1000)} km`

/** Todas las series, sin repetir el peso cuando no cambia: «40 kg × 10, 9, 8». */
export function formatSets(sets: SetRecord[], measure: Measure, unit: WeightUnit): string {
  if (measure === 'reps') return `${sets.map(({ reps }) => reps).join(', ')} reps`
  if (measure !== 'load' && measure !== 'assisted') return sets.map((set) => formatSet(set, measure, unit)).join(' · ')
  const groups: { weightKg: number; reps: number[] }[] = []
  for (const { weightKg, reps } of sets) {
    const last = groups.at(-1)
    if (last?.weightKg === weightKg) last.reps.push(reps)
    else groups.push({ weightKg, reps: [reps] })
  }
  return groups.map(({ weightKg, reps }) => `${formatWeight(weightKg, unit)} × ${reps.join(', ')}`).join(' · ')
}

/** Una serie en texto: «40 kg × 8», «12 reps», «0:45» o «15:00, 1,2 km». */
function formatSet(set: SetRecord, measure: Measure, unit: WeightUnit): string {
  switch (measure) {
    case 'load':
    case 'assisted':
      return `${formatWeight(set.weightKg, unit)} × ${set.reps}`
    case 'reps':
      return `${set.reps} reps`
    case 'time':
      return formatClock(set.seconds ?? 0)
    case 'cardio':
      return [formatClock(set.seconds ?? 0), set.meters ? formatDistance(set.meters) : ''].filter(Boolean).join(', ')
  }
}

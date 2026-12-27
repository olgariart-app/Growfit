import type { WeightUnit } from '@/core/db/schema'
import { formatClock } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { formatWeight } from '@/core/lib/units'
import type { PersonalRecord } from '../domain/session'

export function recordText({ kind, value, previous }: PersonalRecord, unit: WeightUnit): string {
  const format = (amount: number) =>
    kind === 'weight' ? formatWeight(amount, unit) : kind === 'reps' ? plural(amount, 'repetición', 'repeticiones') : formatClock(amount)
  return `${format(value)}. Tu mejor marca era ${format(previous)}`
}

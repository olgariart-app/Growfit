import type { MuscleGroup, WeightUnit } from '@/core/db/schema'

export const whole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 })
export const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
const LB_PER_KG = 2.20462262

export function splitDuration(minutes: number): [string, string] {
  if (minutes < 60) return [whole.format(minutes), 'min']
  return [decimal.format(minutes / 60), 'h']
}

export const formatVolume = (kg: number, unit: WeightUnit) => whole.format(unit === 'kg' ? kg : kg * LB_PER_KG)

export const muscleNames: Record<MuscleGroup, string> = {
  glutes: 'Glúteos',
  legs: 'Piernas',
  back: 'Espalda',
  chest: 'Pecho',
  shoulders: 'Hombros',
  arms: 'Brazos',
  core: 'Core',
  cardio: 'Cardio',
}

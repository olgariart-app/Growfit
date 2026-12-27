import type { Equipment, WeightUnit } from '@/core/db/schema'

const LB_PER_KG = 2.20462262
const round = (value: number, step: number) => Math.round(value / step) * step

export const toUnit = (kg: number, unit: WeightUnit) => (unit === 'kg' ? kg : kg * LB_PER_KG)

/** Lo que se ve en pantalla: dos decimales en kilos y uno en libras, para que 45 lb no se convierta en 44,99. */
export const displayWeight = (kg: number, unit: WeightUnit) =>
  unit === 'kg' ? Math.round(kg * 100) / 100 : Math.round(kg * LB_PER_KG * 10) / 10

export const fromUnit = (value: number, unit: WeightUnit) => (unit === 'kg' ? value : value / LB_PER_KG)

const format = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })
export const formatWeight = (kg: number, unit: WeightUnit) => `${format.format(displayWeight(kg, unit))} ${unit}`

const formatTenth = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
export const formatCm = (cm: number) => `${formatTenth.format(cm)} cm`

/** Salto habitual entre un peso y el siguiente en un gimnasio, en la unidad elegida. */
export function weightStep(equipment: Equipment, kg: number, unit: WeightUnit): number {
  const value = displayWeight(kg, unit)
  if (unit === 'kg') {
    if (equipment === 'dumbbell') return value < 10 ? 1 : 2
    if (equipment === 'machine' || equipment === 'cable') return value < 20 ? 2.5 : 5
    return 2.5
  }
  if (equipment === 'dumbbell') return value < 25 ? 2.5 : 5
  if (equipment === 'machine' || equipment === 'cable') return value < 45 ? 5 : 10
  return 5
}

/** Suma o resta saltos en la unidad visible y devuelve kilos. Nunca baja de cero. */
export function moveWeight(kg: number, steps: number, equipment: Equipment, unit: WeightUnit): number {
  const value = displayWeight(kg, unit) + steps * weightStep(equipment, kg, unit)
  return fromUnit(Math.max(0, value), unit)
}

export const roundWeight = (kg: number, equipment: Equipment, unit: WeightUnit) =>
  fromUnit(round(toUnit(kg, unit), weightStep(equipment, kg, unit)), unit)

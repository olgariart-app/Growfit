import type { BodyFormula, BodyProfile, BodyWeight, Measurement } from '@/core/db/schema'

export const HEIGHT_LIMITS = { min: 100, max: 250 }
export const NECK_LIMITS = { min: 20, max: 70 }
export const WAIST_LIMITS = { min: 40, max: 200 }
export const HIP_LIMITS = { min: 50, max: 220 }

/** Intervalo de referencia para mayores de 20 años (OMS y CDC). El de arriba ya queda fuera. */
export const BMI_REFERENCE = { from: 18.5, to: 25 }

const squareMeters = (heightCm: number) => (heightCm / 100) ** 2

export const bmi = (weightKg: number, heightCm: number) => weightKg / squareMeters(heightCm)

/** Los pesos que dan el intervalo de referencia con esa altura. */
export const referenceWeights = (heightCm: number): [number, number] => [
  BMI_REFERENCE.from * squareMeters(heightCm),
  BMI_REFERENCE.to * squareMeters(heightCm),
]

type Tape = Pick<Measurement, 'neckCm' | 'waistCm' | 'hipCm'>

/**
 * Porcentaje de grasa con la fórmula de la Marina de EE. UU. (Hodgdon y Beckett, 1984), en centímetros.
 * Error habitual de 3 a 4 puntos. `null` si falta una medida o el resultado no es posible.
 */
export function bodyFat(formula: BodyFormula, heightCm: number, { neckCm, waistCm, hipCm }: Tape): number | null {
  if (formula === 'female' && !hipCm) return null
  const girth = waistCm - neckCm + (formula === 'female' ? (hipCm ?? 0) : 0)
  if (girth <= 0) return null
  const density =
    formula === 'female'
      ? 1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(heightCm)
      : 1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(heightCm)
  const fat = 495 / density - 450
  return fat >= 3 && fat <= 65 ? fat : null
}

export interface Composition {
  /** Porcentaje. */
  fat: number
  /** Todo lo que no es grasa: músculo, huesos, órganos y agua. `null` sin ningún peso apuntado. */
  leanKg: number | null
  /** Masa magra entre la altura al cuadrado: permite comparar sin que cuente ser más alto. */
  leanIndex: number | null
}

/** Usa el peso que había cuando se tomaron las medidas. Recibe los pesos ordenados por día. */
export function composition({ heightCm, formula }: BodyProfile, tape: Measurement, weights: BodyWeight[]): Composition | null {
  if (!heightCm || !formula) return null
  const fat = bodyFat(formula, heightCm, tape)
  if (fat === null) return null
  const weight = weights.findLast(({ day }) => day <= tape.day) ?? weights[0]
  const leanKg = weight ? weight.weightKg * (1 - fat / 100) : null
  return { fat, leanKg, leanIndex: leanKg === null ? null : leanKg / squareMeters(heightCm) }
}

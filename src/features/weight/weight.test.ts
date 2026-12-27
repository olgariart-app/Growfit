import { expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import { createBackup, parseBackup, restoreBackup } from '@/core/backup/backup'
import { periodOf } from '@/features/progress/domain/period'
import { saveBodyWeight } from './data'
import { bodyFat, bmi, composition, referenceWeights } from './domain/composition'
import { weightTrend } from './domain/weight'

const december = periodOf('month', new Date(2026, 11, 1))
const entry = (day: string, weightKg: number) => ({ day, weightKg })

it('parte del último registro anterior al periodo', () => {
  const entries = [entry('2026-10-01', 70), entry('2026-11-28', 68), entry('2026-12-05', 67.5), entry('2026-12-19', 67)]
  expect(weightTrend(entries, december)).toMatchObject({ latest: { weightKg: 67 }, changeKg: -1 })
  expect(weightTrend(entries, december)?.points).toHaveLength(3)
  expect(weightTrend([entry('2026-12-05', 67)], december)?.changeKg).toBeNull()
  expect(weightTrend([entry('2026-10-01', 70)], december)).toBeNull()
})

it('guarda uno por día, deja corregir la fecha y entra en la copia', async () => {
  const database = new GrowfitDatabase('test-weight')
  await saveBodyWeight(entry('2026-12-05', 67), undefined, database)
  await saveBodyWeight(entry('2026-12-05', 68), undefined, database)
  await saveBodyWeight(entry('2026-12-06', 68), '2026-12-05', database)
  const backup = parseBackup(JSON.stringify(await createBackup('1', new Date(), database)), database)
  await database.bodyWeights.clear()
  await restoreBackup(backup, database)
  expect(await database.bodyWeights.toArray()).toEqual([entry('2026-12-06', 68)])
  await database.delete()
})

it('calcula el índice de masa corporal y los pesos de referencia', () => {
  expect(bmi(65, 170)).toBeCloseTo(22.49, 2)
  const [low, high] = referenceWeights(170)
  expect(bmi(low, 170)).toBeCloseTo(18.5)
  expect(bmi(high, 170)).toBeCloseTo(25)
})

it('estima la grasa igual que la versión publicada en pulgadas', () => {
  const inches = (cm: number) => Math.log10(cm / 2.54)
  const female = 163.205 * inches(75 + 98 - 32) - 97.684 * inches(168) - 78.387
  const male = 86.01 * inches(85 - 38) - 70.041 * inches(178) + 36.76
  // Las dos versiones redondean sus coeficientes: coinciden en menos de medio punto.
  expect(Math.abs(bodyFat('female', 168, { neckCm: 32, waistCm: 75, hipCm: 98 })! - female)).toBeLessThan(0.5)
  expect(Math.abs(bodyFat('male', 178, { neckCm: 38, waistCm: 85 })! - male)).toBeLessThan(0.5)
})

it('sin los datos que hacen falta o con medidas imposibles no da ningún resultado', () => {
  expect(bodyFat('female', 168, { neckCm: 32, waistCm: 75 })).toBeNull()
  expect(bodyFat('male', 178, { neckCm: 60, waistCm: 60 })).toBeNull()
})

it('la masa magra usa el peso más cercano anterior a las medidas', () => {
  const weights = [entry('2026-10-01', 70), entry('2026-12-01', 66), entry('2026-12-20', 60)]
  const result = composition({ heightCm: 168, formula: 'female' }, { day: '2026-12-05', neckCm: 32, waistCm: 75, hipCm: 98 }, weights)!
  expect(result.leanKg).toBeCloseTo(66 * (1 - result.fat / 100))
  expect(result.leanIndex).toBeCloseTo(result.leanKg! / 1.68 ** 2)
  expect(composition({ heightCm: 168, formula: 'female' }, { day: '2026-12-05', neckCm: 32, waistCm: 75, hipCm: 98 }, [])?.leanKg).toBeNull()
})

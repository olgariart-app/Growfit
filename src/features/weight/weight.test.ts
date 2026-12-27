import { expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import { createBackup, parseBackup, restoreBackup } from '@/core/backup/backup'
import { periodOf } from '@/features/progress/domain/period'
import { saveBodyWeight } from './data'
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

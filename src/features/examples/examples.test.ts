import { afterEach, beforeEach, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import { saveProfile } from '@/core/db/settings'
import { duplicateRoutine } from '@/features/routines/data'
import { isItem } from '@/features/garden/domain/catalog'
import { fits } from '@/features/garden/domain/placement'
import { unlockedBy } from '@/features/challenges/domain/challenges'
import { hasExamples, removeExamples, resetWithExamples } from './data'

let database: GrowfitDatabase
const now = new Date(2026, 11, 27, 18)

beforeEach(() => {
  database = new GrowfitDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => database.delete())

const count = async () => (await Promise.all(database.tables.map((table) => table.count()))).reduce((a, b) => a + b, 0)

it('al empezar de nuevo sustituye todo por ejemplos marcados', async () => {
  await database.bodyWeights.put({ day: '2026-01-01', weightKg: 60 })
  await resetWithExamples(now, database)

  for (const table of database.tables) {
    expect((await table.toArray()).every((row) => row.example === true)).toBe(true)
  }
  const sessions = await database.sessions.toArray()
  expect(sessions.length).toBeGreaterThan(90)
  const plants = await database.plants.toArray()
  expect(plants.filter(({ gardenOn }) => gardenOn)).toHaveLength(2)
  expect(plants.filter(({ gardenOn }) => !gardenOn)).toHaveLength(1)
  expect(sessions.every(({ day, finishedAt }) => day < '2026-12-27' && finishedAt)).toBe(true)
})

it('el jardín de ejemplo solo usa lo conseguido y todo cabe', async () => {
  await resetWithExamples(now, database)
  const pieces = await database.gardenPieces.toArray()
  const unlocked = unlockedBy(await database.challenges.toArray())
  expect(pieces.filter(({ plantId }) => plantId)).toHaveLength(2)
  expect(pieces.filter(({ item }) => isItem(item) && !unlocked.items.includes(item))).toEqual([])
  expect(pieces.filter((piece) => !fits(piece, pieces, unlocked.plots)).map(({ id, item, plantId }) => [id, item ?? plantId])).toEqual([])
})

it('al quitarlos no queda nada si no se apuntó nada', async () => {
  await resetWithExamples(now, database)
  expect(await hasExamples(database)).toBe(true)
  await removeExamples(database)
  expect(await count()).toBe(0)
  expect(await hasExamples(database)).toBe(false)
})

it('al quitarlos respeta lo que se apuntó mientras estaban', async () => {
  await resetWithExamples(now, database)
  await database.sessions.add({ id: 'mia', day: '2026-12-27', title: 'Pecho', routineId: 'ejemplo-rutina-1', startedAt: '', finishedAt: 'x', exercises: [] })
  const replaced = (await database.bodyWeights.toCollection().first())!.day
  await database.bodyWeights.put({ day: replaced, weightKg: 61 })
  await saveProfile({ name: 'Olga', username: 'olga' }, database)
  const copy = await duplicateRoutine((await database.routines.get('ejemplo-rutina-1'))!, database)
  await database.schedule.put({ weekday: 1, routineId: copy })
  await database.dayPlans.put({ day: '2026-12-30', routineId: 'ejemplo-rutina-1' })

  await removeExamples(database)
  expect((await database.sessions.toArray()).map(({ id }) => id)).toEqual(['mia'])
  expect(await database.bodyWeights.toArray()).toEqual([{ day: replaced, weightKg: 61 }])
  expect((await database.routines.toArray()).map(({ id }) => id)).toEqual([copy])
  expect((await database.schedule.toArray()).map(({ routineId }) => routineId)).toEqual([copy])
  expect(await database.dayPlans.count()).toBe(0)
  expect(await database.settings.get('profile')).toMatchObject({ name: 'Olga' })
})

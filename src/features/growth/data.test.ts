import { afterEach, beforeEach, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import { moveToGarden, plantSeed, readCultivation, settlePlant } from './data'

let database: GrowfitDatabase
beforeEach(() => {
  database = new GrowfitDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => database.delete())

const train = (day: string) =>
  database.sessions.add({ id: day, day, title: 'A', startedAt: '', finishedAt: `${day}T11:00:00.000Z`, exercises: [] })

it('de la semilla al jardín, y sigue completa aunque se borren sesiones', async () => {
  await database.goals.add({ effectiveFrom: '2026-01-05', sessionsPerWeek: 1 })
  await plantSeed('gazania', 'orange', new Date(2026, 0, 5), database)
  await plantSeed('tulip', 'mixed', new Date(2026, 0, 5), database)
  expect(await database.plants.count()).toBe(1)

  await train('2026-01-05')
  await train('2026-01-13')
  await settlePlant(database)
  expect((await readCultivation(undefined, database)).completed).toBe(0)

  await train('2026-01-20')
  await settlePlant(database)
  await database.sessions.clear()
  const { current, completed } = await readCultivation(undefined, database)
  expect(completed).toBe(1)
  expect(current).toMatchObject({ growth: { stage: 'bloom' }, plant: { completedOn: '2026-01-20' } })

  await moveToGarden(current!.plant.id, new Date(2026, 0, 21), database)
  const after = await readCultivation(undefined, database)
  expect(after.current).toBeNull()
  expect(after.garden).toHaveLength(1)
})

it('guarda la variante elegida y la conserva hasta el jardín', async () => {
  await plantSeed('tulip', 'yellow', new Date(2026, 0, 5), database)
  const { current } = await readCultivation(undefined, database)
  expect(current!.plant).toMatchObject({ species: 'tulip', color: 'yellow' })
  await moveToGarden(current!.plant.id, new Date(2026, 0, 6), database)
  expect((await readCultivation(undefined, database)).garden[0]).toMatchObject({ species: 'tulip', color: 'yellow' })
})

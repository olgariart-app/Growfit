import { afterEach, beforeEach, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import type { Plant } from '@/core/db/schema'
import { settleChallenges } from '@/features/challenges/data'
import { moveToGarden, readCultivation } from '@/features/growth/data'
import { addPiece, movePiece, pruneGarden, readGarden, storePiece, turnPiece } from './data'

let database: GrowfitDatabase
beforeEach(() => {
  database = new GrowfitDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => database.delete())

const plant = (id: string, extra: Partial<Plant> = {}): Plant => ({
  id,
  species: 'tulip',
  plantedOn: '2026-01-05',
  weeks: 4,
  spent: [],
  seen: 5,
  completedOn: '2026-02-01',
  ...extra,
})

it('una planta completada se coloca, se mueve, se gira, se guarda y vuelve, sin perderse', async () => {
  await database.plants.add(plant('p'))
  expect((await readGarden(database)).plants).toHaveLength(0)
  await moveToGarden('p', new Date(2026, 1, 2), database)
  const [piece] = (await readGarden(database)).pieces
  expect(piece).toMatchObject({ plantId: 'p', turn: 0 })
  expect(await addPiece({ plantId: 'p' }, undefined, database)).toBe('placed')

  expect(await movePiece(piece!.id, { x: 1.25, z: -2 }, database)).toBe(true)
  expect(await movePiece(piece!.id, { x: 40, z: 0 }, database)).toBe(false)
  await turnPiece(piece!.id, -Math.PI / 2, database)
  const [moved] = (await readGarden(database)).pieces
  expect(moved).toMatchObject({ x: 1.25, z: -2 })
  expect(moved!.turn).toBeCloseTo((3 * Math.PI) / 2)

  await storePiece(piece!.id, database)
  const stored = await readGarden(database)
  expect([stored.pieces.length, stored.plants.length]).toEqual([0, 1])
  expect(await addPiece({ plantId: 'p' }, undefined, database)).toHaveProperty('id')
})

it('la decoración se repite, pero solo si está conseguida', async () => {
  expect(await addPiece({ item: 'rock' }, undefined, database)).toHaveProperty('id')
  expect(await addPiece({ item: 'rock' }, undefined, database)).toHaveProperty('id')
  expect(await addPiece({ item: 'pond' }, undefined, database)).toBe('locked')
  await database.challenges.add({ id: 'activities-10', completedOn: '2026-01-01' })
  expect(await addPiece({ item: 'pond' }, undefined, database)).toHaveProperty('id')
})

it('lo conseguido con datos de ejemplo se marca y se va con ellos', async () => {
  const session = { id: 's', day: '2026-01-05', title: 'x', startedAt: '2026-01-05T10:00:00.000Z', finishedAt: '2026-01-05T11:00:00.000Z', exercises: [] }
  await database.sessions.add({ ...session, example: true })
  await settleChallenges(new Date(2026, 1, 1), database)
  expect(await database.challenges.get('first-session')).toMatchObject({ example: true, completedOn: '2026-01-05' })
  await addPiece({ item: 'stepping-stones' }, undefined, database)
  await addPiece({ item: 'rock' }, undefined, database)
  await database.challenges.clear()
  await pruneGarden(database)
  expect((await database.gardenPieces.toArray()).map(({ item }) => item)).toEqual(['rock'])

  await database.sessions.put(session)
  await settleChallenges(new Date(2026, 1, 1), database)
  expect((await database.challenges.get('first-session'))?.example).toBeUndefined()
})

it('una especie ganada en un reto se puede elegir en Cultivo', async () => {
  expect((await readCultivation(undefined, database)).unlocks).toBe(0)
  await database.challenges.add({ id: 'sessions-20', completedOn: '2026-01-01' })
  expect((await readCultivation(undefined, database)).unlocks).toBe(1)
})

it('al actualizar, las plantas que ya estaban en el jardín aparecen puestas', async () => {
  const name = `test-${crypto.randomUUID()}`
  const { default: Dexie } = await import('dexie')
  const old = new Dexie(name)
  old.version(7).stores({ plants: 'id', settings: 'id' })
  await old.table('plants').bulkAdd([plant('a', { gardenOn: '2026-02-02' }), plant('b')])
  old.close()
  const updated = new GrowfitDatabase(name)
  const { pieces, plants } = await readGarden(updated)
  expect(pieces.map(({ plantId }) => plantId)).toEqual(['a'])
  expect(plants).toHaveLength(1)
  await updated.delete()
})

import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { GrowfitDatabase } from './database'
import { DEFAULT_TRAINING } from './schema'
import { readPreferences, readProfile, readTraining } from './settings'

it('actualiza una base de la versión 1 sin perder las preferencias', async () => {
  const name = 'test-migration'
  const old = new Dexie(name)
  old.version(1).stores({ settings: 'id' })
  await old.table('settings').put({ id: 'preferences', weightUnit: 'lb', weekStart: 'sunday', motion: 'system' })
  old.close()

  const current = new GrowfitDatabase(name)
  expect(await readPreferences(current)).toMatchObject({ weightUnit: 'lb', weekStart: 'sunday' })
  expect(await current.sessions.count()).toBe(0)
  await current.delete()
})

it('actualiza una base de la versión 2 y conserva perfil y sesiones', async () => {
  const name = 'test-migration-2'
  const old = new Dexie(name)
  old.version(1).stores({ settings: 'id' })
  old.version(2).stores({ sessions: 'id, day' })
  await old.table('settings').put({ id: 'profile', name: 'Ana', username: 'ana' })
  await old.table('sessions').put({ id: 's', day: '2026-12-01', title: 'A', startedAt: '', exercises: [] })
  old.close()

  const current = new GrowfitDatabase(name)
  expect(await readProfile(current)).toEqual({ name: 'Ana', username: 'ana' })
  expect(await current.sessions.count()).toBe(1)
  expect(await readTraining(current)).toEqual(DEFAULT_TRAINING)
  expect(await current.routines.count()).toBe(0)
  await current.delete()
})

it('actualiza una base de la versión 3 y conserva rutinas y plan semanal', async () => {
  const name = 'test-migration-3'
  const old = new Dexie(name)
  old.version(1).stores({ settings: 'id' })
  old.version(2).stores({ sessions: 'id, day' })
  old.version(3).stores({
    routines: 'id',
    schedule: 'weekday',
    goals: 'effectiveFrom',
    pauses: 'id',
    exercises: 'id',
    exerciseNotes: 'id',
  })
  await old.table('routines').put({ id: 'r', name: 'Pierna', exercises: [], createdAt: '' })
  await old.table('schedule').put({ weekday: 1, routineId: 'r' })
  old.close()

  const current = new GrowfitDatabase(name)
  expect((await current.routines.get('r'))?.name).toBe('Pierna')
  expect(await current.schedule.toArray()).toEqual([{ weekday: 1, routineId: 'r' }])
  expect(await current.dayPlans.count()).toBe(0)
  await current.delete()
})

it('actualiza una base de la versión 4 y añade el peso corporal', async () => {
  const name = 'test-migration-4'
  const old = new Dexie(name)
  old.version(4).stores({ settings: 'id', sessions: 'id, day', routines: 'id', schedule: 'weekday', dayPlans: 'day' })
  await old.table('dayPlans').put({ day: '2026-12-01', routineId: null })
  old.close()

  const current = new GrowfitDatabase(name)
  expect(await current.dayPlans.count()).toBe(1)
  expect(await current.bodyWeights.count()).toBe(0)
  await current.delete()
})

it('actualiza una base de la versión 7 y coloca las plantas que ya estaban en el jardín', async () => {
  const name = 'test-migration-7'
  const old = new Dexie(name)
  old.version(7).stores({ settings: 'id', sessions: 'id, day', plants: 'id', measurements: 'day' })
  const plant = { species: 'tulip', plantedOn: '2026-08-01', weeks: 6, spent: [], seen: 5, completedOn: '2026-09-20' }
  await old.table('plants').bulkPut([{ ...plant, id: 'a', gardenOn: '2026-09-21' }, { ...plant, id: 'b' }])
  old.close()

  const current = new GrowfitDatabase(name)
  expect(await current.plants.count()).toBe(2)
  expect((await current.gardenPieces.toArray()).map(({ id, plantId }) => [id, plantId])).toEqual([['planta-a', 'a']])
  expect(await current.challenges.count()).toBe(0)
  await current.delete()
})

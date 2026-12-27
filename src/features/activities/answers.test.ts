import { afterEach, beforeEach, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import type { Routine } from '@/core/db/schema'
import { skipActivity } from '@/features/routines/data'
import { confirmActivity, logActivity } from './data'
import { pendingActivities } from './domain/pending'

let database: GrowfitDatabase
beforeEach(() => {
  database = new GrowfitDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => database.delete())

// Miércoles 7 y jueves 8 de enero.
const now = new Date(2026, 0, 8, 20)
const swim: Routine = {
  id: 'swim',
  name: 'Natación',
  exercises: [],
  createdAt: new Date(2026, 0, 1).toISOString(),
  activity: { kind: 'swimming', minutes: 45, meters: 1500 },
}
const gym: Routine = { id: 'gym', name: 'Pierna', exercises: [], createdAt: swim.createdAt }
const plan = async () => ({
  schedule: [
    { weekday: 3, routineId: 'swim' },
    { weekday: 4, routineId: 'swim' },
  ],
  dayPlans: await database.dayPlans.toArray(),
})
const pending = async (at = now) =>
  pendingActivities(await plan(), [swim, gym], await database.sessions.toArray(), at).map(({ day }) => day)

it('pregunta por la de ayer y la de hoy, y nunca apunta nada sola', async () => {
  expect(await pending()).toEqual(['2026-01-07', '2026-01-08'])
  expect(await database.sessions.count()).toBe(0)
})

it('«Sí» la apunta una sola vez, con lo habitual, y no vuelve a preguntar', async () => {
  await confirmActivity(swim, '2026-01-08', now, database)
  await confirmActivity(swim, '2026-01-08', now, database)
  const sessions = await database.sessions.toArray()
  expect(sessions).toHaveLength(1)
  expect(sessions[0]).toMatchObject({ day: '2026-01-08', routineId: 'swim', exercises: [], activity: { kind: 'swimming', meters: 1500 } })
  expect(sessions[0]?.finishedAt).toBeDefined()
  expect(await pending()).toEqual(['2026-01-07'])
})

it('«No» la quita de pendientes sin guardar ninguna sesión, y solo ese día', async () => {
  await skipActivity('2026-01-08', 'swim', database)
  expect(await pending()).toEqual(['2026-01-07'])
  expect(await database.sessions.count()).toBe(0)
  expect(await pending(new Date(2026, 0, 14, 20))).toEqual(['2026-01-14'])
})

it('si ya se apuntó por otro lado, no pregunta', async () => {
  await logActivity({ kind: 'swimming', title: 'Natación' }, { day: '2026-01-07', minutes: 30, meters: 0, ascent: 0, note: '' }, now, database)
  expect(await pending()).toEqual(['2026-01-08'])
})

it('las rutinas de gimnasio no se preguntan', async () => {
  const only = { schedule: [{ weekday: 4, routineId: 'gym' }], dayPlans: [] }
  expect(pendingActivities(only, [swim, gym], [], now)).toEqual([])
})

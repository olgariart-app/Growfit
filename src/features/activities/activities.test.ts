import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import { weekProgress } from '@/features/goals/domain/goals'
import { periodOf } from '@/features/progress/domain/period'
import { summarize, setsByMuscle } from '@/features/progress/domain/stats'
import { assignRoutine, createActivity, createRoutine, saveProposal } from '@/features/routines/data'
import { sessionMinutes } from '@/features/session/domain/session'
import { logActivity, updateActivity } from './data'
import { activityLog, activityTotals, formatMeters } from './domain/activities'

let database: GrowfitDatabase
beforeEach(() => {
  database = new GrowfitDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => database.delete())

const now = new Date(2026, 11, 16, 19, 0)
const entry = { day: '2026-12-16', minutes: 45, meters: 1500, ascent: 0, note: ' Suave ' }

describe('otras actividades', () => {
  it('cuenta como sesión y como tiempo, pero no suma series ni volumen', async () => {
    await logActivity({ kind: 'swimming', title: 'Natación' }, entry, now, database)
    await logActivity({ kind: 'hiking', title: 'Senderismo' }, { ...entry, day: '2026-12-14', minutes: 150 }, now, database)
    const sessions = await database.sessions.toArray()

    expect(weekProgress(now, 'monday', { sessions, goals: [{ effectiveFrom: '2026-12-14', sessionsPerWeek: 2 }], pauses: [] })).toMatchObject({ done: 2, ratio: 1 })
    expect(summarize(sessions, periodOf('month', now), now)).toMatchObject({ sessions: 2, minutes: 195, volumeKg: 0 })
    expect(setsByMuscle(sessions).every(({ sets }) => sets === 0)).toBe(true)
  })

  it('guarda solo lo que tiene sentido en cada una', () => {
    expect(activityLog('swimming', { ...entry, ascent: 300 })).toEqual({ kind: 'swimming', meters: 1500, note: 'Suave' })
    expect(activityLog('volleyball', { ...entry, note: '' })).toEqual({ kind: 'volleyball' })
    expect([formatMeters(1500, 'swimming'), formatMeters(12_400, 'hiking')]).toEqual(['1500 m', '12,4 km'])
  })

  it('al editarla cambia de día y de duración sin perder su tipo', async () => {
    const id = await logActivity({ kind: 'hiking', title: 'Montseny' }, entry, now, database)
    await updateActivity(id, { ...entry, day: '2026-12-10', minutes: 90, ascent: 400 }, now, database)
    const session = await database.sessions.get(id)
    expect(session).toMatchObject({ day: '2026-12-10', title: 'Montseny', activity: { kind: 'hiking', ascent: 400 } })
    expect(session && sessionMinutes(session)).toBe(90)
  })

  it('agrupa por actividad y separa las que tienen nombre propio', async () => {
    for (const title of ['Remo', 'Remo', 'Patinaje']) await logActivity({ kind: 'other', title }, entry, now, database)
    const totals = activityTotals(await database.sessions.toArray(), sessionMinutes)
    expect(totals.map(({ title, sessions, meters }) => [title, sessions, meters])).toEqual([
      ['Remo', 2, 3000],
      ['Patinaje', 1, 1500],
    ])
  })

  it('un plan nuevo de gimnasio respeta el día de la natación si queda libre', async () => {
    const swim = await createActivity('Natación', { kind: 'swimming', minutes: 45 }, database)
    const old = await createRoutine('Vieja', [], database)
    await assignRoutine(6, swim, now, database)
    await assignRoutine(1, swim, now, database)
    await assignRoutine(3, old, now, database)
    await saveProposal([{ id: 'n', name: 'Nueva', exercises: [], createdAt: '' }], [1], database)
    expect(await database.schedule.toArray()).toEqual([
      { weekday: 1, routineId: 'n' },
      { weekday: 6, routineId: swim },
    ])
  })
})

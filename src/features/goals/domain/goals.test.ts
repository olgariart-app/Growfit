import { describe, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import type { Session } from '@/core/db/schema'
import { endPause, saveGoal, startPause } from '../data'
import { goalForWeek, pauseForWeek, weekProgress } from './goals'

const monday = new Date(2026, 11, 14)
const nextMonday = new Date(2026, 11, 21)
const wednesday = new Date(2026, 11, 16, 12)

describe('objetivo semanal', () => {
  it('cambiarlo solo afecta a las semanas siguientes', async () => {
    const database = new GrowfitDatabase('test-goals')
    expect(await saveGoal(3, wednesday, 'monday', database)).toBe('2026-12-14')
    expect(await saveGoal(5, wednesday, 'monday', database)).toBe('2026-12-21')
    await saveGoal(4, wednesday, 'monday', database)
    const goals = await database.goals.toArray()
    expect(goalForWeek(goals, new Date(2026, 11, 7))).toBeNull()
    expect(goalForWeek(goals, monday)).toBe(3)
    expect(goalForWeek(goals, nextMonday)).toBe(4)
    // Pasar a semanas de domingo no adelanta el cambio.
    expect(goalForWeek(goals, new Date(2026, 11, 13))).toBe(3)
    await database.delete()
  })

  it('la pausa saca del objetivo solo las semanas que toca', async () => {
    const database = new GrowfitDatabase('test-pauses')
    await startPause('illness', false, monday, 'monday', database)
    const [pause] = await database.pauses.toArray()
    expect(pauseForWeek(pause ? [pause] : [], nextMonday)).not.toBeNull()
    await endPause(pause?.id ?? '', nextMonday, 'monday', database)
    const closed = await database.pauses.toArray()
    expect(pauseForWeek(closed, monday)).not.toBeNull()
    expect(pauseForWeek(closed, nextMonday)).toBeNull()
    await database.delete()
  })

  it('pasarse del objetivo no da más de un 100 %', () => {
    const session = (day: string): Session => ({ id: day, day, title: '', startedAt: '', finishedAt: 'x', exercises: [] })
    const sessions = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16'].map(session)
    const goals = [{ effectiveFrom: '2026-12-14', sessionsPerWeek: 2 }]
    expect(weekProgress(wednesday, 'monday', { sessions, goals, pauses: [] })).toMatchObject({ done: 3, goal: 2, ratio: 1 })
  })
})

import { describe, expect, it } from 'vitest'
import { SPECIES_IDS, type Goal, type Session, type SessionExercise } from '@/core/db/schema'
import { ITEM_IDS, STARTERS } from '@/features/garden/domain/catalog'
import { PLOTS } from '@/features/garden/domain/placement'
import { plantsToUnlock } from '@/features/growth/domain/species'
import { challengeStates, challenges, unlockedBy } from './challenges'
import type { ChallengeData } from './facts'

// Domingo 1 de marzo. Las semanas empiezan en lunes.
const now = new Date(2026, 2, 1, 12)
const goals: Goal[] = [{ effectiveFrom: '2026-01-05', sessionsPerWeek: 2 }]
const entry = (exerciseId: string, weightKg: number, sets = 3): SessionExercise => ({
  id: exerciseId,
  exerciseId,
  name: exerciseId,
  measure: 'load',
  primaryMuscles: ['chest'],
  secondaryMuscles: [],
  plan: { id: 'p', exerciseId, sets: 3, repsMin: 8, repsMax: 10, restSeconds: 60, seconds: 0, weightKg: 0, warmupSets: 0 } as SessionExercise['plan'],
  sets: Array.from({ length: sets }, () => ({ kind: 'normal' as const, weightKg, reps: 8, done: true })),
})
const session = (day: string, exercises: SessionExercise[] = [], extra: Partial<Session> = {}): Session => ({
  id: `${day}-${exercises.length}`,
  day,
  title: 'x',
  startedAt: `${day}T10:00:00.000Z`,
  finishedAt: `${day}T11:00:00.000Z`,
  exercises,
  ...extra,
})
const state = (id: string, data: Partial<ChallengeData>, saved = [] as Parameters<typeof challengeStates>[1]) =>
  challengeStates({ sessions: [], goals, pauses: [], plants: [], weekStart: 'monday', ...data }, saved, now).find(({ challenge }) => challenge.id === id)!

/** Dos sesiones cada semana, desde el lunes 5 de enero. */
const weeks = (...numbers: number[]) =>
  numbers.flatMap((week) => [0, 2].map((day) => session(new Date(Date.UTC(2026, 0, 5 + week * 7 + day)).toISOString().slice(0, 10))))

describe('retos', () => {
  it('se cumplen el día de la sesión que los completa', () => {
    const sessions = Array.from({ length: 12 }, (_, i) => session(`2026-02-${String(i + 1).padStart(2, '0')}`))
    expect(state('sessions-10', { sessions })).toMatchObject({ progress: 10, done: { completedOn: '2026-02-10' } })
    expect(state('twenty-sessions', { sessions })).toMatchObject({ progress: 12, done: null })
  })
  it('no cuenta lo que está en curso ni lo que aún no ha llegado', () => {
    const sessions = [session('2026-02-01', [], { finishedAt: undefined }), session('2026-04-01')]
    expect(state('first-session', { sessions }).progress).toBe(0)
  })
  it('una semana sin llegar al objetivo corta la racha, y una pausa no', () => {
    expect(state('streak-4', { sessions: weeks(0, 1, 2, 3) }).done?.completedOn).toBe('2026-01-28')
    expect(state('streak-4', { sessions: weeks(0, 1, 3, 4) })).toMatchObject({ progress: 2, done: null })
    const pauses = [{ id: 'p', reason: 'travel' as const, from: '2026-01-19', to: '2026-01-25' }]
    expect(state('streak-4', { sessions: weeks(0, 1, 3, 4), pauses }).done).not.toBeNull()
    expect(state('weeks-12', { sessions: weeks(0, 1, 3, 4) }).progress).toBe(4)
  })
  it('una marca necesita algo con qué compararse', () => {
    const first = session('2026-02-01', [entry('press', 40)])
    expect(state('record-1', { sessions: [first] }).progress).toBe(0)
    expect(state('record-1', { sessions: [first, session('2026-02-03', [entry('press', 45)])] }).done?.completedOn).toBe('2026-02-03')
  })
  it('una rutina a medias no cuenta como completa', () => {
    const half = session('2026-02-01', [entry('a', 40), entry('b', 40, 1)], { routineId: 'r' })
    expect(state('full-routine', { sessions: [half] }).progress).toBe(0)
    expect(state('full-routine', { sessions: [session('2026-02-02', [entry('a', 40)], { routineId: 'r' })] }).done).not.toBeNull()
  })
  it('lo conseguido se queda aunque desaparezcan las sesiones', () => {
    expect(state('sessions-10', {}, [{ id: 'sessions-10', completedOn: '2026-01-10' }])).toMatchObject({ progress: 10, done: { completedOn: '2026-01-10' } })
  })
})

describe('recompensas', () => {
  it('cada elemento y cada parcela se consiguen, y una sola vez', () => {
    const { items, plots } = unlockedBy(challenges)
    expect([...items].sort()).toEqual([...ITEM_IDS].sort())
    expect(plots).toBe(PLOTS.length)
    expect(new Set(challenges.map(({ id }) => id)).size).toBe(challenges.length)
  })
  it('cada especie se consigue completando plantas o con un único reto', () => {
    expect([...unlockedBy(challenges).given].sort()).toEqual(SPECIES_IDS.filter((id) => plantsToUnlock(id) === null).sort())
  })
  it('sin retos hay una parcela y lo básico', () => expect(unlockedBy([])).toEqual({ items: STARTERS, plots: 1, species: 0, given: [] }))
  it('ninguna flor pide contar sesiones', () =>
    expect(challenges.filter(({ fact, reward }) => fact === 'sessions' && (reward.plant || reward.species))).toEqual([]))

  const old = (id: string) => ({ id, completedOn: '2026-01-10' })
  it('las flores de los retos antiguos se conservan', () => {
    const saved = ['sessions-5', 'sessions-30', 'sessions-100', 'weeks-4', 'streak-8', 'full-routine-5', 'activities-5'].map(old)
    expect(unlockedBy(saved).given.sort()).toEqual(['calla', 'daffodil', 'hibiscus', 'orchid', 'protea', 'strelitzia', 'sunflower'])
    expect(unlockedBy([old('sessions-20')])).toMatchObject({ species: 1, items: expect.arrayContaining(['pine']) })
  })
  it('un reto antiguo cuenta para el que lo sustituye, sin salir dos veces', () => {
    const states = challengeStates({ sessions: [], goals, pauses: [], plants: [], weekStart: 'monday' }, [old('weeks-4'), old('sessions-5')], now)
    const done = states.filter((each) => each.done)
    expect(done.map(({ done }) => done)).toEqual([old('goal-weeks-4'), old('sessions-5')])
  })
})

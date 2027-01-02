import { describe, expect, it } from 'vitest'
import type { Goal, Plant, Session } from '@/core/db/schema'
import { growthOf, newPlant, sessionsToNextStage, stageOf } from './growth'
import { plantsToUnlock, unlockedSpecies } from './species'

const session = (day: string, changes: Partial<Session> = {}): Session => ({
  id: day,
  day,
  title: 'Pierna',
  startedAt: `${day}T10:00:00.000Z`,
  finishedAt: `${day}T11:00:00.000Z`,
  exercises: [],
  ...changes,
})
const plant = (changes: Partial<Plant> = {}): Plant => ({
  id: 'p',
  species: 'gazania',
  plantedOn: '2026-01-05',
  weeks: 3,
  spent: [],
  seen: 0,
  ...changes,
})
const goals = (sessionsPerWeek: number): Goal[] => [{ effectiveFrom: '2026-01-05', sessionsPerWeek }]
const grow = (days: string[], goal: number, changes?: Partial<Plant>) =>
  growthOf(plant(changes), { sessions: days.map((day) => session(day)), goals: goals(goal), weekStart: 'monday' })

describe('crecimiento', () => {
  it('avanza igual con dos sesiones por semana que con cuatro', () => {
    const two = grow(['2026-01-05', '2026-01-07'], 2)
    const four = grow(['2026-01-05', '2026-01-06', '2026-01-08', '2026-01-09'], 4)
    expect(two.weeks).toBeCloseTo(1)
    expect(four.weeks).toBeCloseTo(1)
  })

  it('pasarse del objetivo no suma más', () => {
    expect(grow(['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08'], 2).weeks).toBeCloseTo(1)
  })

  it('una semana sin entrenar no resta', () => {
    const before = grow(['2026-01-05', '2026-01-07'], 2)
    const after = grow(['2026-01-05', '2026-01-07', '2026-02-02'], 2)
    expect(after.weeks).toBeCloseTo(before.weeks + 0.5)
  })

  it('se completa el día de la última sesión que hacía falta', () => {
    const days = ['2026-01-05', '2026-01-07', '2026-01-09', '2026-01-12', '2026-01-14', '2026-01-16', '2026-01-19', '2026-01-21', '2026-01-23']
    expect(grow(days.slice(0, 8), 3).completedOn).toBeNull()
    expect(grow([...days, '2026-01-26'], 3)).toMatchObject({ size: 5, stage: 'bloom', completedOn: '2026-01-23' })
  })

  it('una planta completada no se recalcula', () => {
    expect(grow([], 3, { completedOn: '2026-01-23' })).toMatchObject({ size: 5, stage: 'bloom' })
  })

  it('cambiar el objetivo no altera las semanas pasadas', () => {
    const changed: Goal[] = [...goals(2), { effectiveFrom: '2026-01-12', sessionsPerWeek: 4 }]
    const sessions = ['2026-01-05', '2026-01-07', '2026-01-12'].map((day) => session(day))
    expect(growthOf(plant(), { sessions, goals: changed, weekStart: 'monday' }).weeks).toBeCloseTo(1.25)
  })

  it('no cuenta lo anterior a plantar, lo que sigue en curso ni lo ya gastado', () => {
    const sessions = [
      session('2026-01-04'),
      session('2026-01-05', { id: 'gastada' }),
      session('2026-01-06', { finishedAt: undefined }),
      session('2026-01-07'),
    ]
    const growth = growthOf(plant({ spent: ['gastada'] }), { sessions, goals: goals(2), weekStart: 'monday' })
    expect(growth.weeks).toBeCloseTo(0.5)
  })

  it('dice cuántas sesiones faltan para la fase siguiente', () => {
    const start = grow([], 3)
    expect(sessionsToNextStage(plant(), start, 3)).toBe(2)
    expect(sessionsToNextStage(plant(), grow(['2026-01-05'], 3), 3)).toBe(1)
  })

  it('reparte las seis fases', () => {
    expect([0, 1, 2.9, 3, 4.99, 5].map(stageOf)).toEqual(['seed', 'sprout', 'small', 'growing', 'adult', 'bloom'])
  })
})

describe('semillas', () => {
  it('la sesión que completa una planta no hace crecer a la siguiente', () => {
    const now = new Date(2026, 0, 23, 12)
    const done = plant({ completedOn: '2026-01-23' })
    expect(newPlant('n', 'cosmos', 'coral', 4, now, [done], [session('2026-01-23')]).spent).toEqual(['2026-01-23'])
    expect(newPlant('n', 'cosmos', 'coral', 4, now, [], [session('2026-01-23')]).spent).toEqual([])
  })

  it('cada planta completada desbloquea una especie', () => {
    expect(unlockedSpecies(0)).toEqual(['cosmos', 'hydrangea', 'tulip'])
    expect(unlockedSpecies(1)).toContain('lavender')
    expect(unlockedSpecies(9)).toHaveLength(6)
    expect(plantsToUnlock('tulip')).toBe(0)
    expect(plantsToUnlock('echeveria')).toBe(3)
    expect(plantsToUnlock('rose')).toBeNull()
  })
})

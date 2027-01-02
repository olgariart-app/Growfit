import { describe, expect, it } from 'vitest'
import type { Measure, Session, SetRecord } from '@/core/db/schema'
import { bestPoint, changeBetween, comparePeriods, exerciseEvolutions, goalsMet, periodRecords, trainingWeeks } from './evolution'
import { periodOf } from './period'

const set = (weightKg: number, reps: number): SetRecord => ({ kind: 'normal', weightKg, reps, done: true })
const entry = (sets: SetRecord[], measure: Measure = 'load', exerciseId = 'press') => ({
  id: 'e',
  exerciseId,
  name: exerciseId,
  measure,
  primaryMuscles: [],
  secondaryMuscles: [],
  sets,
})
const session = (day: string, ...exercises: ReturnType<typeof entry>[]): Session => ({
  id: day,
  day,
  title: 'x',
  startedAt: `${day}T10:00:00.000Z`,
  finishedAt: `${day}T11:00:00.000Z`,
  exercises,
})

const december = periodOf('month', new Date(2026, 11, 1))

describe('comparación', () => {
  const all = ['2026-11-03', '2026-11-10', '2026-11-28', '2026-12-02', '2026-12-09'].map((day) => session(day, entry([set(40, 10)])))

  it('un mes a medias se mide con los mismos días del anterior', () => {
    const { current, previous, until } = comparePeriods(all, december, new Date(2026, 11, 14))
    expect(current).toEqual({ sessions: 2, sets: 2, reps: 20, volumeKg: 800, minutes: 120 })
    expect(previous.sessions).toBe(2)
    expect(until?.getDate()).toBe(14)
  })

  it('un mes terminado se mide con el anterior entero', () => {
    expect(comparePeriods(all, december, new Date(2027, 0, 5))).toMatchObject({ previous: { sessions: 3 }, until: null })
  })

  it('no se sale de un mes más corto ni de un año bisiesto', () => {
    const march = periodOf('month', new Date(2027, 2, 1))
    expect(comparePeriods([], march, new Date(2027, 2, 31)).until).toEqual(new Date(2027, 1, 28))
    const leap = periodOf('year', new Date(2028, 0, 1))
    expect(comparePeriods([], leap, new Date(2028, 1, 29)).until).toEqual(new Date(2027, 1, 28))
  })
})

describe('constancia', () => {
  it('las pausas no cuentan y la semana en curso solo suma si ya está cumplida', () => {
    const sessions = ['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-22'].map((day) => session(day))
    const goals = [{ effectiveFrom: '2026-11-30', sessionsPerWeek: 2 }]
    const pauses = [{ id: 'p', from: '2026-12-14', to: '2026-12-20', reason: 'rest' as const }]
    const weeks = trainingWeeks(december, new Date(2026, 11, 23), 'monday', { sessions, goals, pauses })
    expect(weeks.map(({ done, paused, current }) => [done, paused, current])).toEqual([
      [2, false, false],
      [1, false, false],
      [0, true, false],
      [1, false, true],
    ])
    expect(goalsMet(weeks)).toEqual({ met: 1, total: 2 })
  })
})

describe('evolución', () => {
  it('distingue más peso, más repeticiones y más series', () => {
    const base = entry([set(40, 8), set(40, 8)])
    expect(changeBetween(base, entry([set(42.5, 6)]))).toEqual({ kind: 'weight', amount: 2.5, better: true })
    expect(changeBetween(base, entry([set(40, 10)]))).toEqual({ kind: 'reps', amount: 2, better: true })
    expect(changeBetween(base, entry([set(40, 8), set(40, 8), set(40, 8)]))).toMatchObject({ kind: 'none' })
    expect(changeBetween(entry([set(20, 8)], 'assisted'), entry([set(15, 8)], 'assisted'))).toEqual({ kind: 'weight', amount: -5, better: true })
  })

  it('parte de la última vez antes del periodo', () => {
    const all = [
      session('2026-10-01', entry([set(30, 10)])),
      session('2026-11-20', entry([set(35, 10)])),
      session('2026-12-04', entry([set(35, 12)])),
      session('2026-12-11', entry([set(40, 8)]), entry([set(0, 12)], 'reps', 'plancha')),
    ]
    const [press, other] = exerciseEvolutions(all, december)
    expect(press).toMatchObject({ exerciseId: 'press', times: 2, change: { kind: 'weight', amount: 5 } })
    expect(press?.points.map(({ day }) => day)).toEqual(['2026-11-20', '2026-12-04', '2026-12-11'])
    expect(other).toMatchObject({ exerciseId: 'plancha', times: 1, change: null })
  })

  it('la mejor marca es la primera vez que se logró, y en la asistida la ayuda más baja', () => {
    const past = (day: string, kg: number, measure: Measure = 'load') => ({ day, startedAt: `${day}T10:00:00.000Z`, exercise: entry([set(kg, 8)], measure) })
    expect(bestPoint([past('2026-12-20', 45), past('2026-12-10', 45), past('2026-12-01', 40)], 'weight')?.day).toBe('2026-12-10')
    expect(bestPoint([past('2026-12-10', 20, 'assisted'), past('2026-12-01', 15, 'assisted')], 'weight')?.day).toBe('2026-12-01')
    expect(bestPoint([], 'weight')).toBeNull()
  })

  it('una marca superada dos veces en el mes sale una vez, desde la de partida', () => {
    const all = ['2026-11-20', '2026-12-04', '2026-12-11'].map((day, index) => session(day, entry([set(30 + index * 5, 10)])))
    expect(periodRecords(all, december)).toEqual([expect.objectContaining({ previous: 30, value: 40, day: '2026-12-11' })])
  })
})

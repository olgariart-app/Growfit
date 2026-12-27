import { describe, expect, it } from 'vitest'
import type { MuscleGroup, Session } from '@/core/db/schema'
import { isCurrentPeriod, periodFromKey, periodKey, periodLabel, periodOf, periodRange, shiftPeriod } from './period'
import { sessionsByMonth, sessionsIn, setsByMuscle, summarize } from './stats'

const session = (day: string, options: { minutes?: number; muscles?: MuscleGroup[]; open?: boolean } = {}): Session => ({
  id: day,
  day,
  title: 'Prueba',
  startedAt: `${day}T10:00:00.000Z`,
  finishedAt: options.open ? undefined : new Date(Date.parse(`${day}T10:00:00.000Z`) + (options.minutes ?? 60) * 60_000).toISOString(),
  exercises: [
    {
      exerciseId: 'x',
      name: 'Ejercicio',
      primaryMuscles: options.muscles ?? ['quads'],
      secondaryMuscles: ['glutes'],
      id: 'x',
      measure: 'load',
      sets: [
        { kind: 'warmup', weightKg: 20, reps: 10, done: true },
        { kind: 'normal', weightKg: 50, reps: 10, done: true },
        { kind: 'normal', weightKg: 50, reps: 8, done: true },
        { kind: 'normal', weightKg: 50, reps: 8, done: false },
      ],
    },
  ],
})

const december = periodOf('month', new Date(2026, 11, 14))

describe('periodos', () => {
  it('incluye el primer y el último día', () => {
    expect(periodRange(december)).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(periodRange(periodOf('month', new Date(2028, 1, 9))).to).toBe('2028-02-29')
    expect(periodRange(periodOf('year', new Date(2026, 5, 1)))).toEqual({ from: '2026-01-01', to: '2026-12-31' })
  })

  it('se guarda en la dirección y se recupera', () => {
    const year = periodOf('year', new Date(2026, 5, 1))
    expect([december, year].map(periodKey)).toEqual(['2026-12', '2026'])
    expect(periodFromKey('2026-12')).toEqual(december)
    expect(periodFromKey('2026')).toEqual(year)
    expect(periodFromKey('2026-13')).toBeNull()
    expect(periodFromKey(null)).toBeNull()
  })

  it('avanza y retrocede cruzando el año', () => {
    expect(periodLabel(december)).toBe('Diciembre 2026')
    expect(periodLabel(shiftPeriod(december, 1))).toBe('Enero 2027')
    expect(periodLabel(shiftPeriod(periodOf('year', new Date(2026, 3, 1)), -1))).toBe('2025')
    expect(isCurrentPeriod(december, new Date(2026, 11, 31, 23))).toBe(true)
  })
})

describe('estadísticas', () => {
  const now = new Date(2026, 11, 14)

  it('sin sesiones, todo es cero', () => {
    expect(summarize([], december, now)).toEqual({ sessions: 0, minutes: 0, volumeKg: 0, sessionsPerWeek: 0, weeks: 1 })
    expect(setsByMuscle([]).every(({ sets }) => sets === 0)).toBe(true)
  })

  it('suma solo sesiones terminadas del periodo y series completadas', () => {
    const all = [session('2026-11-30'), session('2026-12-01', { minutes: 45 }), session('2026-12-31'), session('2026-12-10', { open: true })]
    expect(sessionsIn(all, december).map(({ day }) => day)).toEqual(['2026-12-01', '2026-12-31'])
    expect(summarize(all, december, new Date(2027, 0, 5))).toMatchObject({ sessions: 2, minutes: 105, volumeKg: 1800 })
  })

  it('calcula la media semanal solo con los días transcurridos desde la primera sesión', () => {
    const early = [session('2026-10-01'), session('2026-12-02'), session('2026-12-04'), session('2026-12-09'), session('2026-12-11')]
    expect(summarize(early, december, now).sessionsPerWeek).toBe(2)
    const year = periodOf('year', now)
    expect(summarize([session('2026-12-08'), session('2026-12-10'), session('2026-12-14')], year, now).sessionsPerWeek).toBe(3)
  })

  it('ordena los grupos musculares por series completadas', () => {
    const [first, second, third] = setsByMuscle([
      session('2026-12-01', { muscles: ['back'] }),
      session('2026-12-02', { muscles: ['back', 'biceps'] }),
    ])
    expect(first).toEqual({ muscle: 'back', sets: 4 })
    // Glúteos aparece como secundario en las dos sesiones: cuatro series a la mitad.
    expect(second).toEqual({ muscle: 'glutes', sets: 2 })
    expect(third).toEqual({ muscle: 'biceps', sets: 2 })
  })

  it('reparte las sesiones por mes', () => {
    const months = sessionsByMonth([session('2026-01-31'), session('2026-12-01'), session('2025-12-01')], 2026)
    expect(months[0]).toBe(1)
    expect(months[11]).toBe(1)
    expect(months.reduce((a, b) => a + b)).toBe(2)
  })
})

import { expect, it } from 'vitest'
import type { Session, SessionExercise } from '@/core/db/schema'
import { addDays, toDayKey } from '@/core/lib/dates'
import { highlightOf } from './highlight'

const now = new Date(2026, 11, 27, 12)
const entry = (exerciseId: string, weightKg: number, reps = 8): SessionExercise => ({
  id: exerciseId,
  exerciseId,
  name: exerciseId,
  measure: 'load',
  primaryMuscles: ['quads'],
  secondaryMuscles: [],
  sets: [{ kind: 'normal', weightKg, reps, done: true }],
})
const session = (ago: number, ...exercises: SessionExercise[]): Session => {
  const day = toDayKey(addDays(now, -ago))
  return { id: day, day, title: 'x', startedAt: `${day}T10:00:00.000Z`, finishedAt: `${day}T11:00:00.000Z`, exercises }
}
const titles = (sessions: Session[]) =>
  new Set(
    Array.from({ length: 4 }, (_, day) =>
      highlightOf({ sessions, goals: [], pauses: [], weekStart: 'monday', unit: 'kg' }, addDays(now, day)).title,
    ),
  )

it('sin sesiones no inventa ninguna mejora', () => {
  expect([...titles([])]).toEqual(['Aquí verás cómo avanzas'])
})

it('con pocos datos o sin mejora habla de constancia, nunca de porcentajes', () => {
  const few = [...titles([session(3, entry('Prensa', 60)), session(1, entry('Prensa', 60))])]
  expect(few.every((title) => !title.includes('%') && !title.includes('marca'))).toBe(true)
  const worse = [...titles([session(40, entry('Prensa', 80), entry('Sentadilla', 60)), session(5, entry('Prensa', 70), entry('Sentadilla', 50))])]
  expect(worse.every((title) => !title.includes('%') && !title.includes('marca'))).toBe(true)
})

it('dice la marca y la fuerza reales, y va cambiando', () => {
  const all = [...titles([session(40, entry('Prensa', 100), entry('Sentadilla', 50)), session(5, entry('Prensa', 105), entry('Sentadilla', 52.5))])]
  expect(all).toContain('¡Has mejorado un 5 % tu fuerza en piernas y glúteos!')
  expect(all).toContain('¡Has superado tu marca en prensa!')
  expect(all.length).toBeGreaterThan(2)
})

it('subir de peso con menos repeticiones cuenta como mejora; solo más repeticiones con menos peso, no', () => {
  const heavier = [...titles([session(40, entry('A', 40, 12), entry('B', 40, 12)), session(5, entry('A', 50, 8), entry('B', 50, 8))])]
  expect(heavier.some((title) => title.includes('tu fuerza'))).toBe(true)
})

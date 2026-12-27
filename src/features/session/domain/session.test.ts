import { describe, expect, it } from 'vitest'
import { DEFAULT_TRAINING, type Routine, type Session, type SessionExercise } from '@/core/db/schema'
import { CATALOG } from '@/features/exercises/domain/library'
import { newRoutineExercise } from '@/features/routines/domain/routine'
import { exerciseHistory, type PastExercise } from './history'
import { buildPastSession, buildSession, finishTime, previousOfRoutine, sessionMinutes, sessionRecords, sessionVolume } from './session'
import { suggestWeight } from './suggest'

const exercises = new Map(CATALOG.map((exercise) => [exercise.id, exercise]))
const range = { sets: 3, repsMin: 8, repsMax: 10 }

const entry = (kg: number, reps: number[], extra: Partial<SessionExercise> = {}): SessionExercise => ({
  id: 'e',
  exerciseId: 'bench-press',
  name: 'Press de banca',
  measure: 'load',
  primaryMuscles: ['chest'],
  secondaryMuscles: ['triceps'],
  sets: reps.map((count) => ({ kind: 'normal', weightKg: kg, reps: count, done: true })),
  ...extra,
})
const past = (...entries: SessionExercise[]): PastExercise[] => entries.map((exercise) => ({ day: '2026-12-01', exercise }))
const suggest = (...entries: SessionExercise[]) => suggestWeight(past(...entries), range, 'barbell', 'kg')

describe('sugerencia de peso', () => {
  it('sin historial no sugiere nada', () => expect(suggest()).toBeNull())
  it('sube cuando todas las series llegan al máximo', () =>
    expect(suggest(entry(40, [10, 10, 10]))).toMatchObject({ change: 'up', weightKg: 42.5 }))
  it('no sube si faltó una serie o una repetición', () => {
    expect(suggest(entry(40, [10, 10]))?.change).toBe('same')
    expect(suggest(entry(40, [10, 10, 9]))).toMatchObject({ change: 'same', weightKg: 40 })
  })
  it('no sube si la última serie fue al límite', () =>
    expect(suggest(entry(40, [10, 10, 10], { repsInReserve: 0 }))).toMatchObject({ change: 'same', weightKg: 40 }))
  it('baja solo tras dos sesiones seguidas por debajo del rango', () => {
    expect(suggest(entry(40, [6, 6, 5]), entry(40, [9, 9, 9]))?.change).toBe('same')
    expect(suggest(entry(40, [6, 6, 5]), entry(40, [7, 6, 6]))).toMatchObject({ change: 'down', weightKg: 37.5 })
  })
  it('ignora el calentamiento y las series sin marcar', () => {
    const mixed = entry(40, [10, 10, 10])
    mixed.sets.unshift({ kind: 'warmup', weightKg: 60, reps: 3, done: true })
    mixed.sets.push({ kind: 'normal', weightKg: 80, reps: 1, done: false })
    expect(suggest(mixed)?.weightKg).toBe(42.5)
  })
  it('en la máquina asistida progresar es quitar ayuda', () => {
    const history = past(entry(30, [10, 10, 10], { measure: 'assisted' }))
    expect(suggestWeight(history, range, 'machine', 'kg')?.weightKg).toBe(25)
  })
  it('en libras salta de 5 en 5', () => {
    const next = suggestWeight(past(entry(100 / 2.20462262, [10, 10, 10])), range, 'barbell', 'lb')
    expect((next?.weightKg ?? 0) * 2.20462262).toBeCloseTo(105)
  })
})

const bench = exercises.get('bench-press')
if (!bench) throw new Error('Falta el press de banca')
const routine: Routine = {
  id: 'r',
  name: 'Empuje',
  createdAt: '',
  exercises: [{ ...newRoutineExercise(bench, 'hypertrophy', 'beginner'), warmupSets: 1 }],
}
const finished = (day: string, exercise: SessionExercise): Session => ({
  id: day,
  day,
  title: 'Empuje',
  routineId: 'r',
  startedAt: `${day}T10:00:00.000Z`,
  finishedAt: `${day}T11:00:00.000Z`,
  exercises: [exercise],
})
const now = new Date('2026-12-14T18:00:00.000Z')

describe('sesión', () => {
  it('prepara calentamiento y series con el peso sugerido', () => {
    const session = buildSession(routine, exercises, [finished('2026-12-07', entry(40, [10, 10, 10]))], DEFAULT_TRAINING, 'kg', now)
    const sets = session.exercises[0]?.sets
    expect(sets?.map(({ kind, weightKg, reps }) => [kind, weightKg, reps])).toEqual([
      ['warmup', 22.5, 8],
      ['normal', 42.5, 8],
      ['normal', 42.5, 8],
      ['normal', 42.5, 8],
    ])
  })
  it('sin sugerencias repite lo último serie a serie', () => {
    const profile = { ...DEFAULT_TRAINING, suggestWeights: false }
    const session = buildSession(routine, exercises, [finished('2026-12-07', entry(40, [10, 9, 8]))], profile, 'kg', now)
    expect(session.exercises[0]?.sets.slice(1).map(({ weightKg, reps }) => [weightKg, reps])).toEqual([[40, 10], [40, 9], [40, 8]])
  })
  it('si se olvidó terminarla, acaba en la última serie', () => {
    const session = finished('2026-12-14', entry(40, [10]))
    const set = session.exercises[0]?.sets[0]
    if (set) set.doneAt = '2026-12-14T11:00:00.000Z'
    expect(finishTime(session, now)).toBe('2026-12-14T11:00:00.000Z')
    expect(finishTime(session, new Date('2026-12-14T11:10:00.000Z'))).toBe('2026-12-14T11:10:00.000Z')
  })
  it('compara con la anterior de la misma rutina y detecta récords', () => {
    const first = finished('2026-12-01', entry(40, [10]))
    const second = finished('2026-12-08', entry(42.5, [8]))
    const all = [second, first]
    expect(previousOfRoutine(second, all)?.id).toBe(first.id)
    expect(sessionRecords(first, all)).toEqual([])
    expect(sessionRecords(second, all)).toMatchObject([{ kind: 'weight', value: 42.5, previous: 40 }])
    expect(sessionVolume(second)).toBe(340)
  })
})

describe('entreno apuntado después', () => {
  const before = finished('2026-12-01', entry(40, [10, 9, 8]))
  const after = finished('2026-12-12', entry(50, [8, 8, 8]))
  const draft = buildPastSession(routine, '2026-12-08', 45, exercises, [before, after], DEFAULT_TRAINING, 'kg', now)

  it('lleva la fecha en que se hizo y parte de lo último anterior a ese día', () => {
    expect(draft).toMatchObject({ day: '2026-12-08', title: 'Empuje', routineId: 'r' })
    expect(sessionMinutes(draft)).toBe(45)
    const work = draft.exercises[0]?.sets.filter(({ kind }) => kind === 'normal')
    expect(work?.map(({ weightKg, reps, done }) => [weightKg, reps, done])).toEqual([[40, 10, true], [40, 9, true], [40, 8, true]])
  })

  it('no pasa por delante de sesiones más recientes', () => {
    const history = exerciseHistory([before, draft, after], 'bench-press').map(({ day }) => day)
    expect(history).toEqual(['2026-12-12', '2026-12-08', '2026-12-01'])
  })
})

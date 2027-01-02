import { describe, expect, it } from 'vitest'
import type { Routine, Session, SessionExercise } from '@/core/db/schema'
import { byPlace } from '@/features/routines/data'
import { CATALOG, filterExercises } from '@/features/exercises/domain/library'
import { newRoutineExercise } from '@/features/routines/domain/routine'
import { exerciseHistory, type PastExercise } from './history'
import { buildPastSession, buildSession, currentWeight, finishTime, previousOfRoutine, sessionMinutes, sessionRecords, sessionVolume } from './session'
import { applySuggestion, suggestWeight, targetReps } from './suggest'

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
const past = (...entries: SessionExercise[]): PastExercise[] => entries.map((exercise) => ({ day: '2026-12-01', startedAt: '2026-12-01T10:00:00.000Z', exercise }))
const suggest = (...entries: SessionExercise[]) => suggestWeight(past(...entries), range, 'barbell', 'kg')

describe('sugerencia de peso', () => {
  it('sin historial no sugiere nada', () => expect(suggest()).toBeNull())
  it('sigue el ejemplo: 40 kg a 8, 9, 10 y 12, y después 45 kg a 8', () => {
    const table = [8, 9, 10, 12].map((reps) => entry(40, [reps, reps, reps]))
    const after = (count: number) => suggestWeight(past(...table.slice(0, count).reverse()), range, 'machine', 'kg')
    expect([1, 2, 3].map((count) => after(count)?.change)).toEqual(['same', 'same', 'same'])
    expect(after(4)).toMatchObject({ change: 'up', weightKg: 45, reason: 'Objetivo conseguido: puedes probar con 45 kg.' })
    expect(suggestWeight(past(entry(45, [8, 8, 8]), ...table.reverse()), range, 'machine', 'kg')).toMatchObject({ change: 'same', weightKg: 45 })
  })
  it('con 10 en todas las series, sube si se repite dos sesiones con el mismo peso', () => {
    expect(suggest(entry(40, [10, 10, 10]))?.change).toBe('same')
    expect(suggest(entry(40, [10, 10, 11]), entry(40, [11, 10, 10]))).toMatchObject({ change: 'up', weightKg: 42.5 })
    expect(suggest(entry(40, [10, 10, 10]), entry(37.5, [10, 10, 10]))?.change).toBe('same')
  })
  it('no se fía de una serie suelta ni de una sesión a medias', () => {
    expect(suggest(entry(40, [12, 9, 8]))?.change).toBe('same')
    expect(suggest(entry(40, [12, 12]))?.change).toBe('same')
  })
  it('no sube si la última serie fue al límite', () =>
    expect(suggest(entry(40, [12, 12, 12], { repsInReserve: 0 }))).toMatchObject({ change: 'same', weightKg: 40 }))
  it('baja solo tras dos sesiones seguidas por debajo del rango', () => {
    expect(suggest(entry(40, [6, 6, 5]), entry(40, [9, 9, 9]))?.change).toBe('same')
    expect(suggest(entry(40, [6, 6, 5]), entry(40, [7, 6, 6]))).toMatchObject({ change: 'down', weightKg: 37.5 })
  })
  it('ignora el calentamiento y las series sin marcar', () => {
    const mixed = entry(40, [12, 12, 12])
    mixed.sets.unshift({ kind: 'warmup', weightKg: 60, reps: 3, done: true })
    mixed.sets.push({ kind: 'normal', weightKg: 80, reps: 1, done: false })
    expect(suggest(mixed)?.weightKg).toBe(42.5)
  })
  it('en la máquina asistida progresar es quitar ayuda', () => {
    const history = past(entry(30, [12, 12, 12], { measure: 'assisted' }))
    expect(suggestWeight(history, range, 'machine', 'kg')?.weightKg).toBe(25)
  })
  it('en libras salta de 5 en 5', () => {
    const next = suggestWeight(past(entry(100 / 2.20462262, [12, 12, 12])), range, 'barbell', 'lb')
    expect((next?.weightKg ?? 0) * 2.20462262).toBeCloseTo(105)
  })
  it('respeta la fuerza, la resistencia y las rutinas a 12', () => {
    const at = (repsMin: number, repsMax: number, reps: number, times = 1) =>
      suggestWeight(past(...Array.from({ length: times }, () => entry(40, [reps, reps, reps]))), { sets: 3, repsMin, repsMax }, 'barbell', 'kg')?.change
    expect([at(4, 6, 5), at(4, 6, 6), at(15, 20, 12, 2), at(15, 20, 20)]).toEqual(['same', 'up', 'down', 'up'])
    expect([at(12, 12, 10, 2), at(12, 12, 12)]).toEqual(['same', 'up'])
    expect([targetReps({ repsMin: 8, repsMax: 8 }, true), targetReps({ repsMin: 12, repsMax: 12 }, true), targetReps({ repsMin: 10, repsMax: 15 }, false)]).toEqual(['8–10', '8–12', '10–15'])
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
  const before = finished('2026-12-07', entry(40, [12, 12, 12]))
  const today = buildSession(routine, exercises, [before], 'kg', now).exercises[0]!
  const values = ({ sets }: Pick<SessionExercise, 'sets'>) => sets.map(({ kind, weightKg, reps }) => [kind, weightKg, reps])

  it('prepara lo mismo que la última vez aunque toque subir: el peso no cambia solo', () =>
    expect(values(today)).toEqual([['warmup', 20, 8], ...Array.from({ length: 3 }, () => ['normal', 40, 12])]))
  it('un peso escrito en la rutina manda en la siguiente sesión, y después vuelve a mandar lo hecho', () => {
    const at = (weightSetAt: string) => ({ ...routine.exercises[0]!, warmupSets: 0, weightKg: 47.5, weightSetAt })
    const plan = (weightSetAt: string) => buildSession({ ...routine, exercises: [at(weightSetAt)] }, exercises, [before], 'kg', now).exercises[0]!
    const history = exerciseHistory([before], 'bench-press')
    expect(values(plan('2026-12-08T09:00:00.000Z'))).toEqual(Array.from({ length: 3 }, () => ['normal', 47.5, routine.exercises[0]!.repsMin]))
    expect(values(plan('2026-12-06T09:00:00.000Z'))[0]).toEqual(['normal', 40, 12])
    expect([currentWeight(at('2026-12-08'), history), currentWeight(at('2026-12-06'), history)]).toEqual([47.5, 40])
  })
  it('al aceptar cambian el peso y las repeticiones de lo que falta, y no lo ya hecho', () => {
    const suggestion = suggestWeight(exerciseHistory([before], 'bench-press'), today.plan!, 'barbell', 'kg')!
    const started = { ...today, sets: today.sets.map((set, index) => (index < 2 ? { ...set, done: true } : set)) }
    const accepted = applySuggestion(started, suggestion, 'barbell', 'kg')
    expect(accepted.advice).toBe('accepted')
    expect(values(accepted)).toEqual([['warmup', 20, 8], ['normal', 40, 12], ['normal', 42.5, 8], ['normal', 42.5, 8]])
    expect(before.exercises[0]?.sets[0]?.weightKg).toBe(40)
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
  const draft = buildPastSession(routine, '2026-12-08', 45, exercises, [before, after], 'kg', now)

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

describe('lista de ejercicios y orden de rutinas', () => {
  const search = (text: string) => filterExercises(CATALOG, { text } as Parameters<typeof filterExercises>[1]).map(({ id }) => id)
  it('encuentra las búlgaras y el cerrar aductores con cualquiera de sus nombres', () => {
    for (const text of ['búlgaras', 'bulgara', 'sentadilla búlgara']) expect(search(text)).toContain('bulgarian-split-squat')
    for (const text of ['cerrar aductores', 'aductor', 'aducción']) expect(search(text)).toContain('hip-adduction-machine')
  })
  it('las rutinas sin sitio van al final, por fecha', () => {
    const at = (id: string, createdAt: string, order?: number): Routine => ({ id, name: id, createdAt, exercises: [], ...(order !== undefined && { order }) })
    expect([at('nueva', '3'), at('b', '1', 1), at('otra', '2'), at('a', '2', 0)].sort(byPlace).map(({ id }) => id)).toEqual(['a', 'b', 'otra', 'nueva'])
  })
})

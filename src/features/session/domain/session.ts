import type {
  Exercise,
  Routine,
  RoutineExercise,
  Session,
  SessionExercise,
  SetRecord,
  TrainingProfile,
  WeightUnit,
} from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'
import { roundWeight } from '@/core/lib/units'
import { effectiveSets, exerciseHistory, type PastExercise } from './history'
import { suggestWeight } from './suggest'

const WARMUP_SHARES = [[], [0.5], [0.4, 0.7], [0.4, 0.6, 0.8]]

interface Context {
  history: PastExercise[]
  profile: TrainingProfile
  unit: WeightUnit
}

/** Prepara las series de hoy con lo último que se hizo, para que baste con confirmarlas. */
export function planExercise(exercise: Exercise, item: RoutineExercise, context: Context): SessionExercise {
  const { history, profile, unit } = context
  const last = history[0] ? effectiveSets(history[0].exercise) : []
  const suggestion = profile.suggestWeights ? suggestWeight(history, item, exercise.equipment, unit) : null
  const weighted = exercise.measure === 'load' || exercise.measure === 'assisted'

  const sets = Array.from({ length: item.sets }, (_, index): SetRecord => {
    const before = last[index] ?? last.at(-1)
    const weightKg = !weighted ? 0 : (suggestion?.weightKg ?? before?.weightKg ?? item.weightKg)
    const sameWeight = before && (!weighted || before.weightKg === weightKg)
    return {
      kind: 'normal',
      weightKg,
      reps: item.seconds > 0 ? 0 : sameWeight ? before.reps : item.repsMin,
      ...(item.seconds > 0 && { seconds: before?.seconds ?? item.seconds }),
      ...(exercise.measure === 'cardio' && { meters: before?.meters ?? 0 }),
      done: false,
    }
  })

  const working = sets[0]?.weightKg ?? 0
  const shares = WARMUP_SHARES[Math.min(item.warmupSets, WARMUP_SHARES.length - 1)] ?? []
  const warmups =
    exercise.measure === 'load'
      ? shares.map(
          (share): SetRecord => ({
            kind: 'warmup',
            weightKg: roundWeight(working * share, exercise.equipment, unit),
            reps: 8,
            done: false,
          }),
        )
      : []

  return {
    id: newId(),
    exerciseId: exercise.id,
    name: exercise.name,
    measure: exercise.measure,
    primaryMuscles: [exercise.primaryMuscle],
    secondaryMuscles: exercise.secondaryMuscles,
    plan: {
      sets: item.sets,
      repsMin: item.repsMin,
      repsMax: item.repsMax,
      seconds: item.seconds,
      weightKg: item.weightKg,
      restSeconds: item.restSeconds,
    },
    sets: [...warmups, ...sets],
  }
}

export function buildSession(
  routine: Routine | null,
  exercises: Map<string, Exercise>,
  sessions: Session[],
  profile: TrainingProfile,
  unit: WeightUnit,
  now: Date,
): Session {
  const id = newId()
  const startedAt = now.toISOString()
  return {
    id,
    day: toDayKey(now),
    title: routine?.name ?? 'Entrenamiento libre',
    ...(routine && { routineId: routine.id }),
    startedAt,
    exercises: (routine?.exercises ?? []).flatMap((item) => {
      const exercise = exercises.get(item.exerciseId)
      if (!exercise) return []
      const history = exerciseHistory(sessions, exercise.id, { id, startedAt })
      return [planExercise(exercise, item, { history, profile, unit })]
    }),
  }
}

const MINUTE = 60_000

/**
 * Horas de algo que se apunta después de hacerlo. Hoy, acaba de terminar; de otro día no se sabe la hora
 * y se pone a mediodía, que en ningún huso cambia de fecha.
 */
export function timesOn(day: string, minutes: number, now: Date) {
  const end = day === toDayKey(now) ? now : new Date(new Date(`${day}T12:00:00`).getTime() + minutes * MINUTE)
  return { startedAt: new Date(end.getTime() - minutes * MINUTE).toISOString(), finishedAt: end.toISOString() }
}

/** Al apuntar algo ya hecho se parte de que se hizo todo: es más rápido quitar lo que faltó. */
export const allDone = (entry: SessionExercise): SessionExercise => ({
  ...entry,
  sets: entry.sets.map((set) => ({ ...set, done: true })),
})

/** Borrador de un entreno que no se apuntó en su día. Repite lo último que se hizo antes de esa fecha. */
export function buildPastSession(
  routine: Routine | null,
  day: string,
  minutes: number,
  exercises: Map<string, Exercise>,
  sessions: Session[],
  profile: TrainingProfile,
  unit: WeightUnit,
  now: Date,
): Session {
  const times = timesOn(day, minutes, now)
  // Sin sugerencias: se apunta lo que se hizo, no lo que convendría hacer.
  const session = buildSession(routine, exercises, sessions, { ...profile, suggestWeights: false }, unit, new Date(times.startedAt))
  return { ...session, ...times, day, title: routine?.name ?? 'Entrenamiento', exercises: session.exercises.map(allDone) }
}

export const sessionMinutes = ({ startedAt, finishedAt }: Session) =>
  finishedAt ? Math.max(0, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60_000)) : 0

const FORGOTTEN_MS = 30 * 60_000

/** Si hace más de media hora de la última serie, se entiende que la sesión acabó entonces. */
export function finishTime(session: Session, now: Date): string {
  const last = session.exercises
    .flatMap(({ sets }) => sets.map(({ doneAt }) => doneAt ?? ''))
    .reduce((a, b) => (b > a ? b : a), '')
  return last && now.getTime() - Date.parse(last) > FORGOTTEN_MS ? last : now.toISOString()
}

/** Kilos por repetición. La ayuda de una máquina asistida no es carga levantada. */
export const exerciseVolume = (exercise: SessionExercise) =>
  exercise.measure === 'load'
    ? effectiveSets(exercise).reduce((total, set) => total + set.weightKg * set.reps, 0)
    : 0

export const sessionVolume = (session: Session) =>
  session.exercises.reduce((total, exercise) => total + exerciseVolume(exercise), 0)

export const sessionSets = (session: Session) =>
  session.exercises.reduce((total, exercise) => total + effectiveSets(exercise).length, 0)

export const isDone = ({ sets }: Pick<SessionExercise, 'sets'>) => sets.every((set) => set.done || set.kind === 'warmup')

export const pendingSets = (session: Session) =>
  session.exercises.reduce(
    (total, { sets }) => total + sets.filter((set) => !set.done && set.kind === 'normal').length,
    0,
  )

/** La última sesión terminada de la misma rutina, para comparar. */
export const previousOfRoutine = (session: Session, sessions: Session[]): Session | null =>
  session.routineId
    ? (sessions
        .filter(
          (other) =>
            other.finishedAt && other.routineId === session.routineId && other.startedAt < session.startedAt,
        )
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null)
    : null

export interface PersonalRecord {
  exerciseId: string
  name: string
  kind: 'weight' | 'reps' | 'time'
  value: number
  previous: number
}

const bestOf = (exercise: SessionExercise): Pick<PersonalRecord, 'kind' | 'value'> | null => {
  const sets = effectiveSets(exercise).filter((set) => set.reps > 0 || (set.seconds ?? 0) > 0)
  if (sets.length === 0) return null
  if (exercise.measure === 'load') return { kind: 'weight', value: Math.max(...sets.map((set) => set.weightKg)) }
  if (exercise.measure === 'reps') return { kind: 'reps', value: Math.max(...sets.map((set) => set.reps)) }
  if (exercise.measure === 'time') return { kind: 'time', value: Math.max(...sets.map((set) => set.seconds ?? 0)) }
  return null
}

/** Marcas que superan todo lo anterior. La primera vez no es un récord: no hay con qué comparar. */
export function sessionRecords(session: Session, sessions: Session[]): PersonalRecord[] {
  const records = new Map<string, PersonalRecord>()
  for (const exercise of session.exercises) {
    const best = bestOf(exercise)
    if (!best) continue
    const before = exerciseHistory(sessions, exercise.exerciseId, session).flatMap((past) => bestOf(past.exercise) ?? [])
    if (before.length === 0) continue
    const previous = Math.max(...before.map(({ value }) => value))
    if (best.value > previous && best.value > (records.get(exercise.exerciseId)?.value ?? 0)) {
      records.set(exercise.exerciseId, { exerciseId: exercise.exerciseId, name: exercise.name, previous, ...best })
    }
  }
  return [...records.values()]
}

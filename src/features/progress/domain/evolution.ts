import type { Goal, Measure, Pause, Session, SessionExercise, WeekStart } from '@/core/db/schema'
import { addDays, startOfWeek, toDayKey } from '@/core/lib/dates'
import { goalForWeek, pauseForWeek } from '@/features/goals/domain/goals'
import { effectiveSets, exerciseHistory, type PastExercise } from '@/features/session/domain/history'
import {
  exerciseVolume,
  sessionMinutes,
  sessionRecords,
  sessionSets,
  sessionVolume,
  type PersonalRecord,
} from '@/features/session/domain/session'
import { isCurrentPeriod, periodRange, shiftPeriod, type Period } from './period'
import { sessionsIn } from './stats'

const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0)

const totalReps = (exercise: SessionExercise) => sum(effectiveSets(exercise), ({ reps }) => reps)

/* Comparación con el periodo anterior */

export interface Totals {
  sessions: number
  sets: number
  reps: number
  volumeKg: number
  minutes: number
}

const totalsOf = (sessions: Session[]): Totals => ({
  sessions: sessions.length,
  sets: sum(sessions, sessionSets),
  reps: sum(sessions, ({ exercises }) => sum(exercises, totalReps)),
  volumeKg: sum(sessions, sessionVolume),
  minutes: sum(sessions, sessionMinutes),
})

export interface Comparison {
  current: Totals
  previous: Totals
  previousPeriod: Period
  /** Último día que se cuenta del periodo anterior, si este aún está a medias. */
  until: Date | null
}

/** Un mes a medias se compara con los mismos días del anterior: si no, siempre parecería que se va peor. */
export function comparePeriods(sessions: Session[], period: Period, now: Date): Comparison {
  const previousPeriod = shiftPeriod(period, -1)
  let until: Date | null = null
  if (isCurrentPeriod(period, now)) {
    const { start } = previousPeriod
    const month = period.kind === 'month' ? start.getMonth() : now.getMonth()
    const lastDay = new Date(start.getFullYear(), month + 1, 0).getDate()
    until = new Date(start.getFullYear(), month, Math.min(now.getDate(), lastDay))
  }
  const limit = until && toDayKey(until)
  return {
    current: totalsOf(sessionsIn(sessions, period)),
    previous: totalsOf(sessionsIn(sessions, previousPeriod).filter(({ day }) => !limit || day <= limit)),
    previousPeriod,
    until,
  }
}

/* Constancia */

export interface TrainingWeek {
  start: Date
  done: number
  goal: number | null
  paused: boolean
  current: boolean
}

/** Semanas ya empezadas del periodo. Cada una pertenece al mes en el que cae su día central. */
export function trainingWeeks(
  period: Period,
  now: Date,
  weekStart: WeekStart,
  { sessions, goals, pauses }: { sessions: Session[]; goals: Goal[]; pauses: Pause[] },
): TrainingWeek[] {
  const { from, to } = periodRange(period)
  const currentKey = toDayKey(startOfWeek(now, weekStart))
  const weeks: TrainingWeek[] = []
  for (let start = startOfWeek(period.start, weekStart); toDayKey(start) <= currentKey; start = addDays(start, 7)) {
    const middle = toDayKey(addDays(start, 3))
    if (middle > to) break
    if (middle < from) continue
    const first = toDayKey(start)
    const last = toDayKey(addDays(start, 6))
    weeks.push({
      start,
      done: sessions.filter(({ day, finishedAt }) => finishedAt && day >= first && day <= last).length,
      goal: goalForWeek(goals, start),
      paused: pauseForWeek(pauses, start) !== null,
      current: first === currentKey,
    })
  }
  return weeks
}

/** Las semanas en pausa no cuentan y la que está en curso solo suma si ya se ha cumplido. */
export function goalsMet(weeks: TrainingWeek[]): { met: number; total: number } {
  const isMet = ({ done, goal }: TrainingWeek) => goal !== null && done >= goal
  const counted = weeks.filter((week) => week.goal !== null && !week.paused && (!week.current || isMet(week)))
  return { met: counted.filter(isMet).length, total: counted.length }
}

/* Evolución de un ejercicio */

export type Metric = 'weight' | 'reps' | 'volume' | 'time' | 'distance'

/** Un ejercicio propio puede haber cambiado de forma de medirse: solo se compara con la actual. */
export const sameMeasure = (history: PastExercise[]) =>
  history.filter(({ exercise }) => exercise.measure === history[0]?.exercise.measure)

/** Lo que tiene sentido seguir según cómo se mide. La primera es la principal. */
export function metricsFor(measure: Measure, history: PastExercise[]): Metric[] {
  switch (measure) {
    case 'load':
      return ['weight', 'reps', 'volume']
    case 'assisted':
      return ['weight', 'reps']
    case 'reps':
      return ['reps']
    case 'time':
      return ['time']
    case 'cardio':
      return history.some(({ exercise }) => effectiveSets(exercise).some(({ meters }) => meters)) ? ['time', 'distance'] : ['time']
  }
}

/** Peso de la mejor serie; en la máquina asistida, la ayuda más baja. */
const topWeight = (exercise: SessionExercise) => {
  const weights = effectiveSets(exercise).map(({ weightKg }) => weightKg)
  return exercise.measure === 'assisted' ? Math.min(...weights) : Math.max(...weights)
}

/** Repeticiones de la mejor serie: con peso, solo cuentan las hechas con el más alto. */
const topReps = (exercise: SessionExercise) => {
  const weighted = exercise.measure === 'load' || exercise.measure === 'assisted'
  const weight = topWeight(exercise)
  return Math.max(...effectiveSets(exercise).filter((set) => !weighted || set.weightKg === weight).map(({ reps }) => reps))
}

export function metricValue(exercise: SessionExercise, metric: Metric): number {
  const sets = effectiveSets(exercise)
  switch (metric) {
    case 'weight':
      return topWeight(exercise)
    case 'reps':
      return topReps(exercise)
    case 'volume':
      return exerciseVolume(exercise)
    case 'time':
      return exercise.measure === 'cardio' ? sum(sets, ({ seconds = 0 }) => seconds) : Math.max(...sets.map(({ seconds = 0 }) => seconds))
    case 'distance':
      return sum(sets, ({ meters = 0 }) => meters)
  }
}

/** Mejor valor alcanzado y el primer día que se logró. */
export function bestPoint(history: PastExercise[], metric: Metric): PastExercise | null {
  const lowest = metric === 'weight' && history[0]?.exercise.measure === 'assisted'
  return [...history]
    .sort((a, b) => a.day.localeCompare(b.day))
    .reduce<PastExercise | null>((best, point) => {
      if (!best) return point
      const difference = metricValue(point.exercise, metric) - metricValue(best.exercise, metric)
      return (lowest ? difference < 0 : difference > 0) ? point : best
    }, null)
}

export interface Change {
  kind: Metric | 'none'
  /** Con signo. En la máquina asistida, menos ayuda es una mejora aunque sea negativo. */
  amount: number
  better: boolean
}

/**
 * Qué ha cambiado entre dos veces: primero el peso y, solo si es el mismo, las repeticiones
 * de la mejor serie. Así no se confunde levantar más con hacer más series.
 */
export function changeBetween(before: SessionExercise, after: SessionExercise): Change {
  const change = (kind: Metric, amount: number, better = amount > 0): Change =>
    amount === 0 ? { kind: 'none', amount: 0, better: false } : { kind, amount, better }
  const { measure } = after
  if (measure === 'time' || measure === 'cardio') return change('time', metricValue(after, 'time') - metricValue(before, 'time'))
  const from = topWeight(before)
  const to = topWeight(after)
  if (measure !== 'reps' && from !== to) return change('weight', to - from, measure === 'assisted' ? to < from : to > from)
  return change('reps', topReps(after) - topReps(before))
}

export interface ExerciseEvolution {
  exerciseId: string
  name: string
  measure: Measure
  /** De la más antigua a la más reciente. Empieza con la última vez antes del periodo, si la hay. */
  points: PastExercise[]
  /** Veces hechas dentro del periodo. */
  times: number
  /** `null` si aún no hay dos veces que comparar. */
  change: Change | null
}

/** Ejercicios hechos en el periodo, primero los más repetidos. */
export function exerciseEvolutions(sessions: Session[], period: Period): ExerciseEvolution[] {
  const { from, to } = periodRange(period)
  const ids = new Set(sessionsIn(sessions, period).flatMap(({ exercises }) => exercises.map(({ exerciseId }) => exerciseId)))
  return [...ids]
    .flatMap((exerciseId): ExerciseEvolution[] => {
      const history = exerciseHistory(sessions, exerciseId).filter(({ day }) => day <= to)
      const latest = history[0]?.exercise
      if (!latest) return []
      const same = sameMeasure(history)
      const inside = same.filter(({ day }) => day >= from)
      if (inside.length === 0) return []
      const points = same.slice(0, inside.length + 1).reverse()
      const first = points[0]
      return [
        {
          exerciseId,
          name: latest.name,
          measure: latest.measure,
          points,
          times: inside.length,
          change: first && points.length > 1 ? changeBetween(first.exercise, latest) : null,
        },
      ]
    })
    .sort((a, b) => b.times - a.times || a.name.localeCompare(b.name, 'es'))
}

/* Marcas */

export interface PeriodRecord extends PersonalRecord {
  day: string
  sessionId: string
}

/** La mejor marca nueva de cada ejercicio en el periodo, de la más reciente a la más antigua. */
export function periodRecords(sessions: Session[], period: Period): PeriodRecord[] {
  const best = new Map<string, PeriodRecord>()
  for (const session of sessionsIn(sessions, period).sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    for (const record of sessionRecords(session, sessions)) {
      // Si se supera varias veces, se cuenta desde la marca que había al empezar el periodo.
      const previous = best.get(record.exerciseId)?.previous ?? record.previous
      best.set(record.exerciseId, { ...record, previous, day: session.day, sessionId: session.id })
    }
  }
  return [...best.values()].sort((a, b) => b.day.localeCompare(a.day))
}

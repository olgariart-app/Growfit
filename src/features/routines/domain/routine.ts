import type {
  Exercise,
  Level,
  MuscleGroup,
  Objective,
  Routine,
  RoutineExercise,
  ScheduleDay,
  Session,
} from '@/core/db/schema'
import { addDays, toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'

type Prescription = Pick<RoutineExercise, 'sets' | 'repsMin' | 'repsMax' | 'seconds' | 'restSeconds'>

/** Series, repeticiones y descanso de partida según el objetivo y la función del ejercicio. */
export function prescribe(exercise: Exercise, objective: Objective, level: Level): Prescription {
  if (exercise.measure === 'cardio') return { sets: 1, repsMin: 0, repsMax: 0, seconds: 15 * 60, restSeconds: 0 }
  if (exercise.measure === 'time') {
    return { sets: 3, repsMin: 0, repsMax: 0, seconds: level === 'beginner' ? 30 : 45, restSeconds: 45 }
  }
  const main = exercise.role === 'main'
  const extra = main && level !== 'beginner' ? 1 : 0
  const loaded = exercise.measure === 'load'
  switch (objective) {
    case 'strength':
      return main && loaded
        ? { sets: 3 + extra, repsMin: 4, repsMax: 6, seconds: 0, restSeconds: 180 }
        : { sets: 3, repsMin: 8, repsMax: 10, seconds: 0, restSeconds: 90 }
    case 'hypertrophy':
      return main
        ? { sets: 3 + extra, repsMin: 8, repsMax: 10, seconds: 0, restSeconds: 120 }
        : { sets: 3, repsMin: 10, repsMax: 15, seconds: 0, restSeconds: 75 }
    case 'endurance':
      return { sets: 3, repsMin: 15, repsMax: 20, seconds: 0, restSeconds: 45 }
    case 'conditioning':
      return { sets: 3, repsMin: 12, repsMax: 15, seconds: 0, restSeconds: 45 }
  }
}

export const newRoutineExercise = (exercise: Exercise, objective: Objective, level: Level): RoutineExercise => ({
  id: newId(),
  exerciseId: exercise.id,
  warmupSets: 0,
  weightKg: 0,
  ...prescribe(exercise, objective, level),
})

const SECONDS_PER_REP = 4
const WARMUP_SECONDS = 75
/** Llegar a la máquina, ajustarla y cargar el peso. */
const SETUP_SECONDS = 60

export function exerciseSeconds(item: RoutineExercise): number {
  const work = item.seconds || ((item.repsMin + item.repsMax) / 2) * SECONDS_PER_REP
  return SETUP_SECONDS + item.warmupSets * WARMUP_SECONDS + item.sets * work + Math.max(0, item.sets - 1) * item.restSeconds
}

/** Duración aproximada, redondeada a 5 minutos para no aparentar una precisión que no tiene. */
export function routineMinutes(exercises: RoutineExercise[]): number {
  const seconds = exercises.reduce((total, item) => total + exerciseSeconds(item), 0)
  return seconds === 0 ? 0 : Math.max(5, Math.round(seconds / 300) * 5)
}

export interface RoutineMuscles {
  primary: MuscleGroup[]
  secondary: MuscleGroup[]
}

/** Los grupos salen de los ejercicios, de más a menos series: no hay que escribirlos ni se quedan viejos. */
export function routineMuscles(items: RoutineExercise[], exercises: Map<string, Exercise>): RoutineMuscles {
  const totals = new Map<MuscleGroup, number>()
  const secondary = new Set<MuscleGroup>()
  for (const item of items) {
    const exercise = exercises.get(item.exerciseId)
    if (!exercise) continue
    totals.set(exercise.primaryMuscle, (totals.get(exercise.primaryMuscle) ?? 0) + item.sets)
    for (const muscle of exercise.secondaryMuscles) secondary.add(muscle)
  }
  const primary = [...totals].sort((a, b) => b[1] - a[1]).map(([muscle]) => muscle)
  return { primary, secondary: [...secondary].filter((muscle) => !totals.has(muscle)) }
}

export const setsText = (item: RoutineExercise): string => {
  if (item.seconds > 0) {
    const time = item.seconds >= 60 ? `${Math.round(item.seconds / 6) / 10} min`.replace('.', ',') : `${item.seconds} s`
    return item.sets === 1 ? time : `${item.sets} × ${time}`
  }
  return `${item.sets} × ${item.repsMin === item.repsMax ? item.repsMin : `${item.repsMin}–${item.repsMax}`}`
}

export interface PlannedWorkout {
  routine: Routine
  date: Date
}

/** Hoy si toca y aún no se ha entrenado; si no, el siguiente día con rutina. */
export function nextWorkout(
  schedule: ScheduleDay[],
  routines: Routine[],
  sessions: Session[],
  now: Date,
): PlannedWorkout | null {
  const trainedToday = sessions.some(({ day, finishedAt }) => finishedAt && day === toDayKey(now))
  for (let offset = trainedToday ? 1 : 0; offset <= 7; offset++) {
    const date = addDays(now, offset)
    const planned = schedule.find(({ weekday }) => weekday === date.getDay())
    const routine = routines.find(({ id }) => id === planned?.routineId)
    if (routine) return { routine, date }
  }
  return null
}

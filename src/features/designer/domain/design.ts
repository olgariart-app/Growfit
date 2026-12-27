import type {
  Exercise,
  ExerciseRole,
  MuscleGroup,
  Routine,
  RoutineExercise,
  TrainingProfile,
} from '@/core/db/schema'
import { muscleNames } from '@/core/lib/labels'
import { newId } from '@/core/lib/id'
import { LEVEL_ORDER } from '@/features/exercises/domain/library'
import { exerciseSeconds, newRoutineExercise } from '@/features/routines/domain/routine'

export interface DesignInput extends TrainingProfile {
  daysPerWeek: number
}

export interface Design {
  routines: Routine[]
  /** Día de la semana propuesto para cada rutina, con descanso entre las que repiten músculos. */
  weekdays: number[]
  /** Grupos que no se han podido cubrir con el material disponible. */
  missing: MuscleGroup[]
}

type Slot = [MuscleGroup, ExerciseRole]
interface Day {
  name: string
  slots: Slot[]
}

const FULL: Day[] = [
  {
    name: 'Cuerpo completo A',
    slots: [
      ['quads', 'main'],
      ['back', 'main'],
      ['chest', 'main'],
      ['hamstrings', 'isolation'],
      ['shoulders', 'isolation'],
      ['core', 'accessory'],
      ['biceps', 'isolation'],
      ['triceps', 'isolation'],
    ],
  },
  {
    name: 'Cuerpo completo B',
    slots: [
      ['hamstrings', 'main'],
      ['chest', 'main'],
      ['back', 'main'],
      ['glutes', 'isolation'],
      ['shoulders', 'main'],
      ['calves', 'isolation'],
      ['core', 'accessory'],
      ['triceps', 'isolation'],
    ],
  },
  {
    name: 'Cuerpo completo C',
    slots: [
      ['glutes', 'main'],
      ['back', 'main'],
      ['quads', 'accessory'],
      ['shoulders', 'main'],
      ['chest', 'isolation'],
      ['core', 'isolation'],
      ['biceps', 'isolation'],
      ['calves', 'isolation'],
    ],
  },
]

const LOWER: Day[] = [
  {
    name: 'Tren inferior A',
    slots: [
      ['quads', 'main'],
      ['glutes', 'main'],
      ['hamstrings', 'isolation'],
      ['quads', 'isolation'],
      ['calves', 'isolation'],
      ['core', 'accessory'],
      ['glutes', 'isolation'],
    ],
  },
  {
    name: 'Tren inferior B',
    slots: [
      ['hamstrings', 'main'],
      ['quads', 'main'],
      ['glutes', 'isolation'],
      ['hamstrings', 'isolation'],
      ['calves', 'isolation'],
      ['core', 'isolation'],
      ['quads', 'accessory'],
    ],
  },
]

const UPPER: Day[] = [
  {
    name: 'Tren superior A',
    slots: [
      ['back', 'main'],
      ['chest', 'main'],
      ['shoulders', 'main'],
      ['back', 'main'],
      ['triceps', 'isolation'],
      ['biceps', 'isolation'],
      ['chest', 'isolation'],
    ],
  },
  {
    name: 'Tren superior B',
    slots: [
      ['chest', 'main'],
      ['back', 'main'],
      ['shoulders', 'isolation'],
      ['chest', 'isolation'],
      ['back', 'isolation'],
      ['biceps', 'isolation'],
      ['triceps', 'isolation'],
    ],
  },
]

const PUSH: Day = {
  name: 'Empuje',
  slots: [
    ['chest', 'main'],
    ['shoulders', 'main'],
    ['chest', 'main'],
    ['triceps', 'isolation'],
    ['shoulders', 'isolation'],
    ['chest', 'isolation'],
    ['triceps', 'isolation'],
  ],
}

const PULL: Day = {
  name: 'Tirón',
  slots: [
    ['back', 'main'],
    ['back', 'main'],
    ['shoulders', 'accessory'],
    ['biceps', 'isolation'],
    ['back', 'isolation'],
    ['biceps', 'isolation'],
    ['core', 'accessory'],
  ],
}

const lettered = (day: Day, letter: string): Day => ({ ...day, name: `${day.name} ${letter}` })
const pick = (days: Day[], index: number) => days[index] as Day

/** Cada músculo grande recibe estímulo al menos dos veces por semana siempre que haya días suficientes. */
function weekTemplate(days: number, beginner: boolean): { days: Day[]; weekdays: number[] } {
  if (days <= 1) return { days: FULL.slice(0, 1), weekdays: [1] }
  if (days === 2) return { days: FULL.slice(0, 2), weekdays: [1, 4] }
  if (days === 3) {
    return beginner
      ? { days: FULL, weekdays: [1, 3, 5] }
      : { days: [pick(LOWER, 0), pick(UPPER, 0), pick(FULL, 2)], weekdays: [1, 3, 5] }
  }
  const four = [pick(LOWER, 0), pick(UPPER, 0), pick(LOWER, 1), pick(UPPER, 1)]
  if (days === 4) return { days: four, weekdays: [1, 2, 4, 5] }
  if (days === 5) {
    return { days: [pick(LOWER, 0), PUSH, PULL, pick(LOWER, 1), pick(UPPER, 1)], weekdays: [1, 2, 3, 5, 6] }
  }
  return {
    days: [
      lettered(PUSH, 'A'),
      lettered(PULL, 'A'),
      pick(LOWER, 0),
      lettered(PUSH, 'B'),
      lettered(PULL, 'B'),
      pick(LOWER, 1),
    ],
    weekdays: [1, 2, 3, 4, 5, 6],
  }
}

/** La prioridad va antes y con un ejercicio más, pero solo en los días que ya trabajan esa zona. */
function prioritize(slots: Slot[], priority: MuscleGroup[]): Slot[] {
  const wanted = priority.filter((muscle) => slots.some(([other]) => other === muscle))
  if (wanted.length === 0) return slots
  const isPriority = ([muscle]: Slot) => wanted.includes(muscle)
  const isMain = ([, role]: Slot) => role === 'main'
  const extra = wanted.map((muscle): Slot => {
    const hasIsolation = slots.some(([other, role]) => other === muscle && role === 'isolation')
    return [muscle, hasIsolation ? 'accessory' : 'isolation']
  })
  // Los ejercicios pesados van siempre antes que los de aislamiento, aunque estos sean de un músculo prioritario.
  const mains = slots.filter(isMain)
  const others = slots.filter((slot) => !isMain(slot))
  return [
    ...mains.filter(isPriority),
    ...mains.filter((slot) => !isPriority(slot)),
    ...others.filter(isPriority),
    ...extra,
    ...others.filter((slot) => !isPriority(slot)),
  ]
}

const available = (exercise: Exercise, input: DesignInput) =>
  input.equipment.includes(exercise.equipment) &&
  !input.avoidedExercises.includes(exercise.id) &&
  LEVEL_ORDER[exercise.level] <= LEVEL_ORDER[input.level]

function choose(
  [muscle, role]: Slot,
  exercises: Exercise[],
  input: DesignInput,
  today: Set<string>,
  week: Map<string, number>,
): Exercise | null {
  const score = (exercise: Exercise) => {
    let points = 0
    if (input.preferredExercises.includes(exercise.id)) points += 12
    if (exercise.role === role) points += 6
    else if (role !== 'main' && exercise.role !== 'main') points += 3
    points -= (week.get(exercise.id) ?? 0) * 4
    if (input.level === 'beginner') points -= (exercise.difficulty - 1) * 2
    else points += exercise.difficulty - 1
    if (input.objective === 'strength' && role === 'main' && exercise.equipment === 'barbell') points += 3
    return points
  }
  const options = exercises.filter(
    (exercise) => exercise.primaryMuscle === muscle && !today.has(exercise.id) && available(exercise, input),
  )
  return options.reduce<Exercise | null>((best, option) => (!best || score(option) > score(best) ? option : best), null)
}

function explain(exercise: Exercise, input: DesignInput): string {
  const muscle = muscleNames[exercise.primaryMuscle].toLowerCase()
  if (input.preferredExercises.includes(exercise.id)) return 'Está entre tus preferidos.'
  if (input.priorityMuscles.includes(exercise.primaryMuscle)) return `Refuerza ${muscle}, una de tus prioridades.`
  if (exercise.role === 'cardio') return 'Añade trabajo de resistencia al final.'
  if (exercise.role === 'main') {
    return exercise.secondaryMuscles.length > 0
      ? `Base del día para ${muscle}: mueve varios músculos a la vez.`
      : `Base del día para ${muscle}.`
  }
  if (exercise.role === 'isolation') return `Completa ${muscle} sin cansar el resto.`
  return exercise.difficulty === 1 ? `Trabajo sencillo de ${muscle}.` : `Complementa el trabajo de ${muscle}.`
}

const MIN_EXERCISES = 3

/** Propuesta por reglas, sin azar: las mismas respuestas dan siempre el mismo plan. */
export function designWeek(input: DesignInput, exercises: Exercise[], now = new Date()): Design {
  const template = weekTemplate(input.daysPerWeek, input.level === 'beginner')
  const week = new Map<string, number>()
  const missing = new Set<MuscleGroup>()
  const wantsCardio = input.objective === 'conditioning' || input.objective === 'endurance'
  const limit = input.sessionMinutes * 60

  const routines = template.days.map((day, index): Routine => {
    const today = new Set<string>()
    const items: RoutineExercise[] = []
    let seconds = 0
    const make = (exercise: Exercise): RoutineExercise => ({
      ...newRoutineExercise(exercise, input.objective, input.level),
      // Solo el primer ejercicio pesado necesita series de aproximación.
      warmupSets: items.length === 0 && exercise.measure === 'load' ? (input.objective === 'strength' ? 2 : 1) : 0,
      reason: explain(exercise, input),
    })
    const add = (exercise: Exercise, item: RoutineExercise) => {
      items.push(item)
      today.add(exercise.id)
      week.set(exercise.id, (week.get(exercise.id) ?? 0) + 1)
      seconds += exerciseSeconds(item)
    }

    const cardio = wantsCardio ? choose(['cardio', 'cardio'], exercises, input, today, week) : null
    const cardioItem = cardio && make(cardio)
    const reserved = cardioItem ? exerciseSeconds(cardioItem) : 0

    for (const slot of prioritize(day.slots, input.priorityMuscles)) {
      const exercise = choose(slot, exercises, input, today, week)
      if (!exercise) {
        if (!items.some((item) => exercises.find(({ id }) => id === item.exerciseId)?.primaryMuscle === slot[0])) {
          missing.add(slot[0])
        }
        continue
      }
      const item = make(exercise)
      if (items.length >= MIN_EXERCISES && seconds + reserved + exerciseSeconds(item) > limit) continue
      add(exercise, item)
    }
    if (cardio && cardioItem) add(cardio, { ...cardioItem, warmupSets: 0 })

    return {
      id: newId(),
      name: day.name,
      exercises: items,
      // Un milisegundo de diferencia conserva el orden de la semana en la lista.
      createdAt: new Date(now.getTime() + index).toISOString(),
    }
  })

  return { routines, weekdays: template.weekdays, missing: [...missing] }
}

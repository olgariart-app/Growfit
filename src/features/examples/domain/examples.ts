import type {
  BodyRow,
  BodyWeight,
  Exercise,
  Goal,
  Measurement,
  Pause,
  Plant,
  ProfileRow,
  Routine,
  RoutineExercise,
  ScheduleDay,
  Session,
  SessionExercise,
  SetRecord,
} from '@/core/db/schema'
import { DEFAULT_TRAINING } from '@/core/db/schema'
import { addDays, startOfWeek, toDayKey } from '@/core/lib/dates'
import { roundWeight } from '@/core/lib/units'
import { growthOf } from '@/features/growth/domain/growth'
import { species } from '@/features/growth/domain/species'
import { combine, combinedName, type Group } from '@/features/templates/domain/templates'
import { timesOn } from '@/features/session/domain/session'

export interface Examples {
  settings: (ProfileRow | BodyRow)[]
  routines: Routine[]
  schedule: ScheduleDay[]
  goals: Goal[]
  pauses: Pause[]
  sessions: Session[]
  bodyWeights: BodyWeight[]
  plants: Plant[]
  measurements: Measurement[]
}

const DAYS = 290
const WEEKS = Math.ceil(DAYS / 7)
const PAUSED_WEEK = 11
const GYM: Group[][] = [
  ['push', 'arms'],
  ['legs', 'glutes'],
  ['back', 'core'],
]
const BASE_KG = { barbell: 30, dumbbell: 7, machine: 28, cable: 14, bodyweight: 0, band: 0, cardio: 0 }
const STRONG = ['glutes', 'quads', 'hamstrings']

/** Cuántos días hace que se plantó cada una. La última sigue creciendo. */
const PLANTED = [
  { id: 'gazania', ago: 150 },
  { id: 'cosmos', ago: 90 },
  { id: 'lavender', ago: 17 },
] as const

/** Siempre los mismos números: los ejemplos no cambian de una vez a otra. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

function exampleSets(exercise: Exercise, item: RoutineExercise, week: number): SetRecord[] {
  const base = BASE_KG[exercise.equipment] * (STRONG.includes(exercise.primaryMuscle) ? 1.6 : 1)
  // Mejora poco a poco. En la máquina asistida, mejorar es quitar ayuda.
  const trend = exercise.measure === 'assisted' ? 1.3 - week * 0.012 : 1 + week * 0.013
  const weighted = exercise.measure === 'load' || exercise.measure === 'assisted'
  const weightKg = weighted ? roundWeight(base * trend, exercise.equipment, 'kg') : 0
  const timed = item.seconds > 0
  const reps = Math.min(item.repsMax, item.repsMin + (week % 3) + (weighted ? 0 : Math.floor(week / 12)))
  return Array.from({ length: item.sets }, (_, index) => ({
    kind: 'normal',
    weightKg,
    reps: timed ? 0 : Math.max(item.repsMin, reps - (index === item.sets - 1 ? 1 : 0)),
    ...(timed && { seconds: item.seconds }),
    ...(exercise.measure === 'cardio' && { meters: Math.round((item.seconds * (2.2 + week * 0.01)) / 10) * 10 }),
    done: true,
  }))
}

/**
 * Nueve meses de una persona inventada que entrena tres días por semana. La rutina de hoy queda pendiente,
 * para que Inicio también se vea lleno.
 */
export function buildExamples(now: Date, exercises: Map<string, Exercise>): Examples {
  const today = now.getDay()
  const example = true as const
  const first = addDays(now, -DAYS)

  const gym = GYM.map((groups, index): Routine => ({
    id: `ejemplo-rutina-${index + 1}`,
    name: combinedName(groups),
    exercises: combine(groups, exercises, DEFAULT_TRAINING).map((item, position) => ({
      ...item,
      id: `ejemplo-${index + 1}-${position + 1}`,
    })),
    createdAt: first.toISOString(),
    example,
  }))
  const swim: Routine = {
    id: 'ejemplo-natacion',
    name: 'Natación',
    exercises: [],
    activity: { kind: 'swimming', minutes: 45, meters: 1200 },
    createdAt: addDays(first, 1).toISOString(),
    example,
  }
  const plan = [
    { weekday: today, routine: gym[0]! },
    { weekday: (today + 2) % 7, routine: gym[1]! },
    { weekday: (today + 4) % 7, routine: gym[2]! },
    { weekday: (today + 6) % 7, routine: swim },
  ]

  const sessions: Session[] = []
  for (let ago = DAYS; ago > 0; ago--) {
    const date = addDays(now, -ago)
    const day = toDayKey(date)
    const week = WEEKS - Math.ceil(ago / 7)
    const routine = plan.find(({ weekday }) => weekday === date.getDay())?.routine
    if (!routine || week === WEEKS - PAUSED_WEEK || (ago > 7 && noise(ago) < 0.13)) continue
    const minutes = (routine.activity ? 40 : 48) + Math.round(noise(ago + 500) * 18)
    const session: Session = {
      id: `ejemplo-sesion-${day}`,
      day,
      title: routine.name,
      routineId: routine.id,
      ...timesOn(day, minutes, now),
      exercises: [],
      example,
    }
    if (routine.activity) {
      // Un domingo de cada cuatro, montaña en lugar de piscina.
      if (week % 4 === 2) {
        const activity = { kind: 'hiking' as const, meters: 9000 + Math.round(noise(ago) * 50) * 100, ascent: 420 }
        sessions.push({ ...session, title: 'Senderismo', routineId: undefined, ...timesOn(day, 170, now), activity })
      } else if (week % 2 === 0 || ago <= 7) {
        sessions.push({ ...session, activity: { kind: 'swimming', meters: 1000 + (week % 5) * 100 } })
      }
      continue
    }
    session.exercises = routine.exercises.flatMap((item): SessionExercise[] => {
      const exercise = exercises.get(item.exerciseId)
      if (!exercise) return []
      return [
        {
          id: `${session.id}-${item.id}`,
          exerciseId: exercise.id,
          name: exercise.name,
          measure: exercise.measure,
          primaryMuscles: [exercise.primaryMuscle],
          secondaryMuscles: exercise.secondaryMuscles,
          plan: item,
          sets: exampleSets(exercise, item, week),
          repsInReserve: 2,
        },
      ]
    })
    sessions.push(session)
  }

  const pausedFrom = startOfWeek(addDays(now, -PAUSED_WEEK * 7), 'monday')
  const goals: Goal[] = [{ effectiveFrom: toDayKey(startOfWeek(first, 'monday')), sessionsPerWeek: 3, example }]
  const plants = PLANTED.map(({ id, ago }): Plant => {
    const plant: Plant = {
      id: `ejemplo-${id}`,
      species: id,
      plantedOn: toDayKey(addDays(now, -ago)),
      weeks: species[id].weeks,
      spent: [],
      seen: 0,
      example,
    }
    const { completedOn } = growthOf(plant, { sessions, goals, weekStart: 'monday' })
    return completedOn ? { ...plant, seen: 5, completedOn, gardenOn: completedOn } : plant
  })

  return {
    settings: [
      { id: 'profile', name: 'Alex', username: 'alex.ejemplo', example },
      { id: 'body', heightCm: 168, formula: 'female', example },
    ],
    routines: [...gym, swim],
    schedule: plan.map(({ weekday, routine }) => ({ weekday, routineId: routine.id, example })),
    goals,
    plants,
    pauses: [
      { id: 'ejemplo-pausa', reason: 'travel', from: toDayKey(pausedFrom), to: toDayKey(addDays(pausedFrom, 6)), example },
    ],
    sessions,
    measurements: [240, 160, 80, 6].map((ago, index) => ({
      day: toDayKey(addDays(now, -ago)),
      neckCm: 32.5,
      waistCm: 76 - index * 0.7,
      hipCm: 99 - index * 0.4,
      example,
    })),
    bodyWeights: Array.from({ length: Math.floor(DAYS / 9) }, (_, index) => ({
      day: toDayKey(addDays(first, index * 9 + 5)),
      weightKg: Math.round((68 - index * 0.11 + noise(index) * 0.8) * 10) / 10,
      example,
    })),
  }
}

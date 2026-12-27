import type { Exercise, RoutineExercise, TrainingProfile } from '@/core/db/schema'
import { joinNames } from '@/core/lib/labels'
import { alternatives } from '@/features/exercises/domain/library'
import { exerciseSeconds, newRoutineExercise } from '@/features/routines/domain/routine'

export const GROUPS = ['push', 'back', 'arms', 'legs', 'glutes', 'core', 'cardio'] as const
export type Group = (typeof GROUPS)[number]

export const groupNames: Record<Group, string> = {
  push: 'Hombro y pecho',
  back: 'Espalda',
  arms: 'Brazos',
  legs: 'Piernas',
  glutes: 'Glúteos',
  core: 'Abdominales',
  cardio: 'Cardio',
}

export interface Template {
  id: string
  name: string
  group: Group | 'full'
  about: string
  exercises: string[]
  /** Minutos de cada ejercicio de cardio, en el mismo orden. */
  minutes?: number[]
}

/** La primera de cada grupo es también la base para combinar grupos. */
export const TEMPLATES: Template[] = [
  {
    id: 'full-a',
    name: 'Cuerpo completo A',
    group: 'full',
    about: 'Empieza por cuádriceps. Sencilla y equilibrada.',
    exercises: ['leg-press', 'lat-pulldown', 'dumbbell-bench-press', 'seated-leg-curl', 'lateral-raise', 'plank'],
  },
  {
    id: 'full-b',
    name: 'Cuerpo completo B',
    group: 'full',
    about: 'Empieza por glúteo y femoral. Se alterna con la A.',
    exercises: ['hip-thrust', 'machine-chest-press', 'seated-row', 'goblet-squat', 'machine-shoulder-press', 'dead-bug'],
  },
  {
    id: 'full-c',
    name: 'Cuerpo completo con mancuernas',
    group: 'full',
    about: 'Solo necesitas mancuernas y un banco.',
    exercises: ['goblet-squat', 'one-arm-dumbbell-row', 'dumbbell-bench-press', 'dumbbell-romanian-deadlift', 'seated-dumbbell-press', 'plank'],
  },
  {
    id: 'full-home',
    name: 'Cuerpo completo sin material',
    group: 'full',
    about: 'Para casa o de viaje, con tu propio peso.',
    exercises: ['bodyweight-squat', 'knee-push-up', 'glute-bridge', 'bird-dog', 'single-leg-glute-bridge', 'plank'],
  },
  {
    id: 'push-a',
    name: 'Hombro y pecho',
    group: 'push',
    about: 'Mancuernas, máquinas y poleas.',
    exercises: ['dumbbell-bench-press', 'machine-shoulder-press', 'incline-dumbbell-press', 'lateral-raise', 'pec-deck', 'face-pull'],
  },
  {
    id: 'push-b',
    name: 'Hombro y pecho con barra',
    group: 'push',
    about: 'Más exigente: press de banca y press militar.',
    exercises: ['bench-press', 'overhead-press', 'cable-fly', 'lateral-raise', 'bent-over-rear-delt-raise'],
  },
  {
    id: 'back-a',
    name: 'Espalda',
    group: 'back',
    about: 'Tirones verticales y horizontales con apoyo.',
    exercises: ['lat-pulldown', 'seated-row', 'one-arm-dumbbell-row', 'straight-arm-pulldown', 'face-pull'],
  },
  {
    id: 'back-b',
    name: 'Espalda con dominadas',
    group: 'back',
    about: 'Más exigente: dominadas y remo con barra.',
    exercises: ['pull-up', 'barbell-row', 'chest-supported-row', 'straight-arm-pulldown'],
  },
  {
    id: 'arms-a',
    name: 'Brazos',
    group: 'arms',
    about: 'Bíceps y tríceps alternados para que descansen.',
    exercises: ['bicep-curl', 'tricep-pushdown', 'hammer-curl', 'rope-tricep-pushdown', 'cable-curl', 'dumbbell-overhead-tricep-extension'],
  },
  {
    id: 'arms-b',
    name: 'Brazos con poco material',
    group: 'arms',
    about: 'Mancuernas y un banco.',
    exercises: ['incline-dumbbell-curl', 'dumbbell-overhead-tricep-extension', 'hammer-curl', 'bench-dip'],
  },
  {
    id: 'legs-a',
    name: 'Piernas',
    group: 'legs',
    about: 'Cuádriceps, femoral y gemelos.',
    exercises: ['leg-press', 'dumbbell-romanian-deadlift', 'leg-extension', 'seated-leg-curl', 'standing-calf-raise'],
  },
  {
    id: 'legs-b',
    name: 'Piernas con barra',
    group: 'legs',
    about: 'Más exigente: sentadilla y peso muerto rumano.',
    exercises: ['squat', 'romanian-deadlift', 'walking-lunge', 'lying-leg-curl', 'seated-calf-raise'],
  },
  {
    id: 'glutes-a',
    name: 'Glúteos',
    group: 'glutes',
    about: 'Un ejercicio pesado y varios de aislamiento.',
    exercises: ['hip-thrust', 'cable-pull-through', 'reverse-lunge', 'cable-kickback', 'hip-abduction-machine'],
  },
  {
    id: 'glutes-b',
    name: 'Glúteos con poco material',
    group: 'glutes',
    about: 'Mancuernas, una banda y tu peso.',
    exercises: ['dumbbell-romanian-deadlift', 'step-up', 'single-leg-glute-bridge', 'banded-lateral-walk'],
  },
  {
    id: 'core-a',
    name: 'Abdominales',
    group: 'core',
    about: 'Estabilidad y flexión, sin material.',
    exercises: ['plank', 'dead-bug', 'crunch', 'reverse-crunch', 'side-plank'],
  },
  {
    id: 'core-b',
    name: 'Abdominales intensos',
    group: 'core',
    about: 'Más exigente: colgado de la barra y con giros.',
    exercises: ['hanging-knee-raise', 'russian-twist', 'side-plank', 'bird-dog'],
  },
  {
    id: 'cardio-a',
    name: 'Cardio suave',
    group: 'cardio',
    about: 'Un solo ejercicio a ritmo cómodo.',
    exercises: ['treadmill-incline-walk'],
    minutes: [30],
  },
  {
    id: 'cardio-b',
    name: 'Cardio variado',
    group: 'cardio',
    about: 'Tres máquinas para que no se haga largo.',
    exercises: ['rowing', 'cycling', 'stair-climber'],
    minutes: [10, 15, 10],
  },
]

export interface Pairing {
  groups: [Group, Group]
  reason: string
}

/** De mejor a peor para la mayoría. */
export const PAIRINGS: Pairing[] = [
  { groups: ['back', 'arms'], reason: 'Al tirar ya trabajas el bíceps, así que los brazos se completan con pocas series.' },
  { groups: ['push', 'arms'], reason: 'Al empujar ya trabajas el tríceps, así que los brazos se completan con pocas series.' },
  { groups: ['legs', 'glutes'], reason: 'Comparten los ejercicios grandes. Todo el tren inferior en un día.' },
  { groups: ['push', 'back'], reason: 'Unos músculos descansan mientras trabajan los otros. Todo el tren superior en un día.' },
  { groups: ['glutes', 'core'], reason: 'El abdomen estabiliza la cadera y no compite con el glúteo.' },
  { groups: ['legs', 'core'], reason: 'El abdomen al final no resta fuerza a las piernas.' },
  { groups: ['push', 'core'], reason: 'No comparten músculos: puedes dar el máximo en los dos.' },
  { groups: ['back', 'core'], reason: 'El abdomen compensa el trabajo de la espalda.' },
  { groups: ['core', 'cardio'], reason: 'Sesión ligera para poner entre dos días de fuerza.' },
  { groups: ['glutes', 'cardio'], reason: 'La cinta inclinada al final sigue trabajando el glúteo.' },
  { groups: ['arms', 'cardio'], reason: 'Los brazos cansan poco y dejan energía para el cardio.' },
]

export interface Suggestion {
  group: Group
  reason: string
}

/** Grupos que van bien con todos los ya elegidos, o al menos con uno, sin repetir. */
export function suggestions(chosen: Group[]): Suggestion[] {
  const found = new Map<Group, string>()
  for (const { groups, reason } of PAIRINGS) {
    const [a, b] = groups
    const other = chosen.includes(a) ? b : chosen.includes(b) ? a : null
    if (other && !chosen.includes(other) && !found.has(other)) found.set(other, reason)
  }
  return [...found].map(([group, reason]) => ({ group, reason }))
}

export const pairingOf = (chosen: Group[]) =>
  chosen.length === 2 ? PAIRINGS.find(({ groups }) => groups.every((group) => chosen.includes(group))) : undefined

/** «Hombro, pecho y brazos»: «Hombro y pecho» se separa para no encadenar dos «y». */
export function combinedName(groups: Group[]): string {
  const names = groups.flatMap((group) => groupNames[group].split(' y ')).map((name) => name.toLowerCase())
  const text = joinNames.format(names)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

type Profile = Pick<TrainingProfile, 'objective' | 'level' | 'equipment' | 'avoidedExercises' | 'sessionMinutes'>

function build(ids: { id: string; minutes?: number }[], exercises: Map<string, Exercise>, profile: Profile): RoutineExercise[] {
  const all = [...exercises.values()]
  const usable = (exercise: Exercise) =>
    profile.equipment.includes(exercise.equipment) && !profile.avoidedExercises.includes(exercise.id)
  const wanted = new Set(ids.map(({ id }) => id))
  const used = new Set<string>()
  const items: RoutineExercise[] = []
  for (const { id, minutes } of ids) {
    const original = exercises.get(id)
    if (!original) continue
    const chosen = usable(original)
      ? original
      : alternatives(original, all, {
          equipment: profile.equipment,
          avoided: profile.avoidedExercises,
          exclude: [...used, ...wanted],
        }).find(usable)
    if (!chosen || used.has(chosen.id)) continue
    used.add(chosen.id)
    const item = newRoutineExercise(chosen, profile.objective, profile.level)
    items.push({
      ...item,
      ...(minutes && chosen.measure === 'cardio' && { seconds: minutes * 60 }),
      ...(chosen.id !== id && { reason: `Sustituye a ${original.name.toLowerCase()} según tu material y tus preferencias.` }),
    })
  }
  return items
}

/** Aplica tu objetivo y tu nivel, y cambia lo que no puedes o no quieres hacer. */
export const templateExercises = (template: Template, exercises: Map<string, Exercise>, profile: Profile) =>
  build(
    template.exercises.map((id, index) => ({ id, minutes: template.minutes?.[index] })),
    exercises,
    profile,
  )

/** Fija las mismas repeticiones en todo lo que se cuenta por repeticiones. Lo que va por tiempo no cambia. */
export const withReps = (items: RoutineExercise[], reps: number | null): RoutineExercise[] =>
  reps === null ? items : items.map((item) => (item.repsMax > 0 ? { ...item, repsMin: reps, repsMax: reps } : item))

const baseOf = (group: Group) => TEMPLATES.find((template) => template.group === group)
const ORDER: Group[] = ['legs', 'glutes', 'push', 'back', 'arms', 'core', 'cardio']

/** Reparte el tiempo por turnos: primero el mejor ejercicio de cada grupo, luego el segundo, etcétera. */
export function combine(groups: Group[], exercises: Map<string, Exercise>, profile: Profile): RoutineExercise[] {
  const ordered = ORDER.filter((group) => groups.includes(group))
  const queues = ordered.map((group) => ({
    group,
    ids: (baseOf(group)?.exercises ?? []).map((id) => ({ id, ...(group === 'cardio' && { minutes: 15 }) })),
  }))
  const picked: { group: Group; id: string; minutes?: number }[] = []
  const limit = profile.sessionMinutes * 60
  let seconds = 0
  const rounds = Math.max(0, ...queues.map(({ ids }) => ids.length))
  for (let round = 0; round < rounds; round++) {
    for (const { group, ids } of queues) {
      const next = ids[round]
      if (!next || picked.some(({ id }) => id === next.id)) continue
      const [item] = build([next], exercises, profile)
      if (!item) continue
      const cost = exerciseSeconds(item)
      // Cada grupo elegido entra al menos con un ejercicio, aunque la sesión sea corta.
      if (round > 0 && seconds + cost > limit) continue
      seconds += cost
      picked.push({ group, ...next })
    }
  }
  picked.sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group))
  return build(picked, exercises, profile)
}

export interface Split {
  id: string
  name: string
  about: string
  days: { weekday: number; plan: { template: string } | { groups: Group[] } }[]
}

/** Repartos con al menos un día entre sesiones que cargan los mismos músculos. */
export const SPLITS: Split[] = [
  {
    id: 'full-3',
    name: '3 días de cuerpo completo',
    about: 'Lo más recomendable para empezar: cada músculo trabaja tres veces.',
    days: [
      { weekday: 1, plan: { template: 'full-a' } },
      { weekday: 3, plan: { template: 'full-b' } },
      { weekday: 5, plan: { template: 'full-c' } },
    ],
  },
  {
    id: 'groups-3',
    name: '3 días por grupos',
    about: 'Un día para cada zona, con descanso entre medias.',
    days: [
      { weekday: 1, plan: { groups: ['push', 'arms'] } },
      { weekday: 3, plan: { groups: ['legs', 'glutes'] } },
      { weekday: 5, plan: { groups: ['back', 'core'] } },
    ],
  },
  {
    id: 'groups-4',
    name: '4 días por grupos',
    about: 'Dos días de tren inferior y dos de superior.',
    days: [
      { weekday: 1, plan: { groups: ['legs', 'core'] } },
      { weekday: 2, plan: { groups: ['push', 'arms'] } },
      { weekday: 4, plan: { groups: ['glutes', 'cardio'] } },
      { weekday: 5, plan: { groups: ['back', 'arms'] } },
    ],
  },
  {
    id: 'groups-5',
    name: '5 días por grupos',
    about: 'Sesiones centradas en un solo objetivo. Para quien ya tiene el hábito.',
    days: [
      { weekday: 1, plan: { template: 'legs-a' } },
      { weekday: 2, plan: { template: 'push-a' } },
      { weekday: 3, plan: { template: 'back-a' } },
      { weekday: 5, plan: { template: 'glutes-a' } },
      { weekday: 6, plan: { groups: ['arms', 'core'] } },
    ],
  },
]

export const splitDayName = (plan: Split['days'][number]['plan']) =>
  'groups' in plan ? combinedName(plan.groups) : (TEMPLATES.find(({ id }) => id === plan.template)?.name ?? '')

export function splitDayExercises(plan: Split['days'][number]['plan'], exercises: Map<string, Exercise>, profile: Profile) {
  if ('groups' in plan) return combine(plan.groups, exercises, profile)
  const template = TEMPLATES.find(({ id }) => id === plan.template)
  return template ? templateExercises(template, exercises, profile) : []
}

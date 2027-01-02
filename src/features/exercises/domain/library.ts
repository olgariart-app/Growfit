import type { Difficulty, Equipment, Exercise, ExerciseRole, Level, MuscleGroup } from '@/core/db/schema'
import { coreAndCardio } from '../catalog/coreCardio'
import { lowerBody } from '../catalog/lower'
import { upperBody } from '../catalog/upper'

export const CATALOG: Exercise[] = [...lowerBody, ...upperBody, ...coreAndCardio]

export interface Filters {
  text: string
  muscle: MuscleGroup | null
  role: ExerciseRole | null
  equipment: Equipment | null
  difficulty: Difficulty | null
  /** Muestra lo recomendable para ese nivel y los inferiores. */
  level: Level | null
}

export const NO_FILTERS: Filters = { text: '', muscle: null, role: null, equipment: null, difficulty: null, level: null }

export const LEVEL_ORDER: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 }

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

/** «búlgaras» encuentra «búlgara», y «aductores», «aductor». */
const singular = (word: string) => (word.length > 4 ? word.replace(/e?s$/, '') : word)

export function filterExercises(exercises: Exercise[], filters: Filters): Exercise[] {
  const words = plain(filters.text).split(/\s+/).filter(Boolean).map(singular)
  return exercises.filter(
    (exercise) =>
      (!filters.muscle || exercise.primaryMuscle === filters.muscle) &&
      (!filters.role || exercise.role === filters.role) &&
      (!filters.equipment || exercise.equipment === filters.equipment) &&
      (!filters.difficulty || exercise.difficulty === filters.difficulty) &&
      (!filters.level || LEVEL_ORDER[exercise.level] <= LEVEL_ORDER[filters.level]) &&
      words.every((word) => plain([exercise.name, ...(exercise.aliases ?? [])].join(' ')).includes(word)),
  )
}

const ROLE_ORDER: ExerciseRole[] = ['main', 'accessory', 'isolation', 'cardio']

/** Otras opciones para el mismo músculo: primero las que cumplen la misma función. */
export function alternatives(
  exercise: Exercise,
  all: Exercise[],
  options: { equipment: Equipment[]; avoided: string[]; exclude?: string[] },
): Exercise[] {
  const score = (other: Exercise) =>
    (other.role === exercise.role ? 4 : 0) +
    (options.equipment.includes(other.equipment) ? 3 : 0) +
    other.secondaryMuscles.filter((muscle) => exercise.secondaryMuscles.includes(muscle)).length -
    Math.abs(other.difficulty - exercise.difficulty)
  return all
    .filter(
      (other) =>
        other.id !== exercise.id &&
        other.primaryMuscle === exercise.primaryMuscle &&
        !options.avoided.includes(other.id) &&
        !options.exclude?.includes(other.id),
    )
    .sort((a, b) => score(b) - score(a))
}

export const byRole = (exercises: Exercise[]) =>
  ROLE_ORDER.map((role) => ({ role, exercises: exercises.filter((exercise) => exercise.role === role) })).filter(
    (group) => group.exercises.length > 0,
  )

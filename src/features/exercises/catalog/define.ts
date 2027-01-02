import type { Difficulty, Equipment, Exercise, ExerciseRole, Level, Measure, MuscleGroup } from '@/core/db/schema'

interface Traits {
  muscle: MuscleGroup
  also?: MuscleGroup[]
  with: Equipment
  role: ExerciseRole
  difficulty: Difficulty
  level?: Level
  measure?: Measure
  frames?: 1 | 2
  aliases?: string[]
}

/** El identificador coincide con el nombre del dibujo en public/exercises. */
export const define = (
  id: string,
  name: string,
  traits: Traits,
  about: string,
  steps: string[],
  mistakes: string[],
): Exercise => ({
  id,
  name,
  primaryMuscle: traits.muscle,
  secondaryMuscles: traits.also ?? [],
  equipment: traits.with,
  role: traits.role,
  difficulty: traits.difficulty,
  level: traits.level ?? 'beginner',
  measure: traits.measure ?? 'load',
  frames: traits.frames ?? 2,
  ...(traits.aliases && { aliases: traits.aliases }),
  about,
  steps,
  mistakes,
})

import type {
  Difficulty,
  Equipment,
  Exercise,
  ExerciseRole,
  Level,
  MuscleGroup,
  Objective,
  Palette,
  PauseReason,
  ThemePreference,
  Tint,
  WeightUnit,
} from '@/core/db/schema'
import { toUnit } from './units'

export const whole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 })
export const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })

export function splitDuration(minutes: number): [string, string] {
  if (minutes < 60) return [whole.format(minutes), 'min']
  return [decimal.format(minutes / 60), 'h']
}

export const formatVolume = (kg: number, unit: WeightUnit) => whole.format(toUnit(kg, unit))

export const plural = (count: number, one: string, many: string) => `${decimal.format(count)} ${count === 1 ? one : many}`

export const joinNames = new Intl.ListFormat('es-ES', { type: 'conjunction' })

export const muscleNames: Record<MuscleGroup, string> = {
  glutes: 'Glúteos',
  quads: 'Cuádriceps',
  hamstrings: 'Femoral',
  adductors: 'Aductores',
  calves: 'Gemelos',
  back: 'Espalda',
  chest: 'Pecho',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  core: 'Abdomen',
  cardio: 'Cardio',
}

/** «Glúteos, femoral y espalda»: solo la primera va en mayúscula. */
export const joinMuscles = (muscles: MuscleGroup[]) =>
  joinNames.format(muscles.map((muscle, index) => (index === 0 ? muscleNames[muscle] : muscleNames[muscle].toLowerCase())))

export const equipmentNames: Record<Equipment, string> = {
  barbell: 'Barra',
  dumbbell: 'Mancuernas',
  machine: 'Máquinas',
  cable: 'Poleas',
  bodyweight: 'Peso corporal',
  band: 'Bandas',
  cardio: 'Cardio',
}

export const roleNames: Record<ExerciseRole, string> = {
  main: 'Principal',
  isolation: 'Aislamiento',
  accessory: 'Complementario',
  cardio: 'Cardio',
}

/** Mueve más de una articulación o solo una. */
export const mechanicName = ({ role, secondaryMuscles }: Pick<Exercise, 'role' | 'secondaryMuscles'>) => {
  if (role === 'cardio') return 'Cardio'
  return role === 'main' || (role === 'accessory' && secondaryMuscles.length > 0) ? 'Compuesto' : 'Aislado'
}

export const themeNames: Record<ThemePreference, string> = {
  light: 'Claro',
  dark: 'Oscuro',
  system: 'Automático',
}

export const paletteNames: Record<Palette, string> = {
  salvia: 'Salvia',
  lavanda: 'Lavanda y cielo',
  melocoton: 'Melocotón y rosa',
}

export const tintNames: Record<Tint, string> = {
  coral: 'Coral',
  orange: 'Naranja',
  yellow: 'Amarillo',
  lime: 'Lima',
  green: 'Verde',
  teal: 'Turquesa',
  blue: 'Azul',
  violet: 'Violeta',
  purple: 'Morado',
  pink: 'Rosa',
}

export const difficultyNames: Record<Difficulty, string> = { 1: 'Fácil', 2: 'Media', 3: 'Alta' }

export const levelNames: Record<Level, string> = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
}

export const objectiveNames: Record<Objective, string> = {
  strength: 'Fuerza',
  hypertrophy: 'Hipertrofia',
  endurance: 'Resistencia',
  conditioning: 'Acondicionamiento',
}

export const pauseNames: Record<PauseReason, string> = {
  rest: 'Descanso',
  illness: 'Enfermedad',
  injury: 'Lesión',
  travel: 'Viaje',
}

export const weekdayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

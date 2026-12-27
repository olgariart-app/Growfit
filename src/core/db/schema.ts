export type WeightUnit = 'kg' | 'lb'
export type WeekStart = 'monday' | 'sunday'
export type MotionPreference = 'system' | 'reduced'
export type ThemePreference = 'light' | 'dark' | 'system'

export interface Preferences {
  weightUnit: WeightUnit
  weekStart: WeekStart
  motion: MotionPreference
  theme: ThemePreference
}

export interface PreferencesRow extends Preferences {
  id: 'preferences'
}

/** Estado de la propia app, no de la persona. */
export interface AppStateRow {
  id: 'app'
  lastBackupAt?: string
}

/** Identidad local: no hay cuenta ni servidor. */
export interface Profile {
  name: string
  /** Sin la arroba. */
  username: string
}

export interface ProfileRow extends Profile {
  id: 'profile'
}

export type SettingsRow = PreferencesRow | ProfileRow | AppStateRow

export const DEFAULT_PREFERENCES: Preferences = {
  weightUnit: 'kg',
  weekStart: 'monday',
  motion: 'system',
  theme: 'light',
}

export const MUSCLE_GROUPS = [
  'glutes',
  'legs',
  'back',
  'chest',
  'shoulders',
  'arms',
  'core',
  'cardio',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]

export interface SetRecord {
  /** Siempre en kilos; se convierte al mostrarlo. */
  weightKg: number
  reps: number
  done: boolean
}

/** Copia de lo que se hizo: cambiar después el ejercicio o la rutina no altera el historial. */
export interface SessionExercise {
  exerciseId: string
  name: string
  primaryMuscles: MuscleGroup[]
  sets: SetRecord[]
  comment?: string
}

export interface Session {
  id: string
  /** Día local, AAAA-MM-DD. */
  day: string
  title: string
  startedAt: string
  /** Falta mientras la sesión está en curso. */
  finishedAt?: string
  exercises: SessionExercise[]
}

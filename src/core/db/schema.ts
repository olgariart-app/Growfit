export type WeightUnit = 'kg' | 'lb'
export type WeekStart = 'monday' | 'sunday'
export type MotionPreference = 'system' | 'reduced'

export interface Preferences {
  weightUnit: WeightUnit
  weekStart: WeekStart
  motion: MotionPreference
}

export interface PreferencesRow extends Preferences {
  id: 'preferences'
}

/** Estado de la propia app, no de la persona. */
export interface AppStateRow {
  id: 'app'
  lastBackupAt?: string
  installHintDismissed?: boolean
}

export type SettingsRow = PreferencesRow | AppStateRow

export const DEFAULT_PREFERENCES: Preferences = {
  weightUnit: 'kg',
  weekStart: 'monday',
  motion: 'system',
}

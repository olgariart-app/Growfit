export type WeightUnit = 'kg' | 'lb'
export type WeekStart = 'monday' | 'sunday'
export type ThemePreference = 'light' | 'dark' | 'system'

export const PALETTES = ['salvia', 'lavanda', 'melocoton'] as const
export type Palette = (typeof PALETTES)[number]

/** Lo lleva cada fila de los datos de ejemplo, para poder quitarlas sin tocar nada de lo que se ha apuntado. */
export interface Example {
  example?: true
}

export interface Preferences {
  weightUnit: WeightUnit
  weekStart: WeekStart
  theme: ThemePreference
  palette: Palette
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

export interface ProfileRow extends Profile, Example {
  id: 'profile'
}

/** Foto de perfil, en JPEG y como texto (data URL) para que entre en las copias. */
export interface ProfilePhoto {
  /** Lo que se ve en el círculo. */
  avatar: string
  /** La foto entera, para poder volver a encuadrarla. */
  source: string
  crop: { x: number; y: number; zoom: number }
}

export interface PhotoRow extends ProfilePhoto {
  id: 'photo'
}

/** Fórmula con la que se estima la grasa corporal. Cambia las medidas que pide y dónde se toman. */
export type BodyFormula = 'female' | 'male'

/** Lo que apenas cambia. El peso y las medidas van por días, cada uno en su tabla. */
export interface BodyProfile {
  heightCm?: number
  formula?: BodyFormula
}

export interface BodyRow extends BodyProfile, Example {
  id: 'body'
}

export type SettingsRow = PreferencesRow | ProfileRow | BodyRow | PhotoRow | AppStateRow | TrainingProfileRow

export const DEFAULT_PREFERENCES: Preferences = {
  weightUnit: 'kg',
  weekStart: 'monday',
  theme: 'light',
  palette: 'salvia',
}

export const MUSCLE_GROUPS = [
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
  'back',
  'chest',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'cardio',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]

export type Level = 'beginner' | 'intermediate' | 'advanced'
export type Objective = 'strength' | 'hypertrophy' | 'endurance' | 'conditioning'
export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'band' | 'cardio'
export type ExerciseRole = 'main' | 'isolation' | 'accessory' | 'cardio'
export type Difficulty = 1 | 2 | 3

/**
 * Qué se apunta en cada serie.
 * load: peso y repeticiones · reps: solo repeticiones · assisted: el peso es la ayuda de la máquina
 * time: segundos · cardio: tiempo y distancia
 */
export type Measure = 'load' | 'reps' | 'assisted' | 'time' | 'cardio'

/** Preferencias de entrenamiento. Viven en `settings` junto a las demás. */
export interface TrainingProfile {
  level: Level
  objective: Objective
  sessionMinutes: number
  equipment: Equipment[]
  priorityMuscles: MuscleGroup[]
  preferredExercises: string[]
  avoidedExercises: string[]
  suggestWeights: boolean
  askEffort: boolean
  restSound: boolean
  /** Silueta del mapa muscular. */
  bodyFigure: 'a' | 'b'
}

export interface TrainingProfileRow extends TrainingProfile {
  id: 'training'
}

export const DEFAULT_TRAINING: TrainingProfile = {
  level: 'beginner',
  objective: 'hypertrophy',
  sessionMinutes: 60,
  equipment: ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'band', 'cardio'],
  priorityMuscles: [],
  preferredExercises: [],
  avoidedExercises: [],
  suggestWeights: true,
  askEffort: true,
  restSound: true,
  bodyFigure: 'a',
}

export interface Exercise {
  id: string
  name: string
  primaryMuscle: MuscleGroup
  secondaryMuscles: MuscleGroup[]
  equipment: Equipment
  role: ExerciseRole
  difficulty: Difficulty
  /** Nivel de experiencia a partir del cual se recomienda. */
  level: Level
  measure: Measure
  about: string
  steps: string[]
  mistakes: string[]
  /** Otras formas de llamarlo, para el buscador. */
  aliases?: string[]
  /** Número de posturas dibujadas. Los ejercicios propios no tienen imagen. */
  frames: 0 | 1 | 2
  custom?: boolean
}

/** Lo que la persona añade a cualquier ejercicio, sea del catálogo o propio. */
export interface ExerciseNote {
  id: string
  note: string
}

export interface RoutineExercise {
  id: string
  exerciseId: string
  sets: number
  warmupSets: number
  repsMin: number
  repsMax: number
  /** Objetivo de cada serie en los ejercicios por tiempo y en el cardio. */
  seconds: number
  /** Peso de partida o el escrito a mano. Siempre en kilos. */
  weightKg: number
  /** Cuándo se escribió a mano: manda sobre lo que se levantó antes de ese momento. */
  weightSetAt?: string
  restSeconds: number
  /** Al acabar la última serie se baja el peso y se sigue sin descansar. */
  dropSet?: boolean
  /** Observaciones de este ejercicio en esta rutina. */
  note?: string
  /** Por qué lo eligió el diseñador. */
  reason?: string
}

export const ACTIVITY_KINDS = [
  'swimming',
  'hiking',
  'running',
  'walking',
  'cycling',
  'skiing',
  'volleyball',
  'padel',
  'tennis',
  'football',
  'basketball',
  'climbing',
  'martialArts',
  'yoga',
  'dance',
  'other',
] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

/** Lo habitual en una actividad guardada. Al apuntarla, sale ya escrito y se puede cambiar. */
export interface ActivityPlan {
  kind: ActivityKind
  minutes: number
  meters?: number
}

/** Lo que se apunta en lugar de series y peso. La duración sale de la propia sesión. */
export interface ActivityLog {
  kind: ActivityKind
  meters?: number
  /** Desnivel positivo, en metros. */
  ascent?: number
  note?: string
}

/** Colores que se pueden dar a una rutina. Los tonos están en `tokens.css`. */
export const TINTS = ['coral', 'orange', 'yellow', 'lime', 'green', 'teal', 'blue', 'violet', 'purple', 'pink'] as const
export type Tint = (typeof TINTS)[number]

export interface Routine extends Example {
  id: string
  name: string
  exercises: RoutineExercise[]
  createdAt: string
  /** Sitio en Mis rutinas. Sin él, va detrás, por fecha de creación. */
  order?: number
  /** El elegido a mano. Sin él, el color sale de los músculos (`routineColors`). */
  tint?: Tint
  /** Natación, senderismo o un deporte: se planifica igual que una rutina, pero no lleva ejercicios. */
  activity?: ActivityPlan
  /** Sin uso desde la 0.7.0. Sigue en copias anteriores. */
  color?: number
}

/** Cambio para una fecha concreta. Manda sobre el plan semanal; `null` es descanso. */
export interface DayPlan {
  day: string
  routineId: string | null
  /** La actividad que tocaba, si se ha dicho que no se hizo. El día cuenta como descanso. */
  skippedId?: string
}

/** Plan semanal: una rutina por día. 0 es domingo, como en Date.getDay(). */
export interface ScheduleDay extends Example {
  weekday: number
  routineId: string
}

/** Un objetivo nuevo no sustituye al anterior: cada semana se juzga con el que tenía. */
export interface Goal extends Example {
  /** Primer día de la semana desde la que se aplica. */
  effectiveFrom: string
  sessionsPerWeek: number
}

export type PauseReason = 'rest' | 'illness' | 'injury' | 'travel'

/** Las semanas que toca una pausa no cuentan para el objetivo. */
export interface Pause extends Example {
  id: string
  from: string
  /** Falta mientras la pausa sigue abierta. */
  to?: string
  reason: PauseReason
}

export type SetKind = 'normal' | 'warmup'

export interface SetRecord {
  kind: SetKind
  /** Siempre en kilos; se convierte al mostrarlo. En «assisted» es la ayuda, no la carga. */
  weightKg: number
  reps: number
  seconds?: number
  meters?: number
  done: boolean
  doneAt?: string
}

/** Copia de lo que se hizo: cambiar después el ejercicio o la rutina no altera el historial. */
export interface SessionExercise {
  id: string
  exerciseId: string
  name: string
  measure: Measure
  primaryMuscles: MuscleGroup[]
  secondaryMuscles: MuscleGroup[]
  /** Lo que pedía la rutina ese día. */
  plan?: Pick<RoutineExercise, 'sets' | 'repsMin' | 'repsMax' | 'seconds' | 'weightKg' | 'restSeconds' | 'dropSet' | 'note'>
  sets: SetRecord[]
  comment?: string
  /** Cuántas repeticiones más habría podido hacer en la última serie. 4 significa «4 o más». */
  repsInReserve?: number
  /** Qué se respondió a la recomendación de peso de ese día. */
  advice?: 'accepted' | 'ignored'
}

export interface RestTimer {
  endsAt: string
  seconds: number
}

export interface Session extends Example {
  id: string
  /** Día local, AAAA-MM-DD. */
  day: string
  title: string
  routineId?: string
  startedAt: string
  /** Falta mientras la sesión está en curso. */
  finishedAt?: string
  exercises: SessionExercise[]
  /** Si está, la sesión es de otra actividad y no tiene ejercicios. */
  activity?: ActivityLog
  /** Se guarda con la sesión para que siga bien aunque iOS cierre la app. */
  rest?: RestTimer
}

/** Especies de cultivo. Se guardan en los datos: no se renombran. */
export const SPECIES_IDS = [
  'gazania', 'cosmos', 'tulip', 'lavender', 'clusia', 'echeveria',
  'poppy', 'sunflower', 'rose', 'orchid', 'strelitzia', 'protea', 'daffodil', 'calla', 'hibiscus', 'hydrangea',
] as const
export type SpeciesId = (typeof SPECIES_IDS)[number]

/** Una planta. Solo puede haber una en Cultivo: la que no tiene `gardenOn`. Su progreso sale de las sesiones. */
export interface Plant extends Example {
  id: string
  species: SpeciesId
  /** Día en que se plantó. Las sesiones de ese día ya cuentan. */
  plantedOn: string
  /** Semanas de objetivo cumplido que pide. Se copia de la especie: cambiarla no altera plantas empezadas. */
  weeks: number
  /** Variante de color, elegida al plantar. Sin ella, la original de la especie. */
  color?: string
  /** Sesiones del mismo día que ya hicieron crecer a la planta anterior. */
  spent: string[]
  /** Hasta dónde se ha visto crecer, de 0 a 5. Al abrir Cultivo, la animación sigue desde aquí. */
  seen: number
  /** Al completarse se guarda y ya no se recalcula: nada la hace retroceder. */
  completedOn?: string
  /** Desde cuándo está en el jardín. */
  gardenOn?: string
}

/** Un reto conseguido. Se guarda para siempre: borrar sesiones después no quita la recompensa. */
export interface ChallengeDone extends Example {
  id: string
  /** El día en que se cumplió. */
  completedOn: string
  /** Ya se ha enseñado en Retos. */
  seen?: true
}

/** Una pieza puesta en el jardín. Lo que no está aquí sigue en la colección: retirar una pieza solo borra su sitio. */
export interface GardenPiece extends Example {
  id: string
  /** Una planta completada, por su id. Solo puede estar una vez. */
  plantId?: string
  /** Un elemento decorativo del catálogo. Una vez conseguido, se puede poner tantas veces como se quiera. */
  item?: string
  /** Desde el centro de la primera parcela. */
  x: number
  z: number
  /** Giro en radianes. */
  turn: number
}

/** Medidas con cinta, siempre en centímetros: una por día. */
export interface Measurement extends Example {
  day: string
  neckCm: number
  waistCm: number
  /** Solo la pide la fórmula de mujer. */
  hipCm?: number
}

/** Peso corporal: uno por día. */
export interface BodyWeight extends Example {
  day: string
  /** Siempre en kilos. */
  weightKg: number
}

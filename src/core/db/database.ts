import Dexie, { type EntityTable } from 'dexie'
import type {
  BodyWeight,
  ChallengeDone,
  DayPlan,
  Exercise,
  ExerciseNote,
  GardenPiece,
  Goal,
  Measurement,
  Pause,
  Plant,
  Routine,
  ScheduleDay,
  Session,
  SettingsRow,
} from './schema'

// El origen (usuario.github.io) es común a todas las apps publicadas en GitHub Pages,
// por eso el nombre de la base de datos debe ser único.
export const DB_NAME = 'growfit-db'

export class GrowfitDatabase extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>
  sessions!: EntityTable<Session, 'id'>
  routines!: EntityTable<Routine, 'id'>
  schedule!: EntityTable<ScheduleDay, 'weekday'>
  dayPlans!: EntityTable<DayPlan, 'day'>
  goals!: EntityTable<Goal, 'effectiveFrom'>
  pauses!: EntityTable<Pause, 'id'>
  exercises!: EntityTable<Exercise, 'id'>
  bodyWeights!: EntityTable<BodyWeight, 'day'>
  plants!: EntityTable<Plant, 'id'>
  measurements!: EntityTable<Measurement, 'day'>
  challenges!: EntityTable<ChallengeDone, 'id'>
  gardenPieces!: EntityTable<GardenPiece, 'id'>
  exerciseNotes!: EntityTable<ExerciseNote, 'id'>

  constructor(name = DB_NAME) {
    super(name)

    // REGLA: una versión publicada no se edita nunca. Cada cambio de tablas o índices
    // añade un bloque version(n + 1) y, si hace falta, su .upgrade() para migrar datos.
    this.version(1).stores({
      settings: 'id',
    })

    // Progreso lee esta tabla. La llena el registro de sesiones (fase 2).
    this.version(2).stores({
      sessions: 'id, day',
    })

    // Fase 2. En «exercises» solo están los ejercicios propios: el catálogo viaja con la app.
    this.version(3).stores({
      routines: 'id',
      schedule: 'weekday',
      goals: 'effectiveFrom',
      pauses: 'id',
      exercises: 'id',
      exerciseNotes: 'id',
    })

    // Cambios del plan para una fecha concreta.
    this.version(4).stores({
      dayPlans: 'day',
    })

    // Peso corporal. Las actividades no cambian tablas: son campos opcionales de rutinas y sesiones.
    this.version(5).stores({
      bodyWeights: 'day',
    })

    // Fase 4. El crecimiento no se guarda: se calcula desde las sesiones.
    this.version(6).stores({
      plants: 'id',
    })

    // Medidas para estimar la grasa corporal. La altura va en `settings`, en la fila «body».
    this.version(7).stores({
      measurements: 'day',
    })

    // Fase 5. Retos conseguidos y piezas puestas en el jardín. Los plazos y lo pendiente se calculan.
    this.version(8).stores({
      challenges: 'id',
      gardenPieces: 'id',
    }).upgrade(async (transaction) => {
      // Las plantas que ya estaban en el jardín aparecen puestas, en filas de cuatro.
      const plants = await transaction.table<Plant>('plants').filter(({ gardenOn }) => gardenOn !== undefined).toArray()
      await transaction.table<GardenPiece>('gardenPieces').bulkAdd(
        plants.slice(0, 16).map(({ id, example }, index) => ({
          id: `planta-${id}`,
          plantId: id,
          x: (index % 4) * 1.4 - 2.1,
          z: Math.floor(index / 4) * 1.4 - 2.1,
          turn: 0,
          ...(example && { example }),
        })),
      )
    })
  }
}

export const db = new GrowfitDatabase()

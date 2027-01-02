import type { Exercise, MuscleGroup, Routine, RoutineExercise, Tint } from '@/core/db/schema'
import { activities } from '@/features/activities/domain/activities'

/** Zona del cuerpo que da color a una rutina. */
export type Zone = 'push' | 'back' | 'arms' | 'legs' | 'glutes' | 'core' | 'cardio' | 'full' | 'empty'

export const zoneNames: Record<Zone, string> = {
  push: 'Hombro y pecho',
  back: 'Espalda',
  arms: 'Brazos',
  legs: 'Piernas',
  glutes: 'Glúteos',
  core: 'Abdominales',
  cardio: 'Cardio',
  full: 'Cuerpo completo',
  empty: 'Por completar',
}

const zoneOf: Record<MuscleGroup, Zone> = {
  chest: 'push',
  shoulders: 'push',
  back: 'back',
  biceps: 'arms',
  triceps: 'arms',
  quads: 'legs',
  hamstrings: 'legs',
  adductors: 'legs',
  calves: 'legs',
  glutes: 'glutes',
  core: 'core',
  cardio: 'cardio',
}

/** Brazos y abdomen suelen acompañar a un músculo grande: sus series pesan menos al elegir la zona principal. */
const weight = (zone: Zone) => (zone === 'arms' || zone === 'core' ? 0.5 : 1)
/** En un empate gana la zona más concreta: casi todo lo que trabaja glúteos usa también las piernas. */
const TIES: Zone[] = ['glutes', 'back', 'push', 'legs', 'arms', 'core', 'cardio']

/** La zona que más se trabaja. Si hay empuje, espalda y tren inferior a la vez, es de cuerpo completo. */
export function routineZone(items: RoutineExercise[], exercises: Map<string, Exercise>): Zone {
  const totals = new Map<Zone, number>()
  for (const item of items) {
    const exercise = exercises.get(item.exerciseId)
    if (!exercise) continue
    const zone = zoneOf[exercise.primaryMuscle]
    totals.set(zone, (totals.get(zone) ?? 0) + item.sets * weight(zone))
  }
  if (totals.has('push') && totals.has('back') && (totals.has('legs') || totals.has('glutes'))) return 'full'
  return [...totals].sort((a, b) => b[1] - a[1] || TIES.indexOf(a[0]) - TIES.indexOf(b[0]))[0]?.[0] ?? 'empty'
}

const zoneTint: Record<Zone, Tint | null> = {
  push: 'blue',
  back: 'green',
  arms: 'purple',
  legs: 'orange',
  glutes: 'pink',
  core: 'yellow',
  cardio: 'coral',
  full: 'teal',
  empty: null,
}

/** El color que le toca a una rutina si no se elige ninguno. */
export const automaticTint = ({ activity, exercises: items }: Routine, exercises: Map<string, Exercise>) =>
  activity ? activities[activity.kind].tint : zoneTint[routineZone(items, exercises)]

export interface RoutineColor {
  /** `null` es gris: aún no tiene ejercicios. */
  tint: Tint | null
  /** Tono dentro del color, de 0 a 2: dos rutinas de piernas se parecen, pero no son iguales. */
  shade: number
}

const SHADES = 3

/** Manda el color elegido. Las demás se reparten los tonos que queden libres en el suyo. */
export function routineColors(routines: Routine[], exercises: Map<string, Exercise>): Map<string, RoutineColor> {
  const uses = new Map<Tint | null, number>()
  for (const { tint } of routines) if (tint) uses.set(tint, 1)
  return new Map(
    routines.map((routine) => {
      if (routine.tint) return [routine.id, { tint: routine.tint, shade: 0 }]
      const tint = automaticTint(routine, exercises)
      const used = uses.get(tint) ?? 0
      uses.set(tint, used + 1)
      return [routine.id, { tint, shade: used % SHADES }]
    }),
  )
}

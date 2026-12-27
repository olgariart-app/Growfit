import type { Exercise, MuscleGroup, Routine, RoutineExercise } from '@/core/db/schema'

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

export interface RoutineColor {
  zone: Zone
  /** Tono dentro de la zona, de 0 a 2: dos rutinas de piernas se parecen, pero no son iguales. */
  shade: number
}

const SHADES = 3

export function routineColors(routines: Routine[], exercises: Map<string, Exercise>): Map<string, RoutineColor> {
  const uses = new Map<Zone, number>()
  return new Map(
    routines.map(({ id, exercises: items }) => {
      const zone = routineZone(items, exercises)
      const used = uses.get(zone) ?? 0
      uses.set(zone, used + 1)
      return [id, { zone, shade: used % SHADES }]
    }),
  )
}

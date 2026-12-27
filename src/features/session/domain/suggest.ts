import type { Equipment, SessionExercise, WeightUnit } from '@/core/db/schema'
import { formatWeight, moveWeight } from '@/core/lib/units'
import { effectiveSets, type PastExercise } from './history'

export interface Suggestion {
  weightKg: number
  change: 'up' | 'same' | 'down'
  reason: string
}

interface Range {
  repsMin: number
  repsMax: number
}

const workingWeight = (exercise: SessionExercise) => {
  const weights = effectiveSets(exercise).map(({ weightKg }) => weightKg)
  // En la máquina asistida, menos ayuda es más esfuerzo.
  return exercise.measure === 'assisted' ? Math.min(...weights) : Math.max(...weights)
}

const mostlyBelow = (exercise: SessionExercise, { repsMin }: Range) => {
  const sets = effectiveSets(exercise)
  return sets.filter(({ reps }) => reps < repsMin).length > sets.length / 2
}

/**
 * Progresión doble: primero se llega al máximo de repeticiones en todas las series y después sube el peso.
 * Devuelve null cuando no hay nada en lo que basarse.
 */
export function suggestWeight(
  history: PastExercise[],
  range: Range & { sets: number },
  equipment: Equipment,
  unit: WeightUnit,
): Suggestion | null {
  const last = history[0]?.exercise
  if (!last || (last.measure !== 'load' && last.measure !== 'assisted')) return null

  const assisted = last.measure === 'assisted'
  const sets = effectiveSets(last)
  const current = workingWeight(last)
  if (current === 0) return null
  const harder = assisted ? -1 : 1
  const noun = assisted ? 'la ayuda' : 'el peso'
  const amount = formatWeight(current, unit)

  const complete =
    sets.length >= range.sets && sets.every(({ reps, weightKg }) => reps >= range.repsMax && weightKg === current)
  if (complete) {
    if (last.repsInReserve === 0) {
      return {
        weightKg: current,
        change: 'same',
        reason: `Completaste todas las series, pero al límite. Repite ${amount} antes de cambiar ${noun}.`,
      }
    }
    const next = moveWeight(current, harder, equipment, unit)
    return {
      weightKg: next,
      change: 'up',
      reason: assisted
        ? `Hiciste ${range.repsMax} repeticiones en todas las series. Prueba con ${formatWeight(next, unit)} de ayuda.`
        : `Hiciste ${range.repsMax} repeticiones en todas las series con ${amount}. Hoy, ${formatWeight(next, unit)}.`,
    }
  }

  const previous = history[1]?.exercise
  if (mostlyBelow(last, range) && previous && mostlyBelow(previous, range)) {
    return {
      weightKg: moveWeight(current, -harder, equipment, unit),
      change: 'down',
      reason: `Dos sesiones seguidas por debajo de ${range.repsMin} repeticiones. Un poco menos te ayudará a completarlas.`,
    }
  }

  return {
    weightKg: current,
    change: 'same',
    reason: `Repite ${amount} e intenta sumar una repetición.`,
  }
}

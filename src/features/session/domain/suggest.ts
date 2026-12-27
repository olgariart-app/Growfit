import type { Equipment, SessionExercise, SetRecord, WeightUnit } from '@/core/db/schema'
import { formatWeight, moveWeight, roundWeight } from '@/core/lib/units'
import { effectiveSets, type PastExercise } from './history'

export interface Suggestion {
  weightKg: number
  change: 'up' | 'same' | 'down'
  reason: string
  /** Lo que conviene saber antes de aceptarla. */
  detail?: string
}

interface Range {
  repsMin: number
  repsMax: number
}

/** Repeticiones de trabajo y cuándo se domina un peso. */
export interface WorkRange {
  min: number
  max: number
  /** Repeticiones en todas las series que bastan una vez. */
  once: number
  /** Las que bastan si se repiten dos sesiones seguidas con el mismo peso. */
  twice: number
}

const HABITUAL = { min: 8, max: 10, top: 12 }
/** A partir de aquí, la rutina pide llegar a 12 a propósito. */
const HIGH = 11

/**
 * Se trabaja a unas 8–10 repeticiones exigentes y manda subir de peso, no acumular repeticiones. Los rangos de fuerza
 * (menos de 8) y de resistencia (más de 12) son otro objetivo y se respetan tal cual.
 */
export function workRange({ repsMin, repsMax }: Range): WorkRange {
  const habitual = repsMax >= HABITUAL.min && (repsMin <= HABITUAL.max || repsMax <= HABITUAL.top)
  if (!habitual) return { min: repsMin, max: repsMax, once: repsMax, twice: repsMax }
  return {
    min: Math.min(HABITUAL.min, repsMin),
    max: Math.min(HABITUAL.top, Math.max(HABITUAL.max, repsMax)),
    once: HABITUAL.top,
    twice: repsMin >= HIGH ? HABITUAL.top : HABITUAL.max,
  }
}

export const isWeighted = ({ measure }: Pick<SessionExercise, 'measure'>) => measure === 'load' || measure === 'assisted'

/** «8–10»: el objetivo de cada serie al entrenar. */
export function targetReps({ repsMin, repsMax }: Range, weighted: boolean): string {
  const { min, max } = weighted ? workRange({ repsMin, repsMax }) : { min: repsMin, max: repsMax }
  return min === max ? String(min) : `${min}–${max}`
}

const workingWeight = (exercise: SessionExercise) => {
  const weights = effectiveSets(exercise).map(({ weightKg }) => weightKg)
  // En la máquina asistida, menos ayuda es más esfuerzo.
  return exercise.measure === 'assisted' ? Math.min(...weights) : Math.max(...weights)
}

const mostlyBelow = (exercise: SessionExercise, reps: number) => {
  const sets = effectiveSets(exercise)
  return sets.filter((set) => set.reps < reps).length > sets.length / 2
}

/** Todas las series de trabajo con ese peso llegan a esas repeticiones: una buena serie suelta no basta. */
const completes = (exercise: SessionExercise, sets: number, weightKg: number, reps: number) => {
  const done = effectiveSets(exercise)
  return done.length >= sets && done.every((set) => set.reps >= reps && set.weightKg === weightKg)
}

/**
 * Progresión doble con prioridad para la carga. Solo recomienda: el peso de la sesión no cambia hasta que se acepta.
 * Devuelve `null` cuando no hay nada en lo que basarse.
 */
export function suggestWeight(
  history: PastExercise[],
  plan: Range & { sets: number },
  equipment: Equipment,
  unit: WeightUnit,
): Suggestion | null {
  const last = history[0]?.exercise
  if (!last || !isWeighted(last)) return null

  const assisted = last.measure === 'assisted'
  const current = workingWeight(last)
  if (current === 0) return null
  const range = workRange(plan)
  const harder = assisted ? -1 : 1
  const amount = `${formatWeight(current, unit)}${assisted ? ' de ayuda' : ''}`
  const keep = (reason: string, detail?: string): Suggestion => ({ weightKg: current, change: 'same', reason, detail })

  const previous = history[1]?.exercise
  const reached = completes(last, plan.sets, current, range.twice)
  const again = previous !== undefined && previous.measure === last.measure && completes(previous, plan.sets, current, range.twice)

  if (completes(last, plan.sets, current, range.once) || (reached && again)) {
    if (last.repsInReserve === 0) {
      return keep(`Mantén ${amount} una sesión más.`, 'Completaste todas las series, pero al límite. Primero, que salgan con buena técnica.')
    }
    const next = moveWeight(current, harder, equipment, unit)
    if (next === current) return keep(`Ya dominas ${amount}.`)
    const target = `${formatWeight(next, unit)}${assisted ? ' de ayuda' : ''}`
    return {
      weightKg: next,
      change: 'up',
      reason: `Objetivo conseguido: puedes probar con ${target}.`,
      detail: `Ya dominas ${amount}. Al cambiar, lo normal es volver a unas ${range.min} repeticiones.`,
    }
  }
  if (reached) {
    return keep(`Mantén ${amount} una sesión más.`, `Si vuelves a hacer ${range.twice} repeticiones en todas las series, tocará subir.`)
  }

  if (previous && mostlyBelow(last, range.min) && mostlyBelow(previous, range.min)) {
    const next = moveWeight(current, -harder, equipment, unit)
    if (next !== current) {
      return {
        weightKg: next,
        change: 'down',
        reason: `Puedes probar con ${formatWeight(next, unit)}${assisted ? ' de ayuda' : ''}.`,
        detail: `Llevas dos sesiones por debajo de ${range.min} repeticiones. Así las completarás con buena técnica.`,
      }
    }
  }

  return keep(`Mantén ${amount} hasta llegar a ${range.twice} repeticiones en todas las series.`)
}

/** Aceptar una recomendación cambia solo las series que faltan por hacer. */
export function applySuggestion(
  entry: SessionExercise,
  { weightKg }: Suggestion,
  equipment: Equipment,
  unit: WeightUnit,
): Pick<SessionExercise, 'sets' | 'advice'> {
  const reps = entry.plan ? workRange(entry.plan).min : undefined
  const before = entry.sets.find(({ kind }) => kind === 'normal')?.weightKg ?? 0
  const sets = entry.sets.map((set): SetRecord => {
    if (set.done) return set
    if (set.kind === 'normal') return { ...set, weightKg, reps: reps ?? set.reps }
    return before > 0 ? { ...set, weightKg: roundWeight((set.weightKg * weightKg) / before, equipment, unit) } : set
  })
  return { sets, advice: 'accepted' }
}

import type { Goal, MuscleGroup, Pause, Session, WeekStart, WeightUnit } from '@/core/db/schema'
import { addDays, toDayKey } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { formatWeight } from '@/core/lib/units'
import { effectiveSets, exerciseHistory } from '@/features/session/domain/history'
import { comparePeriods, goalsMet, periodRecords, trainingWeeks, type Comparison } from './evolution'
import { periodOf } from './period'

export interface Highlight {
  title: string
  /** De dónde sale el dato. */
  detail: string
}

interface Data {
  sessions: Session[]
  goals: Goal[]
  pauses: Pause[]
  weekStart: WeekStart
  unit: WeightUnit
}

/** Con menos sesiones en cada lado, un porcentaje solo diría que hay pocos datos. */
const ENOUGH = 3
/** Por debajo es ruido y por encima suele ser que antes casi no se entrenaba. */
const RISE = { min: 0.03, max: 1 }
const WINDOW = 28
/** Cuántos mensajes se turnan, uno por día. */
const TURNS = 4

const isRise = (rise: number) => rise >= RISE.min && rise <= RISE.max
const percent = (rise: number) => `${Math.round(rise * 100)} %`

const areas: { muscles: MuscleGroup[]; name: string }[] = [
  { muscles: ['quads', 'hamstrings', 'adductors', 'calves', 'glutes'], name: 'piernas y glúteos' },
  { muscles: ['back'], name: 'espalda' },
  { muscles: ['chest', 'shoulders'], name: 'hombro y pecho' },
  { muscles: ['biceps', 'triceps'], name: 'brazos' },
]

/**
 * Fuerza estimada con la mejor serie: peso × (1 + repeticiones / 30), la fórmula de Epley. Así, subir de peso cuenta
 * aunque ese día se hagan menos repeticiones. Con más de 12 repeticiones deja de ser fiable y no se usa.
 */
function strength(sessions: Session[], from: string, to: string): Map<string, { muscle: MuscleGroup; value: number }> {
  const best = new Map<string, { muscle: MuscleGroup; value: number }>()
  for (const session of sessions) {
    if (!session.finishedAt || session.day < from || session.day > to) continue
    for (const entry of session.exercises) {
      const muscle = entry.primaryMuscles[0]
      if (entry.measure !== 'load' || !muscle) continue
      for (const { weightKg, reps } of effectiveSets(entry)) {
        if (weightKg <= 0 || reps < 1 || reps > 12) continue
        const value = weightKg * (1 + reps / 30)
        if (value > (best.get(entry.exerciseId)?.value ?? 0)) best.set(entry.exerciseId, { muscle, value })
      }
    }
  }
  return best
}

/** Compara los mismos ejercicios en las últimas cuatro semanas y en las cuatro anteriores. */
function strengthRises(sessions: Session[], now: Date): Highlight[] {
  const day = (back: number) => toDayKey(addDays(now, -back))
  const after = strength(sessions, day(WINDOW - 1), day(0))
  const before = strength(sessions, day(WINDOW * 2 - 1), day(WINDOW))
  return areas
    .flatMap(({ muscles, name }) => {
      const rises = [...after].flatMap(([id, { muscle, value }]) => {
        const old = before.get(id)
        return old && muscles.includes(muscle) ? [value / old.value - 1] : []
      })
      const rise = rises.reduce((total, value) => total + value, 0) / rises.length
      return rises.length >= 2 && isRise(rise) ? [{ name, rise, count: rises.length }] : []
    })
    .sort((a, b) => b.rise - a.rise)
    .map(({ name, rise, count }) => ({
      title: `¡Has mejorado un ${percent(rise)} tu fuerza en ${name}!`,
      detail: `Estimación con ${count} ejercicios, en las últimas cuatro semanas frente a las cuatro anteriores.`,
    }))
}

function weightRecords(sessions: Session[], now: Date, unit: WeightUnit): Highlight[] {
  const from = toDayKey(addDays(now, -WINDOW))
  return periodRecords(sessions, periodOf('year', now))
    .filter(({ day, kind }) => kind === 'weight' && day >= from)
    .flatMap(({ exerciseId, name, value, day }) => {
      // La marca anterior a ese día, no la de principios de año.
      const earlier = exerciseHistory(sessions, exerciseId).filter((past) => past.day < day && past.exercise.measure === 'load')
      const previous = Math.max(0, ...earlier.flatMap(({ exercise }) => effectiveSets(exercise).map(({ weightKg }) => weightKg)))
      return previous > 0 && value > previous
        ? [{ title: `¡Has superado tu marca en ${name.toLowerCase()}!`, detail: `De ${formatWeight(previous, unit)} a ${formatWeight(value, unit)}.` }]
        : []
    })
}

function monthRises({ current, previous }: Comparison): Highlight[] {
  if (current.sessions < ENOUGH || previous.sessions < ENOUGH) return []
  const same = 'Frente a los mismos días del mes pasado.'
  const rise = (key: 'volumeKg' | 'minutes') => (previous[key] > 0 ? current[key] / previous[key] - 1 : 0)
  return [
    ...(isRise(rise('volumeKg')) ? [{ title: `¡Has aumentado un ${percent(rise('volumeKg'))} tu volumen de entrenamiento este mes!`, detail: same }] : []),
    ...(isRise(rise('minutes')) ? [{ title: `¡Este mes has entrenado un ${percent(rise('minutes'))} más de tiempo que el anterior!`, detail: same }] : []),
  ]
}

/** Sin una mejora que medir, lo que ya se ha conseguido. */
function constancy({ sessions, goals, pauses, weekStart }: Data, now: Date): Highlight[] {
  const finished = sessions.filter(({ finishedAt }) => finishedAt)
  if (finished.length === 0) {
    return [{ title: 'Aquí verás cómo avanzas', detail: 'Tu primera sesión será el punto de partida.' }]
  }
  const { met } = goalsMet(trainingWeeks(periodOf('year', now), now, weekStart, { sessions, goals, pauses }))
  const month = toDayKey(now).slice(0, 7)
  const thisMonth = finished.filter(({ day }) => day.startsWith(month)).length
  return [
    ...(thisMonth > 1 ? [{ title: `Llevas ${thisMonth} sesiones este mes`, detail: 'Cada una suma, vayas al ritmo que vayas.' }] : []),
    ...(met > 1 ? [{ title: `Has cumplido tu objetivo en ${met} semanas este año`, detail: 'La constancia es lo que más se nota.' }] : []),
    { title: `Ya has registrado ${plural(finished.length, 'sesión', 'sesiones')}`, detail: 'Todo ese trabajo se queda contigo.' },
  ]
}

/** Una de cada tipo antes de repetir tipo, para que dos días seguidos no digan casi lo mismo. */
function interleave<T>(lists: T[][]): T[] {
  const longest = Math.max(0, ...lists.map(({ length }) => length))
  return Array.from({ length: longest }, (_, index) => lists.flatMap((list) => list.slice(index, index + 1))).flat()
}

/** El mensaje de hoy. Siempre sale de lo apuntado; cambia de un día a otro entre lo más relevante. */
export function highlightOf(data: Data, now: Date): Highlight {
  const { sessions, unit } = data
  const improvements = interleave([
    weightRecords(sessions, now, unit),
    strengthRises(sessions, now),
    monthRises(comparePeriods(sessions, periodOf('month', now), now)),
  ])
  const options = (improvements.length > 0 ? improvements : constancy(data, now)).slice(0, TURNS)
  const day = Math.round(Date.parse(`${toDayKey(now)}T00:00:00Z`) / 86_400_000)
  return options[day % options.length]!
}

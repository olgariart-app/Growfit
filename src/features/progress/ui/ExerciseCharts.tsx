import { useState } from 'react'
import type { WeightUnit } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { formatSets } from '@/core/lib/sets'
import { Surface } from '@/design'
import { effectiveSets, type PastExercise } from '@/features/session/domain/history'
import { bestPoint, metricsFor, metricValue, sameMeasure, type Metric } from '../domain/evolution'
import { LineChart } from './LineChart'
import { formatMetric, metricHint, metricName } from './metrics'
import css from './Evolution.module.css'

const day = (key: string) => formatDay(fromDayKey(key))

function MetricCard({ metric, points, unit }: { metric: Metric; points: PastExercise[]; unit: WeightUnit }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const measure = points[0]?.exercise.measure ?? 'load'
  const values = points.map(({ day, exercise }) => ({ day, value: metricValue(exercise, metric) }))
  const selected = Math.min(chosen ?? values.length - 1, values.length - 1)
  const current = values[selected]
  const best = bestPoint(points, metric)
  // Las repeticiones con peso dependen de cuánto se levantó: 12 con 20 kg no superan a 8 con 40.
  const showBest = best && (metric !== 'reps' || measure === 'reps')
  const name = metricName(metric, measure)
  if (!current) return null

  return (
    <Surface className={css.metric}>
      <header>
        <h3>{name}</h3>
        <p>{metricHint(metric, measure)}</p>
      </header>
      <p className={css.reading} aria-live="polite">
        <strong>{formatMetric(current.value, metric, unit)}</strong> {day(current.day)}
      </p>
      {values.length > 1 && (
        <LineChart
          points={values}
          selected={selected}
          onSelect={setChosen}
          format={(value) => (metric === 'reps' ? String(value) : formatMetric(value, metric, unit))}
          label={`${name} en ${values.length} sesiones. La lista de sesiones tiene todas las cifras.`}
        />
      )}
      {showBest && (
        <p className={css.best}>
          Mejor marca: <strong>{formatMetric(metricValue(best.exercise, metric), metric, unit)}</strong>, {day(best.day)}
        </p>
      )}
    </Surface>
  )
}

interface ExerciseChartsProps {
  /** De la más reciente a la más antigua. */
  history: PastExercise[]
  unit: WeightUnit
}

/** Cada medida en su propia gráfica: peso, repeticiones y volumen no comparten escala. */
export function ExerciseCharts({ history, unit }: ExerciseChartsProps) {
  const points = sameMeasure(history).reverse()
  const measure = points[0]?.exercise.measure
  if (!measure) return null
  return (
    <div className={css.metrics}>
      {points.length === 1 && <p className={css.note}>Con la próxima sesión empezará la gráfica.</p>}
      {metricsFor(measure, points).map((metric) => (
        <MetricCard key={metric} metric={metric} points={points} unit={unit} />
      ))}
    </div>
  )
}

export function ExerciseSessions({ history, unit }: ExerciseChartsProps) {
  return (
    <ul className={css.sessions}>
      {history.map((past) => (
        <li key={past.exercise.id}>
          <span>{day(past.day)}</span>
          <strong>{formatSets(effectiveSets(past.exercise), past.exercise.measure, unit)}</strong>
        </li>
      ))}
    </ul>
  )
}

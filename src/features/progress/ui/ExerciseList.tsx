import { ArrowUp, CaretRight } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { WeightUnit } from '@/core/db/schema'
import { formatSets } from '@/core/lib/sets'
import { Surface, cx } from '@/design'
import { effectiveSets } from '@/features/session/domain/history'
import { metricsFor, metricValue, type ExerciseEvolution } from '../domain/evolution'
import { changeText } from './metrics'
import { Sparkline } from './Sparkline'
import css from './Evolution.module.css'

function summary(evolutions: ExerciseEvolution[]) {
  const comparable = evolutions.filter(({ change }) => change)
  const better = comparable.filter(({ change }) => change?.better).length
  if (evolutions.length === 0) return 'Aquí verás cada ejercicio que hagas en este periodo.'
  if (comparable.length === 0) return 'Cuando repitas un ejercicio, aquí verás cuánto cambia.'
  return `Has mejorado en ${better} de ${comparable.length}. Se compara la última vez con la de antes de empezar el periodo.`
}

export function ExerciseList({ evolutions, unit }: { evolutions: ExerciseEvolution[]; unit: WeightUnit }) {
  return (
    <Surface className={css.card}>
      <h2>Tus ejercicios</h2>
      <p className={css.note}>{summary(evolutions)}</p>
      <ul className={css.exercises}>
        {evolutions.map(({ exerciseId, name, measure, points, change }) => {
          const metric = change && change.kind !== 'none' ? change.kind : (metricsFor(measure, points)[0] ?? 'weight')
          const latest = points.at(-1)?.exercise
          return (
            <li key={exerciseId}>
              <Link to={`/progreso/${exerciseId}`}>
                <span className={css.exerciseName}>
                  <strong>{name}</strong>
                  {latest && <small>{formatSets(effectiveSets(latest), measure, unit)}</small>}
                  <span className={cx(css.change, change?.better && css.better)}>
                    {change?.better && <ArrowUp size={14} weight="bold" aria-hidden="true" />}
                    {change ? changeText(change, measure, unit) : 'Primera vez'}
                  </span>
                </span>
                <Sparkline points={points.map(({ day, exercise }) => ({ day, value: metricValue(exercise, metric) }))} />
                <CaretRight size={16} weight="bold" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </Surface>
  )
}

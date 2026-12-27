import { CaretRight } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { BodyWeight, WeightUnit } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { formatWeight } from '@/core/lib/units'
import { Surface } from '@/design'
import type { Period } from '@/features/progress/domain/period'
import { weightTrend } from '../domain/weight'
import { WeightChart } from './WeightChart'
import css from './Weight.module.css'

interface WeightCardProps {
  entries: BodyWeight[]
  period: Period
  unit: WeightUnit
}

/** El cambio se dice sin valorarlo: subir o bajar no es bueno ni malo por sí mismo. */
function changeText(changeKg: number, from: BodyWeight, unit: WeightUnit) {
  const since = `desde el ${formatDay(fromDayKey(from.day))}`
  if (formatWeight(Math.abs(changeKg), unit) === formatWeight(0, unit)) return `Igual ${since}.`
  return `${formatWeight(Math.abs(changeKg), unit)} ${changeKg > 0 ? 'más' : 'menos'} ${since}.`
}

export function WeightCard({ entries, period, unit }: WeightCardProps) {
  const trend = weightTrend(entries, period)
  const first = trend?.points[0]
  return (
    <Surface className={css.card}>
      <h2>Peso corporal</h2>
      <p className={css.note}>
        {trend && first && trend.changeKg !== null
          ? changeText(trend.changeKg, first, unit)
          : trend
            ? 'Con otro registro verás la evolución.'
            : entries.length > 0
              ? 'No hay registros en este periodo.'
              : 'Apúntalo en Perfil, en «Datos corporales». Uno por semana basta para ver la tendencia.'}
      </p>
      {trend && <WeightChart points={trend.points} unit={unit} />}
      <Link to="/progreso/peso" className={css.link}>
        Historial, grasa corporal e índices
        <CaretRight size={14} weight="bold" aria-hidden="true" />
      </Link>
    </Surface>
  )
}

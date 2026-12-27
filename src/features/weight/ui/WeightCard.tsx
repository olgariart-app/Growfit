import { CaretRight, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { BodyWeight, WeightUnit } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { formatWeight } from '@/core/lib/units'
import { Button, Surface } from '@/design'
import type { Period } from '@/features/progress/domain/period'
import { weightTrend } from '../domain/weight'
import { WeightChart } from './WeightChart'
import { WeightSheet } from './WeightSheet'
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
  const [adding, setAdding] = useState(false)
  const trend = weightTrend(entries, period)
  const first = trend?.points[0]
  return (
    <Surface className={css.card}>
      <header>
        <h2>Peso corporal</h2>
        <Button size="compact" variant="soft" icon={<Plus size={18} weight="bold" />} onClick={() => setAdding(true)}>
          Apuntar
        </Button>
      </header>
      <p className={css.note}>
        {trend && first && trend.changeKg !== null
          ? changeText(trend.changeKg, first, unit)
          : trend
            ? 'Con otro registro verás la evolución.'
            : entries.length > 0
              ? 'No hay registros en este periodo.'
              : 'Un registro por semana, a la misma hora, basta para ver la tendencia.'}
      </p>
      {trend && <WeightChart points={trend.points} unit={unit} />}
      {entries.length > 0 && (
        <Link to="/progreso/peso" className={css.link}>
          Ver todos los registros
          <CaretRight size={14} weight="bold" aria-hidden="true" />
        </Link>
      )}
      <WeightSheet open={adding} entries={entries} unit={unit} onClose={() => setAdding(false)} />
    </Surface>
  )
}

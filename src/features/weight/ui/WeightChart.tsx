import { useState } from 'react'
import type { BodyWeight, WeightUnit } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { formatWeight } from '@/core/lib/units'
import { LineChart } from '@/features/progress/ui/LineChart'
import css from './Weight.module.css'

/** El último peso y su gráfica. Al tocar un punto se lee el de ese día. */
export function WeightChart({ points, unit }: { points: BodyWeight[]; unit: WeightUnit }) {
  const [day, setDay] = useState<string | null>(null)
  const found = points.findIndex((point) => point.day === day)
  const selected = found < 0 ? points.length - 1 : found
  const current = points[selected]
  if (!current) return null
  return (
    <>
      <p className={css.reading} aria-live="polite">
        <strong>{formatWeight(current.weightKg, unit)}</strong> {formatDay(fromDayKey(current.day))}
      </p>
      {points.length > 1 && (
        <LineChart
          points={points.map((point) => ({ day: point.day, value: point.weightKg }))}
          selected={selected}
          onSelect={(index) => setDay(points[index]?.day ?? null)}
          format={(value) => formatWeight(value, unit)}
          label={`Peso corporal en ${points.length} registros`}
        />
      )}
    </>
  )
}

import type { BodyProfile, BodyWeight, Measurement, WeightUnit } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { decimal, whole } from '@/core/lib/labels'
import { formatCm, formatWeight, toUnit } from '@/core/lib/units'
import { Surface } from '@/design'
import { LineChart } from '@/features/progress/ui/LineChart'
import { useState } from 'react'
import { BMI_REFERENCE, bmi, composition, referenceWeights } from '../domain/composition'
import { RecentList } from './RecentList'
import css from './Weight.module.css'

interface BodyIndexesProps {
  body: BodyProfile
  /** De la más antigua a la más reciente. */
  entries: BodyWeight[]
  unit: WeightUnit
}

export function MassIndexCard({ body: { heightCm }, entries, unit }: BodyIndexesProps) {
  const weight = entries.at(-1)
  const [low, high] = referenceWeights(heightCm ?? 0)
  return (
    <Surface className={css.card}>
      <h2>Índice de masa corporal</h2>
      {heightCm && weight ? (
        <>
          <dl className={css.figures}>
            <div>
              <dt>Tu índice</dt>
              <dd>{decimal.format(bmi(weight.weightKg, heightCm))}</dd>
            </div>
            <div>
              <dt>Referencia</dt>
              <dd>
                {decimal.format(BMI_REFERENCE.from)} a {BMI_REFERENCE.to}
              </dd>
            </div>
          </dl>
          <p className={css.note}>
            Con {formatCm(heightCm)} de altura, la referencia va de {whole.format(toUnit(low, unit))} a {whole.format(toUnit(high, unit))}{' '}
            {unit}. Es para mayores de 20 años.
          </p>
          <p className={css.note}>Solo compara peso y altura: no distingue músculo de grasa. Si tienes mucho músculo, sale más alto.</p>
        </>
      ) : (
        <p className={css.note}>Se calcula con tu peso y tu altura.</p>
      )}
    </Surface>
  )
}

const percent = (value: number) => `${decimal.format(value)} %`

/** El último porcentaje, su gráfica y, con peso, la masa magra. Son estimaciones: se dicen sin valorarlas. */
export function CompositionCard({ body, entries, unit, measurements }: BodyIndexesProps & { measurements: Measurement[] }) {
  const [day, setDay] = useState<string | null>(null)
  const results = measurements.flatMap((tape) => {
    const result = composition(body, tape, entries)
    return result ? [{ ...result, day: tape.day }] : []
  })
  const found = results.findIndex((result) => result.day === day)
  const selected = found < 0 ? results.length - 1 : found
  const current = results[selected]
  return (
    <Surface className={css.card}>
      <h2>Grasa y masa magra</h2>
      {current ? (
        <>
          <dl className={css.figures}>
            <div>
              <dt>Grasa estimada</dt>
              <dd>{percent(current.fat)}</dd>
            </div>
            {current.leanKg !== null && (
              <div>
                <dt>Masa magra</dt>
                <dd>
                  {decimal.format(toUnit(current.leanKg, unit))} <small>{unit}</small>
                </dd>
              </div>
            )}
            {current.leanIndex !== null && (
              <div>
                <dt>Índice de masa magra</dt>
                <dd>
                  {decimal.format(current.leanIndex)} <small>kg/m²</small>
                </dd>
              </div>
            )}
          </dl>
          {results.length > 1 && (
            <LineChart
              points={results.map((result) => ({ day: result.day, value: result.fat }))}
              selected={selected}
              onSelect={(index) => setDay(results[index]?.day ?? null)}
              format={percent}
              label={`Grasa estimada en ${results.length} registros`}
            />
          )}
          <p className={css.note}>
            Con tus medidas del {formatDay(fromDayKey(current.day))}. Es una estimación: puede variar 3 o 4 puntos, o más, respecto a una
            prueba médica. Fíjate en la tendencia.
          </p>
          <p className={css.note}>La masa magra es todo lo que no es grasa: músculo, huesos, órganos y agua.</p>
        </>
      ) : (
        <p className={css.note}>Se estima con tu altura y una cinta métrica: cuello, cintura y, según la fórmula, cadera.</p>
      )}
    </Surface>
  )
}

/** Todo lo registrado, de lo más reciente a lo más antiguo. Se corrige en Perfil. */
export function BodyHistory({ body, entries, unit, measurements }: BodyIndexesProps & { measurements: Measurement[] }) {
  return (
    <>
      <RecentList
        title="Peso"
        rows={entries.toReversed().map(({ day, weightKg }) => ({ id: day, label: formatWeight(weightKg, unit), detail: formatDay(fromDayKey(day)) }))}
      />
      <RecentList
        title="Medidas"
        rows={measurements.toReversed().map((entry) => {
          const past = composition(body, entry, entries)
          return {
            id: entry.day,
            label: past ? `${percent(past.fat)} de grasa` : 'Sin resultado',
            detail: `${formatDay(fromDayKey(entry.day))}. Cintura, ${formatCm(entry.waistCm)}`,
          }
        })}
      />
    </>
  )
}

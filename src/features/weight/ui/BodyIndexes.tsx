import { useState } from 'react'
import type { BodyProfile, BodyWeight, Measurement, WeightUnit } from '@/core/db/schema'
import { useBody } from '@/core/db/settings'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { decimal, whole } from '@/core/lib/labels'
import { formatCm, toUnit } from '@/core/lib/units'
import { Button, ListGroup, ListRow, Surface } from '@/design'
import { useMeasurements } from '../data'
import { BMI_REFERENCE, bmi, composition, referenceWeights } from '../domain/composition'
import { HeightSheet } from './HeightSheet'
import { MeasurementSheet } from './MeasurementSheet'
import css from './Weight.module.css'

interface BodyIndexesProps {
  /** De la más antigua a la más reciente. */
  entries: BodyWeight[]
  unit: WeightUnit
}

function MassIndexCard({ body: { heightCm }, entries, unit }: BodyIndexesProps & { body: BodyProfile }) {
  const [editing, setEditing] = useState(false)
  const weight = entries.at(-1)
  const [low, high] = referenceWeights(heightCm ?? 0)
  return (
    <Surface className={css.card}>
      <header>
        <h2>Índice de masa corporal</h2>
        {heightCm && (
          <Button size="compact" variant="soft" onClick={() => setEditing(true)}>
            {formatCm(heightCm)}
          </Button>
        )}
      </header>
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
            Con tu altura, la referencia va de {whole.format(toUnit(low, unit))} a {whole.format(toUnit(high, unit))} {unit}. Es para
            mayores de 20 años.
          </p>
          <p className={css.note}>Solo compara peso y altura: no distingue músculo de grasa. Si tienes mucho músculo, sale más alto.</p>
        </>
      ) : (
        <p className={css.note}>
          {heightCm ? 'Apunta tu peso para calcularlo.' : 'Se calcula con tu peso y tu altura. La altura se guarda también en tu perfil.'}
        </p>
      )}
      {!heightCm && (
        <Button block variant="soft" onClick={() => setEditing(true)}>
          Añadir altura
        </Button>
      )}
      <HeightSheet open={editing} heightCm={heightCm} onClose={() => setEditing(false)} />
    </Surface>
  )
}

const percent = (value: number) => `${decimal.format(value)} %`

function CompositionCard({ body, entries, unit, measurements }: BodyIndexesProps & { body: BodyProfile; measurements: Measurement[] }) {
  const [sheet, setSheet] = useState<{ editing?: Measurement } | null>(null)
  const latest = measurements.at(-1)
  const result = latest && composition(body, latest, entries)
  return (
    <>
      <Surface className={css.card}>
        <h2>Grasa y masa magra</h2>
        {latest && result ? (
          <>
            <dl className={css.figures}>
              <div>
                <dt>Grasa estimada</dt>
                <dd>{percent(result.fat)}</dd>
              </div>
              {result.leanKg !== null && (
                <div>
                  <dt>Masa magra</dt>
                  <dd>
                    {decimal.format(toUnit(result.leanKg, unit))} <small>{unit}</small>
                  </dd>
                </div>
              )}
              {result.leanIndex !== null && (
                <div>
                  <dt>Índice de masa magra</dt>
                  <dd>
                    {decimal.format(result.leanIndex)} <small>kg/m²</small>
                  </dd>
                </div>
              )}
            </dl>
            <p className={css.note}>
              Con tus medidas del {formatDay(fromDayKey(latest.day))}. Es una estimación: puede variar 3 o 4 puntos, o más, respecto a una
              prueba médica. Fíjate en la tendencia.
            </p>
            <p className={css.note}>La masa magra es todo lo que no es grasa: músculo, huesos, órganos y agua.</p>
          </>
        ) : (
          <p className={css.note}>
            {latest
              ? 'Falta algún dato para calcularlo. Revisa tu altura y tus últimas medidas.'
              : 'Se estiman con una cinta métrica: cuello, cintura y, según la fórmula, cadera.'}
          </p>
        )}
        <Button block variant="soft" onClick={() => setSheet({})}>
          Apuntar medidas
        </Button>
      </Surface>
      {measurements.length > 0 && (
        <ListGroup title="Medidas apuntadas">
          {measurements.toReversed().map((entry) => {
            const past = composition(body, entry, entries)
            return (
              <ListRow
                key={entry.day}
                label={past ? `${percent(past.fat)} de grasa` : 'Sin resultado'}
                detail={`${formatDay(fromDayKey(entry.day))}. Cintura, ${formatCm(entry.waistCm)}`}
                onClick={() => setSheet({ editing: entry })}
              />
            )
          })}
        </ListGroup>
      )}
      <MeasurementSheet
        open={sheet !== null}
        body={body}
        entries={measurements}
        editing={sheet?.editing}
        onClose={() => setSheet(null)}
      />
    </>
  )
}

/** Lo que se puede calcular con la altura. Son datos orientativos: se dicen sin valorarlos. */
export function BodyIndexes(props: BodyIndexesProps) {
  const body = useBody()
  const measurements = useMeasurements()
  if (!body || !measurements) return null
  return (
    <>
      <MassIndexCard {...props} body={body} />
      <CompositionCard {...props} body={body} measurements={measurements} />
    </>
  )
}

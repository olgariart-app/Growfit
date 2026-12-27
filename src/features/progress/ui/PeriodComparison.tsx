import type { WeightUnit } from '@/core/db/schema'
import { decimal, formatVolume, splitDuration, whole } from '@/core/lib/labels'
import { Surface } from '@/design'
import type { Comparison, Totals } from '../domain/evolution'
import css from './Progress.module.css'

const month = new Intl.DateTimeFormat('es-ES', { month: 'long' })
const dayAndMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' })

function previousName({ previousPeriod: { kind, start } }: Comparison) {
  return kind === 'year' ? String(start.getFullYear()) : month.format(start)
}

function coverage(comparison: Comparison) {
  const { until, previousPeriod } = comparison
  if (!until) return null
  if (previousPeriod.kind === 'year') return `Hasta el ${dayAndMonth.format(until)} de cada año.`
  return `De ${previousName(comparison)} solo cuentan los días hasta el ${until.getDate()}, para comparar lo mismo.`
}

export function PeriodComparison({ comparison, unit }: { comparison: Comparison; unit: WeightUnit }) {
  const { current, previous } = comparison
  const name = previousName(comparison)
  const minutes = (value: number) => splitDuration(value).join(' ')
  const rows: { label: string; key: keyof Totals; format: (value: number) => string }[] = [
    { label: 'Sesiones', key: 'sessions', format: whole.format },
    { label: 'Series', key: 'sets', format: whole.format },
    { label: 'Repeticiones', key: 'reps', format: whole.format },
    { label: `Volumen (${unit})`, key: 'volumeKg', format: (value) => formatVolume(value, unit) },
    { label: 'Tiempo', key: 'minutes', format: minutes },
  ]
  const change = (now: number, before: number) => {
    if (now === before) return 'igual'
    if (before === 0) return 'nuevo'
    // «+529 %» cuesta de leer: a partir del triple se dice cuántas veces más.
    if (now / before >= 3) return `×${decimal.format(now / before)}`
    const percent = Math.round((now / before - 1) * 100)
    return percent === 0 ? 'igual' : `${percent > 0 ? '+' : '−'}${Math.abs(percent)} %`
  }

  return (
    <Surface className={css.card}>
      <h2 className={css.cardTitle}>Frente a {name}</h2>
      {previous.sessions === 0 ? (
        <p className={css.hint}>
          {comparison.until ? `En los mismos días de ${name} no hay sesiones con las que comparar.` : `En ${name} no hay sesiones con las que comparar.`}
        </p>
      ) : (
        <>
          {comparison.until && <p className={css.hint}>{coverage(comparison)}</p>}
          <table className={css.comparison}>
            <thead>
              <tr>
                <td />
                <th scope="col">Antes</th>
                <th scope="col">Ahora</th>
                <th scope="col">Cambio</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, key, format }) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  <td>{format(previous[key])}</td>
                  <td className={css.now}>{format(current[key])}</td>
                  <td>{change(current[key], previous[key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Surface>
  )
}

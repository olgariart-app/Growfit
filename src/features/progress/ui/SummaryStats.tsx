import type { WeightUnit } from '@/core/db/schema'
import { Surface } from '@/design'
import type { Summary } from '../domain/stats'
import css from './Progress.module.css'

const whole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
const LB_PER_KG = 2.20462262

function duration(minutes: number): [string, string] {
  if (minutes < 60) return [whole.format(minutes), 'min']
  return [decimal.format(minutes / 60), 'h']
}

export function SummaryStats({ summary, unit }: { summary: Summary; unit: WeightUnit }) {
  const [time, timeUnit] = duration(summary.minutes)
  const volume = unit === 'kg' ? summary.volumeKg : summary.volumeKg * LB_PER_KG

  return (
    <Surface className={css.stats}>
      <dl>
        <div className={css.mainStat}>
          <dt>Sesiones</dt>
          <dd>{whole.format(summary.sessions)}</dd>
        </div>
        <div>
          <dt>Por semana</dt>
          <dd>{decimal.format(summary.sessionsPerWeek)}</dd>
        </div>
        <div>
          <dt>Tiempo</dt>
          <dd>
            {time} <small>{timeUnit}</small>
          </dd>
        </div>
        <div>
          <dt>Volumen</dt>
          <dd>
            {whole.format(volume)} <small>{unit}</small>
          </dd>
        </div>
      </dl>
    </Surface>
  )
}

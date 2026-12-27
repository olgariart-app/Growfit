import type { WeightUnit } from '@/core/db/schema'
import { Surface } from '@/design'
import { decimal, formatVolume, splitDuration, whole } from '@/core/lib/labels'
import type { Summary } from '../domain/stats'
import css from './Progress.module.css'

export function SummaryStats({ summary, unit }: { summary: Summary; unit: WeightUnit }) {
  const [time, timeUnit] = splitDuration(summary.minutes)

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
            {formatVolume(summary.volumeKg, unit)} <small>{unit}</small>
          </dd>
        </div>
      </dl>
    </Surface>
  )
}

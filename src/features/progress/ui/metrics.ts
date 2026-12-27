import type { Measure, WeightUnit } from '@/core/db/schema'
import { formatClock } from '@/core/lib/dates'
import { formatVolume, plural } from '@/core/lib/labels'
import { formatDistance } from '@/core/lib/sets'
import { formatWeight } from '@/core/lib/units'
import type { Change, Metric } from '../domain/evolution'

export function metricName(metric: Metric, measure: Measure): string {
  switch (metric) {
    case 'weight':
      return measure === 'assisted' ? 'Ayuda' : 'Peso'
    case 'reps':
      return 'Repeticiones'
    case 'volume':
      return 'Volumen'
    case 'time':
      return 'Tiempo'
    case 'distance':
      return 'Distancia'
  }
}

export function metricHint(metric: Metric, measure: Measure): string {
  switch (metric) {
    case 'weight':
      return measure === 'assisted' ? 'La más baja de cada sesión. Cuanta menos, mejor.' : 'El más alto de cada sesión.'
    case 'reps':
      if (measure === 'reps') return 'Las de tu mejor serie.'
      return measure === 'assisted' ? 'Las de tu mejor serie con la ayuda más baja.' : 'Las de tu mejor serie con el peso más alto.'
    case 'volume':
      return 'Peso por repeticiones, sumando todas las series.'
    case 'time':
      return measure === 'cardio' ? 'El total de cada sesión.' : 'El de tu serie más larga.'
    case 'distance':
      return 'El total de cada sesión.'
  }
}

export function formatMetric(value: number, metric: Metric, unit: WeightUnit): string {
  switch (metric) {
    case 'weight':
      return formatWeight(value, unit)
    case 'reps':
      return plural(value, 'repetición', 'repeticiones')
    case 'volume':
      return `${formatVolume(value, unit)} ${unit}`
    case 'time':
      return formatClock(value)
    case 'distance':
      return formatDistance(value)
  }
}

export function changeText({ kind, amount }: Change, measure: Measure, unit: WeightUnit): string {
  if (kind === 'none') return 'Igual'
  const text = kind === 'reps' ? plural(Math.abs(amount), 'rep', 'reps') : formatMetric(Math.abs(amount), kind, unit)
  if (measure === 'assisted' && kind === 'weight') return `${text} ${amount < 0 ? 'menos' : 'más'} de ayuda`
  return `${amount > 0 ? '+' : '−'}${text}`
}

import { toDayKey } from '@/core/lib/dates'

export type PeriodKind = 'month' | 'year'

export interface Period {
  kind: PeriodKind
  /** Primer día del mes o del año. */
  start: Date
}

export const periodOf = (kind: PeriodKind, date: Date): Period => ({
  kind,
  start: new Date(date.getFullYear(), kind === 'month' ? date.getMonth() : 0, 1),
})

export function shiftPeriod({ kind, start }: Period, steps: number): Period {
  const months = kind === 'month' ? steps : steps * 12
  return { kind, start: new Date(start.getFullYear(), start.getMonth() + months, 1) }
}

/** Primer y último día del periodo, ambos incluidos. */
export function periodRange(period: Period): { from: string; to: string } {
  const next = shiftPeriod(period, 1).start
  return {
    from: toDayKey(period.start),
    to: toDayKey(new Date(next.getFullYear(), next.getMonth(), 0)),
  }
}

export const isCurrentPeriod = (period: Period, now: Date) =>
  period.start.getTime() === periodOf(period.kind, now).start.getTime()

const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })

export function periodLabel({ kind, start }: Period): string {
  if (kind === 'year') return String(start.getFullYear())
  const text = monthName.format(start).replace(' de ', ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** «2026-12» o «2026», para guardar el periodo en la dirección y volver a él desde un ejercicio. */
export const periodKey = ({ kind, start }: Period) => toDayKey(start).slice(0, kind === 'month' ? 7 : 4)

export function periodFromKey(key: string | null): Period | null {
  const [, year, month] = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/.exec(key ?? '') ?? []
  if (!year) return null
  return periodOf(month ? 'month' : 'year', new Date(Number(year), Number(month ?? 1) - 1, 1))
}

import type { WeekStart } from '@/core/db/schema'

/** Fecha local en formato AAAA-MM-DD. No usa toISOString(), que cambia de día según la zona horaria. */
export function toDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function startOfWeek(date: Date, weekStart: WeekStart): Date {
  const first = weekStart === 'monday' ? 1 : 0
  const offset = (date.getDay() - first + 7) % 7
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset)
}

export function weekDays(date: Date, weekStart: WeekStart): Date[] {
  const start = startOfWeek(date, weekStart)
  return Array.from(
    { length: 7 },
    (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index),
  )
}

const longDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
const time = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'narrow' })

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const formatLongDate = (date: Date) => capitalize(longDate.format(date))
export const formatDateTime = (date: Date) => `${shortDate.format(date)}, ${time.format(date)}`
export const formatWeekday = (date: Date) => weekday.format(date)

export function greeting(date: Date): string {
  const hour = date.getHours()
  if (hour >= 6 && hour < 14) return 'Buenos días'
  if (hour >= 14 && hour < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

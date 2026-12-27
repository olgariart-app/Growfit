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

/** Convierte AAAA-MM-DD en una fecha local. */
export function fromDayKey(key: string): Date {
  const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

const mediumDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
/** «el lunes, 4 de enero» dentro de una frase. */
export const formatDayInText = (date: Date) => mediumDate.format(date)

const compactDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const compactDateWithYear = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
/** «4 dic», o «4 dic 2025» si no es de este año. */
export const formatDay = (date: Date, now = new Date()) =>
  (date.getFullYear() === now.getFullYear() ? compactDate : compactDateWithYear).format(date)

/** «hoy», «ayer» o «hace 5 días». */
export function daysAgo(key: string, now: Date): string {
  const days = Math.round((Date.parse(`${toDayKey(now)}T00:00:00Z`) - Date.parse(`${key}T00:00:00Z`)) / 86_400_000)
  if (days <= 0) return 'hoy'
  return days === 1 ? 'ayer' : `hace ${days} días`
}

/** 95 → «1:35» */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(total / 60)
  const rest = String(total % 60).padStart(2, '0')
  if (minutes < 60) return `${minutes}:${rest}`
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${rest}`
}

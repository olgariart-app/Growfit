import type { jsPDF } from 'jspdf'
import type { Palette, Profile, Session, WeekStart, WeightUnit } from '@/core/db/schema'
import { formatWeekday, startOfWeek, toDayKey, weekDays } from '@/core/lib/dates'
import { decimal, formatVolume, muscleNames, splitDuration, whole } from '@/core/lib/labels'
import { formatMeters } from '@/features/activities/domain/activities'
import { periodLabel, type Period } from '@/features/progress/domain/period'
import { sessionMinutes, sessionSets } from '@/features/session/domain/session'
import { sessionsByMonth, sessionsIn, summarize, weeklySets } from '@/features/progress/domain/stats'
import { reportColors, type Color } from './colors'

export interface ReportInput {
  period: Period
  now: Date
  sessions: Session[]
  profile: Profile
  unit: WeightUnit
  weekStart: WeekStart
  palette: Palette
}

const WHITE: Color = [255, 255, 255]

// A4 en milímetros
const PAGE = { width: 210, height: 297, margin: 18 }
const CONTENT = PAGE.width - PAGE.margin * 2
const RIGHT = PAGE.width - PAGE.margin
const BOTTOM = PAGE.height - 20

const monthInitial = new Intl.DateTimeFormat('es-ES', { month: 'narrow' })
const rowDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

/** Dibuja el informe sobre un documento A4 con las fuentes «Hanken» normal y negrita ya cargadas. */
export function buildReport(doc: jsPDF, input: ReportInput): jsPDF {
  const { period, now, profile, unit, weekStart, palette } = input
  const { ink: INK, soft: SOFT, faint: FAINT, track: TRACK, mark: MARK, pastel: PASTEL } = reportColors[palette]
  const sessions = sessionsIn(input.sessions, period).sort((a, b) => a.startedAt.localeCompare(b.startedAt))

  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color: Color = INK,
    { bold = false, align = 'left' as 'left' | 'center' | 'right' } = {},
  ) => {
    doc.setFont('Hanken', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color)
    doc.text(value, x, y, { align })
  }
  const box = (x: number, y: number, width: number, height: number, radius: number, color: Color) =>
    doc.setFillColor(...color).roundedRect(x, y, width, height, radius, radius, 'F')
  const fit = (value: string, width: number): string => {
    if (doc.getTextWidth(value) <= width) return value
    let short = value
    while (short && doc.getTextWidth(`${short}…`) > width) short = short.slice(0, -1)
    return `${short.trimEnd()}…`
  }

  // Cabecera
  const summary = summarize(input.sessions, period, now)
  const [time, timeUnit] = splitDuration(summary.minutes)
  box(PAGE.margin, 16, CONTENT, 66, 7, INK)
  text('Growfit', PAGE.margin + 9, 28, 11, PASTEL, { bold: true })
  doc.setFont('Hanken', 'normal').setFontSize(10)
  const person = [profile.name, profile.username && `@${profile.username}`].filter(Boolean).join('  ')
  text(fit(person, 100), RIGHT - 9, 28, 10, WHITE, { align: 'right' })
  text(periodLabel(period), PAGE.margin + 9, 45, 25, WHITE, { bold: true })
  const stats: [string, string][] = [
    ['Sesiones', whole.format(summary.sessions)],
    ['Por semana', decimal.format(summary.sessionsPerWeek)],
    ['Tiempo', `${time} ${timeUnit}`],
    ['Volumen', `${formatVolume(summary.volumeKg, unit)} ${unit}`],
  ]
  stats.forEach(([label, value], index) => {
    const x = PAGE.margin + 9 + index * 41
    text(label, x, 61, 8.5, TRACK)
    text(value, x, 70, 15, index === 0 ? PASTEL : WHITE, { bold: true })
  })

  // Actividad (izquierda) y músculos (derecha)
  const top = 98
  const columnWidth = 82
  const muscleX = RIGHT - columnWidth
  if (period.kind === 'month') {
    text('Calendario', PAGE.margin, top, 12.5, INK, { bold: true })
    const cell = columnWidth / 7
    weekDays(period.start, weekStart).forEach((day, index) =>
      text(formatWeekday(day), PAGE.margin + cell * (index + 0.5), top + 9, 8, SOFT, { align: 'center' }),
    )
    const trained = new Set(sessions.map(({ day }) => day))
    const offset = Math.round((period.start.getTime() - startOfWeek(period.start, weekStart).getTime()) / 86_400_000)
    const days = new Date(period.start.getFullYear(), period.start.getMonth() + 1, 0).getDate()
    for (let number = 1; number <= days; number++) {
      const slot = offset + number - 1
      const x = PAGE.margin + (slot % 7) * cell
      const y = top + 12.5 + Math.floor(slot / 7) * 10
      const done = trained.has(toDayKey(new Date(period.start.getFullYear(), period.start.getMonth(), number)))
      if (done) box(x + 1, y, cell - 2, 8.6, 2.4, PASTEL)
      text(String(number), x + cell / 2, y + 5.8, 9.5, INK, { bold: done, align: 'center' })
    }
  } else {
    text('Sesiones por mes', PAGE.margin, top, 12.5, INK, { bold: true })
    const months = sessionsByMonth(sessions, period.start.getFullYear())
    const max = Math.max(...months, 1)
    const step = columnWidth / 12
    const base = top + 66
    months.forEach((count, index) => {
      const center = PAGE.margin + step * (index + 0.5)
      const height = (count / max) * 48
      if (count > 0) {
        box(center - 1.9, base - height, 3.8, height, 1, MARK)
        text(String(count), center, base - height - 1.8, 8, INK, { bold: true, align: 'center' })
      }
      text(monthInitial.format(new Date(2026, index, 1)), center, base + 5, 8, SOFT, { align: 'center' })
    })
    doc.setDrawColor(...TRACK).setLineWidth(0.3).line(PAGE.margin, base, PAGE.margin + columnWidth, base)
  }

  text('Series por semana y músculo', muscleX, top, 12.5, INK, { bold: true })
  const shares = weeklySets(sessions, summary.weeks)
  const maxSets = Math.max(...shares.map(({ sets }) => sets), 1)
  const muscleStep = Math.min(7.8, 64 / shares.length)
  shares.forEach(({ muscle, sets }, index) => {
    const y = top + 11 + index * muscleStep
    text(muscleNames[muscle], muscleX, y, 9.5)
    box(muscleX + 24, y - 2.7, 46, 3, 1, TRACK)
    if (sets > 0) box(muscleX + 24, y - 2.7, Math.max(2, (sets / maxSets) * 46), 3, 1, MARK)
    text(decimal.format(sets), RIGHT, y, 9.5, INK, { bold: true, align: 'right' })
  })

  // Sesiones, con tantas páginas como hagan falta
  let y = 184
  const tableHeader = (title: string) => {
    text(title, PAGE.margin, y, 12.5, INK, { bold: true })
    y += 8
    text('Día', PAGE.margin, y, 8.5, SOFT)
    text('Entrenamiento', PAGE.margin + 34, y, 8.5, SOFT)
    text('Duración', RIGHT - 32, y, 8.5, SOFT, { align: 'right' })
    text('Series o distancia', RIGHT, y, 8.5, SOFT, { align: 'right' })
    y += 2.5
  }
  tableHeader('Sesiones')
  for (const session of sessions) {
    if (y + 8 > BOTTOM) {
      doc.addPage()
      y = 26
      tableHeader('Sesiones (continuación)')
    }
    doc.setDrawColor(...TRACK).setLineWidth(0.25).line(PAGE.margin, y, RIGHT, y)
    y += 5.6
    const { activity } = session
    const work = activity ? (activity.meters ? formatMeters(activity.meters, activity.kind) : '') : String(sessionSets(session))
    const [year = 0, month = 1, day = 1] = session.day.split('-').map(Number)
    text(rowDate.format(new Date(year, month - 1, day)), PAGE.margin, y, 9.5, SOFT)
    doc.setFont('Hanken', 'bold').setFontSize(9.5)
    text(fit(session.title, 78), PAGE.margin + 34, y, 9.5, INK, { bold: true })
    text(`${sessionMinutes(session)} min`, RIGHT - 32, y, 9.5, INK, { align: 'right' })
    text(work, RIGHT, y, 9.5, INK, { align: 'right' })
    y += 2.4
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    text(`Creado el ${fullDate.format(now)}${sessions.some(({ example }) => example) ? '. Incluye datos de ejemplo' : ''}`, PAGE.margin, PAGE.height - 11, 8, FAINT)
    text(`${page} de ${pages}`, RIGHT, PAGE.height - 11, 8, FAINT, { align: 'right' })
  }

  doc.setProperties({ title: `Growfit: ${periodLabel(period)}`, creator: 'Growfit' })
  return doc
}

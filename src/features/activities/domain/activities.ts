import type { ActivityKind, ActivityLog, ActivityPlan, Session, Tint } from '@/core/db/schema'
import { decimal, whole } from '@/core/lib/labels'

export interface ActivityType {
  name: string
  tint: Tint
  /** Unidad en la que se apunta la distancia. Sin ella, no se pregunta. */
  distance?: 'm' | 'km'
  ascent?: boolean
  /** Duración de partida, solo para no empezar en cero. */
  minutes: number
}

export const activities: Record<ActivityKind, ActivityType> = {
  swimming: { name: 'Natación', tint: 'blue', distance: 'm', minutes: 45 },
  hiking: { name: 'Senderismo', tint: 'green', distance: 'km', ascent: true, minutes: 120 },
  running: { name: 'Correr', tint: 'coral', distance: 'km', minutes: 30 },
  walking: { name: 'Caminar', tint: 'lime', distance: 'km', minutes: 45 },
  cycling: { name: 'Bicicleta', tint: 'orange', distance: 'km', ascent: true, minutes: 60 },
  skiing: { name: 'Esquí', tint: 'teal', minutes: 180 },
  volleyball: { name: 'Voleibol', tint: 'yellow', minutes: 90 },
  padel: { name: 'Pádel', tint: 'lime', minutes: 90 },
  tennis: { name: 'Tenis', tint: 'yellow', minutes: 60 },
  football: { name: 'Fútbol', tint: 'green', minutes: 90 },
  basketball: { name: 'Baloncesto', tint: 'orange', minutes: 60 },
  climbing: { name: 'Escalada', tint: 'coral', minutes: 90 },
  martialArts: { name: 'Artes marciales', tint: 'pink', minutes: 60 },
  yoga: { name: 'Yoga y pilates', tint: 'purple', minutes: 60 },
  dance: { name: 'Baile', tint: 'violet', minutes: 60 },
  other: { name: 'Otra actividad', tint: 'teal', distance: 'km', minutes: 60 },
}

export function formatMeters(meters: number, kind: ActivityKind): string {
  return activities[kind].distance === 'm' ? `${whole.format(meters)} m` : `${decimal.format(meters / 1000)} km`
}

/** «45 min, 1200 m» */
export const planText = ({ kind, minutes, meters }: ActivityPlan) =>
  [`${minutes} min`, meters && formatMeters(meters, kind)].filter(Boolean).join(', ')

export interface ActivityEntry {
  day: string
  minutes: number
  meters: number
  ascent: number
  note: string
}

const MINUTE = 60_000

/**
 * Horas de una actividad apuntada a posteriori. Hoy, acaba de terminar; otro día no se sabe la hora
 * y se pone a mediodía, que en ningún huso cambia de fecha.
 */
export function activityTimes(day: string, minutes: number, now: Date, today: string) {
  const end = day === today ? now : new Date(new Date(`${day}T12:00:00`).getTime() + minutes * MINUTE)
  return { startedAt: new Date(end.getTime() - minutes * MINUTE).toISOString(), finishedAt: end.toISOString() }
}

/** Solo se guarda lo que se ha rellenado y lo que tiene sentido en esa actividad. */
export function activityLog(kind: ActivityKind, { meters, ascent, note }: ActivityEntry): ActivityLog {
  const type = activities[kind]
  return {
    kind,
    ...(type.distance && meters > 0 && { meters }),
    ...(type.ascent && ascent > 0 && { ascent }),
    ...(note.trim() && { note: note.trim() }),
  }
}

export interface ActivityTotal {
  title: string
  kind: ActivityKind
  sessions: number
  minutes: number
  meters: number
}

/** Totales de cada actividad, de más a menos sesiones. «Otra actividad» se separa por su nombre. */
export function activityTotals(sessions: Session[], minutesOf: (session: Session) => number): ActivityTotal[] {
  const totals = new Map<string, ActivityTotal>()
  for (const session of sessions) {
    if (!session.activity) continue
    const { kind, meters = 0 } = session.activity
    const title = kind === 'other' ? session.title : activities[kind].name
    const total = totals.get(`${kind} ${title}`) ?? { title, kind, sessions: 0, minutes: 0, meters: 0 }
    totals.set(`${kind} ${title}`, {
      ...total,
      sessions: total.sessions + 1,
      minutes: total.minutes + minutesOf(session),
      meters: total.meters + meters,
    })
  }
  return [...totals.values()].sort((a, b) => b.sessions - a.sessions || a.title.localeCompare(b.title, 'es'))
}

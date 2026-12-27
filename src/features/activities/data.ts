import { db, type GrowfitDatabase } from '@/core/db/database'
import type { ActivityKind, Session } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'
import { activityLog, activityTimes, type ActivityEntry } from './domain/activities'

interface LoggedActivity {
  kind: ActivityKind
  title: string
  routineId?: string
}

/** Es una sesión terminada más: cuenta para la semana y el calendario, pero no suma series ni volumen. */
export async function logActivity(
  { kind, title, routineId }: LoggedActivity,
  entry: ActivityEntry,
  now = new Date(),
  database: GrowfitDatabase = db,
): Promise<string> {
  const session: Session = {
    id: newId(),
    day: entry.day,
    title,
    ...(routineId && { routineId }),
    ...activityTimes(entry.day, entry.minutes, now, toDayKey(now)),
    exercises: [],
    activity: activityLog(kind, entry),
  }
  await database.sessions.add(session)
  return session.id
}

export async function updateActivity(id: string, entry: ActivityEntry, now = new Date(), database: GrowfitDatabase = db) {
  await database.transaction('rw', database.sessions, async () => {
    const session = await database.sessions.get(id)
    if (!session?.activity) return
    // Si no cambia de día, se respeta la hora a la que empezó.
    const times =
      session.day === entry.day
        ? { startedAt: session.startedAt, finishedAt: new Date(Date.parse(session.startedAt) + entry.minutes * 60_000).toISOString() }
        : activityTimes(entry.day, entry.minutes, now, toDayKey(now))
    await database.sessions.put({ ...session, ...times, day: entry.day, activity: activityLog(session.activity.kind, entry) })
  })
}

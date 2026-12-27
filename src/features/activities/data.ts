import { db, type GrowfitDatabase } from '@/core/db/database'
import type { ActivityKind, Routine, Session } from '@/core/db/schema'
import { newId } from '@/core/lib/id'
import { timesOn } from '@/features/session/domain/session'
import { activityLog, type ActivityEntry } from './domain/activities'
import { isLogged } from './domain/pending'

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
    ...timesOn(entry.day, entry.minutes, now),
    exercises: [],
    activity: activityLog(kind, entry),
  }
  await database.sessions.add(session)
  return session.id
}

/** Con lo habitual, que después se puede corregir desde la sesión. Responder dos veces no la apunta dos veces. */
export async function confirmActivity(routine: Routine, day: string, now = new Date(), database: GrowfitDatabase = db) {
  const { activity } = routine
  if (!activity) return
  await database.transaction('rw', database.sessions, async () => {
    if (isLogged(await database.sessions.where('day').equals(day).toArray(), day, routine)) return
    const { kind, minutes, meters = 0 } = activity
    await logActivity({ kind, title: routine.name, routineId: routine.id }, { day, minutes, meters, ascent: 0, note: '' }, now, database)
  })
}

export async function updateActivity(id: string, entry: ActivityEntry, now = new Date(), database: GrowfitDatabase = db) {
  await database.transaction('rw', database.sessions, async () => {
    const session = await database.sessions.get(id)
    if (!session?.activity) return
    // Si no cambia de día, se respeta la hora a la que empezó.
    const times =
      session.day === entry.day
        ? { startedAt: session.startedAt, finishedAt: new Date(Date.parse(session.startedAt) + entry.minutes * 60_000).toISOString() }
        : timesOn(entry.day, entry.minutes, now)
    await database.sessions.put({ ...session, ...times, day: entry.day, activity: activityLog(session.activity.kind, entry) })
  })
}

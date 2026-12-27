import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { Exercise, Routine, RoutineExercise, Session, SessionExercise } from '@/core/db/schema'
import { readPreferences, readTraining } from '@/core/db/settings'
import { readExercises } from '@/features/exercises/data'
import { exerciseHistory } from './domain/history'
import { buildSession, finishTime, planExercise } from './domain/session'

const readActive = async (database: GrowfitDatabase) =>
  (await database.sessions.filter((session) => session.finishedAt === undefined).first()) ?? null

export const useSessions = () => useLiveQuery(() => db.sessions.toArray(), [])
/** `null` si no hay ninguna en curso y `undefined` mientras se lee. */
export const useActiveSession = () => useLiveQuery(() => readActive(db), [])
export const useSession = (id: string) => useLiveQuery(async () => (await db.sessions.get(id)) ?? null, [id])

/** Solo puede haber una sesión en curso: si ya existe, se devuelve esa. */
export async function startSession(routine: Routine | null, now = new Date(), database: GrowfitDatabase = db) {
  const [exercises, profile, preferences] = await Promise.all([
    readExercises(database),
    readTraining(database),
    readPreferences(database),
  ])
  return database.transaction('rw', database.sessions, async () => {
    const active = await readActive(database)
    if (active) return active
    const sessions = await database.sessions.toArray()
    const session = buildSession(routine, exercises, sessions, profile, preferences.weightUnit, now)
    await database.sessions.add(session)
    return session
  })
}

/** Cada cambio se escribe al momento. Leer y guardar en la misma transacción evita perder toques seguidos. */
export async function updateSession(
  id: string,
  change: (session: Session) => Partial<Session>,
  database: GrowfitDatabase = db,
) {
  await database.transaction('rw', database.sessions, async () => {
    const session = await database.sessions.get(id)
    if (session) await database.sessions.put({ ...session, ...change(session) })
  })
}

export const updateExercise = (
  sessionId: string,
  entryId: string,
  change: (exercise: SessionExercise) => Partial<SessionExercise>,
  database: GrowfitDatabase = db,
) =>
  updateSession(
    sessionId,
    ({ exercises }) => ({
      exercises: exercises.map((entry) => (entry.id === entryId ? { ...entry, ...change(entry) } : entry)),
    }),
    database,
  )

/** Añade un ejercicio o, con `replaceId`, ocupa el sitio de otro. */
export async function putExercise(
  sessionId: string,
  exercise: Exercise,
  item: RoutineExercise,
  replaceId?: string,
  database: GrowfitDatabase = db,
): Promise<string> {
  const [profile, preferences, sessions] = await Promise.all([
    readTraining(database),
    readPreferences(database),
    database.sessions.toArray(),
  ])
  const current = sessions.find(({ id }) => id === sessionId)
  const entry = planExercise(exercise, item, {
    history: exerciseHistory(sessions, exercise.id, current),
    profile,
    unit: preferences.weightUnit,
  })
  await updateSession(
    sessionId,
    ({ exercises }) => ({
      exercises: replaceId
        ? exercises.flatMap((old) => {
            if (old.id !== replaceId) return [old]
            // Cambiar a mitad de un ejercicio no borra las series que ya se hicieron.
            const done = old.sets.filter((set) => set.done)
            return done.length > 0 ? [{ ...old, sets: done }, entry] : [entry]
          })
        : [...exercises, entry],
    }),
    database,
  )
  return entry.id
}

export const finishSession = (id: string, now = new Date(), database: GrowfitDatabase = db) =>
  updateSession(id, (session) => ({ finishedAt: finishTime(session, now), rest: undefined }), database)

/** Las series sin marcar no se hicieron: no se guardan. */
export const addPastSession = (session: Session, database: GrowfitDatabase = db) =>
  database.sessions.add({
    ...session,
    exercises: session.exercises.flatMap((entry) => {
      const sets = entry.sets.filter(({ done }) => done)
      return sets.length > 0 ? [{ ...entry, sets }] : []
    }),
  })

export const deleteSession = (id: string, database: GrowfitDatabase = db) => database.sessions.delete(id)

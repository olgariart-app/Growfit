import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { ChallengeDone, Example } from '@/core/db/schema'
import { readPreferences } from '@/core/db/settings'
import { useNow } from '@/core/lib/useNow'
import { challengeStates, unlockedBy, type ChallengeState } from './domain/challenges'
import type { ChallengeData } from './domain/facts'

async function readData(database: GrowfitDatabase): Promise<ChallengeData> {
  const [sessions, goals, pauses, plants, { weekStart }] = await Promise.all([
    database.sessions.toArray(),
    database.goals.toArray(),
    database.pauses.toArray(),
    database.plants.toArray(),
    readPreferences(database),
  ])
  return { sessions, goals, pauses, plants, weekStart }
}

export async function readChallenges(now = new Date(), database: GrowfitDatabase = db): Promise<ChallengeState[]> {
  const [data, saved] = await Promise.all([readData(database), database.challenges.toArray()])
  return challengeStates(data, saved, now)
}

const own = <T extends Example>(rows: T[]) => rows.filter(({ example }) => !example)

/** Guarda los que se acaban de cumplir. Desde entonces ya no dependen de las sesiones. */
export async function settleChallenges(now = new Date(), database: GrowfitDatabase = db) {
  const [data, saved] = await Promise.all([readData(database), database.challenges.toArray()])
  const isNew = ({ done }: ChallengeState) => done !== null && !saved.some(({ id }) => id === done.id)
  const fresh = challengeStates(data, saved, now).filter(isNew)
  if (fresh.length === 0) return
  // Lo conseguido gracias a los datos de ejemplo se irá con ellos.
  const real = { ...data, sessions: own(data.sessions), goals: own(data.goals), pauses: own(data.pauses), plants: own(data.plants) }
  const earned = challengeStates(real, own(saved), now).filter(isNew)
  await database.challenges.bulkPut(
    fresh.map(({ done }): ChallengeDone => earned.find((state) => state.done?.id === done!.id)?.done ?? { ...done!, example: true }),
  )
}

/** Además de leer, deja guardados los que se acaban de cumplir. */
export function useChallenges(): ChallengeState[] | undefined {
  const now = useNow()
  const result = useLiveQuery(async () => {
    const [states, saved] = await Promise.all([readChallenges(now), db.challenges.toCollection().primaryKeys()])
    return { states, saved }
  }, [now])
  const unsettled = result !== undefined && result.states.some(({ done }) => done && !result.saved.includes(done.id))
  useEffect(() => {
    if (unsettled) void settleChallenges()
  }, [unsettled])
  return result?.states
}

export const markChallengesSeen = (database: GrowfitDatabase = db) =>
  database.challenges.filter(({ seen }) => !seen).modify({ seen: true })

export const readUnlocked = async (database: GrowfitDatabase = db) => unlockedBy(await database.challenges.toArray())

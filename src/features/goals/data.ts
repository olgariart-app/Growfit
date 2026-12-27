import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { PauseReason, WeekStart } from '@/core/db/schema'
import { addDays, startOfWeek, toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'
import { effectiveDay } from './domain/goals'

export const useGoals = () => useLiveQuery(() => db.goals.toArray(), [])
export const usePauses = () => useLiveQuery(() => db.pauses.toArray(), [])

/** Nunca toca las semanas pasadas ni la actual, salvo que aún no hubiera ningún objetivo. */
export async function saveGoal(
  sessionsPerWeek: number,
  now: Date,
  weekStart: WeekStart,
  database: GrowfitDatabase = db,
): Promise<string> {
  return database.transaction('rw', database.goals, async () => {
    const goals = await database.goals.toArray()
    const effectiveFrom = effectiveDay(goals, now, weekStart)
    await database.goals.where('effectiveFrom').aboveOrEqual(effectiveFrom).delete()
    await database.goals.put({ effectiveFrom, sessionsPerWeek })
    return effectiveFrom
  })
}

export async function startPause(
  reason: PauseReason,
  onlyThisWeek: boolean,
  now: Date,
  weekStart: WeekStart,
  database: GrowfitDatabase = db,
) {
  const start = startOfWeek(now, weekStart)
  await database.pauses.put({
    id: newId(),
    reason,
    from: toDayKey(start),
    ...(onlyThisWeek && { to: toDayKey(addDays(start, 6)) }),
  })
}

/** Las semanas ya descansadas siguen en pausa; la actual vuelve a contar. */
export async function endPause(id: string, now: Date, weekStart: WeekStart, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.pauses, async () => {
    const pause = await database.pauses.get(id)
    if (!pause) return
    const lastDay = toDayKey(addDays(startOfWeek(now, weekStart), -1))
    if (pause.from > lastDay) await database.pauses.delete(id)
    else await database.pauses.put({ ...pause, to: lastDay })
  })
}

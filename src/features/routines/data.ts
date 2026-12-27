import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { Routine } from '@/core/db/schema'
import { newId } from '@/core/lib/id'

const byCreation = (a: Routine, b: Routine) => a.createdAt.localeCompare(b.createdAt)

export const useRoutines = () => useLiveQuery(async () => (await db.routines.toArray()).sort(byCreation), [])
/** `null` si no existe y `undefined` mientras se lee. */
export const useRoutine = (id: string) => useLiveQuery(async () => (await db.routines.get(id)) ?? null, [id])
export const useSchedule = () => useLiveQuery(() => db.schedule.toArray(), [])

export async function createRoutine(name: string, database: GrowfitDatabase = db): Promise<string> {
  const id = newId()
  await database.routines.add({ id, name, exercises: [], createdAt: new Date().toISOString() })
  return id
}

/** Lee y escribe en la misma transacción: dos toques seguidos no se pisan. */
export async function updateRoutine(
  id: string,
  change: (routine: Routine) => Partial<Routine>,
  database: GrowfitDatabase = db,
) {
  await database.transaction('rw', database.routines, async () => {
    const routine = await database.routines.get(id)
    if (routine) await database.routines.put({ ...routine, ...change(routine) })
  })
}

export async function duplicateRoutine(id: string, database: GrowfitDatabase = db): Promise<string | null> {
  const routine = await database.routines.get(id)
  if (!routine) return null
  const copy: Routine = {
    ...routine,
    id: newId(),
    name: `${routine.name} (copia)`,
    createdAt: new Date().toISOString(),
    exercises: routine.exercises.map((item) => ({ ...item, id: newId() })),
  }
  await database.routines.add(copy)
  return copy.id
}

export async function deleteRoutine(id: string, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.routines, database.schedule, async () => {
    await database.routines.delete(id)
    await database.schedule.filter(({ routineId }) => routineId === id).delete()
  })
}

export const assignRoutine = (weekday: number, routineId: string | null, database: GrowfitDatabase = db) =>
  routineId ? database.schedule.put({ weekday, routineId }) : database.schedule.delete(weekday)

/** Guarda la propuesta del diseñador y, si se pide, la reparte en la semana en lugar del plan anterior. */
export async function saveProposal(
  routines: Routine[],
  weekdays: number[] | null,
  database: GrowfitDatabase = db,
) {
  await database.transaction('rw', database.routines, database.schedule, async () => {
    await database.routines.bulkAdd(routines)
    if (!weekdays) return
    await database.schedule.clear()
    await database.schedule.bulkAdd(
      routines.flatMap(({ id }, index) => {
        const weekday = weekdays[index]
        return weekday === undefined ? [] : [{ weekday, routineId: id }]
      }),
    )
  })
}

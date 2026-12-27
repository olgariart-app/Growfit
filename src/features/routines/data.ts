import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { DayPlan, Routine, RoutineExercise, ScheduleDay } from '@/core/db/schema'
import { fromDayKey, toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'

const byCreation = (a: Routine, b: Routine) => a.createdAt.localeCompare(b.createdAt)

export const useRoutines = () => useLiveQuery(async () => (await db.routines.toArray()).sort(byCreation), [])
/** `null` si no existe y `undefined` mientras se lee. */
export const useRoutine = (id: string) => useLiveQuery(async () => (await db.routines.get(id)) ?? null, [id])

export interface Plan {
  schedule: ScheduleDay[]
  dayPlans: DayPlan[]
}

export const usePlan = () =>
  useLiveQuery(async (): Promise<Plan> => {
    const [schedule, dayPlans] = await Promise.all([db.schedule.toArray(), db.dayPlans.toArray()])
    return { schedule, dayPlans }
  }, [])

const PALETTE_SIZE = 8

/** Da a cada rutina nueva el color menos usado. */
async function addRoutines(routines: Routine[], database: GrowfitDatabase) {
  const uses = Array.from({ length: PALETTE_SIZE }, () => 0)
  const count = (color: number) => {
    uses[color] = (uses[color] ?? 0) + 1
  }
  for (const { color } of await database.routines.toArray()) if (color !== undefined) count(color)
  const colored = routines.map((routine) => {
    const color = uses.indexOf(Math.min(...uses))
    count(color)
    return { ...routine, color }
  })
  await database.routines.bulkAdd(colored)
}

export async function createRoutine(
  name: string,
  exercises: RoutineExercise[] = [],
  database: GrowfitDatabase = db,
): Promise<string> {
  const id = newId()
  await database.transaction('rw', database.routines, () =>
    addRoutines([{ id, name, exercises, createdAt: new Date().toISOString() }], database),
  )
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
  await database.transaction('rw', database.routines, () => addRoutines([copy], database))
  return copy.id
}

export async function deleteRoutine(id: string, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.routines, database.schedule, database.dayPlans, async () => {
    await database.routines.delete(id)
    await database.dayPlans.filter(({ routineId }) => routineId === id).delete()
    await database.schedule.filter(({ routineId }) => routineId === id).delete()
  })
}

/** Cambia todas las semanas. Los cambios sueltos de ese día de la semana, de `from` en adelante, dejan de valer. */
export async function assignRoutine(
  weekday: number,
  routineId: string | null,
  from = new Date(),
  database: GrowfitDatabase = db,
) {
  const today = toDayKey(from)
  await database.transaction('rw', database.schedule, database.dayPlans, async () => {
    await (routineId ? database.schedule.put({ weekday, routineId }) : database.schedule.delete(weekday))
    await database.dayPlans.filter(({ day }) => day >= today && fromDayKey(day).getDay() === weekday).delete()
  })
}

export const planDay = (day: string, routineId: string | null, database: GrowfitDatabase = db) =>
  database.dayPlans.put({ day, routineId })

export const resetDay = (day: string, database: GrowfitDatabase = db) => database.dayPlans.delete(day)

/** Guarda la propuesta del diseñador y, si se pide, la reparte en la semana en lugar del plan anterior. */
export async function saveProposal(
  routines: Routine[],
  weekdays: number[] | null,
  database: GrowfitDatabase = db,
) {
  await database.transaction('rw', database.routines, database.schedule, database.dayPlans, async () => {
    await addRoutines(routines, database)
    if (!weekdays) return
    await database.dayPlans.clear()
    await database.schedule.clear()
    await database.schedule.bulkAdd(
      routines.flatMap(({ id }, index) => {
        const weekday = weekdays[index]
        return weekday === undefined ? [] : [{ weekday, routineId: id }]
      }),
    )
  })
}

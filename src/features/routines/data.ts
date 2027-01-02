import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { ActivityPlan, Routine, RoutineExercise } from '@/core/db/schema'
import { fromDayKey, toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'
import type { Plan } from './domain/calendar'

/** Primero las que tienen sitio y después las nuevas, por fecha de creación. */
export const byPlace = (a: Routine, b: Routine) =>
  (a.order ?? Infinity) === (b.order ?? Infinity) ? a.createdAt.localeCompare(b.createdAt) : (a.order ?? Infinity) - (b.order ?? Infinity)

export const useRoutines = () => useLiveQuery(async () => (await db.routines.toArray()).sort(byPlace), [])
/** `null` si no existe y `undefined` mientras se lee. */
export const useRoutine = (id: string) => useLiveQuery(async () => (await db.routines.get(id)) ?? null, [id])

export const usePlan = () =>
  useLiveQuery(async (): Promise<Plan> => {
    const [schedule, dayPlans] = await Promise.all([db.schedule.toArray(), db.dayPlans.toArray()])
    return { schedule, dayPlans }
  }, [])

export const newRoutine = (name: string, exercises: RoutineExercise[] = []): Routine => ({
  id: newId(),
  name,
  exercises,
  createdAt: new Date().toISOString(),
})

export async function createRoutine(
  name: string,
  exercises: RoutineExercise[] = [],
  database: GrowfitDatabase = db,
): Promise<string> {
  const routine = newRoutine(name, exercises)
  await database.routines.add(routine)
  return routine.id
}

export async function createActivity(name: string, activity: ActivityPlan, database: GrowfitDatabase = db): Promise<string> {
  const id = newId()
  await database.routines.add({ id, name, activity, exercises: [], createdAt: new Date().toISOString() })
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

/** Lo que se puede cambiar en la ventana de una rutina antes de guardar. */
export type RoutineDraft = Pick<Routine, 'name' | 'exercises' | 'tint' | 'activity'> & { weekdays: number[] }

/** Una rutina nueva no existe hasta que se guarda: entonces entra con sus días. */
export async function addRoutine(routine: Routine, draft: RoutineDraft, now = new Date(), database: GrowfitDatabase = db) {
  await database.transaction('rw', database.routines, database.schedule, database.dayPlans, async () => {
    await database.routines.add(routine)
    await saveRoutine(routine.id, draft, now, database)
  })
}

/** Guarda la rutina y sus días a la vez. Los días que no han cambiado conservan sus cambios sueltos del calendario. */
export async function saveRoutine(
  id: string,
  { weekdays, ...changes }: RoutineDraft,
  now = new Date(),
  database: GrowfitDatabase = db,
) {
  await database.transaction('rw', database.routines, database.schedule, database.dayPlans, async () => {
    await updateRoutine(id, () => changes, database)
    const before = (await database.schedule.filter(({ routineId }) => routineId === id).toArray()).map(({ weekday }) => weekday)
    for (const weekday of weekdays) if (!before.includes(weekday)) await assignRoutine(weekday, id, now, database)
    for (const weekday of before) if (!weekdays.includes(weekday)) await assignRoutine(weekday, null, now, database)
  })
}

export async function duplicateRoutine(routine: Routine, database: GrowfitDatabase = db): Promise<string> {
  const copy: Routine = {
    ...routine,
    id: newId(),
    name: `${routine.name} (copia)`,
    createdAt: new Date().toISOString(),
    // La copia ya es de quien la hace.
    example: undefined,
    order: undefined,
    exercises: routine.exercises.map((item) => ({ ...item, id: newId() })),
  }
  await database.routines.add(copy)
  return copy.id
}

/** Guarda el orden de Mis rutinas. */
export const orderRoutines = (ids: string[], database: GrowfitDatabase = db) =>
  database.transaction('rw', database.routines, () =>
    Promise.all(ids.map((id, order) => database.routines.update(id, { order }))),
  )

export async function deleteRoutine(id: string, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.routines, database.schedule, database.dayPlans, async () => {
    await database.routines.delete(id)
    await database.dayPlans.filter(({ routineId, skippedId }) => routineId === id || skippedId === id).delete()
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

/** Una actividad que no se hizo: sale de pendientes ese día y no deja ninguna sesión. El plan de las demás semanas no cambia. */
export const skipActivity = (day: string, routineId: string, database: GrowfitDatabase = db) =>
  database.dayPlans.put({ day, routineId: null, skippedId: routineId })

export const resetDay = (day: string, database: GrowfitDatabase = db) => database.dayPlans.delete(day)

/**
 * Guarda la propuesta del diseñador y, si se pide, la reparte en la semana en lugar del plan anterior.
 * Las actividades conservan su día si queda libre: un plan de gimnasio no quita la natación.
 */
export async function saveProposal(
  routines: Routine[],
  weekdays: number[] | null,
  database: GrowfitDatabase = db,
) {
  await database.transaction('rw', database.routines, database.schedule, database.dayPlans, async () => {
    await database.routines.bulkAdd(routines)
    if (!weekdays) return
    const others = new Set((await database.routines.filter(({ activity }) => Boolean(activity)).toArray()).map(({ id }) => id))
    await database.dayPlans.clear()
    await database.schedule
      .filter(({ weekday, routineId }) => !others.has(routineId) || weekdays.slice(0, routines.length).includes(weekday))
      .delete()
    await database.schedule.bulkAdd(
      routines.flatMap(({ id }, index) => {
        const weekday = weekdays[index]
        return weekday === undefined ? [] : [{ weekday, routineId: id }]
      }),
    )
  })
}

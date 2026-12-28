import { describe, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import type { Session } from '@/core/db/schema'
import { addRoutine, assignRoutine, createRoutine, deleteRoutine, newRoutine, planDay, saveRoutine } from '../data'
import { initials, nextWorkout, routineOn } from './calendar'

const monday = new Date(2026, 11, 28, 12)
const nextMonday = new Date(2027, 0, 4)
const session = (id: string, day: string, routineId: string): Session => ({ id, day, title: 'x', routineId, startedAt: day, finishedAt: day, exercises: [] })

async function read(database: GrowfitDatabase) {
  const [schedule, dayPlans, routines] = await Promise.all([
    database.schedule.toArray(),
    database.dayPlans.toArray(),
    database.routines.toArray(),
  ])
  return { plan: { schedule, dayPlans }, routines }
}

describe('calendario', () => {
  it('un cambio de fecha manda solo ese día y desaparece al cambiar todas las semanas', async () => {
    const database = new GrowfitDatabase('test-calendar')
    const legs = await createRoutine('Piernas', [], database)
    const back = await createRoutine('Espalda', [], database)
    await assignRoutine(1, legs, monday, database)
    await planDay('2026-12-28', back, database)
    let { plan, routines } = await read(database)
    expect(routineOn(monday, plan, routines)?.id).toBe(back)
    expect(routineOn(nextMonday, plan, routines)?.id).toBe(legs)

    await planDay('2026-12-28', null, database)
    ;({ plan, routines } = await read(database))
    expect(routineOn(monday, plan, routines)).toBeNull()
    expect(nextWorkout(plan, routines, [], monday)?.date.getDate()).toBe(4)

    await assignRoutine(1, back, monday, database)
    ;({ plan, routines } = await read(database))
    expect(routineOn(monday, plan, routines)?.id).toBe(back)
    expect(nextWorkout(plan, routines, [session('s', '2026-12-28', back)], monday)?.date.getDate()).toBe(4)
    await database.delete()
  })

  it('borrar una rutina la quita del plan y conserva las sesiones', async () => {
    const database = new GrowfitDatabase('test-delete')
    const legs = await createRoutine('Piernas', [], database)
    const back = await createRoutine('Espalda', [], database)
    await assignRoutine(1, legs, monday, database)
    await assignRoutine(2, back, monday, database)
    await planDay('2026-12-30', legs, database)
    await database.sessions.add(session('s', '2026-12-21', legs))
    await deleteRoutine(legs, database)
    const { plan, routines } = await read(database)
    expect(routines.map(({ id }) => id)).toEqual([back])
    expect(plan).toEqual({ schedule: [{ weekday: 2, routineId: back }], dayPlans: [] })
    expect(await database.sessions.count()).toBe(1)
    await database.delete()
  })

  it('abrevia los nombres', () => {
    expect(['Pierna y glúteo', 'Espalda', 'Cuerpo completo A', 'Tren inferior B', ''].map(initials)).toEqual(['PG', 'ESP', 'CCA', 'TIB', '?'])
  })

  it('guardar la ventana de una rutina cambia solo los días tocados', async () => {
    const database = new GrowfitDatabase('test-calendar')
    const legs = await createRoutine('Pierna', [], database)
    const back = await createRoutine('Espalda', [], database)
    await assignRoutine(1, legs, monday, database)
    await assignRoutine(2, legs, monday, database)
    await assignRoutine(3, back, monday, database)
    await saveRoutine(legs, { name: 'Piernas', exercises: [], tint: 'pink', weekdays: [1, 3] }, monday, database)
    expect(await database.routines.get(legs)).toMatchObject({ name: 'Piernas', tint: 'pink' })
    expect(await database.schedule.toArray()).toEqual([
      { weekday: 1, routineId: legs },
      { weekday: 3, routineId: legs },
    ])
  })
  it('una rutina nueva entra con sus días al guardarla, y no antes', async () => {
    const database = new GrowfitDatabase('test-new-routine')
    const fresh = newRoutine('Rutina nueva')
    expect(await database.routines.count()).toBe(0)
    await addRoutine(fresh, { name: 'Torso', exercises: [], weekdays: [2] }, monday, database)
    expect(await database.routines.toArray()).toMatchObject([{ id: fresh.id, name: 'Torso' }])
    expect(await database.schedule.toArray()).toEqual([{ weekday: 2, routineId: fresh.id }])
  })
})

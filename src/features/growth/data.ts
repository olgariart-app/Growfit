import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { Plant, SpeciesId, WeekStart } from '@/core/db/schema'
import { readPreferences } from '@/core/db/settings'
import { startOfWeek, toDayKey } from '@/core/lib/dates'
import { newId } from '@/core/lib/id'
import { useNow } from '@/core/lib/useNow'
import { readUnlocked } from '@/features/challenges/data'
import { addPiece } from '@/features/garden/data'
import { goalForWeek } from '@/features/goals/domain/goals'
import { growthOf, newPlant, type Growth } from './domain/growth'
import { species, unlockedSpecies } from './domain/species'

export interface Cultivation {
  /** La que está en Cultivo, si hay alguna. */
  current: { plant: Plant; growth: Growth } | null
  garden: Plant[]
  completed: number
  /** Plantas completadas más las especies ganadas en retos: decide cuáles se pueden elegir. */
  unlocks: number
  /** Las que se pueden plantar: por plantas completadas o por su reto. */
  available: SpeciesId[]
  /** Objetivo de esta semana. Sin él, la planta no puede crecer. */
  goal: number | null
  /** Ya se ha cumplido: esta semana no crece más. */
  weekDone: boolean
  weekStart: WeekStart
}

export async function readCultivation(now = new Date(), database: GrowfitDatabase = db): Promise<Cultivation> {
  const [plants, sessions, goals, { weekStart }, { species: bonus, given }] = await Promise.all([
    database.plants.toArray(),
    database.sessions.toArray(),
    database.goals.toArray(),
    readPreferences(database),
    readUnlocked(database),
  ])
  const completed = plants.filter(({ completedOn }) => completedOn).length
  const plant = plants.find(({ gardenOn }) => !gardenOn)
  const week = startOfWeek(now, weekStart)
  const goal = goalForWeek(goals, week)
  const from = toDayKey(week)
  const today = toDayKey(now)
  const done = sessions.filter(({ day, finishedAt }) => finishedAt && day >= from && day <= today).length
  return {
    current: plant ? { plant, growth: growthOf(plant, { sessions, goals, weekStart }) } : null,
    garden: plants.filter(({ gardenOn }) => gardenOn).sort((a, b) => (b.gardenOn ?? '').localeCompare(a.gardenOn ?? '')),
    completed,
    unlocks: completed + bonus,
    available: [...unlockedSpecies(completed + bonus), ...given],
    goal,
    weekDone: goal !== null && done >= goal,
    weekStart,
  }
}

/** Además de leer, deja guardada la planta que se acaba de completar. */
export function useCultivation() {
  const now = useNow()
  const cultivation = useLiveQuery(() => readCultivation(now), [now])
  const current = cultivation?.current
  const unsettled = Boolean(current?.growth.completedOn && !current.plant.completedOn)
  useEffect(() => {
    if (unsettled) void settlePlant()
  }, [unsettled])
  return cultivation
}

/** Solo hay una planta en Cultivo: si ya existe, no se planta otra. La especie y el color ya no se cambian después. */
export async function plantSeed(speciesId: SpeciesId, color: string, now = new Date(), database: GrowfitDatabase = db) {
  await database.transaction('rw', database.plants, database.sessions, async () => {
    const plants = await database.plants.toArray()
    if (plants.some(({ gardenOn }) => !gardenOn)) return
    const sessions = await database.sessions.toArray()
    await database.plants.add(newPlant(newId(), speciesId, color, species[speciesId].weeks, now, plants, sessions))
  })
}

export const markSeen = (id: string, seen: number, database: GrowfitDatabase = db) => database.plants.update(id, { seen })

/** Guarda que la planta se ha completado, para que nada la haga retroceder después. */
export async function settlePlant(database: GrowfitDatabase = db) {
  const { current } = await readCultivation(new Date(), database)
  const completedOn = current?.growth.completedOn
  if (current && completedOn && !current.plant.completedOn) await database.plants.update(current.plant.id, { completedOn })
}

/** Pasa al jardín y queda puesta en un hueco. Si no lo hay, espera en la colección. */
export async function moveToGarden(id: string, now = new Date(), database: GrowfitDatabase = db) {
  await database.transaction('rw', database.plants, database.gardenPieces, database.challenges, async () => {
    await database.plants.update(id, { gardenOn: toDayKey(now) })
    await addPiece({ plantId: id }, undefined, database)
  })
}

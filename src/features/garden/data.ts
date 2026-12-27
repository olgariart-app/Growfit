import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { GardenPiece, Plant } from '@/core/db/schema'
import { newId } from '@/core/lib/id'
import { readUnlocked } from '@/features/challenges/data'
import type { Unlocked } from '@/features/challenges/domain/challenges'
import { isItem, type ItemId } from './domain/catalog'
import { PIECES_PER_PLOT, fits, freeSpot, onLand, type Point } from './domain/placement'

export interface Garden {
  /** Las que están puestas. */
  pieces: GardenPiece[]
  /** Todas las plantas completadas que ya se han llevado al jardín, puestas o guardadas. */
  plants: Plant[]
  unlocked: Unlocked
}

export async function readGarden(database: GrowfitDatabase = db): Promise<Garden> {
  const [pieces, plants, unlocked] = await Promise.all([
    database.gardenPieces.toArray(),
    database.plants.filter(({ gardenOn }) => gardenOn !== undefined).toArray(),
    readUnlocked(database),
  ])
  const owned = new Set(plants.map(({ id }) => id))
  return {
    pieces: pieces.filter(({ plantId, item }) => (plantId ? owned.has(plantId) : isItem(item))),
    plants: plants.sort((a, b) => (b.gardenOn ?? '').localeCompare(a.gardenOn ?? '')),
    unlocked,
  }
}

export const useGarden = () => useLiveQuery(() => readGarden(), [])

export type AddResult = { id: string } | 'full' | 'placed' | 'locked'

/** Pone una planta o un elemento en el hueco libre más cercano a `near`. */
export async function addPiece(
  what: { plantId: string } | { item: ItemId },
  near?: Point,
  database: GrowfitDatabase = db,
): Promise<AddResult> {
  return database.transaction('rw', database.gardenPieces, database.plants, database.challenges, async () => {
    const { pieces, plants, unlocked } = await readGarden(database)
    if ('plantId' in what) {
      if (pieces.some(({ plantId }) => plantId === what.plantId)) return 'placed'
      if (!plants.some(({ id }) => id === what.plantId)) return 'locked'
    } else if (!unlocked.items.includes(what.item)) return 'locked'
    const id = newId()
    const spot = pieces.length < unlocked.plots * PIECES_PER_PLOT ? freeSpot({ id, ...what }, pieces, unlocked.plots, near) : null
    if (!spot) return 'full'
    await database.gardenPieces.add({ id, ...what, ...spot, turn: 0 })
    return { id }
  })
}

/** Guarda el sitio nuevo solo si cabe. Devuelve si lo ha hecho. */
export async function movePiece(id: string, to: Point, database: GrowfitDatabase = db): Promise<boolean> {
  return database.transaction('rw', database.gardenPieces, database.plants, database.challenges, async () => {
    const { pieces, unlocked } = await readGarden(database)
    const piece = pieces.find((other) => other.id === id)
    if (!piece || !fits({ ...piece, ...to }, pieces, unlocked.plots)) return false
    await database.gardenPieces.update(id, { x: to.x, z: to.z })
    return true
  })
}

export const turnPiece = (id: string, turn: number, database: GrowfitDatabase = db) =>
  database.gardenPieces.update(id, { turn: ((turn % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) })

/** La planta o el elemento vuelve a la colección: solo se borra su sitio. */
export const storePiece = (id: string, database: GrowfitDatabase = db) => database.gardenPieces.delete(id)

/** Al quitar los datos de ejemplo pueden desaparecer plantas, elementos o parcelas que sostenían alguna pieza. */
export async function pruneGarden(database: GrowfitDatabase = db) {
  const { pieces, plants, unlocked } = await readGarden(database)
  const valid = new Set(
    pieces
      .filter((piece) => (piece.plantId ? plants.some(({ id }) => id === piece.plantId) : unlocked.items.some((id) => id === piece.item)))
      .filter((piece) => onLand(piece, unlocked.plots))
      .map(({ id }) => id),
  )
  await database.gardenPieces.filter(({ id }) => !valid.has(id)).delete()
}

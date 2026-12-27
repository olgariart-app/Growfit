import { useLiveQuery } from 'dexie-react-hooks'
import { eraseData } from '@/core/backup/backup'
import { db, type GrowfitDatabase } from '@/core/db/database'
import { markChallengesSeen, settleChallenges } from '@/features/challenges/data'
import { readExercises } from '@/features/exercises/data'
import { pruneGarden } from '@/features/garden/data'
import { buildExamples } from './domain/examples'

const isExample = (row: { example?: true }) => row.example === true

/** Borra todo y deja la app llena de datos de muestra, marcados uno a uno. Solo se llama al empezar de nuevo. */
export async function resetWithExamples(now = new Date(), database: GrowfitDatabase = db) {
  await database.transaction('rw', database.tables, async () => {
    await eraseData(database)
    const examples = buildExamples(now, await readExercises(database))
    for (const [table, rows] of Object.entries(examples)) await database.table(table).bulkAdd(rows)
    // Los retos salen de esas mismas sesiones, y no se anuncian como recién conseguidos.
    await settleChallenges(now, database)
    await markChallengesSeen(database)
  })
}

/** Quita solo las filas marcadas. Lo que se haya apuntado mientras estaban los ejemplos se queda. */
export async function removeExamples(database: GrowfitDatabase = db) {
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) await table.filter(isExample).delete()
    // Un día del plan no puede apuntar a una rutina que ya no existe.
    const routines = new Set(await database.routines.toCollection().primaryKeys())
    const orphan = ({ routineId }: { routineId: string | null }) => routineId !== null && !routines.has(routineId)
    await database.schedule.filter(orphan).delete()
    await database.dayPlans.filter(orphan).delete()
    await pruneGarden(database)
  })
}

export const hasExamples = async (database: GrowfitDatabase = db) => {
  const found = await Promise.all(database.tables.map((table) => table.filter(isExample).first()))
  return found.some(Boolean)
}

export const useHasExamples = () => useLiveQuery(() => hasExamples(), [])

import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { BodyWeight, Measurement } from '@/core/db/schema'

/** De la más antigua a la más reciente: la clave es el día. */
export const useBodyWeights = () => useLiveQuery(() => db.bodyWeights.orderBy('day').toArray(), [])

/** Uno por día: guardar de nuevo sustituye. Con `previousDay`, el registro cambia de fecha. */
export async function saveBodyWeight(entry: BodyWeight, previousDay?: string, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.bodyWeights, async () => {
    if (previousDay && previousDay !== entry.day) await database.bodyWeights.delete(previousDay)
    await database.bodyWeights.put(entry)
  })
}

export const deleteBodyWeight = (day: string, database: GrowfitDatabase = db) => database.bodyWeights.delete(day)

export const useMeasurements = () => useLiveQuery(() => db.measurements.orderBy('day').toArray(), [])

export async function saveMeasurement(entry: Measurement, previousDay?: string, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.measurements, async () => {
    if (previousDay && previousDay !== entry.day) await database.measurements.delete(previousDay)
    await database.measurements.put(entry)
  })
}

export const deleteMeasurement = (day: string, database: GrowfitDatabase = db) => database.measurements.delete(day)

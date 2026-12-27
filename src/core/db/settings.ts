import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from './database'
import { DEFAULT_PREFERENCES, type AppStateRow, type Preferences } from './schema'

/** Los valores por defecto rellenan los campos que aún no existían cuando se guardó la fila. */
export async function readPreferences(database: GrowfitDatabase = db): Promise<Preferences> {
  const row = await database.settings.get('preferences')
  if (row?.id !== 'preferences') return DEFAULT_PREFERENCES
  const { id: _id, ...saved } = row
  return { ...DEFAULT_PREFERENCES, ...saved }
}

export async function savePreferences(changes: Partial<Preferences>, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.settings, async () => {
    const current = await readPreferences(database)
    await database.settings.put({ ...current, ...changes, id: 'preferences' })
  })
}

export async function readAppState(database: GrowfitDatabase = db): Promise<AppStateRow> {
  const row = await database.settings.get('app')
  return row?.id === 'app' ? row : { id: 'app' }
}

export async function saveAppState(changes: Partial<Omit<AppStateRow, 'id'>>, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.settings, async () => {
    const current = await readAppState(database)
    await database.settings.put({ ...current, ...changes, id: 'app' })
  })
}

/** `undefined` mientras se lee la base de datos. */
export const usePreferences = () => useLiveQuery(() => readPreferences(), [])
export const useAppState = () => useLiveQuery(() => readAppState(), [])

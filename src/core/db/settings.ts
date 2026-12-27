import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GrowfitDatabase } from './database'
import {
  DEFAULT_PREFERENCES,
  DEFAULT_TRAINING,
  PALETTES,
  type AppStateRow,
  type BodyProfile,
  type Preferences,
  type Profile,
  type ProfileRow,
  type TrainingProfile,
} from './schema'

/** Los valores por defecto rellenan los campos que aún no existían cuando se guardó la fila. */
export async function readPreferences(database: GrowfitDatabase = db): Promise<Preferences> {
  const row = await database.settings.get('preferences')
  if (row?.id !== 'preferences') return DEFAULT_PREFERENCES
  const { id: _id, ...saved } = row
  const preferences = { ...DEFAULT_PREFERENCES, ...saved }
  // Una copia puede traer una paleta que ya no existe.
  return PALETTES.includes(preferences.palette) ? preferences : { ...preferences, palette: DEFAULT_PREFERENCES.palette }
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

export async function readProfile(database: GrowfitDatabase = db): Promise<Profile> {
  const row = await database.settings.get('profile')
  return row?.id === 'profile' ? { name: row.name, username: row.username } : { name: '', username: '' }
}

export async function saveProfile(profile: Profile, database: GrowfitDatabase = db) {
  const row: ProfileRow = { id: 'profile', name: profile.name.trim(), username: cleanUsername(profile.username) }
  await database.settings.put(row)
}

export async function readBody(database: GrowfitDatabase = db): Promise<BodyProfile> {
  const row = await database.settings.get('body')
  return row?.id === 'body' ? { heightCm: row.heightCm, formula: row.formula } : {}
}

export async function saveBody(changes: BodyProfile, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.settings, async () => {
    const current = await readBody(database)
    await database.settings.put({ ...current, ...changes, id: 'body' })
  })
}

export async function readTraining(database: GrowfitDatabase = db): Promise<TrainingProfile> {
  const row = await database.settings.get('training')
  if (row?.id !== 'training') return DEFAULT_TRAINING
  const { id: _id, ...saved } = row
  return { ...DEFAULT_TRAINING, ...saved }
}

export async function saveTraining(changes: Partial<TrainingProfile>, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.settings, async () => {
    const current = await readTraining(database)
    await database.settings.put({ ...current, ...changes, id: 'training' })
  })
}

/** Minúsculas, números, punto y guiones, como en cualquier nombre de usuario. */
export const cleanUsername = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 24)

/** `undefined` mientras se lee la base de datos. */
export const usePreferences = () => useLiveQuery(() => readPreferences(), [])
export const useAppState = () => useLiveQuery(() => readAppState(), [])
export const useProfile = () => useLiveQuery(() => readProfile(), [])
export const useBody = () => useLiveQuery(() => readBody(), [])
export const useTraining = () => useLiveQuery(() => readTraining(), [])

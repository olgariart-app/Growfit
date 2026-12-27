import { afterEach, beforeEach, expect, it } from 'vitest'
import { GrowfitDatabase } from './database'
import { DEFAULT_PREFERENCES } from './schema'
import { readPreferences, readProfile, savePreferences, saveProfile } from './settings'

let database: GrowfitDatabase
const name = 'test-settings'

beforeEach(() => {
  database = new GrowfitDatabase(name)
})
afterEach(() => database.delete())

it('usa los valores por defecto si no hay nada guardado', async () => {
  expect(await readPreferences(database)).toEqual(DEFAULT_PREFERENCES)
})

it('conserva los datos al cerrar y volver a abrir la base', async () => {
  await savePreferences({ weightUnit: 'lb' }, database)
  database.close()
  database = new GrowfitDatabase(name)
  expect((await readPreferences(database)).weightUnit).toBe('lb')
})

it('no pierde cambios simultáneos', async () => {
  await Promise.all([
    savePreferences({ weightUnit: 'lb' }, database),
    savePreferences({ weekStart: 'sunday' }, database),
  ])
  expect(await readPreferences(database)).toMatchObject({ weightUnit: 'lb', weekStart: 'sunday' })
})

it('guarda el perfil sin espacios sobrantes y con un usuario válido', async () => {
  expect(await readProfile(database)).toEqual({ name: '', username: '' })
  await saveProfile({ name: '  Olga ', username: '@Ólga Gym_1' }, database)
  expect(await readProfile(database)).toEqual({ name: 'Olga', username: 'olgagym_1' })
})

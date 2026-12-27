import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { GrowfitDatabase } from './database'
import { readPreferences } from './settings'

it('actualiza una base de la versión 1 sin perder las preferencias', async () => {
  const name = 'test-migration'
  const old = new Dexie(name)
  old.version(1).stores({ settings: 'id' })
  await old.table('settings').put({ id: 'preferences', weightUnit: 'lb', weekStart: 'sunday', motion: 'system' })
  old.close()

  const current = new GrowfitDatabase(name)
  expect(await readPreferences(current)).toMatchObject({ weightUnit: 'lb', weekStart: 'sunday' })
  expect(await current.sessions.count()).toBe(0)
  await current.delete()
})

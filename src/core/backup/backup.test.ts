import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GrowfitDatabase } from '@/core/db/database'
import { readPreferences, saveAppState, savePreferences } from '@/core/db/settings'
import { BackupError, countRecords, createBackup, eraseData, parseBackup, restoreBackup } from './backup'

let database: GrowfitDatabase

beforeEach(() => {
  database = new GrowfitDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => database.delete())

const failure = (text: string) => {
  try {
    parseBackup(text, database)
  } catch (error) {
    return error instanceof BackupError ? error.code : error
  }
  return undefined
}

describe('copias de seguridad', () => {
  it('recupera exactamente lo que se exportó', async () => {
    await savePreferences({ weightUnit: 'lb', weekStart: 'sunday' }, database)
    await saveAppState({ lastBackupAt: '2026-01-01T10:00:00.000Z' }, database)
    const text = JSON.stringify(await createBackup('0.1.0', new Date(), database))

    await savePreferences({ weightUnit: 'kg', weekStart: 'monday' }, database)
    const parsed = parseBackup(text, database)
    await restoreBackup(parsed, database)

    expect(countRecords(parsed)).toBe(2)
    expect(await readPreferences(database)).toMatchObject({ weightUnit: 'lb', weekStart: 'sunday' })
  })

  it('incluye todas las tablas de la base de datos', async () => {
    const backup = await createBackup('0.1.0', new Date(), database)
    expect(Object.keys(backup.tables).sort()).toEqual(database.tables.map((table) => table.name).sort())
  })

  it('rechaza archivos que no son una copia válida', async () => {
    const good = await createBackup('0.1.0', new Date(), database)
    expect(failure('hola')).toBe('not-json')
    expect(failure('{"app":"otra"}')).toBe('not-growfit')
    expect(failure('[]')).toBe('not-growfit')
    expect(failure(JSON.stringify({ ...good, schema: good.schema + 1 }))).toBe('too-new')
    expect(failure(JSON.stringify({ ...good, exportedAt: 'ayer' }))).toBe('damaged')
    expect(failure(JSON.stringify({ ...good, tables: { settings: [{ sin: 'id' }] } }))).toBe('damaged')
    expect(failure(JSON.stringify({ ...good, tables: { desconocida: [] } }))).toBe('damaged')
  })

  it('borra todo y la copia anterior lo recupera', async () => {
    await savePreferences({ weightUnit: 'lb' }, database)
    await database.bodyWeights.put({ day: '2026-01-01', weightKg: 60 })
    const backup = await createBackup('0.1.0', new Date(), database)

    await eraseData(database)
    expect(countRecords(await createBackup('0.1.0', new Date(), database))).toBe(0)

    await restoreBackup(backup, database)
    expect(await database.bodyWeights.count()).toBe(1)
  })

  it('no cambia nada si la restauración falla a medias', async () => {
    await savePreferences({ weightUnit: 'lb' }, database)
    const backup = await createBackup('0.1.0', new Date(), database)
    backup.tables.settings = [{ id: 'app' }, { id: 'app' }]

    await expect(restoreBackup(backup, database)).rejects.toThrow()
    expect((await readPreferences(database)).weightUnit).toBe('lb')
  })
})

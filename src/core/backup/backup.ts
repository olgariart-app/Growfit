import { db, type GrowfitDatabase } from '@/core/db/database'

/** Versión del formato del archivo. Es independiente de la versión de la base de datos. */
export const BACKUP_FORMAT = 1

export interface BackupFile {
  app: 'growfit'
  format: number
  schema: number
  appVersion: string
  exportedAt: string
  tables: Record<string, Record<string, unknown>[]>
}

export type BackupErrorCode = 'not-json' | 'not-growfit' | 'too-new' | 'damaged'

export class BackupError extends Error {
  readonly code: BackupErrorCode
  constructor(code: BackupErrorCode) {
    super(code)
    this.name = 'BackupError'
    this.code = code
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Recorre todas las tablas de la base: las que añadan fases futuras entran sin tocar este código. */
export async function createBackup(
  appVersion: string,
  now = new Date(),
  database: GrowfitDatabase = db,
): Promise<BackupFile> {
  const tables: BackupFile['tables'] = {}
  await database.transaction('r', database.tables, async () => {
    for (const table of database.tables) tables[table.name] = await table.toArray()
  })
  return {
    app: 'growfit',
    format: BACKUP_FORMAT,
    schema: database.verno,
    appVersion,
    exportedAt: now.toISOString(),
    tables,
  }
}

export function parseBackup(text: string, database: GrowfitDatabase = db): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('not-json')
  }

  if (!isRecord(raw) || raw.app !== 'growfit') throw new BackupError('not-growfit')
  if (typeof raw.format !== 'number' || typeof raw.schema !== 'number') throw new BackupError('damaged')
  if (raw.format > BACKUP_FORMAT || raw.schema > database.verno) throw new BackupError('too-new')
  if (typeof raw.exportedAt !== 'string' || Number.isNaN(Date.parse(raw.exportedAt))) throw new BackupError('damaged')
  if (!isRecord(raw.tables)) throw new BackupError('damaged')

  const known = new Map(database.tables.map((table) => [table.name, table]))
  for (const [name, rows] of Object.entries(raw.tables)) {
    const table = known.get(name)
    if (!table || !Array.isArray(rows)) throw new BackupError('damaged')
    const key = table.schema.primKey.keyPath
    const valid = rows.every((row) => isRecord(row) && (typeof key !== 'string' || row[key] !== undefined))
    if (!valid) throw new BackupError('damaged')
  }

  return raw as unknown as BackupFile
}

/** Sustituye todos los datos en una única transacción: si algo falla, no cambia nada. */
export async function restoreBackup(backup: BackupFile, database: GrowfitDatabase = db): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear()
      await table.bulkAdd(backup.tables[table.name] ?? [])
    }
  })
}

/** Deja la app como recién instalada. O se borra todo o no se borra nada. */
export async function eraseData(database: GrowfitDatabase = db): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) await table.clear()
  })
}

export const countRecords = (backup: BackupFile) =>
  Object.values(backup.tables).reduce((total, rows) => total + rows.length, 0)

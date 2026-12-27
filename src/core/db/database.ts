import Dexie, { type EntityTable } from 'dexie'
import type { SettingsRow } from './schema'

// El origen (usuario.github.io) es común a todas las apps publicadas en GitHub Pages,
// por eso el nombre de la base de datos debe ser único.
export const DB_NAME = 'growfit-db'

export class GrowfitDatabase extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>

  constructor(name = DB_NAME) {
    super(name)

    // REGLA: una versión publicada no se edita nunca. Cada cambio de tablas o índices
    // añade un bloque version(n + 1) y, si hace falta, su .upgrade() para migrar datos.
    this.version(1).stores({
      settings: 'id',
    })
  }
}

export const db = new GrowfitDatabase()

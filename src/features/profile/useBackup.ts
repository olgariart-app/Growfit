import { useState } from 'react'
import { BackupError, createBackup, parseBackup, restoreBackup, type BackupErrorCode, type BackupFile } from '@/core/backup/backup'
import { saveBackupFile } from '@/core/backup/backupFile'
import { saveAppState } from '@/core/db/settings'
import { toast } from '@/design'

const messages: Record<BackupErrorCode, string> = {
  'not-json': 'Ese archivo no es una copia de Growfit.',
  'not-growfit': 'Ese archivo no es una copia de Growfit.',
  'too-new': 'La copia es de una versión más nueva. Actualiza la app y vuelve a intentarlo.',
  damaged: 'La copia está incompleta o dañada. Tus datos no han cambiado.',
}

export function useBackup() {
  const [pending, setPending] = useState<BackupFile | null>(null)

  const exportData = async () => {
    try {
      const backup = await createBackup(__APP_VERSION__)
      if ((await saveBackupFile(backup)) === 'cancelled') return
      await saveAppState({ lastBackupAt: backup.exportedAt })
      toast.success('Copia creada')
    } catch {
      toast.error('No se ha podido crear la copia. Inténtalo de nuevo.')
    }
  }

  const readFile = async (file: File) => {
    try {
      setPending(parseBackup(await file.text()))
    } catch (error) {
      toast.error(error instanceof BackupError ? messages[error.code] : 'No se ha podido leer el archivo.')
    }
  }

  const confirmRestore = async () => {
    if (!pending) return
    try {
      await restoreBackup(pending)
      toast.success('Datos restaurados')
    } catch {
      toast.error('No se ha podido restaurar. Tus datos no han cambiado.')
    }
    setPending(null)
  }

  return { pending, exportData, readFile, confirmRestore, cancelRestore: () => setPending(null) }
}

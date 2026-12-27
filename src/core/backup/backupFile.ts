import { saveFile } from '@/core/lib/saveFile'
import type { BackupFile } from './backup'

export const saveBackupFile = (backup: BackupFile) =>
  saveFile(
    new File([JSON.stringify(backup, null, 2)], `growfit-copia-${backup.exportedAt.slice(0, 10)}.json`, {
      type: 'application/json',
    }),
  )

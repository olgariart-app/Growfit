import type { BackupFile } from './backup'

export type SaveResult = 'saved' | 'cancelled'

export const backupFileName = (backup: BackupFile) => `growfit-copia-${backup.exportedAt.slice(0, 10)}.json`

/**
 * En iPhone, una app instalada no descarga archivos de forma fiable: se usa la hoja
 * de compartir, que permite «Guardar en Archivos». En el resto se descarga.
 */
export async function saveBackupFile(backup: BackupFile): Promise<SaveResult> {
  const file = new File([JSON.stringify(backup, null, 2)], backupFileName(backup), { type: 'application/json' })
  const touch = matchMedia('(pointer: coarse)').matches

  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'saved'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Cualquier otro fallo de la hoja de compartir: se intenta la descarga.
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'saved'
}

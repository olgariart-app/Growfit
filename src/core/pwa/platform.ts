import { useEffect, useState } from 'react'

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true)

/** Los iPad modernos se presentan como Mac, pero son los únicos «Mac» con pantalla táctil. */
export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

export interface StorageStatus {
  persistent: boolean
  usedBytes: number | null
}

/** Pide al navegador que no borre los datos si falta espacio. */
export async function requestPersistentStorage(): Promise<void> {
  if (!navigator.storage?.persist) return
  if (!(await navigator.storage.persisted())) await navigator.storage.persist()
}

export function useStorageStatus(): StorageStatus | undefined {
  const [status, setStatus] = useState<StorageStatus>()

  useEffect(() => {
    let active = true
    void (async () => {
      const persistent = (await navigator.storage?.persisted?.()) ?? false
      const usage = (await navigator.storage?.estimate?.())?.usage ?? null
      if (active) setStatus({ persistent, usedBytes: usage })
    })()
    return () => {
      active = false
    }
  }, [])

  return status
}

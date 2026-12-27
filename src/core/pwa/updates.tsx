import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export type UpdateCheck = 'available' | 'current' | 'unavailable'

interface Updates {
  ready: boolean
  apply: () => void
  check: () => Promise<UpdateCheck>
}

const UpdatesContext = createContext<Updates | null>(null)
const HOUR = 60 * 60 * 1000

/** Espera a que la versión encontrada termine de guardarse en el dispositivo. */
const settled = (worker: ServiceWorker) =>
  new Promise<void>((resolve) => {
    const done = () => {
      if (worker.state !== 'installing') resolve()
    }
    worker.addEventListener('statechange', done)
    done()
  })

export function UpdatesProvider({ children }: { children: ReactNode }) {
  const registration = useRef<ServiceWorkerRegistration | undefined>(undefined)
  const lastCheck = useRef(Date.now())
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW: (_url, value) => {
      registration.current = value
    },
  })

  // Una app instalada puede pasar días abierta sin recargar: se comprueba al volver a ella.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastCheck.current < HOUR) return
      lastCheck.current = Date.now()
      registration.current?.update().catch(() => {
        // Sin conexión: se volverá a intentar en la próxima visita.
      })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const value = useMemo<Updates>(
    () => ({
      ready,
      apply: () => void updateServiceWorker(true),
      check: async () => {
        const current = registration.current
        if (!current) return 'unavailable'
        try {
          await current.update()
        } catch {
          return 'unavailable'
        }
        if (current.installing) await settled(current.installing)
        return current.waiting ? 'available' : 'current'
      },
    }),
    [ready, updateServiceWorker],
  )

  return <UpdatesContext value={value}>{children}</UpdatesContext>
}

export function useUpdates(): Updates {
  const value = useContext(UpdatesContext)
  if (!value) throw new Error('useUpdates necesita UpdatesProvider')
  return value
}

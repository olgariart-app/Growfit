import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

interface Updates {
  ready: boolean
  apply: () => void
}

const UpdatesContext = createContext<Updates | null>(null)
const HOUR = 60 * 60 * 1000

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

  // Al abrir la app, la versión nueva entra sola. Si ya se ha tocado algo, se avisa: recargar podría perder un texto a medias.
  const touched = useRef(false)
  useEffect(() => {
    const touch = () => {
      touched.current = true
    }
    const events = ['pointerdown', 'keydown'] as const
    events.forEach((name) => window.addEventListener(name, touch, { capture: true, once: true }))
    return () => events.forEach((name) => window.removeEventListener(name, touch, { capture: true }))
  }, [])
  useEffect(() => {
    if (ready && !touched.current) void updateServiceWorker(true)
  }, [ready, updateServiceWorker])

  const value = useMemo<Updates>(() => ({ ready, apply: () => void updateServiceWorker(true) }), [ready, updateServiceWorker])

  return <UpdatesContext value={value}>{children}</UpdatesContext>
}

export function useUpdates(): Updates {
  const value = useContext(UpdatesContext)
  if (!value) throw new Error('useUpdates necesita UpdatesProvider')
  return value
}

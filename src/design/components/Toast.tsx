import { CheckCircle, WarningCircle } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useSyncExternalStore } from 'react'
import { spring, timing } from '@/design/motion'
import css from './Toast.module.css'

interface ToastData {
  id: number
  message: string
  tone: 'success' | 'error'
}

let current: ToastData | null = null
let nextId = 1
const listeners = new Set<() => void>()

const set = (value: ToastData | null) => {
  current = value
  for (const listener of listeners) listener()
}

/** Confirmación breve. Solo hay una a la vez: la última sustituye a la anterior. */
export const toast = {
  success: (message: string) => set({ id: nextId++, message, tone: 'success' }),
  error: (message: string) => set({ id: nextId++, message, tone: 'error' }),
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function ToastHost() {
  const data = useSyncExternalStore(subscribe, () => current)

  useEffect(() => {
    if (!data) return
    const timer = setTimeout(() => set(null), data.tone === 'error' ? 6000 : 2800)
    return () => clearTimeout(timer)
  }, [data])

  return (
    <div className={css.host} role="status">
      <AnimatePresence mode="popLayout">
        {data && (
          <motion.div
            key={data.id}
            className={css.toast}
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: spring.pop }}
            exit={{ opacity: 0, y: -12, transition: timing.close }}
          >
            {data.tone === 'success' ? (
              <CheckCircle size={22} weight="fill" color="var(--accent)" aria-hidden="true" />
            ) : (
              <WarningCircle size={22} weight="fill" color="var(--danger)" aria-hidden="true" />
            )}
            {data.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

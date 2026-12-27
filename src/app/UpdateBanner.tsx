import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useUpdates } from '@/core/pwa/updates'
import { Button, Surface } from '@/design'
import { spring, timing } from '@/design/motion'
import css from './App.module.css'

export function UpdateBanner() {
  const { ready, apply } = useUpdates()
  const [postponed, setPostponed] = useState(false)

  return (
    <AnimatePresence>
      {ready && !postponed && (
        <motion.div
          className={css.update}
          initial={{ opacity: 0, y: 30, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: spring.pop }}
          exit={{ opacity: 0, y: 20, transition: timing.close }}
        >
          <Surface tone="glass" className={css.updateCard} role="status">
            <div>
              <strong>Hay una versión nueva</strong>
              <p>Tus datos se conservan.</p>
            </div>
            <Button size="compact" variant="secondary" onClick={() => setPostponed(true)}>
              Luego
            </Button>
            <Button size="compact" onClick={apply}>
              Actualizar
            </Button>
          </Surface>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

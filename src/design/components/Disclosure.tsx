import { CaretDown } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useId, useState, type ReactNode } from 'react'
import { spring, timing } from '@/design/motion'
import css from './Disclosure.module.css'

/** Tarjeta que se despliega. La cabecera no se mueve: solo aparece el contenido debajo. */
export function Disclosure({ header, children }: { header: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={css.card}>
      <button type="button" className={css.header} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className={css.headerContent}>{header}</span>
        <motion.span className={css.caret} animate={{ rotate: open ? 180 : 0 }} transition={spring.pop} aria-hidden="true">
          <CaretDown size={16} weight="bold" />
        </motion.span>
      </button>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              className={css.clip}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1, transition: timing.expand }}
              exit={{ height: 0, opacity: 0, transition: timing.collapse }}
            >
              <div className={css.body}>{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

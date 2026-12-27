import { X } from '@phosphor-icons/react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { spring, timing } from '@/design/motion'
import { useTint } from '../Tinted'
import { Button, IconButton } from './Button'
import { cx } from './cx'
import css from './Modal.module.css'

/** <dialog> nativo: atrapa el foco, bloquea lo que hay detrás y responde a Escape sin código propio. */
function Overlay({ labelledBy, onClose, children }: { labelledBy: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const tint = useTint()

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={cx(css.dialog, tint.className)}
      style={tint.style}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <motion.div
        className={css.scrim}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.3 } }}
        exit={{ opacity: 0, transition: { duration: 0.22 } }}
      />
      {children}
    </dialog>
  )
}

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Acción fija al pie, siempre a la vista aunque el contenido sea largo. */
  footer?: ReactNode
  children: ReactNode
}

const CLOSE_DISTANCE = 110
const CLOSE_VELOCITY = 500

export function Sheet({ open, onClose, title, footer, children }: SheetProps) {
  const id = useId()
  const drag = useDragControls()

  return createPortal(
    <AnimatePresence>
      {open && (
        <Overlay key="sheet" labelledBy={id} onClose={onClose}>
          <motion.div
            className={css.sheet}
            initial={{ y: '100%' }}
            animate={{ y: 0, transition: spring.sheet }}
            exit={{ y: '100%', transition: { duration: 0.26, ease: [0.4, 0, 0.7, 0.2] } }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.03, bottom: 1 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > CLOSE_DISTANCE || info.velocity.y > CLOSE_VELOCITY) onClose()
            }}
          >
            <div className={css.sheetHeader} onPointerDown={(event) => drag.start(event)}>
              <span className={css.grabber} aria-hidden="true" />
              <h2 id={id} tabIndex={-1} autoFocus>
                {title}
              </h2>
              <IconButton label="Cerrar" onClick={onClose} onPointerDown={(event) => event.stopPropagation()}>
                <X size={18} weight="bold" />
              </IconButton>
            </div>
            <div className={css.sheetBody}>{children}</div>
            {footer && <div className={css.sheetFooter}>{footer}</div>}
          </motion.div>
        </Overlay>
      )}
    </AnimatePresence>,
    document.body,
  )
}

interface ConfirmProps {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel: string
  danger?: boolean
  onConfirm: () => void
  /** Cerrar sin elegir: tocar fuera o Escape. */
  onCancel: () => void
  /** Segunda opción en lugar de «Cancelar». */
  other?: { label: string; onClick: () => void }
}

export function ConfirmDialog({ open, title, message, confirmLabel, danger, onConfirm, onCancel, other }: ConfirmProps) {
  const id = useId()
  return createPortal(
    <AnimatePresence>
      {open && (
        <Overlay key="confirm" labelledBy={id} onClose={onCancel}>
          <div className={css.center}>
            <motion.div
              className={css.confirm}
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: spring.pop }}
              exit={{ opacity: 0, scale: 0.97, transition: timing.close }}
            >
              <h2 id={id} tabIndex={-1} autoFocus>
                {title}
              </h2>
              <div className={css.message}>{message}</div>
              <div className={css.actions}>
                <Button variant="secondary" onClick={other?.onClick ?? onCancel}>
                  {other?.label ?? 'Cancelar'}
                </Button>
                <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
                  {confirmLabel}
                </Button>
              </div>
            </motion.div>
          </div>
        </Overlay>
      )}
    </AnimatePresence>,
    document.body,
  )
}

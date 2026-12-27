import { AnimatePresence, motion, useIsPresent, type Variants } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { timing } from '@/design/motion'
import { isSystemTransition, transitionBetween, type TransitionKind } from './navigation'
import { useTabSwipe } from './useTabSwipe'
import css from './App.module.css'

/** Entre pestañas, las dos pantallas se desplazan un tercio del ancho mientras se cruzan. */
const TAB_SHIFT = 34
const towards = (kind: TransitionKind) => (kind === 'tab-forward' ? 1 : -1)

const variants: Variants = {
  enter: (kind: TransitionKind) => {
    if (kind === 'push') return { x: '100%' }
    if (kind === 'pop') return { x: '-26%', filter: 'brightness(0.94)' }
    if (kind === 'none') return {}
    return { opacity: 0, x: `${towards(kind) * TAB_SHIFT}%` }
  },
  center: (kind: TransitionKind) => ({
    x: 0,
    opacity: 1,
    filter: 'brightness(1)',
    transition: kind === 'none' ? { duration: 0 } : kind === 'push' || kind === 'pop' ? timing.push : timing.tab,
  }),
  exit: (kind: TransitionKind) => {
    if (kind === 'push') return { x: '-26%', filter: 'brightness(0.94)', transition: timing.push }
    if (kind === 'pop') return { x: '100%', transition: timing.push }
    if (kind === 'none') return { opacity: 0, transition: { duration: 0 } }
    return { opacity: 0, x: `${-towards(kind) * TAB_SHIFT}%`, transition: { ...timing.tab, opacity: { duration: 0.16 } } }
  },
}

function Layer({ path, kind, children }: { path: string; kind: TransitionKind; children: ReactNode }) {
  const present = useIsPresent()
  const ref = useRef<HTMLDivElement>(null)
  const dragged = useTabSwipe(ref, path)

  // Al llegar a una pantalla, el lector de pantalla empieza por su título.
  useEffect(() => {
    if (kind === 'none') return
    ref.current?.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true })
  }, [kind])

  return (
    <motion.div
      ref={ref}
      className={css.layer}
      // La pantalla más profunda va siempre encima, entre o salga.
      style={{ zIndex: (kind === 'pop') === present ? 1 : 2 }}
      inert={!present}
      custom={kind}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
    >
      <motion.div className={css.layer} style={{ x: dragged }}>
        {children}
      </motion.div>
    </motion.div>
  )
}

export function ScreenTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [route, setRoute] = useState<{ path: string; kind: TransitionKind }>({ path: pathname, kind: 'none' })

  let current = route
  if (route.path !== pathname) {
    current = { path: pathname, kind: isSystemTransition() ? 'none' : transitionBetween(route.path, pathname) }
    setRoute(current)
  }

  return (
    <AnimatePresence initial={false} custom={current.kind}>
      <Layer key={pathname} path={pathname} kind={current.kind}>
        {children}
      </Layer>
    </AnimatePresence>
  )
}

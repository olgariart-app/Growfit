import { AnimatePresence, motion, useIsPresent, type Variants } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { timing } from '@/design/motion'
import { isSystemTransition, isTab, transitionBetween, type TransitionKind } from './navigation'
import css from './App.module.css'

/** Entre dos pantallas del mismo nivel, las dos se desplazan un tercio del ancho mientras se cruzan. */
const SHIFT = 34
const towards = (kind: TransitionKind) => (kind === 'tab-forward' ? 1 : -1)

// Sin `filter`: aunque no cambie nada, obliga al iPhone a repintar las cinco pestañas enteras en cada paso del dedo.
const variants: Variants = {
  enter: (kind: TransitionKind) => {
    if (kind === 'push') return { x: '100%' }
    if (kind === 'pop') return { x: '-26%' }
    if (kind === 'none') return {}
    return { opacity: 0, x: `${towards(kind) * SHIFT}%` }
  },
  center: (kind: TransitionKind) => ({
    x: 0,
    opacity: 1,
    transition: kind === 'none' ? { duration: 0 } : kind === 'push' || kind === 'pop' ? timing.push : timing.tab,
  }),
  exit: (kind: TransitionKind) => {
    if (kind === 'push') return { x: '-26%', transition: timing.push }
    if (kind === 'pop') return { x: '100%', transition: timing.push }
    if (kind === 'none') return { opacity: 0, transition: { duration: 0 } }
    return { opacity: 0, x: `${-towards(kind) * SHIFT}%`, transition: { ...timing.tab, opacity: { duration: 0.16 } } }
  },
}

function Layer({ kind, children }: { kind: TransitionKind; children: ReactNode }) {
  const present = useIsPresent()
  const ref = useRef<HTMLDivElement>(null)

  // Al llegar a una pantalla, el lector de pantalla empieza por su título.
  useEffect(() => {
    if (kind === 'none') return
    const screen = ref.current?.querySelector('[data-active]') ?? ref.current
    screen?.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true })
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
      {children}
    </motion.div>
  )
}

/** Las pestañas son una sola pantalla: moverse entre ellas es cosa de `TabPager`. */
const screenOf = (path: string) => (isTab(path) ? 'tabs' : path)

export function ScreenTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [route, setRoute] = useState<{ path: string; kind: TransitionKind }>({ path: pathname, kind: 'none' })

  let current = route
  if (route.path !== pathname) {
    const same = screenOf(route.path) === screenOf(pathname)
    current = { path: pathname, kind: same || isSystemTransition() ? 'none' : transitionBetween(route.path, pathname) }
    setRoute(current)
  }

  return (
    <AnimatePresence initial={false} custom={current.kind}>
      <Layer key={screenOf(pathname)} kind={current.kind}>
        {children}
      </Layer>
    </AnimatePresence>
  )
}

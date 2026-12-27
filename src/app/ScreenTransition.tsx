import { AnimatePresence, motion, useIsPresent, type Variants } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { timing } from '@/design/motion'
import { isSystemTransition, transitionBetween, type TransitionKind } from './navigation'
import css from './App.module.css'

const TAB_SHIFT = 22

const variants: Variants = {
  enter: (kind: TransitionKind) => {
    if (kind === 'push') return { x: '100%' }
    if (kind === 'pop') return { x: '-26%', filter: 'brightness(0.94)' }
    if (kind === 'none') return {}
    return { opacity: 0, x: kind === 'tab-forward' ? TAB_SHIFT : -TAB_SHIFT }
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
    return { opacity: 0, transition: { duration: 0.12 } }
  },
}

function Layer({ kind, children }: { kind: TransitionKind; children: ReactNode }) {
  const present = useIsPresent()
  const ref = useRef<HTMLDivElement>(null)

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
      {children}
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
      <Layer key={pathname} kind={current.kind}>
        {children}
      </Layer>
    </AnimatePresence>
  )
}

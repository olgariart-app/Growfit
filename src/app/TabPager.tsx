import { useReducedMotion } from 'motion/react'
import { memo, startTransition, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { PanelProvider } from '@/design/panel'
import { isSystemTransition, tabs, type TabPath } from './navigation'
import { tabProgress } from './tabProgress'
import css from './TabPager.module.css'

/** Lo que se espera a montar las demás pestañas: antes acaba la animación de entrada. */
const REST_DELAY = 500
/** Sin noticias del desplazamiento durante este tiempo, se da por terminado. */
const SETTLE = 90
/** Si va solo hacia una pestaña, se le espera más: con el iPhone ocupado puede tardar en dar el siguiente paso. */
const STUCK = 500

const Panel = memo(function Panel({ path, active, near, children }: { path: TabPath; active: boolean; near: boolean; children: ReactNode }) {
  // Lo que ya se ha preparado no se tira al alejarse.
  const [ready, setReady] = useState(near)
  if (near && !ready) setReady(true)
  const panel = useMemo(() => ({ path, active, near: near || ready }), [path, active, near, ready])
  return (
    <div className={css.panel} inert={!active} data-active={active || undefined}>
      <PanelProvider value={panel}>{children}</PanelProvider>
    </div>
  )
})

/**
 * Las cinco pestañas, una al lado de otra en un desplazamiento horizontal nativo: la página va pegada al dedo y encaja
 * al soltar. Tocar una pestaña recorre el mismo camino.
 */
export function TabPager({ path, screens }: { path: string; screens: Record<TabPath, ReactNode> }) {
  const navigate = useNavigate()
  const still = useReducedMotion() ?? false
  const pager = useRef<HTMLDivElement>(null)
  /** Posición a la que se va sin el dedo. Mientras exista, las pestañas del camino no cuentan como elegidas. */
  const target = useRef<number | null>(null)
  const settling = useRef(0)
  const [all, setAll] = useState(false)
  const index = tabs.findIndex((tab) => tab.path === path)
  const latest = useRef(index)

  useLayoutEffect(() => {
    const element = pager.current
    if (!element) return
    const place = () => {
      target.current = null
      element.scrollLeft = latest.current * element.clientWidth
      tabProgress.set(latest.current)
    }
    place()
    // Al girar el iPhone cambia el ancho y hay que volver a encajar.
    const resizer = new ResizeObserver(place)
    resizer.observe(element)
    const rest = setTimeout(() => startTransition(() => setAll(true)), REST_DELAY)
    return () => {
      resizer.disconnect()
      clearTimeout(rest)
      clearTimeout(settling.current)
    }
  }, [])

  useLayoutEffect(() => {
    const element = pager.current
    if (!element || latest.current === index) return
    latest.current = index
    setAll(true)
    const left = index * element.clientWidth
    // Si ha llegado el dedo, el propio desplazamiento termina de encajar.
    if (Math.abs(element.scrollLeft - left) < element.clientWidth / 2 && target.current === null) return
    target.current = left
    element.scrollTo({ left, behavior: still || isSystemTransition() ? 'instant' : 'smooth' })
  }, [index, still])

  const choose = (next: number) => {
    const tab = tabs[next]
    if (!tab || next === latest.current) return
    void navigate(tab.path)
  }

  const settle = () => {
    const element = pager.current
    if (!element?.clientWidth) return
    // Va camino de otra pestaña y se ha parado antes de llegar.
    if (target.current !== null && Math.abs(element.scrollLeft - target.current) > 2) {
      settling.current = window.setTimeout(settle, STUCK)
      element.scrollTo({ left: target.current, behavior: still ? 'instant' : 'smooth' })
      return
    }
    const position = element.scrollLeft / element.clientWidth
    if (Math.abs(position - Math.round(position)) > 0.02) return
    target.current = null
    choose(Math.round(position))
    // El lector de pantalla empieza por el título de la pestaña nueva.
    if (!element.contains(document.activeElement) || document.activeElement?.closest('[inert]')) {
      element.querySelector<HTMLElement>('[data-active] [data-screen-title]')?.focus({ preventScroll: true })
    }
  }

  return (
    <div
      ref={pager}
      className={css.pager}
      onTouchStart={() => {
        target.current = null
        setAll(true)
      }}
      onScroll={(event) => {
        const element = event.currentTarget
        // También llegan los desplazamientos de dentro de cada pestaña.
        if (event.target !== element || !element.clientWidth) return
        const position = element.scrollLeft / element.clientWidth
        tabProgress.set(position)
        if (target.current === null) choose(Math.round(position))
        clearTimeout(settling.current)
        const going = target.current !== null && Math.abs(element.scrollLeft - target.current) > 2
        settling.current = window.setTimeout(settle, going ? STUCK : SETTLE)
      }}
    >
      {tabs.map((tab, position) => (
        <Panel key={tab.path} path={tab.path} active={position === index} near={Math.abs(position - index) <= 1}>
          {(all || position === index) && screens[tab.path]}
        </Panel>
      ))}
    </div>
  )
}

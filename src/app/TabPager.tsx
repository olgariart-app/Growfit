import { useReducedMotion } from 'motion/react'
import { memo, startTransition, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, type Location } from 'react-router'
import { PanelProvider } from '@/design/panel'
import { isSystemTransition, tabs, type TabPath } from './navigation'
import { shownTab, tabProgress } from './tabProgress'
import css from './TabPager.module.css'

/** Lo que se espera a montar las demás pestañas: antes acaba la animación de entrada. */
const REST_DELAY = 500
/** Sin noticias del desplazamiento durante este tiempo, se da por terminado. */
const SETTLE = 90
/** Si va solo hacia una pestaña, se le espera más: con el iPhone ocupado puede tardar en dar el siguiente paso. */
const STUCK = 500
/** Tras encajar, lo que se espera a preparar el 3D de al lado: construirlo en pleno movimiento da tirones. */
const PREPARE_DELAY = 350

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
export function TabPager({ location, screens }: { location: Location; screens: Record<TabPath, ReactNode> }) {
  const navigate = useNavigate()
  const still = useReducedMotion() ?? false
  const pager = useRef<HTMLDivElement>(null)
  /** Posición a la que se va sin el dedo. Mientras exista, las pestañas del camino no cuentan como elegidas. */
  const target = useRef<number | null>(null)
  const settling = useRef(0)
  const [all, setAll] = useState(false)
  const { pathname: path, key } = location
  const swiped = (location.state as { swiped?: true } | null)?.swiped ?? false
  const index = tabs.findIndex((tab) => tab.path === path)
  // La pestaña a la vista cambia aquí al momento. La dirección va detrás: esperarla dejaría la página peleando con el dedo.
  const [shown, setShown] = useState(index)
  const latest = useRef(index)
  const [settled, setSettled] = useState(index)
  const preparing = useRef(0)

  const show = (next: number) => {
    if (next === latest.current || !tabs[next]) return
    latest.current = next
    shownTab.set(next)
    setShown(next)
  }

  useLayoutEffect(() => {
    const element = pager.current
    if (!element) return
    const place = () => {
      target.current = null
      element.scrollLeft = latest.current * element.clientWidth
      tabProgress.set(latest.current)
    }
    place()
    shownTab.set(latest.current)
    // Al girar el iPhone cambia el ancho y hay que volver a encajar.
    const resizer = new ResizeObserver(place)
    resizer.observe(element)
    const rest = setTimeout(() => startTransition(() => setAll(true)), REST_DELAY)
    return () => {
      resizer.disconnect()
      clearTimeout(rest)
      clearTimeout(settling.current)
      clearTimeout(preparing.current)
    }
  }, [])

  useLayoutEffect(() => {
    const element = pager.current
    // Si la ha cambiado el dedo, la página ya está ahí o incluso más allá: esta dirección puede llegar tarde.
    if (!element || swiped || latest.current === index) return
    show(index)
    setAll(true)
    const left = index * element.clientWidth
    target.current = left
    element.scrollTo({ left, behavior: still || isSystemTransition() ? 'instant' : 'smooth' })
  }, [index, key, swiped, still])

  const settle = () => {
    const element = pager.current
    if (!element?.clientWidth) return
    // Va camino de otra pestaña y se ha parado antes de llegar.
    if (target.current !== null && Math.abs(element.scrollLeft - target.current) > 2) {
      settling.current = window.setTimeout(() => latestSettle.current(), STUCK)
      element.scrollTo({ left: target.current, behavior: still ? 'instant' : 'smooth' })
      return
    }
    const position = element.scrollLeft / element.clientWidth
    if (Math.abs(position - Math.round(position)) > 0.02) return
    const arrived = target.current !== null
    target.current = null
    show(Math.round(position))
    const tab = tabs[latest.current]
    // Sin apuntar cada paso en el historial: si no, el gesto de volver del iPhone recorrería las pestañas.
    if (tab && tab.path !== path) void navigate(tab.path, { replace: true, state: { swiped: true } })
    clearTimeout(preparing.current)
    preparing.current = window.setTimeout(() => startTransition(() => setSettled(latest.current)), PREPARE_DELAY)
    // Si se ha tocado la barra, el lector de pantalla empieza por el título de la pestaña nueva.
    if (!arrived) return
    if (!element.contains(document.activeElement) || document.activeElement?.closest('[inert]')) {
      element.querySelector<HTMLElement>('[data-active] [data-screen-title]')?.focus({ preventScroll: true })
    }
  }

  // Los temporizadores usan siempre la última versión, con la dirección al día.
  const latestSettle = useRef(settle)
  useLayoutEffect(() => {
    latestSettle.current = settle
  })

  return (
    <div
      ref={pager}
      className={css.pager}
      onTouchStart={() => {
        target.current = null
        clearTimeout(preparing.current)
        setAll(true)
      }}
      onTouchEnd={() => {
        clearTimeout(settling.current)
        settling.current = window.setTimeout(() => latestSettle.current(), SETTLE)
      }}
      onScroll={(event) => {
        const element = event.currentTarget
        // También llegan los desplazamientos de dentro de cada pestaña.
        if (event.target !== element || !element.clientWidth) return
        const position = element.scrollLeft / element.clientWidth
        tabProgress.set(position)
        if (target.current === null) show(Math.round(position))
        clearTimeout(settling.current)
        const going = target.current !== null && Math.abs(element.scrollLeft - target.current) > 2
        settling.current = window.setTimeout(() => latestSettle.current(), going ? STUCK : SETTLE)
      }}
    >
      {tabs.map((tab, position) => (
        <Panel key={tab.path} path={tab.path} active={position === shown} near={Math.abs(position - settled) <= 1}>
          {(all || position === shown) && screens[tab.path]}
        </Panel>
      ))}
    </div>
  )
}

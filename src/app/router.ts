import { createHashRouter, createMemoryRouter, type RouteObject } from 'react-router'
import { ownsBackGesture } from '@/core/pwa/platform'
import { tabs } from './navigation'

const current = () => window.location.hash.slice(1) || '/'

/**
 * En la app instalada en el iPhone, el historial lo lleva el enrutador y no el navegador. Con historial, iOS añade su
 * propio gesto de lado: arrastra la página entera, con una captura de la anterior debajo o en negro si no la tiene, y
 * choca con el paso entre pestañas. La dirección se sigue escribiendo, para volver al mismo sitio al recargar.
 */
export function createAppRouter(routes: RouteObject[]) {
  if (!ownsBackGesture()) return createHashRouter(routes)
  const router = createMemoryRouter(routes, { initialEntries: [current()] })
  // `null` en lugar del estado: aquí la dirección es solo un apunte.
  const write = () => {
    const { pathname, search } = router.state.location
    if (pathname + search !== current()) window.history.replaceState(null, '', `#${pathname}${search}`)
  }
  router.subscribe(write)
  // Hasta que se cierre del todo, la app puede arrastrar entradas de una versión anterior a la 0.21.1. Volver a una de
  // ellas no mueve nada: se deja la pantalla donde está.
  window.addEventListener('popstate', write)
  if (window.history.length > 1) guardEdges((path) => void router.navigate(path, { replace: true }), () => router.state.location.pathname)
  return router
}

/** Ancho del borde desde el que iOS empieza su gesto. */
const EDGE = 20
const DISTANCE = 44

/**
 * Con esas entradas antiguas, iOS sigue ofreciendo su gesto desde los bordes. Se le quita el toque y se hace aquí el
 * cambio de pestaña. En las pantallas con «Volver» ya lo hace `Screen`.
 */
function guardEdges(go: (path: string) => void, path: () => string) {
  let start: { x: number; y: number; tab: number } | null = null
  const begin = (event: TouchEvent) => {
    const touch = event.touches[0]
    start = null
    if (!touch || event.touches.length > 1 || (event.target as Element).closest('nav, dialog')) return
    if (touch.clientX > EDGE && touch.clientX < window.innerWidth - EDGE) return
    event.preventDefault()
    start = { x: touch.clientX, y: touch.clientY, tab: tabs.findIndex((tab) => tab.path === path()) }
  }
  const move = (event: TouchEvent) => {
    const touch = event.touches[0]
    if (!start || !touch) return
    const moved = touch.clientX - start.x
    if (Math.abs(moved) < DISTANCE || Math.abs(moved) < Math.abs(touch.clientY - start.y)) return
    const next = start.tab < 0 ? undefined : tabs[start.tab + (moved < 0 ? 1 : -1)]
    start = null
    if (next) go(next.path)
  }
  document.addEventListener('touchstart', begin, { passive: false })
  document.addEventListener('touchmove', move, { passive: true })
}

import { createHashRouter, createMemoryRouter, type RouteObject } from 'react-router'
import { ownsBackGesture } from '@/core/pwa/platform'

const current = () => window.location.hash.slice(1) || '/'

/**
 * En la app instalada en el iPhone, el historial lo lleva el enrutador y no el navegador. Con historial, iOS añade su
 * propio gesto de lado: arrastra la página entera, con una captura de la anterior debajo o en negro si no la tiene, y
 * choca con el paso entre pestañas. La dirección se sigue escribiendo, para volver al mismo sitio al recargar.
 */
export function createAppRouter(routes: RouteObject[]) {
  if (!ownsBackGesture()) return createHashRouter(routes)
  const router = createMemoryRouter(routes, { initialEntries: [current()] })
  router.subscribe(({ location: { pathname, search } }) => {
    if (pathname + search !== current()) window.history.replaceState(null, '', `#${pathname}${search}`)
  })
  window.addEventListener('hashchange', () => void router.navigate(current()))
  return router
}

export const tabs = [
  { path: '/', label: 'Inicio' },
  { path: '/entrenamientos', label: 'Entrenar' },
  { path: '/cultivo', label: 'Cultivo' },
  { path: '/progreso', label: 'Progreso' },
  { path: '/perfil', label: 'Perfil' },
] as const

export type TabPath = (typeof tabs)[number]['path']

export const isTab = (path: string) => tabs.some((tab) => tab.path === path)

const depth = (path: string) => (isTab(path) ? 0 : path.split('/').length - 1)

export type TransitionKind = 'none' | 'tab-forward' | 'tab-back' | 'push' | 'pop'

export function transitionBetween(from: string, to: string): TransitionKind {
  if (from === to) return 'none'
  const difference = depth(to) - depth(from)
  if (difference !== 0) return difference > 0 ? 'push' : 'pop'
  const index = (path: string) => tabs.findIndex((tab) => tab.path === path)
  return index(to) > index(from) ? 'tab-forward' : 'tab-back'
}

// Al deslizar desde el borde, iOS ya anima el retroceso. Repetir la animación
// daría un doble movimiento, así que esa navegación se hace sin transición.
// Este módulo se importa antes que el enrutador para oír «popstate» primero.
let handledBySystem = false
window.addEventListener('popstate', (event) => {
  handledBySystem = event.hasUAVisualTransition === true
  setTimeout(() => {
    handledBySystem = false
  }, 100)
})
export const isSystemTransition = () => handledBySystem

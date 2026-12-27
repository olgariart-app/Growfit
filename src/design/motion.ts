import type { Transition } from 'motion/react'

/** Curvas y muelles compartidos. Abrir es expresivo; cerrar es siempre más corto. */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  in: [0.5, 0, 0.75, 0],
} as const

export const spring = {
  /** Paneles que siguen al dedo. */
  sheet: { type: 'spring', stiffness: 380, damping: 38, mass: 0.9 },
  /** Indicadores que viajan entre opciones. */
  indicator: { type: 'spring', stiffness: 480, damping: 38 },
  /** Menús y avisos pequeños. */
  pop: { type: 'spring', stiffness: 520, damping: 34 },
} satisfies Record<string, Transition>

export const timing = {
  tab: { duration: 0.26, ease: ease.out },
  push: { duration: 0.42, ease: ease.out },
  close: { duration: 0.2, ease: ease.in },
  expand: { duration: 0.34, ease: ease.out },
  collapse: { duration: 0.24, ease: ease.out },
  fade: { duration: 0.2, ease: 'easeOut' },
} satisfies Record<string, Transition>

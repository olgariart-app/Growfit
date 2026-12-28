import { motionValue } from 'motion/react'

/** Dónde está la vista entre las cinco pestañas: 1,5 es a medio camino entre la segunda y la tercera. */
export const tabProgress = motionValue(0)

/** La pestaña a la vista. Cambia al cruzar la mitad, antes que la dirección. */
export const shownTab = motionValue(0)

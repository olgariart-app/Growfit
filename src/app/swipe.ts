/** Menos que esto es un dedo que tiembla. */
const SLOP = 12
/** El recorrido tiene que ser claramente horizontal: en la duda, es desplazamiento. */
const SLANT = 1.6

export function swipeAxis(x: number, y: number): 'horizontal' | 'vertical' | null {
  if (Math.hypot(x, y) < SLOP) return null
  return Math.abs(x) > Math.abs(y) * SLANT ? 'horizontal' : 'vertical'
}

const SHARE = 0.24
const FLICK = { distance: 48, speed: 0.45 }

/** Pestaña a la que lleva el gesto, o `null` si ha sido corto o no hay otra en ese lado. */
export function swipeTarget(index: number, count: number, moved: number, milliseconds: number, width: number): number | null {
  const distance = Math.abs(moved)
  const flick = distance >= FLICK.distance && distance / Math.max(1, milliseconds) >= FLICK.speed
  if (distance < width * SHARE && !flick) return null
  const next = index + (moved < 0 ? 1 : -1)
  return next >= 0 && next < count ? next : null
}

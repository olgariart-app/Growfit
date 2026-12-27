import type { CSSProperties } from 'react'
import type { RoutineColor, Zone } from '../domain/zones'

const hues: Record<Zone, number> = {
  push: 245,
  back: 162,
  arms: 300,
  legs: 58,
  glutes: 352,
  core: 98,
  cardio: 25,
  full: 205,
  empty: 285,
}
/** Claridad y croma del pastel; todos dejan leer texto oscuro encima. */
const shades = [
  [0.87, 0.085],
  [0.93, 0.05],
  [0.8, 0.105],
] as const

/** Pastel de fondo, tinta para el texto y un tono fuerte para rayas y bordes finos. */
export function routineStyle({ zone, shade }: RoutineColor): CSSProperties {
  const hue = hues[zone]
  const [light, chroma] = shades[shade] ?? shades[0]
  return {
    '--routine': `oklch(${light} ${zone === 'empty' ? 0.02 : chroma} ${hue})`,
    '--routine-ink': `oklch(0.3 0.07 ${hue})`,
    '--routine-strong': `oklch(${light - 0.2} ${zone === 'empty' ? 0.04 : 0.15} ${hue})`,
  } as CSSProperties
}

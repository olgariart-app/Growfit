import type { CSSProperties } from 'react'
import type { RoutineColor } from '../domain/zones'

/** Claridad y croma del pastel; todos dejan leer texto oscuro encima. */
const shades = [
  [0.87, 0.085],
  [0.93, 0.05],
  [0.8, 0.105],
] as const

/** Pastel de fondo, tinta para el texto, tono fuerte para sombras y bordes finos, y los dos tonos de los iconos. */
export function routineStyle({ tint, shade }: RoutineColor): CSSProperties {
  const [light, chroma] = shades[shade] ?? shades[0]
  const hue = `var(--tint-${tint ?? 'violet'})`
  return {
    '--routine': `oklch(${light} ${tint ? chroma : 0.02} ${hue})`,
    '--routine-ink': `oklch(0.3 0.07 ${hue})`,
    '--routine-worked': `oklch(0.56 ${tint ? 0.17 : 0.04} ${hue})`,
    '--routine-rest': `oklch(0.8 ${tint ? 0.045 : 0.015} ${hue})`,
    '--routine-strong': `oklch(${light - 0.2} ${tint ? 0.15 : 0.04} ${hue})`,
  } as CSSProperties
}

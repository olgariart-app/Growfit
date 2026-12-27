import { Color, type BufferGeometry } from 'three'
import type { PlantColor, Ramp } from '../domain/colors'
import type { Species } from './species'

/** Cuánto se tiñen las hojas y la yema de la punta, que es lo que más se ve en el brote. */
const FOLIAGE = 0.24
export const BUD = 0.75

const luminance = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b

/** Repinta los vértices conservando el modelado: lo más oscuro de la pieza pasa a la base y lo más claro, a la punta. */
function ramp(geometry: BufferGeometry, tones: Ramp, lighten = 0) {
  const colors = geometry.getAttribute('color')
  const [base, main, tip] = tones.map((tone) => new Color(tone).lerp(new Color('#ffffff'), lighten)) as [Color, Color, Color]
  const levels = Array.from({ length: colors.count }, (_, i) => luminance(colors.getX(i), colors.getY(i), colors.getZ(i)))
  const low = levels.reduce((a, b) => Math.min(a, b), Infinity)
  const range = levels.reduce((a, b) => Math.max(a, b), 0) - low || 1
  const color = new Color()
  levels.forEach((level, i) => {
    const t = (level - low) / range
    if (t < 0.6) color.copy(base).lerp(main, t / 0.6)
    else color.copy(main).lerp(tip, (t - 0.6) / 0.4)
    colors.setXYZ(i, color.r, color.g, color.b)
  })
}

export function tint(geometry: BufferGeometry, tone: string, amount: number) {
  const colors = geometry.getAttribute('color')
  const target = new Color(tone)
  const color = new Color()
  for (let i = 0; i < colors.count; i++) {
    color.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i)).lerp(target, amount)
    colors.setXYZ(i, color.r, color.g, color.b)
  }
}

/** Aplica la variante a la planta entera, del tallo a la flor. Los centros y el suelo no cambian. */
export function recolor(plan: Species, { tones }: PlantColor) {
  if (!tones) return
  const done = new Set<BufferGeometry>()
  const once = (geometry: BufferGeometry, paint: () => void) => {
    if (done.has(geometry)) return
    done.add(geometry)
    paint()
  }
  plan.stalks.forEach(({ geometry, pieces, head }, index) => {
    once(geometry, () => tint(geometry, tones.foliage, FOLIAGE))
    for (const { geometry: piece, finish } of pieces)
      once(piece, () => {
        if (finish === 'petal') ramp(piece, tones.petal)
        else if (tones.leaf) ramp(piece, tones.leaf)
        else tint(piece, tones.foliage, FOLIAGE)
      })
    for (const { geometry: piece, finish } of head?.pieces ?? [])
      once(piece, () => {
        // Varias flores del mismo color no son idénticas.
        if (finish === 'petal') ramp(piece, tones.petal, index * 0.07)
        else if (finish === 'leaf') tint(piece, tones.foliage, FOLIAGE)
      })
  })
  plan.accent = [tones.petal[2], plan.accent[1]]
}

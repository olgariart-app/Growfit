import { BufferAttribute, BufferGeometry, Color, type Curve, type Vector3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Piezas «infladas»: hojas, pétalos, tallos y cúpulas de volumen redondeado y sin aristas.
 * Se generan por código, así que no hay modelos que descargar.
 */

const clamp = (value: number) => Math.min(1, Math.max(0, value))
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from || 1))
  return t * t * (3 - 2 * t)
}

/** Finura de las piezas que se crean dentro de `withDetail`. En el jardín hay muchas a la vez y se ven pequeñas. */
let fineness = 1
export function withDetail<T>(detail: number, make: () => T): T {
  const before = fineness
  fineness = detail
  try {
    return make()
  } finally {
    fineness = before
  }
}
const steps = (count: number, least: number) => Math.max(least, Math.round(count * fineness))

const mix = (a: number, b: number, t: number) => a + (b - a) * t

function toGeometry(positions: number[], colors: number[], index: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export interface Tones {
  /** Donde nace la pieza: más oscuro y saturado, como una sombra de contacto. */
  base: string
  main: string
  tip: string
}

export interface BladeShape extends Tones {
  length: number
  width: number
  thickness: number
  /** Dónde está la parte más ancha, de 0 (base) a 1 (punta). */
  widest: number
  /** 0,5 da una punta redonda; cerca de 1, afilada. */
  point: number
  /** Parte del largo que es rabillo. */
  stalk?: number
  stalkRadius?: number
  /** Hondura del nervio central, de 0 a 1. */
  crease?: number
  /** Giro de la punta respecto a la base, en radianes. Positivo hacia arriba. */
  bend?: number
  /** Cuánto suben los bordes. */
  cup?: number
  /** Sombra de contacto en los bordes, de 0 a 1: separa los pétalos que se tocan. */
  edge?: number
  /** Desde qué parte del largo empieza el color de la punta. */
  tipFrom?: number
  detail?: number
}

/** Hoja o pétalo que nace en el origen y crece hacia +Z, con la cara buena hacia +Y. */
export function blade(shape: BladeShape): BufferGeometry {
  const { length, width, thickness, widest, point, stalk = 0, stalkRadius = 0.03, crease = 0, bend = 0, cup = 0, edge = 0, tipFrom = 0.45, detail = 1 } = shape
  const rings = steps(24 * detail, 4)
  const sides = steps(26 * detail, 6)
  // u^a (1-u)^point tiene su máximo en a / (a + point)
  const a = (widest * point) / (1 - widest)
  const peak = widest ** a * (1 - widest) ** point
  const outline = (u: number) => (u <= 0 || u >= 1 ? 0 : (u ** a * (1 - u) ** point) / peak)

  const base = new Color(shape.base)
  const main = new Color(shape.main)
  const tip = new Color(shape.tip)
  const color = new Color()
  const positions = [0, 0, 0]
  const colors = [base.r, base.g, base.b]
  const index: number[] = []

  let y = 0
  let z = 0
  let previous = 0
  for (let i = 1; i <= rings; i++) {
    const last = i === rings
    const u = (1 - Math.cos((Math.PI * i) / rings)) / 2
    const angle = bend * (u * 0.35 + u * u * 0.65)
    const step = (u - previous) * length
    y += Math.sin(angle) * step
    z += Math.cos(angle) * step
    previous = u
    if (last) {
      positions.push(0, y, z)
      colors.push(tip.r, tip.g, tip.b)
      break
    }
    const inBlade = clamp((u - stalk) / (1 - stalk))
    const form = outline(inBlade)
    const round = stalk > 0 ? stalkRadius * (1 - smooth(stalk, stalk + 0.3, u) * 0.75) * Math.min(1, u * 40) : 0
    const half = Math.max(round, (form * width) / 2)
    const depth = Math.max(round, (Math.sqrt(form) * thickness) / 2)
    const flat = smooth(stalk * 0.9, stalk + 0.25, u)
    for (let j = 0; j < sides; j++) {
      const turn = (Math.PI * 2 * j) / sides
      const across = Math.cos(turn)
      const side = Math.sin(turn)
      const fold = crease * flat * (1 - Math.abs(across)) ** 7
      const rise = Math.sign(side) * Math.abs(side) ** mix(1, 0.82, flat) * depth * (1 - fold)
      const lift = cup * half * across * across * flat
      const up = rise + lift
      positions.push(across * half, y + Math.cos(angle) * up, z - Math.sin(angle) * up)
      color.copy(base).lerp(main, smooth(0, 0.42, u)).lerp(tip, smooth(tipFrom, 1, u))
      const rim = edge * Math.abs(across) ** 4 * (1 - smooth(0.35, 0.95, u))
      color.lerp(base, Math.min(1, fold * 0.45 + rim + smooth(0.15, -0.6, side) * 0.35))
      colors.push(color.r, color.g, color.b)
    }
  }

  const ring = (i: number, j: number) => 1 + (i - 1) * sides + (j % sides)
  const end = positions.length / 3 - 1
  for (let j = 0; j < sides; j++) {
    index.push(0, ring(1, j + 1), ring(1, j))
    for (let i = 1; i < rings - 1; i++) {
      index.push(ring(i, j), ring(i + 1, j + 1), ring(i + 1, j), ring(i, j), ring(i, j + 1), ring(i + 1, j + 1))
    }
    index.push(ring(rings - 1, j), ring(rings - 1, j + 1), end)
  }
  return toGeometry(positions, colors, index)
}

/** Sólido de revolución a partir de un perfil [radio, altura], de abajo arriba y con el eje cerrado. */
export function turned(profile: [number, number][], tones: Tones, segments = 48): BufferGeometry {
  const sides = steps(segments, 6)
  const base = new Color(tones.base)
  const main = new Color(tones.main)
  const tip = new Color(tones.tip)
  const color = new Color()
  const positions: number[] = []
  const colors: number[] = []
  const index: number[] = []
  const bottom = profile[0]?.[1] ?? 0
  const top = profile.at(-1)?.[1] ?? 1
  for (const [radius, height] of profile) {
    const t = (height - bottom) / (top - bottom)
    color.copy(base).lerp(main, smooth(0, 0.5, t)).lerp(tip, smooth(0.5, 1, t))
    for (let j = 0; j < sides; j++) {
      const turn = (Math.PI * 2 * j) / sides
      positions.push(Math.cos(turn) * radius, height, Math.sin(turn) * radius)
      colors.push(color.r, color.g, color.b)
    }
  }
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const next = (j + 1) % sides
      const [p, q, r, s] = [i * sides + j, i * sides + next, (i + 1) * sides + j, (i + 1) * sides + next]
      index.push(p, r, s, p, s, q)
    }
  const welded = mergeVertices(toGeometry(positions, colors, index).deleteAttribute('normal'), 1e-5)
  welded.computeVertexNormals()
  return welded
}

/** Cúpula o bola achatada. `squash` es la altura respecto al radio. */
export const dome = (radius: number, squash: number, tones: Tones, detail = 1) => {
  const rows = steps(20 * detail, 4)
  return turned(
    Array.from({ length: rows + 1 }, (_, i): [number, number] => {
      const turn = (Math.PI * i) / rows
      return [Math.sin(turn) * radius, -Math.cos(turn) * radius * squash]
    }),
    tones,
    Math.round(32 * detail),
  )
}

/** Disco grueso de canto redondo; la cara de arriba queda en y = 0. */
export function puck(radius: number, height: number, tones: Tones): BufferGeometry {
  const profile: [number, number][] = [[0, -height]]
  const edge = height * 0.5
  for (let i = 0; i <= 18; i++) {
    const turn = -Math.PI / 2 + (Math.PI * i) / 18
    // Superelipse: canto lleno, no un simple semicírculo.
    const out = Math.abs(Math.cos(turn)) ** 0.72
    const up = Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** 0.8
    profile.push([radius - edge + out * edge, -edge + up * edge])
  }
  profile.push([radius * 0.55, height * 0.035], [radius * 0.2, height * 0.06], [0, height * 0.06])
  return turned(profile, tones, 96)
}

export function tube(curve: Curve<Vector3>, radius: (t: number) => number, tones: Tones, ringCount = 22, sideCount = 14): BufferGeometry {
  const rings = steps(ringCount, 4)
  const sides = steps(sideCount, 5)
  const frames = curve.computeFrenetFrames(rings)
  const base = new Color(tones.base)
  const main = new Color(tones.main)
  const tip = new Color(tones.tip)
  const color = new Color()
  const positions: number[] = []
  const colors: number[] = []
  const index: number[] = []
  for (let i = 0; i <= rings; i++) {
    const t = i / rings
    const center = curve.getPointAt(t)
    const normal = frames.normals[i]
    const binormal = frames.binormals[i]
    if (!normal || !binormal) continue
    const size = radius(t)
    color.copy(base).lerp(main, smooth(0, 0.35, t)).lerp(tip, smooth(0.5, 1, t))
    for (let j = 0; j < sides; j++) {
      const turn = (Math.PI * 2 * j) / sides
      const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size]
      positions.push(center.x + normal.x * c + binormal.x * s, center.y + normal.y * c + binormal.y * s, center.z + normal.z * c + binormal.z * s)
      colors.push(color.r, color.g, color.b)
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++) {
      const next = (j + 1) % sides
      const [p, q, r, s] = [i * sides + j, i * sides + next, (i + 1) * sides + j, (i + 1) * sides + next]
      index.push(p, q, s, p, s, r)
    }
  // Remate redondo arriba, por si no lleva nada encima.
  const cap = positions.length / 3
  const end = curve.getPointAt(1)
  const direction = curve.getTangentAt(1)
  const size = radius(1)
  positions.push(end.x + direction.x * size * 0.6, end.y + direction.y * size * 0.6, end.z + direction.z * size * 0.6)
  colors.push(tip.r, tip.g, tip.b)
  for (let j = 0; j < sides; j++) index.push(rings * sides + j, rings * sides + ((j + 1) % sides), cap)
  return toGeometry(positions, colors, index)
}

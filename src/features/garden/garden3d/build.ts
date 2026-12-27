import { BufferAttribute, BufferGeometry, Color, Euler, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { smooth, type Tones } from '@/features/growth/plant3d/shapes'

export type Finish = 'leaf' | 'petal' | 'gloss'

export interface Part {
  geometry: BufferGeometry
  finish: Finish
}

/** Un elemento listo para dibujar: base en y = 0, centrado y mirando a +Z. */
export interface Model {
  parts: Part[]
  /** Huella en el suelo, para que dos elementos no se pisen. */
  radius: number
  height: number
}

export type Point = [x: number, y: number, z: number]

interface Pose {
  at?: Point
  /** Orden YXZ: primero hacia dónde mira, luego cuánto se inclina. */
  turn?: Point
  size?: number | Point
}

/** Azar repetible: el mismo elemento sale siempre igual. */
export function random(seed: number) {
  let state = seed * 2654435761
  return (from = 0, to = 1) => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return from + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from)
  }
}

export const matrix = ({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Pose) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn, 'YXZ')),
    typeof size === 'number' ? new Vector3(size, size, size) : new Vector3(...size),
  )

/** Junta piezas sueltas y las funde en una sola geometría por acabado. */
export class Builder {
  private pieces: Record<Finish, BufferGeometry[]> = { leaf: [], petal: [], gloss: [] }

  add(finish: Finish, geometry: BufferGeometry, pose: Pose | Matrix4 = {}) {
    this.pieces[finish].push(geometry.clone().applyMatrix4(pose instanceof Matrix4 ? pose : matrix(pose)))
    return this
  }

  /** `contact`: hasta qué altura se oscurece la base, como la sombra de apoyarse en el suelo. */
  model(radius: number, height: number, contact = 0.16): Model {
    const parts: Part[] = []
    for (const finish of ['leaf', 'petal', 'gloss'] as const) {
      const pieces = this.pieces[finish]
      const geometry = pieces.length > 0 && mergeGeometries(pieces)
      if (!geometry) continue
      const position = geometry.getAttribute('position')
      const color = geometry.getAttribute('color')
      for (let i = 0; contact > 0 && i < color.count; i++) {
        const light = 0.62 + 0.38 * smooth(-0.02, contact, position.getY(i))
        color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light)
      }
      parts.push({ geometry, finish })
    }
    return { parts, radius, height }
  }
}

function paint(geometry: BufferGeometry, tones: Tones, level: (x: number, y: number, z: number, i: number) => number) {
  const position = geometry.getAttribute('position')
  const [base, main, tip] = [new Color(tones.base), new Color(tones.main), new Color(tones.tip)]
  const color = new Color()
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const t = level(position.getX(i), position.getY(i), position.getZ(i), i)
    color.copy(base).lerp(main, smooth(0, 0.5, t)).lerp(tip, smooth(0.5, 1, t)).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  return geometry
}

/** Bloque de cantos redondos, centrado en el origen. */
export function block(width: number, height: number, depth: number, round: number, tones: Tones, segments = 2) {
  const box = new RoundedBoxGeometry(width, height, depth, segments, round)
  box.deleteAttribute('uv')
  const geometry = mergeVertices(box)
  return paint(geometry, tones, (_, y) => 0.5 + (y / height) * 0.9)
}

export type Ball = [x: number, y: number, z: number, radius: number]

/** Puntos repartidos por igual en una esfera. */
export const spread = (count: number, spin = 0): Vector3[] =>
  Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count
    const around = i * 2.399963 + spin
    const flat = Math.sqrt(1 - y * y)
    return new Vector3(Math.cos(around) * flat, y, Math.sin(around) * flat)
  })

interface LumpShape {
  balls: Ball[]
  tones: Tones
  /** Bultos redondos sobre la superficie, con el surco más oscuro. */
  bumps?: { count: number; height: number }
  detail?: number
  seed?: number
}

/** Volumen blando que envuelve varias bolas: copas, arbustos y pompones. Se modela desde su centro. */
export function lump({ balls, tones, bumps, detail = 9, seed = 1 }: LumpShape): BufferGeometry {
  const geometry = mergeVertices(new IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'))
  const center = balls.reduce((sum, [x, y, z]) => sum.add(new Vector3(x, y, z)), new Vector3()).divideScalar(balls.length)
  const knobs = bumps ? spread(bumps.count, seed) : []
  const reach = bumps ? 2.1 / Math.sqrt(bumps.count) : 1
  const position = geometry.getAttribute('position')
  const creases: number[] = []
  const direction = new Vector3()
  const offset = new Vector3()
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize()
    let total = 0
    let weight = 0
    for (const [x, y, z, radius] of balls) {
      offset.set(x, y, z).sub(center)
      const along = offset.dot(direction)
      const inside = radius * radius - offset.lengthSq() + along * along
      const far = inside > 0 ? along + Math.sqrt(inside) : along * 0.6
      // Media que se inclina por la más lejana: une las bolas sin arista.
      const pull = Math.exp(far * 14)
      total += far * pull
      weight += pull
    }
    let bump = 0
    for (const knob of knobs) bump = Math.max(bump, 1 - (Math.acos(Math.min(1, direction.dot(knob))) / reach) ** 2)
    const radius = Math.max(0.02, total / weight) + (bumps ? (Math.sqrt(Math.max(0, bump)) - 0.7) * bumps.height : 0)
    creases.push(bumps ? 1 - Math.max(0, bump) : 0)
    position.setXYZ(i, center.x + direction.x * radius, center.y + direction.y * radius, center.z + direction.z * radius)
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  return paint(geometry, tones, (_, y, __, i) => 0.15 + (0.85 * (y - min.y)) / (max.y - min.y) - (creases[i] ?? 0) * 0.55)
}

interface StoneShape {
  size: Point
  tones: Tones
  seed: number
  detail?: number
  /** Cuántas caras talla: menos, más angulosa. */
  faces?: number
  /** Color del musgo de la cara de arriba. */
  moss?: string
}

/** Piedra de caras suaves: una bola tallada por planos con las aristas gastadas. Apoya en y = 0. */
export function stone({ size, tones, seed, detail = 7, faces = 13, moss }: StoneShape): BufferGeometry {
  const pick = random(seed)
  const geometry = mergeVertices(new IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'))
  const planes = spread(faces, seed).map((normal) => ({
    normal: normal.add(new Vector3(pick(-0.25, 0.25), pick(-0.25, 0.25), pick(-0.25, 0.25))).normalize(),
    distance: pick(0.74, 1),
  }))
  const position = geometry.getAttribute('position')
  const direction = new Vector3()
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize()
    let near = 0
    for (const { normal, distance } of planes) near += Math.max(0, direction.dot(normal) / distance) ** 13
    direction.multiplyScalar(near ** (-1 / 13))
    position.setXYZ(i, (direction.x * size[0]) / 2, (direction.y * size[1]) / 2, (direction.z * size[2]) / 2)
  }
  geometry.computeBoundingBox()
  geometry.translate(0, -geometry.boundingBox!.min.y - size[1] * 0.06, 0)
  geometry.computeVertexNormals()
  const normal = geometry.getAttribute('normal')
  paint(geometry, tones, (_, y, __, i) => 0.1 + (y / size[1]) * 0.55 + normal.getY(i) * 0.3)
  if (moss) {
    const color = geometry.getAttribute('color')
    const green = new Color(moss)
    const mixed = new Color()
    for (let i = 0; i < color.count; i++) {
      const wave = Math.sin(position.getX(i) * 9 + seed) * 0.12 + Math.sin(position.getZ(i) * 11) * 0.1
      mixed.fromBufferAttribute(color, i).lerp(green, smooth(0.5, 0.78, normal.getY(i) + wave) * 0.95)
      color.setXYZ(i, mixed.r, mixed.g, mixed.b)
    }
  }
  return geometry
}

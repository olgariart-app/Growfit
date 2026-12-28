import { CatmullRomCurve3, Color, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SpeciesId } from '@/core/db/schema'
import { blade, dome, tube, turned, type BladeShape, type Tones } from './shapes'

export type Finish = 'leaf' | 'petal' | 'gloss'

/** Una pieza sujeta a un tallo. Aparece entre `from` y `to`, en fases (0 solo tierra, 5 florecida). */
export interface Piece {
  geometry: BufferGeometry
  finish: Finish
  /** Punto del tallo, de 0 a 1. */
  at: number
  /** Hacia dónde mira, en radianes alrededor del tallo. */
  yaw: number
  /** Inclinación final: 0 es horizontal y π/2, vertical. */
  pitch: number
  /** Inclinación al nacer. La pieza se abre mientras crece. */
  closed?: number
  /** Giro sobre su propio eje, para enseñar la cara de la hoja. */
  roll?: number
  /** Separación del eje. */
  out?: number
  size?: number
  from: number
  to: number
}

export interface Stalk {
  geometry: BufferGeometry
  curve: CatmullRomCurve3
  /** Dónde nace, respecto al centro. */
  root: Vector3
  from: number
  to: number
  pieces: Piece[]
  /** `false` si la punta no lleva yema verde. */
  bud?: boolean
  /** Flor en la punta. `tilt` la gira hacia quien mira. */
  head?: { tilt: number; yaw: number; pieces: Piece[] }
}

export interface Species {
  id: SpeciesId
  name: string
  /** Altura aproximada de la planta florecida; sirve para encuadrar. */
  height: number
  stalks: Stalk[]
  /** Florecillas del suelo. */
  accent: [petal: string, center: string]
}

const TAU = Math.PI * 2
const GREEN: Tones = { base: '#24602b', main: '#428f3b', tip: '#5da64a' }
const DEEP: Tones = { base: '#1d5529', main: '#357f39', tip: '#4f9c45' }
const LIME: Tones = { base: '#3f862c', main: '#6db23c', tip: '#86c44c' }
const STEM: Tones = { base: '#2f7433', main: '#41893c', tip: '#4f9743' }

const path = (...points: [number, number, number][]) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)))

const leaf = (shape: Partial<BladeShape>): BufferGeometry =>
  blade({ ...GREEN, length: 1.1, width: 0.56, thickness: 0.17, widest: 0.5, point: 0.72, stalk: 0.2, stalkRadius: 0.05, crease: 0.55, bend: -0.7, cup: 0.12, ...shape })

function stem(curve: CatmullRomCurve3, thick: number, tones = STEM) {
  return tube(curve, (t) => thick * (1.25 - 0.4 * t), tones)
}

/** Corona de pétalos. Los pares van un poco por delante para que se monten sin cortarse. */
function crown(count: number, geometry: BufferGeometry, options: Partial<Piece> & { alternate?: number } = {}): Piece[] {
  const { alternate = 0.1, ...rest } = options
  return Array.from({ length: count }, (_, i): Piece => ({
    geometry,
    finish: 'petal',
    at: 0,
    yaw: (TAU * i) / count,
    closed: 1.35,
    out: 0.1,
    from: 2.9,
    to: 5,
    ...rest,
    pitch: (rest.pitch ?? 0.12) + (i % 2 ? alternate : 0),
  }))
}

const button = (geometry: BufferGeometry, from = 3.85, to = 4.8): Piece => ({ geometry, finish: 'gloss', at: 0, yaw: 0, pitch: 0, from, to })

/** Cáliz verde: se ve mientras la flor está cerrada y queda detrás al abrirse. */
const sepals = (size: number): Piece[] =>
  crown(5, blade({ ...DEEP, length: size, width: size * 0.62, thickness: 0.07, widest: 0.45, point: 0.75, bend: 0.5 }), { pitch: -0.35, closed: 1.3, out: 0.03, finish: 'leaf', from: 2.9, to: 4.2, alternate: 0 })

function gazania(): Species {
  const petal = blade({ base: '#d95f0c', main: '#fb8f2c', tip: '#ffa647', length: 0.64, width: 0.52, thickness: 0.32, widest: 0.62, point: 0.5, crease: 0.42, bend: 0.3, cup: 0, edge: 0.75 })
  const curve = path([0, 0, 0], [0.05, 0.55, 0.02], [0.02, 1.15, 0.02], [-0.12, 1.72, 0.06])
  const small = path([0, 0, 0], [0.06, 0.25, 0], [0.12, 0.52, 0.03])
  const little = blade({ base: '#f7a911', main: '#ffc52e', tip: '#ffd550', length: 0.24, width: 0.23, thickness: 0.13, widest: 0.62, point: 0.5, bend: 0.2 })
  return {
    id: 'gazania',
    name: 'Gazania',
    height: 2.35,
    accent: ['#ffc936', '#f27a1a'],
    stalks: [
      {
        geometry: stem(curve, 0.075),
        curve,
        root: new Vector3(0, 0, 0),
        from: 0.3,
        to: 4.2,
        pieces: [
          { geometry: leaf({ length: 1.15, width: 0.68, bend: -0.5 }), finish: 'leaf', at: 0.08, yaw: -1.35, pitch: 0.95, roll: -0.75, closed: 1.45, from: 0.5, to: 2.6 },
          { geometry: leaf({ length: 1.25, width: 0.68, bend: -0.35 }), finish: 'leaf', at: 0.14, yaw: 1.35, pitch: 1.08, roll: 0.75, closed: 1.45, from: 0.6, to: 3 },
          { geometry: leaf({ length: 0.7, width: 0.42 }), finish: 'leaf', at: 0.05, yaw: -0.75, pitch: 0.42, closed: 1.4, from: 1.8, to: 3.4 },
          { geometry: leaf({ length: 0.9, width: 0.5 }), finish: 'leaf', at: 0.12, yaw: 2.9, pitch: 0.8, closed: 1.4, from: 2.2, to: 3.8 },
        ],
        head: { tilt: 1.12, yaw: -0.18, pieces: [...sepals(0.34), ...crown(7, petal, { out: 0.13, alternate: 0.16 }), button(dome(0.27, 0.78, { base: '#f0a50f', main: '#ffc42b', tip: '#ffd34c' }))] },
      },
      {
        geometry: stem(small, 0.045),
        curve: small,
        root: new Vector3(0.62, 0, 0.42),
        from: 3,
        to: 4.4,
        pieces: [{ geometry: leaf({ length: 0.4, width: 0.2, thickness: 0.1, stalkRadius: 0.025 }), finish: 'leaf', at: 0.12, yaw: 1.1, pitch: 0.35, closed: 1.3, from: 3.2, to: 4.4 }],
        head: { tilt: 1.1, yaw: 0.2, pieces: [...crown(5, little, { out: 0.05, from: 3.5 }), button(dome(0.1, 0.7, { base: '#e2620f', main: '#f57f22', tip: '#ff9540' }), 4.2, 4.9)] },
      },
    ],
  }
}

function cosmos(): Species {
  const petal = blade({ base: '#c02f4c', main: '#ec5c72', tip: '#f8808e', length: 0.74, width: 0.54, thickness: 0.24, widest: 0.68, point: 0.5, crease: 0.12, bend: 0.2, cup: 0.02, edge: 0.7 })
  const curve = path([0, 0, 0], [-0.03, 0.6, 0], [0.02, 1.2, 0], [0.02, 1.78, 0.03])
  const veined = { ...DEEP, length: 1.05, width: 0.62, thickness: 0.18, crease: 0.7, bend: -0.35, widest: 0.48, point: 0.8 }
  return {
    id: 'cosmos',
    name: 'Cosmos',
    height: 2.5,
    accent: ['#ff9fb0', '#ffc83a'],
    stalks: [
      {
        geometry: stem(curve, 0.07),
        curve,
        root: new Vector3(0, 0, 0),
        from: 0.3,
        to: 4.2,
        pieces: [
          { geometry: leaf(veined), finish: 'leaf', at: 0.06, yaw: -1.45, pitch: 0.78, roll: -0.7, closed: 1.45, from: 0.5, to: 2.6 },
          { geometry: leaf(veined), finish: 'leaf', at: 0.1, yaw: 1.45, pitch: 0.85, roll: 0.7, closed: 1.45, from: 0.6, to: 2.8 },
          { geometry: leaf({ ...veined, length: 0.72, width: 0.38 }), finish: 'leaf', at: 0.42, yaw: 0.9, pitch: 0.75, closed: 1.4, from: 2, to: 3.6 },
          { geometry: leaf({ ...veined, length: 0.66, width: 0.36 }), finish: 'leaf', at: 0.5, yaw: -2, pitch: 0.8, closed: 1.4, from: 2.4, to: 4 },
        ],
        head: { tilt: 1.3, yaw: 0, pieces: [...sepals(0.32), ...crown(7, petal, { out: 0.12 }), button(dome(0.27, 0.72, { base: '#eea20c', main: '#ffc21f', tip: '#ffd344' }))] },
      },
    ],
  }
}

function tulip(): Species {
  const stalks: Stalk[] = []
  const place: [number, number, number, number, [string, string, string]][] = [
    [0, 0, 1.45, 0, ['#b8262f', '#e8464a', '#fb7267']],
    [-0.42, 0.18, 1.08, 0.35, ['#d0600f', '#f98f2f', '#ffb25a']],
    [0.42, 0.22, 0.95, 0.5, ['#bb2f66', '#ea5e8c', '#fb8bab']],
  ]
  place.forEach(([x, z, tall, late, [base, main, tip]], i) => {
    const lean = x * 0.35
    const curve = path([0, 0, 0], [lean * 0.2, tall * 0.35, 0], [lean * 0.6, tall * 0.7, 0], [lean, tall, 0.02])
    const inner = blade({ base, main, tip, length: 0.72, width: 0.6, thickness: 0.18, widest: 0.4, point: 0.6, crease: 0.1, bend: 1.5, cup: 0.4, edge: 0.6 })
    const size = 1 - i * 0.1
    const wide = { length: 1.15 * size, width: 0.44, thickness: 0.17, stalk: 0, widest: 0.38, point: 0.85, crease: 0.45, cup: 0.35, bend: -0.75 }
    stalks.push({
      geometry: stem(curve, 0.06),
      curve,
      root: new Vector3(x, 0, z),
      from: 0.3 + late,
      to: 4 + late * 0.5,
      pieces: [
        { geometry: leaf(wide), finish: 'leaf', at: 0.02, yaw: -1.35 + i * 0.5, pitch: 1.2, closed: 1.52, out: 0.03, from: 0.4 + late, to: 2.8 + late },
        { geometry: leaf({ ...wide, length: 0.98 * size }), finish: 'leaf', at: 0.02, yaw: 1.5 + i * 0.35, pitch: 1.12, closed: 1.52, out: 0.03, from: 1 + late, to: 3.2 + late },
      ],
      head: {
        tilt: 0.12 - lean * 0.3,
        yaw: 0,
        pieces: [
          ...crown(3, inner, { pitch: 0.62, closed: 0.9, out: 0.02, size, from: 2.9 + late * 0.4, to: 5, alternate: 0 }),
          ...crown(3, inner, { pitch: 0.5, closed: 0.84, out: 0.05, size, from: 2.9 + late * 0.4, to: 5, alternate: 0 }).map((piece) => ({ ...piece, yaw: piece.yaw + TAU / 6 })),
        ],
      },
    })
  })
  return { id: 'tulip', name: 'Tulipán', height: 2.1, accent: ['#ffd45a', '#f27a1a'], stalks }
}

function lavender(): Species {
  const bud = blade({ base: '#5236ad', main: '#7f60de', tip: '#a88ff8', length: 0.2, width: 0.17, thickness: 0.15, widest: 0.55, point: 0.5, detail: 0.44 })
  const blades = [0, 1, 2].map((k) => leaf({ base: '#4a8a5a', main: '#6fae74', tip: '#8fc78c', length: 0.72 - k * 0.1, width: 0.17, thickness: 0.12, stalk: 0, widest: 0.5, point: 0.7, crease: 0.3, bend: -0.6, detail: 0.7 }))
  const top = blade({ base: '#6747c8', main: '#8d70ea', tip: '#b39cfb', length: 0.3, width: 0.19, thickness: 0.18, widest: 0.5, point: 0.55, detail: 0.5 })
  const stalks = [
    [0, 0, 1.62, 0, 0],
    [-0.3, 0.1, 1.32, -0.3, 0.3],
    [0.3, 0.12, 1.4, 0.3, 0.2],
    [-0.12, 0.32, 1.02, -0.16, 0.6],
    [0.2, -0.24, 1.2, 0.14, 0.5],
  ].map(([x = 0, z = 0, tall = 1, lean = 0, late = 0], i): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.25, tall * 0.35, 0], [lean * 0.65, tall * 0.7, 0], [lean, tall, 0])
    const rows = 6
    const pieces: Piece[] = blades.map((geometry, k) => ({
      geometry,
      finish: 'leaf', at: 0.03 + k * 0.05, yaw: ([-1.3, 1.4, 0.2][k] ?? 0) + i * 0.9, pitch: 1.05 - k * 0.12, closed: 1.5, out: 0.02, from: 0.5 + late + k * 0.5, to: 2.6 + late + k * 0.4,
    }))
    for (let row = 0; row < rows; row++)
      for (let k = 0; k < 5; k++)
        pieces.push({ geometry: bud, finish: 'petal', at: 0.62 + (row / (rows - 1)) * 0.38, yaw: (TAU * (k + (row % 2) / 2)) / 5, pitch: 0.55, closed: 1.3, out: 0.03, size: 1.14 - row * 0.085, from: 2.8 + late * 0.4 + row * 0.15, to: 4.2 + row * 0.16 })
    return {
      geometry: stem(curve, 0.042, { base: '#3f7f49', main: '#5a9a5e', tip: '#76ae76' }), curve, root: new Vector3(x, 0, z), from: 0.3 + late, to: 4.1, pieces,
      head: { tilt: 0, yaw: 0, pieces: [{ geometry: top, finish: 'petal', at: 0, yaw: 0, pitch: Math.PI / 2, from: 3.2, to: 5 }] },
    }
  })
  return { id: 'lavender', name: 'Lavanda', height: 1.95, accent: ['#fff1b8', '#ffc83a'], stalks }
}

/** Hojas gruesas en forma de pala, como la primera referencia, y flores blancas y rosas. */
function clusia(): Species {
  const paddle = { ...LIME, width: 0.64, thickness: 0.24, widest: 0.56, point: 0.6, stalk: 0.24, stalkRadius: 0.06, crease: 0.8, cup: 0.16, bend: -0.3 }
  const fresh = { ...paddle, base: '#d8661f', main: '#f58a3c', tip: '#ffa45c' }
  const petal = blade({ base: '#e4708c', main: '#ffc4d0', tip: '#ffeaec', edge: 0.6, length: 0.4, width: 0.37, thickness: 0.2, widest: 0.6, point: 0.5, crease: 0.15, bend: 0.5, cup: 0.15 })
  const tones: Tones = { base: '#4f8f36', main: '#6aae44', tip: '#7fbf4f' }
  const left = path([0, 0, 0], [-0.05, 0.3, 0], [-0.13, 0.6, 0.06], [-0.22, 0.9, 0.18])
  const right = path([0, 0, 0], [0.04, 0.35, 0], [0.09, 0.75, 0.05], [0.12, 1.16, 0.16])
  const flower = (from: number): Piece[] => [...crown(5, petal, { out: 0.06, from, alternate: 0.12, pitch: 0.2 }), button(dome(0.12, 0.7, { base: '#e89a12', main: '#ffc02c', tip: '#ffd65c' }), 3.9, 4.9)]
  return {
    id: 'clusia',
    name: 'Clusia',
    height: 2.15,
    accent: ['#ffc1cd', '#ffc83a'],
    stalks: [
      {
        geometry: stem(right, 0.075, tones), curve: right, root: new Vector3(0.2, 0, 0), from: 0.3, to: 3.8,
        pieces: [
          { geometry: leaf({ ...paddle, length: 1.05 }), finish: 'gloss', at: 0.2, yaw: 1.45, pitch: 0.5, roll: 0.75, closed: 1.45, from: 0.5, to: 2.5 },
          { geometry: leaf({ ...paddle, length: 0.95 }), finish: 'gloss', at: 0.3, yaw: 2.9, pitch: 1, roll: 0, closed: 1.45, from: 1.4, to: 3.2 },
          { geometry: leaf({ ...paddle, length: 1.18, width: 0.74 }), finish: 'gloss', at: 0.62, yaw: 2.25, pitch: 1.12, roll: 1.05, closed: 1.45, from: 2.1, to: 3.8 },
          { geometry: leaf({ ...fresh, length: 0.86 }), finish: 'gloss', at: 0.55, yaw: 1.7, pitch: 0.85, roll: 0.9, closed: 1.45, from: 2.8, to: 4.1 },
        ],
        head: { tilt: 0.75, yaw: 0.1, pieces: flower(2.9) },
      },
      {
        geometry: stem(left, 0.07, tones), curve: left, root: new Vector3(-0.22, 0, 0.1), from: 0.5, to: 3.6,
        pieces: [
          { geometry: leaf({ ...paddle, length: 0.98 }), finish: 'gloss', at: 0.25, yaw: -1.45, pitch: 0.42, roll: -0.75, closed: 1.45, from: 0.7, to: 2.7 },
          { geometry: leaf({ ...paddle, length: 0.8, width: 0.62 }), finish: 'gloss', at: 0.05, yaw: 3.3, pitch: 1.05, roll: 0.1, closed: 1.45, from: 1.7, to: 3.3 },
          { geometry: leaf({ ...paddle, length: 1.12, width: 0.72 }), finish: 'gloss', at: 0.6, yaw: -2.2, pitch: 1.05, roll: -1.05, closed: 1.45, from: 2.3, to: 3.9 },
        ],
        head: { tilt: 0.85, yaw: -0.25, pieces: flower(3) },
      },
    ],
  }
}

/** Roseta de hojas gordas que se llena anillo a anillo y termina en dos varas de flor. */
function echeveria(): Species {
  const curve = path([0, 0, 0], [0, 0.05, 0], [0, 0.1, 0], [0, 0.15, 0])
  const pieces: Piece[] = []
  const rings: [count: number, size: number, pitch: number, at: number][] = [[8, 1, 0.22, 0.1], [8, 0.88, 0.5, 0.35], [7, 0.7, 0.8, 0.6], [5, 0.5, 1.08, 0.85], [3, 0.32, 1.32, 1]]
  const fat = blade({ base: '#2f8066', main: '#5fb590', tip: '#f08d9b', tipFrom: 0.84, edge: 0.6, length: 0.92, width: 0.54, thickness: 0.27, widest: 0.64, point: 0.66, crease: 0.1, bend: 0.5, cup: 0.16, detail: 0.75 })
  rings.forEach(([count, size, pitch, at], ring) => {
    for (let k = 0; k < count; k++) {
      // La roseta nace entera y pequeña, y engorda; los anillos de fuera van algo retrasados.
      const from = 0.1 + (rings.length - 1 - ring) * 0.12
      pieces.push({ geometry: fat, finish: 'leaf', at, yaw: (TAU * (k + (ring % 2) / 2)) / count, pitch, closed: Math.min(1.4, pitch + 0.35), out: 0.05, size, from, to: from + 3.3 })
    }
  })
  const bell = blade({ base: '#e2506a', main: '#ff8078', tip: '#ffc27a', length: 0.24, width: 0.2, thickness: 0.18, widest: 0.42, point: 0.6, detail: 0.6 })
  const spike = (side: number): Stalk => {
    const arch = path([0, 0, 0], [side * 0.12, 0.5, 0], [side * 0.3, 0.95, 0], [side * 0.62, 1.12, 0.05])
    return {
      geometry: stem(arch, 0.04, { base: '#4a9a78', main: '#d98a86', tip: '#f0938c' }), curve: arch, root: new Vector3(side * 0.1, 0.12, -0.12), from: 3.4, to: 4.7, bud: false,
      pieces: Array.from({ length: 6 }, (_, k): Piece => ({ geometry: bell, finish: 'petal', at: 0.58 + k * 0.075, yaw: side * (k % 2 ? 0.8 : 2.1), pitch: k % 2 ? -0.35 : 0.1, closed: 1, out: 0.03, size: 1.15 - k * 0.07, from: 4 + k * 0.07, to: 4.6 + k * 0.07 })),
      head: { tilt: side * 0.2, yaw: 0, pieces: [{ geometry: bell, finish: 'petal', at: 0, yaw: side * 1.5, pitch: -0.2, size: 0.75, from: 4.3, to: 5 }] },
    }
  }
  return {
    id: 'echeveria',
    name: 'Echeveria',
    height: 1.65,
    accent: ['#fff0c2', '#ff9f6b'],
    stalks: [{ geometry: stem(curve, 0.12, GREEN), curve, root: new Vector3(0, 0, 0), from: 0.1, to: 3.4, pieces, bud: false }, spike(1), spike(-0.8)],
  }
}

/** Rehace una pieza ya creada, vértice a vértice. `move` devuelve cuánto se oscurece hacia `shade`, de 0 a 1. */
function sculpt(geometry: BufferGeometry, shade: string, move: (point: Vector3) => number): BufferGeometry {
  const positions = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  const point = new Vector3()
  const color = new Color()
  const dark = new Color(shade)
  for (let i = 0; i < positions.count; i++) {
    const tone = move(point.fromBufferAttribute(positions, i))
    positions.setXYZ(i, point.x, point.y, point.z)
    color.fromBufferAttribute(colors, i).lerp(dark, tone)
    colors.setXYZ(i, color.r, color.g, color.b)
  }
  geometry.computeVertexNormals()
  return geometry
}

/** Pétalos anchos como papel arrugado y corazón oscuro. Una flor abierta, otra menor y un capullo que cabecea. */
function poppy(): Species {
  const petal = blade({ base: '#9c1420', main: '#e8392f', tip: '#fb6a4e', length: 0.74, width: 0.84, thickness: 0.17, widest: 0.7, point: 0.42, crease: 0, bend: 0.6, cup: 0.08, edge: 0.55 })
  const heart = dome(0.2, 0.85, { base: '#2c3a2a', main: '#4d6b3a', tip: '#8fae5c' })
  const stamen = dome(0.05, 0.9, { base: '#251a2b', main: '#33233b', tip: '#584064' }, 0.4).translate(0, 0.2, 0)
  const flower = (size: number, late: number): Piece[] => [
    ...crown(3, petal, { pitch: 0.2, alternate: 0, size, out: 0.08, from: 2.9 + late, to: 5 }),
    ...crown(3, petal, { pitch: 0.36, alternate: 0, size: size * 0.94, out: 0.06, from: 2.9 + late, to: 5 }).map((piece) => ({ ...piece, yaw: piece.yaw + TAU / 6 })),
    ...crown(13, stamen, { finish: 'gloss', pitch: 0, closed: 0, alternate: 0, size, out: 0.27 * size, from: 3.8, to: 4.8 }),
    { ...button(heart), size },
  ]
  const fern = (length: number) => leaf({ base: '#2f6e3a', main: '#4d9449', tip: '#74b35c', length, width: length * 0.32, thickness: 0.13, widest: 0.42, point: 0.9, crease: 0.6, bend: -0.8, stalk: 0.12 })
  const stalk = (x: number, z: number, lean: number, tall: number, late: number, head: Stalk['head'], leaves: number): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.1, tall * 0.35, 0], [lean * 0.5, tall * 0.72, 0], [lean, tall, 0.04])
    return {
      geometry: stem(curve, 0.046), curve, root: new Vector3(x, 0, z), from: 0.3 + late, to: 4.1, head,
      pieces: Array.from({ length: leaves }, (_, k): Piece => ({ geometry: fern(0.95 - k * 0.1), finish: 'leaf', at: 0.04 + k * 0.05, yaw: (k % 2 ? 1.35 : -1.35) + k * 0.35 + x, pitch: 0.95 - k * 0.12, roll: k % 2 ? 0.5 : -0.5, closed: 1.45, from: 0.5 + late + k * 0.4, to: 2.6 + late + k * 0.35 })),
    }
  }
  // Capullo cerrado, colgando de un tallo en gancho.
  const hook = path([0, 0, 0], [0.12, 0.5, 0], [0.3, 0.98, 0], [0.5, 0.98, 0.04])
  const closed = blade({ base: '#3b7a3a', main: '#5d9c4b', tip: '#e2432f', tipFrom: 0.78, length: 0.38, width: 0.25, thickness: 0.24, widest: 0.45, point: 0.5, detail: 0.7 })
  return {
    id: 'poppy', name: 'Amapola', height: 2.2, accent: ['#ff8d75', '#3a2a40'],
    stalks: [
      stalk(0.02, 0, 0.1, 1.55, 0, { tilt: 0.95, yaw: 0.05, pieces: [...sepals(0.26), ...flower(1, 0)] }, 4),
      stalk(-0.28, 0.16, -0.4, 1.02, 0.3, { tilt: 0.95, yaw: -0.3, pieces: flower(0.7, 0.2) }, 3),
      {
        geometry: stem(hook, 0.036), curve: hook, root: new Vector3(0.26, 0, 0.1), from: 0.8, to: 4.2, bud: false,
        pieces: [{ geometry: fern(0.7), finish: 'leaf', at: 0.05, yaw: 1.1, pitch: 0.7, closed: 1.4, from: 1.6, to: 3.6 }],
        head: { tilt: 0, yaw: 0, pieces: [{ geometry: closed, finish: 'leaf', at: 0, yaw: 0.6, pitch: -1.2, from: 2.6, to: 4.4 }] },
      },
    ],
  }
}

/** Dos coronas de pétalos finos alrededor de un corazón grande de semillas. */
function sunflower(): Species {
  const petal = blade({ base: '#e08a06', main: '#ffbe1c', tip: '#ffd84f', length: 0.52, width: 0.28, thickness: 0.15, widest: 0.5, point: 0.72, crease: 0.35, bend: 0.25, edge: 0.7, detail: 0.7 })
  const seed = dome(0.052, 0.8, { base: '#4a2814', main: '#77451f', tip: '#a4682f' }, 0.36)
  const curve = path([0, 0, 0], [0.05, 0.6, 0], [0.03, 1.25, 0], [-0.03, 1.86, 0.05])
  const heart = { ...GREEN, width: 0.86, thickness: 0.19, widest: 0.36, point: 0.8, crease: 0.65, stalk: 0.24, bend: -0.55 }
  const seeds: Piece[] = [[1, 0, 0.3], [7, 0.13, 0.27], [13, 0.25, 0.2]].flatMap(([count = 0, out = 0, up = 0]) =>
    Array.from({ length: count }, (_, k): Piece => ({ geometry: lifted(seed, up), finish: 'gloss', at: 0, yaw: (TAU * k) / count, pitch: 0, out, from: 3.9, to: 4.8 })),
  )
  return {
    id: 'sunflower', name: 'Girasol', height: 2.62, accent: ['#ffd23e', '#8a5324'],
    stalks: [{
      geometry: stem(curve, 0.09), curve, root: new Vector3(0, 0, 0), from: 0.3, to: 4.2,
      pieces: [
        { geometry: leaf({ ...heart, length: 1.1 }), finish: 'leaf', at: 0.12, yaw: -1.4, pitch: 0.72, roll: -0.7, closed: 1.45, from: 0.5, to: 2.6 },
        { geometry: leaf({ ...heart, length: 1.1 }), finish: 'leaf', at: 0.2, yaw: 1.4, pitch: 0.75, roll: 0.7, closed: 1.45, from: 0.6, to: 2.9 },
        { geometry: leaf({ ...heart, length: 0.78, width: 0.58 }), finish: 'leaf', at: 0.48, yaw: -1.2, pitch: 0.6, roll: -0.55, closed: 1.4, from: 2, to: 3.7 },
        { geometry: leaf({ ...heart, length: 0.7, width: 0.52 }), finish: 'leaf', at: 0.56, yaw: 1.5, pitch: 0.65, roll: 0.5, closed: 1.4, from: 2.4, to: 4 },
      ],
      head: {
        tilt: 1.2, yaw: 0.06,
        pieces: [
          ...sepals(0.5),
          ...crown(13, petal, { pitch: 0.02, alternate: 0.08, out: 0.28 }),
          ...crown(13, petal, { pitch: 0.26, alternate: 0.08, out: 0.27, size: 0.9 }).map((piece) => ({ ...piece, yaw: piece.yaw + TAU / 26 })),
          button(dome(0.37, 0.62, { base: '#4a2814', main: '#6b3c1c', tip: '#7d4a22' })),
          ...seeds,
        ],
      },
    }],
  }
}

/** Una copia más arriba, para posar piezas sobre una cúpula. */
const lifted = (geometry: BufferGeometry, up: number) => geometry.clone().translate(0, up, 0)

/** Columna de costillas redondas con dos hijuelos y flores en lo alto. */
function cactus(): Species {
  const ribs = 9
  const spine = dome(0.036, 0.8, { base: '#e9d7a3', main: '#fff3cf', tip: '#fffaf0' }, 0.35)
  const petal = blade({ base: '#c42c78', main: '#f562a4', tip: '#ffa3c8', length: 0.36, width: 0.2, thickness: 0.12, widest: 0.6, point: 0.62, bend: 0.5, edge: 0.6, detail: 0.6 })
  const shape = (t: number) => (1 - Math.abs(2 * t - 1) ** 3.4) ** 0.5 * (0.88 + 0.12 * Math.sin(t * Math.PI))
  const body = (radius: number, tall: number) =>
    sculpt(
      turned(Array.from({ length: 23 }, (_, i): [number, number] => {
        const t = (1 - Math.cos((Math.PI * i) / 22)) / 2
        return [i === 0 || i === 22 ? 0 : radius * shape(t), t * tall]
      }), { base: '#256b45', main: '#3f9a5c', tip: '#6bbd72' }, 108),
      '#1c5a3c',
      (point) => {
        const wave = Math.cos(Math.atan2(point.x, point.z) * ribs)
        const size = 1 + wave * 0.085
        point.x *= size
        point.z *= size
        return Math.max(0, -wave) * 0.5
      },
    )
  const column = (x: number, z: number, radius: number, tall: number, late: number, flowers: number): Stalk => {
    const curve = path([0, 0, 0], [0, tall * 0.33, 0], [0, tall * 0.66, 0], [0, tall, 0])
    const rows = Math.round(tall / 0.24)
    return {
      geometry: body(radius, tall), curve, root: new Vector3(x, -0.04, z), from: 0.2 + late, to: 3.7 + late * 0.3, bud: false,
      pieces: Array.from({ length: rows * ribs }, (_, i): Piece => {
        const at = 0.14 + (Math.floor(i / ribs) / (rows - 1)) * 0.74
        return { geometry: spine, finish: 'gloss', at, yaw: (TAU * (i % ribs)) / ribs, pitch: 0, out: radius * shape(at) * 1.085, size: 0.75 + radius * 0.6, from: 2 + late, to: 3.8 + late * 0.3 }
      }),
      head: {
        tilt: 0.42, yaw: 0,
        pieces: [
          ...crown(9, petal, { pitch: 0.38, out: 0.05, size: flowers, alternate: 0.12, from: 3.2 }),
          ...crown(6, petal, { pitch: 0.85, out: 0.03, size: flowers * 0.8, alternate: 0.1, from: 3.3 }),
          { ...button(dome(0.09, 0.9, { base: '#e6a21a', main: '#ffcb3d', tip: '#ffe07a' }, 0.7)), size: flowers },
        ],
      },
    }
  }
  return {
    id: 'cactus', name: 'Cactus', height: 2.05, accent: ['#ffe39a', '#f08a3c'],
    stalks: [column(0.04, -0.06, 0.46, 1.5, 0, 1.15), column(-0.56, 0.2, 0.27, 0.74, 0.7, 0.72), column(0.52, 0.32, 0.23, 0.56, 1, 0.64)],
  }
}

/** Embudo blanco de una sola pieza, con la punta vuelta hacia fuera. */
function calla(): Species {
  const flute: [number, number][] = [[0, 0], [0.05, 0.02], [0.085, 0.12], [0.12, 0.26], [0.18, 0.42], [0.27, 0.55], [0.37, 0.63], [0.42, 0.655], [0.425, 0.68], [0.36, 0.675], [0.24, 0.58], [0.14, 0.42], [0.085, 0.27], [0.04, 0.16], [0, 0.14]]
  const smoothFlute = new CatmullRomCurve3(flute.map(([radius, up]) => new Vector3(radius, up, 0)), false, 'centripetal').getPoints(34).map(({ x, y }, i): [number, number] => [i === 0 || i === 34 ? 0 : Math.max(0.004, x), y])
  const spathe = sculpt(turned(smoothFlute, { base: '#a9bf78', main: '#fbf6ea', tip: '#ffffff' }, 44), '#d9cfae', (point) => {
    const radius = Math.hypot(point.x, point.z)
    // La espalda sube y termina en punta; el frente baja y deja ver el centro.
    const back = radius > 0 ? -point.z / radius : 0
    const open = Math.min(1, radius / 0.42) ** 2
    const tip = Math.max(0, back) ** 6 * open
    point.y += open * (back * 0.16 + tip * 0.1)
    point.z -= tip * 0.22
    return (1 - open) * 0.25
  })
  const spadix = blade({ base: '#e0920f', main: '#ffc02a', tip: '#ffd65a', length: 0.52, width: 0.12, thickness: 0.12, widest: 0.5, point: 0.4, detail: 0.6 })
  const arrow = { ...DEEP, thickness: 0.18, widest: 0.3, point: 0.85, crease: 0.7, stalk: 0.26, stalkRadius: 0.05, bend: -0.5 }
  const make = (x: number, z: number, lean: number, tall: number, late: number, size: number, yaw: number): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.15, tall * 0.35, 0], [lean * 0.55, tall * 0.72, 0], [lean, tall, 0.05])
    return {
      geometry: stem(curve, 0.062, { base: '#2f7433', main: '#4b9640', tip: '#8dba62' }), curve, root: new Vector3(x, 0, z), from: 0.3 + late, to: 4.1,
      pieces: [
        { geometry: leaf({ ...arrow, length: 1.25 * size, width: 0.66 * size }), finish: 'leaf', at: 0.03, yaw: x < 0 ? -1.4 : 1.4, pitch: 1.02, roll: x < 0 ? -0.75 : 0.75, closed: 1.5, from: 0.5 + late, to: 2.8 + late },
        { geometry: leaf({ ...arrow, length: 0.95 * size, width: 0.5 * size }), finish: 'leaf', at: 0.03, yaw: x < 0 ? 2.5 : -2.4, pitch: 1.05, closed: 1.5, from: 1.3 + late, to: 3.4 + late },
      ],
      head: {
        tilt: 0.5, yaw,
        pieces: [
          { geometry: spathe, finish: 'petal', at: 0, yaw: 0, pitch: 0, size, from: 2.9 + late * 0.4, to: 4.9 },
          { geometry: spadix, finish: 'gloss', at: 0, yaw: 0, pitch: Math.PI / 2, size, from: 3.9, to: 4.9 },
        ],
      },
    }
  }
  return {
    id: 'calla', name: 'Cala', height: 2.75, accent: ['#fff6df', '#ffc02a'],
    stalks: [make(0.1, 0, 0.08, 1.5, 0, 1.12, 0.1), make(-0.24, 0.12, -0.34, 1.08, 0.3, 0.95, -0.45), make(0.34, 0.2, 0.3, 0.78, 0.6, 0.82, 0.5)],
  }
}

/** Pétalos en espiral, del corazón cerrado a la falda abierta. */
function rose(): Species {
  const petal = blade({ base: '#8e1238', main: '#e0365f', tip: '#f7718c', tipFrom: 0.6, length: 0.62, width: 0.62, thickness: 0.13, widest: 0.62, point: 0.42, bend: 1.15, cup: 0.42, edge: 0.75, detail: 0.85 })
  const skirt = blade({ base: '#8e1238', main: '#e0365f', tip: '#f7718c', tipFrom: 0.6, length: 0.62, width: 0.68, thickness: 0.13, widest: 0.64, point: 0.42, bend: 0.35, cup: 0.3, edge: 0.75, detail: 0.85 })
  const bloom = (size: number): Piece[] =>
    ([[petal, 3, 1.38, 0.5, 0.02], [petal, 3, 1.22, 0.68, 0.04], [petal, 4, 1.02, 0.85, 0.05], [petal, 5, 0.78, 1, 0.06], [skirt, 6, 0.4, 1.08, 0.07]] as const).flatMap(([geometry, count, pitch, scale, out], ring) =>
      crown(count, geometry, { pitch, closed: Math.max(1.35, pitch), out, size: size * scale, alternate: 0.06, from: 2.9 + ring * 0.05, to: 5 }).map((piece) => ({ ...piece, yaw: piece.yaw + ring * 1.1 })),
    )
  const leaflet = leaf({ ...DEEP, length: 0.56, width: 0.38, thickness: 0.14, widest: 0.45, point: 0.75, stalk: 0.14, stalkRadius: 0.035, crease: 0.7, bend: -0.45, detail: 0.75 })
  /** Hojas de tres foliolos. */
  const spray = (at: number, yaw: number, from: number, size = 1): Piece[] =>
    [-0.75, 0, 0.75].map((turn, k) => ({ geometry: leaflet, finish: 'leaf', at: at + (k === 1 ? 0.015 : 0), yaw: yaw + turn, pitch: k === 1 ? 0.55 : 0.35, roll: Math.sign(yaw) * 0.45, closed: 1.45, out: k === 1 ? 0.12 : 0.03, size: size * (k === 1 ? 1.25 : 1), from, to: from + 2 }))
  const main = path([0, 0, 0], [0.06, 0.5, 0], [0, 1.05, 0], [0.06, 1.62, 0.04])
  const side = path([0, 0, 0], [-0.06, 0.35, 0], [-0.24, 0.72, 0], [-0.36, 1.02, 0.05])
  return {
    id: 'rose', name: 'Rosa', height: 2.35, accent: ['#ff9db4', '#ffc83a'],
    stalks: [
      { geometry: stem(main, 0.066), curve: main, root: new Vector3(0.1, 0, 0), from: 0.3, to: 4.1, pieces: [...spray(0.12, 1.4, 0.6, 1.15), ...spray(0.2, -1.5, 1, 1.05), ...spray(0.45, 1.6, 1.7), ...spray(0.6, -1.3, 2.1, 0.85)], head: { tilt: 0.72, yaw: 0.06, pieces: [...sepals(0.36), ...bloom(1)] } },
      { geometry: stem(side, 0.05), curve: side, root: new Vector3(-0.2, 0, 0.14), from: 0.6, to: 4.1, pieces: [...spray(0.12, -1.4, 0.9, 1.05), ...spray(0.5, -1.7, 2, 0.75)], head: { tilt: 0.75, yaw: -0.3, pieces: [...sepals(0.26), ...bloom(0.68)] } },
    ],
  }
}

/** Vara arqueada con flores que miran al frente, sobre hojas anchas y brillantes. */
function orchid(): Species {
  const tones: Tones = { base: '#8d3aa0', main: '#dc86dc', tip: '#f7c6f0' }
  const wing = blade({ ...tones, length: 0.42, width: 0.5, thickness: 0.12, widest: 0.6, point: 0.42, crease: 0.15, bend: 0.2, edge: 0.6, detail: 0.7 })
  const sepal = blade({ ...tones, length: 0.4, width: 0.26, thickness: 0.1, widest: 0.55, point: 0.6, bend: 0.15, edge: 0.6, detail: 0.65 })
  const lip = blade({ base: '#7a1457', main: '#c2247d', tip: '#e85aa2', length: 0.25, width: 0.2, thickness: 0.13, widest: 0.6, point: 0.5, bend: 1.2, cup: 0.4, detail: 0.6 })
  const nose = dome(0.05, 0.9, { base: '#e8a01c', main: '#ffcf45', tip: '#ffe58c' }, 0.6)
  const arch = path([0, 0, 0], [-0.2, 0.85, 0], [-0.04, 1.62, 0.02], [0.52, 1.86, 0.06], [1.12, 1.4, 0.1])
  const root = new Vector3(-0.22, 0, 0)
  const strap = { base: '#2a6b35', main: '#46923f', tip: '#6db555', width: 0.46, thickness: 0.17, widest: 0.55, point: 0.55, crease: 0.65, stalk: 0.08, bend: -0.9 }
  const flower = (at: number, size: number, late: number): Stalk => {
    const short = path([0, 0, 0], [0, 0.01, 0.05], [0, 0.01, 0.09], [0, 0, 0.13])
    const petal = (geometry: BufferGeometry, yaw: number, pitch: number): Piece => ({ geometry, finish: 'petal', at: 0, yaw, pitch, closed: 1.35, out: 0.03, size, from: 3.3 + late, to: 4.7 + late * 0.5 })
    return {
      geometry: stem(short, 0.022), curve: short, root: arch.getPointAt(at).add(root), from: 3.3 + late, to: 4, bud: false, pieces: [],
      head: {
        tilt: 1.4, yaw: 0.1,
        pieces: [
          petal(sepal, Math.PI, 0.05), petal(sepal, 0.72, 0.05), petal(sepal, -0.72, 0.05),
          petal(wing, Math.PI / 2 + 0.18, 0.2), petal(wing, -Math.PI / 2 - 0.18, 0.2),
          { geometry: lip, finish: 'gloss', at: 0, yaw: 0, pitch: 0.35, closed: 1.3, out: 0.03, size, from: 3.9 + late * 0.5, to: 4.9 },
          { ...button(nose), size },
        ],
      },
    }
  }
  return {
    id: 'orchid', name: 'Orquídea', height: 2.3, accent: ['#f0b4ee', '#ffcf45'],
    stalks: [
      {
        geometry: stem(arch, 0.042, { base: '#3a7a3a', main: '#5a9a48', tip: '#8a9a58' }), curve: arch, root, from: 0.9, to: 3.9, bud: false,
        pieces: [
          { geometry: leaf({ ...strap, length: 1.2 }), finish: 'gloss', at: 0.01, yaw: -1.35, pitch: 0.75, roll: -0.45, closed: 1.45, from: 0.3, to: 2.6 },
          { geometry: leaf({ ...strap, length: 1.25 }), finish: 'gloss', at: 0.01, yaw: 1.4, pitch: 0.75, roll: 0.45, closed: 1.45, from: 0.4, to: 2.8 },
          { geometry: leaf({ ...strap, length: 0.8, width: 0.38 }), finish: 'gloss', at: 0.015, yaw: 0.5, pitch: 0.5, closed: 1.4, from: 1.4, to: 3.3 },
          { geometry: leaf({ ...strap, length: 0.9, width: 0.4 }), finish: 'gloss', at: 0.015, yaw: -2.7, pitch: 0.9, closed: 1.45, from: 1.6, to: 3.5 },
          ...[0.97, 1].map((at, k): Piece => ({ geometry: blade({ base: '#6a8f45', main: '#b98cb4', tip: '#dc86dc', length: 0.17, width: 0.12, thickness: 0.12, widest: 0.5, point: 0.5, detail: 0.5 }), finish: 'petal', at, yaw: 1.2, pitch: -0.9, size: 1 - k * 0.25, from: 3.4, to: 4.6 })),
        ],
      },
      flower(0.44, 0.76, 0), flower(0.6, 0.8, 0.1), flower(0.755, 0.74, 0.2), flower(0.89, 0.62, 0.3),
    ],
  }
}

/** Pico verde del que asoma un abanico naranja con una lengua azul. */
function strelitzia(): Species {
  const flame = blade({ base: '#e0560c', main: '#ff9420', tip: '#ffbe45', length: 0.82, width: 0.25, thickness: 0.14, widest: 0.5, point: 0.8, crease: 0.4, edge: 0.5, detail: 0.8 })
  const tongue = blade({ base: '#24349a', main: '#3d5be0', tip: '#7d97ff', length: 0.62, width: 0.15, thickness: 0.12, widest: 0.66, point: 0.7, detail: 0.7 })
  const beak = blade({ base: '#2f7a45', main: '#4d9a58', tip: '#d8486a', tipFrom: 0.5, length: 1, width: 0.24, thickness: 0.27, widest: 0.24, point: 0.95, bend: 0.12, detail: 0.9 })
  const paddle = { base: '#1f5c3a', main: '#3a8a4e', tip: '#5cab61', width: 0.56, thickness: 0.17, widest: 0.52, point: 0.62, crease: 0.75, stalk: 0.32, stalkRadius: 0.055, bend: -0.25 }
  const fan = (side: number, size: number): Piece[] => [
    { geometry: beak, finish: 'leaf', at: 0, yaw: side * 1.4, pitch: 0.14, size, from: 2.6, to: 4.2 },
    ...[1.0, 1.4, 1.8, 2.2].map((pitch, k): Piece => ({ geometry: flame, finish: 'petal', at: 0, yaw: side * (1.4 + (k % 2 ? 0.14 : -0.14)), pitch, closed: 0.3, roll: Math.PI / 2, out: 0.1, size: size * (1.02 - Math.abs(k - 1.5) * 0.07), from: 3.1 + k * 0.1, to: 5 })),
    { geometry: tongue, finish: 'gloss', at: 0, yaw: side * 1.3, pitch: 0.62, closed: 0.2, roll: Math.PI / 2, out: 0.16, size, from: 3.8, to: 4.9 },
  ]
  const make = (x: number, z: number, lean: number, tall: number, late: number, side: number, size: number): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.2, tall * 0.4, 0], [lean * 0.6, tall * 0.75, 0], [lean, tall, 0.04])
    return {
      geometry: stem(curve, 0.066, { base: '#1f5c3a', main: '#3a8a4e', tip: '#4d9a58' }), curve, root: new Vector3(x, 0, z), from: 0.4 + late, to: 4, bud: false, head: { tilt: 0, yaw: 0, pieces: fan(side, size) },
      pieces: [
        { geometry: leaf({ ...paddle, length: 1.55 * size }), finish: 'leaf', at: 0.02, yaw: side * -1.35, pitch: 1.08, roll: side * -0.85, closed: 1.5, from: 0.3 + late, to: 2.8 + late },
        { geometry: leaf({ ...paddle, length: 1.2 * size, width: 0.48 }), finish: 'leaf', at: 0.02, yaw: side * 1.5, pitch: 0.8, roll: side * 0.8, closed: 1.5, from: 1 + late, to: 3.3 + late },
        { geometry: leaf({ ...paddle, length: 1.4 * size }), finish: 'leaf', at: 0.02, yaw: side * -2.6, pitch: 1.2, roll: side * -0.4, closed: 1.5, from: 1.6 + late, to: 3.7 + late * 0.5 },
      ],
    }
  }
  return {
    id: 'strelitzia', name: 'Ave del paraíso', height: 2.45, accent: ['#ffb04a', '#3d5be0'],
    stalks: [make(-0.06, 0, -0.14, 1.55, 0, 1, 1), make(0.24, 0.2, 0.2, 0.92, 0.5, -1, 0.72)],
  }
}

/** Cáliz de brácteas puntiagudas alrededor de un corazón de filamentos claros. */
function protea(): Species {
  const bract = blade({ base: '#a02a58', main: '#ec6f92', tip: '#ffb7bf', length: 0.74, width: 0.3, thickness: 0.15, widest: 0.5, point: 0.85, crease: 0.2, bend: 0.4, cup: 0.25, edge: 0.65, detail: 0.7 })
  const thread = blade({ base: '#e7c7b4', main: '#fff1e4', tip: '#f3a9b8', tipFrom: 0.75, length: 0.5, width: 0.1, thickness: 0.09, widest: 0.6, point: 0.6, bend: 0.5, detail: 0.36 })
  const curve = path([0, 0, 0], [-0.05, 0.4, 0], [0.02, 0.85, 0], [0, 1.28, 0.03])
  const tough = leaf({ base: '#2c6b4a', main: '#569a68', tip: '#8dbf85', length: 0.78, width: 0.36, thickness: 0.17, widest: 0.6, point: 0.55, stalk: 0.08, crease: 0.5, bend: -0.25, detail: 0.8 })
  return {
    id: 'protea', name: 'Protea', height: 2.15, accent: ['#ffb9c6', '#fff1e4'],
    stalks: [{
      geometry: stem(curve, 0.095, { base: '#5d4a34', main: '#6f8a4e', tip: '#7fae5c' }), curve, root: new Vector3(0, 0, 0), from: 0.3, to: 4,
      // Las hojas suben en espiral por el tallo.
      pieces: Array.from({ length: 11 }, (_, k): Piece => ({ geometry: tough, finish: 'leaf', at: 0.06 + k * 0.075, yaw: k * 2.4 + 1.2, pitch: 0.42 + k * 0.035, closed: 1.45, out: 0.05, size: 1.12 - k * 0.035, from: 0.5 + k * 0.2, to: 2.5 + k * 0.16 })),
      head: {
        tilt: 0.62, yaw: 0,
        pieces: [
          ...([[11, 0.42, 1, 0.17], [11, 0.72, 1.04, 0.16], [10, 0.98, 0.98, 0.14]] as const).flatMap(([count, pitch, size, out], ring) =>
            crown(count, bract, { pitch, closed: 1.45, size, out, alternate: 0.06, from: 2.8 + ring * 0.08 }).map((piece) => ({ ...piece, yaw: piece.yaw + (ring * Math.PI) / count })),
          ),
          ...([[14, 1.05, 0.13], [10, 1.25, 0.08], [6, 1.42, 0.03]] as const).flatMap(([count, pitch, out]) => crown(count, thread, { finish: 'gloss', pitch, closed: 1.5, out, alternate: 0.05, from: 3.5, to: 4.8 })),
          button(dome(0.17, 1.2, { base: '#d99a92', main: '#f6d9cc', tip: '#fff1e4' }, 0.7)),
        ],
      },
    }],
  }
}

/** Bolas de florecillas de cuatro pétalos. */
function hydrangea(): Species {
  const petal = blade({ base: '#4668c8', main: '#7fa4f4', tip: '#b4ccff', length: 0.14, width: 0.15, thickness: 0.06, widest: 0.6, point: 0.42, edge: 0.6, detail: 0.36 })
  // Cada florecilla mira hacia fuera, ya separada del centro de la bola.
  const floret = (radius: number) =>
    mergeGeometries([0, 1, 2, 3].map((k) => petal.clone().translate(0, 0, 0.01).rotateX(Math.PI / 2 - 0.25).rotateZ((TAU * k) / 4))).translate(0, 0, radius)
  const eye = dome(0.03, 0.8, { base: '#e8d27a', main: '#fff0a8', tip: '#fff8d8' }, 0.3)
  const ball = (radius: number, count: number): Piece[] => {
    const flower = floret(radius)
    const center = eye.clone().translate(0, 0, radius + 0.03)
    return Array.from({ length: count }, (_, i) => {
      const pitch = Math.asin(1 - (1.55 * (i + 0.5)) / count)
      const yaw = i * 2.39996
      const from = 2.9 + (i / count) * 0.4
      return [
        { geometry: flower, finish: 'petal', at: 0, yaw, pitch, closed: pitch, roll: i, from, to: 4.9 },
        { geometry: center, finish: 'gloss', at: 0, yaw, pitch, closed: pitch, from: from + 0.5, to: 5 },
      ] satisfies Piece[]
    }).flat()
  }
  const wide = { ...DEEP, width: 0.72, thickness: 0.19, widest: 0.5, point: 0.78, crease: 0.72, stalk: 0.16, bend: -0.5 }
  const make = (x: number, z: number, lean: number, tall: number, late: number, radius: number, count: number): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.2, tall * 0.4, 0], [lean * 0.6, tall * 0.75, 0], [lean, tall, 0.05])
    const core = dome(radius * 0.93, 0.95, { base: '#5d8f4a', main: '#7fae62', tip: '#9cc47c' }, 0.7)
    return {
      geometry: stem(curve, 0.066), curve, root: new Vector3(x, 0, z), from: 0.3 + late, to: 4,
      pieces: [0, 1, 2, 3].map((k): Piece => ({ geometry: leaf({ ...wide, length: 1.05 - k * 0.08 - late * 0.3 }), finish: 'leaf', at: 0.1 + Math.floor(k / 2) * 0.32, yaw: (k % 2 ? 1.35 : -1.35) + Math.floor(k / 2) * 0.6 + x, pitch: 0.6, roll: k % 2 ? 0.55 : -0.55, closed: 1.45, from: 0.5 + late + k * 0.45, to: 2.6 + late + k * 0.35 })),
      head: { tilt: 0.45, yaw: 0, pieces: [{ geometry: core, finish: 'leaf', at: 0, yaw: 0, pitch: 0, closed: 0, from: 2.7, to: 4.8 }, ...ball(radius, count)] },
    }
  }
  return {
    id: 'hydrangea', name: 'Hortensia', height: 2.25, accent: ['#a9c4ff', '#fff0a8'],
    stalks: [make(0.12, 0, 0.06, 1.42, 0, 0.5, 62), make(-0.24, 0.16, -0.34, 0.92, 0.4, 0.36, 36)],
  }
}

/** Cinco pétalos anchos y una columna larga con el polen en la punta. */
function hibiscus(): Species {
  const petal = blade({ base: '#8c0f3c', main: '#f2557a', tip: '#ff8fa0', length: 0.8, width: 0.76, thickness: 0.2, widest: 0.68, point: 0.4, crease: 0.3, bend: 0.12, cup: 0.08, edge: 0.7 })
  const column = blade({ base: '#ffd9a0', main: '#ffe9c0', tip: '#ffc13a', length: 0.72, width: 0.1, thickness: 0.1, widest: 0.6, point: 0.4, detail: 0.6 })
  const grain = dome(0.045, 1, { base: '#eba11c', main: '#ffc83a', tip: '#ffe07a' }, 0.35)
  const flower = (size: number): Piece[] => [
    ...crown(5, petal, { pitch: 0.2, alternate: 0.08, out: 0.06, size }),
    { geometry: column, finish: 'gloss', at: 0, yaw: 0, pitch: 1.02, closed: 1.5, size, from: 3.7, to: 4.9 },
    ...Array.from({ length: 11 }, (_, k): Piece => ({ geometry: grain.clone().translate(Math.sin(k * 2.4) * 0.085, Math.cos(k * 2.4) * 0.085, 0.44 + k * 0.026), finish: 'gloss', at: 0, yaw: 0, pitch: 1.02, closed: 1.5, size, from: 3.9, to: 5 })),
  ]
  const oval = { ...GREEN, width: 0.6, widest: 0.42, point: 0.85, crease: 0.7, stalk: 0.18 }
  const main = path([0, 0, 0], [0.06, 0.5, 0], [0.02, 1, 0], [0.08, 1.45, 0.06])
  const side = path([0, 0, 0], [-0.08, 0.35, 0], [-0.26, 0.68, 0], [-0.44, 0.92, 0.08])
  const foliage = (count: number, side0: number, late: number): Piece[] =>
    Array.from({ length: count }, (_, k): Piece => ({ geometry: leaf({ ...oval, length: 0.98 - k * 0.09 }), finish: 'gloss', at: 0.1 + k * 0.15, yaw: (k % 2 ? 1.4 : -1.4) * side0 + k * 0.2, pitch: 0.6, roll: (k % 2 ? 0.6 : -0.6) * side0, closed: 1.45, from: 0.5 + late + k * 0.4, to: 2.6 + late + k * 0.32 }))
  return {
    id: 'hibiscus', name: 'Hibisco', height: 2.3, accent: ['#ff9db0', '#ffc83a'],
    stalks: [
      { geometry: stem(main, 0.07), curve: main, root: new Vector3(0.1, 0, 0), from: 0.3, to: 4.1, pieces: foliage(4, 1, 0), head: { tilt: 1.05, yaw: 0.1, pieces: [...sepals(0.2), ...flower(0.86)] } },
      { geometry: stem(side, 0.05), curve: side, root: new Vector3(-0.2, 0, 0.12), from: 0.6, to: 4.1, pieces: foliage(3, -1, 0.4), head: { tilt: 1, yaw: -0.4, pieces: [...sepals(0.14), ...flower(0.56)] } },
    ],
  }
}

/** Corazones brillantes con una espiga clara. */
function anthurium(): Species {
  /** Los lóbulos de la base caen hacia atrás y dibujan el corazón. */
  const heart = (shape: Partial<BladeShape>, lobes: number, shade: string) => {
    const { length = 1, width = 1, stalk = 0 } = shape
    return sculpt(leaf(shape), shade, (point) => {
      const across = Math.min(1, Math.abs(point.x) / (width / 2))
      const u = Math.min(1, Math.max(0, (point.z / length - stalk) / (1 - stalk)))
      point.z -= Math.sin((across * Math.PI) / 2) ** 2 * (1 - u) ** 1.5 * lobes * length
      return 0
    })
  }
  const spathe = heart({ base: '#a30f22', main: '#e52c3c', tip: '#ff6a62', length: 0.92, width: 0.88, thickness: 0.15, widest: 0.3, point: 0.74, stalk: 0, crease: 0.45, bend: -0.2, cup: 0.05 }, 0.5, '#a30f22')
  const spike = blade({ base: '#ffd766', main: '#fff0b4', tip: '#ffc13a', length: 0.52, width: 0.13, thickness: 0.13, widest: 0.45, point: 0.4, detail: 0.6 })
  const green = heart({ ...DEEP, length: 1.12, width: 0.8, thickness: 0.17, widest: 0.4, point: 0.78, stalk: 0.22, stalkRadius: 0.045, crease: 0.7, bend: -0.45 }, 0.28, '#1d5529')
  const make = (x: number, z: number, lean: number, tall: number, late: number, size: number, yaw: number): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.15, tall * 0.4, 0], [lean * 0.55, tall * 0.75, 0], [lean, tall, 0.05])
    return {
      geometry: stem(curve, 0.05), curve, root: new Vector3(x, 0, z), from: 0.3 + late, to: 4,
      pieces: [
        { geometry: green, finish: 'gloss', at: 0.05, yaw: x < 0 ? -1.35 : 1.35, pitch: 0.75, roll: x < 0 ? -0.75 : 0.75, closed: 1.5, size, from: 0.5 + late, to: 2.7 + late },
        { geometry: green, finish: 'gloss', at: 0.08, yaw: x < 0 ? 2.6 : -2.6, pitch: 1, closed: 1.5, size: size * 0.9, from: 1.3 + late, to: 3.3 + late },
      ],
      head: {
        tilt: 0.95, yaw,
        pieces: [
          { geometry: spathe, finish: 'petal', at: 0, yaw: Math.PI, pitch: 0.1, closed: 1.4, out: -0.12, size, from: 2.9 + late * 0.4, to: 4.9 },
          { geometry: spike, finish: 'gloss', at: 0, yaw: Math.PI, pitch: 0.95, closed: 1.5, out: 0.02, size, from: 3.6, to: 4.9 },
        ],
      },
    }
  }
  return {
    id: 'anthurium', name: 'Anturio', height: 2.35, accent: ['#ff8d85', '#fff0b4'],
    stalks: [make(0.08, 0, 0.06, 1.42, 0, 1, 0.05), make(-0.26, 0.12, -0.36, 1, 0.3, 0.84, -0.3), make(0.32, 0.2, 0.34, 0.78, 0.6, 0.74, 0.35)],
  }
}

/** Seis pétalos y una trompeta de borde ondulado. */
function daffodil(): Species {
  const petal = blade({ base: '#e8b81c', main: '#ffe04e', tip: '#fff09a', length: 0.52, width: 0.36, thickness: 0.15, widest: 0.52, point: 0.68, crease: 0.25, bend: 0.12, edge: 0.6, detail: 0.85 })
  const cup: [number, number][] = [[0, 0], [0.1, 0], [0.15, 0.08], [0.17, 0.2], [0.2, 0.32], [0.27, 0.4], [0.285, 0.43], [0.25, 0.43], [0.17, 0.33], [0.13, 0.22], [0.1, 0.17], [0, 0.15]]
  const trumpet = sculpt(turned(cup, { base: '#d9660a', main: '#ff9a22', tip: '#ffb54a' }, 60), '#b9500a', (point) => {
    const radius = Math.hypot(point.x, point.z)
    const rim = Math.min(1, Math.max(0, (point.y - 0.28) / 0.14))
    const wave = 1 + rim * 0.1 * Math.cos(Math.atan2(point.x, point.z) * 9)
    point.x *= wave
    point.z *= wave
    return radius < 0.12 ? 0.6 : 0
  })
  const strap = (length: number) => leaf({ base: '#2f7a4a', main: '#4f9e5e', tip: '#7cbf74', length, width: 0.2, thickness: 0.12, stalk: 0, widest: 0.5, point: 0.5, crease: 0.5, cup: 0.2, bend: -0.55 })
  const make = (x: number, z: number, lean: number, tall: number, late: number, size: number, yaw: number): Stalk => {
    const curve = path([0, 0, 0], [lean * 0.15, tall * 0.4, 0], [lean * 0.55, tall * 0.75, 0], [lean, tall, 0.05])
    return {
      geometry: stem(curve, 0.05), curve, root: new Vector3(x, 0, z), from: 0.3 + late, to: 4.1,
      pieces: [0, 1, 2, 3].map((k): Piece => ({ geometry: strap(1.25 * size - k * 0.1), finish: 'leaf', at: 0.02, yaw: ([-1.3, 1.4, 2.7, -0.3][k] ?? 0) + x, pitch: 1.18 - (k % 2) * 0.12, closed: 1.52, out: 0.04, from: 0.4 + late + k * 0.3, to: 2.7 + late + k * 0.3 })),
      head: {
        tilt: 1.15, yaw,
        pieces: [
          ...crown(6, petal, { pitch: 0.05, alternate: 0.12, out: 0.08, size, from: 2.9 + late * 0.4 }),
          { geometry: trumpet, finish: 'gloss', at: 0, yaw: 0, pitch: 0, size, from: 3.4, to: 4.9 },
        ],
      },
    }
  }
  return {
    id: 'daffodil', name: 'Narciso', height: 2.15, accent: ['#ffec8a', '#ff9a22'],
    stalks: [make(0.05, 0, 0.04, 1.52, 0, 1.08, 0.1), make(-0.3, 0.14, -0.32, 1.08, 0.3, 0.9, -0.3), make(0.36, 0.2, 0.3, 0.84, 0.5, 0.82, 0.4)],
  }
}

export const species: Record<SpeciesId, () => Species> = {
  gazania, cosmos, tulip, lavender, clusia, echeveria,
  poppy, sunflower, cactus, calla, rose, orchid, strelitzia, protea, hydrangea, hibiscus, anthurium, daffodil,
}

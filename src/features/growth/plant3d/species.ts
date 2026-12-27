import { CatmullRomCurve3, Vector3, type BufferGeometry } from 'three'
import { blade, dome, tube, type BladeShape, type Tones } from './shapes'

export type SpeciesId = 'gazania' | 'cosmos' | 'tulip' | 'lavender' | 'clusia' | 'echeveria'

export const SPECIES: { id: SpeciesId; name: string }[] = [
  { id: 'gazania', name: 'Gazania' },
  { id: 'cosmos', name: 'Cosmos' },
  { id: 'tulip', name: 'Tulipán' },
  { id: 'lavender', name: 'Lavanda' },
  { id: 'clusia', name: 'Clusia' },
  { id: 'echeveria', name: 'Echeveria' },
]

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

export const species: Record<SpeciesId, () => Species> = { gazania, cosmos, tulip, lavender, clusia, echeveria }

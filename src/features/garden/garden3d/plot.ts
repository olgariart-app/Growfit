import { BufferAttribute, BufferGeometry, Color, ShapeUtils, Vector2 } from 'three'
import { blade, dome, smooth, type Tones } from '@/features/growth/plant3d/shapes'
import { Builder, random, stone, type Model } from './build'

export type Tile = [column: number, row: number]
/** Lado de una parcela. Su centro está en (columna × TILE, 0, fila × TILE) y la hierba, en y = 0. */
export const TILE = 6
/** Desde la hierba hasta el suelo de la escena. */
export const PLOT_DEPTH = 1.3

const CORNER = 0.75
const GRASS = { low: '#447f38', high: '#6aa64c', rim: '#79b158', under: '#376f32' }
const EARTH: Tones = { base: '#5a3a27', main: '#7f5439', tip: '#93654a' }

interface Edge {
  at: Vector2
  /** Hacia fuera de la parcela. */
  out: Vector2
}

/** Bordes exteriores de un conjunto de cuadrados, en vueltas cerradas con el interior a la izquierda. */
function trace(filled: (column: number, row: number) => boolean, cells: Tile[]): Vector2[][] {
  const next = new Map<string, Vector2[]>()
  const key = (x: number, y: number) => `${x},${y}`
  const link = (ax: number, ay: number, bx: number, by: number) => next.set(key(ax, ay), [...(next.get(key(ax, ay)) ?? []), new Vector2(bx, by)])
  for (const [column, row] of cells) {
    if (!filled(column, row - 1)) link(column, row, column + 1, row)
    if (!filled(column + 1, row)) link(column + 1, row, column + 1, row + 1)
    if (!filled(column, row + 1)) link(column + 1, row + 1, column, row + 1)
    if (!filled(column - 1, row)) link(column, row + 1, column, row)
  }
  const loops: Vector2[][] = []
  while (next.size > 0) {
    const [start] = next.keys()
    if (!start) break
    const [x = 0, y = 0] = start.split(',').map(Number)
    const loop: Vector2[] = []
    let at = new Vector2(x, y)
    let heading: Vector2 | null = null
    do {
      const options: Vector2[] = next.get(key(at.x, at.y)) ?? []
      // Si dos parcelas se tocan solo por la esquina, cada una sigue su propio borde.
      let pick = 0
      if (options.length > 1 && heading) {
        const [from, before]: [Vector2, Vector2] = [at, heading]
        pick = options.findIndex((to) => before.cross(to.clone().sub(from)) > 0)
      }
      const [to] = options.splice(Math.max(0, pick), 1)
      if (options.length === 0) next.delete(key(at.x, at.y))
      if (!to) break
      loop.push(at)
      heading = to.clone().sub(at)
      at = to
    } while (at.x !== x || at.y !== y)
    loops.push(loop)
  }
  return loops
}

/** Contorno de las parcelas con las esquinas redondas, en pasos cortos e iguales. */
function outline(tiles: Tile[]): Edge[][] {
  const has = (column: number, row: number) => tiles.some(([c, r]) => c === column && r === row)
  return trace(has, tiles).map((loop) => {
    const corners = loop.map((point) => point.clone().subScalar(0.5).multiplyScalar(TILE))
    const edges: Edge[] = []
    corners.forEach((corner, i) => {
      const before = corners.at(i - 1)!
      const after = corners[(i + 1) % corners.length]!
      const enter = corner.clone().sub(before).normalize()
      const leave = after.clone().sub(corner).normalize()
      const turn = enter.cross(leave)
      const radius = turn === 0 ? 0 : CORNER
      // Tramo recto desde la mitad del lado anterior.
      const from = before.clone().lerp(corner, 0.5)
      const to = corner.clone().addScaledVector(enter, -radius)
      const straight = Math.round(from.distanceTo(to) / 0.15)
      const side = new Vector2(enter.y, -enter.x)
      for (let k = 0; k < straight; k++) edges.push({ at: from.clone().lerp(to, k / straight), out: side.clone() })
      const center = to.clone().add(new Vector2(-enter.y, enter.x).multiplyScalar(radius * Math.sign(turn)))
      const arc = turn === 0 ? 0 : 8
      for (let k = 0; k < arc; k++) {
        const angle = (Math.PI / 2) * (k / arc) * Math.sign(turn)
        const out = side.clone().rotateAround(new Vector2(), angle)
        edges.push({ at: center.clone().addScaledVector(out, radius * Math.sign(turn)), out })
      }
      const start = corner.clone().addScaledVector(leave, radius)
      const end = corner.clone().lerp(after, 0.5)
      const rest = Math.round(start.distanceTo(end) / 0.15)
      for (let k = 0; k < rest; k++) edges.push({ at: start.clone().lerp(end, k / rest), out: new Vector2(leave.y, -leave.x) })
    })
    return edges
  })
}

class Sheet {
  positions: number[] = []
  colors: number[] = []
  index: number[] = []
  vertex(x: number, y: number, z: number, color: Color) {
    this.positions.push(x, y, z)
    this.colors.push(color.r, color.g, color.b)
    return this.positions.length / 3 - 1
  }
  geometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    return geometry
  }
}

/** Manchas anchas y suaves, para que la hierba no sea un color plano. */
const patches = (x: number, z: number) =>
  0.5 + 0.2 * Math.sin(x * 1.1 + 0.6 * Math.sin(z * 0.9)) + 0.18 * Math.sin(z * 1.35 - 0.8 * Math.sin(x * 0.7 + 1)) + 0.12 * Math.sin((x + z) * 2.1)

const grass = (() => {
  const [low, high] = [new Color(GRASS.low), new Color(GRASS.high)]
  return (x: number, z: number) => low.clone().lerp(high, Math.min(1, Math.max(0, patches(x, z))))
})()

/** Cuelga por el borde en ondas desiguales, como el césped que rebosa de la tierra. */
const drip = (x: number, z: number) => {
  const along = x * 1.9 + z * 2.3
  return 0.5 + 0.1 * Math.sin(along * 2.1) + 0.09 * Math.sin(along * 3.7 + 1.3) + 0.05 * Math.sin(along * 6.1 + 0.4)
}

function lawn(tiles: Tile[], loops: Edge[][]): BufferGeometry {
  const sheet = new Sheet()
  const rim = new Color(GRASS.rim)
  const under = new Color(GRASS.under)
  const ROUND = 0.25
  // Interior en cuadrícula fina: lleva las manchas de color.
  const step = 0.25
  const across = TILE / step
  const has = (column: number, row: number) => tiles.some(([c, r]) => c === column && r === row)
  const inside = (x: number, z: number) => {
    const [column, row] = [Math.floor(x / across), Math.floor(z / across)]
    if (!has(column, row)) return false
    // Lejos del borde redondeado: se comprueba el vecindario.
    for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) if (!has(Math.floor((x + dx) / across), Math.floor((z + dz) / across))) return false
    return true
  }
  const cells: Tile[] = []
  for (const [column, row] of tiles)
    for (let i = 0; i < across; i++) for (let j = 0; j < across; j++) if (inside(column * across + i, row * across + j)) cells.push([column * across + i, row * across + j])
  const seen = new Map<string, number>()
  const node = (i: number, j: number) => {
    const key = `${i},${j}`
    const known = seen.get(key)
    if (known !== undefined) return known
    const [x, z] = [i * step - TILE / 2, j * step - TILE / 2]
    const made = sheet.vertex(x, 0, z, grass(x, z))
    seen.set(key, made)
    return made
  }
  const kept = new Set(cells.map(([i, j]) => `${i},${j}`))
  for (const [i, j] of cells) {
    const [a, b, c, d] = [node(i, j), node(i + 1, j), node(i, j + 1), node(i + 1, j + 1)]
    sheet.index.push(a, c, d, a, d, b)
  }
  const holes = trace((i, j) => kept.has(`${i},${j}`), cells)

  // Canto redondo y caída por fuera.
  const profile: [inset: number, y: number][] = [[ROUND * 1.55, 0], [ROUND * 1.15, 0], [ROUND, -0.002]]
  for (let k = 1; k <= 5; k++) {
    const angle = (Math.PI / 2) * (k / 5)
    profile.push([ROUND * (1 - Math.sin(angle)), -ROUND * (1 - Math.cos(angle))])
  }
  loops.forEach((edges) => {
    const rings = profile.map(([inset, y], k) =>
      edges.map(({ at, out }) => {
        const [x, z] = [at.x - out.x * inset, at.y - out.y * inset]
        return sheet.vertex(x, y, z, grass(x, z).lerp(rim, smooth(1, 6, k) * 0.7))
      }),
    )
    const falls: [share: number, bulge: number, dark: number][] = [[0.6, 0.03, 0.25], [0.9, 0.035, 0.5], [1, 0, 0.8], [0.93, -0.1, 1]]
    for (const [share, bulge, dark] of falls)
      rings.push(
        edges.map(({ at, out }) => {
          const deep = ROUND + (drip(at.x, at.y) - ROUND) * share
          return sheet.vertex(at.x + out.x * bulge, -deep, at.y + out.y * bulge, rim.clone().lerp(under, dark))
        }),
      )
    for (let k = 0; k < rings.length - 1; k++)
      edges.forEach((_, i) => {
        const j = (i + 1) % edges.length
        const [a, b, c, d] = [rings[k]![i]!, rings[k]![j]!, rings[k + 1]![i]!, rings[k + 1]![j]!]
        sheet.index.push(a, b, d, a, d, c)
      })
    // Une el canto con la cuadrícula del interior.
    const ring = rings[0]!
    const point = (vertex: number) => new Vector2(sheet.positions[vertex * 3], sheet.positions[vertex * 3 + 2])
    const contour = ring.map(point)
    const own = holes.filter((hole) => within(point(node(hole[0]!.x, hole[0]!.y)), contour))
    const holeNodes = own.map((hole) => hole.map(({ x, y }) => node(x, y)).reverse())
    const all = [...ring, ...holeNodes.flat()]
    for (const [a = 0, b = 0, c = 0] of ShapeUtils.triangulateShape(contour, holeNodes.map((hole) => hole.map(point)))) sheet.index.push(all[a]!, all[c]!, all[b]!)
  })
  return sheet.geometry()
}

function within(point: Vector2, contour: Vector2[]) {
  let inside = false
  contour.forEach((a, i) => {
    const b = contour.at(i - 1)!
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  })
  return inside
}

function earth(loops: Edge[][]): BufferGeometry {
  const sheet = new Sheet()
  const [base, main, tip] = [new Color(EARTH.base), new Color(EARTH.main), new Color(EARTH.tip)]
  const levels: [inset: number, y: number][] = [[0.1, -0.2], [0.1, -0.6], [0.11, -0.95], [0.14, -1.12], [0.22, -1.24], [0.36, -PLOT_DEPTH]]
  for (const edges of loops) {
    const rings = levels.map(([inset, y]) =>
      edges.map(({ at, out }) => {
        // Pared algo irregular, sin aristas.
        const wave = 0.025 * Math.sin(at.x * 3.1 + at.y * 2.3 + y * 5) + 0.02 * Math.sin(at.x * 5.3 - at.y * 4.7 + y * 3)
        const near = -y - drip(at.x, at.y)
        const color = main.clone().lerp(tip, 0.5 + 0.5 * Math.sin(at.x * 1.7 + at.y * 2.9 + y * 4)).lerp(base, Math.max(smooth(0.9, 1.3, -y), 1 - smooth(-0.05, 0.22, near)) * 0.8)
        return sheet.vertex(at.x - out.x * (inset + wave), y, at.y - out.y * (inset + wave), color)
      }),
    )
    for (let k = 0; k < rings.length - 1; k++)
      edges.forEach((_, i) => {
        const j = (i + 1) % edges.length
        const [a, b, c, d] = [rings[k]![i]!, rings[k]![j]!, rings[k + 1]![i]!, rings[k + 1]![j]!]
        sheet.index.push(a, b, d, a, d, c)
      })
  }
  return sheet.geometry()
}

/** Las parcelas indicadas en una sola pieza: si son vecinas, se unen sin junta. */
export function plotModel(tiles: Tile[]): Model {
  const loops = outline(tiles)
  const build = new Builder().add('leaf', lawn(tiles, loops)).add('petal', earth(loops))

  // Piedras asomando en la tierra.
  const pick = random(23)
  const shades: Tones[] = [{ base: '#7a5a41', main: '#a07d60', tip: '#b89678' }, { base: '#6e625a', main: '#94877c', tip: '#b0a397' }]
  const kinds = [51, 54, 58, 63].map((seed, i) => stone({ size: [0.36, 0.24, 0.2], tones: shades[i % 2]!, seed, detail: 4 }))
  for (const edges of loops)
    for (let i = 2; i < edges.length; i += Math.round(pick(3, 7))) {
      const { at, out } = edges[i]!
      const kind = kinds[Math.floor(pick(0, kinds.length))]!
      build.add('petal', kind, { at: [at.x - out.x * 0.13, -pick(0.78, 1.16), at.y - out.y * 0.13], turn: [0, Math.atan2(out.x, out.y), pick(-0.25, 0.25)], size: pick(0.55, 1.15) })
    }

  return build.model((TILE * Math.SQRT2) / 2, 0, 0)
}

/** Dos matas pequeñas para repartir por la hierba: sola y con una florecilla al lado. */
export function tuftModels(): [plain: Model, flowering: Model] {
  const green = blade({ base: '#3b7630', main: '#4f9039', tip: '#93c866', length: 0.17, width: 0.042, thickness: 0.026, widest: 0.35, point: 0.8, bend: -0.5, detail: 0.2 })
  const petal = blade({ base: '#e8e0cf', main: '#fffaf0', tip: '#ffffff', length: 0.045, width: 0.036, thickness: 0.018, widest: 0.6, point: 0.5, detail: 0.15 })
  const heart = dome(0.014, 0.8, { base: '#e59a10', main: '#ffc22b', tip: '#ffd75c' }, 0.2)
  const make = (flowering: boolean) => {
    const build = new Builder()
    for (let k = 0; k < 4; k++) build.add('leaf', green, { at: [0, -0.01, 0], turn: [-0.85 - (k % 2) * 0.35, k * 1.7, 0], size: 0.8 + (k % 3) * 0.2 })
    if (flowering) {
      for (let k = 0; k < 5; k++) build.add('petal', petal, { at: [0.12, 0.02, 0.05], turn: [-0.25, (Math.PI * 2 * k) / 5, 0] })
      build.add('petal', heart, { at: [0.12, 0.024, 0.05] })
    }
    return build.model(0.1, 0.17, 0)
  }
  return [make(false), make(true)]
}

export interface Tuft {
  x: number
  z: number
  turn: number
  size: number
  /** Índice en `tuftModels()`. */
  kind: 0 | 1
}

/** Dónde va cada mata. Siempre en el mismo sitio; quien dibuja quita las que tapa un elemento. */
export const tufts = (tiles: Tile[]): Tuft[] =>
  tiles.flatMap(([column, row]) => {
    const pick = random(100 + column * 7 + row * 13)
    return Array.from({ length: 30 }, (_, i): Tuft => ({ x: column * TILE + pick(-2.65, 2.65), z: row * TILE + pick(-2.65, 2.65), turn: pick(0, 6.28), size: pick(0.85, 1.2), kind: i % 4 === 0 ? 1 : 0 }))
  })

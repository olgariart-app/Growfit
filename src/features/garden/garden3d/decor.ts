import { CatmullRomCurve3, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import type { ItemId } from '../domain/catalog'
import { blade, dome, tube, turned, type BladeShape, type Tones } from '@/features/growth/plant3d/shapes'
import { block, Builder, lump, matrix, random, spread, stone, type Ball, type Finish, type Model, type Point } from './build'

const TAU = Math.PI * 2
const LEAF: Tones = { base: '#24602b', main: '#428f3b', tip: '#62ab4d' }
const DEEP: Tones = { base: '#184a2c', main: '#2f7a40', tip: '#4c9a4c' }
const FRESH: Tones = { base: '#3a7d2c', main: '#67aa3c', tip: '#8cc653' }
const STEM: Tones = { base: '#2f7433', main: '#41893c', tip: '#4f9743' }
const BARK: Tones = { base: '#4d3222', main: '#7b543a', tip: '#966b4b' }
const WOOD: Tones = { base: '#9a6a42', main: '#c4925f', tip: '#dcb07d' }
const CREAM: Tones = { base: '#cfc4b0', main: '#f1eadc', tip: '#fffaf0' }
const STONE: Tones = { base: '#77746e', main: '#a9a69e', tip: '#cfccc3' }
const CLAY: Tones = { base: '#96472a', main: '#c96d45', tip: '#dd8a60' }
const SOIL: Tones = { base: '#432818', main: '#6b432d', tip: '#81543a' }
const YOLK: Tones = { base: '#e59a10', main: '#ffc22b', tip: '#ffd75c' }

const path = (...points: Point[]) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
const stalk = (curve: CatmullRomCurve3, thick: number, tones = STEM, rings = 6, sides = 6) => tube(curve, (t) => thick * (1.2 - 0.4 * t), tones, rings, sides)
const leaf = (shape: Partial<BladeShape>) =>
  blade({ ...LEAF, length: 0.3, width: 0.15, thickness: 0.06, widest: 0.48, point: 0.72, crease: 0.4, bend: -0.5, detail: 0.3, ...shape })

const OUT = new Vector3(0, 0, 1)
/** Postura para algo modelado hacia +Y (flores) que debe mirar hacia `direction`. */
const facing = (at: Vector3, direction: Vector3, spin: number, size = 1) =>
  new Matrix4().compose(
    at,
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spin)),
    new Vector3(size, size, size),
  )

interface FlowerShape {
  petal: BufferGeometry
  count: number
  heart: BufferGeometry
  out?: number
  pitch?: number
}

/** Flor abierta hacia +Y, con el centro en el origen. */
function flower(build: Builder, place: Matrix4, { petal, count, heart, out = 0.02, pitch = 0.25 }: FlowerShape) {
  for (let i = 0; i < count; i++) {
    const turn = (TAU * i) / count
    build.add('petal', petal, place.clone().multiply(matrix({ at: [Math.sin(turn) * out, 0, Math.cos(turn) * out], turn: [-pitch - (i % 2) * 0.08, turn, 0] })))
  }
  build.add('gloss', heart, place)
}

interface CrownShape {
  balls: Ball[]
  /** Color del interior de la copa: más oscuro, hace de sombra entre las hojas. */
  core: Tones
  leaves: BufferGeometry[]
  count: number
  finish?: Finish
  seed: number
  /** 0 pega las hojas a la copa; 1 las pone de punta. */
  lift?: number
}

/** Copa de hojas gordas que se montan como escamas sobre un volumen blando. Devuelve dónde hay superficie, para colgar frutos. */
function crown(build: Builder, { balls, core, leaves, count, finish = 'leaf', seed, lift = 0.5 }: CrownShape) {
  const pick = random(seed)
  build.add('leaf', lump({ balls: balls.map(([x, y, z, r]): Ball => [x, y, z, r * 0.9]), tones: core, detail: 6, seed }))
  const area = balls.reduce((sum, ball) => sum + ball[3] ** 2, 0)
  const surface: { at: Vector3; normal: Vector3 }[] = []
  balls.forEach(([x, y, z, radius], index) => {
    const center = new Vector3(x, y, z)
    for (const normal of spread(Math.round((count * radius ** 2) / area) + 2, seed + index)) {
      const at = normal.clone().multiplyScalar(radius).add(center)
      if (balls.some((ball, other) => other !== index && at.distanceTo(new Vector3(ball[0], ball[1], ball[2])) < ball[3] * 0.93)) continue
      surface.push({ at, normal })
      // Cae por la superficie, como un tejado, y se abre un poco hacia fuera.
      const down = new Vector3(0, -1, 0).addScaledVector(normal, normal.y)
      if (down.lengthSq() < 0.05) down.set(Math.cos(index * 2 + at.x * 40), 0, Math.sin(at.z * 40)).addScaledVector(normal, -normal.dot(down))
      down.normalize()
      const along = down.applyAxisAngle(normal, pick(-0.6, 0.6)).addScaledVector(normal, lift + pick(-0.12, 0.12)).normalize()
      const up = normal.clone().addScaledVector(along, -normal.dot(along)).normalize()
      const side = new Vector3().crossVectors(up, along)
      const size = pick(0.85, 1.15)
      const chosen = leaves[Math.floor(pick(0, leaves.length))]
      if (chosen)
        build.add(finish, chosen, new Matrix4().makeBasis(side, up, along).scale(new Vector3(size, size, size)).setPosition(at.clone().addScaledVector(normal, -0.05).addScaledVector(along, -0.06)))
    }
  })
  return surface
}

function daisies() {
  const build = new Builder()
  const pick = random(4)
  const petal = blade({ base: '#d9d3c6', main: '#fdfaf3', tip: '#ffffff', length: 0.17, width: 0.1, thickness: 0.045, widest: 0.62, point: 0.5, bend: 0.1, edge: 0.5, detail: 0.24 })
  const heart = dome(0.058, 0.7, YOLK, 0.34)
  const green = leaf({ ...FRESH, length: 0.24, width: 0.09 })
  const spots: [number, number, number][] = [[0, 0.02, 0.56], [-0.24, 0.08, 0.42], [0.22, 0.12, 0.4], [0.1, -0.22, 0.46], [-0.14, -0.2, 0.34], [0.02, 0.28, 0.28]]
  spots.forEach(([x, z, tall], i) => {
    const end: Point = [x * 1.35, tall, z * 1.35 + 0.03]
    build.add('leaf', stalk(path([x * 0.7, 0, z * 0.7], [x * 0.85, tall * 0.55, z * 0.8], end), 0.016))
    flower(build, facing(new Vector3(...end), new Vector3(x * 0.8, 1, z * 0.6 + 0.55).normalize(), i, 0.92 + pick(0, 0.2)), { petal, count: 9, heart, out: 0.035, pitch: 0.12 })
    for (let k = 0; k < 3; k++) build.add('leaf', green, { at: [x * 0.7, 0.01, z * 0.7], turn: [-pick(0.45, 0.95), i * 1.3 + k * 2.1, 0], size: pick(0.85, 1.2) })
  })
  return build.model(0.42, 0.65)
}

function bluebells() {
  const build = new Builder()
  const bell = turned([[0, 0.108], [0.018, 0.106], [0.045, 0.1], [0.056, 0.06], [0.058, 0.03], [0.078, 0]].reverse() as [number, number][], { base: '#7d93f2', main: '#5871dc', tip: '#4052b4' }, 10)
  const long = leaf({ ...DEEP, length: 0.52, width: 0.085, thickness: 0.05, bend: -0.9, detail: 0.3 })
  for (let i = 0; i < 5; i++) {
    const around = i * 2.4 + 0.5
    const [x, z] = [Math.cos(around) * (i ? 0.17 : 0), Math.sin(around) * (i ? 0.17 : 0)]
    const tall = 0.72 - i * 0.07
    const [dx, dz] = [Math.cos(around) * 0.2, Math.sin(around) * 0.2]
    const curve = path([x, 0, z], [x + dx * 0.15, tall * 0.6, z + dz * 0.15], [x + dx * 0.55, tall, z + dz * 0.55], [x + dx * 1.15, tall * 0.94, z + dz * 1.15])
    build.add('leaf', stalk(curve, 0.016, STEM, 9))
    for (let k = 0; k < 5; k++) {
      const point = curve.getPointAt(0.52 + k * 0.115)
      const side = around + (k % 2 ? 0.9 : -0.9)
      build.add('petal', bell, { at: [point.x + Math.cos(side) * 0.05, point.y - 0.1, point.z + Math.sin(side) * 0.05], turn: [Math.sin(side) * 0.3, 0, -Math.cos(side) * -0.3], size: 1.12 - k * 0.08 })
    }
    for (let k = 0; k < 2; k++) build.add('leaf', long, { at: [x, 0, z], turn: [-1.05 + k * 0.25, around + k * 2.6, 0], size: 1 - i * 0.05 })
  }
  return build.model(0.4, 0.75)
}

function mushrooms() {
  const build = new Builder()
  const cap = (tones: Tones) => turned([[0, 0.02], [0.11, 0], [0.17, 0.005], [0.185, 0.035], [0.17, 0.09], [0.12, 0.145], [0.06, 0.17], [0, 0.178]], tones, 22)
  const foot = turned([[0, 0], [0.075, 0], [0.066, 0.06], [0.05, 0.16], [0.052, 0.3], [0, 0.31]], CREAM, 14)
  const caps = [cap({ base: '#8a4f30', main: '#b9744a', tip: '#d3946a' }), cap({ base: '#b98d5a', main: '#dfbb88', tip: '#f0d8ae' })]
  const each: [number, number, number, number][] = [[0, 0, 1.25, 0], [-0.24, 0.12, 0.85, 0], [0.22, 0.16, 0.68, 1], [0.18, -0.2, 0.9, 1]]
  each.forEach(([x, z, size, kind], i) => {
    const lean: Point = [z * 0.4, i, -x * 0.4]
    const place = matrix({ at: [x, 0, z], turn: lean, size })
    build.add('petal', foot, place)
    const head = caps[kind]
    if (head) build.add('petal', head, place.clone().multiply(matrix({ at: [0, 0.26, 0] })))
  })
  const green = leaf({ ...FRESH, length: 0.2, width: 0.07 })
  for (let i = 0; i < 9; i++) build.add('leaf', green, { at: [Math.cos(i * 0.7) * 0.2, 0, Math.sin(i * 0.7) * 0.2], turn: [-0.9, Math.PI / 2 - i * 0.7, 0] })
  return build.model(0.38, 0.6)
}

function bush() {
  const build = new Builder()
  crown(build, {
    balls: [[0, 0.36, 0, 0.36], [-0.27, 0.25, 0.08, 0.25], [0.27, 0.27, 0.05, 0.27], [0.05, 0.24, 0.26, 0.24], [0, 0.24, -0.24, 0.24]],
    core: DEEP, leaves: [leaf({ length: 0.27, width: 0.18, thickness: 0.075, bend: -0.45, detail: 0.26 }), leaf({ ...FRESH, length: 0.25, width: 0.17, thickness: 0.075, bend: -0.45, detail: 0.26 }), leaf({ base: '#2b6b2f', main: '#529c40', tip: '#7dbb52', length: 0.28, width: 0.18, thickness: 0.075, bend: -0.35, detail: 0.26 })], count: 128, seed: 3, lift: 0.5,
  })
  return build.model(0.55, 0.8)
}

function flowerBush() {
  const build = new Builder()
  const big = leaf({ ...DEEP, length: 0.36, width: 0.21, thickness: 0.08, bend: -0.55, detail: 0.29 })
  crown(build, { balls: [[0, 0.24, 0, 0.32], [-0.24, 0.17, 0, 0.2], [0.24, 0.17, 0, 0.2]], core: DEEP, leaves: [big, leaf({ length: 0.34, width: 0.2, thickness: 0.08, detail: 0.29 })], count: 40, seed: 8, lift: 0.5 })
  const pom = (tones: Tones, seed: number) => lump({ balls: [[0, 0, 0, 0.18]], tones, bumps: { count: 24, height: 0.05 }, detail: 6, seed })
  const poms = [pom({ base: '#b94f86', main: '#ee8fb8', tip: '#ffc3da' }, 1), pom({ base: '#8e62bd', main: '#c39be8', tip: '#e6cdfb' }, 2)]
  const heads: [number, number, number, number, number][] = [[0, 0.62, 0.02, 1.1, 0], [-0.27, 0.48, 0.1, 0.95, 1], [0.27, 0.5, 0.08, 1, 0], [0.04, 0.42, 0.32, 0.9, 1], [-0.12, 0.5, -0.25, 0.95, 0], [0.2, 0.46, -0.24, 0.85, 1]]
  heads.forEach(([x, y, z, size, kind], i) => {
    const head = poms[kind]
    if (head) build.add('petal', head, { at: [x, y, z], turn: [z, i, -x], size: [size, size * 0.86, size] })
  })
  return build.model(0.52, 0.82)
}

/** Tronco con raíces algo abiertas y ramas que entran en la copa. */
function trunk(build: Builder, curve: CatmullRomCurve3, thick: number, tones: Tones, branches: [from: number, to: Point][]) {
  build.add('petal', tube(curve, (t) => thick * (0.75 * Math.exp(-t * 7) + 1.05 - 0.45 * t), tones, 14, 12))
  for (const [from, to] of branches) {
    const start = curve.getPointAt(from)
    const end = new Vector3(...to)
    const middle = start.clone().lerp(end, 0.5).add(new Vector3(0, -0.05, 0))
    build.add('petal', tube(new CatmullRomCurve3([start, middle, end]), (t) => thick * (0.62 - 0.25 * t), tones, 5, 7))
  }
}

function olive() {
  const build = new Builder()
  trunk(build, path([0, 0, 0], [0.12, 0.35, 0.03], [-0.07, 0.75, 0], [0.04, 1.2, 0]), 0.125, { base: '#5c4a3a', main: '#8a7660', tip: '#a3907a' }, [[0.62, [-0.42, 1.32, 0.05]], [0.7, [0.44, 1.42, 0]]])
  const tones: Tones = { base: '#4b6a48', main: '#7d9c6d', tip: '#a9c096' }
  const surface = crown(build, {
    balls: [[0, 1.78, 0, 0.5], [-0.5, 1.45, 0.06, 0.36], [0.52, 1.52, 0.02, 0.38], [0.1, 1.42, 0.4, 0.32], [-0.05, 1.45, -0.4, 0.34]],
    core: { base: '#38523a', main: '#55774f', tip: '#6c8c60' }, leaves: [leaf({ ...tones, length: 0.34, width: 0.13, thickness: 0.06, detail: 0.22 }), leaf({ ...tones, main: '#8fae7c', length: 0.32, width: 0.125, thickness: 0.06, detail: 0.22 })], count: 150, seed: 5, lift: 0.7,
  })
  const fruit = dome(0.042, 1.25, { base: '#2f2a3d', main: '#4d4560', tip: '#6d6482' }, 0.34)
  surface.filter(({ normal }, i) => i % 9 === 4 && normal.y < 0.3).forEach(({ at, normal }) => build.add('gloss', fruit, { at: at.addScaledVector(normal, 0.03).setY(at.y - 0.09).toArray() as Point }))
  return build.model(0.42, 2.3, 0.3)
}

function cherry() {
  const build = new Builder()
  trunk(build, path([0, 0, 0], [-0.06, 0.4, 0], [0.09, 0.85, 0.03], [0, 1.3, 0]), 0.12, { base: '#3f2723', main: '#6b453b', tip: '#855b4d' }, [[0.6, [0.5, 1.42, 0.05]], [0.7, [-0.48, 1.5, 0]], [0.75, [0.05, 1.45, 0.35]]])
  const balls: Ball[] = [[0, 1.95, 0, 0.52], [-0.54, 1.62, 0.04, 0.4], [0.56, 1.58, 0.04, 0.4], [0.08, 1.5, 0.44, 0.36], [-0.04, 1.55, -0.44, 0.38]]
  const pink: Tones = { base: '#cf7698', main: '#f5abc4', tip: '#ffd0df' }
  build.add('petal', lump({ balls: balls.map(([x, y, z, r]): Ball => [x, y, z, r * 0.94]), tones: pink, bumps: { count: 70, height: 0.07 }, detail: 11, seed: 2 }))
  const petal = blade({ base: '#ee8fb0', main: '#ffd3e0', tip: '#fff0f4', length: 0.115, width: 0.105, thickness: 0.04, widest: 0.62, point: 0.5, detail: 0.16, bend: 0.3 })
  const heart = dome(0.026, 0.8, { base: '#d1486f', main: '#e8668a', tip: '#f58aa6' }, 0.18)
  const pick = random(6)
  balls.forEach(([x, y, z, radius], index) => {
    for (const normal of spread(11, index * 1.7)) {
      const at = normal.clone().multiplyScalar(radius * 1.02).add(new Vector3(x, y, z))
      if (normal.y < -0.5 || balls.some((ball, other) => other !== index && at.distanceTo(new Vector3(ball[0], ball[1], ball[2])) < ball[3])) continue
      flower(build, facing(at, normal, pick(0, 6), pick(0.95, 1.35)), { petal, count: 5, heart, out: 0.022, pitch: 0.2 })
    }
  })
  return build.model(0.42, 2.5, 0.3)
}

function pine() {
  const build = new Builder()
  trunk(build, path([0, 0, 0], [0.01, 0.4, 0], [0, 1.2, 0], [0, 2.1, 0]), 0.1, BARK, [])
  const tiers: [height: number, length: number, count: number][] = [[0.62, 0.74, 13], [1.02, 0.62, 12], [1.4, 0.5, 10], [1.75, 0.38, 8], [2.05, 0.26, 6]]
  tiers.forEach(([height, length, count], tier) => {
    const make = (tones: Tones) => blade({ ...tones, length, width: length * 0.52, thickness: length * 0.27, widest: 0.5, point: 0.62, crease: 0.25, bend: -0.45, edge: 0.4, detail: 0.32 })
    const shades = [make({ base: '#154a32', main: '#2b7751', tip: '#62ab76' }), make({ base: '#1a543a', main: '#38855a', tip: '#7abb84' })]
    build.add('leaf', turned([[0, 0], [length * 0.55, 0.02], [length * 0.32, length * 0.34], [0.03, length * 0.72], [0, length * 0.74]], { base: '#0e3324', main: '#1b553b', tip: '#2b7150' }, 16), { at: [0, height - 0.04, 0] })
    for (let i = 0; i < count; i++) {
      const shade = shades[i % 2]
      if (shade) build.add('leaf', shade, { at: [0, height + length * 0.42, 0], turn: [0.62 + (i % 2) * 0.1, (TAU * (i + tier * 0.5)) / count, 0] })
    }
  })
  const top = blade({ base: '#1c5a3e', main: '#35805a', tip: '#64ab7c', length: 0.34, width: 0.17, thickness: 0.17, widest: 0.35, point: 0.7, detail: 0.4 })
  build.add('leaf', top, { at: [0, 2.08, 0], turn: [-Math.PI / 2, 0, 0] })
  return build.model(0.42, 2.42, 0.3)
}

function clayPot() {
  const build = new Builder()
  const pot = turned([[0, 0], [0.17, 0], [0.19, 0.02], [0.245, 0.3], [0.25, 0.33], [0.285, 0.34], [0.298, 0.37], [0.298, 0.42], [0.285, 0.45], [0.255, 0.45], [0.24, 0.41], [0, 0.4]], CLAY, 28)
  build.add('petal', pot).add('petal', dome(0.24, 0.22, SOIL, 0.6), { at: [0, 0.4, 0] })
  const green = leaf({ ...LEAF, length: 0.3, width: 0.2, thickness: 0.07, stalk: 0.22, stalkRadius: 0.018, bend: -0.5, detail: 0.36 })
  for (let i = 0; i < 13; i++) build.add('leaf', green, { at: [0, 0.42, 0], turn: [-0.35 - (i % 3) * 0.33, i * 2.4, 0], size: 1.05 - (i % 3) * 0.08 })
  const petal = blade({ base: '#c23a3f', main: '#ee6a5e', tip: '#ff9583', length: 0.105, width: 0.1, thickness: 0.045, widest: 0.62, point: 0.5, detail: 0.22, bend: 0.2 })
  const heart = dome(0.028, 0.8, YOLK, 0.26)
  for (let i = 0; i < 7; i++) {
    const [x, z, y] = [Math.cos(i * 2.4) * (i ? 0.2 : 0), Math.sin(i * 2.4) * (i ? 0.2 : 0), 0.86 - (i ? 0.12 + (i % 2) * 0.06 : 0)]
    build.add('leaf', stalk(path([x * 0.3, 0.42, z * 0.3], [x * 0.7, y * 0.8, z * 0.7], [x, y, z]), 0.013, STEM, 4, 5))
    flower(build, facing(new Vector3(x, y, z), new Vector3(x * 1.6, 1, z * 1.6 + 0.35).normalize(), i, 1.15), { petal, count: 5, heart, out: 0.02, pitch: 0.2 })
  }
  return build.model(0.34, 0.9, 0.1)
}

function planter() {
  const build = new Builder()
  const plank = block(1.02, 0.15, 0.05, 0.022, WOOD)
  const side = block(0.05, 0.15, 0.4, 0.022, WOOD)
  for (const y of [0.13, 0.285]) {
    for (const z of [-0.2, 0.2]) build.add('petal', plank, { at: [0, y, z] })
    for (const x of [-0.48, 0.48]) build.add('petal', side, { at: [x, y, 0] })
  }
  const post = block(0.08, 0.42, 0.08, 0.025, { base: '#7d5333', main: '#a9784a', tip: '#c4935f' })
  for (const x of [-0.49, 0.49]) for (const z of [-0.2, 0.2]) build.add('petal', post, { at: [x, 0.21, z] })
  build.add('petal', block(0.94, 0.2, 0.38, 0.05, SOIL), { at: [0, 0.25, 0] })
  const kinds: Tones[] = [{ base: '#2f8066', main: '#5fb590', tip: '#b6dcb0' }, { base: '#6a4c8f', main: '#a484c6', tip: '#dcb4d6' }, { base: '#4c8a3c', main: '#86b95a', tip: '#f0a78c' }]
  kinds.forEach((tones, k) => {
    const fat = blade({ ...tones, tipFrom: 0.75, length: 0.2, width: 0.12, thickness: 0.06, widest: 0.62, point: 0.62, bend: 0.5, cup: 0.15, detail: 0.23 })
    const rings: [number, number, number][] = [[8, 1, 0.3], [7, 0.8, 0.72], [4, 0.55, 1.15]]
    rings.forEach(([count, size, pitch], ring) => {
      for (let i = 0; i < count; i++) build.add('leaf', fat, { at: [(k - 1) * 0.31, 0.35 + ring * 0.015, 0], turn: [-pitch, (TAU * (i + ring / 2)) / count, 0], size: size * (k === 1 ? 1.12 : 0.98) })
    })
  })
  return build.model(0.52, 0.55, 0.1)
}

const rock = () =>
  new Builder()
    .add('petal', stone({ size: [0.82, 0.62, 0.66], tones: STONE, seed: 5, detail: 11, moss: '#6f9d4a' }), { turn: [0, 0.5, 0] })
    .model(0.42, 0.55, 0.2)

function rocks() {
  const build = new Builder()
  build.add('petal', stone({ size: [0.72, 0.72, 0.6], tones: STONE, seed: 9, detail: 9, moss: '#6f9d4a' }), { at: [-0.16, 0, -0.08], turn: [0, 0.4, 0] })
  build.add('petal', stone({ size: [0.5, 0.38, 0.46], tones: { base: '#837a6c', main: '#b5aa99', tip: '#d8cebd' }, seed: 12, detail: 7 }), { at: [0.33, 0, 0.08], turn: [0, 1.2, 0] })
  build.add('petal', stone({ size: [0.3, 0.2, 0.28], tones: STONE, seed: 21, detail: 5 }), { at: [0.02, 0, 0.36] })
  const green = leaf({ ...FRESH, length: 0.26, width: 0.07, thickness: 0.045 })
  for (let i = 0; i < 9; i++) build.add('leaf', green, { at: [0.16 + Math.cos(i) * 0.04, 0, 0.27 + Math.sin(i) * 0.03], turn: [-0.75 - (i % 3) * 0.22, i * 0.75, 0], size: 0.8 + (i % 3) * 0.15 })
  return build.model(0.52, 0.65, 0.2)
}

function steppingStones() {
  const build = new Builder()
  const slab = (seed: number) => stone({ size: [0.5, 0.13, 0.42], tones: { base: '#8d877b', main: '#bdb6a7', tip: '#ddd7c9' }, seed, detail: 7, faces: 15 })
  const each: [number, number, number, number][] = [[-0.16, -0.3, 0.2, 1], [0.17, 0.02, 1.1, 1.05], [-0.14, 0.32, 2.3, 0.95]]
  each.forEach(([x, z, turn, size], i) => build.add('petal', slab(31 + i * 3), { at: [x, 0, z], turn: [0, turn, 0], size: [size, 1, size] }))
  const green = leaf({ ...FRESH, length: 0.13, width: 0.045, thickness: 0.03, detail: 0.22 })
  for (let i = 0; i < 14; i++) build.add('leaf', green, { at: [Math.cos(i * 2.4) * 0.34, 0, Math.sin(i * 2.4) * 0.4], turn: [-1, i, 0] })
  return build.model(0.5, 0.1, 0.07)
}

/** Tramo recto a lo largo de Z: los extremos en z = ±0,5 son iguales y casan entre sí. */
function gravel() {
  const build = new Builder()
  const bed = tube(new CatmullRomCurve3([new Vector3(0, 0, -0.5), new Vector3(0, 0, 0), new Vector3(0, 0, 0.5)]), () => 0.41, { base: '#c9b38d', main: '#c9b38d', tip: '#c9b38d' }, 4, 24)
  const position = bed.getAttribute('position')
  for (let i = 0; i < position.count; i++) if (Math.abs(position.getZ(i)) > 0.5) position.setZ(i, Math.sign(position.getZ(i)) * 0.5)
  build.add('petal', bed, { size: [1, 0.1, 1] })
  const pebble = (tones: Tones) => dome(0.05, 0.62, tones, 0.2)
  const pebbles = [pebble({ base: '#a58f6b', main: '#d8c39d', tip: '#eddcbb' }), pebble({ base: '#9a8a74', main: '#c4b49d', tip: '#dfd2be' }), pebble({ base: '#b09a7a', main: '#efe2c8', tip: '#fbf3e1' })]
  const pick = random(14)
  for (let row = 0; row < 8; row++)
    for (let column = 0; column < 6; column++) {
      const x = -0.31 + column * 0.124 + (row % 2) * 0.05 - 0.025 + pick(-0.03, 0.03)
      const size = pick(0.65, 1.15)
      const kind = pebbles[Math.floor(pick(0, 3))]
      if (kind) build.add('petal', kind, { at: [x, 0.036 * Math.sqrt(Math.max(0, 1 - (x / 0.41) ** 2)), -0.4375 + row * 0.125 + pick(-0.025, 0.025)], turn: [0, pick(0, 3), 0], size: [size * 1.2, size, size] })
    }
  const edge = (seed: number) => stone({ size: [0.15, 0.13, 0.19], tones: STONE, seed, detail: 2, faces: 11 })
  const edges = [edge(3), edge(7), edge(11)]
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const border = edges[(i + (side > 0 ? 1 : 0)) % 3]
      if (border) build.add('petal', border, { at: [side * 0.42, -0.01, -0.4 + i * 0.2], turn: [0, i * 1.3, 0] })
    }
  return build.model(0.5, 0.12, 0.05)
}

function fence() {
  const build = new Builder()
  const picket = blade({ ...CREAM, length: 0.76, width: 0.13, thickness: 0.06, widest: 0.42, point: 0.13, detail: 0.5 })
  for (const y of [0.22, 0.46]) build.add('petal', block(1, 0.075, 0.045, 0.02, CREAM), { at: [0, y, -0.04] })
  for (let i = 0; i < 5; i++) build.add('petal', picket, { at: [-0.4 + i * 0.2, -0.03, 0], turn: [-Math.PI / 2, 0, 0] })
  return build.model(0.5, 0.72, 0.14)
}

function lantern() {
  const build = new Builder()
  const iron: Tones = { base: '#22312c', main: '#3a5048', tip: '#567065' }
  build.add('gloss', turned([[0, 0], [0.16, 0], [0.165, 0.035], [0.11, 0.07], [0.06, 0.11], [0.035, 0.18], [0.03, 0.5], [0.028, 0.88], [0.045, 0.92], [0.045, 0.95], [0.028, 0.98], [0.06, 1.0], [0.115, 1.02], [0.12, 1.045], [0, 1.045]], iron, 18))
  build.add('gloss', turned([[0, 1.04], [0.085, 1.04], [0.115, 1.1], [0.12, 1.18], [0.1, 1.26], [0, 1.27]], { base: '#ffcf70', main: '#ffe7ae', tip: '#fff6dc' }, 18))
  build.add('gloss', turned([[0, 1.255], [0.15, 1.255], [0.155, 1.275], [0.1, 1.33], [0.04, 1.37], [0.022, 1.4], [0.03, 1.425], [0.02, 1.45], [0, 1.455]], iron, 18))
  const rib = block(0.018, 0.24, 0.018, 0.007, iron, 1)
  for (let i = 0; i < 4; i++) build.add('gloss', rib, { at: [Math.cos(i * 1.571 + 0.785) * 0.122, 1.15, Math.sin(i * 1.571 + 0.785) * 0.122] })
  return build.model(0.2, 1.45, 0.12)
}

function bench() {
  const build = new Builder()
  const slat = block(1.24, 0.045, 0.115, 0.02, WOOD)
  for (let i = 0; i < 3; i++) build.add('petal', slat, { at: [0, 0.4, -0.12 + i * 0.135] })
  for (let i = 0; i < 2; i++) build.add('petal', slat, { at: [0, 0.6 + i * 0.145, -0.235 - i * 0.035], turn: [Math.PI / 2 - 0.24, 0, 0] })
  const iron: Tones = { base: '#26362f', main: '#3f564c', tip: '#5b7568' }
  for (const x of [-0.5, 0.5]) {
    build.add('gloss', tube(path([x, 0, 0.2], [x, 0.2, 0.17], [x, 0.36, 0.16], [x, 0.365, 0], [x, 0.37, -0.17], [x, 0.55, -0.24], [x, 0.82, -0.315]), () => 0.026, iron, 16, 7))
    build.add('gloss', tube(path([x, 0, -0.27], [x, 0.18, -0.22], [x, 0.36, -0.16]), () => 0.026, iron, 6, 7))
    build.add('gloss', tube(path([x, 0.36, 0.17], [x, 0.52, 0.18], [x, 0.58, 0.06], [x, 0.58, -0.24]), () => 0.022, iron, 10, 7))
  }
  return build.model(0.66, 0.84, 0.12)
}

const WATER: Tones = { base: '#3f94a8', main: '#6dbccb', tip: '#a5dde2' }

function birdbath() {
  const build = new Builder()
  const pale: Tones = { base: '#a19a8c', main: '#d3ccbe', tip: '#efe9dd' }
  build.add('petal', turned([[0, 0], [0.24, 0], [0.25, 0.05], [0.2, 0.09], [0.12, 0.13], [0.085, 0.2], [0.075, 0.4], [0.1, 0.52], [0.16, 0.58], [0.32, 0.64], [0.4, 0.7], [0.425, 0.76], [0.41, 0.785], [0.37, 0.78], [0.33, 0.735], [0, 0.72]], pale, 32))
  build.add('gloss', turned([[0, 0.745], [0.2, 0.746], [0.34, 0.748], [0.345, 0.755], [0.2, 0.757], [0, 0.757]], WATER, 28))
  const green = leaf({ ...FRESH, length: 0.18, width: 0.08 })
  for (let i = 0; i < 12; i++) build.add('leaf', green, { at: [Math.cos(i * 0.52) * 0.22, 0, Math.sin(i * 0.52) * 0.22], turn: [-0.7 - (i % 2) * 0.3, Math.PI / 2 - i * 0.52, 0] })
  return build.model(0.42, 0.79, 0.14)
}

/** Contorno del estanque: un óvalo con una bahía. */
const shore = (turn: number) => 0.92 + 0.13 * Math.cos(2 * turn + 0.4) + 0.07 * Math.sin(3 * turn)

function pond() {
  const build = new Builder()
  const water = turned([[0, 0], [0.45, 0.028], [0.8, 0.03], [1, 0.03], [1.02, 0.02], [1, 0], [0.6, 0.035], [0, 0.04]], { base: '#2f7f94', main: '#5db3c4', tip: '#8fd3da' }, 40)
  const position = water.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const reach = shore(Math.atan2(position.getZ(i), position.getX(i)))
    position.setX(i, position.getX(i) * reach)
    position.setZ(i, position.getZ(i) * reach)
  }
  water.computeVertexNormals()
  build.add('gloss', water)
  const kinds = [stone({ size: [0.3, 0.2, 0.24], tones: STONE, seed: 41, detail: 3 }), stone({ size: [0.34, 0.24, 0.26], tones: { base: '#837a6c', main: '#b5aa99', tip: '#d8cebd' }, seed: 44, detail: 3 }), stone({ size: [0.26, 0.16, 0.22], tones: STONE, seed: 47, detail: 3, moss: '#6f9d4a' })]
  for (let i = 0; i < 24; i++) {
    const turn = (TAU * i) / 24
    const border = kinds[(i * 7) % 3]
    if (border) build.add('petal', border, { at: [Math.cos(turn) * shore(turn) * 1.03, -0.02, Math.sin(turn) * shore(turn) * 1.03], turn: [0, -turn + Math.PI / 2, 0], size: 0.95 + ((i * 5) % 4) * 0.07 })
  }
  const pad = turned([[0, 0], [0.13, 0], [0.15, 0.012], [0.13, 0.024], [0, 0.016]], FRESH, 16)
  const pads: [number, number, number][] = [[-0.35, 0.2, 1.1], [-0.08, 0.36, 0.8], [0.42, -0.22, 1]]
  for (const [x, z, size] of pads) build.add('leaf', pad, { at: [x, 0.036, z], size })
  const petal = blade({ base: '#e58fae', main: '#ffd9e4', tip: '#fff5f8', length: 0.13, width: 0.075, thickness: 0.035, widest: 0.5, point: 0.65, bend: 0.5, detail: 0.24 })
  const lily = matrix({ at: [-0.35, 0.065, 0.2] })
  flower(build, lily, { petal, count: 8, heart: dome(0.035, 0.8, YOLK, 0.3), pitch: 0.45 })
  flower(build, lily.clone().multiply(matrix({ turn: [0, 0.4, 0], size: 0.8 })), { petal, count: 6, heart: dome(0.035, 0.8, YOLK, 0.3), pitch: 0.95 })
  const reed = leaf({ ...LEAF, length: 0.6, width: 0.06, thickness: 0.04, bend: -0.35, detail: 0.28 })
  for (let i = 0; i < 11; i++) build.add('leaf', reed, { at: [0.72 + Math.cos(i * 2) * 0.09, 0, -0.52 + Math.sin(i * 2) * 0.08], turn: [-1.2 - (i % 3) * 0.12, i * 1.9, 0], size: 0.75 + (i % 4) * 0.12 })
  return build.model(1.12, 0.6, 0.05)
}

function arch() {
  const build = new Builder()
  const curve = path([-0.62, 0, 0], [-0.62, 0.7, 0], [-0.56, 1.25, 0], [-0.3, 1.62, 0], [0, 1.74, 0], [0.3, 1.62, 0], [0.56, 1.25, 0], [0.62, 0.7, 0], [0.62, 0, 0])
  for (const z of [-0.15, 0.15]) build.add('petal', tube(curve, () => 0.032, CREAM, 30, 7), { at: [0, 0, z] })
  const rung = block(0.04, 0.04, 0.32, 0.015, CREAM, 1)
  for (let i = 1; i < 12; i++) build.add('petal', rung, { at: curve.getPointAt(i / 12).toArray() as Point })
  const greens = [leaf({ length: 0.2, width: 0.13, thickness: 0.055, detail: 0.22 }), leaf({ ...FRESH, length: 0.18, width: 0.12, thickness: 0.055, detail: 0.26 })]
  const petal = blade({ base: '#d9708f', main: '#ffb3c6', tip: '#ffe0e8', length: 0.11, width: 0.1, thickness: 0.045, widest: 0.6, point: 0.5, bend: 0.4, detail: 0.2 })
  const heart = dome(0.028, 0.8, YOLK, 0.24)
  const pick = random(17)
  for (let i = 0; i < 64; i++) {
    const t = i < 40 ? pick(0, 0.62) : pick(0.62, 1)
    const at = curve.getPointAt(t)
    const away = new Vector3(at.x, Math.max(0, at.y - 0.9), pick(-0.6, 0.9)).normalize()
    at.addScaledVector(away, 0.05).setZ(pick(-0.2, 0.2))
    const green = greens[i % 2]
    if (green) build.add('leaf', green, new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(OUT, away)).setPosition(at).multiply(matrix({ turn: [pick(-0.4, 0.6), pick(-0.7, 0.7), pick(-1, 1)], size: pick(0.85, 1.2) })))
    if (i % 4 === 0) flower(build, facing(at.clone().addScaledVector(away, 0.09), away, i, pick(1, 1.3)), { petal, count: 5, heart, out: 0.02, pitch: 0.3 })
  }
  return build.model(0.72, 1.8, 0.14)
}

const makers: Record<ItemId, () => Model> = {
  daisies, bluebells, mushrooms, bush, 'flower-bush': flowerBush, olive, cherry, pine, 'clay-pot': clayPot, planter,
  rock, rocks, 'stepping-stones': steppingStones, gravel, fence, lantern, bench, birdbath, pond, arch,
}

/** Crea el elemento desde cero. Quien lo pide guarda el resultado y libera sus geometrías. */
export const decorModel = (id: ItemId): Model => makers[id]()

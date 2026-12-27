import type { GardenPiece } from '@/core/db/schema'
import { PLANT_RADIUS, isItem, items } from './catalog'

/** Lado de cada parcela. */
export const PLOT_SIZE = 6
/** En qué orden se añaden y dónde: juntas forman un solo jardín de 2 × 2. */
export const PLOTS: [col: number, row: number][] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
]
/** Por encima, el 3D dejaría de ir fluido en un teléfono. */
export const PIECES_PER_PLOT = 40

export interface Point {
  x: number
  z: number
}

export type Piece = Pick<GardenPiece, 'id' | 'plantId' | 'item'> & Point

const radiusOf = ({ item }: Pick<Piece, 'item'>) => (isItem(item) ? items[item].radius : PLANT_RADIUS)
const isFlat = ({ item }: Pick<Piece, 'item'>) => isItem(item) && items[item].flat === true

/** Las copas y las hojas pueden rozarse: solo se separan los troncos y las bases. */
const CLOSENESS = 0.8
const HALF = PLOT_SIZE / 2

/** Parte de la pieza que debe quedar sobre la hierba, para que no asome por el borde. */
const inset = (piece: Pick<Piece, 'item'>) => radiusOf(piece) * CLOSENESS

function plotAt({ x, z }: Point, plots: number) {
  return PLOTS.slice(0, plots).find(([col, row]) => Math.abs(x - col * PLOT_SIZE) <= HALF && Math.abs(z - row * PLOT_SIZE) <= HALF)
}

export function onLand(piece: Piece, plots: number): boolean {
  const edge = inset(piece)
  return (
    plotAt(piece, plots) !== undefined &&
    [-edge, edge].every((dx) => [-edge, edge].every((dz) => plotAt({ x: piece.x + dx, z: piece.z + dz }, plots) !== undefined))
  )
}

/** El punto de tierra más cercano donde cabe entera, al arrastrar más allá del borde. */
export function clampToLand(piece: Piece, plots: number): Point {
  if (onLand(piece, plots)) return { x: piece.x, z: piece.z }
  const reach = HALF - inset(piece)
  const clamp = (value: number, center: number) => Math.min(center + reach, Math.max(center - reach, value))
  const candidates = PLOTS.slice(0, plots).map(([col, row]) => ({ x: clamp(piece.x, col * PLOT_SIZE), z: clamp(piece.z, row * PLOT_SIZE) }))
  return candidates.reduce((a, b) => (distance(b, piece) < distance(a, piece) ? b : a))
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

/** Lo que va a ras de suelo no estorba a nadie. */
export const collides = (piece: Piece, pieces: Piece[]) =>
  !isFlat(piece) &&
  pieces.some((other) => other.id !== piece.id && !isFlat(other) && distance(piece, other) < (radiusOf(piece) + radiusOf(other)) * CLOSENESS)

export const fits = (piece: Piece, pieces: Piece[], plots: number) => onLand(piece, plots) && !collides(piece, pieces)

const STEP = 0.5

/** El hueco libre más cercano a un punto. `null` si no cabe en ningún sitio. */
export function freeSpot(piece: Omit<Piece, 'x' | 'z'>, pieces: Piece[], plots: number, near: Point = { x: 0, z: 0 }): Point | null {
  const reach = HALF - STEP / 2
  const spots = PLOTS.slice(0, plots).flatMap(([col, row]) => {
    const points: Point[] = []
    for (let x = -reach; x <= reach; x += STEP)
      for (let z = -reach; z <= reach; z += STEP) points.push({ x: x + col * PLOT_SIZE, z: z + row * PLOT_SIZE })
    return points
  })
  // Sobre un tramo de camino ya puesto no se vería que se ha añadido otro.
  const taken = (spot: Point) => isFlat(piece) && pieces.some((other) => isFlat(other) && distance(other, spot) < 0.9)
  return (
    spots.sort((a, b) => distance(a, near) - distance(b, near)).find((spot) => !taken(spot) && fits({ ...piece, ...spot }, pieces, plots)) ?? null
  )
}

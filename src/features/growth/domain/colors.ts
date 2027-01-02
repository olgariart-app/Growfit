import type { SpeciesId } from '@/core/db/schema'

/** De la base a la punta de cada pieza. */
export type Ramp = [base: string, main: string, tip: string]

export interface PlantColor {
  /** Se guarda en la planta: no se renombra. */
  id: string
  name: string
  /** Para la muestra redonda. */
  swatch: string
  /** Sin esto, la planta es la original y no se toca nada. */
  tones?: {
    petal: Ramp
    /** Tiñe un poco tallos y hojas: así el brote ya anuncia el color de la planta adulta. */
    foliage: string
    /** Si las hojas son lo que se ve, como en la echeveria, llevan su propia gama. */
    leaf?: Ramp
  }
}

/** La primera es la original de cada especie, y la que tienen las plantas anteriores a que se pudiera elegir. */
export const plantColors: Record<SpeciesId, [PlantColor, ...PlantColor[]]> = {
  gazania: [
    { id: 'orange', name: 'Naranja', swatch: '#fb8f2c' },
    { id: 'fuchsia', name: 'Fucsia', swatch: '#e2439a', tones: { petal: ['#a81a68', '#e2439a', '#f673b8'], foliage: '#7d3f6e' } },
    { id: 'cream', name: 'Crema', swatch: '#ffeec2', tones: { petal: ['#dcae5c', '#ffeec2', '#fff8e4'], foliage: '#b9c878' } },
    { id: 'red', name: 'Rojo', swatch: '#b52c35', tones: { petal: ['#5f0f1c', '#a3242f', '#cc4a4b'], foliage: '#6b3034' } },
  ],
  cosmos: [
    { id: 'coral', name: 'Coral', swatch: '#ec5c72' },
    { id: 'white', name: 'Blanco', swatch: '#fbf7f4', tones: { petal: ['#cfc3d3', '#fbf7f4', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'violet', name: 'Violeta', swatch: '#8d5fd3', tones: { petal: ['#5a2fa0', '#8d5fd3', '#b48cf0'], foliage: '#5b4b93' } },
    { id: 'apricot', name: 'Albaricoque', swatch: '#ffab5e', tones: { petal: ['#dc6f24', '#ffab5e', '#ffcb92'], foliage: '#a88a3c' } },
  ],
  tulip: [
    { id: 'mixed', name: 'Tres colores', swatch: 'linear-gradient(120deg, #e8464a 34%, #f98f2f 34% 67%, #ea5e8c 67%)' },
    { id: 'yellow', name: 'Amarillo', swatch: '#ffcf38', tones: { petal: ['#dc9410', '#ffcf38', '#ffe682'], foliage: '#b3b83c' } },
    { id: 'purple', name: 'Morado', swatch: '#7a3f9e', tones: { petal: ['#43195f', '#7a3f9e', '#a86fca'], foliage: '#5a4380' } },
    { id: 'white', name: 'Blanco', swatch: '#fbf8f2', tones: { petal: ['#c9cfa8', '#fbf8f2', '#ffffff'], foliage: '#a9cf9a' } },
  ],
  lavender: [
    { id: 'violet', name: 'Violeta', swatch: '#7f60de' },
    { id: 'pink', name: 'Rosa', swatch: '#ec7fb0', tones: { petal: ['#c04a82', '#ec7fb0', '#fbabcc'], foliage: '#b08a92' } },
    { id: 'white', name: 'Blanca', swatch: '#f8f6fb', tones: { petal: ['#c2c3d4', '#f8f6fb', '#ffffff'], foliage: '#bcd8b8' } },
    { id: 'blue', name: 'Azul', swatch: '#3f7be0', tones: { petal: ['#1f479f', '#3f7be0', '#77a8f6'], foliage: '#4d8fa3' } },
  ],
  clusia: [
    { id: 'pink', name: 'Rosa', swatch: '#ffc4d0' },
    { id: 'red', name: 'Roja', swatch: '#dd3a44', tones: { petal: ['#971a2c', '#dd3a44', '#f4736f'], foliage: '#8a5230' } },
    { id: 'yellow', name: 'Amarilla', swatch: '#ffd84d', tones: { petal: ['#e09a18', '#ffd84d', '#ffec9c'], foliage: '#cfc93e' } },
    { id: 'lilac', name: 'Lila', swatch: '#b193ea', tones: { petal: ['#7650bd', '#b193ea', '#d8c5fb'], foliage: '#4d7f78' } },
  ],
  echeveria: [
    { id: 'green', name: 'Verde', swatch: '#5fb590' },
    {
      id: 'lilac',
      name: 'Lila',
      swatch: '#a58cc9',
      tones: { petal: ['#d1497c', '#fb86a6', '#ffc6a8'], foliage: '#8d74b4', leaf: ['#5f4a8c', '#a58cc9', '#e6a3c4'] },
    },
    {
      id: 'blue',
      name: 'Azulada',
      swatch: '#7fb4cf',
      tones: { petal: ['#df6a3c', '#ff9c62', '#ffd48c'], foliage: '#5b93b0', leaf: ['#336b8a', '#7fb4cf', '#c9e6ee'] },
    },
    {
      id: 'ruby',
      name: 'Rubí',
      swatch: '#b2434f',
      tones: { petal: ['#e08a1c', '#ffbe45', '#ffe08a'], foliage: '#8a4a48', leaf: ['#5f1f2c', '#b2434f', '#ee8f7c'] },
    },
  ],
  poppy: [
    { id: 'red', name: 'Roja', swatch: '#e8392f' },
    { id: 'orange', name: 'Naranja', swatch: '#ff9636', tones: { petal: ['#c8500c', '#ff9636', '#ffbd6b'], foliage: '#a88a3c' } },
    { id: 'pink', name: 'Rosa', swatch: '#f78fb0', tones: { petal: ['#c8457a', '#f78fb0', '#ffc2d2'], foliage: '#b08a92' } },
    { id: 'white', name: 'Blanca', swatch: '#fbf7f2', tones: { petal: ['#cfc8c0', '#fbf7f2', '#ffffff'], foliage: '#a9cf9a' } },
  ],
  sunflower: [
    { id: 'yellow', name: 'Amarillo', swatch: '#ffbe1c' },
    { id: 'rust', name: 'Cobre', swatch: '#c4501f', tones: { petal: ['#6e1f10', '#c4501f', '#ee8a3a'], foliage: '#8a5230' } },
    { id: 'lemon', name: 'Limón', swatch: '#fff08a', tones: { petal: ['#d9b830', '#fff08a', '#fffac9'], foliage: '#b9c878' } },
    { id: 'wine', name: 'Granate', swatch: '#8f2338', tones: { petal: ['#4a0d1c', '#8f2338', '#c25060'], foliage: '#6b3034' } },
  ],
  rose: [
    { id: 'pink', name: 'Rosa', swatch: '#e0365f' },
    { id: 'red', name: 'Roja', swatch: '#c9101c', tones: { petal: ['#6e0510', '#c9101c', '#e63a32'], foliage: '#6b3034' } },
    { id: 'white', name: 'Blanca', swatch: '#fbf5ee', tones: { petal: ['#d8c6b4', '#fbf5ee', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'yellow', name: 'Amarilla', swatch: '#ffd34a', tones: { petal: ['#dc9a18', '#ffd34a', '#ffeb9c'], foliage: '#b3b83c' } },
  ],
  orchid: [
    { id: 'lilac', name: 'Lila', swatch: '#dc86dc' },
    { id: 'white', name: 'Blanca', swatch: '#fbf8fc', tones: { petal: ['#cfc3d8', '#fbf8fc', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'yellow', name: 'Amarilla', swatch: '#f7d654', tones: { petal: ['#bf9a22', '#f7d654', '#fff0a6'], foliage: '#b3b83c' } },
    { id: 'fuchsia', name: 'Fucsia', swatch: '#d42e90', tones: { petal: ['#861560', '#d42e90', '#f47abb'], foliage: '#7d3f6e' } },
  ],
  strelitzia: [
    { id: 'orange', name: 'Naranja', swatch: '#ff9420' },
    { id: 'white', name: 'Blanca', swatch: '#fbf7ee', tones: { petal: ['#cfc8b4', '#fbf7ee', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'yellow', name: 'Amarilla', swatch: '#ffd63c', tones: { petal: ['#dc9a10', '#ffd63c', '#ffec90'], foliage: '#b3b83c' } },
    { id: 'red', name: 'Roja', swatch: '#e8453a', tones: { petal: ['#9c1a20', '#e8453a', '#ff8a66'], foliage: '#8a5230' } },
  ],
  protea: [
    { id: 'pink', name: 'Rosa', swatch: '#ec6f92' },
    { id: 'cream', name: 'Crema', swatch: '#fbeec4', tones: { petal: ['#cdb474', '#fbeec4', '#fffae6'], foliage: '#b9c878' } },
    { id: 'red', name: 'Roja', swatch: '#cf2f3c', tones: { petal: ['#75121f', '#cf2f3c', '#f27a68'], foliage: '#6b3034' } },
    { id: 'apricot', name: 'Albaricoque', swatch: '#ffa564', tones: { petal: ['#cc5f2a', '#ffa564', '#ffd0a0'], foliage: '#a88a3c' } },
  ],
  daffodil: [
    { id: 'yellow', name: 'Amarillo', swatch: '#ffe04e' },
    { id: 'white', name: 'Blanco', swatch: '#fdfaf0', tones: { petal: ['#d3d0b4', '#fdfaf0', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'peach', name: 'Melocotón', swatch: '#ffbd8c', tones: { petal: ['#dc7f4c', '#ffbd8c', '#ffdcc0'], foliage: '#a88a5c' } },
    { id: 'orange', name: 'Naranja', swatch: '#ffa52e', tones: { petal: ['#cc5f0c', '#ffa52e', '#ffc873'], foliage: '#a88a3c' } },
  ],
  calla: [
    { id: 'white', name: 'Blanca', swatch: '#fbf6ea' },
    { id: 'pink', name: 'Rosa', swatch: '#f283ac', tones: { petal: ['#b8447a', '#f283ac', '#ffc0d4'], foliage: '#b08a92' } },
    { id: 'yellow', name: 'Amarilla', swatch: '#ffce3a', tones: { petal: ['#c79a1c', '#ffce3a', '#ffe98c'], foliage: '#b3b83c' } },
    { id: 'plum', name: 'Ciruela', swatch: '#6d2f6b', tones: { petal: ['#35123a', '#6d2f6b', '#a35c9c'], foliage: '#5a4380' } },
  ],
  hibiscus: [
    { id: 'pink', name: 'Rosa', swatch: '#f2557a' },
    { id: 'yellow', name: 'Amarillo', swatch: '#ffce3a', tones: { petal: ['#c4422a', '#ffce3a', '#ffe98c'], foliage: '#b3b83c' } },
    { id: 'white', name: 'Blanco', swatch: '#fbf5f2', tones: { petal: ['#d0486e', '#fbf5f2', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'coral', name: 'Coral', swatch: '#ff7a4a', tones: { petal: ['#a8261c', '#ff7a4a', '#ffab7e'], foliage: '#8a5230' } },
  ],
  hydrangea: [
    { id: 'blue', name: 'Azul', swatch: '#6f93ea' },
    { id: 'pink', name: 'Rosa', swatch: '#f08cb4', tones: { petal: ['#b8447c', '#f08cb4', '#ffc9dc'], foliage: '#b08a92' } },
    { id: 'white', name: 'Blanca', swatch: '#fbf8f2', tones: { petal: ['#b9c9a0', '#fbf8f2', '#ffffff'], foliage: '#a9cf9a' } },
    { id: 'purple', name: 'Morada', swatch: '#9a6fd0', tones: { petal: ['#5b3596', '#9a6fd0', '#d0b2f5'], foliage: '#5a4380' } },
  ],
}

export const plantColor = (species: SpeciesId, id?: string): PlantColor =>
  plantColors[species].find((color) => color.id === id) ?? plantColors[species][0]

/** Por debajo de este croma, la flor es blanca y no da tono. */
const WHITE = 0.03
const LEAF_HUE = 140

/** El tono de la flor, en oklch, para teñir un fondo. Una flor blanca lo toma de las hojas, y así resalta. */
export function petalHue(species: SpeciesId, id?: string): number {
  const hex = /#([\da-f]{6})/.exec(plantColor(species, id).swatch)![1]!
  const [r, g, b] = [0, 2, 4].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return Math.hypot(x, y) < WHITE ? LEAF_HUE : Math.round((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

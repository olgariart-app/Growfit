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
}

export const plantColor = (species: SpeciesId, id?: string): PlantColor =>
  plantColors[species].find((color) => color.id === id) ?? plantColors[species][0]

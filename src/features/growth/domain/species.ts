import { SPECIES_IDS, type SpeciesId } from '@/core/db/schema'
import type { Stage } from './growth'

export interface Species {
  name: string
  about: string
  /** Semanas de objetivo cumplido hasta completarse. */
  weeks: number
}

export const species: Record<SpeciesId, Species> = {
  gazania: { name: 'Gazania', about: 'Se abre con el sol', weeks: 3 },
  cosmos: { name: 'Cosmos', about: 'Tallo fino y pétalos anchos', weeks: 2 },
  tulip: { name: 'Tulipán', about: 'Tres flores en forma de copa', weeks: 4 },
  lavender: { name: 'Lavanda', about: 'Espigas aromáticas', weeks: 5 },
  clusia: { name: 'Clusia', about: 'Hojas gruesas y lisas', weeks: 5 },
  echeveria: { name: 'Echeveria', about: 'Suculenta en roseta', weeks: 6 },
  poppy: { name: 'Amapola', about: 'Pétalos finos como el papel', weeks: 3 },
  sunflower: { name: 'Girasol', about: 'Alto y con el corazón lleno de semillas', weeks: 4 },
  rose: { name: 'Rosa', about: 'Pétalos en espiral', weeks: 5 },
  orchid: { name: 'Orquídea', about: 'Una vara arqueada llena de flores', weeks: 6 },
  strelitzia: { name: 'Ave del paraíso', about: 'Un abanico de colores vivos', weeks: 5 },
  protea: { name: 'Protea', about: 'Una corona de puntas suaves', weeks: 5 },
  calla: { name: 'Cala', about: 'Un solo pétalo en forma de embudo', weeks: 4 },
  hibiscus: { name: 'Hibisco', about: 'Flor grande y tropical', weeks: 4 },
  hydrangea: { name: 'Hortensia', about: 'Bolas de florecillas pequeñas', weeks: 4 },
  daffodil: { name: 'Narciso', about: 'Una trompeta entre seis pétalos', weeks: 3 },
}

export const stageNames: Record<Stage, string> = {
  seed: 'Recién plantada',
  sprout: 'Brote',
  small: 'Planta pequeña',
  growing: 'En desarrollo',
  adult: 'Adulta',
  bloom: 'Florecida',
}

/** Las que ya no se pueden plantar. Siguen existiendo para quien las tenga en Cultivo o en el jardín. */
const RETIRED: SpeciesId[] = ['gazania']

/** Las que se pueden conseguir. */
export const offeredSpecies = SPECIES_IDS.filter((id) => !RETIRED.includes(id))

/** Con cuántas se empieza, para que la primera ya sea una elección. */
export const FIRST_SPECIES = 3

/** Las que se consiguen en este orden, una por planta completada. Las demás las da un reto propio. */
const BY_COMPLETING: SpeciesId[] = ['cosmos', 'hydrangea', 'tulip', 'lavender', 'clusia', 'echeveria']

export const unlockedSpecies = (completed: number): SpeciesId[] => BY_COMPLETING.slice(0, FIRST_SPECIES + completed)

/** La que se acaba de conseguir con ese número de plantas, si quedaba alguna. */
export const speciesAt = (completed: number): SpeciesId | undefined => BY_COMPLETING[FIRST_SPECIES + completed - 1]

/** Cuántas plantas hay que completar para tener esa especie. `null` si la da un reto. */
export const plantsToUnlock = (id: SpeciesId): number | null => {
  const position = BY_COMPLETING.indexOf(id)
  return position < 0 ? null : Math.max(0, position - FIRST_SPECIES + 1)
}

/**
 * De la más fácil de conseguir a la más difícil: primero las flores más típicas y al final las exóticas y delicadas. Sale de
 * las semanas que lleva lo que pide cada una entrenando unas tres veces por semana; una racha cuesta más que las mismas semanas sueltas.
 */
const BY_EFFORT: SpeciesId[] = [
  'cosmos', 'hydrangea', 'tulip', // Se tienen desde el principio.
  'daffodil', 'poppy', 'sunflower', 'rose', 'lavender', 'hibiscus', 'calla', 'clusia', 'strelitzia', 'echeveria', 'protea', 'orchid',
]

export const byEffort = (a: SpeciesId, b: SpeciesId) => BY_EFFORT.indexOf(a) - BY_EFFORT.indexOf(b)

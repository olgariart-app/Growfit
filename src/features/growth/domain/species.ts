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
  cosmos: { name: 'Cosmos', about: 'Tallo fino y pétalos anchos', weeks: 4 },
  tulip: { name: 'Tulipán', about: 'Tres flores en forma de copa', weeks: 4 },
  lavender: { name: 'Lavanda', about: 'Espigas aromáticas', weeks: 5 },
  clusia: { name: 'Clusia', about: 'Hojas gruesas y lisas', weeks: 5 },
  echeveria: { name: 'Echeveria', about: 'Suculenta en roseta', weeks: 6 },
}

export const stageNames: Record<Stage, string> = {
  seed: 'Recién plantada',
  sprout: 'Brote',
  small: 'Planta pequeña',
  growing: 'En desarrollo',
  adult: 'Adulta',
  bloom: 'Florecida',
}

/** Con cuántas se empieza, para que la primera ya sea una elección. */
export const FIRST_SPECIES = 3

/** Cada planta completada desbloquea la especie siguiente. */
export const unlockedSpecies = (completed: number): SpeciesId[] => SPECIES_IDS.slice(0, FIRST_SPECIES + completed)

/** Cuántas plantas hay que completar para tener esa especie. */
export const plantsToUnlock = (id: SpeciesId) => Math.max(0, SPECIES_IDS.indexOf(id) - FIRST_SPECIES + 1)

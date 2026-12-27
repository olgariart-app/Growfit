import type { SpeciesId } from '@/core/db/schema'
import { plantColor, plantColors } from '../domain/colors'
import ground from './ground.webp'

const files = import.meta.glob<string>('./*.webp', { eager: true, import: 'default' })

/** Los mismos modelos 3D, ya florecidos y con fondo transparente. Se generan con `npm run images:models`. */
export function plantImage(species: SpeciesId, colorId?: string): string {
  const color = plantColor(species, colorId)
  return files[color === plantColors[species][0] ? `./${species}.webp` : `./${species}-${color.id}.webp`]!
}
export { ground as groundImage }

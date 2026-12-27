import type { SpeciesId } from '@/core/db/schema'
import { PLANT_SCALE, isItem, type ItemId } from '../domain/catalog'
import type { Model } from './build'
import { decorModel } from './decor'
import { plantModel } from './plant'

/** Un elemento del catálogo o una planta con su color. Lo que comparte clave se dibuja de una vez. */
export type ModelKey = ItemId | `${SpeciesId}:${string}`

export function modelOf(key: ModelKey): Model {
  if (isItem(key)) return decorModel(key)
  const [species, color] = key.split(':') as [SpeciesId, string]
  const { parts, radius, height } = plantModel(species, color)
  for (const { geometry } of parts) geometry.scale(PLANT_SCALE, PLANT_SCALE, PLANT_SCALE)
  return { parts, radius: radius * PLANT_SCALE, height: height * PLANT_SCALE }
}


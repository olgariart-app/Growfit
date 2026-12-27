/** Elementos decorativos. Los ids se guardan en los datos y dan nombre a los modelos: no se renombran. */
export const ITEM_IDS = [
  'daisies',
  'bluebells',
  'mushrooms',
  'bush',
  'flower-bush',
  'olive',
  'pine',
  'cherry',
  'stepping-stones',
  'gravel',
  'rock',
  'rocks',
  'clay-pot',
  'planter',
  'fence',
  'arch',
  'lantern',
  'bench',
  'birdbath',
  'pond',
] as const
export type ItemId = (typeof ITEM_IDS)[number]

export const ITEM_KINDS = ['flowers', 'trees', 'paths', 'rocks', 'pots', 'decor'] as const
export type ItemKind = (typeof ITEM_KINDS)[number]

export const kindNames: Record<ItemKind, string> = {
  flowers: 'Flores',
  trees: 'Árboles',
  paths: 'Caminos',
  rocks: 'Rocas',
  pots: 'Macetas',
  decor: 'Decoración',
}

export interface GardenItem {
  name: string
  kind: ItemKind
  /** Huella en el suelo, en unidades de la parcela. La misma que trae el modelo. */
  radius: number
  /** Va a ras de suelo: se puede poner algo encima y unirlo a otro tramo. */
  flat?: true
}

export const items: Record<ItemId, GardenItem> = {
  daisies: { name: 'Margaritas', kind: 'flowers', radius: 0.42 },
  bluebells: { name: 'Campanillas', kind: 'flowers', radius: 0.4 },
  mushrooms: { name: 'Setas', kind: 'flowers', radius: 0.38 },
  bush: { name: 'Arbusto', kind: 'trees', radius: 0.55 },
  'flower-bush': { name: 'Arbusto en flor', kind: 'trees', radius: 0.52 },
  olive: { name: 'Olivo', kind: 'trees', radius: 0.42 },
  pine: { name: 'Pino', kind: 'trees', radius: 0.42 },
  cherry: { name: 'Cerezo', kind: 'trees', radius: 0.42 },
  'stepping-stones': { name: 'Losas de piedra', kind: 'paths', radius: 0.5, flat: true },
  gravel: { name: 'Camino de grava', kind: 'paths', radius: 0.5, flat: true },
  rock: { name: 'Roca', kind: 'rocks', radius: 0.42 },
  rocks: { name: 'Rocas', kind: 'rocks', radius: 0.52 },
  'clay-pot': { name: 'Maceta de barro', kind: 'pots', radius: 0.34 },
  planter: { name: 'Jardinera', kind: 'pots', radius: 0.52 },
  fence: { name: 'Valla', kind: 'decor', radius: 0.5 },
  arch: { name: 'Arco con flores', kind: 'decor', radius: 0.72 },
  lantern: { name: 'Farola', kind: 'decor', radius: 0.2 },
  bench: { name: 'Banco', kind: 'decor', radius: 0.66 },
  birdbath: { name: 'Fuente para pájaros', kind: 'decor', radius: 0.42 },
  pond: { name: 'Estanque', kind: 'decor', radius: 1.12 },
}

export const isItem = (id: string | undefined): id is ItemId => ITEM_IDS.some((item) => item === id)

/** Con lo que se empieza, para poder componer algo desde el primer día. */
export const STARTERS: ItemId[] = ['daisies', 'rock', 'gravel']

/** Tamaño de las plantas completadas en el jardín, respecto a Cultivo. */
export const PLANT_SCALE = 0.45
export const PLANT_RADIUS = 0.4

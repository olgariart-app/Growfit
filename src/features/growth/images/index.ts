import type { SpeciesId } from '@/core/db/schema'
import clusia from './clusia.webp'
import cosmos from './cosmos.webp'
import echeveria from './echeveria.webp'
import gazania from './gazania.webp'
import lavender from './lavender.webp'
import ground from './ground.webp'
import tulip from './tulip.webp'

/** Los mismos modelos 3D, ya florecidos y con fondo transparente. */
export const plantImages: Record<SpeciesId, string> = { clusia, cosmos, echeveria, gazania, lavender, tulip }
export { ground as groundImage }

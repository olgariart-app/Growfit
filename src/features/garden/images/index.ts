import type { ItemId } from '../domain/catalog'

const files = import.meta.glob<string>('./*.webp', { eager: true, import: 'default' })

/** Los mismos modelos 3D con fondo transparente. Se generan con `npm run images:models garden`. */
export const itemImage = (id: ItemId) => files[`./${id}.webp`]!

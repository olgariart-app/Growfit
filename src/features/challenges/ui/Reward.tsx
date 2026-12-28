import { Plant, SquaresFour } from '@phosphor-icons/react'
import { items } from '@/features/garden/domain/catalog'
import { itemImage } from '@/features/garden/images'
import { species as plants } from '@/features/growth/domain/species'
import { plantImage } from '@/features/growth/images'
import type { Reward } from '../domain/challenges'
import css from './Challenges.module.css'

/** «Banco y una parcela nueva» */
export function rewardText({ items: ids = [], plot, species, plant }: Reward): string {
  const parts = [...(plant ? [`${plants[plant].name} para Cultivo`] : []), ...ids.map((id) => items[id].name), ...(plot ? ['Parcela nueva'] : []), ...(species ? ['Especie nueva en Cultivo'] : [])]
  return parts.map((part, index) => (index === 0 ? part : part.charAt(0).toLowerCase() + part.slice(1))).join(' y ')
}

export function RewardImage({ reward: { items: [id] = [], plot, plant } }: { reward: Reward }) {
  return (
    <span className={css.reward} aria-hidden="true">
      {plant ? <img src={plantImage(plant)} alt="" width={400} height={400} /> : id ? <img src={itemImage(id)} alt="" width={300} height={300} /> : plot ? <SquaresFour size={30} weight="duotone" /> : <Plant size={30} weight="duotone" />}
    </span>
  )
}

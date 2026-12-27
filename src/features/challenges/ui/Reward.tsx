import { Plant, SquaresFour } from '@phosphor-icons/react'
import { items } from '@/features/garden/domain/catalog'
import { itemImage } from '@/features/garden/images'
import type { Reward } from '../domain/challenges'
import css from './Challenges.module.css'

/** «Banco y una parcela nueva» */
export function rewardText({ items: ids = [], plot, species }: Reward): string {
  const parts = [...ids.map((id) => items[id].name), ...(plot ? ['Parcela nueva'] : []), ...(species ? ['Especie nueva en Cultivo'] : [])]
  return parts.map((part, index) => (index === 0 ? part : part.charAt(0).toLowerCase() + part.slice(1))).join(' y ')
}

export function RewardImage({ reward: { items: [id] = [], plot } }: { reward: Reward }) {
  return (
    <span className={css.reward} aria-hidden="true">
      {id ? <img src={itemImage(id)} alt="" width={300} height={300} /> : plot ? <SquaresFour size={30} weight="duotone" /> : <Plant size={30} weight="duotone" />}
    </span>
  )
}

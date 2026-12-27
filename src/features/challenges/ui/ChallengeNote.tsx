import { CaretRight } from '@phosphor-icons/react'
import { Link } from 'react-router'
import note from '@/features/growth/ui/GrowthNote.module.css'
import { useChallenges } from '../data'
import { RewardImage, rewardText } from './Reward'

/** Al terminar de entrenar: los retos que se acaban de cumplir y aún no se han visto. */
export function ChallengeNote() {
  const fresh = (useChallenges() ?? []).filter(({ done }) => done && !done.seen)
  const [first] = fresh
  if (!first) return null
  return (
    <Link to="/jardin/retos" className={note.note}>
      <RewardImage reward={first.challenge.reward} />
      <span>
        <strong>{fresh.length === 1 ? `Reto conseguido: ${first.challenge.name}` : `${fresh.length} retos conseguidos`}</strong>
        <span>{fresh.length === 1 ? rewardText(first.challenge.reward) : 'Ver las recompensas'}</span>
      </span>
      <CaretRight size={18} weight="bold" aria-hidden="true" />
    </Link>
  )
}

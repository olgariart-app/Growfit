import { CheckCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { formatDayInText, fromDayKey } from '@/core/lib/dates'
import { ProgressBar, Screen, Tag, cx } from '@/design'
import { markChallengesSeen, useChallenges } from './data'
import type { ChallengeState } from './domain/challenges'
import { RewardImage, rewardText } from './ui/Reward'
import css from './ui/Challenges.module.css'

function Card({ state: { challenge, progress, done }, fresh }: { state: ChallengeState; fresh: boolean }) {
  const { name, about, target, reward } = challenge
  return (
    <li className={cx(css.card, !done && css.pending)}>
      <RewardImage reward={reward} />
      <div>
        <h3>
          {name} {fresh && <Tag>Nuevo</Tag>}
        </h3>
        <p>{about}</p>
        {done ? (
          <p className={css.done}>
            <CheckCircle size={18} weight="fill" aria-hidden="true" /> Conseguido el {formatDayInText(fromDayKey(done.completedOn))}
          </p>
        ) : (
          <div className={css.bar}>
            <ProgressBar value={progress / target} label={`${progress} de ${target}`} />
            <span>
              {progress} de {target}
            </span>
          </div>
        )}
        <p className={css.prize}>
          {done ? 'Recompensa' : 'Consigues'}: <strong>{rewardText(reward)}</strong>
        </p>
      </div>
    </li>
  )
}

export function ChallengesScreen() {
  const states = useChallenges()
  // Lo nuevo sigue marcado mientras se mira, aunque ya se haya guardado como visto.
  const [fresh, setFresh] = useState<string[]>([])
  const unseen = (states ?? []).flatMap(({ challenge, done }) => (done && !done.seen ? [challenge.id] : []))
  const added = unseen.filter((id) => !fresh.includes(id))
  if (added.length > 0) setFresh([...fresh, ...added])
  const settled = states !== undefined && unseen.length > 0
  useEffect(() => {
    if (settled) void markChallengesSeen()
  }, [settled, unseen.length])

  if (!states) return <Screen title="Retos" back="/jardin">{null}</Screen>
  const done = states.filter((state) => state.done).sort((a, b) => b.done!.completedOn.localeCompare(a.done!.completedOn))
  // Primero los que están más cerca.
  const pending = states.filter((state) => !state.done).sort((a, b) => b.progress / b.challenge.target - a.progress / a.challenge.target)
  return (
    <Screen
      title="Retos"
      subtitle="Avanzan solos al entrenar. No caducan y descansar no los hace retroceder."
      back="/jardin"
    >
      {pending.length > 0 && (
        <section className={css.section}>
          <h2>Por conseguir</h2>
          <ul>
            {pending.map((state) => (
              <Card key={state.challenge.id} state={state} fresh={false} />
            ))}
          </ul>
        </section>
      )}
      {done.length > 0 && (
        <section className={css.section}>
          <h2>
            Conseguidos <span>{done.length} de {states.length}</span>
          </h2>
          <ul>
            {done.map((state) => (
              <Card key={state.challenge.id} state={state} fresh={fresh.includes(state.challenge.id)} />
            ))}
          </ul>
        </section>
      )}
    </Screen>
  )
}

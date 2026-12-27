import { Check } from '@phosphor-icons/react'
import { useState } from 'react'
import type { Session, WeekStart } from '@/core/db/schema'
import { pauseNames, plural } from '@/core/lib/labels'
import { Button, Surface, cx } from '@/design'
import { useGoals, usePauses } from '@/features/goals/data'
import { weekProgress } from '@/features/goals/domain/goals'
import { GoalSheet, PauseSheet } from '@/features/goals/ui/GoalEditor'
import { WeekStrip } from './WeekStrip'
import css from './WeekCard.module.css'

interface WeekCardProps {
  now: Date
  weekStart: WeekStart
  sessions: Session[]
  isPlanned: (day: Date) => boolean
}

/** La semana en una tarjeta: un tramo por sesión del objetivo y los días. Nunca avisa de un incumplimiento. */
export function WeekCard({ now, weekStart, sessions, isPlanned }: WeekCardProps) {
  const goals = useGoals()
  const pauses = usePauses()
  const [sheet, setSheet] = useState<'goal' | 'pause' | null>(null)
  if (!goals || !pauses) return null
  const { goal, done, pause } = weekProgress(now, weekStart, { sessions, goals, pauses })
  const left = goal === null ? 0 : Math.max(0, goal - done)
  const trained = new Set(sessions.filter(({ finishedAt }) => finishedAt).map(({ day }) => day))

  const status = pause
    ? `En pausa: ${pauseNames[pause.reason].toLowerCase()}`
    : left > 0
      ? `${left === 1 ? 'Queda' : 'Quedan'} ${left}`
      : 'Objetivo cumplido'

  return (
    <Surface className={css.card}>
      <header className={css.header}>
        <h2>Esta semana</h2>
        <Button variant="secondary" size="compact" onClick={() => setSheet(goal === null ? 'goal' : 'pause')}>
          {goal === null ? 'Elegir objetivo' : pause ? 'Ver la pausa' : 'Pausar'}
        </Button>
      </header>

      {goal === null ? (
        <p className={css.soft}>{plural(done, 'sesión hecha', 'sesiones hechas')}. Elige cuántas quieres hacer por semana.</p>
      ) : (
        <div className={css.goal}>
          <p className={css.count}>
            <strong>{done}</strong> de {plural(goal, 'sesión', 'sesiones')}
            <span className={cx(left === 0 && !pause && css.reached)}>{status}</span>
          </p>
          <div className={css.steps} aria-hidden="true">
            {Array.from({ length: goal }, (_, index) => (
              <span key={index} className={cx(index < done && css.filled)}>
                {index < done && <Check size={14} weight="bold" />}
              </span>
            ))}
          </div>
        </div>
      )}

      <WeekStrip now={now} weekStart={weekStart} trained={trained} isPlanned={isPlanned} />

      <GoalSheet open={sheet === 'goal'} weekStart={weekStart} onClose={() => setSheet(null)} />
      <PauseSheet open={sheet === 'pause'} weekStart={weekStart} onClose={() => setSheet(null)} />
    </Surface>
  )
}

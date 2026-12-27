import { useState } from 'react'
import type { Session, WeekStart } from '@/core/db/schema'
import { pauseNames } from '@/core/lib/labels'
import { Button, ProgressRing } from '@/design'
import { useGoals, usePauses } from '../data'
import { weekProgress } from '../domain/goals'
import { GoalSheet, PauseSheet } from './GoalEditor'
import css from './Goals.module.css'

/** Cumplimiento de la semana. Lo que falta se dice en positivo: nunca avisa de un incumplimiento. */
export function WeekGoal({ now, weekStart, sessions }: { now: Date; weekStart: WeekStart; sessions: Session[] }) {
  const goals = useGoals()
  const pauses = usePauses()
  const [sheet, setSheet] = useState<'goal' | 'pause' | null>(null)
  if (!goals || !pauses) return null
  const { goal, done, pause, ratio } = weekProgress(now, weekStart, { sessions, goals, pauses })
  const left = goal ? goal - done : 0

  return (
    <>
      {goal === null ? (
        <section className={css.start}>
          <h2>¿Cuántos días quieres entrenar?</h2>
          <p className={css.soft}>Con un objetivo semanal verás tu cumplimiento aquí.</p>
          <Button variant="secondary" onClick={() => setSheet('goal')}>
            Elegir objetivo
          </Button>
        </section>
      ) : (
        <section className={css.week}>
          <ProgressRing label="Objetivo de la semana" value={ratio} />
          <div className={css.weekText}>
            <h2>
              {done} de {goal} {goal === 1 ? 'sesión' : 'sesiones'}
            </h2>
            <p>
              {pause
                ? `Semana en pausa: ${pauseNames[pause.reason].toLowerCase()}`
                : left > 0
                  ? left === 1
                    ? 'Te queda 1 para tu objetivo'
                    : `Te quedan ${left} para tu objetivo`
                  : 'Objetivo de la semana cumplido'}
            </p>
            <button type="button" onClick={() => setSheet('pause')}>
              {pause ? 'Ver la pausa' : 'Hacer una pausa'}
            </button>
          </div>
        </section>
      )}
      <GoalSheet open={sheet === 'goal'} weekStart={weekStart} onClose={() => setSheet(null)} />
      <PauseSheet open={sheet === 'pause'} weekStart={weekStart} onClose={() => setSheet(null)} />
    </>
  )
}

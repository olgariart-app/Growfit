import { motion } from 'motion/react'
import type { MuscleGroup } from '@/core/db/schema'
import { daysAgo } from '@/core/lib/dates'
import { decimal, muscleNames } from '@/core/lib/labels'
import { Surface } from '@/design'
import { ease } from '@/design/motion'
import { BodyShape } from '@/features/exercises/map/BodyShape'
import type { BodyFigure } from '@/features/exercises/map/bodyPaths'
import { weeklyReference, type MuscleShare } from '../domain/stats'
import css from './Progress.module.css'

interface MuscleChartProps {
  /** Media de series por semana. */
  shares: MuscleShare[]
  last: Map<MuscleGroup, string>
  now: Date
  figure: BodyFigure
  showReference: boolean
}

export function MuscleChart({ shares, last, now, figure, showReference }: MuscleChartProps) {
  const references = showReference ? shares.map(({ muscle }) => weeklyReference(muscle)?.max ?? 0) : []
  const max = Math.max(...shares.map(({ sets }) => sets), ...references, 1)
  const most = Math.max(...shares.map(({ sets }) => sets), 0)
  const intensity = Object.fromEntries(shares.map(({ muscle, sets }) => [muscle, most > 0 ? sets / most : 0]))
  const percent = (sets: number) => `${(sets / max) * 100}%`

  return (
    <Surface className={css.card}>
      <h2 className={css.cardTitle}>Series por músculo</h2>
      <p className={css.hint}>
        Media por semana. Los músculos secundarios suman media serie.
        {showReference && ' La franja de detrás es la zona orientativa.'}
      </p>
      <div className={css.bodies}>
        <BodyShape figure={figure} side="front" intensity={intensity} color="var(--accent)" />
        <BodyShape figure={figure} side="back" intensity={intensity} color="var(--accent)" />
      </div>
      <ul className={css.muscles}>
        {shares.map(({ muscle, sets }) => {
          const reference = showReference ? weeklyReference(muscle) : null
          const day = last.get(muscle)
          return (
            <li key={muscle}>
              <span className={css.muscleName}>
                {muscleNames[muscle]}
                {day && <small>{daysAgo(day, now)}</small>}
              </span>
              <span className={css.muscleTrack} aria-hidden="true">
                {reference && (
                  <span
                    className={css.reference}
                    style={{ left: percent(reference.min), right: `calc(100% - ${percent(reference.max)})` }}
                  />
                )}
                <motion.span
                  className={css.muscleFill}
                  initial={false}
                  animate={{ x: `${(sets / max - 1) * 100}%`, opacity: sets > 0 ? 1 : 0 }}
                  transition={{ duration: 0.6, ease: ease.out }}
                />
              </span>
              <span className={css.muscleValue}>{decimal.format(sets)}</span>
            </li>
          )
        })}
      </ul>
    </Surface>
  )
}

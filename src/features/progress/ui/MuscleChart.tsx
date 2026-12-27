import { motion } from 'motion/react'
import type { MuscleGroup } from '@/core/db/schema'
import { daysAgo } from '@/core/lib/dates'
import { decimal, muscleNames } from '@/core/lib/labels'
import { Surface } from '@/design'
import { ease } from '@/design/motion'
import { weeklyReference, type MuscleShare } from '../domain/stats'
import css from './Progress.module.css'

interface MuscleChartProps {
  /** Media de series por semana. */
  shares: MuscleShare[]
  last: Map<MuscleGroup, string>
  now: Date
  showReference: boolean
}

export function MuscleChart({ shares, last, now, showReference }: MuscleChartProps) {
  const references = showReference ? shares.map(({ muscle }) => weeklyReference(muscle)?.max ?? 0) : []
  const max = Math.max(...shares.map(({ sets }) => sets), ...references, 1)
  const percent = (sets: number) => `${(sets / max) * 100}%`

  return (
    <Surface className={css.card}>
      <h2 className={css.cardTitle}>Series por semana</h2>
      <p className={css.hint}>
        Media de cada músculo. Los secundarios suman media serie.
        {showReference && ' La franja marca la zona orientativa para ganar músculo.'}
      </p>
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
                <motion.span
                  className={css.muscleFill}
                  initial={false}
                  animate={{ x: `${(sets / max - 1) * 100}%`, opacity: sets > 0 ? 1 : 0 }}
                  transition={{ duration: 0.6, ease: ease.out }}
                />
                {reference && (
                  <span
                    className={css.reference}
                    style={{ left: percent(reference.min), right: `calc(100% - ${percent(reference.max)})` }}
                  />
                )}
              </span>
              <span className={css.muscleValue}>{decimal.format(sets)}</span>
            </li>
          )
        })}
      </ul>
    </Surface>
  )
}

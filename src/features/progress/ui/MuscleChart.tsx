import { motion } from 'motion/react'
import { Surface } from '@/design'
import { ease } from '@/design/motion'
import { muscleNames } from '../domain/labels'
import type { MuscleShare } from '../domain/stats'
import css from './Progress.module.css'

export function MuscleChart({ shares }: { shares: MuscleShare[] }) {
  const max = Math.max(...shares.map(({ sets }) => sets), 1)
  return (
    <Surface className={css.card}>
      <h2 className={css.cardTitle}>Grupos musculares</h2>
      <p className={css.hint}>Series completadas</p>
      <ul className={css.muscles}>
        {shares.map(({ muscle, sets }) => (
          <li key={muscle}>
            <span>{muscleNames[muscle]}</span>
            <span className={css.muscleTrack} aria-hidden="true">
              <motion.span
                className={css.muscleFill}
                initial={false}
                animate={{ x: `${(sets / max - 1) * 100}%`, opacity: sets > 0 ? 1 : 0 }}
                transition={{ duration: 0.6, ease: ease.out }}
              />
            </span>
            <span className={css.muscleValue}>{sets}</span>
          </li>
        ))}
      </ul>
    </Surface>
  )
}

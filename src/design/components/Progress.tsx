import { motion } from 'motion/react'
import { ease } from '@/design/motion'
import css from './Progress.module.css'

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const transition = { duration: 0.7, ease: ease.out }

/** `value` va de 0 a 1. */
export function ProgressBar({ label, value }: { label: string; value: number }) {
  const progress = clamp(value)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={css.track}
    >
      <motion.span
        className={css.fill}
        initial={false}
        animate={{ x: `${(progress - 1) * 100}%` }}
        transition={transition}
      />
    </div>
  )
}

export function ProgressRing({ label, value, size = 112 }: { label: string; value: number; size?: number }) {
  const progress = clamp(value)
  const percent = Math.round(progress * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={css.ring}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="42" className={css.ringTrack} />
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          className={css.ringFill}
          transform="rotate(-90 50 50)"
          initial={false}
          animate={{ pathLength: progress, opacity: progress > 0 ? 1 : 0 }}
          transition={transition}
        />
      </svg>
      <span className={css.ringValue}>{percent} %</span>
    </div>
  )
}

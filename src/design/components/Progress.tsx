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

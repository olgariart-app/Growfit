import { motion } from 'motion/react'
import { ease } from '@/design/motion'
import { Surface, cx } from '@/design'
import css from './Progress.module.css'

const short = new Intl.DateTimeFormat('es-ES', { month: 'narrow' })
const long = new Intl.DateTimeFormat('es-ES', { month: 'long' })

interface YearChartProps {
  year: number
  now: Date
  months: number[]
  onSelectMonth: (month: Date) => void
}

/** Sesiones por mes. Cada barra lleva su valor y abre el mes correspondiente. */
export function YearChart({ year, now, months, onSelectMonth }: YearChartProps) {
  const max = Math.max(...months, 1)
  return (
    <Surface className={css.card}>
      <h2 className={css.cardTitle}>Sesiones por mes</h2>
      <div className={css.bars}>
        {months.map((count, index) => {
          const month = new Date(year, index, 1)
          const isNow = month.getFullYear() === now.getFullYear() && index === now.getMonth()
          return (
            <button
              key={index}
              type="button"
              className={cx(css.barColumn, isNow && css.barNow)}
              disabled={month > now}
              aria-label={`${long.format(month)}: ${count} ${count === 1 ? 'sesión' : 'sesiones'}. Ver el mes`}
              onClick={() => onSelectMonth(month)}
            >
              <span className={css.barArea}>
                {count > 0 && <span className={css.barValue}>{count}</span>}
                <motion.span
                  className={count > 0 ? css.bar : css.barEmpty}
                  style={{ height: count > 0 ? `${(count / max) * 82}%` : 4, originY: 1 }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.5, ease: ease.out, delay: index * 0.018 }}
                />
              </span>
              <span className={css.barLabel}>{short.format(month)}</span>
            </button>
          )
        })}
      </div>
      <p className={css.hint}>Toca un mes para ver su calendario.</p>
    </Surface>
  )
}

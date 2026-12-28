import { Check, Minus, Plus } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useId, type CSSProperties } from 'react'
import { spring } from '@/design/motion'
import { cx } from './cx'
import css from './Controls.module.css'

export interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const id = useId()
  const index = options.findIndex((option) => option.value === value)
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={css.segmented}
      style={{ '--count': options.length } as CSSProperties}
    >
      {/* Se mueve por su posición dentro del control, no por la de la pantalla: así no viaja al abrir una pantalla o desplazarla. */}
      {index >= 0 && (
        <motion.span
          className={css.segmentThumb}
          initial={false}
          animate={{ x: `${index * 100}%` }}
          transition={spring.indicator}
        />
      )}
      {options.map((option) => (
        <label key={option.value} className={css.segment}>
          <input
            type="radio"
            name={id}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span className={css.segmentText}>{option.label}</span>
        </label>
      ))}
    </div>
  )
}

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(css.switch, checked && css.switchOn)}
    >
      <span className={css.knob} />
    </button>
  )
}

interface StepperProps {
  label: string
  value: number
  onChange: (value: number) => void
  step?: number
  min?: number
  max?: number
  unit?: string
}

const formatNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

export function Stepper({ label, value, onChange, step = 1, min = 0, max = Infinity, unit }: StepperProps) {
  const set = (next: number) => onChange(Math.min(max, Math.max(min, Math.round(next * 100) / 100)))
  return (
    <div role="group" aria-label={label} className={css.stepper}>
      <button type="button" aria-label={`Restar ${label}`} disabled={value <= min} onClick={() => set(value - step)}>
        <Minus size={20} weight="bold" />
      </button>
      <output className={css.stepperValue}>
        {formatNumber.format(value)}
        {unit && <small>{unit}</small>}
      </output>
      <button type="button" aria-label={`Sumar ${label}`} disabled={value >= max} onClick={() => set(value + step)}>
        <Plus size={20} weight="bold" />
      </button>
    </div>
  )
}

export function CheckToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(css.check, checked && css.checkOn)}
    >
      <Check size={20} weight="bold" />
    </button>
  )
}

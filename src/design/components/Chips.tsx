import type { ReactNode } from 'react'
import { cx } from './cx'
import css from './Chips.module.css'

interface ChipProps {
  selected: boolean
  onClick: () => void
  label?: string
  children: ReactNode
}

function Chip({ selected, onClick, label, children }: ChipProps) {
  return (
    <button type="button" aria-pressed={selected} aria-label={label} className={cx(css.chip, selected && css.on)} onClick={onClick}>
      {children}
    </button>
  )
}

interface GroupProps<T> {
  label: string
  options: { value: T; label: string }[]
  /** En una fila que se desliza en horizontal, para no ocupar alto. */
  scroll?: boolean
}

/** Varias opciones a la vez. */
export function MultiChips<T extends string | number>({
  label,
  options,
  scroll,
  values,
  onChange,
}: GroupProps<T> & { values: T[]; onChange: (values: T[]) => void }) {
  return (
    <div role="group" aria-label={label} className={cx(css.group, scroll && css.scroll)}>
      {options.map(({ value, label: text }) => {
        const selected = values.includes(value)
        return (
          <Chip
            key={value}
            selected={selected}
            onClick={() => onChange(selected ? values.filter((other) => other !== value) : [...values, value])}
          >
            {text}
          </Chip>
        )
      })}
    </div>
  )
}

/** Una opción. Con `clearable`, tocar la elegida la quita. */
export function SingleChips<T extends string | number>({
  label,
  options,
  scroll,
  value,
  clearable,
  onChange,
}: GroupProps<T> &
  ({ value: T | null; clearable: true; onChange: (value: T | null) => void } | { value: T; clearable?: false; onChange: (value: T) => void })) {
  return (
    <div role="group" aria-label={label} className={cx(css.group, scroll && css.scroll)}>
      {options.map((option) => (
        <Chip
          key={option.value}
          selected={option.value === value}
          onClick={() => {
            if (option.value !== value) onChange(option.value)
            else if (clearable) onChange(null)
          }}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  )
}

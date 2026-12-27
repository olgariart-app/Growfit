import { Check } from '@phosphor-icons/react'
import { TINTS, type Tint } from '@/core/db/schema'
import { tintNames } from '@/core/lib/labels'
import { cx } from '@/design'
import type { RoutineColor } from '../domain/zones'
import { routineStyle } from './routineColor'
import css from './Routines.module.css'

interface ColorPickerProps {
  /** El elegido a mano; sin él, el automático. */
  value: Tint | undefined
  automatic: RoutineColor
  label: string
  onChange: (tint: Tint | undefined) => void
}

export function ColorPicker({ value, automatic, label, onChange }: ColorPickerProps) {
  const options: (Tint | undefined)[] = [undefined, ...TINTS]
  return (
    <div role="group" aria-label={label} className={css.colors}>
      {options.map((tint) => (
        <button
          key={tint ?? 'auto'}
          type="button"
          className={cx(!tint && css.automatic)}
          style={routineStyle(tint ? { tint, shade: 0 } : automatic)}
          aria-label={tint ? tintNames[tint] : 'Color automático'}
          aria-pressed={tint === value}
          onClick={() => onChange(tint)}
        >
          {tint === value ? <Check size={18} weight="bold" aria-hidden="true" /> : !tint && 'Auto'}
        </button>
      ))}
    </div>
  )
}

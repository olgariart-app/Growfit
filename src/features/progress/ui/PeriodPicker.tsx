import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { IconButton, SegmentedControl, type Option } from '@/design'
import { isCurrentPeriod, periodLabel, periodOf, shiftPeriod, type Period, type PeriodKind } from '../domain/period'
import css from './Progress.module.css'

const kinds: Option<PeriodKind>[] = [
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
]

interface PeriodPickerProps {
  period: Period
  now: Date
  onChange: (period: Period) => void
}

export function PeriodPicker({ period, now, onChange }: PeriodPickerProps) {
  /** Al pasar de año a mes se abre el mes actual, o enero si el año es otro. */
  const changeKind = (kind: PeriodKind) => {
    const sameYear = period.start.getFullYear() === now.getFullYear()
    onChange(periodOf(kind, kind === 'month' && sameYear ? now : period.start))
  }

  return (
    <div className={css.toolbar}>
      <div className={css.kind}>
        <SegmentedControl label="Periodo" options={kinds} value={period.kind} onChange={changeKind} />
      </div>
      <div className={css.navigator}>
        <IconButton label="Periodo anterior" onClick={() => onChange(shiftPeriod(period, -1))}>
          <CaretLeft size={18} weight="bold" />
        </IconButton>
        <h2 aria-live="polite">{periodLabel(period)}</h2>
        <IconButton
          label="Periodo siguiente"
          disabled={isCurrentPeriod(period, now)}
          onClick={() => onChange(shiftPeriod(period, 1))}
        >
          <CaretRight size={18} weight="bold" />
        </IconButton>
      </div>
    </div>
  )
}

import type { KeyboardEvent } from 'react'
import type { MuscleGroup } from '@/core/db/schema'
import { muscleNames } from '@/core/lib/labels'
import { cx } from '@/design'
import { BODY, type BodyFigure, type BodySide } from './bodyPaths'
import css from './MuscleMap.module.css'

interface BodyMapProps {
  figure: BodyFigure
  side: BodySide
  selected: MuscleGroup | null
  onSelect: (muscle: MuscleGroup) => void
}

export function BodyMap({ figure, side, selected, onSelect }: BodyMapProps) {
  const { viewBox, paths } = BODY[figure][side]
  const { rest, ...muscles } = paths
  return (
    <svg data-no-swipe className={css.body} viewBox={viewBox} role="group" aria-label={side === 'front' ? 'Cuerpo por delante' : 'Cuerpo por detrás'}>
      <path d={rest} className={css.rest} />
      {(Object.entries(muscles) as [MuscleGroup, string][]).map(([muscle, d]) => (
        <path
          key={muscle}
          d={d}
          role="button"
          tabIndex={0}
          aria-label={muscleNames[muscle]}
          aria-pressed={muscle === selected}
          className={cx(css.muscle, muscle === selected && css.on)}
          onClick={() => onSelect(muscle)}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            onSelect(muscle)
          }}
        />
      ))}
    </svg>
  )
}

export const isVisible = (muscle: MuscleGroup, side: BodySide) => muscle in BODY.a[side].paths

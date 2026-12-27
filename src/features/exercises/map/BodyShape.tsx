import type { CSSProperties } from 'react'
import type { MuscleGroup } from '@/core/db/schema'
import { BODY, type BodyFigure, type BodySide } from './bodyPaths'

interface BodyShapeProps {
  figure: BodyFigure
  side: BodySide
  /** De 0 a 1. Los músculos que faltan se quedan del color del cuerpo. */
  intensity?: Partial<Record<MuscleGroup, number>>
  color: string
  className?: string
}

/** Silueta que no se toca. El color de cada músculo es más intenso cuanto más se ha trabajado. */
export function BodyShape({ figure, side, intensity = {}, color, className }: BodyShapeProps) {
  const { viewBox, paths } = BODY[figure][side]
  const fill = (part: string): CSSProperties => {
    const share = intensity[part as MuscleGroup] ?? 0
    return share > 0 ? { fill: color, opacity: 0.3 + 0.7 * share } : { fill: 'currentColor', opacity: 0.24 }
  }
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true">
      {Object.entries(paths).map(([part, d]) => (
        <path key={part} d={d} style={fill(part)} />
      ))}
    </svg>
  )
}

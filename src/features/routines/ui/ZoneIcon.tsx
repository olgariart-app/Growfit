import { Barbell } from '@phosphor-icons/react'
import type { Exercise, MuscleGroup, Routine } from '@/core/db/schema'
import { ActivityIcon } from '@/features/activities/ui/ActivityIcon'
import { BODY, type BodyFigure, type BodySide } from '@/features/exercises/map/bodyPaths'
import { routineZone, type Zone } from '../domain/zones'
import css from './ZoneIcon.module.css'

type DrawnZone = Exclude<Zone, 'empty'>

const drawings: Record<DrawnZone, { side: BodySide; muscles: MuscleGroup[] }> = {
  push: { side: 'front', muscles: ['chest', 'shoulders'] },
  back: { side: 'back', muscles: ['back'] },
  arms: { side: 'front', muscles: ['biceps', 'triceps'] },
  legs: { side: 'front', muscles: ['quads', 'calves'] },
  glutes: { side: 'back', muscles: ['glutes'] },
  core: { side: 'front', muscles: ['core'] },
  cardio: { side: 'front', muscles: [] },
  full: { side: 'front', muscles: ['back', 'chest', 'shoulders', 'biceps', 'triceps', 'core', 'quads', 'calves'] },
}

/** Encuadre de cada zona: centro y lado del cuadrado, en las coordenadas de la silueta. */
const crops: Record<BodyFigure, Record<DrawnZone, [x: number, y: number, size: number]>> = {
  a: {
    push: [364, 415, 400],
    back: [1083, 450, 430],
    arms: [240, 462, 250],
    legs: [364, 905, 480],
    glutes: [1083, 690, 330],
    core: [364, 565, 330],
    cardio: [364, 415, 400],
    full: [364, 718, 1330],
  },
  b: {
    push: [320, 418, 370],
    back: [1142, 442, 390],
    arms: [185, 455, 250],
    legs: [320, 930, 520],
    glutes: [1142, 700, 350],
    core: [320, 560, 330],
    cardio: [320, 418, 370],
    full: [320, 714, 1490],
  },
}

const HEART = 'M0 42C-46 12-54-10-46-28-36-50-10-48 0-26 10-48 36-50 46-28 54-10 46 12 0 42Z'

function Drawing({ zone, figure, size }: { zone: DrawnZone; figure: BodyFigure; size: number }) {
  const { side, muscles } = drawings[zone]
  const [x, y, box] = crops[figure][zone]
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${x - box / 2} ${y - box / 2} ${box} ${box}`}
      // Deja fuera las manos, que asoman a los lados de las piernas.
      style={zone === 'legs' ? { clipPath: 'inset(0 17%)' } : undefined}
    >
      {Object.entries(BODY[figure][side].paths).map(([part, d]) => (
        <path key={part} d={d} className={muscles.includes(part as MuscleGroup) ? css.worked : css.rest} />
      ))}
      {zone === 'cardio' && <path d={HEART} transform={`translate(${x + 26} ${y - 6}) scale(1.5)`} className={css.worked} />}
    </svg>
  )
}

interface ZoneIconProps {
  routine: Pick<Routine, 'activity' | 'exercises'>
  exercises: Map<string, Exercise>
  figure: BodyFigure
  size?: number
}

/** El músculo que más trabaja la rutina, marcado en el cuerpo. Necesita `routineStyle` en un elemento que lo contenga. */
export function ZoneIcon({ routine, exercises, figure, size = 64 }: ZoneIconProps) {
  const zone = routineZone(routine.exercises, exercises)
  return (
    <span className={css.icon} style={{ width: size, height: size }} aria-hidden="true">
      {routine.activity ? (
        <ActivityIcon kind={routine.activity.kind} size={size * 0.56} />
      ) : zone === 'empty' ? (
        <Barbell size={size * 0.5} weight="bold" />
      ) : (
        <Drawing zone={zone} figure={figure} size={size} />
      )}
    </span>
  )
}

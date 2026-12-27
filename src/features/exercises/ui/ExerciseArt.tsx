import { Barbell } from '@phosphor-icons/react'
import type { CSSProperties } from 'react'
import type { Exercise } from '@/core/db/schema'
import { cx } from '@/design'
import css from './Exercises.module.css'

const url = (id: string, frame: number) => `url("${import.meta.env.BASE_URL}exercises/${id}-${frame}.svg")`

// El dibujo se usa como máscara: así toma el color del tema y se lee igual en claro y en oscuro.
const mask = (id: string, frame: number): CSSProperties => ({ maskImage: url(id, frame), WebkitMaskImage: url(id, frame) })

export function ExerciseThumb({ exercise, size = 56 }: { exercise?: Pick<Exercise, 'id' | 'frames'>; size?: number }) {
  return (
    <span className={css.thumb} style={{ width: size, height: size }} aria-hidden="true">
      {exercise?.frames ? <span className={css.art} style={mask(exercise.id, exercise.frames)} /> : <Barbell size={size * 0.42} />}
    </span>
  )
}

/** Alterna la postura inicial y la final. Con las animaciones reducidas se muestran las dos, una al lado de otra. */
export function ExerciseDemo({ exercise, plain }: { exercise: Exercise; /** Sin tarjeta, directamente sobre el fondo. */ plain?: boolean }) {
  if (exercise.frames === 0) return null
  const animated = exercise.frames === 2
  return (
    <div
      className={cx(css.demo, plain && css.plain, animated && css.animated)}
      role="img"
      aria-label={animated ? `${exercise.name}: postura inicial y final` : exercise.name}
    >
      <span className={css.art} style={mask(exercise.id, 1)} />
      {animated && <span className={css.art} style={mask(exercise.id, 2)} />}
    </div>
  )
}

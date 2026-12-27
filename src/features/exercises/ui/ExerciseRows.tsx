import { CaretRight, Plus } from '@phosphor-icons/react'
import type { Exercise } from '@/core/db/schema'
import { difficultyNames, equipmentNames, muscleNames } from '@/core/lib/labels'
import { ExerciseThumb } from './ExerciseArt'
import css from './Exercises.module.css'

interface ExerciseRowsProps {
  exercises: Exercise[]
  /** En un selector se añade; en la biblioteca se abre la ficha. */
  action?: 'open' | 'add'
  onSelect: (exercise: Exercise) => void
}

export function ExerciseRows({ exercises, action = 'open', onSelect }: ExerciseRowsProps) {
  return (
    <ul>
      {exercises.map((exercise) => (
        <li key={exercise.id}>
          <button type="button" className={css.item} onClick={() => onSelect(exercise)}>
            <ExerciseThumb exercise={exercise} />
            <span className={css.itemText}>
              <strong>{exercise.name}</strong>
              <span>
                {muscleNames[exercise.primaryMuscle]}, {equipmentNames[exercise.equipment].toLowerCase()}. Dificultad{' '}
                {difficultyNames[exercise.difficulty].toLowerCase()}
              </span>
            </span>
            {action === 'add' ? (
              <Plus size={18} weight="bold" className={css.caret} aria-hidden="true" />
            ) : (
              <CaretRight size={16} weight="bold" className={css.caret} aria-hidden="true" />
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}

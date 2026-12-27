import type { Exercise, MuscleGroup } from '@/core/db/schema'
import { Sheet } from '@/design'
import { useExercises } from '../data'
import { ExerciseFinder } from './ExerciseFinder'

interface ExercisePickerProps {
  open: boolean
  title?: string
  muscle?: MuscleGroup
  /** Si se indica, solo se ofrecen estos. */
  choices?: Exercise[]
  onClose: () => void
  onPick: (exercise: Exercise) => void
}

export function ExercisePicker({ open, title = 'Añadir ejercicio', muscle, choices, onClose, onPick }: ExercisePickerProps) {
  const exercises = useExercises()
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {exercises && (
        <ExerciseFinder
          exercises={choices ?? exercises.list}
          initialMuscle={muscle}
          action="add"
          onSelect={(exercise) => {
            onPick(exercise)
            onClose()
          }}
        />
      )}
    </Sheet>
  )
}

import type { Exercise, MuscleGroup } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { Button, Sheet } from '@/design'
import { useExercises } from '../data'
import { ExerciseFinder } from './ExerciseFinder'

interface ExercisePickerProps {
  open: boolean
  title?: string
  muscle?: MuscleGroup
  /** Si se indica, solo se ofrecen estos. */
  choices?: Exercise[]
  /** Ids ya añadidos. Si se indica, el panel sigue abierto y cada toque añade o quita. */
  selected?: string[]
  onClose: () => void
  onPick: (exercise: Exercise) => void
}

export function ExercisePicker({ open, title = 'Añadir ejercicio', muscle, choices, selected, onClose, onPick }: ExercisePickerProps) {
  const exercises = useExercises()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        selected && (
          <Button block onClick={onClose}>
            {selected.length > 0 ? `Listo, ${plural(selected.length, 'ejercicio', 'ejercicios')}` : 'Listo'}
          </Button>
        )
      }
    >
      {exercises && (
        <ExerciseFinder
          exercises={choices ?? exercises.list}
          initialMuscle={muscle}
          action="add"
          selected={selected}
          onSelect={(exercise) => {
            onPick(exercise)
            if (!selected) onClose()
          }}
        />
      )}
    </Sheet>
  )
}

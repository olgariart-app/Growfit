import { Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { IconButton, Screen } from '@/design'
import { useExercises } from './data'
import { ExerciseFinder } from './ui/ExerciseFinder'
import { OwnExerciseSheet } from './ui/OwnExerciseSheet'

export function LibraryScreen() {
  const exercises = useExercises()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  return (
    <Screen
      title="Ejercicios"
      back="/entrenamientos"
      action={
        <IconButton label="Crear un ejercicio propio" onClick={() => setCreating(true)}>
          <Plus size={20} weight="bold" />
        </IconButton>
      }
    >
      {exercises && (
        <ExerciseFinder
          exercises={exercises.list}
          onSelect={({ id }) => navigate(`/entrenamientos/ejercicios/${id}`)}
        />
      )}
      <OwnExerciseSheet
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={({ id }) => navigate(`/entrenamientos/ejercicios/${id}`)}
      />
    </Screen>
  )
}

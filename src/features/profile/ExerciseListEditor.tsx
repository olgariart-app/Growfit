import { X } from '@phosphor-icons/react'
import { useState } from 'react'
import { Button, IconButton } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { ExercisePicker } from '@/features/exercises/ui/ExercisePicker'
import css from './Profile.module.css'

interface ExerciseListEditorProps {
  title: string
  note: string
  ids: string[]
  onChange: (ids: string[]) => void
}

/** Lista corta de ejercicios elegidos, para los preferidos y los que se quieren evitar. */
export function ExerciseListEditor({ title, note, ids, onChange }: ExerciseListEditorProps) {
  const exercises = useExercises()
  const [picking, setPicking] = useState(false)
  if (!exercises) return null
  const chosen = ids.flatMap((id) => exercises.map.get(id) ?? [])
  return (
    <section className={css.block}>
      <h2>{title}</h2>
      <p className={css.notice}>{note}</p>
      {chosen.length > 0 && (
        <ul className={css.chosen}>
          {chosen.map((exercise) => (
            <li key={exercise.id}>
              {exercise.name}
              <IconButton label={`Quitar ${exercise.name}`} onClick={() => onChange(ids.filter((id) => id !== exercise.id))}>
                <X size={16} weight="bold" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" size="compact" onClick={() => setPicking(true)}>
        Elegir ejercicios
      </Button>
      <ExercisePicker
        open={picking}
        title={title}
        selected={ids}
        onClose={() => setPicking(false)}
        onPick={({ id }) => onChange(ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id])}
      />
    </section>
  )
}

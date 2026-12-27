import { ArrowsLeftRight, Trash } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import type { Exercise, SessionExercise } from '@/core/db/schema'
import { Button, Sheet, TextArea } from '@/design'
import { ExerciseDemo } from '@/features/exercises/ui/ExerciseArt'
import { ExerciseNoteField } from '@/features/exercises/ui/ExerciseNoteField'
import css from './Session.module.css'

function CommentField({ initial, onSave }: { initial: string; onSave: (text: string) => void }) {
  const [text, setText] = useState(initial)
  const save = useRef(() => {})
  save.current = () => {
    if (text.trim() !== initial) onSave(text.trim())
  }
  // También al cerrar el panel sin tocar fuera del campo.
  useEffect(() => () => save.current(), [])
  return (
    <TextArea
      label="Comentario de hoy"
      rows={2}
      maxLength={300}
      placeholder="Cómo te has sentido, qué cambiar…"
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => save.current()}
    />
  )
}

interface EntrySheetProps {
  entry: SessionExercise | undefined
  exercise: Exercise | undefined
  onComment: (entryId: string, text: string) => void
  onSwap?: () => void
  onRemove: () => void
  onClose: () => void
}

/** Todo lo que no hace falta en cada serie: técnica, comentario, cambiar o quitar. */
export function EntrySheet({ entry, exercise, onComment, onSwap, onRemove, onClose }: EntrySheetProps) {
  return (
    <Sheet open={entry !== undefined} onClose={onClose} title={entry?.name ?? ''}>
      {entry && (
        <>
          <div className={css.sheetActions}>
            {onSwap && (
              <Button variant="secondary" size="compact" icon={<ArrowsLeftRight size={18} />} onClick={onSwap}>
                Cambiar
              </Button>
            )}
            <Button variant="secondary" size="compact" icon={<Trash size={18} />} onClick={onRemove}>
              Quitar
            </Button>
          </div>
          <CommentField
            key={entry.id}
            initial={entry.comment ?? ''}
            onSave={(text) => onComment(entry.id, text)}
          />
          <ExerciseNoteField id={entry.exerciseId} />
          {exercise && (
            <>
              <ExerciseDemo exercise={exercise} />
              {exercise.steps.length > 0 && (
                <ol className={css.technique}>
                  {exercise.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              )}
              {exercise.mistakes.length > 0 && (
                <p className={css.soft}>
                  <strong>Evita:</strong> {exercise.mistakes.join(' ')}
                </p>
              )}
            </>
          )}
        </>
      )}
    </Sheet>
  )
}

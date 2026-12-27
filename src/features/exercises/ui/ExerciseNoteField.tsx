import { useEffect, useRef, useState } from 'react'
import { TextArea, toast } from '@/design'
import { saveExerciseNote, useExerciseNote } from '../data'

/** Nota fija del ejercicio. Aparece cada vez que toca hacerlo y se guarda sola. */
export function ExerciseNoteField({ id }: { id: string }) {
  const saved = useExerciseNote(id)
  return saved === undefined ? null : <NoteInput key={id} id={id} saved={saved} />
}

function NoteInput({ id, saved }: { id: string; saved: string }) {
  const [text, setText] = useState(saved)
  const latest = useRef({ text, saved })
  latest.current = { text, saved }

  const save = () => {
    const { text: current, saved: previous } = latest.current
    if (current.trim() === previous) return
    saveExerciseNote(id, current).catch(() => toast.error('No se ha podido guardar la nota.'))
  }
  // Al cerrar el panel el campo desaparece sin perder el foco antes: se guarda también entonces.
  const saveOnExit = useRef(save)
  saveOnExit.current = save
  useEffect(() => () => saveOnExit.current(), [])

  return (
    <TextArea
      label="Tu nota para este ejercicio"
      placeholder="Banco en el 4, agarre estrecho…"
      rows={2}
      maxLength={200}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={save}
    />
  )
}

import { Check, PencilSimple } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState } from 'react'
import css from './EditableTitle.module.css'

const MAX = 50

export interface Rename {
  /** Mientras se escribe. */
  change: (name: string) => void
  /** Al aceptarlo. */
  accept: (name: string) => void
}

/** El título de la pantalla es el propio campo: se toca, se escribe y se acepta. Si se deja vacío, vuelve el último nombre. */
export function EditableTitle({ value, rename }: { value: string; rename: Rename }) {
  const field = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState<string | null>(null)
  const editing = text !== null

  // Crece con el nombre, para que uno largo se lea entero.
  useLayoutEffect(() => {
    const element = field.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${element.scrollHeight}px`
  }, [text, value])

  // Se avisa al escribir: en el iPhone, tocar un botón no siempre quita el foco del campo.
  const write = (next: string) => {
    setText(next)
    const name = next.replace(/\s+/g, ' ').trim()
    if (name) rename.change(name)
  }

  return (
    <div className={css.title}>
      <textarea
        ref={field}
        rows={1}
        aria-label="Nombre"
        maxLength={MAX}
        enterKeyHint="done"
        autoComplete="off"
        value={text ?? value}
        onFocus={(event) => {
          setText(value)
          event.currentTarget.select()
        }}
        onChange={(event) => write(event.target.value)}
        onBlur={() => {
          setText(null)
          rename.accept(value)
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          event.currentTarget.blur()
        }}
      />
      <button
        type="button"
        aria-label={editing ? 'Aceptar el nombre' : 'Cambiar el nombre'}
        // Sin esto, el campo perdería el foco antes de tiempo y el botón volvería a abrirlo.
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => (editing ? field.current?.blur() : field.current?.focus())}
      >
        {editing ? <Check size={18} weight="bold" /> : <PencilSimple size={18} weight="bold" />}
      </button>
    </div>
  )
}

import { useRef, useState } from 'react'
import css from './Session.module.css'

const format = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: false })

interface NumberFieldProps {
  label: string
  value: number
  max: number
  whole?: boolean
  /** Lo que se hizo la última vez, debajo de la cifra. */
  caption?: string
  /** Cifra grande para apuntar sin mirar de cerca. */
  big?: boolean
  onChange: (value: number) => void
}

/** Cifra editable con el teclado numérico. Acepta coma o punto. */
export function NumberField({ label, value, max, whole, caption, big, onChange }: NumberFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  // Mientras se escribe manda el texto: «22,» todavía no es un número, pero hay que poder teclearlo.
  const [draft, setDraft] = useState<string | null>(null)

  const change = (text: string) => {
    const clean = text.replace(whole ? /\D/g : /[^\d.,]/g, '')
    setDraft(clean)
    const number = clean === '' ? 0 : Number(clean.replace(',', '.'))
    if (Number.isFinite(number)) onChange(Math.min(max, number))
  }

  const text = draft ?? format.format(value)
  return (
    <span
      className={big ? css.bigNumber : css.number}
      style={big ? { fontSize: text.length <= 3 ? '3.75rem' : text.length <= 4 ? '3rem' : '2.375rem' } : undefined}
      onClick={() => input.current?.focus()}
    >
      <input
        ref={input}
        type="text"
        inputMode={whole ? 'numeric' : 'decimal'}
        enterKeyHint="done"
        autoComplete="off"
        aria-label={label}
        value={text}
        onFocus={(event) => event.target.select()}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
      />
      {caption && <small>{caption}</small>}
    </span>
  )
}

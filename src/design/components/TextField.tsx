import { useId, type InputHTMLAttributes } from 'react'
import css from './TextField.module.css'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  prefix?: string
  hint?: string
}

export function TextField({ label, prefix, hint, ...rest }: TextFieldProps) {
  const id = useId()
  return (
    <div className={css.field}>
      <label htmlFor={id}>{label}</label>
      <div className={css.box}>
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...rest} />
      </div>
      {hint && (
        <p id={`${id}-hint`} className={css.hint}>
          {hint}
        </p>
      )}
    </div>
  )
}

import { Sparkle } from '@phosphor-icons/react'
import type { Highlight } from '../domain/highlight'
import css from './Progress.module.css'

export function HighlightCard({ highlight: { title, detail } }: { highlight: Highlight }) {
  return (
    <section className={css.highlight} aria-label="Tu evolución">
      <Sparkle size={26} weight="fill" aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
    </section>
  )
}

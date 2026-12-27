import { CaretRight } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from './cx'
import css from './List.module.css'

export function ListGroup({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className={css.section}>
      <h2 className={css.title}>{title}</h2>
      <div className={css.group}>{children}</div>
      {note && <p className={css.note}>{note}</p>}
    </section>
  )
}

interface RowProps {
  icon?: ReactNode
  label: string
  detail?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  to?: string
  /** Para lo que no se puede deshacer. */
  danger?: boolean
}

/** Fila de ajustes. Es botón, enlace o texto según lo que haga; nunca parece pulsable si no lo es. */
export function ListRow({ icon, label, detail, trailing, onClick, to, danger }: RowProps) {
  const content = (
    <>
      {icon}
      <span className={css.text}>
        <span className={cx(css.label, danger && css.danger)}>{label}</span>
        {detail && <span className={css.detail}>{detail}</span>}
      </span>
      {trailing}
      {(onClick || to) && !trailing && <CaretRight size={16} weight="bold" className={css.caret} aria-hidden="true" />}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={`${css.row} ${css.interactive}`}>
        {content}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${css.row} ${css.interactive}`}>
        {content}
      </button>
    )
  }
  return <div className={css.row}>{content}</div>
}

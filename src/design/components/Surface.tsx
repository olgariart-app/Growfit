import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'
import css from './Surface.module.css'

/** «raised» sobresale, «inset» está excavada en el fondo y «glass» deja pasar lo que hay detrás. */
export function Surface({
  tone = 'raised',
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { tone?: 'raised' | 'inset' | 'glass' }) {
  return <div className={cx(css.surface, css[tone], className)} {...rest} />
}

export type TileTone = 'neutral' | 'violet' | 'blue' | 'orange'

export function IconTile({ tone = 'neutral', children }: { tone?: TileTone; children: ReactNode }) {
  return (
    <span className={cx(css.tile, css[`tile-${tone}`])} aria-hidden="true">
      {children}
    </span>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className={css.tag}>{children}</span>
}

import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import css from './Tinted.module.css'

const TintContext = createContext<string | null>(null)

/** Todo lo que haya dentro toma ese color, también los paneles que se abren encima. `null` deja la paleta de la app. */
export function Tinted({ tint, children }: { tint: string | null; children: ReactNode }) {
  return <TintContext value={tint}>{children}</TintContext>
}

export function useTint(): { className?: string; style?: CSSProperties } {
  const tint = useContext(TintContext)
  return tint ? { className: css.tinted, style: { '--hue': `var(--tint-${tint})` } as CSSProperties } : {}
}

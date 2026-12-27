import { CaretLeft } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { IconButton } from './Button'
import { cx } from './cx'
import css from './Screen.module.css'

/** Cada pestaña recuerda dónde estaba; las pantallas abiertas encima empiezan arriba. */
const scrollMemory = new Map<string, number>()

interface ScreenProps {
  title: string
  subtitle?: string
  action?: ReactNode
  /** Ruta de la pantalla anterior. Si existe, muestra «Volver» y no reserva sitio para la barra inferior. */
  back?: string
  children: ReactNode
}

export function Screen({ title, subtitle, action, back, children }: ScreenProps) {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  const scroller = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  useLayoutEffect(() => {
    const element = scroller.current
    if (!element || back) return
    element.scrollTop = scrollMemory.get(pathname) ?? 0
    const remember = () => scrollMemory.set(pathname, element.scrollTop)
    element.addEventListener('scroll', remember, { passive: true })
    return () => element.removeEventListener('scroll', remember)
  }, [pathname, back])

  useEffect(() => {
    document.title = `${title} · Growfit`
  }, [title])

  // El título grande cede el sitio a la barra compacta cuando se desplaza fuera de la vista.
  useEffect(() => {
    if (!heading.current) return
    const observer = new IntersectionObserver(([entry]) => setCollapsed(!entry?.isIntersecting), {
      root: scroller.current,
      rootMargin: '-56px 0px 0px 0px',
    })
    observer.observe(heading.current)
    return () => observer.disconnect()
  }, [])

  // «default» es la primera entrada del historial: no hay nada a lo que volver.
  const goBack = () => (key === 'default' ? navigate(back ?? '/', { replace: true }) : navigate(-1))

  return (
    <div className={css.screen}>
      <div className={cx(css.bar, collapsed && css.barVisible)}>
        <span aria-hidden="true">{title}</span>
      </div>
      {back && (
        <div className={css.back}>
          <IconButton label="Volver" onClick={goBack}>
            <CaretLeft size={20} weight="bold" />
          </IconButton>
        </div>
      )}
      <div ref={scroller} className={css.scroller}>
        <main className={cx(css.content, back && css.pushed)}>
          <header className={css.header}>
            <div className={css.titles}>
              <h1 ref={heading} tabIndex={-1} data-screen-title>
                {title}
              </h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {action}
          </header>
          {children}
        </main>
      </div>
    </div>
  )
}

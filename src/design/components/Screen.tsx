import { CaretDown, CaretLeft } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'
import { IconButton } from './Button'
import { paintStatusBar } from '../statusBar'
import { useTint } from '../Tinted'
import { cx } from './cx'
import css from './Screen.module.css'

/** Cada pestaña recuerda dónde estaba. Las pantallas abiertas encima, solo cuando se vuelve a ellas. */
const scrollMemory = new Map<string, number>()

interface ScreenProps {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
  /** Ruta de la pantalla anterior. Si existe, muestra «Volver» y no reserva sitio para la barra inferior. */
  back?: string
  /** «white» quita la luz de color del fondo: para el cultivo, donde manda la planta. */
  tone?: 'white'
  eyebrow?: ReactNode
  /** Fila fija arriba, junto a «Volver», en lugar del título compacto. */
  top?: ReactNode
  /** Cabecera propia en lugar del título grande, que sigue ahí para el lector de pantalla. */
  header?: ReactNode
  /** Acción fija al pie. Solo en pantallas con «Volver». */
  footer?: ReactNode
  children: ReactNode
}

export function Screen({ title, subtitle, action, back, footer, tone, eyebrow, top, header, children }: ScreenProps) {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  const returning = useNavigationType() === 'POP'
  const tint = useTint()
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  useLayoutEffect(() => {
    const element = scroller.current
    if (!element) return
    // Las pantallas con «Volver» vienen de una lista de la base de datos: hay que esperar a que se pinte.
    const saved = !back || returning ? (scrollMemory.get(pathname) ?? 0) : 0
    element.scrollTop = saved
    const frame = requestAnimationFrame(() => {
      if (saved > 0 && element.scrollTop < saved) element.scrollTop = saved
    })
    const remember = () => scrollMemory.set(pathname, element.scrollTop)
    element.addEventListener('scroll', remember, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      element.removeEventListener('scroll', remember)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al entrar en la pantalla
  }, [pathname, back])

  useEffect(() => paintStatusBar(tone ? '--white-top' : '--ground-top', root.current), [tone, tint.style?.['--hue' as never]])

  useEffect(() => {
    document.title = `${title} · Growfit`
  }, [title])

  // El título grande cede el sitio a la barra compacta cuando se desplaza fuera de la vista.
  useEffect(() => {
    const heading = scroller.current?.querySelector('[data-screen-title]')
    if (!heading) return
    const observer = new IntersectionObserver(([entry]) => setCollapsed(!entry?.isIntersecting), {
      root: scroller.current,
      rootMargin: '-56px 0px 0px 0px',
    })
    observer.observe(heading)
    return () => observer.disconnect()
  }, [])

  // «default» es la primera entrada del historial: no hay nada a lo que volver.
  const goBack = () => (key === 'default' ? navigate(back ?? '/', { replace: true }) : navigate(-1))

  return (
    <div ref={root} className={cx(css.screen, tone && css[tone], tint.className)} style={tint.style}>
      <div className={cx(css.bar, collapsed && css.barVisible)}>{!top && <span aria-hidden="true">{title}</span>}</div>
      {back && (
        <div className={css.back}>
          <IconButton label={top ? 'Minimizar' : 'Volver'} onClick={goBack}>
            {top ? <CaretDown size={20} weight="bold" /> : <CaretLeft size={20} weight="bold" />}
          </IconButton>
        </div>
      )}
      {top && <div className={css.top}>{top}</div>}
      <div ref={scroller} className={css.scroller}>
        <main className={cx(css.content, back && css.pushed, Boolean(footer) && css.withFooter)}>
          <header className={top || header ? 'sr-only' : css.header}>
            <div className={css.titles}>
              {eyebrow && <span>{eyebrow}</span>}
              <h1 tabIndex={-1} data-screen-title={header ? undefined : ''}>
                {title}
              </h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {action}
          </header>
          {header && <div data-screen-title="">{header}</div>}
          {children}
        </main>
      </div>
      {footer && <div className={css.footer}>{footer}</div>}
    </div>
  )
}

import { CaretDown, CaretLeft } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'
import { ownsBackGesture } from '@/core/pwa/platform'
import { IconButton } from './Button'
import { usePanel } from '../panel'
import { paintStatusBar } from '../statusBar'
import { useTint } from '../Tinted'
import { cx } from './cx'
import { EditableTitle, type Rename } from './EditableTitle'
import css from './Screen.module.css'

/** Cada pestaña recuerda dónde estaba. Las pantallas abiertas encima, solo cuando se vuelve a ellas. */
const scrollMemory = new Map<string, number>()

/** Lo que hay que deslizar desde el borde para volver. */
const BACK_DISTANCE = 44

interface ScreenProps {
  title: string
  /** Título que se puede cambiar tocándolo. */
  rename?: Rename
  subtitle?: ReactNode
  action?: ReactNode
  /** Ruta de la pantalla anterior. Si existe, muestra «Volver» y no reserva sitio para la barra inferior. */
  back?: string
  /** «white» quita la luz de color del fondo: para el cultivo, donde manda la planta. */
  tone?: 'white'
  eyebrow?: ReactNode
  /** Fila fija arriba, junto a «Volver», en lugar del título. El contenido se desplaza por debajo de ella. */
  top?: ReactNode
  /** Cabecera propia en lugar del título grande, que sigue ahí para el lector de pantalla. */
  header?: ReactNode
  /** Acción fija al pie. Solo en pantallas con «Volver». */
  footer?: ReactNode
  children: ReactNode
}

export function Screen({ title, rename, subtitle, action, back, footer, tone, eyebrow, top, header, children }: ScreenProps) {
  const location = useLocation()
  const panel = usePanel()
  // En las pestañas, la dirección es la de la que se ve; cada una tiene la suya.
  const pathname = panel?.path ?? location.pathname
  const shown = panel?.active ?? true
  const navigate = useNavigate()
  const returning = useNavigationType() === 'POP'
  const tint = useTint()
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    if (shown) paintStatusBar(tone ? '--white-top' : '--ground-top', root.current)
  }, [shown, tone, tint.style?.['--hue' as never]])

  useEffect(() => {
    if (shown) document.title = `${title} · Growfit`
  }, [shown, title])

  // «default» es la primera entrada del historial: no hay nada a lo que volver.
  const goBack = () => (location.key === 'default' ? navigate(back ?? '/', { replace: true }) : navigate(-1))

  // Volver deslizando desde el borde izquierdo.
  const edge = useRef<{ x: number; y: number } | null>(null)
  const followEdge = (event: PointerEvent) => {
    const start = edge.current
    if (!start || event.clientX - start.x < BACK_DISTANCE) return
    edge.current = null
    if (Math.abs(event.clientY - start.y) < event.clientX - start.x) void goBack()
  }

  return (
    <div ref={root} className={cx(css.screen, tone && css[tone], tint.className)} style={tint.style}>
      {back && (
        <div className={css.back}>
          <IconButton label={top ? 'Minimizar' : 'Volver'} onClick={goBack}>
            {top ? <CaretDown size={20} weight="bold" /> : <CaretLeft size={20} weight="bold" />}
          </IconButton>
        </div>
      )}
      {back && ownsBackGesture() && (
        <div
          className={css.edge}
          aria-hidden="true"
          onPointerDown={(event) => {
            edge.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerMove={followEdge}
          onPointerUp={() => {
            edge.current = null
          }}
          onPointerCancel={() => {
            edge.current = null
          }}
        />
      )}
      {top && <div className={css.top}>{top}</div>}
      <div ref={scroller} className={cx(css.scroller, Boolean(top) && css.belowTop)}>
        <main className={cx(css.content, back && css.pushed, Boolean(footer) && css.withFooter)}>
          <header className={top || header ? 'sr-only' : css.header}>
            <div className={css.titles}>
              {eyebrow && <span>{eyebrow}</span>}
              <h1 tabIndex={-1} data-screen-title={header ? undefined : ''} className={cx(rename && 'sr-only')}>
                {title}
              </h1>
              {rename && <EditableTitle value={title} rename={rename} />}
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

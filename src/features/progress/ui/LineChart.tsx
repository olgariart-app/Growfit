import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { linePath, placeDots } from './linePath'
import css from './Evolution.module.css'

const HEIGHT = 128
const EDGE = 10
/** Con más puntos, las marcas se tocan entre sí y solo se dibuja la elegida. */
const MAX_DOTS = 14

interface LineChartProps {
  points: { day: string; value: number }[]
  selected: number
  onSelect: (index: number) => void
  format: (value: number) => string
  label: string
}

/** Línea con un solo eje. Al pasar el dedo se elige la sesión más cercana. */
export function LineChart({ points, selected, onSelect, format, label }: LineChartProps) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const dots = placeDots(points).map(({ x, y }) => ({ x: EDGE + x * (width - EDGE * 2), y: EDGE + y * (HEIGHT - EDGE * 2) }))
  const values = points.map(({ value }) => value)
  const high = Math.max(...values)
  const low = Math.min(...values)
  const current = dots[selected]
  const first = dots[0]
  const last = dots.at(-1)

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'mouse' && event.type === 'pointermove' && event.buttons === 0) return
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left
    const nearest = dots.reduce((best, dot, index) => (Math.abs(dot.x - x) < Math.abs((dots[best]?.x ?? 0) - x) ? index : best), 0)
    if (nearest !== selected) onSelect(nearest)
  }

  return (
    <div className={css.chart}>
      <div className={css.scale} aria-hidden="true">
        <span>{format(high)}</span>
        {high !== low && <span>{format(low)}</span>}
      </div>
      <div ref={box} className={css.plot} data-no-swipe>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={label} onPointerDown={pick} onPointerMove={pick}>
            {(high === low ? [HEIGHT / 2] : [EDGE, HEIGHT - EDGE]).map((y) => (
              <line key={y} className={css.grid} x1={0} x2={width} y1={y} y2={y} />
            ))}
            {first && last && <path className={css.area} d={`${linePath(dots)}L${last.x} ${HEIGHT}L${first.x} ${HEIGHT}Z`} />}
            {current && <line className={css.cursor} x1={current.x} x2={current.x} y1={0} y2={HEIGHT} />}
            <path className={css.line} d={linePath(dots)} />
            {dots.length <= MAX_DOTS && dots.map(({ x, y }, index) => <circle key={index} className={css.dot} cx={x} cy={y} r={4} />)}
            {current && <circle className={css.dotCurrent} cx={current.x} cy={current.y} r={7} />}
          </svg>
        )}
      </div>
    </div>
  )
}

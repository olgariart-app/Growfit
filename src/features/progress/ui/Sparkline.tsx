import { linePath, placeDots } from './linePath'
import css from './Evolution.module.css'

const WIDTH = 64
const HEIGHT = 30
const EDGE = 5

/** Solo da la forma de la evolución. El cambio va siempre escrito al lado. */
export function Sparkline({ points }: { points: { day: string; value: number }[] }) {
  const dots = placeDots(points).map(({ x, y }) => ({ x: EDGE + x * (WIDTH - EDGE * 2), y: EDGE + y * (HEIGHT - EDGE * 2) }))
  const last = dots.at(-1)
  return (
    <svg className={css.spark} width={WIDTH} height={HEIGHT} aria-hidden="true">
      {dots.length > 1 && <path d={linePath(dots)} />}
      {last && <circle cx={last.x} cy={last.y} r={4} />}
    </svg>
  )
}

export interface Dot {
  x: number
  y: number
}

/** Coloca los valores entre 0 y 1: el tiempo a lo ancho y el valor a lo alto. Si no cambia, va por el centro. */
export function placeDots(points: { day: string; value: number }[]): Dot[] {
  const times = points.map(({ day }) => Date.parse(`${day}T00:00:00Z`))
  const values = points.map(({ value }) => value)
  const start = Math.min(...times)
  const span = Math.max(...times) - start
  const low = Math.min(...values)
  const range = Math.max(...values) - low
  return points.map(({ value }, index) => ({
    x: span > 0 ? ((times[index] ?? start) - start) / span : 1,
    y: range > 0 ? 1 - (value - low) / range : 0.5,
  }))
}

export const linePath = (dots: Dot[]) => dots.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')

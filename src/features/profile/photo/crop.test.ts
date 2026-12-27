import { describe, expect, it } from 'vitest'
import { CENTERED, MAX_ZOOM, clampCrop, cropRect, moveCrop, zoomCrop } from './crop'

const portrait = { width: 600, height: 1200 }
const VIEW = 300

describe('encuadre de la foto', () => {
  it('de partida usa el cuadrado central', () => {
    expect(cropRect(CENTERED, portrait)).toEqual({ left: 0, top: 300, side: 600 })
  })

  it('sigue al dedo y se detiene en el borde de la foto', () => {
    const moved = moveCrop(CENTERED, portrait, VIEW, 50, 50)
    expect(moved.x).toBe(0.5)
    expect(cropRect(moved, portrait).top).toBeCloseTo(200)
    expect(cropRect(moveCrop(CENTERED, portrait, VIEW, 0, 9999), portrait).top).toBeCloseTo(0)
  })

  it('al acercar no mueve el punto que está bajo los dedos', () => {
    const at = { x: 60, y: -40 }
    const pointIn = (crop: typeof CENTERED) => {
      const { left, top, side } = cropRect(crop, portrait)
      return [left + ((at.x + VIEW / 2) / VIEW) * side, top + ((at.y + VIEW / 2) / VIEW) * side]
    }
    const zoomed = zoomCrop(CENTERED, portrait, VIEW, 2, at)
    pointIn(zoomed).forEach((value, index) => expect(value).toBeCloseTo(pointIn(CENTERED)[index]!))
  })

  it('no deja huecos ni sale de los límites de zoom', () => {
    expect(clampCrop({ x: 0, y: 1, zoom: 0.2 }, portrait)).toEqual({ x: 0.5, y: 0.75, zoom: 1 })
    expect(clampCrop({ x: 0, y: 0, zoom: 99 }, portrait).zoom).toBe(MAX_ZOOM)
  })
})

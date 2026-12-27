import { describe, expect, it } from 'vitest'
import { PLOTS, clampToLand, collides, fits, freeSpot, onLand, type Piece } from './placement'

const at = (item: string, x: number, z: number, id = `${item}${x}${z}`): Piece => ({ id, item, x, z })

describe('sitio de las piezas', () => {
  it('no se salen de la hierba, y las parcelas vecinas son una sola', () => {
    expect(onLand(at('rock', 0, 0), 1)).toBe(true)
    expect(onLand(at('rock', 3, 0), 1)).toBe(false)
    expect(onLand(at('rock', 3, 0), 2)).toBe(true)
    // El hueco de la cuarta parcela aún no es tierra.
    expect(onLand(at('rock', 6, 6), 3)).toBe(false)
  })
  it('al arrastrar fuera se quedan en el borde', () => {
    const { x, z } = clampToLand(at('rock', 9, -20), 1)
    expect(x).toBeCloseTo(3 - 0.42 * 0.8)
    expect(z).toBeCloseTo(-(3 - 0.42 * 0.8))
    expect(onLand({ ...at('rock', 0, 0), x: x - 1e-9, z: z + 1e-9 }, 1)).toBe(true)
  })
  it('no se pisan, salvo lo que va a ras de suelo', () => {
    const tree = at('olive', 0, 0)
    expect(collides(at('rock', 0.4, 0), [tree])).toBe(true)
    expect(collides(at('rock', 1, 0), [tree])).toBe(false)
    expect(collides(tree, [tree])).toBe(false)
    expect(collides(at('gravel', 0, 0), [tree])).toBe(false)
    expect(collides({ id: 'p', plantId: 'a', x: 0.3, z: 0 }, [at('gravel', 0, 0)])).toBe(false)
  })
  it('busca hueco hasta que no queda ninguno', () => {
    const pieces: Piece[] = []
    for (let i = 0; i < 500; i++) {
      const spot = freeSpot({ id: `t${i}`, item: 'olive' }, pieces, PLOTS.length)
      if (!spot) break
      const piece = { id: `t${i}`, item: 'olive', ...spot }
      expect(fits(piece, pieces, PLOTS.length)).toBe(true)
      pieces.push(piece)
    }
    expect(pieces.length).toBeGreaterThan(40)
    expect(pieces.length).toBeLessThan(500)
  })
})

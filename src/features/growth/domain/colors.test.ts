import { expect, it } from 'vitest'
import { SPECIES_IDS } from '@/core/db/schema'
import { plantColor, plantColors } from './colors'

it('cada especie tiene varios colores y la primera es la original', () => {
  for (const id of SPECIES_IDS) {
    const colors = plantColors[id]
    expect(colors.length).toBeGreaterThanOrEqual(4)
    expect(new Set(colors.map((color) => color.id)).size).toBe(colors.length)
    expect(colors.map(({ tones }) => tones !== undefined)).toEqual(colors.map((_, index) => index > 0))
  }
})

it('una planta anterior, sin color guardado, sigue siendo la original', () => {
  expect(plantColor('tulip')).toBe(plantColors.tulip[0])
  expect(plantColor('tulip', 'yellow').name).toBe('Amarillo')
})

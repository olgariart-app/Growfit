import { expect, it } from 'vitest'
import { cheer } from './message'

it('la frase es la misma todo el día y cambia al siguiente', () => {
  const at = (day: number, hour: number) =>
    cheer(new Date(2027, 0, day, hour), { trainsToday: true, trainedToday: false, paused: false })
  expect(at(4, 23)).toBe(at(4, 10))
  expect(at(5, 1)).not.toBe(at(4, 10))
})

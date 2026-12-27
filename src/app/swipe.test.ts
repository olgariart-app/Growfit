import { expect, it } from 'vitest'
import { swipeAxis, swipeTarget } from './swipe'

it('solo es un cambio de pestaña si el dedo va claramente en horizontal', () => {
  expect(swipeAxis(6, 3)).toBeNull()
  expect(swipeAxis(40, 10)).toBe('horizontal')
  expect(swipeAxis(30, 25)).toBe('vertical')
  expect(swipeAxis(3, -40)).toBe('vertical')
})

it('a la izquierda avanza, a la derecha vuelve y un gesto corto no hace nada', () => {
  expect(swipeTarget(1, 5, -150, 400, 393)).toBe(2)
  expect(swipeTarget(1, 5, 150, 400, 393)).toBe(0)
  expect(swipeTarget(1, 5, -50, 400, 393)).toBeNull()
  expect(swipeTarget(1, 5, -60, 80, 393)).toBe(2)
  expect(swipeTarget(0, 5, 200, 200, 393)).toBeNull()
  expect(swipeTarget(4, 5, -200, 200, 393)).toBeNull()
})

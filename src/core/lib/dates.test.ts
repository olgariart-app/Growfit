import { describe, expect, it } from 'vitest'
import { greeting, toDayKey, weekDays } from './dates'

describe('semanas', () => {
  it('sitúa el domingo al final de la semana que empieza en lunes', () => {
    const days = weekDays(new Date(2026, 11, 27, 23, 30), 'monday').map(toDayKey)
    expect(days[0]).toBe('2026-12-21')
    expect(days[6]).toBe('2026-12-27')
  })

  it('sitúa el domingo al principio de la semana que empieza en domingo', () => {
    expect(weekDays(new Date(2026, 11, 27), 'sunday').map(toDayKey)[0]).toBe('2026-12-27')
  })

  it('tiene siete días distintos aunque cambie la hora oficial', () => {
    expect(new Set(weekDays(new Date(2026, 9, 25), 'monday').map(toDayKey)).size).toBe(7)
  })
})

it('saluda según la hora', () => {
  expect(greeting(new Date(2026, 0, 1, 9))).toBe('Buenos días')
  expect(greeting(new Date(2026, 0, 1, 14))).toBe('Buenas tardes')
  expect(greeting(new Date(2026, 0, 1, 2))).toBe('Buenas noches')
})

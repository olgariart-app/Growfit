import { describe, expect, it } from 'vitest'
import { homeMessage } from './message'

const now = new Date(2027, 0, 4, 10)
const plant = { name: 'lavanda', finished: false }
const base = { now, trainsToday: true, trainedToday: false, paused: false, weekDone: false, hasGoal: true, plant }

describe('mensaje de Inicio', () => {
  it('nombra la planta según el momento', () => {
    expect(homeMessage(base).text).toBe('Tu lavanda crecerá con la sesión de hoy.')
    expect(homeMessage({ ...base, trainsToday: false, trainedToday: true }).text).toBe('Tu lavanda ha crecido con tu sesión de hoy.')
    expect(homeMessage({ ...base, weekDone: true, trainedToday: true }).text).toContain('ya ha crecido todo lo que podía')
    expect(homeMessage({ ...base, plant: { name: 'rosa', finished: true } }).text).toContain('Tu rosa ha florecido')
    expect(homeMessage({ ...base, plant: null }).text).toContain('Elige una planta')
  })

  it('no promete crecer sin objetivo semanal', () =>
    expect(homeMessage({ ...base, hasGoal: false }).text).toBe('Tu lavanda te espera en Cultivo.'))

  it('es el mismo todo el día y cambia al siguiente', () => {
    expect(homeMessage({ ...base, now: new Date(2027, 0, 4, 23) }).title).toBe(homeMessage(base).title)
    expect(homeMessage({ ...base, now: new Date(2027, 0, 5, 1) }).title).not.toBe(homeMessage(base).title)
  })
})

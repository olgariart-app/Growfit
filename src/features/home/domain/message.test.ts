import { describe, expect, it } from 'vitest'
import { cheer, plantState } from './message'

const today = { trainsToday: true, trainedToday: false, paused: false }
const growing = { finished: false, weekDone: false, hasGoal: true }

describe('saludo de Inicio', () => {
  it('dice cómo va la planta sin prometer lo que no pasará', () => {
    expect(plantState(growing, today)).toBe('Hoy crece')
    expect(plantState(growing, { ...today, trainedToday: true })).toBe('Ha crecido hoy')
    expect(plantState({ ...growing, weekDone: true }, today)).toBe('Semana completa')
    expect(plantState({ ...growing, hasGoal: false }, today)).toBe('Te espera')
    expect(plantState({ ...growing, finished: true }, today)).toBe('Ha florecido')
  })

  it('la frase es la misma todo el día y cambia al siguiente', () => {
    const at = (day: number, hour: number) => cheer(new Date(2027, 0, day, hour), today)
    expect(at(4, 23)).toBe(at(4, 10))
    expect(at(5, 1)).not.toBe(at(4, 10))
  })
})

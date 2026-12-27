import { describe, expect, it } from 'vitest'
import { DEFAULT_TRAINING } from '@/core/db/schema'
import { CATALOG } from '@/features/exercises/domain/library'
import { routineMinutes } from '@/features/routines/domain/routine'
import { GROUPS, SPLITS, TEMPLATES, combine, combinedName, splitDayExercises, suggestions, templateExercises, withReps } from './templates'

const exercises = new Map(CATALOG.map((exercise) => [exercise.id, exercise]))

describe('rutinas preparadas', () => {
  it('todas usan ejercicios que existen y hay de cuerpo completo y de cada grupo', () => {
    for (const template of TEMPLATES) {
      expect(template.exercises.filter((id) => !exercises.has(id)), template.id).toEqual([])
      expect(templateExercises(template, exercises, DEFAULT_TRAINING), template.id).toHaveLength(template.exercises.length)
    }
    for (const group of [...GROUPS, 'full']) expect(TEMPLATES.some((template) => template.group === group), group).toBe(true)
  })

  it('fija 8 o 12 repeticiones sin tocar lo que va por tiempo', () => {
    const full = TEMPLATES.find(({ id }) => id === 'full-a')
    if (!full) throw new Error('Falta la plantilla')
    const items = templateExercises(full, exercises, DEFAULT_TRAINING)
    const twelve = withReps(items, 12)
    expect(twelve.map(({ repsMin, repsMax }) => [repsMin, repsMax])).toEqual([...Array.from({ length: 5 }, () => [12, 12]), [0, 0]])
    expect(twelve.at(-1)).toEqual(items.at(-1))
    expect(withReps(items, null)).toBe(items)
  })

  it('cambia lo que no se puede hacer por algo del mismo músculo', () => {
    const template = TEMPLATES.find(({ id }) => id === 'legs-a')
    if (!template) throw new Error('Falta la plantilla')
    const items = templateExercises(template, exercises, { ...DEFAULT_TRAINING, equipment: ['dumbbell', 'bodyweight'], avoidedExercises: ['goblet-squat'] })
    const chosen = items.map(({ exerciseId }) => exercises.get(exerciseId))
    expect(items.length).toBeGreaterThanOrEqual(3)
    expect(chosen.every((exercise) => exercise && ['dumbbell', 'bodyweight'].includes(exercise.equipment))).toBe(true)
    expect(new Set(items.map(({ exerciseId }) => exerciseId)).size).toBe(items.length)
    expect(items.some(({ exerciseId }) => exerciseId === 'goblet-squat')).toBe(false)
  })

  it('combinar incluye todos los grupos y respeta la duración', () => {
    for (const a of GROUPS)
      for (const b of GROUPS) {
        if (a === b) continue
        const items = combine([a, b], exercises, DEFAULT_TRAINING)
        expect(items.length, `${a}+${b}`).toBeGreaterThanOrEqual(2)
        expect(routineMinutes(items), `${a}+${b}`).toBeLessThanOrEqual(60)
        expect(new Set(items.map(({ exerciseId }) => exerciseId)).size).toBe(items.length)
      }
    const muscles = combine(['push', 'back', 'core'], exercises, { ...DEFAULT_TRAINING, sessionMinutes: 20 }).map(
      ({ exerciseId }) => exercises.get(exerciseId)?.primaryMuscle,
    )
    expect(muscles).toEqual(['chest', 'back', 'core'])
    expect(combinedName(['push', 'arms'])).toBe('Hombro, pecho y brazos')
  })

  it('siempre hay con qué combinar un grupo y no repite los elegidos', () => {
    for (const group of GROUPS) {
      const found = suggestions([group]).map((suggestion) => suggestion.group)
      expect(found.length, group).toBeGreaterThan(0)
      expect(found).not.toContain(group)
    }
  })

  it('los repartos no repiten día ni dejan ninguno vacío', () => {
    for (const split of SPLITS) {
      expect(new Set(split.days.map(({ weekday }) => weekday)).size).toBe(split.days.length)
      for (const { plan } of split.days) expect(splitDayExercises(plan, exercises, DEFAULT_TRAINING).length).toBeGreaterThanOrEqual(3)
    }
  })
})

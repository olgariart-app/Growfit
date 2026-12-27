import { expect, it } from 'vitest'
import { DEFAULT_TRAINING } from '@/core/db/schema'
import { CATALOG } from '@/features/exercises/domain/library'
import { TEMPLATES, combine, templateExercises, type Group } from '@/features/templates/domain/templates'
import { routineColors, routineZone } from './zones'

const exercises = new Map(CATALOG.map((exercise) => [exercise.id, exercise]))

it('cada rutina preparada recibe el color de su grupo', () => {
  for (const template of TEMPLATES) {
    if (template.id === 'full-home') continue
    expect(routineZone(templateExercises(template, exercises, DEFAULT_TRAINING), exercises), template.id).toBe(template.group)
  }
})

it('en una combinación manda el músculo grande', () => {
  const zone = (...groups: Group[]) => routineZone(combine(groups, exercises, DEFAULT_TRAINING), exercises)
  expect([zone('legs', 'core'), zone('push', 'arms'), zone('back', 'arms'), zone('glutes', 'cardio')]).toEqual(['legs', 'push', 'back', 'glutes'])
})

it('dos rutinas de la misma zona no salen iguales', () => {
  const legs = TEMPLATES.filter(({ group }) => group === 'legs').map((template) => ({
    id: template.id,
    name: template.name,
    createdAt: '',
    exercises: templateExercises(template, exercises, DEFAULT_TRAINING),
  }))
  expect([...routineColors(legs, exercises).values()]).toEqual([
    { tint: 'orange', shade: 0 },
    { tint: 'orange', shade: 1 },
  ])
  const chosen = legs.map((routine, index) => (index === 1 ? { ...routine, tint: 'orange' as const } : routine))
  expect([...routineColors(chosen, exercises).values()]).toEqual([
    { tint: 'orange', shade: 1 },
    { tint: 'orange', shade: 0 },
  ])
  expect(routineZone([], exercises)).toBe('empty')
})

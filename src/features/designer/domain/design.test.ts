import { describe, expect, it } from 'vitest'
import { DEFAULT_TRAINING, type Objective } from '@/core/db/schema'
import { CATALOG } from '@/features/exercises/domain/library'
import { routineMinutes } from '@/features/routines/domain/routine'
import { designWeek, type DesignInput } from './design'

const input = (changes: Partial<DesignInput> = {}): DesignInput => ({ ...DEFAULT_TRAINING, daysPerWeek: 3, ...changes })
const byId = new Map(CATALOG.map((exercise) => [exercise.id, exercise]))

describe('diseñador', () => {
  it('respeta días, duración, material y nivel en todas las combinaciones', () => {
    const objectives: Objective[] = ['strength', 'hypertrophy', 'endurance', 'conditioning']
    for (const objective of objectives)
      for (const daysPerWeek of [1, 2, 3, 4, 5, 6])
        for (const sessionMinutes of [30, 45, 60, 90])
          for (const level of ['beginner', 'advanced'] as const) {
            const { routines, weekdays } = designWeek(
              input({ objective, daysPerWeek, sessionMinutes, level, equipment: ['dumbbell', 'cable', 'bodyweight'] }),
              CATALOG,
            )
            expect(routines).toHaveLength(daysPerWeek)
            expect(new Set(weekdays).size).toBe(daysPerWeek)
            for (const { exercises } of routines) {
              expect(exercises.length).toBeGreaterThanOrEqual(3)
              if (exercises.length > 3) expect(routineMinutes(exercises)).toBeLessThanOrEqual(sessionMinutes)
              expect(new Set(exercises.map(({ exerciseId }) => exerciseId)).size).toBe(exercises.length)
              for (const { exerciseId } of exercises) {
                const exercise = byId.get(exerciseId)
                expect(['dumbbell', 'cable', 'bodyweight']).toContain(exercise?.equipment)
                if (level === 'beginner') expect(exercise?.level).toBe('beginner')
              }
            }
          }
  })

  it('usa los preferidos y nunca los que se quieren evitar', () => {
    const { routines } = designWeek(input({ preferredExercises: ['hip-thrust'], avoidedExercises: ['leg-press', 'goblet-squat'] }), CATALOG)
    const ids = routines.flatMap(({ exercises }) => exercises.map(({ exerciseId }) => exerciseId))
    expect(ids).toContain('hip-thrust')
    expect(ids).not.toContain('leg-press')
    expect(ids).not.toContain('goblet-squat')
  })

  it('da más series a los músculos prioritarios', () => {
    const count = (design: ReturnType<typeof designWeek>) =>
      design.routines
        .flatMap(({ exercises }) => exercises)
        .filter(({ exerciseId }) => byId.get(exerciseId)?.primaryMuscle === 'glutes')
        .reduce((total, { sets }) => total + sets, 0)
    expect(count(designWeek(input({ priorityMuscles: ['glutes'] }), CATALOG))).toBeGreaterThan(count(designWeek(input(), CATALOG)))
  })

  it('avisa de los músculos que el material no permite trabajar', () => {
    expect(designWeek(input({ equipment: ['bodyweight'] }), CATALOG).missing).toContain('shoulders')
  })
})

it('el catálogo no tiene fichas repetidas ni a medias', () => {
  expect(byId.size).toBe(CATALOG.length)
  for (const { id, about, steps, mistakes, primaryMuscle, secondaryMuscles } of CATALOG) {
    expect(about && steps.length >= 2 && mistakes.length >= 2, id).toBeTruthy()
    expect(secondaryMuscles, id).not.toContain(primaryMuscle)
  }
})

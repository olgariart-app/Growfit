import { expect, it } from 'vitest'
import { challengeFor } from '@/features/challenges/domain/challenges'
import { byEffort, offeredSpecies, plantsToUnlock } from './species'

it('las especies van de más fácil a más difícil de conseguir', () => {
  const sorted = [...offeredSpecies].sort(byEffort)
  expect(sorted.map((id) => byEffort(id, 'cosmos'))).toEqual(offeredSpecies.map((_, index) => index))
  // Entre las que piden lo mismo, primero la que pide menos.
  const asked = Map.groupBy(sorted, (id) => challengeFor(id)?.fact ?? 'plants')
  for (const ids of asked.values()) {
    const targets = ids.map((id) => challengeFor(id)?.target ?? plantsToUnlock(id) ?? 0)
    expect(targets).toEqual([...targets].sort((a, b) => a - b))
  }
})

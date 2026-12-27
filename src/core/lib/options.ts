import { MUSCLE_GROUPS, type Equipment, type Level, type Objective } from '@/core/db/schema'
import { equipmentNames, levelNames, muscleNames, objectiveNames } from './labels'

export const levelOptions = (Object.keys(levelNames) as Level[]).map((value) => ({ value, label: levelNames[value] }))
export const objectiveOptions = (Object.keys(objectiveNames) as Objective[]).map((value) => ({
  value,
  label: objectiveNames[value],
}))
export const equipmentOptions = (Object.keys(equipmentNames) as Equipment[]).map((value) => ({
  value,
  label: equipmentNames[value],
}))
export const muscleOptions = MUSCLE_GROUPS.filter((muscle) => muscle !== 'cardio').map((value) => ({
  value,
  label: muscleNames[value],
}))

import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db, type GrowfitDatabase } from '@/core/db/database'
import type { Exercise } from '@/core/db/schema'
import { CATALOG } from './domain/library'

export type ExerciseMap = Map<string, Exercise>

export async function readExercises(database: GrowfitDatabase = db): Promise<ExerciseMap> {
  const own = await database.exercises.toArray()
  return new Map([...own, ...CATALOG].map((exercise) => [exercise.id, exercise]))
}

/** Catálogo y ejercicios propios. `undefined` mientras se leen los propios. */
export function useExercises(): { list: Exercise[]; map: ExerciseMap } | undefined {
  const map = useLiveQuery(() => readExercises(), [])
  return useMemo(() => map && { map, list: [...map.values()] }, [map])
}

export const useExerciseNote = (id: string) =>
  useLiveQuery(async () => (await db.exerciseNotes.get(id))?.note ?? '', [id])

export async function saveExerciseNote(id: string, note: string) {
  const text = note.trim()
  await (text ? db.exerciseNotes.put({ id, note: text }) : db.exerciseNotes.delete(id))
}

export const saveOwnExercise = (exercise: Exercise) => db.exercises.put(exercise)

/** Sale también de las rutinas. El historial no cambia: cada sesión guarda su propia copia. */
export async function deleteOwnExercise(id: string, database: GrowfitDatabase = db) {
  await database.transaction('rw', database.exercises, database.exerciseNotes, database.routines, async () => {
    await database.exercises.delete(id)
    await database.exerciseNotes.delete(id)
    await database.routines.toCollection().modify((routine) => {
      routine.exercises = routine.exercises.filter((item) => item.exerciseId !== id)
    })
  })
}

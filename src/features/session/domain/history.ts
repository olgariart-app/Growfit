import type { Session, SessionExercise, SetRecord } from '@/core/db/schema'

/** Solo estas cuentan: las de calentamiento y las que quedaron sin marcar no entran en ninguna cifra. */
export const effectiveSets = (exercise: Pick<SessionExercise, 'sets'>): SetRecord[] =>
  exercise.sets.filter((set) => set.done && set.kind === 'normal')

export interface PastExercise {
  day: string
  startedAt: string
  exercise: SessionExercise
}

/** Veces anteriores que se hizo un ejercicio, de la más reciente a la más antigua. Manda la fecha de la sesión, no cuándo se apuntó. */
export function exerciseHistory(sessions: Session[], exerciseId: string, before?: Pick<Session, 'id' | 'startedAt'>): PastExercise[] {
  return sessions
    .filter(
      (session) =>
        session.finishedAt && session.id !== before?.id && (!before || session.startedAt < before.startedAt),
    )
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .flatMap((session) =>
      session.exercises
        .filter((exercise) => exercise.exerciseId === exerciseId && effectiveSets(exercise).length > 0)
        .map((exercise) => ({ day: session.day, startedAt: session.startedAt, exercise })),
    )
}

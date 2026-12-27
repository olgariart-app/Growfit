import type { Routine, Session } from '@/core/db/schema'
import { addDays, toDayKey } from '@/core/lib/dates'
import { routineOn, type Plan } from '@/features/routines/domain/calendar'

export interface PendingActivity {
  day: string
  routine: Routine
}

/** Ayer también se pregunta: una actividad suele acabar tarde. Más atrás, se apunta desde el calendario de Entrenar. */
const DAYS_BACK = 1

/** Se da por apuntada tanto desde su tarjeta como desde cualquier otro sitio. */
export const isLogged = (sessions: Session[], day: string, { id, activity }: Routine) =>
  sessions.some(
    (session) =>
      session.finishedAt !== undefined &&
      session.day === day &&
      (session.routineId === id || (activity !== undefined && activity.kind !== 'other' && session.activity?.kind === activity.kind)),
  )

/**
 * Actividades planificadas que aún no tienen respuesta, de la más antigua a la de hoy. Las rutinas de gimnasio no
 * entran: esas se registran serie a serie.
 */
export function pendingActivities(plan: Plan, routines: Routine[], sessions: Session[], now: Date): PendingActivity[] {
  const pending: PendingActivity[] = []
  for (let back = DAYS_BACK; back >= 0; back--) {
    const date = addDays(now, -back)
    const day = toDayKey(date)
    const routine = routineOn(date, plan, routines)
    // Antes de crearla no se podía hacer.
    if (!routine?.activity || day < toDayKey(new Date(routine.createdAt)) || isLogged(sessions, day, routine)) continue
    pending.push({ day, routine })
  }
  return pending
}

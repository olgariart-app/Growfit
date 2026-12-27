import { useNavigate } from 'react-router'
import type { Routine } from '@/core/db/schema'
import { toast } from '@/design'
import { startSession } from './data'

/** Empieza la rutina (o una sesión libre con `null`) y abre la pantalla de registro. */
export function useStartSession() {
  const navigate = useNavigate()
  return async (routine: Routine | null) => {
    // Una actividad no se registra serie a serie: se apunta al terminar.
    if (routine?.activity) return navigate(`/entrenamientos/rutina/${routine.id}?apuntar`)
    try {
      const session = await startSession(routine)
      navigate('/entrenamientos/sesion')
      if (session.routineId !== routine?.id) toast.success(`Tenías a medias ${session.title}`)
    } catch {
      toast.error('No se ha podido empezar la sesión.')
    }
  }
}

import { useRef, useState } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router'
import type { Routine } from '@/core/db/schema'
import { toast } from '@/design'
import { addRoutine, saveRoutine, updateRoutine, usePlan, type RoutineDraft } from './data'

export type RoutineEditor = ReturnType<typeof useRoutineEditor>

const sorted = (weekdays: number[]) => [...weekdays].sort((a, b) => a - b)

/** La ventana trabaja sobre un borrador: nada se guarda hasta aceptarlo. Una rutina nueva (`isNew`) ni siquiera existe todavía. */
export function useRoutineEditor(saved: Routine, isNew = false) {
  const navigate = useNavigate()
  const first = useLocation().key === 'default'
  const schedule = usePlan()?.schedule
  const [edits, setEdits] = useState<Partial<RoutineDraft>>({})
  // Al guardar, descartar o eliminar ya no hay nada que preguntar.
  const leaving = useRef(false)

  const current: RoutineDraft = {
    name: saved.name,
    exercises: saved.exercises,
    tint: saved.tint,
    activity: saved.activity,
    weekdays: sorted(schedule?.filter(({ routineId }) => routineId === saved.id).map(({ weekday }) => weekday) ?? []),
  }
  const draft = { ...current, ...edits }
  const dirty = JSON.stringify(draft) !== JSON.stringify(current)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => (isNew || dirty) && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  )

  const save = async () => {
    try {
      if (isNew) await addRoutine(saved, draft)
      else if (dirty) await saveRoutine(saved.id, draft)
      leaving.current = true
      return true
    } catch {
      toast.error(isNew ? 'No se ha podido guardar la rutina.' : 'No se han podido guardar los cambios.')
      return false
    }
  }

  const { weekdays, ...changes } = draft
  return {
    isNew,
    /** La rutina tal como quedará. */
    routine: { ...saved, ...changes },
    weekdays,
    change: (next: (draft: RoutineDraft) => Partial<RoutineDraft>) =>
      setEdits((before) => ({ ...before, ...next({ ...current, ...before }) })),
    /** El nombre se guarda al aceptarlo, sin esperar al resto de cambios. */
    rename: {
      change: (name: string) => setEdits((before) => ({ ...before, name })),
      accept: (name: string) => {
        if (isNew || name === saved.name) return
        void updateRoutine(saved.id, () => ({ name })).then(
          () => toast.success('Nombre guardado'),
          () => toast.error('No se ha podido guardar el nombre.'),
        )
      },
    },
    toggleDay: (weekday: number) =>
      setEdits((before) => {
        const days = before.weekdays ?? current.weekdays
        return { ...before, weekdays: sorted(days.includes(weekday) ? days.filter((day) => day !== weekday) : [...days, weekday]) }
      }),
    dirty,
    /** Guarda sin salir. Una rutina nueva se guarda entera al aceptarla. */
    keep: async () => {
      if (isNew || !dirty) return true
      try {
        await saveRoutine(saved.id, draft)
        return true
      } catch {
        toast.error('No se han podido guardar los cambios.')
        return false
      }
    },
    /** Se va sin preguntar: la rutina se ha eliminado. */
    leave: () => {
      leaving.current = true
      void navigate('/entrenamientos', { replace: true })
    },
    accept: async () => {
      if (!(await save())) return
      if (isNew) toast.success('Rutina guardada')
      else if (dirty) toast.success('Cambios guardados')
      void (first ? navigate('/entrenamientos', { replace: true }) : navigate(-1))
    },
    /** Alguien intenta salir con cambios sin guardar. */
    asking: blocker.state === 'blocked',
    stay: () => blocker.reset?.(),
    discardAndGo: () => {
      leaving.current = true
      blocker.proceed?.()
    },
    saveAndGo: async () => {
      if (await save()) blocker.proceed?.()
      else blocker.reset?.()
    },
  }
}

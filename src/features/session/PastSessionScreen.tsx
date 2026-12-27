import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import type { Exercise, Routine, Session, TrainingProfile, WeightUnit } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { formatDayInText, fromDayKey, toDayKey } from '@/core/lib/dates'
import { Button, Screen, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { useRoutines } from '@/features/routines/data'
import { routineMinutes } from '@/features/routines/domain/routine'
import { addPastSession, useSessions } from './data'
import { buildPastSession, sessionSets } from './domain/session'
import { SessionEditor } from './ui/SessionEditor'

interface DraftProps {
  day: string
  routine: Routine | null
  exercises: Map<string, Exercise>
  sessions: Session[]
  profile: TrainingProfile
  unit: WeightUnit
}

function Draft({ day, routine, exercises, sessions, profile, unit }: DraftProps) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  // No se guarda nada hasta confirmarlo: lo que sale escrito es una propuesta, no un registro.
  const [draft, setDraft] = useState(() => {
    const minutes = routine ? routineMinutes(routine.exercises) : profile.sessionMinutes
    return buildPastSession(routine, day, minutes, exercises, sessions, profile, unit, new Date())
  })

  const save = async () => {
    setSaving(true)
    try {
      await addPastSession(draft)
      navigate(`/entrenamientos/sesiones/${draft.id}`, { replace: true, state: { finished: true } })
    } catch {
      setSaving(false)
      toast.error('No se ha podido guardar la sesión.')
    }
  }

  return (
    <Screen
      title={draft.title}
      eyebrow={`Apuntar ${formatDayInText(fromDayKey(draft.day))}`}
      subtitle={
        draft.exercises.length > 0
          ? 'Sale escrito lo último que hiciste. Corrige lo que fuera distinto y desmarca lo que no hiciste.'
          : 'Añade los ejercicios que hiciste.'
      }
      back="/entrenamientos"
      footer={
        <Button block disabled={saving || sessionSets(draft) === 0} onClick={() => void save()}>
          Guardar sesión
        </Button>
      }
    >
      <SessionEditor
        session={draft}
        unit={unit}
        onChange={(change) => setDraft((current) => ({ ...current, ...change(current) }))}
      />
    </Screen>
  )
}

/** Un entreno que no se apuntó en su día. `?rutina=` elige cuál; sin ella, se empieza de cero. */
export function PastSessionScreen() {
  const { day = '' } = useParams()
  const routineId = useSearchParams()[0].get('rutina')
  const routines = useRoutines()
  const exercises = useExercises()
  const sessions = useSessions()
  const profile = useTraining()
  const unit = usePreferences()?.weightUnit
  if (!routines || !exercises || !sessions || !profile || !unit) {
    return (
      <Screen title="Apuntar" back="/entrenamientos">
        {null}
      </Screen>
    )
  }
  const today = toDayKey(new Date())
  return (
    <Draft
      day={/^\d{4}-\d{2}-\d{2}$/.test(day) && day <= today ? day : today}
      routine={routines.find(({ id }) => id === routineId) ?? null}
      exercises={exercises.map}
      sessions={sessions}
      profile={profile}
      unit={unit}
    />
  )
}

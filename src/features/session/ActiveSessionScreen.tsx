import { Plus, Trash } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import type { Exercise, Session, SessionExercise, SetRecord } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { formatClock } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { useNow } from '@/core/lib/useNow'
import { Button, ConfirmDialog, IconButton, Screen, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { alternatives } from '@/features/exercises/domain/library'
import { ExercisePicker } from '@/features/exercises/ui/ExercisePicker'
import { newRoutineExercise } from '@/features/routines/domain/routine'
import { deleteSession, finishSession, putExercise, updateExercise, updateSession, useActiveSession, useSessions } from './data'
import { exerciseHistory } from './domain/history'
import { pendingSets, sessionSets } from './domain/session'
import { EntrySheet } from './ui/EntrySheet'
import { ExerciseEntry, isDone } from './ui/ExerciseEntry'
import { RestBar } from './ui/RestBar'
import { unlockSound } from './ui/restSound'
import { useWakeLock } from './ui/useWakeLock'
import css from './ui/Session.module.css'

const failed = () => toast.error('No se ha podido guardar. Vuelve a intentarlo.')
const MAX_WARMUP_REST = 60

function Elapsed({ since }: { since: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <span className={css.elapsed}>{formatClock((now - Date.parse(since)) / 1000)}</span>
}

type Dialog = 'finish' | 'discard' | null

function Workout({ session }: { session: Session }) {
  const navigate = useNavigate()
  const now = useNow()
  const exercises = useExercises()
  const sessions = useSessions()
  const profile = useTraining()
  const unit = usePreferences()?.weightUnit
  const [openId, setOpenId] = useState<string | null>(null)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [picking, setPicking] = useState<{ replace?: SessionExercise } | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  useWakeLock()

  const histories = useMemo(
    () => new Map(session.exercises.map((entry) => [entry.id, exerciseHistory(sessions ?? [], entry.exerciseId, session)])),
    [session, sessions],
  )

  if (!exercises || !sessions || !profile || !unit) return null

  // Sin elegir ninguno, se abre el primero que quede por terminar.
  const current = session.exercises.find(({ id }) => id === openId) ?? session.exercises.find((entry) => !isDone(entry))
  const details = session.exercises.find(({ id }) => id === detailsId)
  const pending = pendingSets(session)
  const done = sessionSets(session)

  const changeEntry = (entryId: string, change: (entry: SessionExercise) => Partial<SessionExercise>) =>
    void updateExercise(session.id, entryId, change).catch(failed)

  const toggle = (entry: SessionExercise, index: number, isNowDone: boolean) => {
    unlockSound()
    const kind = entry.sets[index]?.kind
    const seconds = entry.plan?.restSeconds ?? 0
    const rest = kind === 'warmup' ? Math.min(seconds, MAX_WARMUP_REST) : seconds
    // Al marcar la última serie de toda la sesión no hay nada para lo que descansar.
    const last = pending === 1 && kind === 'normal'
    const time = new Date()
    setOpenId(entry.id)
    void updateSession(session.id, ({ exercises: entries }) => ({
      exercises: entries.map((other) =>
        other.id !== entry.id
          ? other
          : {
              ...other,
              sets: other.sets.map((set, i): SetRecord =>
                i === index ? { ...set, done: isNowDone, doneAt: isNowDone ? time.toISOString() : undefined } : set,
              ),
            },
      ),
      rest:
        isNowDone && rest > 0 && !last
          ? { endsAt: new Date(time.getTime() + rest * 1000).toISOString(), seconds: rest }
          : undefined,
    })).catch(failed)
  }

  const next = (entry: SessionExercise) => {
    const index = session.exercises.indexOf(entry)
    const following = [...session.exercises.slice(index + 1), ...session.exercises.slice(0, index)].find((other) => !isDone(other))
    setOpenId(following?.id ?? null)
  }

  const pick = async (exercise: Exercise) => {
    const replaced = picking?.replace
    const base = newRoutineExercise(exercise, profile.objective, profile.level)
    try {
      setOpenId(await putExercise(session.id, exercise, base, replaced?.id))
    } catch {
      failed()
    }
  }

  const finish = async () => {
    try {
      await finishSession(session.id)
      navigate(`/entrenamientos/sesiones/${session.id}`, { replace: true, state: { finished: true } })
    } catch {
      failed()
    }
  }

  const discard = async () => {
    try {
      await deleteSession(session.id)
      navigate('/entrenamientos', { replace: true })
    } catch {
      failed()
    }
  }

  return (
    <>
      <Screen
        title={session.title}
        subtitle={<Elapsed since={session.startedAt} />}
        back="/entrenamientos"
        action={
          <IconButton label="Descartar la sesión" onClick={() => setDialog('discard')}>
            <Trash size={20} />
          </IconButton>
        }
      >
        {session.exercises.length === 0 && <p className={css.soft}>Añade el primer ejercicio y apunta tus series.</p>}
        <div className={css.list}>
          {session.exercises.map((entry) => (
            <ExerciseEntry
              key={entry.id}
              entry={entry}
              exercise={exercises.map.get(entry.exerciseId)}
              history={histories.get(entry.id) ?? []}
              profile={profile}
              unit={unit}
              now={now}
              open={entry === current}
              isLast={session.exercises.every((other) => other === entry || isDone(other))}
              onOpen={() => setOpenId(entry.id)}
              onDetails={() => setDetailsId(entry.id)}
              onNext={() => next(entry)}
              onChangeSets={(change) => changeEntry(entry.id, ({ sets }) => ({ sets: change(sets) }))}
              onToggle={(index, isNowDone) => toggle(entry, index, isNowDone)}
              onEffort={(reps) => changeEntry(entry.id, () => ({ repsInReserve: reps ?? undefined }))}
            />
          ))}
        </div>
        <div className={css.end}>
          <Button variant="secondary" block icon={<Plus size={20} weight="bold" />} onClick={() => setPicking({})}>
            Añadir ejercicio
          </Button>
          <Button
            block
            disabled={done === 0}
            onClick={() => (pending > 0 ? setDialog('finish') : void finish())}
          >
            Terminar entrenamiento
          </Button>
        </div>
      </Screen>

      <RestBar
        rest={session.rest}
        sound={profile.restSound}
        onAdjust={(seconds) =>
          void updateSession(session.id, ({ rest }) => ({
            rest: rest && {
              endsAt: new Date(Date.parse(rest.endsAt) + seconds * 1000).toISOString(),
              seconds: Math.max(1, rest.seconds + seconds),
            },
          })).catch(failed)
        }
        onClose={() => void updateSession(session.id, () => ({ rest: undefined })).catch(failed)}
      />

      <EntrySheet
        entry={details}
        exercise={exercises.map.get(details?.exerciseId ?? '')}
        onComment={(entryId, comment) => changeEntry(entryId, () => ({ comment: comment || undefined }))}
        onSwap={() => {
          setPicking({ replace: details })
          setDetailsId(null)
        }}
        onRemove={() => {
          const removed = detailsId
          setDetailsId(null)
          void updateSession(session.id, ({ exercises: entries }) => ({
            exercises: entries.filter(({ id }) => id !== removed),
          })).catch(failed)
        }}
        onClose={() => setDetailsId(null)}
      />
      <SwapPicker
        picking={picking}
        exercises={exercises}
        profile={profile}
        inSession={session.exercises.map(({ exerciseId }) => exerciseId)}
        onPick={(exercise) => void pick(exercise)}
        onClose={() => setPicking(null)}
      />

      <ConfirmDialog
        open={dialog === 'finish'}
        title="¿Terminar ya?"
        message={<p>{pending === 1 ? 'Queda 1 serie sin marcar' : `Quedan ${plural(pending, 'serie', 'series')} sin marcar`}. No contarán.</p>}
        confirmLabel="Terminar"
        onConfirm={() => void finish()}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'discard'}
        title="¿Descartar esta sesión?"
        message={<p>{done > 0 ? `Se borrarán las ${done} series que has apuntado.` : 'Aún no has apuntado ninguna serie.'}</p>}
        confirmLabel="Descartar"
        danger
        onConfirm={() => void discard()}
        onCancel={() => setDialog(null)}
      />
    </>
  )
}

interface SwapPickerProps {
  picking: { replace?: SessionExercise } | null
  exercises: NonNullable<ReturnType<typeof useExercises>>
  profile: NonNullable<ReturnType<typeof useTraining>>
  inSession: string[]
  onPick: (exercise: Exercise) => void
  onClose: () => void
}

/** Para cambiar un ejercicio solo ofrece los del mismo músculo, con los más parecidos primero. */
function SwapPicker({ picking, exercises, profile, inSession, onPick, onClose }: SwapPickerProps) {
  const replaced = exercises.map.get(picking?.replace?.exerciseId ?? '')
  const choices =
    replaced &&
    alternatives(replaced, exercises.list, {
      equipment: profile.equipment,
      avoided: profile.avoidedExercises,
      exclude: inSession,
    })
  return (
    <ExercisePicker
      open={picking !== null}
      title={picking?.replace ? 'Cambiar por' : 'Añadir ejercicio'}
      choices={choices}
      onPick={onPick}
      onClose={onClose}
    />
  )
}

export function ActiveSessionScreen() {
  const session = useActiveSession()
  if (session) return <Workout key={session.id} session={session} />
  return (
    <Screen title="Sesión" back="/entrenamientos">
      {session === null && <p className={css.soft}>No hay ninguna sesión en curso.</p>}
    </Screen>
  )
}

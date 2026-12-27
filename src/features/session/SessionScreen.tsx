import { PencilSimple, Trash, Trophy } from '@phosphor-icons/react'
import { useState } from 'react'
import { useLocation, useParams, useNavigate } from 'react-router'
import type { Session, SetRecord, WeightUnit } from '@/core/db/schema'
import { usePreferences } from '@/core/db/settings'
import { formatDayInText, fromDayKey } from '@/core/lib/dates'
import { decimal, formatVolume, plural, splitDuration, whole } from '@/core/lib/labels'
import { formatSets } from '@/core/lib/sets'
import { useNow } from '@/core/lib/useNow'
import { Button, ConfirmDialog, IconButton, Screen, Stepper, TextArea, toast } from '@/design'
import { updateActivity } from '@/features/activities/data'
import { ActivityLogSheet } from '@/features/activities/ui/ActivityLogSheet'
import { ActivitySummary } from '@/features/activities/ui/ActivitySummary'
import { useExercises, type ExerciseMap } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { useGoals, usePauses } from '@/features/goals/data'
import { weekProgress } from '@/features/goals/domain/goals'
import { deleteSession, updateExercise, updateSession, useSession, useSessions } from './data'
import { effectiveSets } from './domain/history'
import { previousOfRoutine, sessionMinutes, sessionRecords, sessionSets, sessionVolume } from './domain/session'
import { SetTable } from './ui/SetTable'
import { recordText } from './ui/recordText'
import css from './ui/Session.module.css'

const failed = () => toast.error('No se ha podido guardar el cambio.')

const signed = (value: number, text: string) => (value === 0 ? 'igual' : `${value > 0 ? '+' : '−'}${text}`)

function Figures({ session, unit }: { session: Session; unit: WeightUnit }) {
  const [time, timeUnit] = splitDuration(sessionMinutes(session))
  const trained = session.exercises.filter((entry) => effectiveSets(entry).length > 0).length
  return (
    <dl className={css.figures}>
      <div>
        <dt>Duración</dt>
        <dd>
          {time} <small>{timeUnit}</small>
        </dd>
      </div>
      <div>
        <dt>Ejercicios</dt>
        <dd>{trained}</dd>
      </div>
      <div>
        <dt>Series</dt>
        <dd>{sessionSets(session)}</dd>
      </div>
      <div>
        <dt>Volumen</dt>
        <dd>
          {formatVolume(sessionVolume(session), unit)} <small>{unit}</small>
        </dd>
      </div>
    </dl>
  )
}

function Comparison({ session, previous, unit }: { session: Session; previous: Session; unit: WeightUnit }) {
  const volume = sessionVolume(session) - sessionVolume(previous)
  const sets = sessionSets(session) - sessionSets(previous)
  const minutes = sessionMinutes(session) - sessionMinutes(previous)
  return (
    <section className={css.section}>
      <h2>Frente a la última vez</h2>
      <p className={css.soft}>La anterior fue el {formatDayInText(fromDayKey(previous.day))}.</p>
      <div>
        <p className={css.field}>
          Volumen <strong>{signed(volume, `${formatVolume(Math.abs(volume), unit)} ${unit}`)}</strong>
        </p>
        <p className={css.field}>
          Series <strong>{signed(sets, whole.format(Math.abs(sets)))}</strong>
        </p>
        <p className={css.field}>
          Duración <strong>{signed(minutes, `${decimal.format(Math.abs(minutes))} min`)}</strong>
        </p>
      </div>
    </section>
  )
}

function WeekNote({ session }: { session: Session }) {
  const now = useNow()
  const weekStart = usePreferences()?.weekStart
  const sessions = useSessions()
  const goals = useGoals()
  const pauses = usePauses()
  if (!weekStart || !sessions || !goals || !pauses) return null
  const week = weekProgress(now, weekStart, { sessions, goals, pauses })
  const text = week.goal
    ? week.done >= week.goal
      ? `Llevas ${week.done} de ${week.goal} sesiones. Objetivo de la semana cumplido.`
      : `Llevas ${week.done} de ${week.goal} sesiones esta semana.`
    : `Llevas ${plural(week.done, 'sesión', 'sesiones')} esta semana.`
  return <p>{`Sesión de ${session.title} guardada. ${text}`}</p>
}

function ReadOnly({ session, exercises, unit }: { session: Session; exercises: ExerciseMap; unit: WeightUnit }) {
  const trained = session.exercises.filter((entry) => effectiveSets(entry).length > 0)
  return (
    <section className={css.section}>
      <h2>Ejercicios</h2>
      <div>
        {trained.map((entry) => (
          <div key={entry.id} className={css.summaryItem}>
            <ExerciseThumb exercise={exercises.get(entry.exerciseId)} size={52} />
            <div>
              <strong>{entry.name}</strong>
              <span>{formatSets(effectiveSets(entry), entry.measure, unit)}</span>
              {entry.comment && <span>{entry.comment}</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Editor({ session, unit }: { session: Session; unit: WeightUnit }) {
  const setSets = (entryId: string, change: (sets: SetRecord[]) => SetRecord[]) =>
    void updateExercise(session.id, entryId, ({ sets }) => ({ sets: change(sets) })).catch(failed)

  return (
    <div className={css.section}>
      <div className={css.field}>
        Duración
        <Stepper
          label="minutos"
          unit="min"
          step={5}
          min={1}
          max={600}
          value={sessionMinutes(session)}
          onChange={(minutes) =>
            void updateSession(session.id, ({ startedAt }) => ({
              finishedAt: new Date(Date.parse(startedAt) + minutes * 60_000).toISOString(),
            })).catch(failed)
          }
        />
      </div>
      {session.exercises.map((entry) => (
        <div key={entry.id} className={css.editItem}>
          <div className={css.editHeader}>
            <h2>{entry.name}</h2>
            <IconButton
              label={`Quitar ${entry.name}`}
              onClick={() =>
                void updateSession(session.id, ({ exercises }) => ({
                  exercises: exercises.filter(({ id }) => id !== entry.id),
                })).catch(failed)
              }
            >
              <Trash size={18} />
            </IconButton>
          </div>
          <SetTable
            entry={entry}
            unit={unit}
            onChangeSets={(change) => setSets(entry.id, change)}
            onToggle={(index, done) =>
              setSets(entry.id, (sets) => sets.map((set, i) => (i === index ? { ...set, done } : set)))
            }
          />
          <TextArea
            label="Comentario"
            rows={2}
            maxLength={300}
            defaultValue={entry.comment ?? ''}
            onBlur={(event) => {
              const comment = event.target.value.trim() || undefined
              void updateExercise(session.id, entry.id, () => ({ comment })).catch(failed)
            }}
          />
        </div>
      ))}
    </div>
  )
}

export function SessionScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const justFinished = (useLocation().state as { finished?: boolean } | null)?.finished === true
  const session = useSession(id)
  const sessions = useSessions()
  const exercises = useExercises()
  const unit = usePreferences()?.weightUnit
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (!session || !sessions || !exercises || !unit) {
    return (
      <Screen title="Sesión" back="/">
        {session === null && <p className={css.soft}>Esta sesión ya no existe.</p>}
      </Screen>
    )
  }

  const previous = previousOfRoutine(session, sessions)
  const records = sessionRecords(session, sessions)
  const remove = async () => {
    try {
      await deleteSession(id)
      setDeleting(false)
      navigate(-1)
    } catch {
      failed()
    }
  }

  return (
    <Screen
      title={justFinished ? 'Buen trabajo' : session.title}
      subtitle={justFinished ? undefined : formatDayInText(fromDayKey(session.day))}
      back="/"
      action={
        !editing && (
          <IconButton label="Editar sesión" onClick={() => setEditing(true)}>
            <PencilSimple size={20} weight="bold" />
          </IconButton>
        )
      }
      footer={
        editing && !session.activity ? (
          <Button block onClick={() => setEditing(false)}>
            Listo
          </Button>
        ) : undefined
      }
    >
      {justFinished && !editing && <WeekNote session={session} />}
      {session.activity ? <ActivitySummary session={session} activity={session.activity} /> : <Figures session={session} unit={unit} />}
      {session.activity ? (
        <>
          <Button variant="secondary" icon={<Trash size={20} />} onClick={() => setDeleting(true)}>
            Borrar sesión
          </Button>
          <ActivityLogSheet
            open={editing}
            title={`Editar ${session.title}`}
            kind={session.activity.kind}
            initial={{
              day: session.day,
              minutes: sessionMinutes(session),
              meters: session.activity.meters ?? 0,
              ascent: session.activity.ascent ?? 0,
              note: session.activity.note ?? '',
            }}
            submitLabel="Guardar cambios"
            onSave={(entry) => void updateActivity(session.id, entry).then(() => setEditing(false), failed)}
            onClose={() => setEditing(false)}
          />
        </>
      ) : editing ? (
        <>
          <Editor session={session} unit={unit} />
          <Button variant="secondary" icon={<Trash size={20} />} onClick={() => setDeleting(true)}>
            Borrar sesión
          </Button>
        </>
      ) : (
        <>
          {records.length > 0 && (
            <section className={css.section}>
              <h2>{records.length === 1 ? 'Récord personal' : 'Récords personales'}</h2>
              <ul className={css.records}>
                {records.map((record) => (
                  <li key={record.exerciseId}>
                    <Trophy size={28} weight="fill" aria-hidden="true" />
                    <span>
                      <strong>{record.name}</strong>
                      <small>{recordText(record, unit)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {previous && <Comparison session={session} previous={previous} unit={unit} />}
          <ReadOnly session={session} exercises={exercises.map} unit={unit} />
        </>
      )}
      <ConfirmDialog
        open={deleting}
        title="¿Borrar esta sesión?"
        message={<p>Desaparecerá de tu progreso. No se puede deshacer.</p>}
        confirmLabel="Borrar"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(false)}
      />
    </Screen>
  )
}

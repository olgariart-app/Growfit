import { CheckCircle, Plus, Trash } from '@phosphor-icons/react'
import type { Exercise, Session, SessionExercise } from '@/core/db/schema'
import { formatClock } from '@/core/lib/dates'
import { Button, Sheet } from '@/design'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { isDone, sessionSets } from '../domain/session'
import { isWeighted, targetReps } from '../domain/suggest'
import css from './Session.module.css'

const planText = (entry: SessionExercise) => {
  const { plan } = entry
  if (!plan) return ''
  const target = plan.seconds ? formatClock(plan.seconds) : targetReps(plan, isWeighted(entry))
  return `${plan.sets} × ${target}`
}

interface OverviewSheetProps {
  open: boolean
  session: Session
  exercises: Map<string, Exercise>
  onOpen: (entryId: string) => void
  onAdd: () => void
  onFinish: () => void
  onDiscard: () => void
  onClose: () => void
}

/** Toda la sesión de un vistazo, para saltar a otro ejercicio, añadir o terminar. */
export function OverviewSheet({ open, session, exercises, onOpen, onAdd, onFinish, onDiscard, onClose }: OverviewSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={session.title}>
      <div className={css.list}>
        {session.exercises.map((entry) => {
          const normal = entry.sets.filter(({ kind }) => kind === 'normal')
          const done = normal.filter((set) => set.done).length
          return (
            <button key={entry.id} type="button" className={css.closed} onClick={() => onOpen(entry.id)}>
              <ExerciseThumb exercise={exercises.get(entry.exerciseId)} size={48} />
              <span className={css.entryText}>
                <strong>{entry.name}</strong>
                <span>{done > 0 ? `${done} de ${normal.length} series` : planText(entry)}</span>
              </span>
              {isDone(entry) && <CheckCircle size={26} weight="fill" className={css.complete} aria-label="Completado" />}
            </button>
          )
        })}
      </div>
      <Button variant="secondary" block icon={<Plus size={20} weight="bold" />} onClick={onAdd}>
        Añadir ejercicio
      </Button>
      <Button block disabled={sessionSets(session) === 0} onClick={onFinish}>
        Terminar entrenamiento
      </Button>
      <Button variant="secondary" block icon={<Trash size={20} />} onClick={onDiscard}>
        Descartar la sesión
      </Button>
    </Sheet>
  )
}

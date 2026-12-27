import { PencilSimple, Play } from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'
import type { Exercise, Session } from '@/core/db/schema'
import { addDays, formatDayInText, toDayKey } from '@/core/lib/dates'
import { joinMuscles, plural } from '@/core/lib/labels'
import { Button, Surface } from '@/design'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { usePlan, useRoutines } from '@/features/routines/data'
import { nextWorkout } from '@/features/routines/domain/calendar'
import { routineMinutes, routineMuscles } from '@/features/routines/domain/routine'
import { sessionSets } from '../domain/session'
import { useStartSession } from '../useStartSession'
import css from './WorkoutCard.module.css'

const MAX_THUMBS = 4

interface WorkoutCardProps {
  now: Date
  active: Session | null
  sessions: Session[]
  exercises: Map<string, Exercise>
}

/** Lo siguiente que toca: continuar la sesión abierta, la rutina de hoy o la próxima. */
export function WorkoutCard({ now, active, sessions, exercises }: WorkoutCardProps) {
  const navigate = useNavigate()
  const routines = useRoutines()
  const plan = usePlan()
  const start = useStartSession()
  if (!routines || !plan) return null

  if (active) {
    return (
      <Surface className={css.card}>
        <p className={css.when}>Sesión en curso</p>
        <h2>{active.title}</h2>
        <p className={css.soft}>{plural(sessionSets(active), 'serie hecha', 'series hechas')}. Todo está guardado.</p>
        <Button block icon={<Play size={18} weight="fill" />} onClick={() => navigate('/entrenamientos/sesion')}>
          Continuar
        </Button>
      </Surface>
    )
  }

  const next = nextWorkout(plan, routines, sessions, now)
  if (!next) {
    return (
      <Surface className={css.card}>
        <h2>{routines.length > 0 ? 'Elige qué días entrenas' : 'Prepara tu primera rutina'}</h2>
        <p className={css.soft}>
          {routines.length > 0
            ? 'Ponlas en el calendario de Entrenar y aquí verás siempre la que toca.'
            : 'Responde unas preguntas y el diseñador te propone un plan que podrás cambiar.'}
        </p>
        <Button block onClick={() => navigate(routines.length > 0 ? '/entrenamientos' : '/entrenamientos/disenador')}>
          {routines.length > 0 ? 'Abrir el calendario' : 'Diseñar mi plan'}
        </Button>
      </Surface>
    )
  }

  const { routine, date } = next
  const key = toDayKey(date)
  const today = key === toDayKey(now)
  const when = today ? 'Hoy' : key === toDayKey(addDays(now, 1)) ? 'Mañana' : formatDayInText(date)
  const { primary } = routineMuscles(routine.exercises, exercises)
  const empty = routine.exercises.length === 0

  return (
    <Surface className={css.card}>
      <Link to={`/entrenamientos/rutina/${routine.id}`} className={css.routine}>
        <span className={css.top}>
          <span className={css.when}>{when}</span>
          <span className={css.edit}>
            <PencilSimple size={16} weight="bold" aria-hidden="true" />
            Editar
          </span>
        </span>
        <h2>{routine.name}</h2>
        {empty ? (
          <p className={css.soft}>Esta rutina aún no tiene ejercicios.</p>
        ) : (
          <>
            <p className={css.soft}>
              {routineMinutes(routine.exercises)} min aprox. {joinMuscles(primary.slice(0, 3))}
            </p>
            <div className={css.thumbs} aria-hidden="true">
              {routine.exercises.slice(0, MAX_THUMBS).map((item) => (
                <ExerciseThumb key={item.id} exercise={exercises.get(item.exerciseId)} size={64} />
              ))}
              {routine.exercises.length > MAX_THUMBS && <span>+{routine.exercises.length - MAX_THUMBS}</span>}
            </div>
          </>
        )}
      </Link>
      {empty ? (
        <Button block onClick={() => navigate(`/entrenamientos/rutina/${routine.id}`)}>
          Añadir ejercicios
        </Button>
      ) : (
        <Button
          block
          variant={today ? 'primary' : 'secondary'}
          icon={<Play size={18} weight="fill" />}
          onClick={() => void start(routine)}
        >
          {today ? 'Empezar' : 'Empezar ahora'}
        </Button>
      )}
    </Surface>
  )
}

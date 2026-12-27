import { PencilSimple, Play } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Exercise, Session } from '@/core/db/schema'
import { joinMuscles, plural } from '@/core/lib/labels'
import { Button } from '@/design'
import { activities, planText } from '@/features/activities/domain/activities'
import type { PlannedWorkout } from '@/features/routines/domain/calendar'
import { routineMinutes, routineMuscles } from '@/features/routines/domain/routine'
import { sessionSets } from '@/features/session/domain/session'
import { useStartSession } from '@/features/session/useStartSession'
import css from './HomeScreen.module.css'

interface TodayCardProps {
  active: Session | null
  next: PlannedWorkout | null
  /** «Rutina de hoy» */
  when: string
  isToday: boolean
  hasRoutines: boolean
  exercises: Map<string, Exercise>
}

const MUSCLES = 3

interface CardProps {
  label: string
  title: string
  detail: ReactNode
  /** Al tocar la tarjeta fuera del botón se abre la rutina para editarla. */
  edit?: string
  action: ReactNode
}

function Card({ label, title, detail, edit, action }: CardProps) {
  return (
    <section className={css.today}>
      {edit && <Link to={edit} className={css.cover} aria-label={`Editar ${title}`} />}
      <div className={css.todayTop}>
        <span>{label}</span>
        {edit && (
          <span className={css.edit} aria-hidden="true">
            <PencilSimple size={17} />
            Editar
          </span>
        )}
      </div>
      <h2>{title}</h2>
      <div className={css.todayBottom}>
        <p>{detail}</p>
        {action}
      </div>
    </section>
  )
}

/** Lo siguiente que toca: continuar la sesión abierta, la rutina de hoy o la próxima. */
export function TodayCard({ active, next, when, isToday, hasRoutines, exercises }: TodayCardProps) {
  const navigate = useNavigate()
  const start = useStartSession()

  if (active) {
    return (
      <Card
        label="Sesión en curso"
        title={active.title}
        detail={`${plural(sessionSets(active), 'serie hecha', 'series hechas')}. Todo está guardado.`}
        action={
          <Button variant="light" icon={<Play size={17} weight="fill" />} onClick={() => navigate('/entrenamientos/sesion')}>
            Continuar
          </Button>
        }
      />
    )
  }
  if (!next) {
    return (
      <Card
        label="Empieza aquí"
        title={hasRoutines ? 'Elige qué días entrenas' : 'Prepara tu primera rutina'}
        detail={hasRoutines ? 'Verás aquí la que toca.' : 'Son unas pocas preguntas.'}
        action={
          <Button variant="light" onClick={() => navigate(hasRoutines ? '/entrenamientos' : '/entrenamientos/disenador')}>
            {hasRoutines ? 'Calendario' : 'Diseñar mi plan'}
          </Button>
        }
      />
    )
  }

  const { routine } = next
  const page = `/entrenamientos/rutina/${routine.id}`
  const sets = routine.exercises.reduce((total, item) => total + item.sets, 0)
  const { activity } = routine
  const muscles = routineMuscles(routine.exercises, exercises).primary.slice(0, MUSCLES)
  const empty = !activity && routine.exercises.length === 0
  return (
    <Card
      label={when}
      title={routine.name}
      edit={page}
      detail={
        activity ? (
          <>
            {activities[activity.kind].name}
            <br />
            {planText(activity)}
          </>
        ) : empty ? (
          'Aún no tiene ejercicios.'
        ) : (
          <>
            {joinMuscles(muscles)}
            <br />
            {plural(routine.exercises.length, 'ejercicio', 'ejercicios')}, {plural(sets, 'serie', 'series')}
            <br />
            {routineMinutes(routine.exercises)} min aprox.
          </>
        )
      }
      action={
        empty ? (
          <Button variant="light" onClick={() => navigate(page)}>
            Añadir ejercicios
          </Button>
        ) : (
          <Button variant="light" icon={!activity && <Play size={17} weight="fill" />} onClick={() => void start(routine)}>
            {activity ? 'Apuntar hoy' : isToday ? 'Empezar' : 'Empezar ya'}
          </Button>
        )
      }
    />
  )
}

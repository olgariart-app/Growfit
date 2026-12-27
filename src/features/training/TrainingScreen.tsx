import { Books, CaretRight, Lightning, Plus, SlidersHorizontal } from '@phosphor-icons/react'
import { useNavigate, Link } from 'react-router'
import type { Exercise, Routine } from '@/core/db/schema'
import { usePreferences } from '@/core/db/settings'
import { joinMuscles, plural } from '@/core/lib/labels'
import { useNow } from '@/core/lib/useNow'
import { Button, IconTile, ListGroup, ListRow, Screen, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { createRoutine, useRoutines, useSchedule } from '@/features/routines/data'
import { routineMinutes, routineMuscles } from '@/features/routines/domain/routine'
import css from '@/features/routines/ui/Routines.module.css'
import { WeekPlan } from '@/features/routines/ui/WeekPlan'
import { useSessions } from '@/features/session/data'
import { WorkoutCard } from '@/features/session/ui/WorkoutCard'
import { useStartSession } from '@/features/session/useStartSession'

function RoutineCard({ routine, exercises }: { routine: Routine; exercises: Map<string, Exercise> }) {
  const { primary } = routineMuscles(routine.exercises, exercises)
  return (
    <Link to={`/entrenamientos/rutina/${routine.id}`} className={css.card}>
      <ExerciseThumb exercise={exercises.get(routine.exercises[0]?.exerciseId ?? '')} size={60} />
      <span className={css.cardText}>
        <strong>{routine.name}</strong>
        {routine.exercises.length === 0 ? (
          <span>Sin ejercicios todavía</span>
        ) : (
          <>
            <span>{joinMuscles(primary.slice(0, 3))}</span>
            <span>
              {plural(routine.exercises.length, 'ejercicio', 'ejercicios')}, {routineMinutes(routine.exercises)} min aprox.
            </span>
          </>
        )}
      </span>
      <CaretRight size={16} weight="bold" aria-hidden="true" />
    </Link>
  )
}

export function TrainingScreen() {
  const now = useNow()
  const navigate = useNavigate()
  const weekStart = usePreferences()?.weekStart
  const sessions = useSessions()
  const routines = useRoutines()
  const schedule = useSchedule()
  const exercises = useExercises()
  const start = useStartSession()

  const create = async () => {
    try {
      navigate(`/entrenamientos/rutina/${await createRoutine('Rutina nueva')}`)
    } catch {
      toast.error('No se ha podido crear la rutina.')
    }
  }

  if (!weekStart || !sessions || !routines || !schedule || !exercises) return <Screen title="Entrenar">{null}</Screen>
  const active = sessions.find(({ finishedAt }) => !finishedAt) ?? null

  return (
    <Screen title="Entrenar">
      <WorkoutCard now={now} active={active} sessions={sessions} exercises={exercises.map} />

      <section className={css.block}>
        <h2>Rutinas</h2>
        {routines.map((routine) => (
          <RoutineCard key={routine.id} routine={routine} exercises={exercises.map} />
        ))}
        <Button variant="secondary" block icon={<Plus size={20} weight="bold" />} onClick={() => void create()}>
          Crear rutina
        </Button>
      </section>

      {routines.length > 0 && <WeekPlan now={now} weekStart={weekStart} routines={routines} schedule={schedule} />}

      <ListGroup title="Más opciones">
        <ListRow
          icon={
            <IconTile tone="orange">
              <SlidersHorizontal size={22} weight="duotone" />
            </IconTile>
          }
          label="Diseñador"
          detail="Te propone un plan según tu objetivo y tu tiempo"
          to="/entrenamientos/disenador"
        />
        <ListRow
          icon={
            <IconTile tone="blue">
              <Books size={22} weight="duotone" />
            </IconTile>
          }
          label="Ejercicios"
          detail={`${exercises.list.length} con técnica e historial`}
          to="/entrenamientos/ejercicios"
        />
        {!active && (
          <ListRow
            icon={
              <IconTile tone="green">
                <Lightning size={22} weight="duotone" />
              </IconTile>
            }
            label="Entrenamiento libre"
            detail="Sin rutina: añade ejercicios sobre la marcha"
            onClick={() => void start(null)}
          />
        )}
      </ListGroup>
    </Screen>
  )
}

import { Books, ClipboardText, Lightning, Play, Plus, SlidersHorizontal, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { MUSCLE_GROUPS, type Exercise, type Routine } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { plural } from '@/core/lib/labels'
import { useNow } from '@/core/lib/useNow'
import { Button, IconButton, IconTile, ListGroup, ListRow, Screen, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { BodyShape } from '@/features/exercises/map/BodyShape'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { routineColor } from '@/features/routines/domain/calendar'
import { createRoutine, usePlan, useRoutines } from '@/features/routines/data'
import { routineMinutes } from '@/features/routines/domain/routine'
import { DeleteRoutineDialog } from '@/features/routines/ui/DeleteRoutineDialog'
import { PlanCalendar } from '@/features/routines/ui/PlanCalendar'
import css from '@/features/routines/ui/Routines.module.css'
import { useSessions } from '@/features/session/data'
import { useStartSession } from '@/features/session/useStartSession'

const everyMuscle = Object.fromEntries(MUSCLE_GROUPS.map((muscle) => [muscle, 0.6]))

interface RoutineCardProps {
  routine: Routine
  /** Número de su color en el calendario. */
  color: number
  exercises: Map<string, Exercise>
  onDelete: () => void
}

function RoutineCard({ routine, color, exercises, onDelete }: RoutineCardProps) {
  return (
    <div className={css.card}>
      <Link to={`/entrenamientos/rutina/${routine.id}`} className={css.cardMain}>
        <span className={css.cardArt}>
          <ExerciseThumb exercise={exercises.get(routine.exercises[0]?.exerciseId ?? '')} size={70} />
          <i style={{ background: `var(--routine-${color})` }} />
        </span>
        <span className={css.cardText}>
          <strong>{routine.name}</strong>
          <span>
            {routine.exercises.length === 0
              ? 'Sin ejercicios todavía'
              : `${plural(routine.exercises.length, 'ejercicio', 'ejercicios')}, ${routineMinutes(routine.exercises)} min`}
          </span>
        </span>
      </Link>
      <IconButton className={css.delete} label={`Eliminar ${routine.name}`} onClick={onDelete}>
        <Trash size={20} />
      </IconButton>
    </div>
  )
}

export function TrainingScreen() {
  const now = useNow()
  const navigate = useNavigate()
  const weekStart = usePreferences()?.weekStart
  const training = useTraining()
  const sessions = useSessions()
  const routines = useRoutines()
  const plan = usePlan()
  const exercises = useExercises()
  const start = useStartSession()
  const [deleting, setDeleting] = useState<Routine | null>(null)

  const create = async () => {
    try {
      navigate(`/entrenamientos/rutina/${await createRoutine('Rutina nueva')}`)
    } catch {
      toast.error('No se ha podido crear la rutina.')
    }
  }

  if (!weekStart || !training || !sessions || !routines || !plan || !exercises) return <Screen title="Entrenar">{null}</Screen>
  const active = sessions.find(({ finishedAt }) => !finishedAt) ?? null

  return (
    <Screen
      title="Entrenar"
      action={
        <IconButton className={css.create} label="Crear rutina" onClick={() => void create()}>
          <Plus size={24} weight="bold" />
        </IconButton>
      }
    >
      {active && (
        <ListGroup title="Sesión en curso">
          <ListRow
            icon={
              <IconTile tone="violet">
                <Play size={22} weight="fill" />
              </IconTile>
            }
            label={active.title}
            detail="Continuar donde lo dejaste"
            to="/entrenamientos/sesion"
          />
        </ListGroup>
      )}

      <div className={css.tiles}>
        <Link to="/entrenamientos/mapa" className={css.mapTile}>
          <BodyShape figure={training.bodyFigure} side="front" intensity={everyMuscle} color="#cfc8ff" />
          <strong>Mapa muscular</strong>
        </Link>
        <Link to="/entrenamientos/plantillas">
          <span className={css.tileIcon} aria-hidden="true">
            <ClipboardText size={25} weight="fill" />
          </span>
          <strong>Rutinas preparadas</strong>
        </Link>
      </div>

      <PlanCalendar now={now} weekStart={weekStart} routines={routines} plan={plan} sessions={sessions} />

      <section className={css.block}>
        <h2>Mis rutinas</h2>
        {routines.length === 0 && <p className={css.soft}>Añade una preparada o crea la tuya desde cero.</p>}
        {routines.map((routine) => (
          <RoutineCard
            key={routine.id}
            routine={routine}
            color={routineColor(routine, routines)}
            exercises={exercises.map}
            onDelete={() => setDeleting(routine)}
          />
        ))}
        {routines.length === 0 && (
          <Button variant="secondary" block icon={<Plus size={20} weight="bold" />} onClick={() => void create()}>
            Crear rutina
          </Button>
        )}
      </section>

      <nav className={css.shortcuts} aria-label="Más formas de entrenar">
        <Link to="/entrenamientos/disenador">
          <SlidersHorizontal size={26} weight="bold" aria-hidden="true" />
          Diseñador
        </Link>
        <Link to="/entrenamientos/ejercicios">
          <Books size={26} weight="fill" aria-hidden="true" />
          Ejercicios
        </Link>
        {!active && (
          <button type="button" onClick={() => void start(null)}>
            <Lightning size={26} weight="fill" aria-hidden="true" />
            Entreno libre
          </button>
        )}
      </nav>
      <DeleteRoutineDialog routine={deleting} onDeleted={() => setDeleting(null)} onCancel={() => setDeleting(null)} />
    </Screen>
  )
}

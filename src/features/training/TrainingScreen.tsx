import { Books, ClipboardText, Lightning, Play, Plus, SlidersHorizontal, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { MUSCLE_GROUPS, type Exercise, type Routine } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { useNow } from '@/core/lib/useNow'
import { Button, IconTile, ListGroup, ListRow, Screen, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { BodyShape } from '@/features/exercises/map/BodyShape'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { createRoutine, usePlan, useRoutines } from '@/features/routines/data'
import { routineMinutes } from '@/features/routines/domain/routine'
import { DeleteRoutineDialog } from '@/features/routines/ui/DeleteRoutineDialog'
import { routineColors, zoneNames, type RoutineColor } from '@/features/routines/domain/zones'
import { PlanCalendar } from '@/features/routines/ui/PlanCalendar'
import { routineStyle } from '@/features/routines/ui/routineColor'
import css from '@/features/routines/ui/Routines.module.css'
import { useSessions } from '@/features/session/data'
import { useStartSession } from '@/features/session/useStartSession'

const everyMuscle = Object.fromEntries(MUSCLE_GROUPS.map((muscle) => [muscle, 0.6]))

interface RoutineCardProps {
  routine: Routine
  color: RoutineColor
  exercises: Map<string, Exercise>
  onDelete: () => void
}

function RoutineCard({ routine, color, exercises, onDelete }: RoutineCardProps) {
  const { length } = routine.exercises
  return (
    <li className={css.square} style={routineStyle(color)}>
      <Link to={`/entrenamientos/rutina/${routine.id}`}>
        <ExerciseThumb exercise={exercises.get(routine.exercises[0]?.exerciseId ?? '')} size={62} />
        <strong>{routine.name}</strong>
        <span>{length === 0 ? 'Sin ejercicios' : `${zoneNames[color.zone]}, ${routineMinutes(routine.exercises)}\u00a0min`}</span>
      </Link>
      <button type="button" aria-label={`Eliminar ${routine.name}`} onClick={onDelete}>
        <Trash size={20} />
      </button>
    </li>
  )
}

export function TrainingScreen() {
  const navigate = useNavigate()
  const now = useNow()
  const weekStart = usePreferences()?.weekStart
  const plan = usePlan()
  const training = useTraining()
  const sessions = useSessions()
  const routines = useRoutines()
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

  if (!weekStart || !plan || !training || !sessions || !routines || !exercises) return <Screen title="Entrenar">{null}</Screen>
  const colors = routineColors(routines, exercises.map)
  const active = sessions.find(({ finishedAt }) => !finishedAt) ?? null

  return (
    <Screen title="Entrenar">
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

      <PlanCalendar
        now={now}
        weekStart={weekStart}
        routines={routines}
        plan={plan}
        sessions={sessions}
        exercises={exercises.map}
      />

      <section className={css.block}>
        <header className={css.blockHeader}>
          <h2>Mis rutinas</h2>
          <Button size="compact" icon={<Plus size={18} weight="bold" />} onClick={() => void create()}>
            Añadir
          </Button>
        </header>
        {routines.length === 0 && <p className={css.soft}>Añade una preparada o crea la tuya desde cero.</p>}
        <ul className={css.squares}>
          {routines.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              color={colors.get(routine.id) ?? { zone: 'empty', shade: 0 }}
              exercises={exercises.map}
              onDelete={() => setDeleting(routine)}
            />
          ))}
        </ul>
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

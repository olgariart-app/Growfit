import { Books, ClipboardText, Lightning, PersonArmsSpread, Play, Plus, SlidersHorizontal, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import type { Exercise, Routine } from '@/core/db/schema'
import { usePreferences } from '@/core/db/settings'
import { joinMuscles, plural } from '@/core/lib/labels'
import { useNow } from '@/core/lib/useNow'
import { Button, IconButton, IconTile, ListGroup, ListRow, Screen, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { createRoutine, usePlan, useRoutines } from '@/features/routines/data'
import { routineMinutes, routineMuscles } from '@/features/routines/domain/routine'
import { DeleteRoutineDialog } from '@/features/routines/ui/DeleteRoutineDialog'
import { PlanCalendar } from '@/features/routines/ui/PlanCalendar'
import css from '@/features/routines/ui/Routines.module.css'
import { useSessions } from '@/features/session/data'
import { useStartSession } from '@/features/session/useStartSession'

interface RoutineCardProps {
  routine: Routine
  exercises: Map<string, Exercise>
  onDelete: () => void
}

function RoutineCard({ routine, exercises, onDelete }: RoutineCardProps) {
  const { primary } = routineMuscles(routine.exercises, exercises)
  return (
    <div className={css.card}>
      <Link to={`/entrenamientos/rutina/${routine.id}`} className={css.cardMain}>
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
      </Link>
      <IconButton label={`Eliminar ${routine.name}`} onClick={onDelete}>
        <Trash size={20} />
      </IconButton>
    </div>
  )
}

export function TrainingScreen() {
  const now = useNow()
  const navigate = useNavigate()
  const weekStart = usePreferences()?.weekStart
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

  if (!weekStart || !sessions || !routines || !plan || !exercises) return <Screen title="Entrenar">{null}</Screen>
  const active = sessions.find(({ finishedAt }) => !finishedAt) ?? null

  return (
    <Screen title="Entrenar">
      {active && (
        <ListGroup title="Sesión en curso">
          <ListRow
            icon={
              <IconTile tone="green">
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
        <Link to="/entrenamientos/mapa">
          <IconTile tone="green">
            <PersonArmsSpread size={24} weight="duotone" />
          </IconTile>
          <strong>Mapa muscular</strong>
          <span>Toca un músculo y elige ejercicio</span>
        </Link>
        <Link to="/entrenamientos/plantillas">
          <IconTile tone="orange">
            <ClipboardText size={24} weight="duotone" />
          </IconTile>
          <strong>Rutinas preparadas</strong>
          <span>Cuerpo completo, por grupo o combinadas</span>
        </Link>
      </div>

      <PlanCalendar now={now} weekStart={weekStart} routines={routines} plan={plan} sessions={sessions} />

      <section className={css.block}>
        <h2>Mis rutinas</h2>
        {routines.length === 0 && <p className={css.soft}>Añade una preparada o crea la tuya desde cero.</p>}
        {routines.map((routine) => (
          <RoutineCard key={routine.id} routine={routine} exercises={exercises.map} onDelete={() => setDeleting(routine)} />
        ))}
        <Button variant="secondary" block icon={<Plus size={20} weight="bold" />} onClick={() => void create()}>
          Crear rutina
        </Button>
      </section>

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
      <DeleteRoutineDialog routine={deleting} onDeleted={() => setDeleting(null)} onCancel={() => setDeleting(null)} />
    </Screen>
  )
}

import {
  Books,
  ClipboardText,
  Lightning,
  Palette,
  PencilSimple,
  PersonSimpleSwim,
  Play,
  Plus,
  SlidersHorizontal,
  Trash,
} from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { MUSCLE_GROUPS, type Exercise, type Routine } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { useNow } from '@/core/lib/useNow'
import { Button, IconButton, IconTile, ListGroup, ListRow, Screen, Sheet, toast } from '@/design'
import { planText } from '@/features/activities/domain/activities'
import { ActivityIcon } from '@/features/activities/ui/ActivityIcon'
import { useExercises } from '@/features/exercises/data'
import { BodyShape } from '@/features/exercises/map/BodyShape'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { createRoutine, usePlan, useRoutines } from '@/features/routines/data'
import { routineMinutes } from '@/features/routines/domain/routine'
import { DeleteRoutineDialog } from '@/features/routines/ui/DeleteRoutineDialog'
import { routineColors, routineZone, zoneNames, type RoutineColor } from '@/features/routines/domain/zones'
import { PlanCalendar } from '@/features/routines/ui/PlanCalendar'
import { RoutineColorPicker } from '@/features/routines/ui/RoutineColorField'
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
  const { activity, exercises: items } = routine
  const detail = activity
    ? planText(activity)
    : items.length === 0
      ? 'Sin ejercicios'
      : `${zoneNames[routineZone(items, exercises)]}, ${routineMinutes(items)}\u00a0min`
  return (
    <li className={css.square} style={routineStyle(color)}>
      <Link to={`/entrenamientos/rutina/${routine.id}`}>
        {activity ? (
          <span className={css.activity}>
            <ActivityIcon kind={activity.kind} size={32} />
          </span>
        ) : (
          <ExerciseThumb exercise={exercises.get(items[0]?.exerciseId ?? '')} size={62} />
        )}
        <strong>{routine.name}</strong>
        <span>{detail}</span>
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
  const [coloring, setColoring] = useState(false)
  const addSection = useRef<HTMLElement>(null)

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
    <Screen title="Entrenar" subtitle="Cada día lleva el color de su rutina. Toca un día pasado para apuntar lo que se te olvidó.">
      {active && (
        <ListGroup title="Sesión en curso">
          <ListRow
            icon={
              <IconTile tone="main">
                <Play size={22} weight="fill" />
              </IconTile>
            }
            label={active.title}
            detail="Continuar donde lo dejaste"
            to="/entrenamientos/sesion"
          />
        </ListGroup>
      )}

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
          <div className={css.headerActions}>
            {routines.length > 0 && (
              <IconButton label="Colores de las rutinas" onClick={() => setColoring(true)}>
                <Palette size={22} weight="bold" />
              </IconButton>
            )}
            <Button
              size="compact"
              icon={<Plus size={18} weight="bold" />}
              onClick={() => addSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              Añadir
            </Button>
          </div>
        </header>
        <p className={css.small}>
          {routines.length === 0
            ? 'Aún no tienes ninguna. Más abajo puedes añadir la primera.'
            : 'Toca una para abrirla. Con la paleta cambias sus colores en el calendario.'}
        </p>
        {routines.length > 0 && (
          <ul className={css.squares}>
            {routines.map((routine) => (
              <RoutineCard
                key={routine.id}
                routine={routine}
                color={colors.get(routine.id) ?? { tint: null, shade: 0 }}
                exercises={exercises.map}
                onDelete={() => setDeleting(routine)}
              />
            ))}
          </ul>
        )}
        {!active && (
          <button type="button" className={css.free} onClick={() => void start(null)}>
            <Lightning size={24} weight="fill" aria-hidden="true" />
            <span>
              <strong>Entreno libre</strong>
              <small>Empieza sin rutina y añade ejercicios sobre la marcha</small>
            </span>
          </button>
        )}
      </section>

      <section ref={addSection} className={css.block}>
        <div>
          <h2>Añadir a mis rutinas</h2>
          <p className={css.small}>Cuatro formas de empezar. Todo se puede cambiar después.</p>
        </div>
        <div className={css.ways}>
          <Link to="/entrenamientos/plantillas">
            <ClipboardText size={26} weight="fill" aria-hidden="true" />
            <strong>Preparadas</strong>
            <small>Listas para usar, por músculo o cuerpo completo</small>
          </Link>
          <Link to="/entrenamientos/disenador">
            <SlidersHorizontal size={26} weight="bold" aria-hidden="true" />
            <strong>Diseñador</strong>
            <small>Respondes unas preguntas y te propone un plan</small>
          </Link>
          <button type="button" onClick={() => void create()}>
            <PencilSimple size={26} weight="fill" aria-hidden="true" />
            <strong>Desde cero</strong>
            <small>Tú eliges los ejercicios, las series y el peso</small>
          </button>
          <Link to="/entrenamientos/actividades">
            <PersonSimpleSwim size={26} weight="bold" aria-hidden="true" />
            <strong>Otra actividad</strong>
            <small>Natación, senderismo, voleibol y más</small>
          </Link>
        </div>
      </section>

      <section className={css.block}>
        <div>
          <h2>Explorar ejercicios</h2>
          <p className={css.small}>Técnica, errores habituales y tu historial en cada uno.</p>
        </div>
        <div className={css.tiles}>
          <Link to="/entrenamientos/mapa" className={css.mapTile}>
            <BodyShape figure={training.bodyFigure} side="front" intensity={everyMuscle} color="var(--map-figure)" />
            <strong>Mapa muscular</strong>
          </Link>
          <Link to="/entrenamientos/ejercicios">
            <span className={css.tileIcon} aria-hidden="true">
              <Books size={25} weight="fill" />
            </span>
            <strong>Todos los ejercicios</strong>
          </Link>
        </div>
      </section>

      <Sheet open={coloring} onClose={() => setColoring(false)} title="Colores">
        {routines.map((routine) => (
          <section key={routine.id} className={css.colorRow}>
            <h3>{routine.name}</h3>
            <RoutineColorPicker routine={routine} />
          </section>
        ))}
      </Sheet>
      <DeleteRoutineDialog routine={deleting} onDeleted={() => setDeleting(null)} onCancel={() => setDeleting(null)} />
    </Screen>
  )
}

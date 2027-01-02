import {
  Books,
  ClipboardText,
  PencilSimple,
  PersonSimpleSwim,
  Plus,
  SlidersHorizontal,
} from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { MUSCLE_GROUPS, type Routine } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { useNow } from '@/core/lib/useNow'
import { Button, Screen } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { BodyShape } from '@/features/exercises/map/BodyShape'
import { usePlan, useRoutines } from '@/features/routines/data'
import { DeleteRoutineDialog } from '@/features/routines/ui/DeleteRoutineDialog'
import { PlanCalendar } from '@/features/routines/ui/PlanCalendar'
import { RoutineGrid } from '@/features/routines/ui/RoutineGrid'
import css from '@/features/routines/ui/Routines.module.css'
import { useSessions } from '@/features/session/data'

const everyMuscle = Object.fromEntries(MUSCLE_GROUPS.map((muscle) => [muscle, 0.6]))

export function TrainingScreen() {
  const now = useNow()
  const weekStart = usePreferences()?.weekStart
  const plan = usePlan()
  const training = useTraining()
  const sessions = useSessions()
  const routines = useRoutines()
  const exercises = useExercises()
  const [deleting, setDeleting] = useState<Routine | null>(null)
  const addSection = useRef<HTMLElement>(null)

  if (!weekStart || !plan || !training || !sessions || !routines || !exercises) return <Screen title="Entrenar">{null}</Screen>

  return (
    <Screen title="Entrenar" subtitle="Prepara tus rutinas y decide qué días tocan. Para empezar a entrenar, ve a Inicio.">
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
          <Button
            size="compact"
            icon={<Plus size={18} weight="bold" />}
            onClick={() => addSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Añadir
          </Button>
        </header>
        <p className={css.small}>
          {routines.length === 0
            ? 'Aún no tienes ninguna. Más abajo puedes añadir la primera.'
            : 'Toca una para editarla. Mantenla pulsada y arrástrala para cambiar el orden.'}
        </p>
        {routines.length > 0 && (
          <RoutineGrid routines={routines} exercises={exercises.map} figure={training.bodyFigure} onDelete={setDeleting} />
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
          <Link to="/entrenamientos/rutina/nueva">
            <PencilSimple size={26} weight="fill" aria-hidden="true" />
            <strong>Desde cero</strong>
            <small>Tú eliges los ejercicios, las series y el peso</small>
          </Link>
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
          <p className={css.small}>Técnica, errores habituales y tu progreso en cada uno.</p>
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

      <DeleteRoutineDialog routine={deleting} onDeleted={() => setDeleting(null)} onCancel={() => setDeleting(null)} />
    </Screen>
  )
}

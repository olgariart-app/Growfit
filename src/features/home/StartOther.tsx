import { CaretRight, Lightning, PersonSimpleSwim } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Exercise, Routine } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { IconTile, ListGroup, ListRow, Sheet } from '@/design'
import { planText } from '@/features/activities/domain/activities'
import { ActivityIcon } from '@/features/activities/ui/ActivityIcon'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { routineMinutes } from '@/features/routines/domain/routine'
import { useStartSession } from '@/features/session/useStartSession'
import css from './HomeScreen.module.css'

interface StartOtherProps {
  routines: Routine[]
  /** La de hoy ya tiene su botón en la tarjeta. */
  today: string | null
  exercises: Map<string, Exercise>
  now: Date
}

/** Inicio es el único sitio desde el que se entrena: aquí está todo lo que no es la rutina de hoy. */
export function StartOther({ routines, today, exercises, now }: StartOtherProps) {
  const navigate = useNavigate()
  const start = useStartSession()
  const [open, setOpen] = useState(false)
  const options = routines.filter(({ id, activity, exercises: items }) => id !== today && (activity || items.length > 0))

  return (
    <>
      <button type="button" className={css.other} onClick={() => setOpen(true)}>
        <Lightning size={20} weight="fill" aria-hidden="true" />
        <span>{today ? 'Entrenar otra cosa' : 'Entrenar ahora'}</span>
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="¿Qué entrenas hoy?">
        {options.length > 0 && (
          <ListGroup title="Mis rutinas">
            {options.map((routine) => (
              <ListRow
                key={routine.id}
                icon={
                  routine.activity ? (
                    <IconTile tone="main">
                      <ActivityIcon kind={routine.activity.kind} size={24} />
                    </IconTile>
                  ) : (
                    <ExerciseThumb exercise={exercises.get(routine.exercises[0]?.exerciseId ?? '')} size={44} />
                  )
                }
                label={routine.name}
                detail={routine.activity ? planText(routine.activity) : `${routineMinutes(routine.exercises)} min aprox.`}
                onClick={() => void start(routine)}
              />
            ))}
          </ListGroup>
        )}
        <ListGroup title="Sin rutina">
          <ListRow
            icon={
              <IconTile tone="main">
                <Lightning size={22} weight="fill" />
              </IconTile>
            }
            label="Entreno libre"
            detail="Añades los ejercicios sobre la marcha"
            onClick={() => void start(null)}
          />
          <ListRow
            icon={
              <IconTile tone="main">
                <PersonSimpleSwim size={22} weight="bold" />
              </IconTile>
            }
            label="Otra actividad"
            detail="La apuntas cuando la termines"
            onClick={() => void navigate(`/entrenamientos/actividades?dia=${toDayKey(now)}`)}
          />
        </ListGroup>
      </Sheet>
    </>
  )
}

import type { Routine } from '@/core/db/schema'
import { toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { updateRoutine } from '../data'
import { automaticTint } from '../domain/zones'
import { ColorPicker } from './ColorPicker'
import css from './Routines.module.css'

export function RoutineColorPicker({ routine }: { routine: Routine }) {
  const exercises = useExercises()
  if (!exercises) return null
  return (
    <ColorPicker
      label={`Color de ${routine.name}`}
      value={routine.tint}
      automatic={{ tint: automaticTint(routine, exercises.map), shade: 0 }}
      onChange={(tint) =>
        void updateRoutine(routine.id, () => ({ tint })).catch(() => toast.error('No se ha podido cambiar el color.'))
      }
    />
  )
}

export function RoutineColorField({ routine }: { routine: Routine }) {
  return (
    <section className={css.block}>
      <div>
        <h2>Color</h2>
        <p className={css.small}>
          Es el de su cuadrado en el calendario. {routine.activity ? 'En automático, según la actividad.' : 'En automático, según el músculo que más trabaja.'}
        </p>
      </div>
      <RoutineColorPicker routine={routine} />
    </section>
  )
}

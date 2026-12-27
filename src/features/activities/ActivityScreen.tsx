import { DotsThree, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { ActivityPlan, Routine } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { Button, IconButton, ListGroup, ListRow, Screen, Sheet, toast } from '@/design'
import { updateRoutine } from '@/features/routines/data'
import { DeleteRoutineDialog } from '@/features/routines/ui/DeleteRoutineDialog'
import { RoutineColorField } from '@/features/routines/ui/RoutineColorField'
import { RoutineOptions } from '@/features/routines/ui/RoutineOptions'
import { WeekdayPicker } from '@/features/routines/ui/WeekdayPicker'
import { logActivity } from './data'
import { activities, formatMeters, type ActivityEntry } from './domain/activities'
import { DistanceField, distanceMeters, distanceText, DurationField } from './ui/ActivityFields'
import { ActivityLogSheet } from './ui/ActivityLogSheet'
import css from './ui/Activities.module.css'

function UsualForm({ plan, onSave }: { plan: ActivityPlan; onSave: (plan: ActivityPlan) => void }) {
  const [minutes, setMinutes] = useState(plan.minutes)
  const [distance, setDistance] = useState(distanceText(plan.meters ?? 0, plan.kind))
  return (
    <form
      className={css.form}
      onSubmit={(event) => {
        event.preventDefault()
        const meters = distanceMeters(distance, plan.kind)
        onSave({ kind: plan.kind, minutes, ...(meters > 0 && { meters }) })
      }}
    >
      <DurationField minutes={minutes} onChange={setMinutes} />
      <DistanceField kind={plan.kind} value={distance} onChange={setDistance} />
      <Button type="submit" block>
        Guardar
      </Button>
    </form>
  )
}

/** Una actividad guardada en Mis rutinas. Con `?apuntar` se abre ya el registro; puede llevar el día. */
export function ActivityScreen({ routine, plan }: { routine: Routine; plan: ActivityPlan }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [options, setOptions] = useState(false)
  const [usual, setUsual] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const logging = params.has('apuntar')
  const showLog = (open: boolean) => setParams(open ? { apuntar: '' } : {}, { replace: true })

  const log = async (entry: ActivityEntry) => {
    try {
      const id = await logActivity({ kind: plan.kind, title: routine.name, routineId: routine.id }, entry)
      navigate(`/entrenamientos/sesiones/${id}`, { replace: true, state: { finished: true } })
    } catch {
      toast.error('No se ha podido guardar la sesión.')
    }
  }

  return (
    <Screen
      title={routine.name}
      subtitle="Apúntala cuando la termines. Contará como una sesión."
      back="/entrenamientos"
      action={
        <IconButton label="Opciones de la actividad" onClick={() => setOptions(true)}>
          <DotsThree size={26} weight="bold" />
        </IconButton>
      }
      footer={
        <Button block onClick={() => showLog(true)}>
          Apuntar sesión
        </Button>
      }
    >
      <ListGroup title="Lo habitual" note="Es lo que saldrá escrito al apuntarla. Siempre podrás cambiarlo.">
        <ListRow label="Duración" detail={`${plan.minutes} min`} onClick={() => setUsual(true)} />
        {activities[plan.kind].distance && (
          <ListRow
            label="Distancia"
            detail={plan.meters ? formatMeters(plan.meters, plan.kind) : 'Sin indicar'}
            onClick={() => setUsual(true)}
          />
        )}
      </ListGroup>
      <WeekdayPicker routine={routine} />
      <RoutineColorField routine={routine} />
      <Button variant="secondary" block icon={<Trash size={20} />} onClick={() => setDeleting(true)}>
        Eliminar actividad
      </Button>

      <Sheet open={usual} onClose={() => setUsual(false)} title="Lo habitual">
        <UsualForm
          plan={plan}
          onSave={(activity) =>
            void updateRoutine(routine.id, () => ({ activity })).then(
              () => setUsual(false),
              () => toast.error('No se ha podido guardar el cambio.'),
            )
          }
        />
      </Sheet>
      <ActivityLogSheet
        open={logging}
        title={`Apuntar ${routine.name}`}
        kind={plan.kind}
        initial={{ day: params.get('apuntar') || toDayKey(new Date()), minutes: plan.minutes, meters: plan.meters ?? 0, ascent: 0, note: '' }}
        submitLabel="Guardar sesión"
        onSave={(entry) => void log(entry)}
        onClose={() => showLog(false)}
      />
      <DeleteRoutineDialog
        routine={deleting ? routine : null}
        onDeleted={() => navigate('/entrenamientos', { replace: true })}
        onCancel={() => setDeleting(false)}
      />
      <RoutineOptions routine={routine} open={options} onClose={() => setOptions(false)} />
    </Screen>
  )
}

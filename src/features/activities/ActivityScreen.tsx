import { DotsThree } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { ActivityPlan, Routine } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { Button, IconButton, ListGroup, ListRow, Screen, Sheet, Tinted, toast } from '@/design'
import { LeaveDialog, SaveButton } from '@/features/routines/ui/EditorActions'
import { RoutineOptions } from '@/features/routines/ui/RoutineOptions'
import { weekdaysText } from '@/features/routines/ui/WeekdayPicker'
import { useRoutineEditor } from '@/features/routines/useRoutineEditor'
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
export function ActivityScreen({ routine: saved, plan: savedPlan }: { routine: Routine; plan: ActivityPlan }) {
  const editor = useRoutineEditor(saved)
  const { routine, weekdays, change } = editor
  const plan = routine.activity ?? savedPlan
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [options, setOptions] = useState(false)
  const [usual, setUsual] = useState(false)
  const logging = params.has('apuntar')
  const closeLog = () => setParams({}, { replace: true })

  const log = async (entry: ActivityEntry) => {
    try {
      const id = await logActivity({ kind: plan.kind, title: routine.name, routineId: routine.id }, entry)
      navigate(`/entrenamientos/sesiones/${id}`, { replace: true, state: { finished: true } })
    } catch {
      toast.error('No se ha podido guardar la sesión.')
    }
  }

  return (
    <Tinted tint={routine.tint ?? null}>
      <Screen
        title={routine.name}
        rename={editor.rename}
        subtitle="Los días que la planifiques, Inicio te preguntará si la has hecho. Cuenta como una sesión."
        back="/entrenamientos"
        action={
          <IconButton label="Opciones de la actividad" onClick={() => setOptions(true)}>
            <DotsThree size={26} weight="bold" />
          </IconButton>
        }
        footer={<SaveButton editor={editor} />}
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
        <p className={css.days}>{weekdaysText(weekdays)}</p>

        <Sheet open={usual} onClose={() => setUsual(false)} title="Lo habitual">
          <UsualForm
            plan={plan}
            onSave={(activity) => {
              change(() => ({ activity }))
              setUsual(false)
            }}
          />
        </Sheet>
        <ActivityLogSheet
          open={logging}
          title={`Apuntar ${routine.name}`}
          kind={plan.kind}
          initial={{ day: params.get('apuntar') || toDayKey(new Date()), minutes: plan.minutes, meters: plan.meters ?? 0, ascent: 0, note: '' }}
          submitLabel="Guardar sesión"
          onSave={(entry) => void log(entry)}
          onClose={closeLog}
        />
        <RoutineOptions editor={editor} open={options} onClose={() => setOptions(false)} />
        <LeaveDialog editor={editor} />
      </Screen>
    </Tinted>
  )
}

import { useState } from 'react'
import { Check, X } from '@phosphor-icons/react'
import type { Routine } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { Button, toast } from '@/design'
import { confirmActivity } from '@/features/activities/data'
import { activities, planText } from '@/features/activities/domain/activities'
import { ActivityIcon } from '@/features/activities/ui/ActivityIcon'
import { skipActivity } from '@/features/routines/data'
import { routineStyle } from '@/features/routines/ui/routineColor'
import css from './HomeScreen.module.css'

interface ActivityCheckProps {
  day: string
  routine: Routine
  now: Date
}

/** Una actividad planificada no se cronometra: solo hay que decir si se ha hecho. */
export function ActivityCheck({ day, routine, now }: ActivityCheckProps) {
  const [busy, setBusy] = useState(false)
  const { activity } = routine
  if (!activity) return null
  const isToday = day === toDayKey(now)

  const answer = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true)
    try {
      await action()
      toast.success(message)
    } catch {
      setBusy(false)
      toast.error('No se ha podido guardar la respuesta.')
    }
  }

  return (
    <section className={css.check} aria-label={routine.name}>
      <div className={css.answers} role="group" aria-label={`¿Has hecho ${routine.name}?`}>
        <Button
          size="compact"
          icon={<Check size={18} weight="bold" />}
          disabled={busy}
          onClick={() => void answer(() => confirmActivity(routine, day), `${routine.name}, apuntada`)}
        >
          Sí, realizada
        </Button>
        <Button
          size="compact"
          variant="secondary"
          icon={<X size={18} weight="bold" />}
          disabled={busy}
          onClick={() => void answer(() => skipActivity(day, routine.id), 'Quitada de pendientes')}
        >
          No realizada
        </Button>
      </div>
      <div className={css.checkInfo} style={routineStyle({ tint: routine.tint ?? activities[activity.kind].tint, shade: 0 })}>
        <span>
          <ActivityIcon kind={activity.kind} />
        </span>
        <span>
          <span>{isToday ? 'Actividad de hoy' : 'Ayer tenías'}</span>
          <h2>{routine.name}</h2>
          <span>{planText(activity)}</span>
        </span>
      </div>
    </section>
  )
}

import { useState } from 'react'
import type { PauseReason, WeekStart } from '@/core/db/schema'
import { formatDayInText, fromDayKey, startOfWeek, toDayKey } from '@/core/lib/dates'
import { pauseNames, plural } from '@/core/lib/labels'
import { useNow } from '@/core/lib/useNow'
import { Button, SegmentedControl, Sheet, SingleChips, Stepper, toast } from '@/design'
import { endPause, saveGoal, startPause, useGoals, usePauses } from '../data'
import { effectiveDay, goalForWeek, pauseForWeek } from '../domain/goals'
import css from './Goals.module.css'

const failed = () => toast.error('No se ha podido guardar el cambio.')

function GoalForm({ current, weekStart, onDone }: { current: number | null; weekStart: WeekStart; onDone: () => void }) {
  const now = useNow()
  const goals = useGoals() ?? []
  const [value, setValue] = useState(current ?? 3)
  const from = effectiveDay(goals, now, weekStart)
  const thisWeek = from === toDayKey(startOfWeek(now, weekStart))

  return (
    <>
      <div className={css.goalStepper}>
        <Stepper label="sesiones por semana" value={value} min={1} max={7} onChange={setValue} />
        <span>{value === 1 ? 'sesión por semana' : 'sesiones por semana'}</span>
      </div>
      <p className={css.soft}>
        {thisWeek
          ? 'Vale desde esta semana. Elige lo que puedas mantener: podrás cambiarlo cuando quieras.'
          : `Se aplicará desde el ${formatDayInText(fromDayKey(from))}. Esta semana y las anteriores conservan el objetivo que tenían.`}
      </p>
      <Button block onClick={() => void saveGoal(value, now, weekStart).then(onDone, failed)}>
        Guardar objetivo
      </Button>
    </>
  )
}

export function GoalSheet({ open, weekStart, onClose }: { open: boolean; weekStart: WeekStart; onClose: () => void }) {
  const now = useNow()
  const goals = useGoals()
  // Muestra el último elegido, aunque todavía no haya empezado a aplicarse.
  const latest = goals?.reduce<string>((a, { effectiveFrom }) => (effectiveFrom > a ? effectiveFrom : a), '')
  const current = goals?.find(({ effectiveFrom }) => effectiveFrom === latest)?.sessionsPerWeek
  return (
    <Sheet open={open} onClose={onClose} title="Objetivo semanal">
      {goals && (
        <GoalForm
          current={current ?? goalForWeek(goals, startOfWeek(now, weekStart))}
          weekStart={weekStart}
          onDone={() => {
            onClose()
            toast.success('Objetivo guardado')
          }}
        />
      )}
    </Sheet>
  )
}

const reasons = (Object.keys(pauseNames) as PauseReason[]).map((value) => ({ value, label: pauseNames[value] }))

function PauseForm({ weekStart, onDone }: { weekStart: WeekStart; onDone: () => void }) {
  const now = useNow()
  const [reason, setReason] = useState<PauseReason>('rest')
  const [length, setLength] = useState<'week' | 'open'>('week')
  return (
    <>
      <p className={css.soft}>
        Las semanas en pausa no cuentan para tu objetivo y tu constancia no se resiente. Puedes entrenar igualmente si te apetece.
      </p>
      <SingleChips label="Motivo" options={reasons} value={reason} onChange={setReason} />
      <SegmentedControl
        label="Duración"
        options={[
          { value: 'week', label: 'Esta semana' },
          { value: 'open', label: 'Hasta que vuelva' },
        ]}
        value={length}
        onChange={setLength}
      />
      <Button block onClick={() => void startPause(reason, length === 'week', now, weekStart).then(onDone, failed)}>
        Pausar
      </Button>
    </>
  )
}

export function PauseSheet({ open, weekStart, onClose }: { open: boolean; weekStart: WeekStart; onClose: () => void }) {
  const now = useNow()
  const pauses = usePauses()
  const pause = pauses && pauseForWeek(pauses, startOfWeek(now, weekStart))
  return (
    <Sheet open={open} onClose={onClose} title={pause ? 'Estás en pausa' : 'Hacer una pausa'}>
      {pause ? (
        <>
          <p className={css.soft}>
            Motivo: {pauseNames[pause.reason].toLowerCase()}.{' '}
            {pause.to ? 'Termina al acabar esta semana.' : 'Sigue abierta hasta que vuelvas.'}
          </p>
          <Button
            block
            onClick={() =>
              void endPause(pause.id, now, weekStart).then(() => {
                onClose()
                toast.success('Tu objetivo vuelve a contar')
              }, failed)
            }
          >
            Volver a entrenar
          </Button>
        </>
      ) : (
        <PauseForm weekStart={weekStart} onDone={onClose} />
      )}
    </Sheet>
  )
}

export const goalText = (goal: number | null) => (goal ? `${plural(goal, 'sesión', 'sesiones')} por semana` : 'Sin elegir')

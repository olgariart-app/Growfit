import { CaretLeft, CaretRight, Check } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { Exercise, Routine, Session, WeekStart } from '@/core/db/schema'
import { formatLongDate, formatWeekday, startOfWeek, toDayKey, weekDays } from '@/core/lib/dates'
import { weekdayNames } from '@/core/lib/labels'
import { Button, IconButton, ListGroup, ListRow, SegmentedControl, Sheet, Surface, cx, toast } from '@/design'
import { periodLabel, periodOf, shiftPeriod } from '@/features/progress/domain/period'
import { sessionMinutes } from '@/features/session/domain/session'
import { assignRoutine, planDay, resetDay, type Plan } from '../data'
import { initials, routineOn } from '../domain/calendar'
import { routineColors, type RoutineColor } from '../domain/zones'
import { routineStyle } from './routineColor'
import css from './PlanCalendar.module.css'

interface PlanCalendarProps {
  now: Date
  weekStart: WeekStart
  routines: Routine[]
  plan: Plan
  sessions: Session[]
  exercises: Map<string, Exercise>
}

const plural = (weekday: number) => {
  const name = weekdayNames[weekday]?.toLowerCase() ?? ''
  return name.endsWith('s') ? name : `${name}s`
}

type Colors = Map<string, RoutineColor>

const colorOf = (routine: Routine, colors: Colors) => {
  const color = colors.get(routine.id)
  return color && routineStyle(color)
}

function Mark({ routine, colors }: { routine: Routine; colors: Colors }) {
  return (
    <span className={css.routine} style={colorOf(routine, colors)}>
      {initials(routine.name)}
    </span>
  )
}

type Scope = 'week' | 'day'

function PlanSheet({
  date,
  onClose,
  ...rest
}: Pick<PlanCalendarProps, 'routines' | 'plan'> & { colors: Colors; date: Date | null; onClose: () => void }) {
  return (
    <Sheet open={date !== null} onClose={onClose} title={date ? formatLongDate(date) : ''}>
      {date && <PlanOptions date={date} onClose={onClose} {...rest} />}
    </Sheet>
  )
}

function PlanOptions({
  date,
  routines,
  plan,
  colors,
  onClose,
}: Pick<PlanCalendarProps, 'routines' | 'plan'> & { colors: Colors; date: Date; onClose: () => void }) {
  const [scope, setScope] = useState<Scope>('week')
  const key = toDayKey(date)
  const changed = plan.dayPlans.some(({ day }) => day === key)
  const current = routineOn(date, plan, routines)

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action()
      onClose()
    } catch {
      toast.error('No se ha podido guardar el cambio.')
    }
  }
  const choose = (routineId: string | null) =>
    void run(() => (scope === 'week' ? assignRoutine(date.getDay(), routineId) : planDay(key, routineId)))

  return (
    <>
      <SegmentedControl<Scope>
        label="Cuándo se aplica"
        options={[
          { value: 'week', label: `Todos los ${plural(date.getDay())}` },
          { value: 'day', label: 'Solo este día' },
        ]}
        value={scope}
        onChange={setScope}
      />
      <ListGroup title="Qué toca">
        {routines.map((routine) => (
          <ListRow
            key={routine.id}
            icon={<Mark routine={routine} colors={colors} />}
            label={routine.name}
            trailing={routine.id === current?.id ? <Check size={20} weight="bold" aria-label="Elegida" /> : undefined}
            onClick={() => choose(routine.id)}
          />
        ))}
        <ListRow
          label="Descanso"
          trailing={current ? undefined : <Check size={20} weight="bold" aria-label="Elegido" />}
          onClick={() => choose(null)}
        />
      </ListGroup>
      {changed && (
        <Button variant="secondary" onClick={() => void run(() => resetDay(key))}>
          Volver a lo habitual de los {plural(date.getDay())}
        </Button>
      )}
    </>
  )
}

/** Mes completo con la rutina de cada día. Los días pasados solo enseñan lo que se entrenó. */
export function PlanCalendar({ now, weekStart, routines, plan, sessions, exercises }: PlanCalendarProps) {
  const [month, setMonth] = useState(() => periodOf('month', now))
  const [selected, setSelected] = useState(() => now)
  const [editing, setEditing] = useState<Date | null>(null)
  const colors = useMemo(() => routineColors(routines, exercises), [routines, exercises])
  const today = toDayKey(now)
  const { start } = month

  const total = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  const days = Array.from({ length: total }, (_, index) => new Date(start.getFullYear(), start.getMonth(), index + 1))
  const offset = Math.round((start.getTime() - startOfWeek(start, weekStart).getTime()) / 86_400_000)
  const finished = sessions.filter(({ finishedAt }) => finishedAt)

  const selectedKey = toDayKey(selected)
  const planned = selectedKey >= today ? routineOn(selected, plan, routines) : null
  const done = finished.filter(({ day }) => day === selectedKey)
  const visible = routines.filter((routine) => days.some((day) => {
      const key = toDayKey(day)
      const sessionsThatDay = finished.filter((session) => session.day === key)
      if (sessionsThatDay.length > 0) return sessionsThatDay.some(({ routineId }) => routineId === routine.id)
      return key >= today && routineOn(day, plan, routines)?.id === routine.id
    }))

  const move = (steps: number) => {
    const next = shiftPeriod(month, steps)
    setMonth(next)
    setSelected(next.start.getTime() === periodOf('month', now).start.getTime() ? now : next.start)
  }

  return (
    <section aria-label="Calendario">
      <Surface className={css.card}>
        <div className={css.navigator}>
          <IconButton label="Mes anterior" onClick={() => move(-1)}>
            <CaretLeft size={18} weight="bold" />
          </IconButton>
          <h2 aria-live="polite">{periodLabel(month)}</h2>
          <IconButton label="Mes siguiente" onClick={() => move(1)}>
            <CaretRight size={18} weight="bold" />
          </IconButton>
        </div>

        <div className={css.weekdays} aria-hidden="true">
          {weekDays(start, weekStart).map((day) => (
            <span key={day.getDay()}>{formatWeekday(day)}</span>
          ))}
        </div>
        <div className={css.days}>
          {days.map((day, index) => {
            const key = toDayKey(day)
            const session = finished.find((other) => other.day === key)
            // Las sesiones libres o de rutinas borradas van con el color de la app.
            const routine = session
              ? routines.find(({ id }) => id === session.routineId)
              : key >= today
                ? routineOn(day, plan, routines)
                : null
            return (
              <button
                key={key}
                type="button"
                style={{ ...(routine && colorOf(routine, colors)), ...(index === 0 && { gridColumnStart: offset + 1 }) }}
                className={cx(
                  css.day,
                  session ? css.trained : routine && css.planned,
                  key === today && css.today,
                  key === selectedKey && css.selected,
                )}
                aria-pressed={key === selectedKey}
                aria-label={[formatLongDate(day), session && 'entrenado', session?.title ?? routine?.name].filter(Boolean).join(', ')}
                onClick={() => setSelected(day)}
              >
                {day.getDate()}
                {!session && routine && <i />}
              </button>
            )
          })}
        </div>

        {visible.length > 0 && (
          <ul className={css.legend} aria-label="Rutinas de este mes">
            {visible.map((routine) => (
              <li key={routine.id}>
                <i style={colorOf(routine, colors)} />
                {routine.name}
              </li>
            ))}
          </ul>
        )}

        <div className={css.detail} aria-live="polite">
          <div>
            <span>{selectedKey === today ? 'Hoy' : formatLongDate(selected)}</span>
            {done.map((session) => (
              <Link key={session.id} to={`/entrenamientos/sesiones/${session.id}`}>
                {session.title}, {sessionMinutes(session)} min
                <CaretRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            ))}
            {planned && done.length === 0 && (
              <Link to={`/entrenamientos/rutina/${planned.id}`}>
                {planned.name}
                <CaretRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            )}
            {!planned && done.length === 0 && <strong>{selectedKey < today ? 'Sin sesión registrada' : 'Descanso'}</strong>}
          </div>
          {selectedKey >= today && done.length === 0 && routines.length > 0 && (
            <Button variant="soft" size="compact" onClick={() => setEditing(selected)}>
              Cambiar
            </Button>
          )}
        </div>
        {routines.length === 0 && <p className={css.hint}>Cuando tengas una rutina podrás ponerla en los días que quieras.</p>}
      </Surface>
      <PlanSheet colors={colors} date={editing} routines={routines} plan={plan} onClose={() => setEditing(null)} />
    </section>
  )
}

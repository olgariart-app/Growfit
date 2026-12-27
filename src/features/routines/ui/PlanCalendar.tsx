import { CaretLeft, CaretRight, Check } from '@phosphor-icons/react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import type { Routine, Session, WeekStart } from '@/core/db/schema'
import { formatLongDate, formatWeekday, startOfWeek, toDayKey, weekDays } from '@/core/lib/dates'
import { weekdayNames } from '@/core/lib/labels'
import { Button, IconButton, ListGroup, ListRow, SegmentedControl, Sheet, Surface, cx, toast } from '@/design'
import { periodLabel, periodOf, shiftPeriod } from '@/features/progress/domain/period'
import { sessionMinutes } from '@/features/session/domain/session'
import { assignRoutine, planDay, resetDay, type Plan } from '../data'
import { initials, routineColor, routineOn } from '../domain/calendar'
import css from './PlanCalendar.module.css'

interface PlanCalendarProps {
  now: Date
  weekStart: WeekStart
  routines: Routine[]
  plan: Plan
  sessions: Session[]
}

const plural = (weekday: number) => {
  const name = weekdayNames[weekday]?.toLowerCase() ?? ''
  return name.endsWith('s') ? name : `${name}s`
}

const colorOf = (routine: Routine, routines: Routine[]) =>
  ({ '--routine': `var(--routine-${routineColor(routine, routines)})` }) as CSSProperties

function Mark({ routine, routines }: { routine: Routine; routines: Routine[] }) {
  return (
    <span className={css.routine} style={colorOf(routine, routines)}>
      {initials(routine.name)}
    </span>
  )
}

type Scope = 'week' | 'day'

function PlanSheet({
  date,
  routines,
  plan,
  onClose,
}: Pick<PlanCalendarProps, 'routines' | 'plan'> & { date: Date | null; onClose: () => void }) {
  return (
    <Sheet open={date !== null} onClose={onClose} title={date ? formatLongDate(date) : ''}>
      {date && <PlanOptions date={date} routines={routines} plan={plan} onClose={onClose} />}
    </Sheet>
  )
}

function PlanOptions({ date, routines, plan, onClose }: Pick<PlanCalendarProps, 'routines' | 'plan'> & { date: Date; onClose: () => void }) {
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
            icon={<Mark routine={routine} routines={routines} />}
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
export function PlanCalendar({ now, weekStart, routines, plan, sessions }: PlanCalendarProps) {
  const [month, setMonth] = useState(() => periodOf('month', now))
  const [selected, setSelected] = useState(() => now)
  const [editing, setEditing] = useState<Date | null>(null)
  const today = toDayKey(now)
  const { start } = month

  const total = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  const days = Array.from({ length: total }, (_, index) => new Date(start.getFullYear(), start.getMonth(), index + 1))
  const offset = Math.round((start.getTime() - startOfWeek(start, weekStart).getTime()) / 86_400_000)
  const finished = sessions.filter(({ finishedAt }) => finishedAt)

  const selectedKey = toDayKey(selected)
  const planned = selectedKey >= today ? routineOn(selected, plan, routines) : null
  const done = finished.filter(({ day }) => day === selectedKey)
  const visible = routines.filter((routine) => days.some((day) => toDayKey(day) >= today && routineOn(day, plan, routines)?.id === routine.id))

  const move = (steps: number) => {
    const next = shiftPeriod(month, steps)
    setMonth(next)
    setSelected(next.start.getTime() === periodOf('month', now).start.getTime() ? now : next.start)
  }

  return (
    <section className={css.section}>
      <h2>Calendario</h2>
      <Surface className={css.card}>
        <div className={css.navigator}>
          <IconButton label="Mes anterior" onClick={() => move(-1)}>
            <CaretLeft size={18} weight="bold" />
          </IconButton>
          <h3 aria-live="polite">{periodLabel(month)}</h3>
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
            const trained = finished.some((session) => session.day === key)
            const routine = key >= today && !trained ? routineOn(day, plan, routines) : null
            return (
              <button
                key={key}
                type="button"
                style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
                className={cx(css.day, key < today && css.past, key === today && css.today, key === selectedKey && css.selected)}
                aria-pressed={key === selectedKey}
                aria-label={[formatLongDate(day), trained && 'entrenado', routine?.name].filter(Boolean).join(', ')}
                onClick={() => setSelected(day)}
              >
                {day.getDate()}
                {trained ? (
                  <span className={css.trained}>
                    <Check size={12} weight="bold" />
                  </span>
                ) : (
                  routine && <Mark routine={routine} routines={routines} />
                )}
              </button>
            )
          })}
        </div>

        {visible.length > 0 && (
          <ul className={css.legend} aria-label="Rutinas de este mes">
            {visible.map((routine) => (
              <li key={routine.id}>
                <Mark routine={routine} routines={routines} />
                {routine.name}
              </li>
            ))}
          </ul>
        )}

        <div className={css.detail} aria-live="polite">
          <strong>{formatLongDate(selected)}</strong>
          {done.map((session) => (
            <Link key={session.id} to={`/entrenamientos/sesiones/${session.id}`}>
              {session.title}, {sessionMinutes(session)} min
              <CaretRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          ))}
          {selectedKey < today && done.length === 0 && <p>Sin sesión registrada</p>}
          {selectedKey >= today && (
            <>
              {planned ? (
                <Link to={`/entrenamientos/rutina/${planned.id}`}>
                  {planned.name}
                  <CaretRight size={14} weight="bold" aria-hidden="true" />
                </Link>
              ) : (
                done.length === 0 && <p>Descanso</p>
              )}
              {routines.length > 0 ? (
                <Button variant="secondary" size="compact" onClick={() => setEditing(selected)}>
                  Cambiar lo que toca
                </Button>
              ) : (
                <p>Cuando tengas una rutina podrás ponerla en los días que quieras.</p>
              )}
            </>
          )}
        </div>
      </Surface>
      <PlanSheet date={editing} routines={routines} plan={plan} onClose={() => setEditing(null)} />
    </section>
  )
}

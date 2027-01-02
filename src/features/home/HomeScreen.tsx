import { Link } from 'react-router'
import { usePreferences, useProfile } from '@/core/db/settings'
import { addDays, formatLongDate, greeting, toDayKey } from '@/core/lib/dates'
import { weekdayNames } from '@/core/lib/labels'
import { formatWeight } from '@/core/lib/units'
import { useNow } from '@/core/lib/useNow'
import { ListGroup, Screen } from '@/design'
import { ExamplesNotice } from '@/features/examples/ExamplesNotice'
import { useExercises } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { useGoals, usePauses } from '@/features/goals/data'
import { weekProgress, type WeekProgress } from '@/features/goals/domain/goals'
import { useCultivation } from '@/features/growth/data'
import { usePlan, useRoutines } from '@/features/routines/data'
import { pendingActivities } from '@/features/activities/domain/pending'
import { nextWorkout, routineOn } from '@/features/routines/domain/calendar'
import { setsText } from '@/features/routines/domain/routine'
import { useSessions } from '@/features/session/data'
import { SessionRows } from '@/features/session/ui/SessionRows'
import { ActivityCheck } from './ActivityCheck'
import { cheer } from './domain/message'
import { PlantHeader } from './PlantHeader'
import { StartOther } from './StartOther'
import { TodayCard } from './TodayCard'
import { WeekCards } from './WeekCards'
import css from './HomeScreen.module.css'

const LATEST = 3
const SHOWN = 3

/** Lo que falta, siempre en positivo. */
function weekMessage({ goal, done, pause }: WeekProgress, trainsToday: boolean): string {
  if (pause) return 'Semana en pausa. Descansa sin prisa.'
  if (goal === null) return 'Tu entrenamiento, a tu ritmo.'
  const left = goal - done
  if (left <= 0) return 'Objetivo de la semana cumplido.'
  if (left === 1) return trainsToday ? 'Con la de hoy completas la semana.' : 'Te falta una sesión esta semana.'
  return `Te faltan ${left} sesiones esta semana.`
}

export function HomeScreen() {
  const now = useNow()
  const preferences = usePreferences()
  const name = useProfile()?.name
  const sessions = useSessions()
  const plan = usePlan()
  const routines = useRoutines()
  const exercises = useExercises()
  const goals = useGoals()
  const pauses = usePauses()
  const cultivation = useCultivation()

  const title = name ? `Hola, ${name}` : greeting(now)
  if (!preferences || !sessions || !plan || !routines || !exercises || !goals || !pauses || !cultivation) {
    return (
      <Screen eyebrow={formatLongDate(now)} title={title}>
        {null}
      </Screen>
    )
  }

  const { weekStart, weightUnit } = preferences
  const active = sessions.find(({ finishedAt }) => !finishedAt) ?? null
  const pending = pendingActivities(plan, routines, sessions, now)
  const asking = pending.some(({ day }) => day === toDayKey(now))
  const next = nextWorkout(plan, routines, sessions, now)
  const date = next?.date ?? now
  const key = toDayKey(date)
  const isToday = next !== null && key === toDayKey(now)
  const day = key === toDayKey(addDays(now, 1)) ? 'mañana' : `el ${(weekdayNames[date.getDay()] ?? '').toLowerCase()}`
  const progress = weekProgress(now, weekStart, { sessions, goals, pauses })
  const plant = cultivation.current?.plant
  const phrase = cheer(now, {
    trainsToday: isToday || asking,
    trainedToday: sessions.some(({ day, finishedAt }) => finishedAt && day === toDayKey(now)),
    paused: Boolean(progress.pause),
  })
  const week = weekMessage(progress, isToday)
  const latest = sessions
    .filter(({ finishedAt }) => finishedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, LATEST)

  return (
    <Screen
      eyebrow={formatLongDate(now)}
      title={title}
      subtitle={
        <>
          <span className={css.cheer}>{phrase}</span>
          {week}
        </>
      }
      header={plant && <PlantHeader plant={plant} date={formatLongDate(now)} title={title} cheer={phrase} week={week} />}
    >
      <ExamplesNotice />
      <WeekCards
        now={now}
        weekStart={weekStart}
        sessions={sessions}
        progress={progress}
        routineFor={(when) => routineOn(when, plan, routines)}
        exercises={exercises.map}
      />
      {pending.map(({ day, routine }) => (
        <ActivityCheck key={`${day} ${routine.id}`} day={day} routine={routine} now={now} />
      ))}
      {/* La actividad de hoy ya tiene su tarjeta. */}
      {(active || !asking) && (
        <TodayCard
          active={active}
          next={next}
          when={isToday ? 'Rutina de hoy' : `Próxima rutina, ${day}`}
          isToday={isToday}
          hasRoutines={routines.length > 0}
          exercises={exercises.map}
        />
      )}
      {!active && <StartOther routines={routines} today={isToday ? next.routine.id : null} exercises={exercises.map} now={now} />}

      {!active && !asking && next && next.routine.exercises.length > 0 && (
        <section className={css.exercises}>
          <header>
            <h2>{isToday ? 'Ejercicios de hoy' : `Ejercicios para ${day}`}</h2>
            {next.routine.exercises.length > SHOWN && (
              <Link to={`/entrenamientos/rutina/${next.routine.id}`} className={css.textButton}>
                Ver los {next.routine.exercises.length}
              </Link>
            )}
          </header>
          <ul>
            {next.routine.exercises.slice(0, SHOWN).map((item) => {
              const exercise = exercises.map.get(item.exerciseId)
              return (
                <li key={item.id}>
                  <Link to={`/entrenamientos/ejercicios/${item.exerciseId}`}>
                    <ExerciseThumb exercise={exercise} size={48} />
                    <span className={css.name}>
                      <strong>{exercise?.name}</strong>
                      <span>{setsText(item)}</span>
                    </span>
                    {item.weightKg > 0 && <span className={css.weight}>{formatWeight(item.weightKg, weightUnit)}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {latest.length > 0 && (
        <ListGroup title="Últimas sesiones">
          <SessionRows sessions={latest} now={now} />
        </ListGroup>
      )}
    </Screen>
  )
}

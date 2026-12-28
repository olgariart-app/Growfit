import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import type { BodyWeight, Goal, Pause, Preferences, Session, TrainingProfile } from '@/core/db/schema'
import { usePreferences, useTraining } from '@/core/db/settings'
import { fromDayKey, toDayKey } from '@/core/lib/dates'
import { useNow } from '@/core/lib/useNow'
import { Screen } from '@/design'
import { timing } from '@/design/motion'
import { ActivityTotals } from '@/features/activities/ui/ActivityTotals'
import { useGoals, usePauses } from '@/features/goals/data'
import { useSessions } from '@/features/session/data'
import { useBodyWeights } from '@/features/weight/data'
import { WeightCard } from '@/features/weight/ui/WeightCard'
import { highlightOf } from './domain/highlight'
import { comparePeriods, exerciseEvolutions, periodRecords, trainingWeeks } from './domain/evolution'
import { periodFromKey, periodKey, periodOf, type Period } from './domain/period'
import { lastTrained, sessionsByMonth, sessionsIn, summarize, weeklySets } from './domain/stats'
import { Consistency } from './ui/Consistency'
import { ExerciseList } from './ui/ExerciseList'
import { HighlightCard } from './ui/HighlightCard'
import { MuscleChart } from './ui/MuscleChart'
import { PeriodComparison } from './ui/PeriodComparison'
import { PeriodPicker } from './ui/PeriodPicker'
import { Records } from './ui/Records'
import { SessionCalendar } from './ui/SessionCalendar'
import { SummaryStats } from './ui/SummaryStats'
import { YearChart } from './ui/YearChart'
import css from './ui/Progress.module.css'

interface StatisticsProps {
  period: Period
  now: Date
  sessions: Session[]
  goals: Goal[]
  pauses: Pause[]
  weights: BodyWeight[]
  preferences: Preferences
  training: TrainingProfile
  onPeriod: (period: Period) => void
}

function Statistics({ period, now, sessions, goals, pauses, weights, preferences, training, onPeriod }: StatisticsProps) {
  const { weightUnit: unit, weekStart } = preferences
  const summary = summarize(sessions, period, now)
  // Recorren todo el historial de cada ejercicio: no hace falta repetirlo cada minuto.
  const records = useMemo(() => periodRecords(sessions, period), [sessions, period])
  const evolutions = useMemo(() => exerciseEvolutions(sessions, period), [sessions, period])

  return (
    <motion.div
      className={css.period}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={timing.tab}
    >
      <SummaryStats summary={summary} unit={unit} />
      {period.kind === 'month' && <SessionCalendar month={period} now={now} weekStart={weekStart} sessions={sessions} />}
      <PeriodComparison comparison={comparePeriods(sessions, period, now)} unit={unit} />
      <Consistency
        weeks={trainingWeeks(period, now, weekStart, { sessions, goals, pauses })}
        detailed={period.kind === 'month'}
      />
      <ActivityTotals sessions={sessionsIn(sessions, period)} />
      {period.kind === 'year' && (
        <YearChart
          year={period.start.getFullYear()}
          now={now}
          months={sessionsByMonth(sessions, period.start.getFullYear())}
          onSelectMonth={(month) => onPeriod(periodOf('month', month))}
        />
      )}
      <WeightCard entries={weights} period={period} unit={unit} />
      <Records records={records} unit={unit} />
      <MuscleChart
        shares={weeklySets(sessionsIn(sessions, period), summary.weeks)}
        last={lastTrained(sessions)}
        now={now}
        figure={training.bodyFigure}
        showReference={training.level !== 'beginner'}
      />
      <ExerciseList evolutions={evolutions} unit={unit} />
    </motion.div>
  )
}

/** El mes o el año elegido se conserva al abrir un ejercicio y volver. */
let lastPeriod: string | null = null

export function ProgressScreen() {
  const now = useNow()
  const preferences = usePreferences()
  const training = useTraining()
  const sessions = useSessions()
  const goals = useGoals()
  const pauses = usePauses()
  const weights = useBodyWeights()
  const [chosen, setChosen] = useState(lastPeriod)
  const key = chosen ?? periodKey(periodOf('month', now))
  const period = useMemo(() => periodFromKey(key) ?? periodOf('month', new Date()), [key])
  const setPeriod = (next: Period) => {
    lastPeriod = periodKey(next)
    setChosen(lastPeriod)
  }

  const today = toDayKey(now)
  // Recorre todo el historial: basta con una vez al día o cuando cambian los datos.
  const highlight = useMemo(
    () =>
      sessions && goals && pauses && preferences
        ? highlightOf({ sessions, goals, pauses, weekStart: preferences.weekStart, unit: preferences.weightUnit }, fromDayKey(today))
        : null,
    [sessions, goals, pauses, preferences, today],
  )

  return (
    <Screen title="Progreso">
      {highlight && <HighlightCard highlight={highlight} />}
      <div className={css.toolbar}>
        <PeriodPicker period={period} now={now} onChange={setPeriod} />
        {sessions && !sessions.some(({ finishedAt }) => finishedAt) && (
          <p className={css.notice}>
            Aún no hay sesiones, por eso todo está a cero. Se llenará con tu primer entrenamiento.
          </p>
        )}
      </div>

      {sessions && goals && pauses && weights && preferences && training && (
        <Statistics
          key={periodKey(period)}
          {...{ period, now, sessions, goals, pauses, weights, preferences, training }}
          onPeriod={setPeriod}
        />
      )}
    </Screen>
  )
}

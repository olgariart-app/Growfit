import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { useState } from 'react'
import { db } from '@/core/db/database'
import { usePreferences } from '@/core/db/settings'
import { useNow } from '@/core/lib/useNow'
import { Screen } from '@/design'
import { timing } from '@/design/motion'
import { periodOf, type Period } from './domain/period'
import { sessionsByMonth, sessionsIn, setsByMuscle, summarize } from './domain/stats'
import { MonthCalendar } from './ui/MonthCalendar'
import { MuscleChart } from './ui/MuscleChart'
import { PeriodPicker } from './ui/PeriodPicker'
import { SummaryStats } from './ui/SummaryStats'
import { YearChart } from './ui/YearChart'
import css from './ui/Progress.module.css'

export function ProgressScreen() {
  const now = useNow()
  const preferences = usePreferences()
  const sessions = useLiveQuery(() => db.sessions.toArray(), [])
  const [period, setPeriod] = useState<Period>(() => periodOf('month', now))

  return (
    <Screen title="Progreso">
      <div className={css.toolbar}>
        <PeriodPicker period={period} now={now} onChange={setPeriod} />
        {sessions?.length === 0 && (
          <p className={css.notice}>
            Aún no hay sesiones, por eso todo está a cero. Podrás registrarlas en la fase 2 y se verán aquí.
          </p>
        )}
      </div>

      {sessions && preferences && (
        <motion.div
          key={`${period.kind}-${period.start.getTime()}`}
          className={css.period}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={timing.tab}
        >
          {period.kind === 'month' ? (
            <MonthCalendar
              month={period.start}
              now={now}
              weekStart={preferences.weekStart}
              sessions={sessionsIn(sessions, period)}
            />
          ) : (
            <YearChart
              year={period.start.getFullYear()}
              now={now}
              months={sessionsByMonth(sessions, period.start.getFullYear())}
              onSelectMonth={(month) => setPeriod(periodOf('month', month))}
            />
          )}
          <SummaryStats summary={summarize(sessions, period, now)} unit={preferences.weightUnit} />
          <MuscleChart shares={setsByMuscle(sessionsIn(sessions, period))} />
        </motion.div>
      )}
    </Screen>
  )
}

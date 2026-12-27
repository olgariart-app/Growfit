import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { useState } from 'react'
import { db } from '@/core/db/database'
import { usePreferences } from '@/core/db/settings'
import { useNow } from '@/core/lib/useNow'
import { IconButton, Screen, SegmentedControl, type Option } from '@/design'
import { timing } from '@/design/motion'
import { isCurrentPeriod, periodLabel, periodOf, shiftPeriod, type Period, type PeriodKind } from './domain/period'
import { sessionsByMonth, sessionsIn, setsByMuscle, summarize } from './domain/stats'
import { MonthCalendar } from './ui/MonthCalendar'
import { MuscleChart } from './ui/MuscleChart'
import { SummaryStats } from './ui/SummaryStats'
import { YearChart } from './ui/YearChart'
import css from './ui/Progress.module.css'

const kinds: Option<PeriodKind>[] = [
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
]

export function ProgressScreen() {
  const now = useNow()
  const preferences = usePreferences()
  const sessions = useLiveQuery(() => db.sessions.toArray(), [])
  const [period, setPeriod] = useState<Period>(() => periodOf('month', now))

  /** Al pasar de año a mes se abre el mes actual, o enero si el año es otro. */
  const changeKind = (kind: PeriodKind) => {
    const sameYear = period.start.getFullYear() === now.getFullYear()
    setPeriod(periodOf(kind, kind === 'month' && sameYear ? now : period.start))
  }

  return (
    <Screen title="Progreso">
      <div className={css.toolbar}>
        <div className={css.kind}>
          <SegmentedControl label="Periodo" options={kinds} value={period.kind} onChange={changeKind} />
        </div>
        <div className={css.navigator}>
          <IconButton label="Periodo anterior" onClick={() => setPeriod(shiftPeriod(period, -1))}>
            <CaretLeft size={18} weight="bold" />
          </IconButton>
          <h2 aria-live="polite">{periodLabel(period)}</h2>
          <IconButton
            label="Periodo siguiente"
            disabled={isCurrentPeriod(period, now)}
            onClick={() => setPeriod(shiftPeriod(period, 1))}
          >
            <CaretRight size={18} weight="bold" />
          </IconButton>
        </div>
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

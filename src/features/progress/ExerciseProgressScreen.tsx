import { useParams } from 'react-router'
import { usePreferences } from '@/core/db/settings'
import { plural } from '@/core/lib/labels'
import { Screen } from '@/design'
import { useSessions } from '@/features/session/data'
import { exerciseHistory } from '@/features/session/domain/history'
import { ExerciseCharts, ExerciseSessions } from './ui/ExerciseCharts'
import css from './ui/Evolution.module.css'

/** Funciona también con ejercicios propios ya borrados: todo sale de las sesiones. */
export function ExerciseProgressScreen() {
  const { id = '' } = useParams()
  const sessions = useSessions()
  const unit = usePreferences()?.weightUnit
  if (!sessions || !unit) return <Screen title="Ejercicio" back="/progreso">{null}</Screen>

  const history = exerciseHistory(sessions, id)
  const latest = history[0]?.exercise
  if (!latest) {
    return (
      <Screen title="Ejercicio" back="/progreso">
        <p className={css.note}>No hay sesiones con este ejercicio.</p>
      </Screen>
    )
  }
  return (
    <Screen title={latest.name} subtitle={`Lo has hecho ${plural(history.length, 'vez', 'veces')}.`} back="/progreso">
      <ExerciseCharts history={history} unit={unit} />
      <section className={css.all}>
        <h2>Todas las sesiones</h2>
        <ExerciseSessions history={history} unit={unit} />
      </section>
    </Screen>
  )
}

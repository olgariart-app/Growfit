import { usePreferences, useBody } from '@/core/db/settings'
import { Screen, Surface } from '@/design'
import { useBodyWeights, useMeasurements } from './data'
import { BodyHistory, CompositionCard, MassIndexCard } from './ui/BodyIndexes'
import { WeightChart } from './ui/WeightChart'
import css from './ui/Weight.module.css'

/** Solo enseña lo registrado: se apunta y se corrige en Perfil, en «Datos corporales». */
export function BodyWeightScreen() {
  const entries = useBodyWeights()
  const measurements = useMeasurements()
  const body = useBody()
  const unit = usePreferences()?.weightUnit
  if (!entries || !measurements || !body || !unit) return <Screen title="Datos corporales" back="/progreso">{null}</Screen>
  const shared = { body, entries, unit, measurements }

  return (
    <Screen
      title="Datos corporales"
      subtitle="El peso varía cada día por el agua y la comida. Fíjate en la tendencia. Se apuntan y se corrigen en Perfil."
      back="/progreso"
    >
      <Surface className={css.card}>
        <h2>Peso corporal</h2>
        {entries.length > 0 ? <WeightChart points={entries} unit={unit} /> : <p className={css.note}>Aún no hay registros.</p>}
      </Surface>
      <CompositionCard {...shared} />
      <MassIndexCard {...shared} />
      <BodyHistory {...shared} />
    </Screen>
  )
}

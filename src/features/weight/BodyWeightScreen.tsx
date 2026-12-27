import { useState } from 'react'
import type { BodyWeight } from '@/core/db/schema'
import { usePreferences } from '@/core/db/settings'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { formatWeight } from '@/core/lib/units'
import { Button, ListGroup, ListRow, Screen, Surface } from '@/design'
import { useBodyWeights } from './data'
import { BodyIndexes } from './ui/BodyIndexes'
import { WeightChart } from './ui/WeightChart'
import { WeightSheet } from './ui/WeightSheet'
import css from './ui/Weight.module.css'

export function BodyWeightScreen() {
  const entries = useBodyWeights()
  const unit = usePreferences()?.weightUnit
  const [sheet, setSheet] = useState<{ editing?: BodyWeight } | null>(null)
  if (!entries || !unit) return <Screen title="Peso corporal" back="/progreso">{null}</Screen>

  return (
    <Screen
      title="Peso corporal"
      subtitle="Varía cada día por el agua y la comida. Fíjate en la tendencia."
      back="/progreso"
      footer={
        <Button block onClick={() => setSheet({})}>
          Apuntar peso
        </Button>
      }
    >
      {entries.length > 0 ? (
        <>
          <Surface className={css.card}>
            <WeightChart points={entries} unit={unit} />
          </Surface>
          <BodyIndexes entries={entries} unit={unit} />
          <ListGroup title="Pesos apuntados" note="Toca uno para corregirlo o borrarlo.">
            {entries.toReversed().map((entry) => (
              <ListRow
                key={entry.day}
                label={formatWeight(entry.weightKg, unit)}
                detail={formatDay(fromDayKey(entry.day))}
                onClick={() => setSheet({ editing: entry })}
              />
            ))}
          </ListGroup>
        </>
      ) : (
        <>
          <p className={css.note}>Aún no hay registros.</p>
          <BodyIndexes entries={entries} unit={unit} />
        </>
      )}
      <WeightSheet open={sheet !== null} entries={entries} unit={unit} editing={sheet?.editing} onClose={() => setSheet(null)} />
    </Screen>
  )
}

import { Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import type { BodyWeight, Measurement } from '@/core/db/schema'
import { useBody, usePreferences } from '@/core/db/settings'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { formatCm } from '@/core/lib/units'
import { Button, ListGroup, ListRow, Screen } from '@/design'
import { useBodyWeights, useMeasurements } from './data'
import { HeightSheet } from './ui/HeightSheet'
import { MeasurementSheet } from './ui/MeasurementSheet'
import { RecentList } from './ui/RecentList'
import { WeightSheet } from './ui/WeightSheet'
import css from './ui/Weight.module.css'

type Panel = { kind: 'height' } | { kind: 'weight'; editing?: BodyWeight } | { kind: 'tape'; editing?: Measurement }

const dayName = (day: string) => formatDay(fromDayKey(day))

/** El único sitio donde se apuntan. Aquí van por fecha, sin cifras: verlas y compararlas es cosa de Progreso. */
export function BodyDataScreen() {
  const entries = useBodyWeights()
  const measurements = useMeasurements()
  const body = useBody()
  const unit = usePreferences()?.weightUnit
  const [panel, setPanel] = useState<Panel | null>(null)
  if (!entries || !measurements || !body || !unit) return <Screen title="Datos corporales" back="/perfil">{null}</Screen>
  const close = () => setPanel(null)

  return (
    <Screen title="Datos corporales" subtitle="Apúntalos y corrígelos aquí. Su evolución está en Progreso." back="/perfil">
      <div className={css.add}>
        <Button icon={<Plus size={19} weight="bold" />} onClick={() => setPanel({ kind: 'weight' })}>
          Peso
        </Button>
        <Button icon={<Plus size={19} weight="bold" />} onClick={() => setPanel({ kind: 'tape' })}>
          Medidas
        </Button>
      </div>
      <p className={css.note}>Con tus medidas de cuello, cintura y cadera se estima el porcentaje de grasa. Una vez a la semana o al mes basta.</p>
      <ListGroup>
        <ListRow label="Altura" detail={body.heightCm ? formatCm(body.heightCm) : 'Sin indicar'} onClick={() => setPanel({ kind: 'height' })} />
      </ListGroup>
      <RecentList
        title="Pesos apuntados"
        note="Toca una fecha para corregirla o borrarla."
        rows={entries.toReversed().map((entry) => ({
          id: entry.day,
          label: dayName(entry.day),
          onClick: () => setPanel({ kind: 'weight', editing: entry }),
        }))}
      />
      <RecentList
        title="Medidas apuntadas"
        note="Toca una fecha para corregirla o borrarla."
        rows={measurements.toReversed().map((entry) => ({
          id: entry.day,
          label: dayName(entry.day),
          onClick: () => setPanel({ kind: 'tape', editing: entry }),
        }))}
      />
      <HeightSheet open={panel?.kind === 'height'} heightCm={body.heightCm} onClose={close} />
      <WeightSheet
        open={panel?.kind === 'weight'}
        entries={entries}
        unit={unit}
        editing={panel?.kind === 'weight' ? panel.editing : undefined}
        onClose={close}
      />
      <MeasurementSheet
        open={panel?.kind === 'tape'}
        body={body}
        entries={measurements}
        editing={panel?.kind === 'tape' ? panel.editing : undefined}
        onClose={close}
      />
    </Screen>
  )
}

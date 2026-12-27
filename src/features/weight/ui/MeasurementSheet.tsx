import { useState } from 'react'
import type { BodyFormula, BodyProfile, Measurement } from '@/core/db/schema'
import { saveBody } from '@/core/db/settings'
import { toDayKey } from '@/core/lib/dates'
import { fieldNumber } from '@/core/lib/numbers'
import { Button, Sheet, SingleChips, TextField, toast, type Option } from '@/design'
import { deleteMeasurement, saveMeasurement } from '../data'
import { HEIGHT_LIMITS, HIP_LIMITS, NECK_LIMITS, WAIST_LIMITS, bodyFat } from '../domain/composition'
import { CmField, parseCm } from './CmField'
import css from './Weight.module.css'

const formulas: Option<BodyFormula>[] = [
  { value: 'female', label: 'Mujer' },
  { value: 'male', label: 'Hombre' },
]

interface MeasurementFormProps {
  body: BodyProfile
  entries: Measurement[]
  editing?: Measurement
  onClose: () => void
}

function MeasurementForm({ body, entries, editing, onClose }: MeasurementFormProps) {
  const today = toDayKey(new Date())
  const [day, setDay] = useState(editing?.day ?? today)
  const [formula, setFormula] = useState<BodyFormula | null>(body.formula ?? null)
  const [height, setHeight] = useState(fieldNumber(body.heightCm ?? 0))
  const [neck, setNeck] = useState(fieldNumber(editing?.neckCm ?? 0))
  const [waist, setWaist] = useState(fieldNumber(editing?.waistCm ?? 0))
  const [hip, setHip] = useState(fieldNumber(editing?.hipCm ?? 0))

  const heightCm = parseCm(height, HEIGHT_LIMITS)
  const neckCm = parseCm(neck, NECK_LIMITS)
  const waistCm = parseCm(waist, WAIST_LIMITS)
  const hipCm = parseCm(hip, HIP_LIMITS) ?? undefined
  const complete = formula !== null && heightCm !== null && neckCm !== null && waistCm !== null && (formula === 'male' || hipCm !== undefined)
  const possible = complete && bodyFat(formula, heightCm, { neckCm, waistCm, hipCm }) !== null
  const replaces = day !== editing?.day && entries.some((entry) => entry.day === day)

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action()
      onClose()
      toast.success(message)
    } catch {
      toast.error('No se ha podido guardar el cambio.')
    }
  }

  return (
    <form
      className={css.form}
      onSubmit={(event) => {
        event.preventDefault()
        if (!possible) return
        void run(async () => {
          await saveMeasurement({ day, neckCm, waistCm, ...(hipCm !== undefined && { hipCm }) }, editing?.day)
          await saveBody({ heightCm, formula })
        }, 'Medidas guardadas')
      }}
    >
      <div className={css.formula}>
        <SingleChips<BodyFormula> label="Fórmula" clearable options={formulas} value={formula} onChange={setFormula} />
        <p className={css.note}>Elige la fórmula: cambian las medidas que pide y dónde se toman. Solo se usa para este cálculo.</p>
      </div>
      {!body.heightCm && <CmField label="Altura" hint="Sin zapatos." limits={HEIGHT_LIMITS} text={height} onChange={setHeight} />}
      <CmField label="Cuello" hint="Justo por debajo de la nuez." limits={NECK_LIMITS} text={neck} onChange={setNeck} />
      <CmField
        label="Cintura"
        hint={formula === 'male' ? 'A la altura del ombligo.' : formula === 'female' ? 'En la parte más estrecha.' : undefined}
        limits={WAIST_LIMITS}
        text={waist}
        onChange={setWaist}
      />
      {formula === 'female' && (
        <CmField label="Cadera" hint="En la parte más ancha." limits={HIP_LIMITS} text={hip} onChange={setHip} />
      )}
      <TextField
        label="Día"
        type="date"
        required
        max={today}
        value={day}
        hint={replaces ? 'Ese día ya tiene medidas. Se sustituirán.' : undefined}
        onChange={(event) => setDay(event.target.value)}
      />
      {complete && !possible && <p className={css.note}>Con estas medidas no sale un resultado posible. Revisa que estén bien.</p>}
      <Button type="submit" block disabled={!possible || !day || day > today}>
        Guardar
      </Button>
      {editing && (
        <Button variant="secondary" block onClick={() => void run(() => deleteMeasurement(editing.day), 'Medidas borradas')}>
          Borrar estas medidas
        </Button>
      )}
    </form>
  )
}

export function MeasurementSheet({ open, ...form }: MeasurementFormProps & { open: boolean }) {
  return (
    <Sheet open={open} onClose={form.onClose} title={form.editing ? 'Corregir medidas' : 'Apuntar medidas'}>
      <MeasurementForm {...form} />
    </Sheet>
  )
}

import { useState } from 'react'
import type { BodyWeight, WeightUnit } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { fieldNumber, onlyNumber, parseNumber } from '@/core/lib/numbers'
import { displayWeight, formatWeight, fromUnit } from '@/core/lib/units'
import { Button, Sheet, TextField, toast } from '@/design'
import { deleteBodyWeight, saveBodyWeight } from '../data'
import { WEIGHT_LIMITS } from '../domain/weight'
import css from './Weight.module.css'

interface WeightFormProps {
  entries: BodyWeight[]
  unit: WeightUnit
  /** El registro que se corrige. Sin él, es uno nuevo. */
  editing?: BodyWeight
  onClose: () => void
}

function WeightForm({ entries, unit, editing, onClose }: WeightFormProps) {
  const today = toDayKey(new Date())
  const [day, setDay] = useState(editing?.day ?? today)
  const [text, setText] = useState(editing ? fieldNumber(displayWeight(editing.weightKg, unit)) : '')
  const value = parseNumber(text)
  const weightKg = value === null ? null : fromUnit(value, unit)
  const valid = weightKg !== null && weightKg >= WEIGHT_LIMITS.min && weightKg <= WEIGHT_LIMITS.max
  const existing = day !== editing?.day ? entries.find((entry) => entry.day === day) : undefined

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
        if (valid) void run(() => saveBodyWeight({ day, weightKg }, editing?.day), 'Peso guardado')
      }}
    >
      <TextField
        label={`Peso en ${unit}`}
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        maxLength={6}
        autoFocus={!editing}
        value={text}
        hint={value !== null && !valid ? `Entre ${formatWeight(WEIGHT_LIMITS.min, unit)} y ${formatWeight(WEIGHT_LIMITS.max, unit)}.` : undefined}
        onChange={(event) => setText(onlyNumber(event.target.value))}
      />
      <TextField
        label="Día"
        type="date"
        required
        max={today}
        value={day}
        hint={existing && `Ese día ya tienes ${formatWeight(existing.weightKg, unit)}. Se sustituirá.`}
        onChange={(event) => setDay(event.target.value)}
      />
      <Button type="submit" block disabled={!valid || !day || day > today}>
        Guardar
      </Button>
      {editing && (
        <Button variant="secondary" block onClick={() => void run(() => deleteBodyWeight(editing.day), 'Registro borrado')}>
          Borrar este registro
        </Button>
      )}
    </form>
  )
}

export function WeightSheet({ open, ...form }: WeightFormProps & { open: boolean }) {
  return (
    <Sheet open={open} onClose={form.onClose} title={form.editing ? 'Corregir peso' : 'Apuntar peso'}>
      <WeightForm {...form} />
    </Sheet>
  )
}

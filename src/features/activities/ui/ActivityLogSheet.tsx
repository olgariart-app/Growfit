import { useState } from 'react'
import type { ActivityKind } from '@/core/db/schema'
import { toDayKey } from '@/core/lib/dates'
import { fieldNumber, onlyNumber, parseNumber } from '@/core/lib/numbers'
import { Button, Sheet, TextArea, TextField } from '@/design'
import { activities, type ActivityEntry } from '../domain/activities'
import { DistanceField, distanceMeters, distanceText, DurationField } from './ActivityFields'
import css from './Activities.module.css'

interface ActivityLogProps {
  kind: ActivityKind
  initial: ActivityEntry
  submitLabel: string
  onSave: (entry: ActivityEntry) => void
}

function LogForm({ kind, initial, submitLabel, onSave }: ActivityLogProps) {
  const [day, setDay] = useState(initial.day)
  const [minutes, setMinutes] = useState(initial.minutes)
  const [distance, setDistance] = useState(distanceText(initial.meters, kind))
  const [ascent, setAscent] = useState(fieldNumber(initial.ascent))
  const [note, setNote] = useState(initial.note)
  const today = toDayKey(new Date())

  return (
    <form
      className={css.form}
      onSubmit={(event) => {
        event.preventDefault()
        onSave({ day, minutes, meters: distanceMeters(distance, kind), ascent: Math.round(parseNumber(ascent) ?? 0), note })
      }}
    >
      <TextField label="Día" type="date" required max={today} value={day} onChange={(event) => setDay(event.target.value)} />
      <DurationField minutes={minutes} onChange={setMinutes} />
      <DistanceField kind={kind} value={distance} onChange={setDistance} />
      {activities[kind].ascent && (
        <TextField
          label="Desnivel de subida en metros, si lo sabes"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={5}
          value={ascent}
          onChange={(event) => setAscent(onlyNumber(event.target.value))}
        />
      )}
      <TextArea
        label="Notas"
        rows={2}
        maxLength={300}
        placeholder="Ruta, sensaciones, resultado…"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <Button type="submit" block disabled={!day || day > today}>
        {submitLabel}
      </Button>
    </form>
  )
}

interface ActivityLogSheetProps extends ActivityLogProps {
  open: boolean
  title: string
  onClose: () => void
}

export function ActivityLogSheet({ open, title, onClose, ...form }: ActivityLogSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <LogForm {...form} />
    </Sheet>
  )
}

import { useState } from 'react'
import { saveBody } from '@/core/db/settings'
import { fieldNumber } from '@/core/lib/numbers'
import { Button, Sheet, toast } from '@/design'
import { HEIGHT_LIMITS } from '../domain/composition'
import { CmField, parseCm } from './CmField'
import css from './Weight.module.css'

interface HeightFormProps {
  heightCm: number | undefined
  onClose: () => void
}

function HeightForm({ heightCm, onClose }: HeightFormProps) {
  const [text, setText] = useState(fieldNumber(heightCm ?? 0))
  const value = parseCm(text, HEIGHT_LIMITS)

  const save = async (next: number | undefined, message: string) => {
    try {
      await saveBody({ heightCm: next })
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
        if (value !== null) void save(value, 'Altura guardada')
      }}
    >
      <CmField label="Altura" hint="Sin zapatos. Por ejemplo, 168." limits={HEIGHT_LIMITS} text={text} autoFocus onChange={setText} />
      <Button type="submit" block disabled={value === null}>
        Guardar
      </Button>
      {heightCm !== undefined && (
        <Button variant="secondary" block onClick={() => void save(undefined, 'Altura borrada')}>
          Borrar la altura
        </Button>
      )}
    </form>
  )
}

export function HeightSheet({ open, ...form }: HeightFormProps & { open: boolean }) {
  return (
    <Sheet open={open} onClose={form.onClose} title="Tu altura">
      <HeightForm {...form} />
    </Sheet>
  )
}

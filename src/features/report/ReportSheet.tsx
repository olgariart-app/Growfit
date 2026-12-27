import { FilePdf } from '@phosphor-icons/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/core/db/database'
import { usePreferences, useProfile } from '@/core/db/settings'
import { saveFile } from '@/core/lib/saveFile'
import { useNow } from '@/core/lib/useNow'
import { Button, Sheet, toast } from '@/design'
import { periodLabel, periodOf, type Period, type PeriodKind } from '@/features/progress/domain/period'
import { sessionsIn } from '@/features/progress/domain/stats'
import { PeriodPicker } from '@/features/progress/ui/PeriodPicker'
import css from './ReportSheet.module.css'

type Status = 'idle' | 'working' | File

function ReportForm({ kind, onClose }: { kind: PeriodKind; onClose: () => void }) {
  const now = useNow()
  const profile = useProfile()
  const preferences = usePreferences()
  const sessions = useLiveQuery(() => db.sessions.toArray(), [])
  const [period, setPeriod] = useState<Period>(() => periodOf(kind, now))
  const [status, setStatus] = useState<Status>('idle')

  if (!profile || !preferences || !sessions) return null
  const count = sessionsIn(sessions, period).length

  const create = async () => {
    setStatus('working')
    try {
      const { createReport } = await import('./createReport')
      setStatus(
        await createReport({
          period,
          now: new Date(),
          sessions,
          profile,
          unit: preferences.weightUnit,
          weekStart: preferences.weekStart,
        }),
      )
    } catch {
      setStatus('idle')
      toast.error('No se ha podido crear el PDF. Inténtalo de nuevo.')
    }
  }

  // Compartir exige un toque reciente en iPhone; por eso crear y guardar son dos pasos.
  const save = async (file: File) => {
    if ((await saveFile(file)) === 'cancelled') return
    onClose()
    toast.success('PDF guardado')
  }

  return (
    <>
      <PeriodPicker
        period={period}
        now={now}
        onChange={(next) => {
          setPeriod(next)
          setStatus('idle')
        }}
      />
      <p className={css.summary} aria-live="polite">
        {count === 0
          ? `No hay sesiones en ${periodLabel(period).toLowerCase()}. El PDF se podrá crear cuando registres alguna.`
          : `Incluye ${count === 1 ? '1 sesión' : `${count} sesiones`}, las cifras del periodo y las series por grupo muscular.`}
      </p>
      {status instanceof File ? (
        <Button block onClick={() => void save(status)}>
          Guardar o compartir
        </Button>
      ) : (
        <Button
          block
          icon={<FilePdf size={20} weight="bold" />}
          disabled={count === 0 || status === 'working'}
          onClick={() => void create()}
        >
          {status === 'working' ? 'Creando…' : 'Crear PDF'}
        </Button>
      )}
    </>
  )
}

export function ReportSheet({ open, kind, onClose }: { open: boolean; kind: PeriodKind; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="PDF con tu progreso">
      <ReportForm kind={kind} onClose={onClose} />
    </Sheet>
  )
}

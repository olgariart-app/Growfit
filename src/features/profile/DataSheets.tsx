import { DownloadSimple, UploadSimple } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { countRecords, eraseData } from '@/core/backup/backup'
import { useAppState } from '@/core/db/settings'
import { formatDateTime } from '@/core/lib/dates'
import { Button, ConfirmDialog, Sheet, toast } from '@/design'
import css from './Profile.module.css'
import { useBackup } from './useBackup'

interface SheetProps {
  open: boolean
  onClose: () => void
}

export function BackupSheet({ open, onClose }: SheetProps) {
  const lastBackupAt = useAppState()?.lastBackupAt
  const input = useRef<HTMLInputElement>(null)
  const { pending, exportData, readFile, confirmRestore, cancelRestore } = useBackup()

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Copia de seguridad">
        <div className={css.form}>
          <p className={css.notice}>
            Tus datos solo están en este dispositivo. Guarda una copia de vez en cuando.{' '}
            {lastBackupAt ? `La última, ${formatDateTime(new Date(lastBackupAt))}.` : 'Todavía no has creado ninguna.'}
          </p>
          <div className={css.pair}>
            <Button icon={<DownloadSimple size={20} weight="bold" />} onClick={() => void exportData()}>
              Crear copia
            </Button>
            <Button variant="soft" icon={<UploadSimple size={20} weight="bold" />} onClick={() => input.current?.click()}>
              Restaurar
            </Button>
          </div>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              // Se vacía para poder elegir otra vez el mismo archivo.
              event.target.value = ''
              if (file) void readFile(file)
            }}
          />
        </div>
      </Sheet>
      <ConfirmDialog
        open={pending !== null}
        title="¿Restaurar esta copia?"
        message={
          pending && (
            <p>
              Es del {formatDateTime(new Date(pending.exportedAt))} y contiene{' '}
              {countRecords(pending) === 1 ? '1 registro' : `${countRecords(pending)} registros`}. Sustituirá todo lo que
              hay ahora en la app.
            </p>
          )
        }
        confirmLabel="Restaurar"
        danger
        onConfirm={() => void confirmRestore()}
        onCancel={cancelRestore}
      />
    </>
  )
}

export function EraseSheet({ open, onClose }: SheetProps) {
  const [confirming, setConfirming] = useState(false)
  const { exportData } = useBackup()
  const navigate = useNavigate()

  const erase = async () => {
    setConfirming(false)
    try {
      await eraseData()
      onClose()
      void navigate('/')
      toast.success('Datos borrados')
    } catch {
      toast.error('No se han podido borrar. Tus datos siguen igual.')
    }
  }

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Borrar todos los datos">
        <div className={css.form}>
          <p className={css.notice}>
            Se borran tus rutinas, sesiones, récords, peso, foto y ajustes de este dispositivo. No se puede deshacer. Si
            guardas antes una copia, podrás restaurarla después.
          </p>
          <Button block variant="soft" icon={<DownloadSimple size={20} weight="bold" />} onClick={() => void exportData()}>
            Guardar una copia antes
          </Button>
          <Button block variant="danger" onClick={() => setConfirming(true)}>
            Borrar todo
          </Button>
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirming}
        title="¿Borrar todos los datos?"
        message={<p>Growfit quedará como el primer día. Esto no se puede deshacer.</p>}
        confirmLabel="Borrar todo"
        danger
        onConfirm={() => void erase()}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}

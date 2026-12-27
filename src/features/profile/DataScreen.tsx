import { DownloadSimple, Trash, UploadSimple } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { countRecords } from '@/core/backup/backup'
import { useAppState } from '@/core/db/settings'
import { formatDateTime } from '@/core/lib/dates'
import { Button, ConfirmDialog, Screen, Surface, toast } from '@/design'
import { resetWithExamples } from '@/features/examples/data'
import css from './Profile.module.css'
import { useBackup } from './useBackup'

function BackupCard() {
  const lastBackupAt = useAppState()?.lastBackupAt
  const input = useRef<HTMLInputElement>(null)
  const { pending, exportData, readFile, confirmRestore, cancelRestore } = useBackup()

  return (
    <Surface className={css.card}>
      <h2>Copia de seguridad</h2>
      <p className={css.about}>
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
    </Surface>
  )
}

function EraseCard() {
  const [confirming, setConfirming] = useState(false)
  const hasBackup = Boolean(useAppState()?.lastBackupAt)
  const navigate = useNavigate()

  const erase = async () => {
    setConfirming(false)
    try {
      await resetWithExamples()
      void navigate('/')
      toast.success('Datos borrados')
    } catch {
      toast.error('No se han podido borrar. Tus datos siguen igual.')
    }
  }

  return (
    <Surface className={css.card}>
      <h2>Empezar de nuevo</h2>
      <p className={css.about}>
        Borra tus rutinas, sesiones, récords, peso, foto y ajustes de este dispositivo. Después verás la app con datos de
        ejemplo, que se quitan desde Inicio.
      </p>
      <Button block variant="danger" icon={<Trash size={20} weight="bold" />} onClick={() => setConfirming(true)}>
        Borrar todos los datos
      </Button>
      <ConfirmDialog
        open={confirming}
        title="¿Borrar todos los datos?"
        message={
          <p>
            No se puede deshacer.{' '}
            {hasBackup
              ? 'Solo podrás recuperar lo que haya en tu última copia.'
              : 'No tienes ninguna copia: si quieres conservar algo, crea una antes.'}
          </p>
        }
        confirmLabel="Borrar todo"
        danger
        onConfirm={() => void erase()}
        onCancel={() => setConfirming(false)}
      />
    </Surface>
  )
}

export function DataScreen() {
  return (
    <Screen title="Copia de seguridad y datos" back="/perfil">
      <BackupCard />
      <EraseCard />
    </Screen>
  )
}

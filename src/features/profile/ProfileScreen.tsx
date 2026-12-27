import {
  ArrowsClockwise,
  Barbell,
  Image,
  FilePdf,
  PencilSimple,
  DeviceMobile,
  DownloadSimple,
  HardDrives,
  Palette,
  UploadSimple,
  type Icon,
} from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { countRecords } from '@/core/backup/backup'
import type { MotionPreference, Preferences, ThemePreference, WeekStart, WeightUnit } from '@/core/db/schema'
import { savePreferences, useAppState, usePreferences, useProfile, useTraining } from '@/core/db/settings'
import { formatDateTime } from '@/core/lib/dates'
import { levelNames, objectiveNames } from '@/core/lib/labels'
import { isStandalone, useStorageStatus } from '@/core/pwa/platform'
import { useUpdates } from '@/core/pwa/updates'
import {
  ConfirmDialog,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  Screen,
  SegmentedControl,
  SelectMenu,
  toast,
  type Option,
  type TileTone,
} from '@/design'
import { ReportSheet } from '@/features/report/ReportSheet'
import { CreditsSheet } from './CreditsSheet'
import { EditProfileSheet } from './EditProfileSheet'
import { InstallSheet } from './InstallSheet'
import css from './Profile.module.css'
import { useBackup } from './useBackup'

const units: Option<WeightUnit>[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
]
const weekStarts: Option<WeekStart>[] = [
  { value: 'monday', label: 'Lunes' },
  { value: 'sunday', label: 'Domingo' },
]
const motionOptions: Option<MotionPreference>[] = [
  { value: 'system', label: 'Según el iPhone' },
  { value: 'reduced', label: 'Reducidas' },
]

const themes: Option<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Auto' },
]

const save = (changes: Partial<Preferences>) =>
  void savePreferences(changes).catch(() => toast.error('No se ha podido guardar el cambio.'))

function PreferencesGroup({ preferences }: { preferences: Preferences }) {
  return (
    <ListGroup title="Preferencias">
      <ListRow
        label="Aspecto"
        trailing={
          <SegmentedControl
            label="Aspecto"
            options={themes}
            value={preferences.theme}
            onChange={(theme) => save({ theme })}
          />
        }
      />
      <ListRow
        label="Unidad de peso"
        detail="Para tus pesos y tu volumen total"
        trailing={
          <SegmentedControl
            label="Unidad de peso"
            options={units}
            value={preferences.weightUnit}
            onChange={(weightUnit) => save({ weightUnit })}
          />
        }
      />
      <ListRow
        label="La semana empieza en"
        trailing={
          <SelectMenu
            label="La semana empieza en"
            options={weekStarts}
            value={preferences.weekStart}
            onChange={(weekStart) => save({ weekStart })}
          />
        }
      />
      <ListRow
        label="Animaciones"
        trailing={
          <SelectMenu
            label="Animaciones"
            options={motionOptions}
            value={preferences.motion}
            onChange={(motion) => save({ motion })}
          />
        }
      />
    </ListGroup>
  )
}

const tile = (TileIcon: Icon, tone: TileTone) => (
  <IconTile tone={tone}>
    <TileIcon size={22} weight="duotone" />
  </IconTile>
)

function DataGroup() {
  const lastBackupAt = useAppState()?.lastBackupAt
  const input = useRef<HTMLInputElement>(null)
  const { pending, exportData, readFile, confirmRestore, cancelRestore } = useBackup()

  return (
    <>
      <ListGroup
        title="Copias de seguridad"
        note="Tus datos solo están en este dispositivo. Guarda una copia de vez en cuando en Archivos o iCloud Drive."
      >
        <ListRow
          icon={tile(DownloadSimple, 'green')}
          label="Crear una copia"
          detail={lastBackupAt ? `Última: ${formatDateTime(new Date(lastBackupAt))}` : 'Todavía no has creado ninguna'}
          onClick={() => void exportData()}
        />
        <ListRow
          icon={tile(UploadSimple, 'blue')}
          label="Restaurar una copia"
          detail="Sustituye los datos actuales"
          onClick={() => input.current?.click()}
        />
      </ListGroup>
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
    </>
  )
}

const formatSize = (bytes: number) =>
  `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(bytes / 1_000_000)} MB`

function AppGroup() {
  const storage = useStorageStatus()
  const updates = useUpdates()
  const [installing, setInstalling] = useState(false)
  const [checking, setChecking] = useState(false)
  const [credits, setCredits] = useState(false)

  const checkUpdates = async () => {
    if (updates.ready) return updates.apply()
    setChecking(true)
    const result = await updates.check()
    setChecking(false)
    if (result === 'current') toast.success('Ya tienes la última versión')
    if (result === 'unavailable') toast.error('No se ha podido comprobar. Revisa tu conexión.')
  }

  return (
    <>
      <ListGroup title="Aplicación">
        {!isStandalone() && (
          <ListRow
            icon={tile(DeviceMobile, 'orange')}
            label="Instalar en el iPhone"
            detail="Pantalla completa y sin conexión"
            onClick={() => setInstalling(true)}
          />
        )}
        <ListRow
          icon={tile(ArrowsClockwise, 'green')}
          label={updates.ready ? 'Actualizar ahora' : 'Buscar actualizaciones'}
          detail={checking ? 'Comprobando…' : `Versión ${__APP_VERSION__}`}
          onClick={() => void checkUpdates()}
        />
        <ListRow
          icon={tile(HardDrives, 'blue')}
          label="Almacenamiento"
          detail={
            storage &&
            [
              storage.persistent ? 'Protegido frente a limpiezas automáticas' : 'El sistema podría liberarlo si falta espacio',
              storage.usedBytes !== null && `${formatSize(storage.usedBytes)} en uso`,
            ]
              .filter(Boolean)
              .join('. ')
          }
        />
        <ListRow
          icon={tile(Palette, 'neutral')}
          label="Muestrario de diseño"
          detail="Botones, controles y paneles de la app"
          to="/perfil/muestrario"
        />
        <ListRow
          icon={tile(Image, 'orange')}
          label="Créditos de las ilustraciones"
          detail="Quién dibujó los ejercicios"
          onClick={() => setCredits(true)}
        />
      </ListGroup>
      <CreditsSheet open={credits} onClose={() => setCredits(false)} />
      <InstallSheet open={installing} onClose={() => setInstalling(false)} />
    </>
  )
}

function IdentityCard() {
  const profile = useProfile()
  const [editing, setEditing] = useState(false)
  if (!profile) return null

  return (
    <>
      <div className={css.identity}>
        <span className={css.avatar} aria-hidden="true">
          {profile.name ? profile.name.charAt(0).toUpperCase() : <PencilSimple size={26} weight="bold" />}
        </span>
        <div className={css.identityText}>
          <h2>{profile.name || 'Tu nombre'}</h2>
          <p>{profile.username ? `@${profile.username}` : 'Añade tu nombre y tu usuario'}</p>
        </div>
        <IconButton label="Editar nombre y usuario" onClick={() => setEditing(true)}>
          <PencilSimple size={20} weight="bold" />
        </IconButton>
      </div>
      <EditProfileSheet open={editing} profile={profile} onClose={() => setEditing(false)} />
    </>
  )
}

function TrainingGroup() {
  const training = useTraining()
  return (
    <ListGroup title="Entrenamiento">
      <ListRow
        icon={tile(Barbell, 'green')}
        label="Objetivo y preferencias"
        detail={training && `${levelNames[training.level]}, ${objectiveNames[training.objective].toLowerCase()}`}
        to="/perfil/entrenamiento"
      />
    </ListGroup>
  )
}

function ReportGroup() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <ListGroup title="Informes">
        <ListRow
          icon={tile(FilePdf, 'orange')}
          label="PDF con tu progreso"
          detail="De un mes o de un año"
          onClick={() => setOpen(true)}
        />
      </ListGroup>
      <ReportSheet open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export function ProfileScreen() {
  const preferences = usePreferences()
  return (
    <Screen title="Perfil">
      <IdentityCard />
      <TrainingGroup />
      {preferences && <PreferencesGroup preferences={preferences} />}
      <ReportGroup />
      <DataGroup />
      <AppGroup />
    </Screen>
  )
}

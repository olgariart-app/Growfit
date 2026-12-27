import {
  ArrowsClockwise,
  CalendarBlank,
  CalendarCheck,
  CaretRight,
  ChartLineUp,
  DeviceMobile,
  DownloadSimple,
  FilePdf,
  FilmStrip,
  HardDrives,
  Image,
  Palette,
  PencilSimple,
  Scales,
  Target,
  UploadSimple,
  type Icon,
} from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { countRecords } from '@/core/backup/backup'
import type { MotionPreference, Preferences, ThemePreference, WeekStart, WeightUnit } from '@/core/db/schema'
import { savePreferences, useAppState, usePreferences, useProfile, useTraining } from '@/core/db/settings'
import { formatDateTime, startOfWeek } from '@/core/lib/dates'
import { levelNames, objectiveNames } from '@/core/lib/labels'
import { useNow } from '@/core/lib/useNow'
import { isStandalone, useStorageStatus } from '@/core/pwa/platform'
import { useUpdates } from '@/core/pwa/updates'
import {
  Button,
  ConfirmDialog,
  IconButton,
  ListGroup,
  ListRow,
  Screen,
  SegmentedControl,
  SelectMenu,
  Surface,
  toast,
  type Option,
} from '@/design'
import { useGoals } from '@/features/goals/data'
import { goalForWeek } from '@/features/goals/domain/goals'
import type { PeriodKind } from '@/features/progress/domain/period'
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
  { value: 'system', label: 'Automático' },
]

const save = (changes: Partial<Preferences>) =>
  void savePreferences(changes).catch(() => toast.error('No se ha podido guardar el cambio.'))

const row = (RowIcon: Icon) => <RowIcon size={23} weight="duotone" className={css.rowIcon} aria-hidden="true" />

function AppearanceCard({ theme }: { theme: ThemePreference }) {
  return (
    <Surface className={css.card}>
      <h2>Aspecto</h2>
      <div className={css.themes} role="radiogroup" aria-label="Aspecto">
        {themes.map(({ value, label }) => (
          <label key={value} data-look={value}>
            <input
              type="radio"
              name="theme"
              className="sr-only"
              checked={value === theme}
              onChange={() => save({ theme: value })}
            />
            <span className={css.look} aria-hidden="true">
              <span>
                <i />
                <i />
              </span>
            </span>
            {label}
          </label>
        ))}
      </div>
    </Surface>
  )
}

function PreferencesGroup({ preferences }: { preferences: Preferences }) {
  return (
    <ListGroup title="Preferencias">
      <ListRow
        icon={row(Scales)}
        label="Unidad de peso"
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
        icon={row(CalendarBlank)}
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
        icon={row(FilmStrip)}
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

function BackupCard() {
  const lastBackupAt = useAppState()?.lastBackupAt
  const input = useRef<HTMLInputElement>(null)
  const { pending, exportData, readFile, confirmRestore, cancelRestore } = useBackup()

  return (
    <Surface className={css.card}>
      <h2>Copias de seguridad</h2>
      <p>
        Tus datos solo están en este dispositivo.{' '}
        {lastBackupAt ? `Última copia: ${formatDateTime(new Date(lastBackupAt))}.` : 'Todavía no has creado ninguna copia.'}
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
            icon={row(DeviceMobile)}
            label="Instalar en el iPhone"
            detail="Pantalla completa y sin conexión"
            onClick={() => setInstalling(true)}
          />
        )}
        <ListRow
          icon={row(ArrowsClockwise)}
          label={updates.ready ? 'Actualizar ahora' : 'Buscar actualizaciones'}
          detail={checking ? 'Comprobando…' : `Versión ${__APP_VERSION__}`}
          onClick={() => void checkUpdates()}
        />
        <ListRow
          icon={row(HardDrives)}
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
          icon={row(Palette)}
          label="Muestrario de diseño"
          detail="Botones, controles y paneles de la app"
          to="/perfil/muestrario"
        />
        <ListRow
          icon={row(Image)}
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
          {profile.name ? profile.name.charAt(0).toUpperCase() : <PencilSimple size={30} weight="bold" />}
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

function TrainingCard({ weekStart }: { weekStart: WeekStart }) {
  const now = useNow()
  const training = useTraining()
  const goals = useGoals()
  if (!training || !goals) return null
  const goal = goalForWeek(goals, startOfWeek(now, weekStart))
  const rows: [Icon, string, string][] = [
    [Target, 'Objetivo', objectiveNames[training.objective]],
    [CalendarCheck, 'Días por semana', goal === null ? 'Elegir' : String(goal)],
    [ChartLineUp, 'Nivel', levelNames[training.level]],
  ]
  return (
    <Surface className={css.card}>
      <h2>Tu entrenamiento</h2>
      <div className={css.rows}>
        {rows.map(([RowIcon, label, value]) => (
          <Link key={label} to="/perfil/entrenamiento">
            {row(RowIcon)}
            <strong>{label}</strong>
            <span>{value}</span>
            <CaretRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </Surface>
  )
}

function ReportCard() {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<PeriodKind>('month')
  const show = (next: PeriodKind) => {
    setKind(next)
    setOpen(true)
  }
  return (
    <>
      <section className={css.report}>
        <FilePdf size={38} weight="fill" aria-hidden="true" />
        <div>
          <h2>Informe en PDF</h2>
          <p>Tus progresos, listos para compartir</p>
        </div>
        <div className={css.pair}>
          <Button variant="light" onClick={() => show('month')}>
            Este mes
          </Button>
          <Button variant="light" onClick={() => show('year')}>
            Este año
          </Button>
        </div>
      </section>
      <ReportSheet open={open} kind={kind} onClose={() => setOpen(false)} />
    </>
  )
}

export function ProfileScreen() {
  const preferences = usePreferences()
  return (
    <Screen title="Perfil" header={<IdentityCard />}>
      {preferences && (
        <div className={css.cards}>
          <TrainingCard weekStart={preferences.weekStart} />
          <AppearanceCard theme={preferences.theme} />
          <ReportCard />
          <BackupCard />
        </div>
      )}
      {preferences && <PreferencesGroup preferences={preferences} />}
      <AppGroup />
    </Screen>
  )
}

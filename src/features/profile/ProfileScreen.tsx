import {
  ArrowsClockwise,
  Barbell,
  CalendarBlank,
  CalendarCheck,
  ChartLineUp,
  DeviceMobile,
  DownloadSimple,
  FilePdf,
  HardDrives,
  Image,
  PencilSimple,
  Scales,
  Target,
  UploadSimple,
  type Icon,
} from '@phosphor-icons/react'
import { useRef, useState, type ReactNode } from 'react'
import { countRecords } from '@/core/backup/backup'
import { PALETTES, type Palette, type Preferences, type ThemePreference, type WeekStart, type WeightUnit } from '@/core/db/schema'
import { savePreferences, useAppState, usePreferences, useProfile, useTraining } from '@/core/db/settings'
import { formatDateTime, formatDay, fromDayKey, startOfWeek } from '@/core/lib/dates'
import { levelNames, objectiveNames, paletteNames } from '@/core/lib/labels'
import { formatWeight } from '@/core/lib/units'
import { useNow } from '@/core/lib/useNow'
import { isStandalone, useStorageStatus } from '@/core/pwa/platform'
import { useUpdates } from '@/core/pwa/updates'
import {
  Button,
  ConfirmDialog,
  IconButton,
  ListRow,
  Screen,
  SegmentedControl,
  Surface,
  cx,
  toast,
  type Option,
} from '@/design'
import { useGoals } from '@/features/goals/data'
import { goalForWeek } from '@/features/goals/domain/goals'
import { goalText } from '@/features/goals/ui/GoalEditor'
import { ReportSheet } from '@/features/report/ReportSheet'
import { useBodyWeights } from '@/features/weight/data'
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
const themes: Option<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Automático' },
]

const save = (changes: Partial<Preferences>) =>
  void savePreferences(changes).catch(() => toast.error('No se ha podido guardar el cambio.'))

const row = (RowIcon: Icon) => <RowIcon size={23} weight="duotone" className={css.rowIcon} aria-hidden="true" />

interface CardProps {
  title: string
  about: string
  children: ReactNode
}

function Card({ title, about, children }: CardProps) {
  return (
    <Surface className={css.card}>
      <h2>{title}</h2>
      <p>{about}</p>
      {children}
    </Surface>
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

function PersonalCard({ preferences: { weekStart, weightUnit } }: { preferences: Preferences }) {
  const now = useNow()
  const training = useTraining()
  const goals = useGoals()
  const weight = useBodyWeights()?.at(-1)
  if (!training || !goals) return null
  const goal = goalForWeek(goals, startOfWeek(now, weekStart))
  return (
    <Card title="Perfil personal" about="El diseñador y los pesos sugeridos parten de aquí.">
      <div className={css.rows}>
        <ListRow icon={row(Target)} label="Objetivo" detail={objectiveNames[training.objective]} to="/perfil/entrenamiento" />
        <ListRow icon={row(ChartLineUp)} label="Nivel" detail={levelNames[training.level]} to="/perfil/entrenamiento" />
        <ListRow icon={row(CalendarCheck)} label="Objetivo semanal" detail={goalText(goal)} to="/perfil/entrenamiento" />
        <ListRow
          icon={row(Scales)}
          label="Peso corporal"
          detail={weight ? `${formatWeight(weight.weightKg, weightUnit)}, ${formatDay(fromDayKey(weight.day))}` : 'Sin registros'}
          to="/progreso/peso"
        />
      </div>
    </Card>
  )
}

/** La app en pequeño, con los colores reales de esa paleta. */
function Miniature({ palette, theme = 'light', half }: { palette: Palette; theme?: 'light' | 'dark'; half?: boolean }) {
  return (
    <span className={cx(css.miniature, half && css.half)} data-palette={palette} data-theme={theme}>
      <i />
      <i />
    </span>
  )
}

function CustomCard({ preferences: { theme, palette, weightUnit, weekStart } }: { preferences: Preferences }) {
  return (
    <Card title="Personalización" about="Los colores de Growfit y sus unidades.">
      <h3 className={css.subtitle}>Apariencia</h3>
      <div className={css.looks} role="radiogroup" aria-label="Colores">
        {PALETTES.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="palette"
              className="sr-only"
              checked={value === palette}
              onChange={() => save({ palette: value })}
            />
            <span className={css.look} aria-hidden="true">
              <Miniature palette={value} />
            </span>
            {paletteNames[value]}
          </label>
        ))}
      </div>
      <div className={css.looks} role="radiogroup" aria-label="Claro u oscuro">
        {themes.map(({ value, label }) => (
          <label key={value}>
            <input
              type="radio"
              name="theme"
              className="sr-only"
              checked={value === theme}
              onChange={() => save({ theme: value })}
            />
            <span className={css.look} aria-hidden="true">
              <Miniature palette={palette} theme={value === 'dark' ? 'dark' : 'light'} />
              {value === 'system' && <Miniature palette={palette} theme="dark" half />}
            </span>
            {label}
          </label>
        ))}
      </div>
      <div className={css.rows}>
        <ListRow
          icon={row(Barbell)}
          label="Unidad de peso"
          trailing={
            <SegmentedControl
              label="Unidad de peso"
              options={units}
              value={weightUnit}
              onChange={(next) => save({ weightUnit: next })}
            />
          }
        />
        <ListRow
          icon={row(CalendarBlank)}
          label="Primer día"
          detail="De la semana"
          trailing={
            <SegmentedControl
              label="Primer día de la semana"
              options={weekStarts}
              value={weekStart}
              onChange={(next) => save({ weekStart: next })}
            />
          }
        />
      </div>
    </Card>
  )
}

function Backups() {
  const lastBackupAt = useAppState()?.lastBackupAt
  const input = useRef<HTMLInputElement>(null)
  const { pending, exportData, readFile, confirmRestore, cancelRestore } = useBackup()

  return (
    <div className={css.backups}>
      <h3>Copia de seguridad</h3>
      <p>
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
    </div>
  )
}

const formatSize = (bytes: number) =>
  `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(bytes / 1_000_000)} MB`

type DataSheet = 'report' | 'install' | 'credits'

function DataCard() {
  const storage = useStorageStatus()
  const updates = useUpdates()
  const [sheet, setSheet] = useState<DataSheet | null>(null)
  const [checking, setChecking] = useState(false)
  const close = () => setSheet(null)

  const checkUpdates = async () => {
    if (updates.ready) return updates.apply()
    setChecking(true)
    const result = await updates.check()
    setChecking(false)
    if (result === 'current') toast.success('Ya tienes la última versión')
    if (result === 'unavailable') toast.error('No se ha podido comprobar. Revisa tu conexión.')
  }

  return (
    <Card title="Datos y soporte" about="Tus copias, tus informes y el estado de la app.">
      <Backups />
      <div className={css.rows}>
        <ListRow
          icon={row(FilePdf)}
          label="Informe en PDF"
          detail="Tus progresos de un mes o de un año, para guardar o compartir"
          onClick={() => setSheet('report')}
        />
        {!isStandalone() && (
          <ListRow
            icon={row(DeviceMobile)}
            label="Instalar en el iPhone"
            detail="Pantalla completa y sin conexión"
            onClick={() => setSheet('install')}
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
          icon={row(Image)}
          label="Créditos de las ilustraciones"
          detail="Quién dibujó los ejercicios"
          onClick={() => setSheet('credits')}
        />
      </div>
      <ReportSheet open={sheet === 'report'} onClose={close} />
      <CreditsSheet open={sheet === 'credits'} onClose={close} />
      <InstallSheet open={sheet === 'install'} onClose={close} />
    </Card>
  )
}

export function ProfileScreen() {
  const preferences = usePreferences()
  return (
    <Screen title="Perfil" header={<IdentityCard />}>
      {preferences && (
        <div className={css.cards}>
          <PersonalCard preferences={preferences} />
          <CustomCard preferences={preferences} />
          <DataCard />
        </div>
      )}
    </Screen>
  )
}

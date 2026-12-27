import {
  Barbell,
  CalendarBlank,
  DeviceMobile,
  FilePdf,
  FloppyDisk,
  Image,
  Palette,
  PencilSimple,
  Ruler,
  Scales,
  Target,
  type Icon,
} from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import type { Preferences, WeekStart, WeightUnit } from '@/core/db/schema'
import { savePreferences, useAppState, useBody, usePreferences, useProfile, useTraining } from '@/core/db/settings'
import { formatDay, fromDayKey, startOfWeek } from '@/core/lib/dates'
import { levelNames, objectiveNames, paletteNames, themeNames } from '@/core/lib/labels'
import { formatCm, formatWeight } from '@/core/lib/units'
import { useNow } from '@/core/lib/useNow'
import { isStandalone } from '@/core/pwa/platform'
import { IconButton, ListRow, Screen, SegmentedControl, Surface, toast, type Option } from '@/design'
import { useGoals } from '@/features/goals/data'
import { goalForWeek } from '@/features/goals/domain/goals'
import { goalText } from '@/features/goals/ui/GoalEditor'
import { ReportSheet } from '@/features/report/ReportSheet'
import { useBodyWeights } from '@/features/weight/data'
import { HeightSheet } from '@/features/weight/ui/HeightSheet'
import { CreditsSheet } from './CreditsSheet'
import { EditProfileSheet } from './EditProfileSheet'
import { InstallSheet } from './InstallSheet'
import { Avatar } from './photo/Avatar'
import css from './Profile.module.css'

const units: Option<WeightUnit>[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
]
const weekStarts: Option<WeekStart>[] = [
  { value: 'monday', label: 'Lunes' },
  { value: 'sunday', label: 'Domingo' },
]

const save = (changes: Partial<Preferences>) =>
  void savePreferences(changes).catch(() => toast.error('No se ha podido guardar el cambio.'))

const row = (RowIcon: Icon) => <RowIcon size={23} weight="duotone" className={css.rowIcon} aria-hidden="true" />

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Surface className={css.card}>
      <h2>{title}</h2>
      <div className={css.rows}>{children}</div>
    </Surface>
  )
}

function IdentityCard() {
  const profile = useProfile()
  const [editing, setEditing] = useState(false)
  if (!profile) return null
  const edit = () => setEditing(true)

  return (
    <>
      <div className={css.identity}>
        <button type="button" className={css.photoButton} aria-label="Cambiar la foto de perfil" onClick={edit}>
          <Avatar name={profile.name} />
        </button>
        <div className={css.identityText}>
          <h2>{profile.name || 'Tu nombre'}</h2>
          <p>{profile.username ? `@${profile.username}` : 'Añade tu nombre y tu foto'}</p>
        </div>
        <IconButton label="Editar perfil" onClick={edit}>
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
  const body = useBody()
  const [measuring, setMeasuring] = useState(false)
  if (!training || !goals || !body) return null
  const goal = goalForWeek(goals, startOfWeek(now, weekStart))
  return (
    <Card title="Perfil personal">
      <ListRow
        icon={row(Target)}
        label="Objetivo y nivel"
        detail={[objectiveNames[training.objective], levelNames[training.level].toLowerCase(), goal && goalText(goal)].filter(Boolean).join(', ')}
        to="/perfil/entrenamiento"
      />
      <ListRow
        icon={row(Scales)}
        label="Peso corporal"
        detail={weight ? `${formatWeight(weight.weightKg, weightUnit)}, ${formatDay(fromDayKey(weight.day))}` : 'Sin registros'}
        to="/progreso/peso"
      />
      <ListRow
        icon={row(Ruler)}
        label="Altura"
        detail={body.heightCm ? formatCm(body.heightCm) : 'Sin indicar'}
        onClick={() => setMeasuring(true)}
      />
      <HeightSheet open={measuring} heightCm={body.heightCm} onClose={() => setMeasuring(false)} />
    </Card>
  )
}

function CustomCard({ preferences: { theme, palette, weightUnit, weekStart } }: { preferences: Preferences }) {
  return (
    <Card title="Personalización">
      <ListRow
        icon={row(Palette)}
        label="Apariencia"
        detail={`${themeNames[theme]}, ${paletteNames[palette]}`}
        to="/perfil/apariencia"
      />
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
    </Card>
  )
}

type DataSheet = 'report' | 'install' | 'credits'

function DataCard() {
  const lastBackupAt = useAppState()?.lastBackupAt
  const [sheet, setSheet] = useState<DataSheet | null>(null)
  const close = () => setSheet(null)

  return (
    <Card title="Datos y soporte">
      <ListRow
        icon={row(FloppyDisk)}
        label="Copia de seguridad y datos"
        detail={lastBackupAt ? `Última copia, ${formatDay(new Date(lastBackupAt))}` : 'Todavía no hay ninguna copia'}
        to="/perfil/datos"
      />
      <ListRow
        icon={row(FilePdf)}
        label="Informe en PDF"
        detail="Tu progreso de un mes o de un año"
        onClick={() => setSheet('report')}
      />
      {!isStandalone() && (
        <ListRow icon={row(DeviceMobile)} label="Instalar en el iPhone" onClick={() => setSheet('install')} />
      )}
      <ListRow icon={row(Image)} label="Créditos de las ilustraciones" onClick={() => setSheet('credits')} />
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
          <p className={css.version}>Growfit {__APP_VERSION__}</p>
        </div>
      )}
    </Screen>
  )
}

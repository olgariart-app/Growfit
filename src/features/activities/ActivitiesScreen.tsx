import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ACTIVITY_KINDS, type ActivityKind } from '@/core/db/schema'
import { formatDayInText, fromDayKey, toDayKey } from '@/core/lib/dates'
import { Button, Screen, Sheet, TextField, toast } from '@/design'
import { createActivity } from '@/features/routines/data'
import { routineStyle } from '@/features/routines/ui/routineColor'
import { logActivity } from './data'
import { activities, type ActivityEntry } from './domain/activities'
import { DistanceField, distanceMeters, DurationField } from './ui/ActivityFields'
import { ActivityIcon } from './ui/ActivityIcon'
import { ActivityLogSheet } from './ui/ActivityLogSheet'
import css from './ui/Activities.module.css'

const nameFor = (kind: ActivityKind, name: string) => name.trim() || activities[kind].name

interface NewActivityFormProps {
  kind: ActivityKind
  /** Con día, se apunta en él en lugar de guardarse en Mis rutinas. */
  day: string | null
  onLog: (name: string, entry: ActivityEntry) => void
}

function NewActivityForm({ kind, day, onLog }: NewActivityFormProps) {
  const navigate = useNavigate()
  const [name, setName] = useState(kind === 'other' ? '' : activities[kind].name)
  const [minutes, setMinutes] = useState(activities[kind].minutes)
  const [distance, setDistance] = useState('')
  const meters = distanceMeters(distance, kind)

  const save = async () => {
    try {
      const id = await createActivity(nameFor(kind, name), { kind, minutes, ...(meters > 0 && { meters }) })
      toast.success('Guardada en Mis rutinas')
      navigate(`/entrenamientos/rutina/${id}`, { replace: true })
    } catch {
      toast.error('No se ha podido guardar la actividad.')
    }
  }

  return (
    <form
      className={css.form}
      onSubmit={(event) => {
        event.preventDefault()
        if (day) onLog(nameFor(kind, name), { day, minutes, meters, ascent: 0, note: '' })
        else void save()
      }}
    >
      <TextField
        label="Nombre"
        maxLength={50}
        placeholder={kind === 'other' ? 'Remo, patinaje, balonmano…' : undefined}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <DurationField minutes={minutes} onChange={setMinutes} />
      <DistanceField kind={kind} value={distance} onChange={setDistance} />
      <div className={css.choices}>
        <Button type="submit" block>
          {day ? 'Continuar' : 'Guardar en Mis rutinas'}
        </Button>
        {!day && <p>Podrás elegir sus días y su color, y apuntarla desde Inicio cada vez que la hagas.</p>}
      </div>
    </form>
  )
}

export function ActivitiesScreen() {
  const navigate = useNavigate()
  // Con fecha, solo es para apuntar: se llega desde Inicio o desde un día pasado del calendario.
  const day = useSearchParams()[0].get('dia')
  const [kind, setKind] = useState<ActivityKind | null>(null)
  const [once, setOnce] = useState<{ kind: ActivityKind; name: string; entry: ActivityEntry } | null>(null)

  const choose = (option: ActivityKind) => {
    const { name, minutes } = activities[option]
    // «Otra actividad» necesita que se le ponga nombre antes.
    if (!day || option === 'other') setKind(option)
    else setOnce({ kind: option, name, entry: { day, minutes, meters: 0, ascent: 0, note: '' } })
  }

  const log = async (entry: ActivityEntry) => {
    if (!once) return
    try {
      const id = await logActivity({ kind: once.kind, title: once.name }, entry)
      setOnce(null)
      navigate(`/entrenamientos/sesiones/${id}`, { replace: true, state: { finished: true } })
    } catch {
      toast.error('No se ha podido guardar la sesión.')
    }
  }

  return (
    <Screen
      title="Otras actividades"
      subtitle={
        day
          ? day === toDayKey(new Date())
            ? 'Elige qué has hecho hoy.'
            : `Elige qué hiciste el ${formatDayInText(fromDayKey(day))}.`
          : 'Cuentan como sesión de la semana. No llevan series ni peso.'
      }
      back="/entrenamientos"
    >
      <ul className={css.kinds}>
        {ACTIVITY_KINDS.map((option) => (
          <li key={option}>
            <button type="button" style={routineStyle({ tint: activities[option].tint, shade: 0 })} onClick={() => choose(option)}>
              <span>
                <ActivityIcon kind={option} />
              </span>
              <strong>{activities[option].name}</strong>
            </button>
          </li>
        ))}
      </ul>
      <Sheet open={kind !== null} onClose={() => setKind(null)} title={kind ? activities[kind].name : ''}>
        {kind && (
          <NewActivityForm
            kind={kind}
            day={day}
            onLog={(name, entry) => {
              setKind(null)
              setOnce({ kind, name, entry })
            }}
          />
        )}
      </Sheet>
      {once && (
        <ActivityLogSheet
          open
          title={once.name}
          kind={once.kind}
          initial={once.entry}
          submitLabel="Guardar sesión"
          onSave={(entry) => void log(entry)}
          onClose={() => setOnce(null)}
        />
      )}
    </Screen>
  )
}

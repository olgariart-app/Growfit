import { CalendarCheck, CaretRight, Plus } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { Routine, RoutineExercise } from '@/core/db/schema'
import { useTraining } from '@/core/db/settings'
import { newId } from '@/core/lib/id'
import { joinMuscles, plural, weekdayNames } from '@/core/lib/labels'
import { Button, ConfirmDialog, ListGroup, ListRow, MultiChips, Screen, SegmentedControl, Sheet, SingleChips, Surface, toast } from '@/design'
import { useExercises, type ExerciseMap } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import { createRoutine, saveProposal, usePlan } from '@/features/routines/data'
import { routineMinutes, routineMuscles, setsText } from '@/features/routines/domain/routine'
import {
  GROUPS,
  PAIRINGS,
  SPLITS,
  TEMPLATES,
  combine,
  combinedName,
  groupNames,
  pairingOf,
  splitDayExercises,
  splitDayName,
  suggestions,
  templateExercises,
  type Group,
  type Split,
  type Template,
  withReps,
} from './domain/templates'
import css from './Templates.module.css'

type View = 'preparadas' | 'combinar' | 'semana'
type Profile = NonNullable<ReturnType<typeof useTraining>>

const views: { value: View; label: string }[] = [
  { value: 'preparadas', label: 'Preparadas' },
  { value: 'combinar', label: 'Combinar' },
  { value: 'semana', label: 'Semana' },
]
const groupOptions = GROUPS.map((value) => ({ value, label: groupNames[value] }))
const templateGroups: { value: Template['group']; label: string }[] = [
  { value: 'full', label: 'Cuerpo completo' },
  ...groupOptions,
]

type Reps = 'profile' | '8' | '12'
const repsOptions: { value: Reps; label: string }[] = [
  { value: 'profile', label: 'Mi perfil' },
  { value: '8', label: '8' },
  { value: '12', label: '12' },
]

interface RepsPickerProps {
  value: Reps
  onChange: (reps: Reps) => void
}

function RepsPicker({ value, onChange }: RepsPickerProps) {
  return (
    <div className={css.reps}>
      <span>Repeticiones por serie</span>
      <SegmentedControl<Reps> label="Repeticiones por serie" options={repsOptions} value={value} onChange={onChange} />
      {value !== 'profile' && (
        <small>
          Te propondremos subir de peso al completar 12 en todas las series{value === '8' && ', o 10 dos sesiones seguidas'}.
        </small>
      )}
    </div>
  )
}

interface ViewProps {
  /** `null` deja las que tocan por objetivo y nivel. */
  reps: number | null
  exercises: ExerciseMap
  profile: Profile
}

function Items({ items, exercises }: { items: RoutineExercise[]; exercises: ExerciseMap }) {
  return (
    <ul className={css.items}>
      {items.map((item) => {
        const exercise = exercises.get(item.exerciseId)
        return (
          <li key={item.id}>
            <ExerciseThumb exercise={exercise} />
            <div>
              <strong>{exercise?.name}</strong>
              <span>{setsText(item)}</span>
              {item.reason && <span>{item.reason}</span>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const summary = (items: RoutineExercise[]) =>
  `${plural(items.length, 'ejercicio', 'ejercicios')}, ${routineMinutes(items)} min aprox.`

function useAddRoutine() {
  const navigate = useNavigate()
  return async (name: string, items: RoutineExercise[]) => {
    try {
      const id = await createRoutine(name, items)
      toast.success('Rutina añadida')
      navigate(`/entrenamientos/rutina/${id}`)
    } catch {
      toast.error('No se ha podido añadir la rutina.')
    }
  }
}

function Ready({ exercises, profile, reps, picker }: ViewProps & { picker: ReactNode }) {
  const [group, setGroup] = useState<Template['group']>('full')
  const [preview, setPreview] = useState<Template | null>(null)
  const add = useAddRoutine()
  const itemsOf = (template: Template) => withReps(templateExercises(template, exercises, profile), reps)
  const items = preview ? itemsOf(preview) : []
  return (
    <>
      <SingleChips label="Tipo de rutina" options={templateGroups} value={group} onChange={setGroup} />
      <div className={css.stack}>
        {TEMPLATES.filter((template) => template.group === group).map((template) => {
          const items = itemsOf(template)
          return (
            <button
              key={template.id}
              type="button"
              className={css.card}
              disabled={items.length === 0}
              onClick={() => setPreview(template)}
            >
              <ExerciseThumb exercise={exercises.get(items[0]?.exerciseId ?? '')} size={60} />
              <span className={css.cardText}>
                <strong>{template.name}</strong>
                <span>{template.about}</span>
                <span>{items.length > 0 ? summary(items) : 'No hay ejercicios con el material de tu perfil'}</span>
              </span>
              <CaretRight size={16} weight="bold" aria-hidden="true" />
            </button>
          )
        })}
      </div>
      <Sheet open={preview !== null} onClose={() => setPreview(null)} title={preview?.name ?? ''}>
        {preview && (
          <>
            <p className={css.soft}>
              {summary(items)} Trabaja {joinMuscles(routineMuscles(items, exercises).primary).toLowerCase()}.
            </p>
            {picker}
            <Items items={items} exercises={exercises} />
            <Button block icon={<Plus size={20} weight="bold" />} onClick={() => void add(preview.name, items)}>
              Añadir a mis rutinas
            </Button>
          </>
        )}
      </Sheet>
    </>
  )
}

function Combine({ exercises, profile, reps }: ViewProps) {
  const [groups, setGroups] = useState<Group[]>([])
  const add = useAddRoutine()
  const items = withReps(combine(groups, exercises, profile), reps)
  const ideas = suggestions(groups)
  const pairing = pairingOf(groups)
  return (
    <>
      <section className={css.stack}>
        <p className={css.soft}>Elige lo que quieres trabajar y te sugiero con qué juntarlo.</p>
        <MultiChips label="Grupos musculares" options={groupOptions} values={groups} onChange={setGroups} />
      </section>

      {groups.length === 0 && (
        <ListGroup title="Buenas combinaciones">
          {PAIRINGS.map(({ groups: pair, reason }) => (
            <ListRow key={pair.join()} label={combinedName(pair)} detail={reason} onClick={() => setGroups(pair)} />
          ))}
        </ListGroup>
      )}

      {groups.length > 0 && (
        <section className={css.stack}>
          <div>
            <h2>{combinedName(groups)}</h2>
            <p className={css.soft}>{items.length > 0 ? summary(items) : 'No hay ejercicios con el material de tu perfil.'}</p>
          </div>
          {pairing && <p>{pairing.reason}</p>}
          {groups.length > 3 && (
            <p>Con tantos grupos tocan pocos ejercicios de cada uno. Una rutina de cuerpo completo suele repartirlos mejor.</p>
          )}
          <Surface className={css.preview}>
            <Items items={items} exercises={exercises} />
          </Surface>
          <Button
            block
            disabled={items.length === 0}
            icon={<Plus size={20} weight="bold" />}
            onClick={() => void add(combinedName(groups), items)}
          >
            Añadir a mis rutinas
          </Button>
        </section>
      )}

      {groups.length > 0 && groups.length < 3 && ideas.length > 0 && (
        <ListGroup title={groups.length === 1 ? 'Va bien con' : 'También puedes añadir'}>
          {ideas.map(({ group, reason }) => (
            <ListRow
              key={group}
              label={groupNames[group]}
              detail={reason}
              trailing={<Plus size={18} weight="bold" aria-hidden="true" />}
              onClick={() => setGroups([...groups, group])}
            />
          ))}
        </ListGroup>
      )}
    </>
  )
}

function Week({ exercises, profile, reps, hasPlan }: ViewProps & { hasPlan: boolean }) {
  const navigate = useNavigate()
  const [chosen, setChosen] = useState<Split | null>(null)

  const save = async (split: Split) => {
    const created = Date.now()
    const days = split.days
      .map(({ weekday, plan }) => ({ weekday, name: splitDayName(plan), items: withReps(splitDayExercises(plan, exercises, profile), reps) }))
      .filter(({ items }) => items.length > 0)
    const routines: Routine[] = days.map(({ name, items }, index) => ({
      id: newId(),
      name,
      exercises: items,
      // Un milisegundo de diferencia para que la lista respete el orden de la semana.
      createdAt: new Date(created + index).toISOString(),
    }))
    try {
      await saveProposal(
        routines,
        days.map(({ weekday }) => weekday),
      )
      toast.success('Rutinas añadidas al calendario')
      navigate('/entrenamientos')
    } catch {
      toast.error('No se ha podido guardar el reparto.')
    }
  }

  return (
    <>
      <p className={css.soft}>Se crean las rutinas y se ponen en el calendario. Después puedes mover los días.</p>
      {SPLITS.map((split) => (
        <Surface key={split.id} className={css.split}>
          <div>
            <h2>{split.name}</h2>
            <p className={css.soft}>{split.about}</p>
          </div>
          <dl>
            {split.days.map(({ weekday, plan }) => (
              <div key={weekday}>
                <dt>{weekdayNames[weekday]}</dt>
                <dd>{splitDayName(plan)}</dd>
              </div>
            ))}
          </dl>
          <Button
            variant="secondary"
            block
            icon={<CalendarCheck size={20} />}
            onClick={() => (hasPlan ? setChosen(split) : void save(split))}
          >
            Usar este reparto
          </Button>
        </Surface>
      ))}
      <ConfirmDialog
        open={chosen !== null}
        title="¿Cambiar tu calendario?"
        message={<p>Sustituye los días que tienes puestos ahora. Tus rutinas y tus sesiones se conservan.</p>}
        confirmLabel="Cambiar"
        onConfirm={() => chosen && void save(chosen)}
        onCancel={() => setChosen(null)}
      />
    </>
  )
}

export function TemplatesScreen() {
  const exercises = useExercises()
  const profile = useTraining()
  const plan = usePlan()
  const [params, setParams] = useSearchParams()
  const [choice, setChoice] = useState<Reps>('profile')
  const reps = choice === 'profile' ? null : Number(choice)
  const picker = <RepsPicker value={choice} onChange={setChoice} />
  const view = views.find(({ value }) => value === params.get('ver'))?.value ?? 'preparadas'

  return (
    <Screen
      title="Rutinas preparadas"
      subtitle="Adaptadas al objetivo, el nivel y el material de tu perfil."
      back="/entrenamientos"
    >
      <SegmentedControl<View>
        label="Qué quieres ver"
        options={views}
        value={view}
        onChange={(next) => setParams({ ver: next }, { replace: true })}
      />
      {picker}
      {exercises && profile && plan && (
        <>
          {view === 'preparadas' && <Ready exercises={exercises.map} profile={profile} reps={reps} picker={picker} />}
          {view === 'combinar' && <Combine exercises={exercises.map} profile={profile} reps={reps} />}
          {view === 'semana' && (
            <Week exercises={exercises.map} profile={profile} reps={reps} hasPlan={plan.schedule.length + plan.dayPlans.length > 0} />
          )}
        </>
      )}
    </Screen>
  )
}

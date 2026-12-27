import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { MUSCLE_GROUPS, type MuscleGroup } from '@/core/db/schema'
import { saveTraining, useTraining } from '@/core/db/settings'
import { muscleNames, plural } from '@/core/lib/labels'
import { Screen, SegmentedControl, SingleChips, toast } from '@/design'
import { useExercises } from './data'
import type { BodySide } from './map/bodyPaths'
import { BodyMap, isVisible } from './map/BodyMap'
import css from './map/MuscleMap.module.css'
import { ExerciseRows } from './ui/ExerciseRows'

const muscleOptions = MUSCLE_GROUPS.map((value) => ({ value, label: muscleNames[value] }))
const isMuscle = (value: string | null): value is MuscleGroup => MUSCLE_GROUPS.some((muscle) => muscle === value)

export function MuscleMapScreen() {
  const navigate = useNavigate()
  const exercises = useExercises()
  const training = useTraining()
  // El músculo va en la dirección: al volver de una ficha sigue elegido.
  const [params, setParams] = useSearchParams()
  const requested = params.get('musculo')
  const muscle = isMuscle(requested) ? requested : null
  const [side, setSide] = useState<BodySide>(() => (muscle && !isVisible(muscle, 'front') ? 'back' : 'front'))
  const results = useRef<HTMLElement>(null)
  const chosenHere = useRef(false)

  useEffect(() => {
    if (muscle && chosenHere.current) results.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [muscle])

  if (!exercises || !training) return <Screen title="Mapa muscular" back="/entrenamientos">{null}</Screen>

  const select = (next: MuscleGroup | null) => {
    if (!next) return
    chosenHere.current = true
    if (next === muscle) results.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    if (next !== 'cardio' && !isVisible(next, side)) setSide(side === 'front' ? 'back' : 'front')
    setParams({ musculo: next }, { replace: true })
  }
  const open = ({ id }: { id: string }) => navigate(`/entrenamientos/ejercicios/${id}`)
  const primary = exercises.list.filter(({ primaryMuscle }) => primaryMuscle === muscle)
  const secondary = exercises.list.filter(({ secondaryMuscles }) => muscle && secondaryMuscles.includes(muscle))

  return (
    <Screen title="Mapa muscular" subtitle="Toca un músculo para ver sus ejercicios." back="/entrenamientos">
      <div className={css.page}>
        <div className={css.stage}>
          <div className={css.controls}>
            <SegmentedControl<BodySide>
              label="Lado del cuerpo"
              options={[
                { value: 'front', label: 'Delante' },
                { value: 'back', label: 'Detrás' },
              ]}
              value={side}
              onChange={setSide}
            />
            <SegmentedControl<'a' | 'b'>
              label="Silueta"
              options={[
                { value: 'a', label: 'Silueta 1' },
                { value: 'b', label: '2' },
              ]}
              value={training.bodyFigure}
              onChange={(bodyFigure) =>
                void saveTraining({ bodyFigure }).catch(() => toast.error('No se ha podido guardar el cambio.'))
              }
            />
          </div>
          <BodyMap figure={training.bodyFigure} side={side} selected={muscle} onSelect={select} />
        </div>

        <SingleChips<MuscleGroup>
          label="Músculo"
          scroll
          clearable
          options={muscleOptions}
          value={muscle}
          onChange={(next) => select(next ?? muscle)}
        />

        {muscle && (
          <section ref={results} className={css.results}>
            <div>
              <h2>{muscleNames[muscle]}</h2>
              <p className={css.soft}>{plural(primary.length, 'ejercicio principal', 'ejercicios principales')}</p>
            </div>
            <div className={css.group}>
              <ExerciseRows exercises={primary} onSelect={open} />
            </div>
            {secondary.length > 0 && (
              <div className={css.group}>
                <h3>También lo trabajan</h3>
                <ExerciseRows exercises={secondary} onSelect={open} />
              </div>
            )}
          </section>
        )}
      </div>
    </Screen>
  )
}

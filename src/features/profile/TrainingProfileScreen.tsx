import { useState } from 'react'
import type { TrainingProfile, WeekStart } from '@/core/db/schema'
import { saveTraining, usePreferences, useTraining } from '@/core/db/settings'
import { startOfWeek } from '@/core/lib/dates'
import { pauseNames } from '@/core/lib/labels'
import { equipmentOptions, levelOptions, muscleOptions, objectiveOptions } from '@/core/lib/options'
import { useNow } from '@/core/lib/useNow'
import { ListGroup, ListRow, MultiChips, Screen, SingleChips, Stepper, Switch, toast } from '@/design'
import { useGoals, usePauses } from '@/features/goals/data'
import { goalForWeek, pauseForWeek } from '@/features/goals/domain/goals'
import { GoalSheet, PauseSheet, goalText } from '@/features/goals/ui/GoalEditor'
import { ExerciseListEditor } from './ExerciseListEditor'
import css from './Profile.module.css'

const save = (changes: Partial<TrainingProfile>) =>
  void saveTraining(changes).catch(() => toast.error('No se ha podido guardar el cambio.'))

function GoalGroup({ weekStart }: { weekStart: WeekStart }) {
  const week = startOfWeek(useNow(), weekStart)
  const goals = useGoals()
  const pauses = usePauses()
  const [sheet, setSheet] = useState<'goal' | 'pause' | null>(null)
  if (!goals || !pauses) return null
  const pause = pauseForWeek(pauses, week)
  return (
    <>
      <ListGroup title="Tu semana">
        <ListRow label="Objetivo semanal" detail={goalText(goalForWeek(goals, week))} onClick={() => setSheet('goal')} />
        <ListRow
          label="Pausa"
          detail={pause ? pauseNames[pause.reason] : 'Descanso, enfermedad, lesión o viaje'}
          onClick={() => setSheet('pause')}
        />
      </ListGroup>
      <GoalSheet open={sheet === 'goal'} weekStart={weekStart} onClose={() => setSheet(null)} />
      <PauseSheet open={sheet === 'pause'} weekStart={weekStart} onClose={() => setSheet(null)} />
    </>
  )
}

export function TrainingProfileScreen() {
  const training = useTraining()
  const preferences = usePreferences()
  if (!training || !preferences) return <Screen title="Entrenamiento" back="/perfil">{null}</Screen>

  return (
    <Screen title="Entrenamiento" subtitle="El diseñador y las sugerencias parten de aquí." back="/perfil">
      <GoalGroup weekStart={preferences.weekStart} />

      <section className={css.block}>
        <h2>Nivel</h2>
        <SingleChips label="Nivel" options={levelOptions} value={training.level} onChange={(level) => save({ level })} />
      </section>
      <section className={css.block}>
        <h2>Objetivo</h2>
        <SingleChips
          label="Objetivo"
          options={objectiveOptions}
          value={training.objective}
          onChange={(objective) => save({ objective })}
        />
      </section>
      <section className={css.block}>
        <h2>Duración de la sesión</h2>
        <Stepper
          label="minutos por sesión"
          unit="min"
          step={5}
          min={20}
          max={150}
          value={training.sessionMinutes}
          onChange={(sessionMinutes) => save({ sessionMinutes })}
        />
      </section>
      <section className={css.block}>
        <h2>Material disponible</h2>
        <MultiChips
          label="Material disponible"
          options={equipmentOptions}
          values={training.equipment}
          onChange={(equipment) => save({ equipment })}
        />
      </section>
      <section className={css.block}>
        <h2>Músculos prioritarios</h2>
        <MultiChips
          label="Músculos prioritarios"
          options={muscleOptions}
          values={training.priorityMuscles}
          onChange={(priorityMuscles) => save({ priorityMuscles })}
        />
      </section>
      <ExerciseListEditor
        title="Ejercicios preferidos"
        note="El diseñador los elige antes que otros."
        ids={training.preferredExercises}
        onChange={(preferredExercises) =>
          save({
            preferredExercises,
            avoidedExercises: training.avoidedExercises.filter((id) => !preferredExercises.includes(id)),
          })
        }
      />
      <ExerciseListEditor
        title="Ejercicios que evitas"
        note="No aparecerán en las propuestas ni al cambiar un ejercicio."
        ids={training.avoidedExercises}
        onChange={(avoidedExercises) =>
          save({
            avoidedExercises,
            preferredExercises: training.preferredExercises.filter((id) => !avoidedExercises.includes(id)),
          })
        }
      />

      <ListGroup title="Durante la sesión">
        <ListRow
          label="Sugerir el peso"
          detail="Según lo que hiciste las últimas veces"
          trailing={
            <Switch label="Sugerir el peso" checked={training.suggestWeights} onChange={(suggestWeights) => save({ suggestWeights })} />
          }
        />
        <ListRow
          label="Preguntar por el esfuerzo"
          detail="Al terminar cada ejercicio, con un toque"
          trailing={<Switch label="Preguntar por el esfuerzo" checked={training.askEffort} onChange={(askEffort) => save({ askEffort })} />}
        />
        <ListRow
          label="Sonido al acabar el descanso"
          detail="Con la app abierta en pantalla"
          trailing={
            <Switch label="Sonido al acabar el descanso" checked={training.restSound} onChange={(restSound) => save({ restSound })} />
          }
        />
      </ListGroup>
    </Screen>
  )
}

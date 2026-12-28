import { useState } from 'react'
import {
  MUSCLE_GROUPS,
  type Difficulty,
  type Equipment,
  type Exercise,
  type ExerciseRole,
  type Measure,
  type MuscleGroup,
} from '@/core/db/schema'
import { newId } from '@/core/lib/id'
import { difficultyNames, equipmentNames, muscleNames, roleNames } from '@/core/lib/labels'
import { Button, MultiChips, Sheet, SingleChips, TextArea, TextField, toast } from '@/design'
import { saveOwnExercise } from '../data'
import css from './Exercises.module.css'

const muscles = MUSCLE_GROUPS.map((value) => ({ value, label: muscleNames[value] }))
const equipment = (Object.keys(equipmentNames) as Equipment[]).map((value) => ({ value, label: equipmentNames[value] }))
const roles = (Object.keys(roleNames) as ExerciseRole[]).map((value) => ({ value, label: roleNames[value] }))
const difficulties = ([1, 2, 3] as Difficulty[]).map((value) => ({ value, label: difficultyNames[value] }))
const measures: { value: Measure; label: string }[] = [
  { value: 'load', label: 'Peso y repeticiones' },
  { value: 'reps', label: 'Solo repeticiones' },
  { value: 'assisted', label: 'Peso de ayuda' },
  { value: 'time', label: 'Tiempo' },
  { value: 'cardio', label: 'Tiempo y distancia' },
]

/** Lo que ya se sabe al crearlo desde un buscador. */
export type OwnExerciseStart = Partial<Pick<Exercise, 'name' | 'primaryMuscle'>>

const blank = (start?: OwnExerciseStart): Exercise => ({
  id: newId(),
  name: '',
  primaryMuscle: 'glutes',
  secondaryMuscles: [],
  equipment: 'machine',
  role: 'main',
  difficulty: 1,
  level: 'beginner',
  measure: 'load',
  about: '',
  steps: [],
  mistakes: [],
  frames: 0,
  custom: true,
  ...start,
})

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

interface OwnExerciseFormProps {
  initial?: Exercise
  start?: OwnExerciseStart
  onSaved: (exercise: Exercise) => void
}

function OwnExerciseForm({ initial, start, onSaved }: OwnExerciseFormProps) {
  const [exercise, setExercise] = useState<Exercise>(() => initial ?? blank(start))
  const [steps, setSteps] = useState(exercise.steps.join('\n'))
  const [mistakes, setMistakes] = useState(exercise.mistakes.join('\n'))
  const set = (changes: Partial<Exercise>) => setExercise((current) => ({ ...current, ...changes }))

  const save = async () => {
    const saved: Exercise = {
      ...exercise,
      name: exercise.name.trim(),
      about: exercise.about.trim(),
      secondaryMuscles: exercise.secondaryMuscles.filter((muscle) => muscle !== exercise.primaryMuscle),
      steps: lines(steps),
      mistakes: lines(mistakes),
    }
    try {
      await saveOwnExercise(saved)
      onSaved(saved)
    } catch {
      toast.error('No se ha podido guardar el ejercicio.')
    }
  }

  return (
    <form
      className={css.form}
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <TextField
        label="Nombre"
        value={exercise.name}
        maxLength={60}
        required
        onChange={(event) => set({ name: event.target.value })}
      />
      <div>
        <h3>Músculo principal</h3>
        <SingleChips<MuscleGroup>
          label="Músculo principal"
          options={muscles}
          value={exercise.primaryMuscle}
          onChange={(primaryMuscle) => set({ primaryMuscle })}
        />
      </div>
      <div>
        <h3>Músculos secundarios</h3>
        <MultiChips
          label="Músculos secundarios"
          options={muscles.filter(({ value }) => value !== exercise.primaryMuscle)}
          values={exercise.secondaryMuscles}
          onChange={(secondaryMuscles) => set({ secondaryMuscles })}
        />
      </div>
      <div>
        <h3>Material</h3>
        <SingleChips<Equipment>
          label="Material"
          options={equipment}
          value={exercise.equipment}
          onChange={(value) => set({ equipment: value })}
        />
      </div>
      <div>
        <h3>Qué apuntas en cada serie</h3>
        <SingleChips<Measure>
          label="Qué apuntas en cada serie"
          options={measures}
          value={exercise.measure}
          onChange={(measure) => set({ measure })}
        />
      </div>
      <div>
        <h3>Tipo</h3>
        <SingleChips<ExerciseRole> label="Tipo" options={roles} value={exercise.role} onChange={(role) => set({ role })} />
      </div>
      <div>
        <h3>Dificultad</h3>
        <SingleChips<Difficulty>
          label="Dificultad"
          options={difficulties}
          value={exercise.difficulty}
          onChange={(difficulty) => set({ difficulty })}
        />
      </div>
      <TextArea
        label="Descripción"
        rows={2}
        value={exercise.about}
        placeholder="Opcional"
        onChange={(event) => set({ about: event.target.value })}
      />
      <TextArea
        label="Pasos"
        hint="Uno por línea"
        value={steps}
        placeholder="Opcional"
        onChange={(event) => setSteps(event.target.value)}
      />
      <TextArea
        label="Errores que evitar"
        hint="Uno por línea"
        value={mistakes}
        placeholder="Opcional"
        onChange={(event) => setMistakes(event.target.value)}
      />
      <Button type="submit" block disabled={!exercise.name.trim()}>
        Guardar ejercicio
      </Button>
    </form>
  )
}

interface OwnExerciseSheetProps {
  open: boolean
  initial?: Exercise
  start?: OwnExerciseStart
  onClose: () => void
  onSaved: (exercise: Exercise) => void
}

export function OwnExerciseSheet({ open, initial, start, onClose, onSaved }: OwnExerciseSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={initial ? 'Editar ejercicio' : 'Ejercicio propio'}>
      <OwnExerciseForm
        initial={initial}
        start={start}
        onSaved={(exercise) => {
          onClose()
          onSaved(exercise)
        }}
      />
    </Sheet>
  )
}

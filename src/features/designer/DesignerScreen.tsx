import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Exercise, Routine, TrainingProfile } from '@/core/db/schema'
import { saveTraining, useTraining } from '@/core/db/settings'
import { startOfWeek } from '@/core/lib/dates'
import { equipmentOptions, levelOptions, muscleOptions, objectiveOptions } from '@/core/lib/options'
import { useNow } from '@/core/lib/useNow'
import { Button, MultiChips, ProgressBar, Screen, SingleChips, Stepper, toast } from '@/design'
import { timing } from '@/design/motion'
import { useExercises, type ExerciseMap } from '@/features/exercises/data'
import { useGoals } from '@/features/goals/data'
import { goalForWeek } from '@/features/goals/domain/goals'
import { ExerciseListEditor } from '@/features/profile/ExerciseListEditor'
import { saveProposal, useSchedule } from '@/features/routines/data'
import { designWeek, type Design, type DesignInput } from './domain/design'
import { Proposal } from './Proposal'
import css from './Designer.module.css'

const objectiveHelp: Record<TrainingProfile['objective'], string> = {
  strength: 'Pocas repeticiones con mucho peso y descansos largos.',
  hypertrophy: 'Ganar músculo: peso medio y entre 8 y 15 repeticiones.',
  endurance: 'Muchas repeticiones, descansos cortos y algo de cardio.',
  conditioning: 'Mejorar tu forma general, con cardio al final.',
}

const levelHelp: Record<TrainingProfile['level'], string> = {
  beginner: 'Menos de seis meses seguidos entrenando.',
  intermediate: 'Dominas la técnica básica y llevas más de seis meses.',
  advanced: 'Varios años entrenando con regularidad.',
}

type Change = (changes: Partial<DesignInput>) => void
const MIN_EQUIPMENT = 1

/** Una pregunta por pantalla, con la respuesta de tu perfil ya marcada. */
const steps: { title: string; help?: string; content: (input: DesignInput, change: Change) => React.ReactNode }[] = [
  {
    title: '¿Qué buscas ahora?',
    content: (input, change) => (
      <>
        <SingleChips label="Objetivo" options={objectiveOptions} value={input.objective} onChange={(objective) => change({ objective })} />
        <p className={css.soft}>{objectiveHelp[input.objective]}</p>
      </>
    ),
  },
  {
    title: '¿Cuánta experiencia tienes?',
    content: (input, change) => (
      <>
        <SingleChips label="Nivel" options={levelOptions} value={input.level} onChange={(level) => change({ level })} />
        <p className={css.soft}>{levelHelp[input.level]}</p>
      </>
    ),
  },
  {
    title: '¿Cuántos días a la semana?',
    help: 'Mejor pocos días que puedas mantener que muchos que no.',
    content: (input, change) => (
      <Stepper label="días por semana" unit="días" value={input.daysPerWeek} min={1} max={6} onChange={(daysPerWeek) => change({ daysPerWeek })} />
    ),
  },
  {
    title: '¿Cuánto tiempo por sesión?',
    help: 'Incluye los descansos entre series.',
    content: (input, change) => (
      <Stepper
        label="minutos"
        unit="min"
        step={5}
        min={20}
        max={150}
        value={input.sessionMinutes}
        onChange={(sessionMinutes) => change({ sessionMinutes })}
      />
    ),
  },
  {
    title: '¿Con qué material cuentas?',
    content: (input, change) => (
      <MultiChips label="Material" options={equipmentOptions} values={input.equipment} onChange={(equipment) => change({ equipment })} />
    ),
  },
  {
    title: '¿Algún músculo prioritario?',
    help: 'Opcional. Irá antes en la sesión y con más series.',
    content: (input, change) => (
      <MultiChips
        label="Músculos prioritarios"
        options={muscleOptions}
        values={input.priorityMuscles}
        onChange={(priorityMuscles) => change({ priorityMuscles })}
      />
    ),
  },
  {
    title: '¿Preferidos o que quieras evitar?',
    help: 'Opcional.',
    content: (input, change) => (
      <div className={css.lists}>
        <ExerciseListEditor
          title="Preferidos"
          note="Se eligen antes que otros."
          ids={input.preferredExercises}
          onChange={(ids) =>
            change({ preferredExercises: ids, avoidedExercises: input.avoidedExercises.filter((id) => !ids.includes(id)) })
          }
        />
        <ExerciseListEditor
          title="Evitar"
          note="No aparecerán en la propuesta."
          ids={input.avoidedExercises}
          onChange={(ids) =>
            change({ avoidedExercises: ids, preferredExercises: input.preferredExercises.filter((id) => !ids.includes(id)) })
          }
        />
      </div>
    ),
  },
]

function Questions({ initial, onDone }: { initial: DesignInput; onDone: (input: DesignInput) => void }) {
  const [input, setInput] = useState(initial)
  const [step, setStep] = useState(0)
  const current = steps[step]
  if (!current) return null
  const last = step === steps.length - 1

  return (
    <Screen
      title="Diseñador"
      back="/entrenamientos"
      footer={
        <div className={css.footer}>
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Anterior
          </Button>
          <Button disabled={input.equipment.length < MIN_EQUIPMENT} onClick={() => (last ? onDone(input) : setStep(step + 1))}>
            {last ? 'Ver propuesta' : 'Siguiente'}
          </Button>
        </div>
      }
    >
      <ProgressBar label={`Pregunta ${step + 1} de ${steps.length}`} value={(step + 1) / steps.length} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={step}
          className={css.question}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0, transition: timing.tab }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
        >
          <h2>{current.title}</h2>
          {current.help && <p className={css.soft}>{current.help}</p>}
          {current.content(input, (changes) => setInput((previous) => ({ ...previous, ...changes })))}
        </motion.section>
      </AnimatePresence>
    </Screen>
  )
}

interface ResultProps {
  input: DesignInput
  design: Design
  exercises: { list: Exercise[]; map: ExerciseMap }
  onBack: () => void
}

function Result({ input, design, exercises, onBack }: ResultProps) {
  const navigate = useNavigate()
  const schedule = useSchedule()
  const [routines, setRoutines] = useState<Routine[]>(design.routines)
  const [weekdays, setWeekdays] = useState<number[]>(design.weekdays)
  const [assign, setAssign] = useState(true)

  const save = async () => {
    try {
      const { daysPerWeek: _days, ...training } = input
      await saveProposal(
        routines.filter((routine) => routine.exercises.length > 0),
        assign ? weekdays.filter((_, index) => (routines[index]?.exercises.length ?? 0) > 0) : null,
      )
      await saveTraining(training)
      navigate('/entrenamientos', { replace: true })
      toast.success('Rutinas guardadas')
    } catch {
      toast.error('No se han podido guardar las rutinas.')
    }
  }

  return (
    <Proposal
      input={input}
      routines={routines}
      weekdays={weekdays}
      missing={design.missing}
      exercises={exercises}
      assign={assign}
      replacesPlan={(schedule?.length ?? 0) > 0}
      onAssign={setAssign}
      onWeekdays={setWeekdays}
      onChange={setRoutines}
      onBack={onBack}
      onSave={() => void save()}
    />
  )
}

export function DesignerScreen() {
  const training = useTraining()
  const goals = useGoals()
  const exercises = useExercises()
  const now = useNow()
  const [input, setInput] = useState<DesignInput | null>(null)
  const [design, setDesign] = useState<Design | null>(null)
  if (!training || !goals || !exercises) return <Screen title="Diseñador" back="/entrenamientos">{null}</Screen>

  if (input && design) return <Result input={input} design={design} exercises={exercises} onBack={() => setDesign(null)} />
  const goal = goalForWeek(goals, startOfWeek(now, 'monday'))
  return (
    <Questions
      initial={input ?? { ...training, daysPerWeek: Math.min(6, goal ?? 3) }}
      onDone={(answers) => {
        setInput(answers)
        setDesign(designWeek(answers, exercises.list))
      }}
    />
  )
}

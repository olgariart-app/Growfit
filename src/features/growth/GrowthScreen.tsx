import { CaretRight, LockSimpleOpen } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { SPECIES_IDS, type Plant, type SpeciesId } from '@/core/db/schema'
import { formatDayInText, fromDayKey } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { Button, ConfirmDialog, Screen, cx, toast } from '@/design'
import { spring } from '@/design/motion'
import { useChallenges } from '@/features/challenges/data'
import { GoalSheet } from '@/features/goals/ui/GoalEditor'
import { markSeen, moveToGarden, plantSeed, useCultivation, type Cultivation } from './data'
import { plantColor, plantColors } from './domain/colors'
import { LAST_STAGE, STAGES, sessionsToNextStage, type Growth } from './domain/growth'
import { species, speciesAt, stageNames } from './domain/species'
import { plantImage, groundImage } from './images'
import css from './GrowthScreen.module.css'
import note from './ui/GrowthNote.module.css'
import { ColorPicker } from './ui/ColorPicker'
import { PlantView } from './ui/PlantView'
import { SpeciesPicker } from './ui/SpeciesPicker'

const failed = () => toast.error('No se ha podido guardar el cambio.')

function GardenLink({ garden }: { garden: Plant[] }) {
  const last = garden[0]
  return (
    <Link to="/jardin" className={note.note}>
      <img src={last ? plantImage(last.species, last.color) : groundImage} alt="" width={400} height={400} />
      <span>
        <strong>Ir al jardín</strong>
        <span>{last ? plural(garden.length, 'planta', 'plantas') : 'Aún sin plantas'}</span>
      </span>
      <CaretRight size={18} weight="bold" aria-hidden="true" />
    </Link>
  )
}

function GoalPrompt({ weekStart, text }: { weekStart: Cultivation['weekStart']; text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={css.actions}>
      <p>{text}</p>
      <Button block onClick={() => setOpen(true)}>
        Elegir objetivo semanal
      </Button>
      <GoalSheet open={open} weekStart={weekStart} onClose={() => setOpen(false)} />
    </div>
  )
}

function Choosing({ cultivation: { garden, unlocks, available, goal, weekStart } }: { cultivation: Cultivation }) {
  const [chosen, setChosen] = useState<SpeciesId>(SPECIES_IDS[0])
  const [colorId, setColor] = useState(plantColors[chosen][0].id)
  const [confirming, setConfirming] = useState(false)
  const { name, about, weeks } = species[chosen]
  const color = plantColor(chosen, colorId)
  const choose = (id: SpeciesId) => {
    setChosen(id)
    setColor(plantColors[id][0].id)
  }
  return (
    <Screen
      tone="white"
      title="Cultivo"
      subtitle={garden.length > 0 ? 'Elige otra planta cuando te apetezca.' : 'Elige tu primera planta.'}
    >
      <PlantView species={chosen} color={color.id} size={LAST_STAGE} label={`${name} florecida en 3D, color: ${color.name.toLowerCase()}`} />
      <div className={css.caption}>
        <h2>{name}</h2>
        <p>
          {about}. Florece con {plural(weeks, 'semana', 'semanas')} de objetivo cumplido, seguidas o no.
        </p>
      </div>
      <SpeciesPicker value={chosen} unlocks={unlocks} available={available} onChange={choose} />
      <section className={css.color}>
        <h2>Color</h2>
        <p>Se nota desde el brote, y del todo al florecer.</p>
        <ColorPicker species={chosen} value={color.id} onChange={setColor} />
      </section>
      {goal === null ? (
        <GoalPrompt weekStart={weekStart} text="Tu planta crece al cumplir tu objetivo. Dime primero cuántos días quieres entrenar." />
      ) : (
        <Button block size="large" onClick={() => setConfirming(true)}>
          Plantar {name.toLowerCase()}
        </Button>
      )}
      <GardenLink garden={garden} />
      <ConfirmDialog
        open={confirming}
        title={`¿Plantar ${name.toLowerCase()}?`}
        message={`Color: ${color.name.toLowerCase()}. La planta y el color no se podrán cambiar hasta que la completes y plantes otra.`}
        confirmLabel="Plantar"
        onConfirm={() => {
          setConfirming(false)
          void plantSeed(chosen, color.id).catch(failed)
        }}
        onCancel={() => setConfirming(false)}
      />
    </Screen>
  )
}

function Stages({ growth }: { growth: Growth }) {
  const index = STAGES.indexOf(growth.stage)
  return (
    <ol className={css.stages} aria-label={`Fase ${index + 1} de ${STAGES.length}: ${stageNames[growth.stage]}`}>
      {STAGES.slice(1).map((stage, position) => (
        <li key={stage}>
          <motion.span
            initial={false}
            animate={{ scaleX: Math.min(1, Math.max(0, growth.size - position)) }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
          />
        </li>
      ))}
    </ol>
  )
}

function nextStep(plant: Plant, growth: Growth, goal: number, weekDone: boolean) {
  if (weekDone) return 'Objetivo cumplido: esta semana ya ha crecido todo lo que podía. Seguirá la próxima.'
  const missing = sessionsToNextStage(plant, growth, goal)
  const next = STAGES[Math.min(LAST_STAGE, STAGES.indexOf(growth.stage) + 1)]!
  return `${missing === 1 ? 'Falta' : 'Faltan'} ${plural(missing, 'sesión', 'sesiones')} para la fase siguiente: ${stageNames[next].toLowerCase()}.`
}

function Growing({ cultivation }: { cultivation: Cultivation & { current: { plant: Plant; growth: Growth } } }) {
  const { current, garden, unlocks, goal, weekDone, weekStart } = cultivation
  const { plant, growth } = current
  const { name } = species[plant.species]
  const navigate = useNavigate()
  const done = growth.completedOn
  const unlocked = plant.completedOn ? speciesAt(unlocks) : undefined

  const toGarden = () =>
    void moveToGarden(plant.id).then(() => {
      navigate('/jardin')
      toast.success(`${name} ya está en tu jardín`)
    }, failed)

  return (
    <Screen
      tone="white"
      title={name}
      subtitle={done ? `Completada el ${formatDayInText(fromDayKey(done))}` : stageNames[growth.stage]}
    >
      <PlantView
        key={plant.id}
        species={plant.species}
        color={plant.color}
        size={growth.size}
        from={Math.min(plant.seen, growth.size)}
        label={`${name} en 3D, fase: ${stageNames[growth.stage]}`}
        onGrown={() => {
          if (plant.seen !== growth.size) void markSeen(plant.id, growth.size).catch(failed)
        }}
      />
      {done ? (
        <>
          <motion.div
            className={cx(css.caption, css.finished)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { ...spring.pop, delay: 0.4 } }}
          >
            <h2>Lo has conseguido</h2>
            <p>
              {plural(plant.weeks, 'semana', 'semanas')} de objetivo cumplido. Puedes dejarla aquí el tiempo que quieras: al llevarla
              al jardín podrás plantar otra.
            </p>
            {unlocked && (
              <p className={css.unlocked}>
                <LockSimpleOpen size={18} weight="fill" aria-hidden="true" />
                Planta nueva: {species[unlocked].name.toLowerCase()}
              </p>
            )}
          </motion.div>
          <Button block size="large" onClick={toGarden}>
            Llevar al jardín
          </Button>
        </>
      ) : (
        <>
          <section className={css.progress}>
            <Stages growth={growth} />
            {goal !== null && <h2>{nextStep(plant, growth, goal, weekDone)}</h2>}
            <p>Cada sesión la hace crecer hasta cumplir tu objetivo de la semana. Si descansas, te espera tal como está.</p>
          </section>
          {goal === null && <GoalPrompt weekStart={weekStart} text="Sin objetivo semanal, tu planta no puede crecer." />}
        </>
      )}
      <GardenLink garden={garden} />
    </Screen>
  )
}

export function GrowthScreen() {
  // Deja guardados los retos recién cumplidos: algunos dan una especie que elegir aquí.
  useChallenges()
  const cultivation = useCultivation()
  if (!cultivation) return <Screen tone="white" title="Cultivo">{null}</Screen>
  const { current } = cultivation
  return current ? <Growing cultivation={{ ...cultivation, current }} /> : <Choosing cultivation={cultivation} />
}

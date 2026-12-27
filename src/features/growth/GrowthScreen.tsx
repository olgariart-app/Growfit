import { CaretRight, LockSimpleOpen } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { SPECIES_IDS, type Plant, type SpeciesId } from '@/core/db/schema'
import { formatDayInText, fromDayKey } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { Button, Screen, Sheet, cx, toast } from '@/design'
import { spring } from '@/design/motion'
import { GoalSheet } from '@/features/goals/ui/GoalEditor'
import { changeSpecies, markSeen, moveToGarden, plantSeed, useCultivation, type Cultivation } from './data'
import { LAST_STAGE, STAGES, sessionsToNextStage, type Growth } from './domain/growth'
import { FIRST_SPECIES, species, stageNames } from './domain/species'
import { plantImages, groundImage } from './images'
import css from './GrowthScreen.module.css'
import note from './ui/GrowthNote.module.css'
import { PlantView } from './ui/PlantView'
import { SpeciesPicker } from './ui/SpeciesPicker'

const failed = () => toast.error('No se ha podido guardar el cambio.')

function GardenLink({ garden }: { garden: Plant[] }) {
  const last = garden[0]
  return (
    <Link to="/jardin" className={note.note}>
      <img src={last ? plantImages[last.species] : groundImage} alt="" width={400} height={400} />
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

function Choosing({ cultivation: { garden, completed, goal, weekStart } }: { cultivation: Cultivation }) {
  const [chosen, setChosen] = useState<SpeciesId>(SPECIES_IDS[0])
  const { name, about, weeks } = species[chosen]
  return (
    <Screen
      tone="white"
      title="Cultivo"
      subtitle={garden.length > 0 ? 'Elige otra planta cuando te apetezca.' : 'Elige tu primera planta.'}
    >
      <PlantView species={chosen} size={LAST_STAGE} label={`${name} florecida, en 3D`} />
      <div className={css.caption}>
        <h2>{name}</h2>
        <p>
          {about}. Florece con {plural(weeks, 'semana', 'semanas')} de objetivo cumplido, seguidas o no.
        </p>
      </div>
      <SpeciesPicker value={chosen} completed={completed} onChange={setChosen} />
      {goal === null ? (
        <GoalPrompt weekStart={weekStart} text="Tu planta crece al cumplir tu objetivo. Dime primero cuántos días quieres entrenar." />
      ) : (
        <Button block size="large" onClick={() => void plantSeed(chosen).catch(failed)}>
          Plantar {name.toLowerCase()}
        </Button>
      )}
      <GardenLink garden={garden} />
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
  const { current, garden, completed, goal, weekDone, weekStart } = cultivation
  const { plant, growth } = current
  const { name } = species[plant.species]
  const navigate = useNavigate()
  const [changing, setChanging] = useState(false)
  const done = growth.completedOn
  const unlocked = plant.completedOn ? SPECIES_IDS[FIRST_SPECIES + completed - 1] : undefined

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
          <Button variant="soft" onClick={() => setChanging(true)}>
            Cambiar de planta
          </Button>
          <ChangeSheet open={changing} plant={plant} completed={completed} onClose={() => setChanging(false)} />
        </>
      )}
      <GardenLink garden={garden} />
    </Screen>
  )
}

function ChangeSheet({ open, plant, completed, onClose }: { open: boolean; plant: Plant; completed: number; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Cambiar de planta">
      <p className={css.soft}>Las semanas que llevas también cuentan para la nueva.</p>
      <SpeciesPicker
        value={plant.species}
        completed={completed}
        onChange={(id) => {
          if (id === plant.species) onClose()
          else void changeSpecies(plant.id, id).then(onClose, failed)
        }}
      />
    </Sheet>
  )
}

export function GrowthScreen() {
  const cultivation = useCultivation()
  if (!cultivation) return <Screen tone="white" title="Cultivo">{null}</Screen>
  const { current } = cultivation
  return current ? <Growing cultivation={{ ...cultivation, current }} /> : <Choosing cultivation={cultivation} />
}

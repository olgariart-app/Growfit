import { HandGrabbing, Trophy } from '@phosphor-icons/react'
import { useState } from 'react'
import { SPECIES_IDS, type Plant } from '@/core/db/schema'
import { formatDay, formatDayInText, fromDayKey } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { Screen, Sheet } from '@/design'
import { useCultivation } from '@/features/growth/data'
import { LAST_STAGE } from '@/features/growth/domain/growth'
import { species } from '@/features/growth/domain/species'
import { plantImage } from '@/features/growth/images'
import { PlantView } from '@/features/growth/ui/PlantView'
import { FeaturePreview, type PlannedFeature } from '@/features/shared/FeaturePreview'
import css from './GardenScreen.module.css'

const features: PlannedFeature[] = [
  {
    icon: HandGrabbing,
    tone: 'main',
    title: 'Tu composición',
    summary: 'Coloca, mueve y gira cada elemento',
    details: ['Plantas, árboles, rocas y caminos', 'Guardar elementos sin perderlos', 'Nuevas parcelas al avanzar'],
  },
  {
    icon: Trophy,
    tone: 'warm',
    title: 'Retos y logros',
    summary: 'Desbloquean decoración y especies nuevas',
    details: ['Por constancia, por marcas y por sesiones', 'Sin penalizaciones por descansar'],
  },
]

function PlantSheet({ plant, onClose }: { plant: Plant | null; onClose: () => void }) {
  // Conserva la última mientras el panel se cierra.
  const [last, setLast] = useState(plant)
  if (plant && plant !== last) setLast(plant)
  const name = last && species[last.species].name
  return (
    <Sheet open={plant !== null} onClose={onClose} title={name ?? ''}>
      {last && (
        <>
          <PlantView compact species={last.species} color={last.color} size={LAST_STAGE} label={`${name} florecida, en 3D`} />
          <p className={css.facts}>
            Plantada el {formatDayInText(fromDayKey(last.plantedOn))}
            {last.completedOn && ` y completada el ${formatDayInText(fromDayKey(last.completedOn))}`}. Gírala con el dedo.
          </p>
        </>
      )}
    </Sheet>
  )
}

export function GardenScreen() {
  const cultivation = useCultivation()
  const [open, setOpen] = useState<Plant | null>(null)
  if (!cultivation) {
    return (
      <Screen tone="white" title="Tu jardín" back="/cultivo">
        {null}
      </Screen>
    )
  }
  const { garden } = cultivation
  const missing = SPECIES_IDS.filter((id) => !garden.some((plant) => plant.species === id))

  return (
    <Screen
      tone="white"
      title="Tu jardín"
      subtitle={
        garden.length > 0
          ? `${plural(garden.length, 'planta completada', 'plantas completadas')}. ${garden.length === 1 ? 'Se queda' : 'Se quedan'} aquí para siempre.`
          : 'Aquí se quedarán para siempre las plantas que completes.'
      }
      back="/cultivo"
    >
      {garden.length > 0 && (
        <ul className={css.grid} aria-label="Plantas de tu jardín">
          {garden.map((plant) => (
            <li key={plant.id}>
              <button type="button" className={css.card} onClick={() => setOpen(plant)}>
                <img src={plantImage(plant.species, plant.color)} alt="" width={400} height={400} />
                <strong>{species[plant.species].name}</strong>
                {plant.completedOn && <span>{formatDay(fromDayKey(plant.completedOn))}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && (
        <section className={css.missing}>
          <h2>Por conseguir</h2>
          <ul>
            {missing.map((id) => (
              <li key={id}>
                <img src={plantImage(id)} alt="" width={400} height={400} />
                <span>{species[id].name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <FeaturePreview phase={5} intro="Podrás colocar tus plantas en una parcela en 3D." features={features} />
      <PlantSheet plant={open} onClose={() => setOpen(null)} />
    </Screen>
  )
}

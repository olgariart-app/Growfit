import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import type { Plant } from '@/core/db/schema'
import { petalHue } from '@/features/growth/domain/colors'
import { species } from '@/features/growth/domain/species'
import { plantImage } from '@/features/growth/images'
import css from './HomeScreen.module.css'

interface PlantHeaderProps {
  plant: Plant
  date: string
  title: string
  cheer: string
  week: string
}

/** El saludo sobre el color de la flor que se está cultivando. Toda la tarjeta lleva a Cultivo. */
export function PlantHeader({ plant, date, title, cheer, week }: PlantHeaderProps) {
  return (
    <div className={css.plantHeader} style={{ '--hue': petalHue(plant.species, plant.color) } as CSSProperties}>
      {/* `Screen` ya le da estos textos al lector de pantalla. */}
      <div aria-hidden="true">
        <span>{date}</span>
        <strong>{title}</strong>
        <p className={css.cheer}>{cheer}</p>
        <p>{week}</p>
      </div>
      <Link to="/cultivo" aria-label={`Tu planta: ${species[plant.species].name}`}>
        <img src={plantImage(plant.species, plant.color)} alt="" width={400} height={400} />
      </Link>
    </div>
  )
}

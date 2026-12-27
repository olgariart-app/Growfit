import { CaretRight } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { useCultivation } from '../data'
import { species } from '../domain/species'
import { plantImage, groundImage } from '../images'
import css from './GrowthNote.module.css'

/** Al terminar de entrenar: solo aparece si la planta ha crecido desde la última vez que se miró. */
export function GrowthNote() {
  const current = useCultivation()?.current
  if (!current || current.growth.size <= current.plant.seen) return null
  const { plant, growth } = current
  const name = species[plant.species].name.toLowerCase()
  return (
    <Link to="/cultivo" className={css.note}>
      <img src={growth.completedOn ? plantImage(plant.species, plant.color) : groundImage} alt="" width={400} height={400} />
      <span>
        <strong>{growth.completedOn ? `Tu ${name} ha florecido` : `Tu ${name} ha crecido`}</strong>
        <span>Verla en Cultivo</span>
      </span>
      <CaretRight size={18} weight="bold" aria-hidden="true" />
    </Link>
  )
}

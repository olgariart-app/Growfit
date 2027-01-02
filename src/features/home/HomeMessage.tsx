import { CaretRight } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { useCultivation } from '@/features/growth/data'
import { species } from '@/features/growth/domain/species'
import { groundImage, plantImage } from '@/features/growth/images'
import note from '@/features/growth/ui/GrowthNote.module.css'
import { homeMessage } from './domain/message'

interface HomeMessageProps {
  now: Date
  trainsToday: boolean
  trainedToday: boolean
  paused: boolean
}

/** Una frase de ánimo y cómo va la planta. Lleva a Cultivo. */
export function HomeMessage(moment: HomeMessageProps) {
  const cultivation = useCultivation()
  if (!cultivation) return null
  const { current, goal, weekDone } = cultivation
  const plant = current && { name: species[current.plant.species].name.toLowerCase(), finished: Boolean(current.growth.completedOn) }
  const { title, text } = homeMessage({ ...moment, hasGoal: goal !== null, weekDone, plant })
  return (
    <Link to="/cultivo" className={note.note}>
      <img src={current ? plantImage(current.plant.species, current.plant.color) : groundImage} alt="" width={400} height={400} />
      <span>
        <strong>{title}</strong>
        <span>{text}</span>
      </span>
      <CaretRight size={18} weight="bold" aria-hidden="true" />
    </Link>
  )
}

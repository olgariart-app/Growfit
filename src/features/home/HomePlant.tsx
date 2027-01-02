import { Link } from 'react-router'
import { useCultivation } from '@/features/growth/data'
import { species } from '@/features/growth/domain/species'
import { plantImage } from '@/features/growth/images'
import { plantState } from './domain/message'
import css from './HomeScreen.module.css'

/** La planta de ahora, junto al nombre. Sin planta no se ve nada. */
export function HomePlant({ moment }: { moment: Parameters<typeof plantState>[1] }) {
  const cultivation = useCultivation()
  if (!cultivation?.current) return null
  const { current, goal, weekDone } = cultivation
  const { plant, growth } = current
  return (
    <Link to="/cultivo" className={css.plant}>
      <img src={plantImage(plant.species, plant.color)} alt="" width={400} height={400} />
      <strong>{species[plant.species].name}</strong>
      <span>{plantState({ finished: Boolean(growth.completedOn), weekDone, hasGoal: goal !== null }, moment)}</span>
    </Link>
  )
}

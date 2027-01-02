import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Plant } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { plural } from '@/core/lib/labels'
import { Screen, toast } from '@/design'
import { useChallenges } from '@/features/challenges/data'
import { challengeFor } from '@/features/challenges/domain/challenges'
import { byEffort, offeredSpecies, species } from '@/features/growth/domain/species'
import { plantImage } from '@/features/growth/images'
import { addPiece, storePiece, useGarden } from './data'
import { ITEM_IDS, items } from './domain/catalog'
import { PLOTS } from './domain/placement'
import { itemImage } from './images'
import { PlantSheet } from './ui/PlantSheet'
import css from './ui/Garden.module.css'

/** Lo conseguido y lo que falta. Lo pendiente se ve en silueta y dice cómo se consigue. */
export function CollectionScreen() {
  const garden = useGarden()
  const states = useChallenges()
  const navigate = useNavigate()
  const [open, setOpen] = useState<Plant | null>(null)
  if (!garden || !states) return <Screen tone="white" title="Colección" back="/jardin">{null}</Screen>
  const { plants, pieces, unlocked } = garden
  const missing = offeredSpecies.filter((id) => !plants.some((plant) => plant.species === id)).sort(byEffort)
  const locked = ITEM_IDS.filter((id) => !unlocked.items.includes(id))
  const source = (id: (typeof ITEM_IDS)[number]) => states.find(({ challenge }) => challenge.reward.items?.includes(id))?.challenge
  const placed = open && pieces.find(({ plantId }) => plantId === open.id)

  const toggle = async (plant: Plant) => {
    setOpen(null)
    try {
      if (placed) {
        await storePiece(placed.id)
        toast.success('Guardada en tu colección')
      } else if ((await addPiece({ plantId: plant.id })) === 'full') toast.error('No queda sitio en el jardín.')
      else void navigate('/jardin/decorar')
    } catch {
      toast.error('No se ha podido guardar el cambio.')
    }
  }

  return (
    <Screen
      tone="white"
      title="Colección"
      subtitle={`${plural(states.filter(({ done }) => done).length, 'reto conseguido', 'retos conseguidos')} de ${states.length}. Lo que consigues se queda para siempre.`}
      back="/jardin"
    >
      <section className={css.section}>
        <h2>
          Plantas <span>{plants.length}</span>
        </h2>
        {plants.length > 0 ? (
          <ul className={css.grid}>
            {plants.map((plant) => (
              <li key={plant.id}>
                <button type="button" className={css.card} onClick={() => setOpen(plant)}>
                  <img src={plantImage(plant.species, plant.color)} alt="" width={400} height={400} />
                  <strong>{species[plant.species].name}</strong>
                  {plant.completedOn && <span>{formatDay(fromDayKey(plant.completedOn))}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={css.soft}>Aquí se quedarán las plantas que completes en Cultivo.</p>
        )}
      </section>
      {missing.length > 0 && (
        <section className={css.section}>
          <h2>Plantas por conseguir</h2>
          <ul className={css.small}>
            {missing.map((id) => (
              <li key={id} className={css.locked}>
                <img src={plantImage(id)} alt="" width={400} height={400} />
                <strong>{species[id].name}</strong>
                {!unlocked.given.includes(id) && <span>{challengeFor(id)?.about.split('.')[0]}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={css.section}>
        <h2>
          Decoración{' '}
          <span>
            {unlocked.items.length} de {ITEM_IDS.length}
          </span>
        </h2>
        <ul className={css.small}>
          {unlocked.items.map((id) => (
            <li key={id}>
              <img src={itemImage(id)} alt="" width={300} height={300} />
              <strong>{items[id].name}</strong>
            </li>
          ))}
          {locked.map((id) => (
            <li key={id} className={css.locked}>
              <img src={itemImage(id)} alt="" width={300} height={300} />
              <strong>{items[id].name}</strong>
              <span>{source(id)?.about.split('.')[0]}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className={css.section}>
        <h2>
          Parcelas{' '}
          <span>
            {unlocked.plots} de {PLOTS.length}
          </span>
        </h2>
        <p className={css.soft}>
          {unlocked.plots < PLOTS.length
            ? `La siguiente: ${states
                .filter(({ challenge, done }) => challenge.reward.plot && !done)
                .map(({ challenge }) => challenge.name)
                .join(', ')}.`
            : 'Tienes el jardín completo.'}
        </p>
      </section>
      <PlantSheet plant={open} placed={Boolean(placed)} onToggle={(plant) => void toggle(plant)} onClose={() => setOpen(null)} />
    </Screen>
  )
}

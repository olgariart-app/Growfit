import { Check, LockSimple } from '@phosphor-icons/react'
import { SPECIES_IDS, type SpeciesId } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { cx } from '@/design'
import { challengeFor } from '@/features/challenges/domain/challenges'
import { plantsToUnlock, species } from '../domain/species'
import { plantImage } from '../images'
import css from './SpeciesPicker.module.css'

interface SpeciesPickerProps {
  value: SpeciesId
  /** Plantas completadas y especies ganadas en retos. */
  unlocks: number
  available: SpeciesId[]
  onChange: (id: SpeciesId) => void
}

/** Las que faltan por desbloquear se ven como siluetas y dicen qué piden. */
export function SpeciesPicker({ value, unlocks, available, onChange }: SpeciesPickerProps) {
  // Primero las que ya se pueden plantar.
  const ordered = [...available, ...SPECIES_IDS.filter((id) => !available.includes(id))]
  const missing = (id: SpeciesId) => {
    const plants = plantsToUnlock(id)
    return plants === null ? challengeFor(id)?.about.split('.')[0] : `Completa ${plural(plants - unlocks, 'planta', 'plantas')} más`
  }
  return (
    <section className={css.plants}>
      <header>
        <h2>Elige tu planta</h2>
        <span>
          {available.length} de {SPECIES_IDS.length} disponibles
        </span>
      </header>
      <ul className={css.grid} aria-label="Plantas">
        {ordered.map((id) => {
          const { name, weeks } = species[id]
          const image = <img src={plantImage(id)} alt="" width={400} height={400} />
          if (!available.includes(id)) {
            return (
              <li key={id} className={cx(css.card, css.locked)}>
                {image}
                <strong>
                  <LockSimple size={14} weight="fill" aria-label="Bloqueada" /> {name}
                </strong>
                <span>{missing(id)}</span>
              </li>
            )
          }
          return (
            <li key={id}>
              <button type="button" className={css.card} aria-pressed={id === value} onClick={() => onChange(id)}>
                {image}
                <strong>{name}</strong>
                <span>{plural(weeks, 'semana', 'semanas')}</span>
                {id === value && <Check className={css.check} size={14} weight="bold" aria-hidden="true" />}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

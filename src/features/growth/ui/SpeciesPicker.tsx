import { Check, LockSimple } from '@phosphor-icons/react'
import { SPECIES_IDS, type SpeciesId } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { cx } from '@/design'
import { plantsToUnlock, species, unlockedSpecies } from '../domain/species'
import { plantImage } from '../images'
import css from './SpeciesPicker.module.css'

interface SpeciesPickerProps {
  value: SpeciesId
  /** Plantas completadas y especies ganadas en retos. */
  unlocks: number
  onChange: (id: SpeciesId) => void
}

/** Las que faltan por desbloquear se ven como siluetas y dicen qué piden. */
export function SpeciesPicker({ value, unlocks, onChange }: SpeciesPickerProps) {
  const unlocked = unlockedSpecies(unlocks)
  return (
    <ul className={css.grid} aria-label="Plantas">
      {SPECIES_IDS.map((id) => {
        const { name, weeks } = species[id]
        const image = <img src={plantImage(id)} alt="" width={400} height={400} />
        if (!unlocked.includes(id)) {
          return (
            <li key={id} className={cx(css.card, css.locked)}>
              {image}
              <strong>
                <LockSimple size={14} weight="fill" aria-label="Bloqueada" /> {name}
              </strong>
              <span>Completa {plural(plantsToUnlock(id) - unlocks, 'planta', 'plantas')} más</span>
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
  )
}

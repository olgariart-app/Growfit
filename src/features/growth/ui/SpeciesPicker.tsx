import { Check, LockSimple } from '@phosphor-icons/react'
import type { SpeciesId } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { cx } from '@/design'
import { challengeFor } from '@/features/challenges/domain/challenges'
import { byEffort, offeredSpecies, plantsToUnlock, species } from '../domain/species'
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
  const locked = offeredSpecies.filter((id) => !available.includes(id)).sort(byEffort)
  const missing = (id: SpeciesId) => {
    const plants = plantsToUnlock(id)
    return plants === null ? challengeFor(id)?.about.split('.')[0] : `Completa ${plural(plants - unlocks, 'planta', 'plantas')} más`
  }
  return (
    <section className={css.plants}>
      <header>
        <h2>Elige tu planta</h2>
        <span>
          {available.length} de {offeredSpecies.length} disponibles
        </span>
      </header>
      <ul className={css.grid} aria-label="Plantas disponibles">
        {available.map((id) => (
          <li key={id}>
            <button type="button" className={css.card} aria-pressed={id === value} onClick={() => onChange(id)}>
              <img src={plantImage(id)} alt="" width={400} height={400} />
              <strong>{species[id].name}</strong>
              <span>{plural(species[id].weeks, 'semana', 'semanas')}</span>
              {id === value && <Check className={css.check} size={14} weight="bold" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
      {locked.length > 0 && (
        <>
          <header>
            <h2>Por desbloquear</h2>
            <span>De más fácil a más difícil</span>
          </header>
          <ul className={css.grid} aria-label="Plantas por desbloquear">
            {locked.map((id) => (
              <li key={id} className={cx(css.card, css.locked)}>
                <img src={plantImage(id)} alt="" width={400} height={400} />
                <strong>
                  <LockSimple size={14} weight="fill" aria-label="Bloqueada" /> {species[id].name}
                </strong>
                <span>{missing(id)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

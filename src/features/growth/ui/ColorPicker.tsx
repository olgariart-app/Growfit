import type { SpeciesId } from '@/core/db/schema'
import { plantColor, plantColors } from '../domain/colors'
import css from './ColorPicker.module.css'

interface ColorPickerProps {
  species: SpeciesId
  value: string
  onChange: (id: string) => void
}

/** Muestras de color. Va junto a la planta en 3D, que es donde se ve cómo queda. */
export function ColorPicker({ species, value, onChange }: ColorPickerProps) {
  return (
    <div className={css.picker}>
      <ul className={css.colors} aria-label="Colores">
        {plantColors[species].map(({ id, name, swatch }) => (
          <li key={id}>
            <button type="button" aria-label={name} aria-pressed={id === value} onClick={() => onChange(id)}>
              <i style={{ background: swatch }} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p aria-live="polite">
        Color: <strong>{plantColor(species, value).name}</strong>
      </p>
    </div>
  )
}

import type { SpeciesId } from '@/core/db/schema'
import { plantColors } from '../domain/colors'
import { plantImage } from '../images'
import css from './ColorPicker.module.css'

interface ColorPickerProps {
  species: SpeciesId
  value: string
  onChange: (id: string) => void
}

export function ColorPicker({ species, value, onChange }: ColorPickerProps) {
  return (
    <ul className={css.colors} aria-label="Colores">
      {plantColors[species].map(({ id, name, swatch }) => (
        <li key={id}>
          <button type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
            <img src={plantImage(species, id)} alt="" width={400} height={400} />
            <span>
              <i style={{ background: swatch }} aria-hidden="true" />
              {name}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

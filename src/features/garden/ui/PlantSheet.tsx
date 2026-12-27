import { useState } from 'react'
import type { Plant } from '@/core/db/schema'
import { formatDayInText, fromDayKey } from '@/core/lib/dates'
import { Button, Sheet } from '@/design'
import { LAST_STAGE } from '@/features/growth/domain/growth'
import { species } from '@/features/growth/domain/species'
import { PlantView } from '@/features/growth/ui/PlantView'
import css from './Garden.module.css'

interface PlantSheetProps {
  plant: Plant | null
  placed: boolean
  onToggle: (plant: Plant) => void
  onClose: () => void
}

export function PlantSheet({ plant, placed, onToggle, onClose }: PlantSheetProps) {
  // Conserva la última mientras el panel se cierra.
  const [last, setLast] = useState({ plant, placed })
  if (plant && (plant !== last.plant || placed !== last.placed)) setLast({ plant, placed })
  const shown = last.plant
  const name = shown && species[shown.species].name
  return (
    <Sheet open={plant !== null} onClose={onClose} title={name ?? ''}>
      {shown && (
        <>
          <PlantView compact species={shown.species} color={shown.color} size={LAST_STAGE} label={`${name} florecida, en 3D`} />
          <p className={css.facts}>
            Plantada el {formatDayInText(fromDayKey(shown.plantedOn))}
            {shown.completedOn && ` y completada el ${formatDayInText(fromDayKey(shown.completedOn))}`}. Gírala con el dedo.
          </p>
          <Button block variant={last.placed ? 'secondary' : 'primary'} onClick={() => onToggle(shown)}>
            {last.placed ? 'Retirar del jardín' : 'Colocar en el jardín'}
          </Button>
        </>
      )}
    </Sheet>
  )
}

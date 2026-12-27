import { PaintBrushBroad, Plant as PlantIcon, Trophy } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Plant } from '@/core/db/schema'
import { plural } from '@/core/lib/labels'
import { Button, IconTile, ListGroup, ListRow, Screen, toast } from '@/design'
import { useChallenges } from '@/features/challenges/data'
import { storePiece, useGarden } from './data'
import { GardenView } from './ui/GardenView'
import { PlantSheet } from './ui/PlantSheet'
import css from './ui/Garden.module.css'

export function GardenScreen() {
  const garden = useGarden()
  const states = useChallenges()
  const navigate = useNavigate()
  const [open, setOpen] = useState<Plant | null>(null)
  if (!garden || !states) return <Screen tone="white" title="Tu jardín" back="/cultivo">{null}</Screen>
  const { plants, pieces, unlocked } = garden
  const done = states.filter((state) => state.done)
  const fresh = done.filter((state) => !state.done?.seen).length
  const next = states.filter((state) => !state.done).sort((a, b) => b.progress / b.challenge.target - a.progress / a.challenge.target)[0]

  return (
    <Screen
      tone="white"
      title="Tu jardín"
      subtitle={
        plants.length > 0
          ? 'Gíralo con un dedo y acércate con dos. Toca una planta para verla sola.'
          : 'Aquí vivirán las plantas que completes. Puedes ir preparándolo.'
      }
      back="/cultivo"
    >
      <GardenView
        className={css.view}
        garden={garden}
        label={`Tu jardín en 3D, con ${plural(pieces.length, 'pieza', 'piezas')}`}
        onTap={(id) => {
          const plantId = pieces.find((piece) => piece.id === id)?.plantId
          const plant = plants.find((one) => one.id === plantId)
          if (plant) setOpen(plant)
        }}
      />
      <Button block size="large" icon={<PaintBrushBroad size={21} weight="fill" />} onClick={() => void navigate('/jardin/decorar')}>
        Decorar
      </Button>
      <ListGroup>
        <ListRow
          icon={
            <IconTile tone="warm">
              <Trophy size={22} weight="duotone" />
            </IconTile>
          }
          label="Retos"
          detail={
            fresh > 0
              ? plural(fresh, 'reto nuevo conseguido', 'retos nuevos conseguidos')
              : next
                ? `${next.challenge.name}: ${next.progress} de ${next.challenge.target}`
                : 'Los has conseguido todos'
          }
          to="/jardin/retos"
        />
        <ListRow
          icon={
            <IconTile tone="main">
              <PlantIcon size={22} weight="duotone" />
            </IconTile>
          }
          label="Colección"
          detail={`${plural(plants.length, 'planta', 'plantas')} y ${plural(unlocked.items.length, 'elemento', 'elementos')}`}
          to="/jardin/coleccion"
        />
      </ListGroup>
      <PlantSheet
        plant={open}
        placed
        onToggle={(plant) => {
          setOpen(null)
          const piece = pieces.find(({ plantId }) => plantId === plant.id)
          if (piece) void storePiece(piece.id).then(() => toast.success('Guardada en tu colección'), () => toast.error('No se ha podido guardar el cambio.'))
        }}
        onClose={() => setOpen(null)}
      />
    </Screen>
  )
}

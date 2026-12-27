import { ArrowClockwise, ArrowCounterClockwise, Check, Tray } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import type { GardenPiece } from '@/core/db/schema'
import { Button, IconButton, Screen, cx, toast } from '@/design'
import { species } from '@/features/growth/domain/species'
import { plantImage } from '@/features/growth/images'
import { addPiece, movePiece, storePiece, turnPiece, useGarden, type Garden } from './data'
import { ITEM_KINDS, isItem, items, kindNames, type ItemKind } from './domain/catalog'
import type { GardenScene } from './garden3d'
import { itemImage } from './images'
import { GardenView } from './ui/GardenView'
import css from './ui/Decorate.module.css'

const failed = () => toast.error('No se ha podido guardar el cambio.')
const EIGHTH = Math.PI / 4

const pieceName = ({ plantId, item }: GardenPiece, { plants }: Garden) => {
  const plant = plants.find(({ id }) => id === plantId)
  return plant ? species[plant.species].name : isItem(item) ? items[item].name : ''
}

interface ShelfProps {
  garden: Garden
  onAdd: (what: Parameters<typeof addPiece>[0]) => void
}

/** Lo que se puede poner: las plantas guardadas y los elementos conseguidos. */
function Shelf({ garden: { pieces, plants, unlocked }, onAdd }: ShelfProps) {
  const stored = plants.filter(({ id }) => !pieces.some(({ plantId }) => plantId === id))
  const kinds = ITEM_KINDS.filter((kind) => unlocked.items.some((id) => items[id].kind === kind))
  const [chosen, setChosen] = useState<'plants' | ItemKind>(stored.length > 0 ? 'plants' : 'flowers')
  return (
    <div className={css.shelf}>
      <div className={css.kinds} role="group" aria-label="Qué poner">
        {(['plants', ...kinds] as const).map((kind) => (
          <button key={kind} type="button" aria-pressed={kind === chosen} onClick={() => setChosen(kind)}>
            {kind === 'plants' ? 'Tus plantas' : kindNames[kind]}
          </button>
        ))}
      </div>
      {chosen === 'plants' && stored.length === 0 ? (
        <p className={css.empty}>
          {plants.length > 0 ? 'Todas tus plantas ya están puestas.' : 'Aquí tendrás las plantas que completes en Cultivo.'}
        </p>
      ) : (
        <ul className={css.options}>
          {chosen === 'plants'
            ? stored.map((plant) => (
                <li key={plant.id}>
                  <button type="button" onClick={() => onAdd({ plantId: plant.id })}>
                    <img src={plantImage(plant.species, plant.color)} alt="" width={400} height={400} />
                    {species[plant.species].name}
                  </button>
                </li>
              ))
            : unlocked.items
                .filter((id) => items[id].kind === chosen)
                .map((id) => (
                  <li key={id}>
                    <button type="button" onClick={() => onAdd({ item: id })}>
                      <img src={itemImage(id)} alt="" width={300} height={300} />
                      {items[id].name}
                    </button>
                  </li>
                ))}
          <li>
            <Link to="/jardin/retos" className={css.more}>
              Consigue más en Retos
            </Link>
          </li>
        </ul>
      )}
    </div>
  )
}

export function DecorateScreen() {
  const garden = useGarden()
  const scene = useRef<GardenScene>(null)
  const [selected, setSelected] = useState<string | null>(null)
  if (!garden) return <Screen tone="white" title="Decorar" back="/jardin">{null}</Screen>
  const piece = garden.pieces.find(({ id }) => id === selected)

  const add: ShelfProps['onAdd'] = (what) =>
    void addPiece(what, scene.current?.center()).then((result) => {
      if (typeof result === 'object') setSelected(result.id)
      else if (result === 'full') toast.error('No queda sitio. Guarda alguna pieza o consigue otra parcela.')
    }, failed)
  const turn = (by: number) => piece && void turnPiece(piece.id, piece.turn + by).catch(failed)

  return (
    <Screen
      tone="white"
      title="Decorar"
      subtitle={piece ? 'Arrástrala para moverla.' : 'Toca una pieza para moverla. Todo se guarda solo.'}
      back="/jardin"
      footer={
        <div className={css.panel}>
          {piece ? (
            <div className={css.tools}>
              <strong>{pieceName(piece, garden)}</strong>
              <div>
                <IconButton label="Girar a la izquierda" onClick={() => turn(EIGHTH)}>
                  <ArrowCounterClockwise size={22} weight="bold" />
                </IconButton>
                <IconButton label="Girar a la derecha" onClick={() => turn(-EIGHTH)}>
                  <ArrowClockwise size={22} weight="bold" />
                </IconButton>
                <Button
                  size="compact"
                  variant="secondary"
                  icon={<Tray size={19} weight="bold" />}
                  onClick={() => {
                    setSelected(null)
                    void storePiece(piece.id).then(() => toast.success(piece.plantId ? 'Guardada en tu colección' : 'Retirado del jardín'), failed)
                  }}
                >
                  Guardar
                </Button>
                <Button size="compact" icon={<Check size={19} weight="bold" />} onClick={() => setSelected(null)}>
                  Listo
                </Button>
              </div>
            </div>
          ) : (
            <Shelf garden={garden} onAdd={add} />
          )}
        </div>
      }
    >
      <GardenView
        handle={scene}
        className={cx(css.stage)}
        garden={garden}
        editing
        selected={piece ? selected : null}
        label="Tu jardín en 3D. Con una pieza elegida, las flechas la mueven."
        onTap={setSelected}
        onMove={(id, to) => void movePiece(id, to).catch(failed)}
      />
    </Screen>
  )
}

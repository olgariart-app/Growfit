import { useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { cx } from '@/design'
import { plantColor } from '@/features/growth/domain/colors'
import type { Garden } from '../data'
import { PLANT_RADIUS, isItem, items } from '../domain/catalog'
import { clampToLand, collides, type Point } from '../domain/placement'
import type { GardenScene, ScenePiece } from '../garden3d'
import css from './GardenView.module.css'

interface GardenViewProps {
  garden: Garden
  label: string
  editing?: boolean
  selected?: string | null
  className?: string
  onTap?: (id: string | null) => void
  onMove?: (id: string, to: Point) => void
  /** Para lo que se hace desde fuera del lienzo, como saber qué punto se está mirando. */
  handle?: RefObject<GardenScene | null>
}

const isDark = () => document.documentElement.dataset.theme === 'dark'

function scenePieces({ pieces, plants }: Garden): ScenePiece[] {
  return pieces.flatMap(({ id, plantId, item, x, z, turn }): ScenePiece[] => {
    if (isItem(item)) {
      const { radius, flat = false, kind } = items[item]
      return [{ id, model: item, x, z, turn, radius, flat, plant: false, sways: kind === 'flowers' || kind === 'trees' }]
    }
    const plant = plants.find((one) => one.id === plantId)
    if (!plant) return []
    return [{ id, model: `${plant.species}:${plantColor(plant.species, plant.color).id}`, x, z, turn, radius: PLANT_RADIUS, flat: false, plant: true, sways: true }]
  })
}

const STEPS: Record<string, [right: number, down: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** El jardín en 3D. Three.js y los modelos se descargan aquí, al abrirlo. */
export function GardenView({ garden, label, editing = false, selected = null, className, onTap, onMove, handle }: GardenViewProps) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<GardenScene | null>(null)
  const still = useReducedMotion() ?? false
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  // iOS puede retirar los gráficos a una app en segundo plano: al volver, se monta otra vez.
  const [attempt, setAttempt] = useState(0)
  const pieces = useMemo(() => scenePieces(garden), [garden])
  const { plots } = garden.unlocked
  const latest = useRef({ garden, pieces, plots, editing, selected, onTap, onMove })
  useEffect(() => {
    latest.current = { garden, pieces, plots, editing, selected, onTap, onMove }
  })

  useEffect(() => {
    const box = host.current
    if (!box) return
    const canvas = document.createElement('canvas')
    box.append(canvas)
    let closed = false
    const restored = () => setAttempt((count) => count + 1)
    canvas.addEventListener('webglcontextrestored', restored)
    const resizer = new ResizeObserver(() => scene.current?.resize())
    const theme = new MutationObserver(() => scene.current?.setDark(isDark()))

    import('../garden3d')
      .then(({ createGardenScene }) => {
        if (closed) return
        const now = latest.current
        const created = createGardenScene(canvas, {
          dark: isDark(),
          still,
          plots: now.plots,
          onTap: (id) => latest.current.onTap?.(id),
          onDrag: (id, to) => {
            const { garden: current } = latest.current
            const piece = current.pieces.find((one) => one.id === id)
            if (!piece) return { at: to, ok: false }
            const at = clampToLand({ ...piece, ...to }, current.unlocked.plots)
            return { at, ok: !collides({ ...piece, ...at }, current.pieces) }
          },
          onDrop: (id, at) => latest.current.onMove?.(id, at),
        })
        created.setPieces(now.pieces)
        created.setEditing(now.editing)
        created.select(now.selected)
        scene.current = created
        if (handle) handle.current = created
        resizer.observe(canvas)
        theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
        setState('ready')
      })
      .catch(() => {
        if (!closed) setState('failed')
      })

    return () => {
      closed = true
      canvas.removeEventListener('webglcontextrestored', restored)
      resizer.disconnect()
      theme.disconnect()
      if (handle) handle.current = null
      if (scene.current) {
        scene.current.dispose()
        scene.current = null
        // Safari limita cuántos lienzos 3D puede haber: se suelta sin esperar al recolector.
        canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
      }
      canvas.remove()
    }
  }, [still, attempt, handle])

  useEffect(() => scene.current?.setPlots(plots), [plots])
  useEffect(() => scene.current?.setPieces(pieces), [pieces])
  useEffect(() => scene.current?.setEditing(editing), [editing])
  useEffect(() => scene.current?.select(selected), [selected])

  /** Con teclado, las flechas mueven la pieza elegida. */
  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key]
    const piece = pieces.find(({ id }) => id === selected)
    if (!editing || !step || !piece) return
    event.preventDefault()
    onMove?.(piece.id, clampToLand({ ...garden.pieces.find(({ id }) => id === piece.id)!, x: piece.x + step[0] * 0.25, z: piece.z + step[1] * 0.25 }, plots))
  }

  return (
    <div
      className={cx(css.view, className)}
      role={editing ? 'application' : 'img'}
      aria-label={label}
      tabIndex={editing ? 0 : undefined}
      onKeyDown={onKeyDown}
    >
      <div ref={host} className={cx(css.host, state === 'ready' && css.ready)} />
      {state === 'loading' && <p className={css.message}>Preparando tu jardín…</p>}
      {state === 'failed' && <p className={css.message}>Este dispositivo no ha podido mostrar el jardín en 3D. Tus plantas están en la colección.</p>}
    </div>
  )
}

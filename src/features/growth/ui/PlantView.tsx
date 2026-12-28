import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { SpeciesId } from '@/core/db/schema'
import { cx } from '@/design'
import { usePanel } from '@/design/panel'
import { LAST_STAGE } from '../domain/growth'
import { plantImage, groundImage } from '../images'
import type { GrowthScene } from '../plant3d'
import css from './PlantView.module.css'

interface PlantViewProps {
  species: SpeciesId
  color?: string
  /** De 0 (semilla) a 5 (florecida), con decimales. */
  size: number
  /** Desde dónde empieza a crecer al aparecer. */
  from?: number
  label: string
  compact?: boolean
  onGrown?: () => void
}

const isDark = () => document.documentElement.dataset.theme === 'dark'

/** La planta en 3D. Three.js se descarga aquí, la primera vez que hace falta. */
export function PlantView({ species, color, size, from = size, label, compact, onGrown }: PlantViewProps) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<GrowthScene | null>(null)
  const still = useReducedMotion() ?? false
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  // iOS puede retirar los gráficos a una app en segundo plano: al volver, se monta otra vez.
  const [attempt, setAttempt] = useState(0)
  const panel = usePanel()
  const prepare = panel?.near ?? true
  const shown = panel?.active ?? true
  /** Cuántas veces se ha montado la escena, y hasta dónde ha crecido en ella. */
  const [built, setBuilt] = useState(0)
  const grown = useRef(from)
  const latest = useRef({ species, color, size, from, onGrown })
  useEffect(() => {
    latest.current = { species, color, size, from, onGrown }
  })

  useEffect(() => {
    const box = host.current
    if (!box || !prepare) return
    const canvas = document.createElement('canvas')
    box.append(canvas)
    let closed = false
    const restored = () => setAttempt((count) => count + 1)
    canvas.addEventListener('webglcontextrestored', restored)
    const resizer = new ResizeObserver(() => scene.current?.resize())
    const theme = new MutationObserver(() => scene.current?.setDark(isDark()))

    import('../plant3d')
      .then(({ createGrowthScene }) => {
        if (closed) return
        const { from: start, ...now } = latest.current
        scene.current = createGrowthScene(canvas, { species: now.species, color: now.color, stage: start, dark: isDark(), still })
        resizer.observe(canvas)
        theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
        setState('ready')
        grown.current = start
        setBuilt((count) => count + 1)
      })
      .catch(() => {
        if (!closed) setState('failed')
      })

    return () => {
      closed = true
      canvas.removeEventListener('webglcontextrestored', restored)
      resizer.disconnect()
      theme.disconnect()
      if (scene.current) {
        scene.current.dispose()
        scene.current = null
        // Safari limita cuántos lienzos 3D puede haber: se suelta sin esperar al recolector.
        canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
      }
      canvas.remove()
    }
  }, [still, attempt, prepare])

  const planted = useRef({ species, color })
  useEffect(() => {
    const before = planted.current
    planted.current = { species, color }
    if (!scene.current || (before.species === species && before.color === color)) return
    scene.current.setSpecies(species, color, size)
    grown.current = size
  }, [species, color, size])

  // Crece cuando se está mirando, no mientras se prepara al lado de otra pestaña.
  useEffect(() => {
    if (!scene.current || built === 0 || !shown) return
    if (grown.current !== size) scene.current.growTo(size)
    grown.current = size
    latest.current.onGrown?.()
  }, [built, shown, size])

  return (
    <div className={cx(css.view, compact && css.compact)} role="img" aria-label={label}>
      <div ref={host} className={cx(css.host, state === 'ready' && css.ready)} />
      {/* Se gira tocando la planta. A los lados, el dedo cambia de pestaña. */}
      {panel && <span className={css.side} />}
      {panel && <span className={css.side} />}
      {state === 'failed' && (
        <div className={css.fallback}>
          <img src={size >= LAST_STAGE ? plantImage(species, color) : groundImage} alt="" width={400} height={400} />
          <p>Este dispositivo no ha podido mostrar la planta en 3D.</p>
        </div>
      )}
    </div>
  )
}

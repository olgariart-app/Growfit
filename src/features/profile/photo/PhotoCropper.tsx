import { MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { MAX_ZOOM, clampCrop, moveCrop, scaleOf, zoomCrop, type Crop, type Size } from './crop'
import css from './Photo.module.css'

interface PhotoCropperProps {
  source: string
  crop: Crop
  onChange: (crop: Crop) => void
}

const STEP = 12
const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}

/** Un dedo mueve la foto y dos la acercan. La barra y las flechas hacen lo mismo sin gestos. */
export function PhotoCropper({ source, crop, onChange }: PhotoCropperProps) {
  const frame = useRef<HTMLDivElement>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  // Varios eventos pueden llegar antes de que React pinte: se parte siempre del último encuadre.
  const latest = useRef(crop)
  const [view, setView] = useState(0)
  const [size, setSize] = useState<Size | null>(null)

  useLayoutEffect(() => {
    const element = frame.current
    if (!element) return
    const observer = new ResizeObserver(() => setView(element.clientWidth))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const update = (next: Crop) => {
    latest.current = next
    onChange(next)
  }

  const middle = () => {
    const points = [...fingers.current.values()]
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    }
  }
  const spread = () => {
    const [a, b] = [...fingers.current.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!size || !fingers.current.has(event.pointerId)) return
    const from = middle()
    const wide = spread()
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const to = middle()
    let next = moveCrop(latest.current, size, view, to.x - from.x, to.y - from.y)
    if (wide > 0) {
      const box = event.currentTarget.getBoundingClientRect()
      const at = { x: to.x - box.left - box.width / 2, y: to.y - box.top - box.height / 2 }
      next = zoomCrop(next, size, view, next.zoom * (spread() / wide), at)
    }
    update(next)
  }

  const lift = (event: PointerEvent<HTMLDivElement>) => fingers.current.delete(event.pointerId)

  const onKeyDown = (event: KeyboardEvent) => {
    const step = arrows[event.key]
    if (!step || !size) return
    event.preventDefault()
    update(moveCrop(latest.current, size, view, ...step))
  }

  const scale = size ? scaleOf(size, view, crop.zoom) : 0
  return (
    <div className={css.cropper}>
      <div
        ref={frame}
        className={css.frame}
        role="group"
        tabIndex={0}
        aria-label="Foto. Arrástrala o usa las flechas para moverla."
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
        }}
        onPointerMove={onPointerMove}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        <img
          src={source}
          alt=""
          draggable={false}
          onLoad={({ currentTarget }) => {
            const loaded = { width: currentTarget.naturalWidth, height: currentTarget.naturalHeight }
            setSize(loaded)
            update(clampCrop(latest.current, loaded))
          }}
          style={
            size
              ? {
                  width: size.width * scale,
                  height: size.height * scale,
                  transform: `translate(${view / 2 - crop.x * size.width * scale}px, ${view / 2 - crop.y * size.height * scale}px)`,
                }
              : { opacity: 0 }
          }
        />
      </div>
      <div className={css.zoom}>
        <MagnifyingGlassMinus size={20} aria-hidden="true" />
        <input
          type="range"
          aria-label="Acercar"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => size && update(zoomCrop(latest.current, size, view, Number(event.target.value)))}
        />
        <MagnifyingGlassPlus size={20} aria-hidden="true" />
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'

/** Lo que hay que mantener pulsada una tarjeta para poder moverla. Antes, el dedo desplaza la página como siempre. */
const HOLD = 320
const SLOP = 8
/** Cerca del borde de arriba o de abajo, la página se desplaza sola. */
const EDGE = 110
const SPEED = 9
const SETTLE = 200

interface Slot {
  x: number
  y: number
  width: number
  height: number
}

interface Drag {
  from: number
  to: number
  x: number
  y: number
  /** Ya se ha soltado y va hacia su hueco. */
  dropped?: boolean
}

const scrollerOf = (element: Element | null): Element | null => {
  for (let node = element; node; node = node.parentElement) if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node
  return null
}

/**
 * Ordenar una cuadrícula manteniendo pulsada una tarjeta y arrastrándola. Mientras dura, las demás solo se dibujan en su
 * hueco nuevo; el orden de verdad cambia al soltar. Con teclado, Alt y las flechas.
 */
export function useGridDrag(list: RefObject<HTMLElement | null>, ids: string[], onOrder: (ids: string[]) => void) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const active = useRef<{ drag: Drag; slots: Slot[]; start: { x: number; y: number }; pointer: { x: number; y: number }; scroller: Element | null; top: number } | null>(null)
  const press = useRef<{ timer: number; x: number; y: number } | null>(null)
  /** Al soltar llega también un toque, que no debe abrir la rutina. */
  const moved = useRef(false)

  const release = () => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  const follow = () => {
    const now = active.current
    if (!now) return
    const { slots, start, pointer, scroller, top } = now
    const x = pointer.x - start.x
    const y = pointer.y - start.y + (scroller ? scroller.scrollTop - top : 0)
    const home = slots[now.drag.from]!
    const center = { x: home.x + home.width / 2 + x, y: home.y + home.height / 2 + y }
    const distance = (slot: Slot) => Math.hypot(slot.x + slot.width / 2 - center.x, slot.y + slot.height / 2 - center.y)
    const to = slots.reduce((best, slot, index) => (distance(slot) < distance(slots[best]!) ? index : best), 0)
    now.drag = { from: now.drag.from, to, x, y }
    setDrag(now.drag)
  }

  const begin = (index: number, x: number, y: number) => {
    const element = list.current
    if (!element) return
    const scroller = scrollerOf(element)
    const slots = Array.from(element.children, (child) => {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = child as HTMLElement
      return { x: offsetLeft, y: offsetTop, width: offsetWidth, height: offsetHeight }
    })
    active.current = { drag: { from: index, to: index, x: 0, y: 0 }, slots, start: { x, y }, pointer: { x, y }, scroller, top: scroller?.scrollTop ?? 0 }
    moved.current = true
    navigator.vibrate?.(8)
    setDrag(active.current.drag)
  }

  const reorder = (from: number, to: number) => {
    const next = [...ids]
    const [id] = next.splice(from, 1)
    if (id !== undefined) next.splice(to, 0, id)
    onOrder(next)
  }

  const finish = (cancelled: boolean) => {
    release()
    const now = active.current
    if (!now) return
    active.current = null
    const { from } = now.drag
    const to = cancelled ? from : now.drag.to
    const gap = { x: now.slots[to]!.x - now.slots[from]!.x, y: now.slots[to]!.y - now.slots[from]!.y }
    setDrag({ from, to, ...gap, dropped: true })
    setTimeout(() => {
      if (to !== from) reorder(from, to)
      setDrag(null)
      moved.current = false
    }, SETTLE)
  }

  // Una vez cogida la tarjeta, ni la página ni el paso entre pestañas deben moverse con el dedo.
  useEffect(() => {
    const element = list.current
    if (!element) return
    const hold = (event: TouchEvent) => {
      if (active.current && event.cancelable) event.preventDefault()
    }
    element.addEventListener('touchmove', hold, { passive: false })
    return () => element.removeEventListener('touchmove', hold)
  }, [list, ids.length])

  const dragging = drag !== null && !drag.dropped
  useEffect(() => {
    if (!dragging) return
    let frame = requestAnimationFrame(function step() {
      const now = active.current
      if (now?.scroller) {
        const { top, bottom } = now.scroller.getBoundingClientRect()
        const before = now.scroller.scrollTop
        if (now.pointer.y < top + EDGE) now.scroller.scrollTop -= SPEED
        else if (now.pointer.y > bottom - EDGE) now.scroller.scrollTop += SPEED
        if (now.scroller.scrollTop !== before) follow()
      }
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [dragging])

  useEffect(() => release, [])

  const styleOf = (index: number): CSSProperties | undefined => {
    if (!drag) return undefined
    if (index === drag.from) {
      return {
        zIndex: 3,
        transform: `translate(${drag.x}px, ${drag.y}px) scale(${drag.dropped ? 1 : 1.05})`,
        transition: drag.dropped ? `transform ${SETTLE}ms ease-out` : 'none',
      }
    }
    const { from, to } = drag
    const shift = from < to && index > from && index <= to ? -1 : to < from && index >= to && index < from ? 1 : 0
    const slots = list.current?.children
    const here = slots?.[index] as HTMLElement | undefined
    const there = slots?.[index + shift] as HTMLElement | undefined
    return {
      transform: here && there ? `translate(${there.offsetLeft - here.offsetLeft}px, ${there.offsetTop - here.offsetTop}px)` : undefined,
      transition: `transform ${SETTLE}ms ease-out`,
    }
  }

  return {
    dragging: drag && !drag.dropped ? drag.from : null,
    itemProps: (index: number) => ({
      style: styleOf(index),
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (active.current || drag || event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button')) return
        const { clientX: x, clientY: y, currentTarget, pointerId } = event
        release()
        press.current = {
          x,
          y,
          timer: window.setTimeout(() => {
            press.current = null
            currentTarget.setPointerCapture(pointerId)
            begin(index, x, y)
          }, HOLD),
        }
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (press.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > SLOP) release()
        if (!active.current) return
        active.current.pointer = { x: event.clientX, y: event.clientY }
        follow()
      },
      onPointerUp: () => finish(false),
      onPointerCancel: () => finish(true),
      onClickCapture: (event: { preventDefault: () => void; stopPropagation: () => void }) => {
        if (!moved.current) return
        event.preventDefault()
        event.stopPropagation()
      },
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
      onKeyDown: (event: KeyboardEvent) => {
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
        const to = index + (step ?? 0)
        if (!event.altKey || !step || to < 0 || to >= ids.length) return
        event.preventDefault()
        reorder(index, to)
      },
    }),
  }
}

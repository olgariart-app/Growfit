import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { useEffect, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import { spring } from '@/design/motion'
import { isTab, tabs } from './navigation'
import { swipeTarget, swipeAxis } from './swipe'

/** Lo que ya usa el dedo en horizontal, o donde se escribe. Cualquier pieza puede apartarse con `data-no-swipe`. */
const BUSY = 'input, textarea, select, [contenteditable], [role="slider"], canvas, dialog, [data-no-swipe]'
/** En los bordes manda el gesto de volver de iOS. */
const EDGE = 24
/** La pantalla acompaña al dedo solo en parte: avisa del cambio sin arrastrarse entera. */
const FOLLOW = 0.4
const RESIST = 0.12

function scrollsSideways(target: Element, limit: Element) {
  for (let node: Element | null = target; node && node !== limit; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(node).overflowX)) return true
  }
  return false
}

/** Deslizar en horizontal cambia de pestaña. Devuelve cuánto se ha movido la pantalla mientras tanto. */
export function useTabSwipe(ref: RefObject<HTMLElement | null>, path: string) {
  const x = useMotionValue(0)
  const still = useReducedMotion() ?? false
  const navigate = useNavigate()

  useEffect(() => {
    const element = ref.current
    if (!element || !isTab(path)) return
    const index = tabs.findIndex((tab) => tab.path === path)
    let start: { x: number; y: number; at: number } | null = null
    let sideways = false

    const begin = (event: TouchEvent) => {
      start = null
      sideways = false
      const touch = event.touches[0]
      const target = event.target as Element
      if (event.touches.length !== 1 || !touch) return
      if (touch.clientX < EDGE || touch.clientX > window.innerWidth - EDGE) return
      if (target.closest(BUSY) || scrollsSideways(target, element)) return
      start = { x: touch.clientX, y: touch.clientY, at: event.timeStamp }
    }
    const cancel = () => {
      if (sideways) void animate(x, 0, spring.sheet)
      start = null
      sideways = false
    }
    const move = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!start || !touch) return
      if (event.touches.length > 1) return cancel()
      const moved = touch.clientX - start.x
      if (!sideways) {
        const axis = swipeAxis(moved, touch.clientY - start.y)
        if (axis === 'vertical') start = null
        if (axis !== 'horizontal') return
        sideways = true
      }
      // Ya es un cambio de pestaña: la lista de debajo no debe moverse a la vez.
      if (event.cancelable) event.preventDefault()
      const possible = tabs[index + (moved < 0 ? 1 : -1)] !== undefined
      if (!still) x.set(moved * (possible ? FOLLOW : RESIST))
    }
    const end = (event: TouchEvent) => {
      const touch = event.changedTouches[0]
      if (!start || !sideways || !touch) return cancel()
      const next = swipeTarget(index, tabs.length, touch.clientX - start.x, event.timeStamp - start.at, window.innerWidth)
      const tab = next === null ? undefined : tabs[next]
      if (!tab) return cancel()
      start = null
      sideways = false
      void navigate(tab.path)
    }

    element.addEventListener('touchstart', begin, { passive: true })
    element.addEventListener('touchmove', move, { passive: false })
    element.addEventListener('touchend', end)
    element.addEventListener('touchcancel', cancel)
    return () => {
      element.removeEventListener('touchstart', begin)
      element.removeEventListener('touchmove', move)
      element.removeEventListener('touchend', end)
      element.removeEventListener('touchcancel', cancel)
    }
  }, [ref, path, x, still, navigate])

  return x
}

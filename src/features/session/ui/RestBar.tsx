import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { RestTimer } from '@/core/db/schema'
import { formatClock } from '@/core/lib/dates'
import { cx } from '@/design'
import { spring, timing } from '@/design/motion'
import { playRestEnd } from './restSound'
import css from './Session.module.css'

interface RestBarProps {
  rest: RestTimer | undefined
  sound: boolean
  onAdjust: (seconds: number) => void
  onClose: () => void
}

/** Se calcula con la hora de fin, no contando segundos: sigue bien aunque la app pase a segundo plano. */
function Countdown({ rest, sound, onAdjust, onClose }: RestBarProps & { rest: RestTimer }) {
  const end = Date.parse(rest.endsAt)
  const [now, setNow] = useState(() => Date.now())
  const announced = useRef(now >= end)

  useEffect(() => {
    announced.current = Date.now() >= end
    const tick = () => {
      const current = Date.now()
      setNow(current)
      if (current < end || announced.current) return
      announced.current = true
      // Si terminó hace rato, con la app cerrada, sonar ahora solo confundiría.
      if (sound && current - end < 2000) playRestEnd()
    }
    tick()
    const timer = setInterval(tick, 200)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [end, sound])

  const left = Math.max(0, Math.ceil((end - now) / 1000))
  const finished = left === 0
  return (
    <motion.div
      className={cx(css.rest, finished && css.restOver)}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1, transition: spring.sheet }}
      exit={{ opacity: 0, transition: timing.close }}
    >
      {!finished && (
        <span
          className={css.restProgress}
          style={{ transform: `scaleX(${Math.min(1, left / Math.max(1, rest.seconds))})` }}
          aria-hidden="true"
        />
      )}
      <div className={css.restText} role="timer">
        <small>{finished ? 'Descanso terminado' : 'Descanso'}</small>
        <strong>{finished ? 'A por la siguiente' : formatClock(left)}</strong>
      </div>
      <div className={css.restButtons}>
        {finished ? (
          <button type="button" onClick={onClose}>
            Entendido
          </button>
        ) : (
          <>
            <button type="button" aria-label="Quitar 15 segundos" onClick={() => onAdjust(-15)}>
              −15
            </button>
            <button type="button" onClick={onClose}>
              Saltar
            </button>
            <button type="button" aria-label="Añadir 15 segundos" onClick={() => onAdjust(15)}>
              +15
            </button>
          </>
        )}
      </div>
    </motion.div>
  )
}

export function RestBar(props: RestBarProps) {
  return <AnimatePresence>{props.rest && <Countdown key="rest" {...props} rest={props.rest} />}</AnimatePresence>
}

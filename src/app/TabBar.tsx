import { Barbell, ChartBar, House, Plant, UserCircle, type Icon } from '@phosphor-icons/react'
import { AnimatePresence, motion, useMotionValueEvent, useTransform } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { cx } from '@/design'
import { timing } from '@/design/motion'
import { isTab, tabs } from './navigation'
import { shownTab, tabProgress } from './tabProgress'
import css from './TabBar.module.css'

const icons: Record<(typeof tabs)[number]['path'], Icon> = {
  '/': House,
  '/cultivo': Plant,
  '/entrenamientos': Barbell,
  '/progreso': ChartBar,
  '/perfil': UserCircle,
}

export function TabBar() {
  const { pathname } = useLocation()
  const [shown, setShown] = useState(() => tabs.findIndex((tab) => tab.path === pathname))
  useMotionValueEvent(shownTab, 'change', setShown)
  // La burbuja va pegada al dedo, igual que la página.
  const x = useTransform(tabProgress, (position) => `${position * 100}%`)

  return (
    <AnimatePresence initial={false}>
      {isTab(pathname) && (
        <motion.nav
          aria-label="Principal"
          className={css.bar}
          initial={{ y: 120 }}
          animate={{ y: 0, transition: timing.push }}
          exit={{ y: 120, transition: timing.expand }}
        >
          <motion.span className={css.bubble} style={{ x }} aria-hidden="true" />
          {tabs.map((tab, position) => {
            const active = position === shown
            const TabIcon = icons[tab.path]
            return (
              <Link
                key={tab.path}
                to={tab.path}
                replace
                aria-current={active ? 'page' : undefined}
                className={cx(css.tab, active && css.active)}
              >
                <TabIcon size={24} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            )
          })}
        </motion.nav>
      )}
    </AnimatePresence>
  )
}

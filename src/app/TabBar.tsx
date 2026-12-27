import { Barbell, ChartBar, House, Plant, UserCircle, type Icon } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useLocation } from 'react-router'
import { cx } from '@/design'
import { timing } from '@/design/motion'
import { isTab, tabs } from './navigation'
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
          {tabs.map((tab) => {
            const active = tab.path === pathname
            const TabIcon = icons[tab.path]
            return (
              <Link
                key={tab.path}
                to={tab.path}
                replace={active}
                aria-current={active ? 'page' : undefined}
                className={cx(css.tab, active && css.active, tab.path === '/cultivo' && css.growth)}
              >
                <span className={css.icon}>
                  <TabIcon size={tab.path === '/cultivo' ? 28 : 24} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                </span>
                <span>{tab.label}</span>
              </Link>
            )
          })}
        </motion.nav>
      )}
    </AnimatePresence>
  )
}

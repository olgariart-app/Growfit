import { CaretRight } from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'
import { usePreferences, useProfile } from '@/core/db/settings'
import { formatLongDate, greeting } from '@/core/lib/dates'
import { useNow } from '@/core/lib/useNow'
import { Button, Screen, Surface, Tag } from '@/design'
import { SeedIllustration } from '@/features/growth/SeedIllustration'
import { WeekStrip } from './WeekStrip'
import css from './HomeScreen.module.css'

export function HomeScreen() {
  const now = useNow()
  const navigate = useNavigate()
  const preferences = usePreferences()
  const name = useProfile()?.name

  return (
    <Screen
      title={name ? `${greeting(now)}, ${name}` : greeting(now)}
      subtitle={formatLongDate(now)}
    >
      <WeekStrip now={now} weekStart={preferences?.weekStart ?? 'monday'} />

      <Surface className={css.next}>
        <Tag>Llega en la fase 2</Tag>
        <h2>Tu próximo entrenamiento aparecerá aquí</h2>
        <p>Podrás crear rutinas, repartirlas en la semana y empezar la sesión desde esta pantalla.</p>
        <Button variant="secondary" block onClick={() => navigate('/entrenamientos')}>
          Ver qué incluirá
        </Button>
      </Surface>

      <Link to="/cultivo" className={css.growth}>
        <SeedIllustration className={css.seed} />
        <span className={css.growthText}>
          <strong>Cultivo</strong>
          <span>Tu primera semilla te espera</span>
        </span>
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </Link>
    </Screen>
  )
}

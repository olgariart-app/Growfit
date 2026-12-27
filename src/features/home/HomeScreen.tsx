import { CaretRight, DeviceMobile, GearSix, X } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { saveAppState, useAppState, usePreferences } from '@/core/db/settings'
import { formatLongDate, greeting } from '@/core/lib/dates'
import { useNow } from '@/core/lib/useNow'
import { isStandalone } from '@/core/pwa/platform'
import { Button, IconButton, IconTile, Screen, Surface, Tag } from '@/design'
import { SeedIllustration } from '@/features/growth/SeedIllustration'
import { InstallSheet } from '@/features/settings/InstallSheet'
import { WeekStrip } from './WeekStrip'
import css from './HomeScreen.module.css'

export function HomeScreen() {
  const now = useNow()
  const navigate = useNavigate()
  const preferences = usePreferences()
  const appState = useAppState()
  const [installing, setInstalling] = useState(false)
  const suggestInstall = appState !== undefined && !appState.installHintDismissed && !isStandalone()

  return (
    <Screen
      title={greeting(now)}
      subtitle={formatLongDate(now)}
      action={
        <IconButton label="Ajustes" onClick={() => navigate('/ajustes')}>
          <GearSix size={22} />
        </IconButton>
      }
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

      {suggestInstall && (
        <Surface tone="inset" className={css.install}>
          <IconTile tone="orange">
            <DeviceMobile size={22} weight="duotone" />
          </IconTile>
          <div>
            <strong>Lleva Growfit a tu pantalla de inicio</strong>
            <button type="button" className={css.installAction} onClick={() => setInstalling(true)}>
              Ver los pasos
            </button>
          </div>
          <button
            type="button"
            className={css.dismiss}
            aria-label="Ocultar este aviso"
            onClick={() => void saveAppState({ installHintDismissed: true })}
          >
            <X size={16} weight="bold" />
          </button>
        </Surface>
      )}
      <InstallSheet open={installing} onClose={() => setInstalling(false)} />
    </Screen>
  )
}

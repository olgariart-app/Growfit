import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { usePreferences } from '@/core/db/settings'
import { UpdatesProvider } from '@/core/pwa/updates'
import { ToastHost } from '@/design'
import { GardenScreen } from '@/features/garden/GardenScreen'
import { GrowthScreen } from '@/features/growth/GrowthScreen'
import { HomeScreen } from '@/features/home/HomeScreen'
import { ProgressScreen } from '@/features/progress/ProgressScreen'
import { DesignGalleryScreen } from '@/features/settings/DesignGalleryScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { TrainingScreen } from '@/features/training/TrainingScreen'
import { ErrorBoundary } from './ErrorBoundary'
import { ScreenTransition } from './ScreenTransition'
import { TabBar } from './TabBar'
import { UpdateBanner } from './UpdateBanner'
import css from './App.module.css'

function Screens() {
  const location = useLocation()
  return (
    <ScreenTransition>
      <Routes location={location}>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/entrenamientos" element={<TrainingScreen />} />
        <Route path="/progreso" element={<ProgressScreen />} />
        <Route path="/jardin" element={<GardenScreen />} />
        <Route path="/cultivo" element={<GrowthScreen />} />
        <Route path="/ajustes" element={<SettingsScreen />} />
        <Route path="/ajustes/muestrario" element={<DesignGalleryScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ScreenTransition>
  )
}

export function App() {
  const reduced = usePreferences()?.motion === 'reduced'

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'system'
  }, [reduced])

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>
        <UpdatesProvider>
          <HashRouter>
            <div className={css.app}>
              <Screens />
              <TabBar />
              <UpdateBanner />
              <ToastHost />
            </div>
          </HashRouter>
        </UpdatesProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}

import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { usePreferences } from '@/core/db/settings'
import { UpdatesProvider } from '@/core/pwa/updates'
import { ToastHost } from '@/design'
import { ActivitiesScreen } from '@/features/activities/ActivitiesScreen'
import { DesignerScreen } from '@/features/designer/DesignerScreen'
import { ExerciseScreen } from '@/features/exercises/ExerciseScreen'
import { MuscleMapScreen } from '@/features/exercises/MuscleMapScreen'
import { LibraryScreen } from '@/features/exercises/LibraryScreen'
import { ChallengesScreen } from '@/features/challenges/ChallengesScreen'
import { CollectionScreen } from '@/features/garden/CollectionScreen'
import { DecorateScreen } from '@/features/garden/DecorateScreen'
import { GardenScreen } from '@/features/garden/GardenScreen'
import { GrowthScreen } from '@/features/growth/GrowthScreen'
import { HomeScreen } from '@/features/home/HomeScreen'
import { BodyDataScreen } from '@/features/weight/BodyDataScreen'
import { BodyWeightScreen } from '@/features/weight/BodyWeightScreen'
import { ExerciseProgressScreen } from '@/features/progress/ExerciseProgressScreen'
import { ProgressScreen } from '@/features/progress/ProgressScreen'
import { AppearanceScreen } from '@/features/profile/AppearanceScreen'
import { DataScreen } from '@/features/profile/DataScreen'
import { ProfileScreen } from '@/features/profile/ProfileScreen'
import { TrainingProfileScreen } from '@/features/profile/TrainingProfileScreen'
import { NewRoutineScreen, RoutineScreen } from '@/features/routines/RoutineScreen'
import { ActiveSessionScreen } from '@/features/session/ActiveSessionScreen'
import { PastSessionScreen } from '@/features/session/PastSessionScreen'
import { SessionScreen } from '@/features/session/SessionScreen'
import { TemplatesScreen } from '@/features/templates/TemplatesScreen'
import { TrainingScreen } from '@/features/training/TrainingScreen'
import { ErrorBoundary } from './ErrorBoundary'
import { isTab, type TabPath } from './navigation'
import { createAppRouter } from './router'
import { ScreenTransition } from './ScreenTransition'
import { TabBar } from './TabBar'
import { TabPager } from './TabPager'
import { UpdateBanner } from './UpdateBanner'
import { useTheme } from './useTheme'
import css from './App.module.css'

const tabScreens: Record<TabPath, ReactNode> = {
  '/': <HomeScreen />,
  '/entrenamientos': <TrainingScreen />,
  '/cultivo': <GrowthScreen />,
  '/progreso': <ProgressScreen />,
  '/perfil': <ProfileScreen />,
}

function Screens() {
  const location = useLocation()
  if (isTab(location.pathname)) {
    return (
      <ScreenTransition>
        <TabPager location={location} screens={tabScreens} />
      </ScreenTransition>
    )
  }
  return (
    <ScreenTransition>
      <Routes location={location}>
        <Route path="/entrenamientos/rutina/nueva" element={<NewRoutineScreen />} />
        <Route path="/entrenamientos/rutina/:id" element={<RoutineScreen />} />
        <Route path="/entrenamientos/ejercicios" element={<LibraryScreen />} />
        <Route path="/entrenamientos/ejercicios/:id" element={<ExerciseScreen />} />
        <Route path="/entrenamientos/mapa" element={<MuscleMapScreen />} />
        <Route path="/entrenamientos/plantillas" element={<TemplatesScreen />} />
        <Route path="/entrenamientos/actividades" element={<ActivitiesScreen />} />
        <Route path="/entrenamientos/disenador" element={<DesignerScreen />} />
        <Route path="/entrenamientos/sesion" element={<ActiveSessionScreen />} />
        <Route path="/entrenamientos/apuntar/:day" element={<PastSessionScreen />} />
        <Route path="/entrenamientos/sesiones/:id" element={<SessionScreen />} />
        <Route path="/progreso/peso" element={<BodyWeightScreen />} />
        <Route path="/progreso/:id" element={<ExerciseProgressScreen />} />
        <Route path="/jardin" element={<GardenScreen />} />
        <Route path="/jardin/decorar" element={<DecorateScreen />} />
        <Route path="/jardin/coleccion" element={<CollectionScreen />} />
        <Route path="/jardin/retos" element={<ChallengesScreen />} />
        <Route path="/perfil/apariencia" element={<AppearanceScreen />} />
        <Route path="/perfil/cuerpo" element={<BodyDataScreen />} />
        <Route path="/perfil/datos" element={<DataScreen />} />
        <Route path="/perfil/entrenamiento" element={<TrainingProfileScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ScreenTransition>
  )
}

function Shell() {
  return (
    <ErrorBoundary>
      <div className={css.app}>
        <div className={css.status} aria-hidden="true" />
        <Screens />
        <TabBar />
        <UpdateBanner />
        <ToastHost />
      </div>
    </ErrorBoundary>
  )
}

// Una sola ruta: las pantallas las reparte `Screens`. Hace falta este tipo de enrutador para poder
// avisar antes de salir con cambios sin guardar, también con el gesto de volver.
const router = createAppRouter([{ path: '*', element: <Shell /> }])

export function App() {
  const preferences = usePreferences()
  useTheme(preferences?.theme, preferences?.palette)

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <UpdatesProvider>
          <RouterProvider router={router} />
        </UpdatesProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}

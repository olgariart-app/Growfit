import { CalendarCheck, CaretRight, Plant, Sparkle } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Screen } from '@/design'
import { PlotIllustration } from '@/features/garden/PlotIllustration'
import { FeaturePreview, type PlannedFeature } from '@/features/shared/FeaturePreview'
import { SeedIllustration } from './SeedIllustration'
import css from './GrowthScreen.module.css'

const features: PlannedFeature[] = [
  {
    icon: CalendarCheck,
    tone: 'green',
    title: 'Crece con tu objetivo',
    summary: 'Cuenta cumplir tu plan, no entrenar más días',
    details: [
      'Quien se propone dos sesiones avanza igual que quien se propone cuatro',
      'Una semana sin entrenar no suma, pero tampoco resta',
    ],
  },
  {
    icon: Plant,
    tone: 'blue',
    title: 'Seis fases de crecimiento',
    summary: 'De la semilla a la floración, en 3D',
    details: ['Semilla, brote, planta pequeña, en desarrollo, adulta y florecida'],
  },
  {
    icon: Sparkle,
    tone: 'orange',
    title: 'Tú eliges la especie',
    summary: 'Y cuándo empezar la siguiente',
    details: ['Al completarla, decides cuándo llevarla al jardín', 'Puedes descansar entre un cultivo y otro'],
  },
]

export function GrowthScreen() {
  return (
    <Screen title="Cultivo" subtitle="Una planta, un reto. Crece mientras cumples tu plan.">
      <SeedIllustration className={css.seed} />
      <Link to="/jardin" className={css.garden}>
        <PlotIllustration className={css.plot} />
        <span className={css.gardenText}>
          <strong>Ir al jardín</strong>
          <span>Donde vivirán las plantas que completes</span>
        </span>
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </Link>
      <FeaturePreview phase={4} intro="Aquí verás crecer tu planta después de cada sesión." features={features} />
    </Screen>
  )
}

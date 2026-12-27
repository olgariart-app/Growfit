import { CalendarDots, ChartBar, ChartLineUp } from '@phosphor-icons/react'
import { Screen } from '@/design'
import { FeaturePreview, type PlannedFeature } from '@/features/shared/FeaturePreview'

const features: PlannedFeature[] = [
  {
    icon: CalendarDots,
    tone: 'sage',
    title: 'Calendario',
    summary: 'Tu mes de un vistazo',
    details: ['Días entrenados, programados y de descanso', 'Semanas con el objetivo cumplido', 'Detalle de la sesión al tocar un día'],
  },
  {
    icon: ChartBar,
    tone: 'blue',
    title: 'Resumen mensual',
    summary: 'Sesiones, tiempo y grupos musculares',
    details: ['Sesiones previstas frente a completadas', 'Tiempo total y frecuencia media', 'Reparto por grupo muscular'],
  },
  {
    icon: ChartLineUp,
    tone: 'clay',
    title: 'Evolución por ejercicio',
    summary: 'Peso, repeticiones, volumen y mejor marca',
    details: ['Vista semanal, mensual, trimestral y anual', 'Comparación entre periodos', 'Constancia separada del rendimiento'],
  },
]

export function ProgressScreen() {
  return (
    <Screen title="Progreso">
      <FeaturePreview
        phase={3}
        intro="Los gráficos aparecerán cuando haya sesiones reales que mostrar."
        features={features}
      />
    </Screen>
  )
}

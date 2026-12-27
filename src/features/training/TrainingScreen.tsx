import { Barbell, Books, ClipboardText, SlidersHorizontal } from '@phosphor-icons/react'
import { Screen } from '@/design'
import { FeaturePreview, type PlannedFeature } from '@/features/shared/FeaturePreview'

const features: PlannedFeature[] = [
  {
    icon: ClipboardText,
    tone: 'green',
    title: 'Rutinas',
    summary: 'Crea tus entrenamientos y repártelos en la semana',
    details: ['Series, repeticiones, peso y descanso', 'Asignación a días de la semana', 'Duplicar, editar y reordenar'],
  },
  {
    icon: Barbell,
    tone: 'neutral',
    title: 'Registro de sesión',
    summary: 'Apunta cada serie mientras entrenas',
    details: ['Último peso siempre a la vista', 'Temporizador de descanso', 'Resumen y comparación al terminar'],
  },
  {
    icon: Books,
    tone: 'blue',
    title: 'Biblioteca de ejercicios',
    summary: 'Técnica, músculos y errores habituales',
    details: ['Imágenes que muestran bien el movimiento', 'Filtros por músculo, material y dificultad', 'Tus propios ejercicios'],
  },
  {
    icon: SlidersHorizontal,
    tone: 'orange',
    title: 'Diseñador de entrenamientos',
    summary: 'Una propuesta según tu objetivo y tu tiempo',
    details: ['Adaptado a tu nivel y a tus días disponibles', 'Equilibrio entre grupos musculares', 'La última palabra siempre es tuya'],
  },
]

export function TrainingScreen() {
  return (
    <Screen title="Entrenamientos">
      <FeaturePreview
        phase={2}
        intro="Aquí organizarás tus rutinas y registrarás cada sesión."
        features={features}
      />
    </Screen>
  )
}

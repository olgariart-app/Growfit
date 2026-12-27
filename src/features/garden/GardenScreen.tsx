import { Books, HandGrabbing, Trophy } from '@phosphor-icons/react'
import { Screen } from '@/design'
import { FeaturePreview, type PlannedFeature } from '@/features/shared/FeaturePreview'
import { Plot } from './Plot'
import css from './GardenScreen.module.css'

const features: PlannedFeature[] = [
  {
    icon: HandGrabbing,
    tone: 'violet',
    title: 'Tu composición',
    summary: 'Coloca, mueve y gira cada elemento',
    details: ['Plantas, árboles, rocas, caminos y macetas', 'Guardar elementos sin perderlos', 'Nuevas parcelas al avanzar'],
  },
  {
    icon: Books,
    tone: 'blue',
    title: 'Colección',
    summary: 'Lo que has conseguido y lo que te espera',
    details: ['Las plantas pendientes se ven como siluetas', 'Nada desaparece si dejas de entrenar'],
  },
  {
    icon: Trophy,
    tone: 'orange',
    title: 'Retos y logros',
    summary: 'Desbloquean decoración y especies nuevas',
    details: ['Por constancia, por marcas y por sesiones', 'Sin penalizaciones por descansar'],
  },
]

export function GardenScreen() {
  return (
    <Screen tone="white" title="Tu jardín" subtitle="La parcela está lista. Aún no hay plantas." back="/cultivo">
      <Plot className={css.plot} alt="Parcela con césped y un sendero de piedra, sin plantas" />
      <FeaturePreview
        phase={5}
        intro="Las plantas que completes entrenando se quedarán aquí para siempre."
        features={features}
      />
    </Screen>
  )
}

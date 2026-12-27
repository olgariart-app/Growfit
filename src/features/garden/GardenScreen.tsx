import { Books, HandGrabbing, Plant, Trophy } from '@phosphor-icons/react'
import { IconTile, ListGroup, ListRow, Screen } from '@/design'
import { FeaturePreview, type PlannedFeature } from '@/features/shared/FeaturePreview'
import { PlotIllustration } from './PlotIllustration'
import css from './GardenScreen.module.css'

const features: PlannedFeature[] = [
  {
    icon: HandGrabbing,
    tone: 'sage',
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
    tone: 'clay',
    title: 'Retos y logros',
    summary: 'Desbloquean decoración y especies nuevas',
    details: ['Por constancia, por marcas y por sesiones', 'Sin penalizaciones por descansar'],
  },
]

export function GardenScreen() {
  return (
    <Screen title="Jardín" subtitle="Tu parcela está lista. Aún no hay plantas.">
      <PlotIllustration className={css.plot} />
      <ListGroup title="Cultivo">
        <ListRow
          to="/cultivo"
          icon={
            <IconTile tone="sage">
              <Plant size={22} weight="duotone" />
            </IconTile>
          }
          label="Ir al espacio de cultivo"
          detail="Las plantas crecen allí antes de llegar aquí"
        />
      </ListGroup>
      <FeaturePreview
        phase={5}
        intro="Las plantas que completes entrenando se quedarán aquí para siempre."
        features={features}
      />
    </Screen>
  )
}

import { InstancedMesh, Matrix4 } from 'three'
import type { SpeciesId } from '@/core/db/schema'
import { createPlant, LAST_STAGE } from '@/features/growth/plant3d/plant'
import { withDetail } from '@/features/growth/plant3d/shapes'
import { Builder, type Model } from './build'

/** Las piezas de la lavanda ya son sencillas; las demás admiten más recorte. */
const DETAIL: Record<SpeciesId, number> = {
  gazania: 0.42, cosmos: 0.46, tulip: 0.42, lavender: 0.42, clusia: 0.44, echeveria: 0.42,
  poppy: 0.42, sunflower: 0.42, cactus: 0.42, calla: 0.42, rose: 0.42, orchid: 0.42, strelitzia: 0.42, protea: 0.42,
  hydrangea: 0.42, hibiscus: 0.42, anthurium: 0.42, daffodil: 0.42,
}

/** La planta florecida de Cultivo, sin peana y con mucho menos detalle. Al natural: la escala la pone el jardín. */
export function plantModel(species: SpeciesId, color?: string): Model {
  return withDetail(DETAIL[species], () => {
    const plant = createPlant(species, color, LAST_STAGE, { bare: true })
    const build = new Builder()
    const place = new Matrix4()
    const lower = new Matrix4().makeTranslation(0, -plant.baseHeight, 0)
    plant.root.traverse((mesh) => {
      if (!(mesh instanceof InstancedMesh)) return
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, place)
        // Lo que en esta fase no se ve está encogido casi a cero.
        if (Math.abs(place.determinant()) < 1e-6) continue
        build.add(mesh.userData.finish, mesh.geometry, lower.clone().multiply(place))
      }
    })
    const model = build.model(0.9, plant.heightAt(LAST_STAGE), 0.3)
    plant.dispose()
    return model
  })
}

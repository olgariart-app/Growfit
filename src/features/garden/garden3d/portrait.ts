import { Box3, Mesh, MeshPhysicalMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { setupScene } from '@/features/growth/plant3d/scene'
import { modelOf, type ModelKey } from './models'

/** Un elemento solo, encuadrado y sobre fondo transparente. Lo usa `scripts/model-images.mjs`, no la app. */
export function renderModel(canvas: HTMLCanvasElement, key: ModelKey): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const light = setupScene(scene, renderer)
  const box = new Box3()
  const meshes = modelOf(key).parts.map(({ geometry, finish }) => {
    const mesh = new Mesh(geometry, new MeshPhysicalMaterial({ vertexColors: true, roughness: finish === 'gloss' ? 0.4 : 0.55, sheen: 0.12 }))
    mesh.castShadow = true
    mesh.receiveShadow = true
    box.expandByObject(mesh)
    return mesh
  })
  const size = box.getSize(new Vector3())
  // Todos ocupan lo mismo en la imagen.
  const scale = 1.7 / Math.max(size.y, Math.hypot(size.x, size.z) * 0.8)
  for (const mesh of meshes) {
    mesh.scale.setScalar(scale)
    mesh.rotation.y = -0.5
    scene.add(mesh)
  }
  // Sin sombra de suelo: sobre las tarjetas se vería como una mancha.
  light.setSpread(0.001)
  const camera = new PerspectiveCamera(24, 1, 0.1, 40)
  const middle = (size.y * scale) / 2
  camera.position.set(0, middle + 2.6, 4.9)
  camera.lookAt(0, middle, 0)
  renderer.setSize(800, 800, false)
  renderer.render(scene, camera)
  return () => {
    light.dispose()
    renderer.dispose()
  }
}

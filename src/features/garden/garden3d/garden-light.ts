import { Color, DirectionalLight, HemisphereLight, Mesh, NeutralToneMapping, PCFShadowMap, PlaneGeometry, Scene, ShaderMaterial, Vector3, type WebGLRenderer } from 'three'
import { studio } from '@/features/growth/plant3d/scene'
import { TILE, type Tile } from './plot'

/** Parcelas con sombra propia en el suelo. */
const SHADED = 4

export interface GardenLight {
  setDark: (dark: boolean) => void
  /** Encaja la sombra del sol y la del suelo en las parcelas que se ven. */
  setTiles: (tiles: Tile[]) => void
  dispose: () => void
}

/** La misma luz que en Cultivo, para una o varias parcelas. Fondo transparente. */
export function gardenLight(scene: Scene, renderer: WebGLRenderer, dark = false): GardenLight {
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const light = studio(renderer)
  scene.environment = light.texture

  const sun = new DirectionalLight('#fff1e0', 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.035
  sun.shadow.intensity = 1
  const sky = new HemisphereLight('#ffffff', '#a8cf86', 0.35)
  scene.add(sun, sun.target, sky)

  // Sombra blanda bajo la parcela: distancia a un rectángulo, sin texturas.
  const shade = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new Color() }, strength: { value: 0.4 }, tiles: { value: Array.from({ length: SHADED }, () => new Vector3()) } },
    vertexShader: 'varying vec2 at; void main() { vec4 world = modelMatrix * vec4(position, 1.0); at = world.xz; gl_Position = projectionMatrix * viewMatrix * world; }',
    fragmentShader: `uniform vec3 tint; uniform float strength; uniform vec3 tiles[${SHADED}]; varying vec2 at;
      void main() {
        float d = 1e3;
        for (int i = 0; i < ${SHADED}; i++) {
          if (tiles[i].z == 0.0) continue;
          vec2 q = abs(at - tiles[i].xy) - ${(TILE / 2 - 1).toFixed(1)};
          float near = length(max(q, 0.0)) - 1.0;
          // Unión suave: entre parcelas vecinas no queda hueco.
          float h = clamp(0.5 + 0.5 * (d - near) / 0.8, 0.0, 1.0);
          d = mix(d, near, h) - 0.8 * h * (1.0 - h);
        }
        float a = smoothstep(1.7, -1.3, d);
        gl_FragColor = vec4(tint, a * a * strength);
      }`,
  })
  const floor = new Mesh(new PlaneGeometry(1, 1), shade)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.32
  floor.renderOrder = -1
  scene.add(floor)

  const setTiles = (tiles: Tile[]) => {
    const [columns, rows] = [tiles.map(([column]) => column), tiles.map(([, row]) => row)]
    const [left, right, back, front] = [Math.min(...columns), Math.max(...columns), Math.min(...rows), Math.max(...rows)]
    const [x, z] = [((left + right) / 2) * TILE, ((back + front) / 2) * TILE]
    const [wide, deep] = [(right - left + 1) * TILE, (front - back + 1) * TILE]
    const reach = Math.hypot(wide, deep) / 2 + 0.6
    sun.target.position.set(x, 0, z)
    sun.position.set(x - 6.4, 11.1, z + 7.2)
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 15 + reach * 2 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.target.updateMatrixWorld()
    ;(shade.uniforms.tiles!.value as Vector3[]).forEach((spot, i) => {
      const [column, row] = tiles[i] ?? [0, 0]
      spot.set(column * TILE + 0.25, row * TILE - 0.1, tiles[i] ? 1 : 0)
    })
    floor.position.setX(x).setZ(z)
    floor.scale.set(wide + 6, deep + 6, 1)
  }
  setTiles([[0, 0]])

  const setDark = (value: boolean) => {
    shade.uniforms.tint!.value.set(value ? '#000000' : '#3a4a34')
    shade.uniforms.strength!.value = value ? 0.6 : 0.4
    scene.environmentIntensity = value ? 0.36 : 0.42
  }
  setDark(dark)

  return {
    setDark,
    setTiles,
    dispose: () => {
      scene.remove(sun, sun.target, sky, floor)
      scene.environment = null
      sun.dispose()
      floor.geometry.dispose()
      shade.dispose()
      light.dispose()
    },
  }
}

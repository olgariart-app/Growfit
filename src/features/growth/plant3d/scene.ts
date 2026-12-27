import {
  BackSide,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGLRenderer,
} from 'three'
import { createPlant, type Plant } from './plant'
import type { SpeciesId } from '@/core/db/schema'

export interface GrowthSceneOptions {
  species: SpeciesId
  /** Variante de color. Sin ella, la original. */
  color?: string
  stage: number
  /** Sin vaivén ni animación al crecer. */
  still?: boolean
  dark?: boolean
}

export interface GrowthScene {
  /** Crece hasta esa fase, con decimales. Con `still` va directa. */
  growTo: (stage: number, seconds?: number) => void
  /** Muestra una fase sin animar. */
  setStage: (stage: number) => void
  setSpecies: (species: SpeciesId, color: string | undefined, stage: number) => void
  setDark: (dark: boolean) => void
  setStill: (still: boolean) => void
  resize: () => void
  dispose: () => void
}

/** Estudio: caja de luz grande arriba a la izquierda y suelo que devuelve algo de color. */
export function studio(renderer: WebGLRenderer) {
  const room = new Scene()
  const sky = new ShaderMaterial({
    side: BackSide,
    vertexShader: 'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 at;
      void main() {
        vec3 dir = normalize(at);
        vec3 color = mix(vec3(0.40, 0.42, 0.36), vec3(0.86, 0.88, 0.92), smoothstep(-0.7, 0.8, dir.y));
        color += vec3(1.0, 0.97, 0.92) * 3.4 * smoothstep(0.72, 0.97, dot(dir, normalize(vec3(-0.62, 0.72, 0.5))));
        color += vec3(0.95, 0.97, 1.0) * 0.55 * smoothstep(0.6, 1.0, dot(dir, normalize(vec3(0.9, 0.35, 0.25))));
        gl_FragColor = vec4(color, 1.0);
      }`,
  })
  const shell = new SphereGeometry(10, 32, 24)
  room.add(new Mesh(shell, sky))
  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(room, 0.03)
  generator.dispose()
  shell.dispose()
  sky.dispose()
  return target
}

export interface Studio {
  setDark: (dark: boolean) => void
  /** Ajusta la sombra del suelo a la peana: `plant.spreadAt(stage)`. */
  setSpread: (spread: number) => void
  dispose: () => void
}

/** Luces, tono y sombra sobre fondo transparente. Pensado para una planta centrada con la base en y = 0. */
export function setupScene(scene: Scene, renderer: WebGLRenderer, dark = false): Studio {
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const light = studio(renderer)
  scene.environment = light.texture
  scene.environmentIntensity = 0.5

  const sun = new DirectionalLight('#fff1e0', 2.7)
  sun.position.set(-3.2, 5.55, 3.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.radius = 7
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  sun.shadow.intensity = 0.7
  const box = sun.shadow.camera
  Object.assign(box, { left: -1.9, right: 1.9, top: 2.2, bottom: -1.7, near: 1, far: 12 })
  sun.target.position.set(0, 0.35, 0)
  const sky = new HemisphereLight('#ffffff', '#a8cf86', 0.35)
  scene.add(sun, sun.target, sky)

  // Sombra bajo el disco: un degradado, para que sea suave de verdad y no cueste nada.
  const shade = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new Color('#3a4a34') }, strength: { value: 0.42 } },
    vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 tint; uniform float strength; varying vec2 at;
      void main() { float d = length(at); float a = smoothstep(1.0, 0.35, d); gl_FragColor = vec4(tint, a * a * strength); }`,
  })
  const floor = new Mesh(new PlaneGeometry(3.2, 3.2), shade)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0.1, -0.02, -0.02)
  scene.add(floor)

  const setDark = (value: boolean) => {
    shade.uniforms.tint!.value.set(value ? '#000000' : '#3a4a34')
    shade.uniforms.strength!.value = value ? 0.6 : 0.42
    scene.environmentIntensity = value ? 0.42 : 0.5
  }
  setDark(dark)

  return {
    setDark,
    setSpread: (spread) => floor.scale.setScalar(spread),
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

export function createGrowthScene(canvas: HTMLCanvasElement, options: GrowthSceneOptions): GrowthScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const scene = new Scene()
  const studioLight = setupScene(scene, renderer, options.dark ?? false)

  const turntable = new Group()
  scene.add(turntable)
  const camera = new PerspectiveCamera(24, 1, 0.1, 40)

  let plant: Plant = createPlant(options.species, options.color, options.stage)
  turntable.add(plant.root)
  let still = options.still ?? false
  let stage = options.stage
  let growth: { from: number; to: number; seconds: number; spent: number } | null = null
  let angle = 0
  let speed = 0
  let held: { id: number; x: number } | null = null
  let frame = 0
  let last = 0
  let clock = 0
  let visible = true

  const aim = () => {
    const height = plant.heightAt(stage)
    const middle = height * 0.5 + 0.05
    // Cabe siempre lo más restrictivo: el alto de la planta o el ancho del disco.
    const fov = (camera.fov * Math.PI) / 360
    const wide = (1.52 * plant.spreadAt(stage) + 0.04) / (Math.tan(fov) * Math.min(1, camera.aspect))
    const tall = (height * 0.5 + 0.55) / Math.tan(fov)
    const distance = Math.max(wide / Math.max(1, camera.aspect), tall) + 1
    camera.position.set(0, middle + distance * 0.33, distance * 0.945)
    camera.lookAt(0, middle, 0)
  }

  const draw = () => {
    plant.setStage(stage)
    plant.sway(clock)
    studioLight.setSpread(plant.spreadAt(stage))
    turntable.rotation.y = angle
    aim()
    renderer.render(scene, camera)
  }

  const tick = (now: number) => {
    frame = 0
    const delta = Math.min(0.05, last ? (now - last) / 1000 : 0)
    last = now
    if (!still) clock += delta
    if (growth) {
      growth.spent += delta
      const t = Math.min(1, growth.spent / growth.seconds)
      stage = growth.from + (growth.to - growth.from) * t * t * (3 - 2 * t)
      if (t === 1) growth = null
    }
    if (!held) {
      angle += speed * delta
      speed *= Math.exp(-delta * 3)
    }
    draw()
    if (visible && !(still && !growth && !held && Math.abs(speed) < 0.01)) wake()
  }
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(tick)
  }
  const restart = () => {
    last = 0
    wake()
  }

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    draw()
  }

  // Solo gira en horizontal: el desplazamiento vertical sigue siendo de la página.
  canvas.style.touchAction = 'pan-y'
  const down = (event: PointerEvent) => {
    held = { id: event.pointerId, x: event.clientX }
    speed = 0
    canvas.setPointerCapture(event.pointerId)
    restart()
  }
  const move = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return
    const change = (event.clientX - held.x) * 0.01
    held.x = event.clientX
    angle += change
    speed = speed * 0.6 + change * 60 * 0.4
  }
  const up = (event: PointerEvent) => {
    if (held?.id === event.pointerId) held = null
    if (still) speed = 0
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  // Fuera de la vista no se dibuja nada: ni batería ni calor.
  const watcher = new IntersectionObserver(([entry]) => {
    visible = (entry?.isIntersecting ?? true) && !document.hidden
    if (visible) restart()
  })
  watcher.observe(canvas)
  const onVisibility = () => {
    visible = !document.hidden
    if (visible) restart()
  }
  document.addEventListener('visibilitychange', onVisibility)

  const setDark = (dark: boolean) => {
    studioLight.setDark(dark)
    restart()
  }
  resize()

  return {
    growTo: (next, seconds = 2) => {
      growth = still ? null : { from: stage, to: next, seconds, spent: 0 }
      if (still) stage = next
      restart()
    },
    setStage: (next) => {
      growth = null
      stage = next
      restart()
    },
    setSpecies: (id, color, next) => {
      turntable.remove(plant.root)
      plant.dispose()
      plant = createPlant(id, color, next)
      turntable.add(plant.root)
      growth = null
      stage = next
      restart()
    },
    setDark,
    setStill: (value) => {
      still = value
      restart()
    },
    resize,
    dispose: () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      plant.dispose()
      studioLight.dispose()
      renderer.dispose()
    },
  }
}


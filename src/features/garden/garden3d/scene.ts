import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  Sphere,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three'
import { PLOTS, PLOT_SIZE, type Point } from '../domain/placement'
import type { Finish, Model } from './build'
import { gardenLight } from './garden-light'
import { modelOf, type ModelKey } from './models'
import { plotModel, tuftModels, tufts, type Tuft } from './plot'

export interface ScenePiece extends Point {
  id: string
  model: ModelKey
  turn: number
  radius: number
  flat: boolean
  /** Una planta completada: al mirar el jardín, lo único que se puede tocar. */
  plant: boolean
  /** Se mece un poco con el aire. */
  sways: boolean
}

export interface GardenSceneOptions {
  dark: boolean
  /** Sin vaivén ni rebotes. */
  still: boolean
  plots: number
  onTap: (id: string | null) => void
  /** Al arrastrar: dónde quedaría la pieza y si cabe ahí. */
  onDrag: (id: string, to: Point) => { at: Point; ok: boolean }
  onDrop: (id: string, at: Point) => void
}

export interface GardenScene {
  setPieces: (pieces: ScenePiece[]) => void
  setPlots: (plots: number) => void
  setEditing: (editing: boolean) => void
  select: (id: string | null) => void
  setDark: (dark: boolean) => void
  /** El punto de tierra que se ve en el centro: ahí aparece lo que se añade. */
  center: () => Point
  zoom: (factor: number) => void
  rotate: (angle: number) => void
  resize: () => void
  dispose: () => void
}

const UP = new Vector3(0, 1, 0)
const GROUND = new Plane(UP, 0)
const PITCH = 0.6
const FOV = 26
/** Menos que esto es un toque y no un arrastre. */
const TAP = 8
const FRAME = 1 / 30
/** Al soltar, sigue girando un poco: en radianes por segundo. */
const MAX_SPEED = 2.5
/** Hueco para las matas de las cuatro parcelas. */
const TUFTS = 120

interface Shown {
  piece: ScenePiece
  model: Model
  /** De 0 a 1: aparece creciendo. */
  grown: number
  lift: number
  phase: number
}

interface Batch {
  meshes: InstancedMesh[]
  members: Shown[]
  capacity: number
}

export function createGardenScene(canvas: HTMLCanvasElement, options: GardenSceneOptions): GardenScene {
  const { onTap, onDrag, onDrop, still } = options
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const scene = new Scene()
  const light = gardenLight(scene, renderer, options.dark)
  // La sombra solo se recalcula cuando algo se mueve de sitio, no con el vaivén.
  renderer.shadowMap.autoUpdate = false
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 120)

  const surface = (roughness: number, sheen: number) =>
    new MeshPhysicalMaterial({ vertexColors: true, roughness, sheen, sheenRoughness: 0.55, sheenColor: new Color('#ffffff') })
  const materials: Record<Finish, MeshPhysicalMaterial> = { leaf: surface(0.52, 0.12), petal: surface(0.6, 0.22), gloss: surface(0.4, 0.05) }

  const ring = new Mesh(
    new RingGeometry(0.92, 1.06, 56).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }),
  )
  ring.position.y = 0.03
  ring.visible = false
  ring.renderOrder = 2
  scene.add(ring)

  const matrix = new Matrix4()
  const position = new Vector3()
  const rotation = new Quaternion()
  const scale = new Vector3()
  const shown = new Map<string, Shown>()

  /* Parcelas */

  let land = new Group()
  let tuftSpots: Tuft[] = []
  const middle = { x: 0, z: 0 }
  let extent = PLOT_SIZE
  const setPlots = (plots: number) => {
    scene.remove(land)
    land.traverse((node) => node instanceof Mesh && node.geometry.dispose())
    land = new Group()
    const tiles = PLOTS.slice(0, plots)
    for (const { geometry, finish } of plotModel(tiles).parts) {
      const mesh = new Mesh(geometry, materials[finish])
      mesh.receiveShadow = true
      mesh.castShadow = true
      land.add(mesh)
    }
    scene.add(land)
    const side = (axis: 0 | 1) => Math.max(...tiles.map((tile) => tile[axis]))
    middle.x = (side(0) * PLOT_SIZE) / 2
    middle.z = (side(1) * PLOT_SIZE) / 2
    extent = PLOT_SIZE * (1 + Math.max(side(0), side(1)))
    light.setTiles(tiles)
    tuftSpots = tufts(tiles)
    plantTufts()
    renderer.shadowMap.needsUpdate = true
    wake()
  }

  /* Matas de hierba: se apartan de lo que se coloca, para que no asomen por el agua ni por los caminos. */

  const grass = tuftModels().map(({ parts }) =>
    parts.map(({ geometry, finish }) => {
      const mesh = new InstancedMesh(geometry, materials[finish], TUFTS)
      mesh.count = 0
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    }),
  )
  function plantTufts() {
    const covered = (tuft: Tuft) => [...shown.values()].some(({ piece }) => Math.hypot(piece.x - tuft.x, piece.z - tuft.z) < piece.radius + 0.1)
    grass.forEach((meshes, kind) => {
      const spots = tuftSpots.filter((tuft) => tuft.kind === kind && !covered(tuft)).slice(0, TUFTS)
      for (const mesh of meshes) {
        mesh.count = spots.length
        spots.forEach(({ x, z, turn, size }, index) => {
          mesh.setMatrixAt(index, matrix.compose(position.set(x, 0, z), rotation.setFromAxisAngle(UP, turn), scale.setScalar(size)))
        })
        mesh.instanceMatrix.needsUpdate = true
      }
    })
  }

  /* Piezas: una orden de dibujo por modelo y acabado, sin importar cuántas haya. */

  const batches = new Map<ModelKey, Batch>()
  const models = new Map<ModelKey, Model>()
  const model = (key: ModelKey) => {
    const known = models.get(key) ?? modelOf(key)
    models.set(key, known)
    return known
  }
  const free = ({ meshes }: Batch) => {
    for (const mesh of meshes) {
      scene.remove(mesh)
      mesh.dispose()
    }
  }

  const setPieces = (pieces: ScenePiece[]) => {
    const first = shown.size === 0
    const before = new Map(shown)
    shown.clear()
    for (const piece of pieces) {
      const old = before.get(piece.id)
      const kept = old && held?.id === piece.id && held.moved ? { ...piece, x: old.piece.x, z: old.piece.z } : piece
      shown.set(piece.id, {
        piece: kept,
        model: model(piece.model),
        grown: old?.grown ?? (first || still ? 1 : 0),
        lift: old?.lift ?? 0,
        phase: old?.phase ?? piece.x * 1.7 + piece.z * 2.3,
      })
    }
    const groups = new Map<ModelKey, Shown[]>()
    for (const one of shown.values()) groups.set(one.piece.model, [...(groups.get(one.piece.model) ?? []), one])
    for (const [key, batch] of batches)
      if (!groups.has(key)) {
        free(batch)
        batches.delete(key)
      }
    for (const [key, members] of groups) {
      const batch = batches.get(key)
      if (batch && batch.capacity >= members.length) {
        batch.members = members
        for (const mesh of batch.meshes) mesh.count = members.length
        continue
      }
      if (batch) free(batch)
      const capacity = members.length + 4
      const meshes = model(key).parts.map(({ geometry, finish }) => {
        const mesh = new InstancedMesh(geometry, materials[finish], capacity)
        mesh.count = members.length
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        scene.add(mesh)
        return mesh
      })
      batches.set(key, { meshes, members, capacity })
    }
    plantTufts()
    renderer.shadowMap.needsUpdate = true
    wake()
  }

  const lean = new Quaternion()
  const tilt = new Vector3()
  const pose = (seconds: number) => {
    for (const { meshes, members } of batches.values()) {
      members.forEach(({ piece, grown, lift, phase }, index) => {
        rotation.setFromAxisAngle(UP, piece.turn)
        if (piece.sways && !still) {
          tilt.set(Math.sin(seconds * 0.8 + phase), 0, Math.cos(seconds * 0.6 + phase * 1.3)).normalize()
          rotation.premultiply(lean.setFromAxisAngle(tilt, Math.sin(seconds * 1.1 + phase) * 0.018))
        }
        // Se pasa un poco y vuelve, como si brotara.
        const size = grown >= 1 ? 1 : Math.max(0.001, 1 + 2.2 * (grown - 1) ** 3 + 1.2 * (grown - 1) ** 2)
        matrix.compose(position.set(piece.x, lift * 0.22, piece.z), rotation, scale.setScalar(size))
        for (const mesh of meshes) mesh.setMatrixAt(index, matrix)
      })
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
    }
  }

  /* Cámara */

  let yaw = Math.PI / 4
  let speed = 0
  let zoom = 1
  /** Lo que se ha apartado la vista del centro, con dos dedos. */
  const shift = { x: 0, z: 0 }
  let editing = false
  let selected: string | null = null
  let blocked = false

  const aim = () => {
    const half = Math.tan((FOV * Math.PI) / 360)
    // En diagonal, la parcela ocupa su diagonal: cabe siempre al girarla.
    const reach = extent * 0.71
    const wide = reach / (half * Math.min(1, camera.aspect))
    const tall = (reach * Math.sin(PITCH) + 1.4) / half
    const distance = Math.max(camera.aspect < 1 ? wide : wide / camera.aspect, tall) / zoom + reach * 0.5
    const flat = Math.cos(PITCH) * distance
    const x = middle.x + shift.x
    const z = middle.z + shift.z
    camera.position.set(x + Math.sin(yaw) * flat, Math.sin(PITCH) * distance, z + Math.cos(yaw) * flat)
    camera.lookAt(x, 0.35, z)
  }

  const accent = new Color('#ffffff')
  const warning = new Color('#e2503f')

  /* Dibujo a demanda: quieto y fuera de la vista no gasta nada. */

  let frame = 0
  let last = 0
  let clock = 0
  let visible = true
  const draw = () => {
    pose(clock)
    const current = selected ? shown.get(selected) : undefined
    ring.visible = editing && current !== undefined
    if (current) {
      ring.position.set(current.piece.x, 0.03, current.piece.z)
      ring.scale.setScalar(Math.max(0.42, current.piece.radius * 1.15))
      ring.material.color.copy(blocked ? warning : accent)
    }
    aim()
    renderer.render(scene, camera)
  }
  const tick = (now: number) => {
    frame = 0
    const delta = Math.min(0.08, last ? (now - last) / 1000 : FRAME)
    const busy = pointers.size > 0 || Math.abs(speed) > 0.01 || [...shown.values()].some(({ grown, lift }) => grown < 1 || (lift > 0 && lift < 1))
    // El vaivén es lento: con la mitad de fotogramas se ve igual y calienta la mitad.
    if (!busy && last && delta < FRAME * 0.9) return wake()
    last = now
    if (!still) clock += delta
    let moving = false
    for (const [id, one] of shown) {
      if (one.grown < 1) {
        one.grown = Math.min(1, one.grown + delta * 2.2)
        moving = true
      }
      const target = held?.id === id && held.moved ? 1 : 0
      if (one.lift !== target) {
        one.lift = still ? target : one.lift + Math.sign(target - one.lift) * Math.min(Math.abs(target - one.lift), delta * 7)
        moving = true
      }
    }
    if (moving) renderer.shadowMap.needsUpdate = true
    if (pointers.size === 0) {
      yaw += speed * delta
      speed *= Math.exp(-delta * 4)
    }
    draw()
    if (visible && (!still || busy || moving)) wake()
  }
  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(tick)
  }

  /* Gestos: un dedo mueve la pieza elegida o gira la vista; dos dedos acercan y desplazan. */

  const pointers = new Map<number, { x: number; y: number }>()
  let held: { id: string; offset: Point; from: Point; at: Point; ok: boolean; moved: boolean } | null = null
  let start = { x: 0, y: 0 }
  let travelled = false
  let pinch = 0
  const caster = new Raycaster()
  const mouse = new Vector2()
  const hit = new Vector3()
  const ball = new Sphere()

  const cast = (x: number, y: number) => {
    const box = canvas.getBoundingClientRect()
    mouse.set(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1)
    caster.setFromCamera(mouse, camera)
  }
  const groundAt = (x: number, y: number): Point | null => {
    cast(x, y)
    return caster.ray.intersectPlane(GROUND, hit) ? { x: hit.x, z: hit.z } : null
  }
  /** Con esferas y no con los triángulos: es inmediato y perdona la puntería del dedo. */
  const pieceAt = (x: number, y: number): string | null => {
    const ground = groundAt(x, y)
    let best: { id: string; distance: number } | null = null
    for (const { piece, model: { height } } of shown.values()) {
      if (!editing && !piece.plant) continue
      let distance = Infinity
      if (piece.flat) {
        if (ground && Math.hypot(ground.x - piece.x, ground.z - piece.z) < piece.radius) distance = caster.ray.origin.distanceTo(hit) + 1
      } else {
        // Un árbol es alto y estrecho: dos esferas lo siguen mejor que una.
        const size = Math.max(piece.radius, editing ? 0.32 : 0.7)
        for (const at of height > size * 2.4 ? [0.3, 0.75] : [0.5]) {
          ball.set(position.set(piece.x, height * at, piece.z), Math.max(size, height * 0.3))
          const touch = caster.ray.intersectSphere(ball, hit)
          if (touch) distance = Math.min(distance, caster.ray.origin.distanceTo(touch))
        }
        if (ground) caster.ray.intersectPlane(GROUND, hit)
      }
      if (distance < (best?.distance ?? Infinity)) best = { id: piece.id, distance }
    }
    return best?.id ?? null
  }

  const spread = () => {
    const [a, b] = [...pointers.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  /** De lejos se ve todo centrado; cuanto más cerca, más se puede recorrer. */
  const setShift = (x: number, z: number) => {
    const reach = (extent / 2) * Math.max(0, 1 - 1 / zoom) * 1.5
    const limit = (value: number) => Math.min(reach, Math.max(-reach, value))
    shift.x = limit(x)
    shift.z = limit(z)
  }
  const setZoom = (value: number) => {
    zoom = Math.min(4, Math.max(0.85, value))
    setShift(shift.x, shift.z)
    wake()
  }
  const between = () => {
    const points = [...pointers.values()]
    return { x: points.reduce((sum, { x }) => sum + x, 0) / points.length, y: points.reduce((sum, { y }) => sum + y, 0) / points.length }
  }
  const letGo = () => {
    if (!held) return
    const { id, from, at, ok, moved } = held
    held = null
    blocked = false
    const current = shown.get(id)
    if (!moved || !current) return
    // Donde no cabe, vuelve a su sitio.
    if (ok) onDrop(id, at)
    else {
      Object.assign(current.piece, from)
      plantTufts()
    }
    renderer.shadowMap.needsUpdate = true
  }

  const down = (event: PointerEvent) => {
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    speed = 0
    if (pointers.size === 1) {
      start = { x: event.clientX, y: event.clientY }
      travelled = false
      if (editing) {
        const id = pieceAt(event.clientX, event.clientY)
        const current = id && id === selected ? shown.get(id) : undefined
        const ground = groundAt(event.clientX, event.clientY)
        if (id && current && ground) {
          const { x, z } = current.piece
          held = { id, offset: { x: x - ground.x, z: z - ground.z }, from: { x, z }, at: { x, z }, ok: true, moved: false }
        }
      }
    } else {
      letGo()
      pinch = spread()
      travelled = true
    }
    wake()
  }
  const move = (event: PointerEvent) => {
    const before = pointers.get(event.pointerId)
    if (!before) return
    const last = between()
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.size > 1) {
      const next = between()
      const from = groundAt(last.x, last.y)
      const to = groundAt(next.x, next.y)
      if (from && to) setShift(shift.x + from.x - to.x, shift.z + from.z - to.z)
      const now = spread()
      if (pinch > 0 && now > 0) setZoom((zoom * now) / pinch)
      pinch = now
      return
    }
    if (!travelled && Math.hypot(event.clientX - start.x, event.clientY - start.y) < TAP) return
    travelled = true
    if (held) {
      const ground = groundAt(event.clientX, event.clientY)
      const current = shown.get(held.id)
      if (!ground || !current) return
      const { at, ok } = onDrag(held.id, { x: ground.x + held.offset.x, z: ground.z + held.offset.z })
      Object.assign(held, { at, ok, moved: true })
      Object.assign(current.piece, at)
      plantTufts()
      blocked = !ok
      renderer.shadowMap.needsUpdate = true
    } else {
      const change = -(event.clientX - before.x) * 0.008
      yaw += change
      speed = Math.min(MAX_SPEED, Math.max(-MAX_SPEED, speed * 0.6 + change * 60 * 0.4))
    }
    wake()
  }
  const up = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return
    if (pointers.size > 0) {
      pinch = 0
      return
    }
    const cancelled = event.type === 'pointercancel'
    if (cancelled && held) held.ok = false
    letGo()
    if (still) speed = 0
    wake()
  }
  /** Con `click` y no al levantar el dedo: si se abriera un panel antes, ese mismo toque caería sobre él y lo cerraría. */
  const click = (event: MouseEvent) => {
    if (!travelled) onTap(pieceAt(event.clientX, event.clientY))
  }
  const wheel = (event: WheelEvent) => {
    if (!editing && !event.ctrlKey) return
    event.preventDefault()
    setZoom(zoom * Math.exp(-event.deltaY * 0.002))
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('click', click)
  canvas.addEventListener('wheel', wheel, { passive: false })

  let onScreen = true
  const see = () => {
    visible = onScreen && !document.hidden
    last = 0
    if (visible) wake()
  }
  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true
    see()
  })
  watcher.observe(canvas)
  document.addEventListener('visibilitychange', see)

  const setEditing = (value: boolean) => {
    editing = value
    // Al mirar, el desplazamiento vertical sigue siendo de la página.
    canvas.style.touchAction = value ? 'none' : 'pan-y'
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

  setEditing(false)
  setPlots(options.plots)
  resize()

  return {
    setPieces,
    setPlots,
    setEditing,
    select: (id) => {
      selected = id
      wake()
    },
    setDark: (dark) => {
      light.setDark(dark)
      wake()
    },
    center: () => {
      const box = canvas.getBoundingClientRect()
      return groundAt(box.left + box.width / 2, box.top + box.height / 2) ?? middle
    },
    zoom: (factor) => setZoom(zoom * factor),
    rotate: (angle) => {
      yaw += angle
      wake()
    },
    resize,
    dispose: () => {
      cancelAnimationFrame(frame)
      visible = false
      watcher.disconnect()
      document.removeEventListener('visibilitychange', see)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('click', click)
      canvas.removeEventListener('wheel', wheel)
      for (const batch of batches.values()) free(batch)
      const geometries = new Set<BufferGeometry>([...models.values()].flatMap(({ parts }) => parts.map(({ geometry }) => geometry)))
      for (const geometry of geometries) geometry.dispose()
      land.traverse((node) => node instanceof Mesh && node.geometry.dispose())
      for (const mesh of grass.flat()) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
      ring.geometry.dispose()
      ring.material.dispose()
      for (const material of Object.values(materials)) material.dispose()
      light.dispose()
      renderer.dispose()
    },
  }
}

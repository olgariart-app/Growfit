import { Color, Group, InstancedMesh, MeshPhysicalMaterial, Object3D, Quaternion, Vector3, type BufferGeometry } from 'three'
import { blade, dome, puck, smooth } from './shapes'
import type { SpeciesId } from '@/core/db/schema'
import { plantColor } from '../domain/colors'
import { BUD, recolor, tint } from './recolor'
import { species, type Finish, type Piece, type Stalk } from './species'

export const STAGES = ['Tierra', 'Brote', 'Planta pequeña', 'En desarrollo', 'Adulta', 'Florecida'] as const
export const LAST_STAGE = STAGES.length - 1

const DISC_HEIGHT = 0.32
const UP = new Vector3(0, 1, 0)
/** Crece deprisa al principio y se asienta con suavidad. */
const grow = (from: number, to: number, stage: number) => {
  const t = smooth(from, to, stage)
  return t * (2 - t)
}

/** Fase visible → reloj interno. En cada fase entera la planta tiene un aspecto claro y distinto. */
const PACE = [0, 1.25, 2.1, 3.05, 3.85, 5]
const pace = (value: number) => {
  const stage = Math.min(LAST_STAGE, Math.max(0, value))
  const i = Math.min(LAST_STAGE - 1, Math.floor(stage))
  const [from = 0, to = 0] = [PACE[i], PACE[i + 1]]
  return from + (to - from) * (stage - i)
}

const discAt = (clock: number) => 0.6 + 0.4 * smooth(0.6, 3.6, clock)

export interface Plant {
  root: Group
  name: string
  /** Altura de la peana: la planta nace ahí. */
  baseHeight: number
  /** Altura visible en una fase, para encuadrar. */
  heightAt: (stage: number) => number
  /** Tamaño de la peana respecto al final, de 0,6 a 1. La sombra del suelo la sigue. */
  spreadAt: (stage: number) => number
  /** `stage` admite decimales: 2,5 está entre pequeña y en desarrollo. */
  setStage: (stage: number) => void
  sway: (seconds: number) => void
  dispose: () => void
}

interface Moving {
  node: Object3D
  piece: Piece
  phase: number
}

export interface PlantOptions {
  /** Sin peana, tierra ni florecillas del suelo, para plantarla en el jardín. */
  bare?: boolean
}

/** `stage` va de 0 (solo tierra) a 5 (florecida). Sin `colorId`, la original de la especie. */
export function createPlant(id: SpeciesId, colorId?: string, stage = 0, { bare = false }: PlantOptions = {}): Plant {
  const plan = species[id]()
  const color = plantColor(id, colorId)
  recolor(plan, color)
  const root = new Group()
  // Las piezas son nudos sin dibujo dentro de `rig`. Las que comparten forma se pintan juntas
  // en un InstancedMesh: una planta entera son unas diez órdenes de dibujo, no doscientas.
  const rig = new Group()
  const batches = new Map<BufferGeometry, { finish: Finish; nodes: Object3D[] }>()
  const surface = (roughness: number, sheen: number) =>
    new MeshPhysicalMaterial({ vertexColors: true, roughness, sheen, sheenRoughness: 0.55, sheenColor: new Color('#ffffff'), envMapIntensity: 1 })
  // Mate y suave, con un brillo ancho: el acabado de las referencias.
  const materials: Record<Finish, MeshPhysicalMaterial> = { leaf: surface(0.52, 0.12), petal: surface(0.6, 0.22), gloss: surface(0.4, 0.05) }

  const place = (geometry: BufferGeometry, finish: Finish) => {
    const node = new Object3D()
    const batch = batches.get(geometry)
    if (batch) batch.nodes.push(node)
    else batches.set(geometry, { finish, nodes: [node] })
    return node
  }

  // Suelo: disco verde de canto redondo, montículo y florecillas.
  const ground = place(puck(1.22, DISC_HEIGHT, { base: '#357a35', main: '#4c9440', tip: '#5fa54a' }), 'leaf')
  rig.add(ground)
  const soil = place(dome(0.42, 0.3, { base: '#5b3420', main: '#87543a', tip: '#a06a4a' }), 'petal')
  rig.add(soil)

  const [petalColor, centerColor] = plan.accent
  const dot = blade({ base: petalColor, main: petalColor, tip: petalColor, length: 0.13, width: 0.13, thickness: 0.1, widest: 0.58, point: 0.5, detail: 0.35 })
  const heart = dome(0.055, 0.8, { base: centerColor, main: centerColor, tip: centerColor }, 0.6)
  const tufts = [[-0.78, 0.48, 2.2], [0.2, 0.92, 3], [0.86, -0.3, 3.6], [-0.5, -0.8, 4]].map(([x = 0, z = 0, from = 0], i) => {
    const flower = new Group()
    for (let k = 0; k < 5; k++) {
      const petal = place(dot, 'petal')
      petal.rotation.set(-0.25, (Math.PI * 2 * k) / 5, 0, 'YXZ')
      petal.position.set(Math.sin((Math.PI * 2 * k) / 5) * 0.035, 0.035, Math.cos((Math.PI * 2 * k) / 5) * 0.035)
      flower.add(petal)
    }
    const center = place(heart, 'gloss')
    center.position.y = 0.075
    flower.add(center)
    flower.position.set(x, 0, z)
    flower.rotation.set(0.25, i * 0.7, 0)
    rig.add(flower)
    return { flower, from, size: 1.25 - (i % 2) * 0.25 }
  })

  const moving: Moving[] = []
  const heads: { node: Group; tilt: number; yaw: number; phase: number }[] = []
  const hang = (parent: Object3D, piece: Piece) => {
    // El nudo gira la pieza alrededor del tallo; la pieza se abre dentro de él.
    const knot = new Group()
    knot.rotation.y = piece.yaw
    const node = place(piece.geometry, piece.finish)
    knot.add(node)
    parent.add(knot)
    moving.push({ node, piece, phase: moving.length * 1.7 })
    return knot
  }

  const tipBud = blade({ base: '#2f7433', main: '#4a9a40', tip: '#6cb653', length: 0.3, width: 0.17, thickness: 0.16, widest: 0.42, point: 0.7, detail: 0.6 })
  if (color.tones) tint(tipBud, color.tones.petal[1], BUD)
  const stalks = plan.stalks.map((stalk: Stalk, i) => {
    const base = new Group()
    base.position.copy(stalk.root)
    const body = place(stalk.geometry, 'leaf')
    base.add(body)
    const knots = stalk.pieces.map((piece) => ({ knot: hang(base, piece), point: stalk.curve.getPointAt(piece.at) }))
    const head = new Group()
    // Yema verde en la punta mientras no hay flor: el tallo nunca se ve cortado.
    const bud = stalk.bud === false ? null : place(tipBud, 'leaf')
    if (bud) {
      bud.rotation.x = -Math.PI / 2
      head.add(bud)
    }
    if (stalk.head) {
      base.add(head)
      for (const piece of stalk.head.pieces) hang(head, piece)
      heads.push({ node: head, tilt: stalk.head.tilt, yaw: stalk.head.yaw, phase: i * 1.3 })
    }
    rig.add(base)
    return { stalk, base, body, knots, head, bud, end: stalk.curve.getPointAt(1) }
  })

  let shown = 0
  const open = (piece: Piece, stage: number) => {
    // Las flores engordan cerradas y se abren al final.
    const t = piece.finish === 'petal' ? smooth(0.45, 1, grow(piece.from, piece.to, stage)) : grow(piece.from, piece.to, stage)
    return (piece.closed ?? piece.pitch) + (piece.pitch - (piece.closed ?? piece.pitch)) * t
  }

  const setStage = (value: number) => {
    const stage = pace(value)
    shown = stage
    // La peana crece con la planta: así la tierra vacía no se ve enorme.
    const disc = discAt(stage)
    ground.scale.set(disc, 0.75 + 0.25 * disc, disc)
    // El montículo se integra en el suelo conforme la planta lo cubre.
    soil.scale.set(1 - smooth(2, 4, stage) * 0.25, 1 - smooth(1, 4, stage) * 0.45, 1 - smooth(2, 4, stage) * 0.25)
    for (const { stalk, body, knots, head, bud, end } of stalks) {
      const tall = grow(stalk.from, stalk.to, stage)
      const thick = (0.45 + 0.55 * tall) * smooth(0, 0.03, tall)
      body.scale.set(thick, Math.max(0.001, tall), thick)
      for (const { knot, point } of knots) knot.position.set(point.x * thick, point.y * tall, point.z * thick)
      head.position.set(end.x * thick, end.y * tall, end.z * thick)
      bud?.scale.setScalar(Math.max(0.001, grow(stalk.from, stalk.from + 1.2, stage) * (1 - smooth(3, 3.6, stage))))
    }
    for (const { node, piece } of moving) {
      const t = grow(piece.from, piece.to, stage)
      node.scale.setScalar(Math.max(0.001, t * (piece.size ?? 1)))
      node.position.z = (piece.out ?? 0) * t
      node.rotation.x = -open(piece, stage)
      // Primero se inclina y luego gira sobre sí misma.
      node.rotation.z = piece.roll ?? 0
    }
    for (const { flower, from, size } of tufts) {
      const t = grow(from, from + 0.8, stage)
      flower.scale.setScalar(Math.max(0.001, t * size))
    }
  }

  const spin = new Quaternion()
  const turnHead = (node: Group, tilt: number, yaw: number) => {
    node.quaternion.setFromAxisAngle(UP, yaw)
    node.quaternion.multiply(spin.setFromAxisAngle(new Vector3(1, 0, 0), tilt))
  }

  const sway = (seconds: number) => {
    stalks.forEach(({ base }, i) => {
      base.rotation.z = Math.sin(seconds * 0.9 + i * 0.8) * 0.018
      base.rotation.x = Math.sin(seconds * 0.7 + i * 1.4) * 0.012
    })
    for (const { node, piece, phase } of moving) node.rotation.x = -open(piece, shown) + Math.sin(seconds * 1.3 + phase) * 0.018
    for (const { node, tilt, yaw, phase } of heads) turnHead(node, tilt * (0.35 + 0.65 * smooth(3.4, 4.7, shown)) + Math.sin(seconds * 1.1 + phase) * 0.03, yaw + Math.sin(seconds * 0.8 + phase) * 0.03)
  }

  setStage(stage)
  rig.updateMatrixWorld(true)
  const base = new Set<Object3D>(bare ? [ground, soil, ...tufts.flatMap(({ flower }) => flower.children)] : [])
  const drawn = [...batches].map(([geometry, { finish, nodes }]) => ({ geometry, finish, nodes: nodes.filter((node) => !base.has(node)) })).filter(({ nodes }) => nodes.length > 0).map(({ geometry, finish, nodes }) => {
    const mesh = new InstancedMesh(geometry, materials[finish], nodes.length)
    mesh.userData.finish = finish
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    return { mesh, nodes }
  })
  /** Pasa la postura del esqueleto a lo que se dibuja. */
  const pose = (seconds: number) => {
    sway(seconds)
    rig.updateMatrixWorld(true)
    for (const { mesh, nodes } of drawn) {
      nodes.forEach((node, i) => mesh.setMatrixAt(i, node.matrixWorld))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  // La base de la peana queda en y = 0.
  rig.position.y = DISC_HEIGHT
  pose(0)

  return {
    root,
    name: plan.name,
    baseHeight: DISC_HEIGHT,
    heightAt: (stage) => {
      return 0.8 + (plan.height - 0.8) * grow(0.4, 4.6, pace(stage))
    },
    spreadAt: (stage) => discAt(pace(stage)),
    setStage,
    sway: pose,
    dispose: () => {
      for (const { mesh } of drawn) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
      for (const material of Object.values(materials)) material.dispose()
    },
  }
}

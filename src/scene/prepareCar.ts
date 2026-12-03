import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import {
  CAR_LENGTH,
  HIDE_NODES,
  MATCH,
  STRIP_LOGO_MATERIALS,
  STRIP_EMISSIVE_MATERIALS,
  PAINT2_COLOR,
  PAINT_COLOR,
  WHEEL_NODE,
  WHEEL_STATIC_PART,
} from './modelConfig'
import { patchPaint, patchWheel } from './paintShader'

export interface Wheel {
  pivot: THREE.Object3D
  axis: 'x' | 'y' | 'z'
  /** +1 / -1 so positive distance rolls the wheel forward */
  sign: number
  radius: number
  /** wheel hub in car space */
  center: THREE.Vector3
}

export interface PreparedCar {
  root: THREE.Object3D
  wheels: Wheel[]
  headlightMats: THREE.MeshStandardMaterial[]
  taillightMats: THREE.MeshStandardMaterial[]
  /** every material on the car (env map is assigned to these directly) */
  allMats: THREE.MeshStandardMaterial[]
  cabinMats: THREE.MeshStandardMaterial[]
  /** car-space bounds after normalisation */
  size: THREE.Vector3
  headlight: THREE.Vector3
  /** surface samples on the paint (car space) for foam + spray targets */
  samples: { positions: Float32Array; normals: Float32Array; count: number }
}

const tmpBox = new THREE.Box3()

function materialsOf(mesh: THREE.Mesh): THREE.Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material]
}

export function makeGlass() {
  return new THREE.MeshPhysicalMaterial({
    color: '#0b0f16',
    metalness: 0,
    roughness: 0.02,
    transparent: true,
    opacity: 0.38,
    envMapIntensity: 1.6,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

export function setupPaintMaterial(m: THREE.MeshPhysicalMaterial, color: string, lite = false) {
  m.color.set(color)
  m.map = null
  m.metalness = 0.55
  // lite tier: no clearcoat layer (an extra BRDF per pixel); a lower base
  // roughness keeps the gloss
  m.roughness = lite ? 0.16 : 0.3
  m.clearcoat = lite ? 0 : 1
  m.clearcoatRoughness = 0.03
  m.envMapIntensity = 1.6
  // iridescence from the sample's variant materials is not wanted here
  m.iridescence = 0
  patchPaint(m)
}

/** Lite tier: materials darkened to stand in for the dropped AO map. */
const LITE_AO_DARKEN = /tire|rim|disc|brake|mechanical|hardware/i

const cache = new WeakMap<THREE.Object3D, PreparedCar>()

/**
 * Normalise an arbitrary car model into car space and collect the parts.
 * Mutates the scene graph, so results are cached per scene (StrictMode safe).
 */
export function prepareCar(scene: THREE.Object3D, sampleCount: number, lite = false): PreparedCar {
  const hit = cache.get(scene)
  if (hit) return hit
  const result = prepareCarUncached(scene, sampleCount, lite)
  cache.set(scene, result)
  return result
}

function prepareCarUncached(scene: THREE.Object3D, sampleCount: number, lite: boolean): PreparedCar {
  const orient = new THREE.Group()
  orient.name = 'car-orient'
  orient.add(scene)

  scene.traverse((o) => {
    if (HIDE_NODES.test(o.name)) o.visible = false
  })
  orient.updateMatrixWorld(true)

  // ── orientation: headlights → +X ───────────────────────────────────────────
  const box = new THREE.Box3().setFromObject(scene)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const headBox = new THREE.Box3()
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.isMesh && materialsOf(mesh).some((m) => MATCH.headlight.test(m.name))) {
      headBox.union(tmpBox.setFromObject(mesh))
    }
  })
  const lengthAxis = size.x >= size.z ? 'x' : 'z'
  const headC = headBox.isEmpty() ? center.clone().setComponent(lengthAxis === 'x' ? 0 : 2, 1e3) : headBox.getCenter(new THREE.Vector3())
  const frontSign = Math.sign(headC[lengthAxis] - center[lengthAxis]) || 1
  orient.rotation.y = lengthAxis === 'x' ? (frontSign > 0 ? 0 : Math.PI) : frontSign > 0 ? Math.PI / 2 : -Math.PI / 2
  const s = CAR_LENGTH / size[lengthAxis]
  orient.scale.setScalar(s)
  orient.updateMatrixWorld(true)
  const box2 = new THREE.Box3().setFromObject(orient)
  const c2 = box2.getCenter(new THREE.Vector3())
  orient.position.set(-c2.x, -box2.min.y, -c2.z)
  orient.updateMatrixWorld(true)
  const finalBox = new THREE.Box3().setFromObject(orient)

  // ── materials ──────────────────────────────────────────────────────────────
  const glass = makeGlass()
  const done = new Set<string>()
  const headlightMats: THREE.MeshStandardMaterial[] = []
  const taillightMats: THREE.MeshStandardMaterial[] = []
  const cabinMats: THREE.MeshStandardMaterial[] = []
  const paintMeshes: THREE.Mesh[] = []
  const allMats = new Set<THREE.MeshStandardMaterial>([glass])

  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = false
    mesh.receiveShadow = false
    const mats = materialsOf(mesh)
    const replaced = mats.map((mat) => {
      const m = mat as THREE.MeshPhysicalMaterial
      if (MATCH.glass.test(m.name)) return glass
      if (MATCH.paintPrimary.test(m.name) || MATCH.paintSecondary.test(m.name)) {
        if (MATCH.paintPrimary.test(m.name) && mesh.visible) paintMeshes.push(mesh)
      }
      if (done.has(m.uuid)) return m
      done.add(m.uuid)
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) allMats.add(m)
      if (STRIP_LOGO_MATERIALS.test(m.name)) {
        m.map = null
        m.normalMap = null
        m.color.set('#141414')
        m.roughness = 0.62
        m.metalness = 0
      }
      if (STRIP_EMISSIVE_MATERIALS.test(m.name) && m.emissiveMap) {
        m.emissiveMap = null
        m.emissive.set('#000000')
      }
      if (lite && m.isMeshPhysicalMaterial) {
        // lite tier: drop the expensive physical layers on every material
        m.clearcoat = 0
        m.transmission = 0
        m.sheen = 0
        m.iridescence = 0
      }
      if (MATCH.paintPrimary.test(m.name)) setupPaintMaterial(m, PAINT_COLOR, lite)
      else if (MATCH.paintSecondary.test(m.name)) setupPaintMaterial(m, PAINT2_COLOR, lite)
      else if (MATCH.headlight.test(m.name)) {
        m.emissive = new THREE.Color('#dff1ff')
        m.emissiveIntensity = 0
        m.toneMapped = false
        headlightMats.push(m)
      } else if (MATCH.taillight.test(m.name) || MATCH.signal.test(m.name)) {
        m.emissive = new THREE.Color(MATCH.signal.test(m.name) ? '#ff7a1a' : '#ff1a1a')
        m.emissiveIntensity = 0
        taillightMats.push(m)
      } else if (MATCH.rim.test(m.name)) {
        patchWheel(m)
      } else if (MATCH.interior.test(m.name)) {
        m.emissive = new THREE.Color('#ff9a52')
        m.emissiveIntensity = 0
        cabinMats.push(m)
      }
      if ('envMapIntensity' in m && !MATCH.paintPrimary.test(m.name)) m.envMapIntensity = m.envMapIntensity ?? 1
      // the mobile model has no ambient-occlusion map (which mostly blocks env
      // light in the wheel arches); dim env light + albedo on what it shaded
      if (lite && !m.aoMap && LITE_AO_DARKEN.test(m.name)) {
        m.envMapIntensity *= 0.3
        m.color.multiplyScalar(0.6)
      }
      return m
    })
    mesh.material = Array.isArray(mesh.material) ? replaced : replaced[0]
  })

  // ── wheels ────────────────────────────────────────────────────────────────
  const wheels: Wheel[] = []
  const wheelNodes: THREE.Object3D[] = []
  scene.traverse((o) => {
    if (WHEEL_NODE.test(o.name)) wheelNodes.push(o)
  })
  const inv = new THREE.Matrix4()
  const rel = new THREE.Matrix4()
  for (const w of wheelNodes) {
    inv.copy(w.matrixWorld).invert()
    const local = new THREE.Box3()
    w.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      rel.multiplyMatrices(inv, mesh.matrixWorld)
      local.union(tmpBox.copy(mesh.geometry.boundingBox!).applyMatrix4(rel))
    })
    if (local.isEmpty()) continue
    const lsize = local.getSize(new THREE.Vector3())
    const lcenter = local.getCenter(new THREE.Vector3())
    const axisIdx = lsize.x <= lsize.y && lsize.x <= lsize.z ? 0 : lsize.y <= lsize.z ? 1 : 2
    const axis = (['x', 'y', 'z'] as const)[axisIdx]

    // pivot at the hub; inner offset keeps children where they were
    const pivot = new THREE.Group()
    pivot.position.copy(lcenter)
    const inner = new THREE.Group()
    inner.position.copy(lcenter).negate()
    pivot.add(inner)
    const kids = [...w.children]
    for (const k of kids) {
      if (WHEEL_STATIC_PART.test(k.name)) continue
      inner.add(k)
    }
    w.add(pivot)
    w.updateMatrixWorld(true)

    // which way is "forward roll"? ω must point along up × forward = -Z
    const worldAxis = new THREE.Vector3().setComponent(axisIdx, 1).transformDirection(pivot.matrixWorld)
    const sign = Math.sign(worldAxis.dot(new THREE.Vector3(0, 0, -1))) || 1
    const wbox = new THREE.Box3().setFromObject(pivot)
    const wsize = wbox.getSize(new THREE.Vector3())
    wheels.push({
      pivot,
      axis,
      sign,
      radius: Math.max(wsize.y, 0.1) / 2,
      center: wbox.getCenter(new THREE.Vector3()),
    })
  }

  // ── surface samples on the paint (for foam / spray) ───────────────────────
  const samples = sampleSurfaces(paintMeshes, sampleCount)

  const headlight = headBox.isEmpty()
    ? new THREE.Vector3(finalBox.max.x, 0.7, 0)
    : // headBox was measured before `orient` was transformed, so map it through orient
      headBox.clone().applyMatrix4(orient.matrixWorld).getCenter(new THREE.Vector3())

  if (import.meta.env.DEV) (window as unknown as { __car: unknown }).__car = orient
  if (import.meta.env.DEV) console.info('[car]', JSON.stringify({ lengthAxis, frontSign, s, size: finalBox.getSize(new THREE.Vector3()).toArray(), min: finalBox.min.toArray(), wheels: wheels.map((w) => [w.axis, w.sign, w.radius, w.center.toArray()]), samples: samples.count }))
  return {
    root: orient,
    wheels,
    headlightMats,
    taillightMats,
    allMats: [...allMats],
    cabinMats,
    size: finalBox.getSize(new THREE.Vector3()),
    headlight,
    samples,
  }
}

function sampleSurfaces(meshes: THREE.Mesh[], count: number) {
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  if (!meshes.length) return { positions, normals, count: 0 }
  const samplers = meshes.map((m) => {
    const sampler = new MeshSurfaceSampler(m).build()
    const dist = (sampler as unknown as { distribution: Float32Array }).distribution
    const area = dist[dist.length - 1] * m.matrixWorld.getMaxScaleOnAxis() ** 2
    return { m, sampler, area }
  })
  const total = samplers.reduce((a, s) => a + s.area, 0)
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()
  const nm = new THREE.Matrix3()
  let i = 0
  let guard = 0
  while (i < count && guard < count * 6) {
    guard++
    let r = Math.random() * total
    let pick = samplers[0]
    for (const s of samplers) {
      r -= s.area
      if (r <= 0) {
        pick = s
        break
      }
    }
    pick.sampler.sample(p, n)
    p.applyMatrix4(pick.m.matrixWorld)
    nm.getNormalMatrix(pick.m.matrixWorld)
    n.applyMatrix3(nm).normalize()
    if (n.y < -0.25) continue // skip the underside
    positions.set([p.x, p.y, p.z], i * 3)
    normals.set([n.x, n.y, n.z], i * 3)
    i++
  }
  return { positions, normals, count: i }
}

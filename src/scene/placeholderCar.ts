// Procedural stand-in used only if MODEL_PATH fails to load.
// Same output shape as prepareCar(), so every effect still works.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { PAINT2_COLOR, PAINT_COLOR } from './modelConfig'
import { makeGlass, prepareCar, setupPaintMaterial, type PreparedCar } from './prepareCar'

export function buildPlaceholderCar(sampleCount: number): PreparedCar {
  const car = new THREE.Group()

  const paint = new THREE.MeshPhysicalMaterial({ name: 'Paint 1 placeholder' })
  setupPaintMaterial(paint, PAINT_COLOR)
  const trim = new THREE.MeshPhysicalMaterial({ name: 'Paint 2 placeholder' })
  setupPaintMaterial(trim, PAINT2_COLOR)
  const glass = makeGlass()
  glass.name = 'Glass'

  const body = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.7, 1.9, 6, 0.28), paint)
  body.position.y = 0.62
  car.add(body)
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.6, 1.6, 6, 0.3), glass)
  cabin.position.set(-0.3, 1.2, 0)
  car.add(cabin)
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.08, 1.5, 4, 0.04), trim)
  roof.position.set(-0.35, 1.5, 0)
  car.add(roof)

  const head = new THREE.MeshStandardMaterial({ name: 'Headlight', color: '#111' })
  for (const z of [-0.62, 0.62]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.42), head)
    h.position.set(2.25, 0.72, z)
    car.add(h)
  }

  const tyre = new THREE.MeshStandardMaterial({ name: 'Tiretread', color: '#0a0a0a', roughness: 0.7 })
  const rim = new THREE.MeshStandardMaterial({ name: 'Rim2', color: '#cfd3d8', metalness: 1, roughness: 0.15 })
  const positions: [string, number, number][] = [
    ['WheelFrontL', 1.45, 0.92],
    ['WheelFrontR', 1.45, -0.92],
    ['WheelRearL', -1.45, 0.92],
    ['WheelRearR', -1.45, -0.92],
  ]
  for (const [name, x, z] of positions) {
    const w = new THREE.Group()
    w.name = name
    w.position.set(x, 0.36, z)
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 32), tyre)
    t.rotation.x = Math.PI / 2
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.27, 6), rim)
    r.rotation.x = Math.PI / 2
    w.add(t, r)
    car.add(w)
  }

  return prepareCar(car, sampleCount)
}

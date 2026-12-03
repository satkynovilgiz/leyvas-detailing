import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, useGLTF } from '@react-three/drei'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import gsap from 'gsap'
import { MODEL_PATH, MODEL_PATH_MOBILE } from './modelConfig'
import { prepareCar, type PreparedCar } from './prepareCar'
import { buildPlaceholderCar } from './placeholderCar'
import { paintUniforms, wheelUniforms } from './paintShader'
import { fx, sceneState, subscribe } from './store'
import { INTRO } from './timeline'
import { WaterFx } from './WaterFx'
import { CarLights } from './CarLights'
import { Warmup } from './Warmup'

let ktx2: KTX2Loader | null = null
function getKTX2(gl: THREE.WebGLRenderer) {
  if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl)
  return ktx2
}

interface Props {
  quality: 'high' | 'low'
}

function GltfCar({ quality }: Props) {
  const gl = useThree((s) => s.gl)
  // extendLoader types come from three-stdlib; three's KTX2Loader is API-compatible
  const gltf = useGLTF(quality === 'high' ? MODEL_PATH : MODEL_PATH_MOBILE, false, true, (loader) =>
    loader.setKTX2Loader(getKTX2(gl) as unknown as Parameters<typeof loader.setKTX2Loader>[0]),
  )
  const prepared = useMemo(
    () => (performance.mark('scene:prepare'), prepareCar(gltf.scene, quality === 'high' ? 5000 : 1600, quality === 'low')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gltf.scene],
  )
  return <CarRig prepared={prepared} quality={quality} />
}

function PlaceholderCar({ quality }: Props) {
  const prepared = useMemo(() => buildPlaceholderCar(quality === 'high' ? 4000 : 1400), [quality])
  return <CarRig prepared={prepared} quality={quality} />
}

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn(`[Leyva's] Could not load ${MODEL_PATH}, showing placeholder car.`, err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

const enginePos = new THREE.Vector3()
const carFwd = new THREE.Vector3()
const camRight = new THREE.Vector3()

export function Car(props: Props) {
  return (
    <ModelBoundary fallback={<PlaceholderCar {...props} />}>
      <Suspense fallback={null}>
        <GltfCar {...props} />
      </Suspense>
    </ModelBoundary>
  )
}

/** Shared motion for real + placeholder cars: roll-in, wheel spin, turntable. */
function CarRig({ prepared, quality }: { prepared: PreparedCar; quality: 'high' | 'low' }) {
  const group = useRef<THREE.Group>(null!)
  const lastX = useRef(INTRO.startX)
  const spinAngle = useRef(0)

  // hand every material the env map before the first compile (Warmup), so
  // assigning it later doesn't trigger a recompile mid-scroll
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const env = scene.environment
    if (!env) return
    for (const m of prepared.allMats) {
      if (m.envMap !== env) {
        m.envMap = env
        m.needsUpdate = true
      }
    }
  }, [scene, prepared])

  // arrival intro once the loader has revealed the scene
  useEffect(() => {
    if (sceneState.reducedMotion) {
      fx.headlights = 1
      fx.carX = 0
      lastX.current = 0
      return
    }
    fx.headlights = 0
    fx.carX = INTRO.startX
    let tl: gsap.core.Timeline | null = null
    const start = () => {
      if (tl || !sceneState.revealed) return
      tl = gsap
        .timeline()
        .to(fx, { headlights: 1, duration: INTRO.headlightsDuration, ease: 'power2.out' }, INTRO.headlightsDelay)
        .to(fx, { carX: 0, duration: INTRO.driveDuration, ease: 'power3.out' }, INTRO.driveDelay)
    }
    start()
    const unsub = subscribe(start)
    return () => {
      unsub()
      tl?.kill()
    }
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const g = group.current

    // own env map per material → envMapIntensity is respected (see Studio.tsx)
    const env = state.scene.environment
    if (env && prepared.allMats[0]?.envMap !== env) {
      for (const m of prepared.allMats) {
        m.envMap = env
        m.needsUpdate = true
      }
    }

    // turntable in the finale; blends back to 0 when scrolling up
    spinAngle.current = (spinAngle.current + fx.spin * dt * 0.22) % (Math.PI * 2)
    const w = Math.min(1, fx.spin * 4)
    let a = spinAngle.current
    if (a > Math.PI) a -= Math.PI * 2
    g.rotation.y = a * w
    if (w < 0.001) spinAngle.current = 0

    g.position.x = fx.carX
    g.updateMatrixWorld()
    paintUniforms.uCarWorld.value.copy(g.matrixWorld)
    paintUniforms.uCarInv.value.copy(g.matrixWorld).invert()
    paintUniforms.uTime.value = state.clock.elapsedTime

    // wheels: roll with the car's travel + extra spin in the wheel chapter
    const dx = fx.carX - lastX.current
    lastX.current = fx.carX
    for (const wh of prepared.wheels) {
      wh.pivot.rotation[wh.axis] += wh.sign * (dx / wh.radius)
      wh.pivot.rotation[wh.axis] += wh.sign * fx.wheelSpin * dt * 9
    }

    // lights on the body
    const head = fx.headlights
    for (const m of prepared.headlightMats) m.emissiveIntensity = head * 2.2
    for (const m of prepared.taillightMats) m.emissiveIntensity = head * 2.2
    for (const m of prepared.cabinMats) m.emissiveIntensity = fx.cabin * 0.12

    // paint + wheel uniforms
    const halfL = prepared.size.x / 2 + 0.35
    paintUniforms.uDirt.value = fx.dirt
    paintUniforms.uSweepX.value = THREE.MathUtils.lerp(halfL, -halfL, fx.sweep)
    paintUniforms.uWet.value = fx.wet
    paintUniforms.uBand.value = fx.band
    wheelUniforms.uWheelDirt.value = fx.wheelDirt

    // engine audio follows the camera's orbit: pan + distance from the engine bay
    enginePos.set(prepared.size.x * 0.3, 0.6, 0).applyMatrix4(g.matrixWorld)
    const dist = enginePos.distanceTo(state.camera.position)
    enginePos.applyMatrix4(state.camera.matrixWorldInverse)
    // mostly: which way the nose points on screen as the camera orbits; plus position
    carFwd.set(1, 0, 0).transformDirection(g.matrixWorld)
    camRight.set(1, 0, 0).transformDirection(state.camera.matrixWorld)
    const facing = carFwd.dot(camRight)
    const offset = enginePos.x / Math.max(1, Math.abs(enginePos.z))
    sceneState.enginePan = THREE.MathUtils.clamp(facing * 0.45 + offset * 0.5, -1, 1) * 0.85
    sceneState.engineGain = THREE.MathUtils.clamp(5 / dist, 0.35, 1)
  })

  return (
    <group ref={group}>
      <primitive object={prepared.root} />
      <ContactShadows
        position={[0, 0.006, 0]}
        scale={[prepared.size.x * 1.6, prepared.size.z * 1.8]}
        resolution={512}
        blur={2.8}
        far={1.2}
        opacity={0.92}
        color="#000000"
        frames={1}
      />
      <WaterFx prepared={prepared} quality={quality} />
      <CarLights prepared={prepared} quality={quality} />
      <Warmup />
    </group>
  )
}

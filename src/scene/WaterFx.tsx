import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { PreparedCar } from './prepareCar'
import { fx, sceneState } from './store'

/**
 * GPU water: every particle's motion is computed in the vertex shader from
 * time + per-particle seeds, so the CPU cost is a few uniform writes.
 *  - spray: arcs from two moving nozzles to points sampled on the paint, then splashes
 *  - foam:  soft white blobs that grow on the body during the wash, then rinse away
 */

const sprayVert = /* glsl */ `
attribute vec3 aTarget;
attribute vec3 aNrm;
attribute vec4 aSeed;
uniform float uTime;
uniform float uSpray;
uniform float uScale;
uniform vec3 uNozA;
uniform vec3 uNozB;
varying float vAlpha;
void main() {
  float speed = 0.55 + aSeed.x * 0.5;
  float life = fract(uTime * speed + aSeed.y);
  vec3 noz = aSeed.z > 0.5 ? uNozA : uNozB;
  float near = 1.0 - smoothstep(0.45, 1.0, abs(aTarget.x - noz.x));
  vec3 jit = (vec3(fract(aSeed.w * 13.1), fract(aSeed.w * 71.7), fract(aSeed.w * 37.3)) - 0.5);
  vec3 p;
  float flight = 0.78;
  if (life < flight) {
    float k = life / flight;
    p = mix(noz + jit * 0.08, aTarget, k);
    p.y += sin(k * 3.14159) * 0.16;
  } else {
    float k = (life - flight) / (1.0 - flight);
    p = aTarget + normalize(aNrm + jit * 1.6) * k * 0.32;
    p.y -= k * k * 0.2;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uScale * (0.008 + aSeed.x * 0.016) / -mv.z;
  vAlpha = uSpray * near * smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.86, 1.0, life));
}
`

const sprayFrag = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vec3(0.72, 0.88, 1.0) * 1.8, a);
}
`

const foamVert = /* glsl */ `
attribute vec3 aNrm;
attribute vec4 aSeed;
uniform float uFoam;
uniform float uScale;
uniform float uTime;
varying float vShow;
varying float vShade;
void main() {
  float show = smoothstep(aSeed.x, aSeed.x + 0.2, uFoam * 1.2);
  vec3 p = position + aNrm * (0.015 + 0.02 * show);
  // foam slowly slides down the sides
  p.y -= (1.0 - aNrm.y) * fract(uTime * 0.02 + aSeed.y) * 0.04 * show;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uScale * (0.022 + aSeed.y * 0.03) * show / -mv.z;
  vShow = show;
  vShade = 0.75 + aSeed.z * 0.25;
}
`

const foamFrag = /* glsl */ `
varying float vShow;
varying float vShade;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.15, d) * vShow * 0.55;
  if (a < 0.02) discard;
  float rim = smoothstep(0.2, 0.45, d);
  vec3 col = mix(vec3(0.97, 0.98, 1.0), vec3(0.78, 0.86, 0.95), rim) * vShade;
  gl_FragColor = vec4(col, a);
}
`

const WARM = { warm: true }

export function WaterFx({ prepared, quality }: { prepared: PreparedCar; quality: 'high' | 'low' }) {
  const { count, positions, normals } = prepared.samples
  const size = useThree((s) => s.size)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const dpr = useThree((s) => s.viewport.dpr)

  const sprayRef = useRef<THREE.Points>(null!)
  const foamRef = useRef<THREE.Points>(null!)

  const { sprayGeo, foamGeo, sprayMat, foamMat } = useMemo(() => {
    const sprayN = quality === 'high' ? 6000 : 800
    const sGeo = new THREE.BufferGeometry()
    const target = new Float32Array(sprayN * 3)
    const nrm = new Float32Array(sprayN * 3)
    const seed = new Float32Array(sprayN * 4)
    for (let i = 0; i < sprayN; i++) {
      const j = count ? Math.floor(Math.random() * count) : 0
      target.set(positions.subarray(j * 3, j * 3 + 3), i * 3)
      nrm.set(normals.subarray(j * 3, j * 3 + 3), i * 3)
      seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(target.slice(), 3))
    sGeo.setAttribute('aTarget', new THREE.BufferAttribute(target, 3))
    sGeo.setAttribute('aNrm', new THREE.BufferAttribute(nrm, 3))
    sGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))

    const foamN = quality === 'high' ? 14000 : 1500
    const fGeo = new THREE.BufferGeometry()
    const fp = new Float32Array(foamN * 3)
    const fn = new Float32Array(foamN * 3)
    const fs = new Float32Array(foamN * 4)
    const t = new THREE.Vector3()
    const n = new THREE.Vector3()
    const tmp = new THREE.Vector3()
    for (let i = 0; i < foamN; i++) {
      // clusters: several blobs around one sample point, on its tangent plane
      const j = count ? Math.floor(i / 6) % count : 0
      n.fromArray(normals, j * 3)
      t.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(n).normalize()
      tmp.fromArray(positions, j * 3).addScaledVector(t, Math.random() * 0.05)
      fp.set([tmp.x, tmp.y, tmp.z], i * 3)
      fn.set([n.x, n.y, n.z], i * 3)
      // foam appears from the top down: seed.x ~ appearance order
      const order = THREE.MathUtils.clamp(1 - tmp.y / 1.4 + (Math.random() - 0.5) * 0.4, 0, 0.95)
      fs.set([order, Math.random(), Math.random(), Math.random()], i * 4)
    }
    fGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3))
    fGeo.setAttribute('aNrm', new THREE.BufferAttribute(fn, 3))
    fGeo.setAttribute('aSeed', new THREE.BufferAttribute(fs, 4))

    const common = { uTime: { value: 0 }, uScale: { value: 1 } }
    const sMat = new THREE.ShaderMaterial({
      vertexShader: sprayVert,
      fragmentShader: sprayFrag,
      uniforms: {
        ...THREE.UniformsUtils.clone(common),
        uSpray: { value: 0 },
        uNozA: { value: new THREE.Vector3() },
        uNozB: { value: new THREE.Vector3() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const fMat = new THREE.ShaderMaterial({
      vertexShader: foamVert,
      fragmentShader: foamFrag,
      uniforms: { ...THREE.UniformsUtils.clone(common), uFoam: { value: 0 } },
      transparent: true,
      depthWrite: false,
    })
    return { sprayGeo: sGeo, foamGeo: fGeo, sprayMat: sMat, foamMat: fMat }
  }, [count, positions, normals, quality])

  useFrame((state) => {
    const time = state.clock.elapsedTime
    // pixels per world unit at distance 1
    const scale = (size.height * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
    const showSpray = fx.water > 0.001 || sceneState.warming
    const showFoam = fx.foam > 0.001 || sceneState.warming
    sprayRef.current.visible = showSpray
    foamRef.current.visible = showFoam
    if (showSpray) {
      const u = sprayMat.uniforms
      u.uTime.value = time
      u.uScale.value = scale
      u.uSpray.value = fx.water
      u.uNozA.value.set(Math.sin(time * 0.7) * 1.9, 1.85, 2.5)
      u.uNozB.value.set(Math.cos(time * 0.55) * 1.9, 2.4, 0.9)
    }
    if (showFoam) {
      const u = foamMat.uniforms
      u.uTime.value = time
      u.uScale.value = scale
      u.uFoam.value = fx.foam
    }
  })

  return (
    <>
      <points ref={foamRef} userData={WARM} geometry={foamGeo} material={foamMat} frustumCulled={false} renderOrder={2} />
      <points ref={sprayRef} userData={WARM} geometry={sprayGeo} material={sprayMat} frustumCulled={false} renderOrder={3} />
    </>
  )
}

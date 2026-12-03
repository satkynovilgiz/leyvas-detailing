import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import type { PreparedCar } from "./prepareCar";
import { fx, sceneState } from "./store";

RectAreaLightUniformsLib.init();

const ACCENT = new THREE.Color("#3BA7FF");

const glowVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const glowFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
varying vec2 vUv;
void main(){
  vec2 p = (vUv - 0.5) * 2.0;
  float d = length(p * vec2(1.0, 1.0));
  float a = pow(clamp(1.0 - d, 0.0, 1.0), 1.6) * uStrength * 0.9;
  gl_FragColor = vec4(uColor * a, a);
}
`;

const WARM = { warm: true };

export function CarLights({
  prepared,
  quality = "high",
}: {
  prepared: PreparedCar;
  quality?: "high" | "low";
}) {
  const head = prepared.headlight;
  const halfL = prepared.size.x / 2 + 0.35;

  // front wheel on the +Z (camera) side
  const wheel = useMemo(() => {
    const sorted = [...prepared.wheels].sort(
      (a, b) => b.center.x + b.center.z - (a.center.x + a.center.z),
    );
    return sorted[0]?.center ?? new THREE.Vector3(1.45, 0.36, 0.9);
  }, [prepared]);

  const headSpot = useRef<THREE.SpotLight>(null!);
  const headTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(head.x + 8, 0, 0);
    return o;
  }, [head]);

  const arch = useRef<THREE.Group>(null!);
  const archMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.2, 3.6, 4.2),
        toneMapped: false,
        transparent: true,
      }),
    [],
  );
  const rectTop = useRef<THREE.RectAreaLight>(null!);

  const rimSpot = useRef<THREE.SpotLight>(null!);
  const rimTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.copy(wheel);
    return o;
  }, [wheel]);

  const cabin = useRef<THREE.PointLight>(null!);
  const under = useRef<THREE.PointLight>(null!);
  const glowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: glowVert,
        fragmentShader: glowFrag,
        uniforms: {
          uColor: { value: ACCENT.clone().multiplyScalar(1.6) },
          uStrength: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  const glow = useRef<THREE.Mesh>(null!);

  const archH = prepared.size.y + 0.55;
  const archW = prepared.size.z + 1.1;

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    headSpot.current.intensity = fx.headlights * 70;

    // ── shine light arch ─────────────────────────────────────────
    const band = fx.band;
    arch.current.visible = band > 0.005 || sceneState.warming;
    arch.current.position.x = THREE.MathUtils.lerp(halfL, -halfL, fx.sweep);
    archMat.opacity = band;
    if (rectTop.current) {
      rectTop.current.position.x = arch.current.position.x;
      rectTop.current.intensity = band * 30;
    }

    // ── wheel glint: light orbits a little so highlights travel over the rim
    rimSpot.current.intensity = fx.rimLight * (55 + Math.sin(t * 3.1) * 15);
    rimSpot.current.position.set(
      wheel.x + 0.9 + Math.sin(t * 0.9) * 0.5,
      wheel.y + 0.9,
      wheel.z + 1.4 + Math.cos(t * 0.9) * 0.3,
    );

    // ── cabin
    cabin.current.intensity = fx.cabin * 16;

    // ── underglow pulse
    const pulse = 0.78 + 0.22 * Math.sin(t * 2.2);
    glowMat.uniforms.uStrength.value = fx.underglow * pulse;
    glow.current.visible = fx.underglow > 0.005 || sceneState.warming;
    under.current.intensity = fx.underglow * pulse * 4;
  });

  return (
    <>
      {/* headlights */}
      <primitive object={headTarget} />
      <spotLight
        ref={headSpot}
        position={[head.x + 0.45, head.y, 0]}
        target={headTarget}
        angle={0.6}
        penumbra={0.9}
        distance={16}
        decay={1.4}
        color="#e6f3ff"
        intensity={0}
      />

      {/* scanning light arch for the shine */}
      {/* The area light is only in the scene while the arch is visible (it is
          expensive per pixel). Warmup compiles the scene both with and without
          it, so toggling just switches between cached shader programs. */}
      <group ref={arch} visible={false} userData={WARM}>
        {quality === 'high' && (
          <rectAreaLight
            ref={rectTop}
            position={[0, archH - 0.05, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            width={0.18}
            height={archW}
            color="#dcefff"
            intensity={0}
          />
        )}
        <mesh position={[0, archH, 0]} material={archMat}>
          <boxGeometry args={[0.05, 0.035, archW]} />
        </mesh>
        <mesh position={[0, archH / 2, archW / 2]} material={archMat}>
          <boxGeometry args={[0.05, archH, 0.035]} />
        </mesh>
        <mesh position={[0, archH / 2, -archW / 2]} material={archMat}>
          <boxGeometry args={[0.05, archH, 0.035]} />
        </mesh>
      </group>

      {/* wheel rim glint */}
      <primitive object={rimTarget} />
      <spotLight
        ref={rimSpot}
        target={rimTarget}
        angle={0.35}
        penumbra={0.6}
        distance={5}
        decay={1.5}
        color="#bfe4ff"
        intensity={0}
      />

      {/* warm cabin */}
      <pointLight
        ref={cabin}
        position={[-0.15, prepared.size.y * 0.72, 0]}
        distance={2.8}
        decay={1.6}
        color="#ffb067"
        intensity={0}
      />

      {/* underglow */}
      <mesh
        ref={glow}
        userData={WARM}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        material={glowMat}
        visible={false}
        renderOrder={1}
      >
        <planeGeometry args={[prepared.size.x * 1.9, prepared.size.z * 2.4]} />
      </mesh>
      <pointLight
        ref={under}
        position={[0, 0.3, 0]}
        distance={3}
        decay={2}
        color={ACCENT}
        intensity={0}
      />
    </>
  );
}

import { useLayoutEffect, useRef } from 'react'
import type { Mesh, MeshStandardMaterial } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'

/** Dark studio: glossy floor, overhead light strips, studio HDRI + light formers. */
export function Studio({ quality, reflector }: { quality: 'high' | 'low'; reflector: boolean }) {
  const floor = useRef<Mesh>(null!)
  // mobile tier uses a 256px HDRI (128 KB); light formers add the crisp strips
  const k = quality === 'high' ? 1 : 1.4
  // scene.environmentIntensity overrides envMapIntensity unless the material has
  // its own envMap, so hand the floor the env texture to keep its reflection dim
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const m = floor.current.material as MeshStandardMaterial
    if (scene.environment && m.envMap !== scene.environment) {
      m.envMap = scene.environment
      m.needsUpdate = true
    }
  }, [scene])
  useFrame(({ scene }) => {
    const m = floor.current.material as MeshStandardMaterial
    if (scene.environment && m.envMap !== scene.environment) {
      m.envMap = scene.environment
      m.needsUpdate = true
    }
  })
  return (
    <>
      <color attach="background" args={['#0B0B0C']} />
      <fog attach="fog" args={['#0B0B0C', 10, 30]} />

      {/* Environment = what the paint reflects. HDRI on desktop; light formers draw
          the long light-strip reflections. Rendered once (frames=1). */}
      <Environment
        files={quality === 'high' ? '/hdri/studio_small_03_1k.hdr' : '/hdri/studio_small_03_256.hdr'}
        resolution={quality === 'high' ? 512 : 256}
        environmentIntensity={quality === 'high' ? 0.6 : 0.75}
        frames={1}
      >
        {/* overhead strips */}
        <Lightformer form="rect" intensity={4 * k} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 0.5, 1]} />
        <Lightformer form="rect" intensity={2.5 * k} position={[0, 6, -2.4]} rotation-x={Math.PI / 2} scale={[14, 0.35, 1]} />
        <Lightformer form="rect" intensity={2.5 * k} position={[0, 6, 2.4]} rotation-x={Math.PI / 2} scale={[14, 0.35, 1]} />
        {/* side softboxes */}
        <Lightformer form="rect" intensity={1.2 * k} position={[-9, 1.6, 0]} rotation-y={Math.PI / 2} scale={[12, 0.35, 1]} />
        <Lightformer form="rect" intensity={0.7 * k} position={[9, 1.6, 0]} rotation-y={-Math.PI / 2} scale={[12, 0.3, 1]} />
        <Lightformer form="rect" intensity={1 * k} position={[0, 1.4, 9]} rotation-y={Math.PI} scale={[12, 0.3, 1]} />
        {/* faint accent rim */}
        <Lightformer form="ring" color="#3BA7FF" intensity={1.2 * k} position={[0, 3, -9]} scale={4} />
      </Environment>

      {/* one real area light for a crisp light-strip highlight along the clearcoat (desktop only) */}
      {quality === 'high' && (
        <rectAreaLight position={[0, 4.2, 0]} rotation={[-Math.PI / 2, 0, 0]} width={8} height={0.6} intensity={7} color="#ffffff" />
      )}
      {/* visible light strips (show up in the floor reflection) */}
      {[0, 2.6, -2.6].map((z) => (
        <mesh key={z} position={[0, 4.3, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, z === 0 ? 0.6 : 0.35]} />
          <meshBasicMaterial color={[1.6, 1.7, 1.8]} toneMapped={false} />
        </mesh>
      ))}

      <ambientLight intensity={0.05} />

      {/* floor */}
      <mesh ref={floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        {reflector ? (
          <MeshReflectorMaterial
            resolution={quality === 'high' ? 1024 : 512}
            blur={[300, 60]}
            mixBlur={1}
            mixStrength={14}
            mixContrast={1}
            roughness={0.3}
            depthScale={1.1}
            minDepthThreshold={0.35}
            maxDepthThreshold={1.4}
            color="#050506"
            metalness={0.92}
            mirror={0.75}
            envMapIntensity={0.06}
          />
        ) : (
          <meshStandardMaterial color="#050506" roughness={0.35} metalness={0.9} envMapIntensity={0.05} />
        )}
      </mesh>
    </>
  )
}

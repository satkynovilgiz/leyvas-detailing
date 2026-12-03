import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { Vector2 } from 'three'

const CA_OFFSET = new Vector2(0.0006, 0.0004)

/**
 * `minimal`: the one-way "effects off" step for slow devices. The composer stays
 * mounted (only its cheap vignette pass remains): removing the composer would
 * switch every material from render-target to screen output and recompile them
 * all at once (a 300–700 ms freeze).
 */
export function Effects({ quality, minimal = false }: { quality: 'high' | 'low'; minimal?: boolean }) {
  if (minimal) {
    return (
      <EffectComposer multisampling={quality === 'high' ? 4 : 0}>
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    )
  }
  if (quality === 'low') {
    return (
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.9} luminanceSmoothing={0.2} radius={0.7} />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    )
  }
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.25} radius={0.75} />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={CA_OFFSET}
        radialModulation
        modulationOffset={0.35}
      />
      <Vignette offset={0.28} darkness={0.75} />
    </EffectComposer>
  )
}

/**
 * Shader patches injected into the model's own MeshPhysicalMaterials via
 * onBeforeCompile, so the original PBR paint (clearcoat, env reflections)
 * is kept and these effects are layered on top:
 *
 *  - dust:  dull, dusty paint (roughness up, clearcoat off, dust tint)
 *  - sweep: a line moving along the car (front → rear); behind it the paint
 *           is clean and glossy (roughness ~0.6 → low, clearcoat 0 → 1)
 *  - band:  glowing light band at the sweep line (bloom picks it up)
 *  - beads: water droplets that bead on flat panels and slide down the sides
 *  - wheel: brake dust on the rims that fades away
 */
import * as THREE from 'three'

export const paintUniforms = {
  uDirt: { value: 0.55 },
  uSweepX: { value: 10 },
  uWet: { value: 0 },
  uBand: { value: 0 },
  uTime: { value: 0 },
  uDustColor: { value: new THREE.Color('#6b6358') },
  uCarWorld: { value: new THREE.Matrix4() },
  uCarInv: { value: new THREE.Matrix4() },
}

export const wheelUniforms = {
  uWheelDirt: { value: 1 },
  uBrakeDust: { value: new THREE.Color('#3b322b') },
}

const NOISE = /* glsl */ `
float lbHash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float lbNoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(lbHash(i), lbHash(i+vec3(1,0,0)), f.x),
                 mix(lbHash(i+vec3(0,1,0)), lbHash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(lbHash(i+vec3(0,0,1)), lbHash(i+vec3(1,0,1)), f.x),
                 mix(lbHash(i+vec3(0,1,1)), lbHash(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float lbFbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*lbNoise(p); p *= 2.03; a *= 0.5; } return s; }
`

const PAINT_PARS = /* glsl */ `
uniform float uDirt;
uniform float uSweepX;
uniform float uWet;
uniform float uBand;
uniform float uTime;
uniform vec3 uDustColor;
uniform mat4 uCarWorld;
varying vec3 vCarPos;
varying vec3 vCarNormal;
${NOISE}
float lbHash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// xy = slope of the drop surface, z = drop mask
vec3 lbBeads(vec2 uv, float slide){
  float col = floor(uv.x);
  uv.y += slide * (0.2 + 0.8 * lbHash2(vec2(col, 7.0)));
  vec2 cell = floor(uv);
  vec2 f = fract(uv) - 0.5;
  float h = lbHash2(cell);
  vec2 off = (vec2(lbHash2(cell + 3.1), lbHash2(cell + 5.7)) - 0.5) * 0.6;
  float r = mix(0.06, 0.3, pow(lbHash2(cell + 9.2), 2.0));
  vec2 d = (f - off) / r;
  d.y *= mix(1.0, 0.7, step(0.001, slide));
  float m = step(0.45, h) * (1.0 - smoothstep(0.7, 1.0, length(d)));
  return vec3(d * m, m);
}
`

/** Patch a paint material. `key` keeps program caches separate. */
export function patchPaint(mat: THREE.MeshPhysicalMaterial) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, paintUniforms)

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform mat4 uCarInv;
varying vec3 vCarPos;
varying vec3 vCarNormal;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vec4 lbW = modelMatrix * vec4(transformed, 1.0);
vCarPos = (uCarInv * lbW).xyz;
vCarNormal = normalize(mat3(uCarInv) * mat3(modelMatrix) * objectNormal);`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PAINT_PARS}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float lbClean = smoothstep(uSweepX - 0.22, uSweepX + 0.22, vCarPos.x);
float lbDull = uDirt * (1.0 - lbClean);
float lbN = lbFbm(vCarPos * 11.0);
float lbUp = clamp(vCarNormal.y, 0.0, 1.0);
float lbDust = lbDull * smoothstep(0.2, 0.9, lbN * 0.8 + lbUp * 0.35 + 0.1);
diffuseColor.rgb = mix(diffuseColor.rgb, uDustColor, lbDust * 0.32);

vec3 lbAN = abs(vCarNormal);
vec3 lbBead; vec3 lbTU; vec3 lbTV;
if (lbAN.y > 0.65) {
  lbBead = lbBeads(vCarPos.xz * 26.0, 0.0); lbTU = vec3(1.0,0.0,0.0); lbTV = vec3(0.0,0.0,1.0);
} else if (lbAN.z > lbAN.x) {
  lbBead = lbBeads(vCarPos.xy * 26.0, uTime * 0.6); lbTU = vec3(1.0,0.0,0.0); lbTV = vec3(0.0,1.0,0.0);
} else {
  lbBead = lbBeads(vCarPos.zy * 26.0, uTime * 0.6); lbTU = vec3(0.0,0.0,1.0); lbTV = vec3(0.0,1.0,0.0);
}
float lbWet = uWet * (1.0 - lbClean);
float lbBeadMask = lbBead.z * lbWet;
vec3 lbBO = mat3(viewMatrix) * mat3(uCarWorld) * (lbTU * lbBead.x + lbTV * lbBead.y) * lbWet * 0.85;
diffuseColor.rgb *= 1.0 - lbBeadMask * 0.3;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.6, lbDull);
roughnessFactor = mix(roughnessFactor, 0.03, lbBeadMask);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
normal = normalize(normal + lbBO);`,
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        `#include <clearcoat_normal_fragment_maps>
#ifdef USE_CLEARCOAT
clearcoatNormal = normalize(clearcoatNormal + lbBO);
#endif`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float lbBD = (vCarPos.x - uSweepX) / 0.07;
totalEmissiveRadiance += vec3(0.7, 0.86, 1.0) * uBand * exp(-lbBD * lbBD) * 3.0;`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= (1.0 - lbDull);
material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.6, lbDull);
#endif`,
      )
  }
  mat.customProgramCacheKey = () => 'lb-paint'
  mat.needsUpdate = true
}

/** Patch a rim / brake-disc material with fading brake dust. */
export function patchWheel(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wheelUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLbLocal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLbLocal = position;`)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uWheelDirt;
uniform vec3 uBrakeDust;
varying vec3 vLbLocal;
${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float lbWD = uWheelDirt * smoothstep(0.25, 0.7, lbFbm(vLbLocal * 22.0));
diffuseColor.rgb = mix(diffuseColor.rgb, uBrakeDust, lbWD * 0.85);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.9, lbWD);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.1, lbWD);`,
      )
  }
  mat.customProgramCacheKey = () => 'lb-wheel'
  mat.needsUpdate = true
}

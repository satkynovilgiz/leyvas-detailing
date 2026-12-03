/**
 * Builds the lighter phone / low-end copy of the car:
 *   public/models/car.glb  →  public/models/car-mobile.glb
 *  - simplifies the dense hidden/small parts (tyres, rims, brakes, wipers,
 *    interior, underside). Paint, glass and lights are left untouched: the body
 *    panels are smooth curves and facet visibly when simplified.
 *  - drops the 2048px ambient-occlusion map and the unused iridescence texture
 *    (every remaining texture is ≤1024px); keeps KTX2 + meshopt compression.
 *    The missing AO is compensated in code (prepareCar: lite tier darkens the
 *    tyres, rims and wheel arches).
 *
 *   node scripts/make-mobile-model.mjs [ratio=0.12] [error=0.01]
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, prune, simplifyPrimitive, weld, dedup } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const ratio = +(process.argv[2] ?? 0.12)
const error = +(process.argv[3] ?? 0.01)
/** materials whose meshes are never simplified */
const KEEP = /paint|glass|light|mirror|license/i
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

const doc = await io.read('public/models/car.glb')
for (const m of doc.getRoot().listMaterials()) {
  m.setOcclusionTexture(null)
  const ir = m.getExtension('KHR_materials_iridescence')
  if (ir) ir.setIridescenceThicknessTexture(null)
}
await doc.transform(dedup(), weld())
let before = 0
let after = 0
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const tris = () => (prim.getIndices()?.getCount() ?? prim.getAttribute('POSITION').getCount()) / 3
    before += tris()
    if (!KEEP.test(prim.getMaterial()?.getName() ?? '')) {
      simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio, error, lockBorder: true })
    }
    after += tris()
  }
}
console.log(`triangles ${Math.round(before)} → ${Math.round(after)}`)
await doc.transform(
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
await io.write('public/models/car-mobile.glb', doc)
console.log('wrote public/models/car-mobile.glb')

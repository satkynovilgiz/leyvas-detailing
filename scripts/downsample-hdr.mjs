#!/usr/bin/env node
// Downsample an equirectangular .hdr (box filter) and write a flat RGBE file.
// Usage: node scripts/downsample-hdr.mjs in.hdr out.hdr 256
import { readFileSync, writeFileSync } from 'node:fs'
import * as THREE from 'three'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'

const [, , input, output, widthArg = '256'] = process.argv
const loader = new HDRLoader().setDataType(THREE.FloatType)
const src = readFileSync(input)
const tex = loader.parse(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength))
const { width: W, height: H, data } = tex // RGBA float
const w = Number(widthArg)
const h = Math.round((w * H) / W)
const fx = W / w
const fy = H / h
const out = Buffer.alloc(w * h * 4)
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, n = 0
    for (let yy = Math.floor(y * fy); yy < Math.floor((y + 1) * fy); yy++)
      for (let xx = Math.floor(x * fx); xx < Math.floor((x + 1) * fx); xx++) {
        const i = (yy * W + xx) * 4
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++
      }
    r /= n; g /= n; b /= n
    const m = Math.max(r, g, b)
    const o = (y * w + x) * 4
    if (m < 1e-32) continue
    const e = Math.ceil(Math.log2(m) + 1e-9)
    const s = 256 / Math.pow(2, e)
    out[o] = Math.min(255, Math.floor(r * s))
    out[o + 1] = Math.min(255, Math.floor(g * s))
    out[o + 2] = Math.min(255, Math.floor(b * s))
    out[o + 3] = e + 128
  }
}
// a flat file must not start with the RLE marker bytes (2, 2)
if (out[0] === 2 && out[1] === 2) out[0] = 3
const header = `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`
writeFileSync(output, Buffer.concat([Buffer.from(header, 'ascii'), out]))
console.log(`${W}x${H} → ${w}x${h}, ${(out.length / 1024).toFixed(0)} KB`)

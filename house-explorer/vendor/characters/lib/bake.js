// Generic UV-space texture baker.
// Rasterises every triangle of a geometry into its UV layout, interpolates the
// (object-space) position + normal per texel and asks a "painter" function for
// the colour. Result is a THREE.CanvasTexture that is the model's real albedo
// map — faces, patches, stripes and soft shading are all *baked* into it, so the
// mesh can be exported to GLB and look identical anywhere.
import * as THREE from 'three';

/**
 * @param {THREE.BufferGeometry} geometry  needs position, normal, uv
 * @param {(p:THREE.Vector3, n:THREE.Vector3, uv:THREE.Vector2, out:number[])=>void} painter
 *        writes linear-ish sRGB 0..255 into out[0..2]
 * @param {{width?:number,height?:number,pad?:number,extra?:string}} opts
 *        extra: name of a 1-component vertex attribute, interpolated and passed as painter's 5th arg
 */
export function bakeTexture(geometry, painter, opts = {}) {
  const W = opts.width ?? 1024, H = opts.height ?? 1024, PAD = opts.pad ?? 6;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;
  const filled = new Uint8Array(W * H);

  const pos = geometry.attributes.position, nor = geometry.attributes.normal, uv = geometry.attributes.uv;
  const ex = opts.extra ? geometry.attributes[opts.extra] : null;
  const index = geometry.index;
  const triCount = index ? index.count / 3 : pos.count / 3;
  const P = new THREE.Vector3(), N = new THREE.Vector3(), UV = new THREE.Vector2();
  const out = [0, 0, 0];
  const a = [0, 0, 0];

  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) a[k] = index ? index.getX(t * 3 + k) : t * 3 + k;
    // texel-space coords (v flipped: canvas y goes down, flipY=true on upload)
    const x0 = uv.getX(a[0]) * W, y0 = (1 - uv.getY(a[0])) * H;
    const x1 = uv.getX(a[1]) * W, y1 = (1 - uv.getY(a[1])) * H;
    const x2 = uv.getX(a[2]) * W, y2 = (1 - uv.getY(a[2])) * H;
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-12) continue;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const sx = px + 0.5, sy = py + 0.5;
        let w0 = ((x1 - sx) * (y2 - sy) - (x2 - sx) * (y1 - sy)) / area;
        let w1 = ((x2 - sx) * (y0 - sy) - (x0 - sx) * (y2 - sy)) / area;
        let w2 = 1 - w0 - w1;
        const eps = -0.02; // slight overdraw closes hairline cracks
        if (w0 < eps || w1 < eps || w2 < eps) continue;
        const i = py * W + px;
        if (filled[i]) continue;
        P.set(
          pos.getX(a[0]) * w0 + pos.getX(a[1]) * w1 + pos.getX(a[2]) * w2,
          pos.getY(a[0]) * w0 + pos.getY(a[1]) * w1 + pos.getY(a[2]) * w2,
          pos.getZ(a[0]) * w0 + pos.getZ(a[1]) * w1 + pos.getZ(a[2]) * w2);
        N.set(
          nor.getX(a[0]) * w0 + nor.getX(a[1]) * w1 + nor.getX(a[2]) * w2,
          nor.getY(a[0]) * w0 + nor.getY(a[1]) * w1 + nor.getY(a[2]) * w2,
          nor.getZ(a[0]) * w0 + nor.getZ(a[1]) * w1 + nor.getZ(a[2]) * w2).normalize();
        UV.set(px / W, 1 - py / H);
        const e = ex ? ex.getX(a[0]) * w0 + ex.getX(a[1]) * w1 + ex.getX(a[2]) * w2 : 0;
        painter(P, N, UV, out, e);
        data[i * 4] = out[0]; data[i * 4 + 1] = out[1]; data[i * 4 + 2] = out[2]; data[i * 4 + 3] = 255;
        filled[i] = 1;
      }
    }
  }
  dilate(data, filled, W, H, PAD);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// grow filled texels outwards so mip-mapping/seams never sample empty pixels
function dilate(data, filled, W, H, passes) {
  for (let p = 0; p < passes; p++) {
    const next = filled.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (filled[i]) continue;
      let r = 0, g = 0, b = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!filled[j]) continue;
        r += data[j * 4]; g += data[j * 4 + 1]; b += data[j * 4 + 2]; c++;
      }
      if (c) { data[i * 4] = r / c; data[i * 4 + 1] = g / c; data[i * 4 + 2] = b / c; data[i * 4 + 3] = 255; next[i] = 1; }
    }
    filled.set(next);
  }
}

/** Fix normals across UV seams: average normals of vertices sharing a position. */
export function weldNormals(geometry) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position, nor = geometry.attributes.normal;
  const map = new Map();
  const key = (i) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(i);
  }
  const v = new THREE.Vector3();
  for (const ids of map.values()) {
    if (ids.length < 2) continue;
    v.set(0, 0, 0);
    for (const i of ids) v.x += nor.getX(i), v.y += nor.getY(i), v.z += nor.getZ(i);
    v.normalize();
    for (const i of ids) nor.setXYZ(i, v.x, v.y, v.z);
  }
  nor.needsUpdate = true;
  return geometry;
}

/** Sample an RGBA ImageData with bilinear filtering; u,v in 0..1 (v down). */
export function sampler(imageData) {
  const { width: W, height: H, data } = imageData;
  return (u, v, out) => {
    const x = u * W - 0.5, y = v * H - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    out[0] = out[1] = out[2] = out[3] = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const xx = Math.min(W - 1, Math.max(0, x0 + i)), yy = Math.min(H - 1, Math.max(0, y0 + j));
      const w = (i ? fx : 1 - fx) * (j ? fy : 1 - fy);
      const k = (yy * W + xx) * 4;
      out[0] += data[k] * w; out[1] += data[k + 1] * w; out[2] += data[k + 2] * w; out[3] += data[k + 3] * w;
    }
    return out;
  };
}

// ── small math helpers for painters ──────────────────────────────────────
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export function mixRGB(out, c, t) { out[0] = mix(out[0], c[0], t); out[1] = mix(out[1], c[1], t); out[2] = mix(out[2], c[2], t); }
// IMPORTANT: returns *sRGB* 0..255 (what a canvas texel stores). Do NOT use
// new THREE.Color(h).r — with ColorManagement on that is LINEAR and turns
// orange into red / cream into tan once the texture is decoded as sRGB.
export const hex = (h) => { const c = new THREE.Color(h); const o = {}; c.getRGB(o, THREE.SRGBColorSpace); return [o.r * 255, o.g * 255, o.b * 255].map(Math.round); };
/** distance from point to segment a-b in 2D */
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  const qx = ax + dx * t - px, qy = ay + dy * t - py;
  return [Math.hypot(qx, qy), t];
}
/** cheap value noise for fabric/flock grain */
export function hash3(x, y, z) {
  let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

// Generates the PBR texture set (seamless, CC0 – made here, no downloads):
//   textures/albedo.png  greyscale detail modulator (0.5 = keep the palette colour)
//   textures/normal.png  tangent-space normal (from a height field, Sobel, wrap-around)
//   textures/orm.png     R = ambient occlusion, G = roughness, B = metalness
// Each file is a vertical strip of LAYERS tiles of SIZE x SIZE; layer index == SURF id (parts.js).
// The shader samples them as texture arrays with triplanar mapping, so no UVs are needed.
// usage: node tools/make-textures.mjs   (deterministic)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZE = 512;
// metres covered by one tile, per SURF id – must match TEX_SCALE in parts.js
export const TEX_METRES = [1, 1.0, 0.5, 2.4, 1.2, 2.0, 2.0, 5.0, 1.0, 1.8, 1.2, 0.22, 0.5, 0.45, 0.6, 1.0, 1.2, 2.0];

// ------------------------------------------------------------------ periodic noise
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t) => t * t * (3 - 2 * t);
/** value noise, periodic with integer period px × py over u,v ∈ [0,1) */
function vnoise(u, v, px, py, seed = 0) {
  const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
  const m = (a, p) => ((a % p) + p) % p;
  const a = hash(m(x0, px), m(y0, py), seed), b = hash(m(x0 + 1, px), m(y0, py), seed);
  const c = hash(m(x0, px), m(y0 + 1, py), seed), d = hash(m(x0 + 1, px), m(y0 + 1, py), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(u, v, px, py, oct = 5, seed = 0) {
  let s = 0, amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) { s += amp * vnoise(u, v, px << o, py << o, seed + o * 17); tot += amp; amp *= 0.5; }
  return s / tot;
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const frac = (x) => x - Math.floor(x);
/** distance (in tile units) to nearest grid line of a cell size */
const edgeDist = (x, cell) => { const f = frac(x / cell); return Math.min(f, 1 - f) * cell; };

// ------------------------------------------------------------------ materials: (u,v) -> {h, a, r, m, ao?}
// h: height 0..1 (normals), a: albedo modulator (0.5 neutral), r: roughness, m: metalness
const M = {};
M[0] = () => ({ h: 0.5, a: 0.5, r: 0.8, m: 0 });
M[1] = (u, v) => { // wood, grain along u
  const w = fbm(u, v, 1, 6, 4, 11);
  const rings = Math.sin((v * 22 + w * 1.6 + 0.4 * fbm(u, v, 3, 2, 3, 12)) * Math.PI * 2);
  const fine = fbm(u, v, 8, 128, 3, 13);
  const a = 0.5 * (0.93 + 0.07 * rings + 0.12 * (fine - 0.5) + 0.1 * (fbm(u, v, 2, 4, 3, 14) - 0.5));
  return { h: 0.5 + 0.05 * rings + 0.12 * (fine - 0.5), a, r: 0.58 + 0.1 * (fine - 0.5) - 0.04 * rings, m: 0 };
};
M[2] = (u, v) => { // fabric weave, ~2.6 mm threads
  const N = 128, su = Math.sin(Math.PI * u * N), sv = Math.sin(Math.PI * v * N);
  const over = (Math.floor(u * N) + Math.floor(v * N)) % 2 === 0;
  const thread = over ? Math.abs(su) * 0.7 + 0.3 * Math.abs(sv) : Math.abs(sv) * 0.7 + 0.3 * Math.abs(su);
  const mott = fbm(u, v, 4, 4, 4, 21);
  return { h: 0.35 + 0.5 * thread, a: 0.5 * (0.9 + 0.12 * thread + 0.1 * (mott - 0.5)), r: 0.92, m: 0, ao: 0.82 + 0.18 * thread };
};
M[3] = (u, v) => { // floor planks 0.16 x 1.2 m in a 2.4 m tile (15 rows, 2 planks per row)
  const rows = 15, row = Math.floor(v * rows), off = hash(row, 0, 31) * 0.5;
  const uu = frac(u + off), col = Math.floor(uu * 2), id = row * 2 + col;
  const tone = (hash(id, 1, 32) - 0.5) * 0.22;
  const grain = fbm(frac(uu + hash(id, 2, 33)), frac(v * rows), 3, 1, 4, 34 + (id % 7)) ;
  const streak = Math.sin((frac(v * rows) * 4 + grain * 1.5) * Math.PI * 2);
  const dv = edgeDist(v, 1 / rows) * 2.4, du = edgeDist(uu, 0.5) * 2.4; // metres to joint
  const groove = Math.min(dv, du * 1.0);
  const g = clamp(groove / 0.0035);                 // 3.5 mm bevel
  const a = 0.5 * (1 + tone + 0.06 * streak + 0.1 * (grain - 0.5)) * (0.72 + 0.28 * g);
  return { h: 0.25 + 0.6 * g + 0.015 * streak, a, r: 0.5 + 0.12 * (1 - g) + 0.06 * (grain - 0.5), m: 0, ao: 0.6 + 0.4 * g };
};
const tiles = (u, v, n, joint, tileR, groutR, seed, bevel) => {
  const d = Math.min(edgeDist(u, 1 / n), edgeDist(v, 1 / n)); // tile units
  const id = Math.floor(u * n) * 31 + Math.floor(v * n);
  const g = clamp((d - joint) / bevel);
  const tone = (hash(id, 3, seed) - 0.5) * 0.08, mott = fbm(u, v, 8, 8, 3, seed + 1);
  const a = g > 0 ? 0.5 * (1.02 + tone + 0.06 * (mott - 0.5)) : 0.5 * 0.78;
  return { h: 0.2 + 0.7 * g + 0.04 * mott, a, r: g > 0 ? tileR + 0.06 * (mott - 0.5) : groutR, m: 0, ao: 0.55 + 0.45 * clamp(g * 2) };
};
M[4] = (u, v) => tiles(u, v, 4, 0.0025 / 1.2, 0.22, 0.9, 41, 0.003 / 1.2);     // 0.3 m ceramic tiles, 3 mm grout
M[5] = (u, v) => { const f = fbm(u, v, 8, 8, 6, 51); const s = fbm(u, v, 64, 64, 2, 52); return { h: 0.5 + 0.35 * (f - 0.5) + 0.15 * (s - 0.5), a: 0.5 * (1 + 0.04 * (f - 0.5) + 0.02 * (s - 0.5)), r: 0.9, m: 0 }; };
M[6] = (u, v) => { // concrete: mottling + pores
  const f = fbm(u, v, 6, 6, 6, 61), pore = vnoise(u, v, 160, 160, 62);
  const p = pore > 0.86 ? (pore - 0.86) / 0.14 : 0;
  return { h: 0.5 + 0.25 * (f - 0.5) - 0.5 * p, a: 0.5 * (1 + 0.14 * (f - 0.5) - 0.25 * p), r: 0.86 - 0.08 * (f - 0.5), m: 0, ao: 1 - 0.4 * p };
};
M[7] = (u, v) => { // grass
  const big = fbm(u, v, 3, 3, 4, 71), blade = vnoise(u, v, 200, 200, 72), mid = fbm(u, v, 48, 48, 2, 73);
  return { h: 0.3 + 0.6 * blade * mid, a: 0.5 * (0.92 + 0.12 * big + 0.16 * (blade - 0.5) + 0.1 * (mid - 0.5)), r: 0.96, m: 0, ao: 0.75 + 0.25 * blade };
};
M[8] = (u, v) => { // brushed metal along u
  const b = fbm(u, v, 2, 64, 3, 81), dent = fbm(u, v, 4, 4, 3, 82);
  return { h: 0.5 + 0.12 * (b - 0.5), a: 0.5 * (1 + 0.05 * (b - 0.5)), r: 0.32 + 0.12 * (b - 0.5) + 0.08 * (dent - 0.5), m: 0.85 };
};
M[9] = (u, v) => { // paving: 0.6 m slabs, 6 mm joints, tumbled edges
  const t = tiles(u, v, 3, 0.004 / 1.8, 0.78, 0.95, 91, 0.01 / 1.8);
  const f = fbm(u, v, 12, 12, 4, 92);
  return { ...t, h: t.h + 0.12 * (f - 0.5), a: t.a * (1 + 0.12 * (f - 0.5)) };
};

M[10] = (u, v) => { // travertine (honed): banded beige layers along u, open pits, soft veins
  const warp = fbm(u, v, 2, 3, 4, 101);
  const band = Math.sin((v * 7 + warp * 2.2) * Math.PI * 2) * 0.5 + 0.5;
  const fine = fbm(u, v, 24, 6, 3, 102);
  const pit = vnoise(u, v, 12, 260, 103) * 0.65 + vnoise(u, v, 40, 400, 104) * 0.35, pits = pit > 0.76 ? Math.min(1, (pit - 0.76) / 0.14) : 0; // long thin pores along the bedding
  const vein = Math.pow(1 - Math.abs(Math.sin((v * 13 + warp * 3.1) * Math.PI)), 18);
  return { h: 0.55 - 0.55 * pits + 0.05 * (fine - 0.5), a: 0.5 * (1 + 0.1 * (band - 0.5) + 0.08 * (fine - 0.5) - 0.09 * pits - 0.06 * vein),
    r: 0.52 + 0.3 * pits + 0.05 * (fine - 0.5), m: 0, ao: 1 - 0.45 * pits };
};
M[11] = (u, v) => { // bouclé: dense little yarn loops (cellular bumps) over a soft knit
  const n = 44; let best = 9, best2 = 9;
  const cx = Math.floor(u * n), cy = Math.floor(v * n);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = cx + i, Y = cy + j, Xm = ((X % n) + n) % n, Ym = ((Y % n) + n) % n;
    const px = (X + 0.15 + 0.7 * hash(Xm, Ym, 111)) / n, py = (Y + 0.15 + 0.7 * hash(Xm, Ym, 112)) / n;
    const d = Math.hypot(u - px, v - py) * n;
    if (d < best) { best2 = best; best = d; } else if (d < best2) best2 = d;
  }
  const loop = clamp(1 - best / 0.75), ring = Math.exp(-Math.pow((best - 0.32) / 0.12, 2)); // a loop = bump with a ring
  const mott = fbm(u, v, 6, 6, 3, 113);
  const h = 0.25 + 0.45 * loop + 0.25 * ring;
  return { h, a: 0.5 * (0.84 + 0.2 * h + 0.06 * (mott - 0.5)), r: 0.97, m: 0, ao: 0.55 + 0.45 * clamp(best2 - best + 0.3) };
};
M[12] = (u, v) => { // rice paper over bamboo ribs (lanterns): fine fibres + a rib every 1/20 tile
  const rib = Math.exp(-Math.pow(edgeDist(v, 1 / 20) * 20 / 0.07, 2));
  const fib = fbm(u, v, 40, 12, 3, 121), cloud = fbm(u, v, 4, 4, 4, 122);
  return { h: 0.4 + 0.5 * rib + 0.06 * (fib - 0.5), a: 0.5 * (1.02 - 0.16 * rib + 0.07 * (fib - 0.5) + 0.06 * (cloud - 0.5)), r: 0.9, m: 0 };
};
M[13] = (u, v) => { // leather: pebbled grain (cell creases), slight satin
  const g = fbm(u, v, 30, 30, 3, 131), c = vnoise(u, v, 70, 70, 132);
  const crease = Math.pow(1 - Math.abs(c - 0.5) * 2, 6);
  return { h: 0.5 + 0.2 * (g - 0.5) - 0.25 * crease, a: 0.5 * (1 + 0.08 * (g - 0.5) - 0.12 * crease + 0.06 * (fbm(u, v, 3, 3, 3, 133) - 0.5)), r: 0.42 + 0.12 * crease + 0.06 * (g - 0.5), m: 0, ao: 1 - 0.3 * crease };
};
M[14] = (u, v) => { // jute rug: chunky basket weave
  const N = 36, fu = frac(u * N), fv = frac(v * N), cell = (Math.floor(u * N) + Math.floor(v * N)) % 2 === 0;
  const strand = cell ? Math.sin(Math.PI * fv) : Math.sin(Math.PI * fu);
  const fib = fbm(u, v, 60, 60, 2, 141), tone = fbm(u, v, 5, 5, 3, 142);
  return { h: 0.25 + 0.6 * strand + 0.1 * (fib - 0.5), a: 0.5 * (0.88 + 0.2 * strand + 0.14 * (fib - 0.5) + 0.08 * (tone - 0.5)), r: 0.95, m: 0, ao: 0.6 + 0.4 * strand };
};
M[15] = (u, v) => ({ h: 0.5 + 0.02 * (fbm(u, v, 3, 3, 3, 151) - 0.5), a: 0.5, r: 0.12 + 0.05 * fbm(u, v, 4, 4, 3, 152), m: 1 }); // polished chrome

M[16] = (u, v) => { // térkő: 20 x 10 cm concrete setts in herringbone (12 x 12 units of 10 cm), bevelled, sanded joints
  const n = 12, i = Math.floor(u * n), j = Math.floor(v * n), fu = u * n - i, fv = v * n - j, k = (((i - j) % 4) + 4) % 4, w = (a) => ((a % n) + n) % n;
  const hor = k < 2, bi = k === 1 ? i - 1 : i, bj = k === 2 ? j - 1 : j; // sett origin
  const a = hor ? fu + (k === 1 ? 1 : 0) : fu, b = hor ? fv : fv + (k === 2 ? 1 : 0), L = hor ? 2 : 1, H = hor ? 1 : 2;
  const e = Math.min(a, L - a, b, H - b), edge = sm(clamp((e - 0.025) / 0.05)), id = hash(w(bi), w(bj), 161), g = fbm(u, v, 40, 40, 3, 162);
  return { h: 0.15 + 0.6 * edge + 0.12 * (g - 0.5), a: 0.5 * (0.6 + 0.4 * edge) * (0.88 + 0.2 * id + 0.16 * (g - 0.5)), r: 0.9, m: 0, ao: 0.6 + 0.4 * edge };
};
M[17] = (u, v) => { // asphalt: fine dark binder with light aggregate
  const g = vnoise(u, v, 220, 220, 171), big = fbm(u, v, 3, 3, 4, 172), st = g > 0.72 ? (g - 0.72) / 0.28 : 0;
  return { h: 0.4 + 0.4 * g, a: 0.5 * (0.88 + 0.34 * st + 0.16 * (big - 0.5) + 0.1 * (g - 0.5)), r: 0.95, m: 0, ao: 0.85 + 0.15 * g };
};

// ------------------------------------------------------------------ bake
const LAYERS = 18, N = SIZE;
const alb = Buffer.alloc(N * N * LAYERS), nrm = Buffer.alloc(N * N * LAYERS * 3), orm = Buffer.alloc(N * N * LAYERS * 3);
for (let L = 0; L < LAYERS; L++) {
  const H = new Float32Array(N * N);
  const NORMAL_STRENGTH = [0, 1.0, 0.4, 2, 3, 0.3, 1.2, 1.2, 0.3, 3, 1.6, 1.4, 0.8, 0.9, 1.6, 0.1, 3, 1.6][L];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const s = M[L]((x + 0.5) / N, (y + 0.5) / N);
    const i = y * N + x, o = L * N * N + i;
    H[i] = s.h;
    alb[o] = Math.round(clamp(s.a) * 255);
    orm[o * 3] = Math.round(clamp(s.ao ?? 1) * 255);
    orm[o * 3 + 1] = Math.round(clamp(s.r) * 255);
    orm[o * 3 + 2] = Math.round(clamp(s.m) * 255);
  }
  const at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * NORMAL_STRENGTH, ny = -dy * NORMAL_STRENGTH, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (L * N * N + y * N + x) * 3;
    nrm[o] = Math.round((nx * 0.5 + 0.5) * 255); nrm[o + 1] = Math.round((ny * 0.5 + 0.5) * 255); nrm[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
  }
}

// ------------------------------------------------------------------ minimal PNG writer
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.from(type); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
function png(file, w, h, ch, data) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ch === 1 ? 0 : 2;
  const raw = Buffer.alloc((w * ch + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * ch + 1)] = 1; // Sub filter
    for (let x = 0; x < w * ch; x++) { const v = data[y * w * ch + x], left = x >= ch ? data[y * w * ch + x - ch] : 0; raw[y * (w * ch + 1) + 1 + x] = (v - left) & 255; } }
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
const out = path.join(root, 'textures'); fs.mkdirSync(out, { recursive: true });
png(path.join(out, 'albedo.png'), N, N * LAYERS, 1, alb);
png(path.join(out, 'normal.png'), N, N * LAYERS, 3, nrm);
png(path.join(out, 'orm.png'), N, N * LAYERS, 3, orm);
for (const f of ['albedo', 'normal', 'orm']) console.log(f, (fs.statSync(path.join(out, f + '.png')).size / 1e6).toFixed(2), 'MB');

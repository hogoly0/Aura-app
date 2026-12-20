// textures.js — Procedural Texture + Alpha Mask + Edge Wear + Displacement(normal) maps.
// Generates, at runtime and with zero downloaded assets:
//   * a 4x4 leaf ATLAS (albedo+alpha) with veins, mottling, edge browning, insect holes, variegation
//   * a matching leaf NORMAL atlas (veins embossed) derived from a height pass via Sobel
//   * a tileable BARK albedo + normal map (fissured, displacement-derived)
// Fully-transparent texels are colour-padded so mipmaps never produce dark fringes.
import * as THREE from 'three';
import { RNG, fbm2, noise2, clamp01 } from './core.js';

// Leaf type registry. aspect = width/length of the leaf inside its cell.
// attach = local y (0..1) where the petiole joins the blade (heart-shaped leaves attach inside).
export const LEAF_TYPES = {
  broad:    { cell: 0,  aspect: 0.56, attach: 0.0 },
  laurel:   { cell: 1,  aspect: 0.40, attach: 0.0 },
  fern:     { cell: 2,  aspect: 0.52, attach: 0.0 },
  palm:     { cell: 3,  aspect: 0.62, attach: 0.0 },
  monstera: { cell: 4,  aspect: 0.92, attach: 0.13 },
  fiddle:   { cell: 5,  aspect: 0.74, attach: 0.0 },
  snake:    { cell: 6,  aspect: 0.17, attach: 0.0 },
  pothos:   { cell: 7,  aspect: 0.72, attach: 0.12 },
  ivy:      { cell: 8,  aspect: 0.92, attach: 0.1 },
  needles:  { cell: 9,  aspect: 0.62, attach: 0.0 },
  blossom:  { cell: 10, aspect: 0.92, attach: 0.0 },
  banana:   { cell: 11, aspect: 0.40, attach: 0.0 },
  calathea: { cell: 12, aspect: 0.50, attach: 0.0 },
  blade:    { cell: 13, aspect: 0.10, attach: 0.0 },
  maple:    { cell: 14, aspect: 0.94, attach: 0.1 },
  solid:    { cell: 15, aspect: 0.90, attach: 0.0 },
  // leaf-cluster cards: a whole leafy twig per card => dense canopies with few polygons
  broadSpray:  { cell: 16, aspect: 0.86, attach: 0.0 },
  laurelSpray: { cell: 17, aspect: 0.8, attach: 0.0 },
  mapleSpray:  { cell: 18, aspect: 0.9, attach: 0.0 },
  smallSpray:  { cell: 19, aspect: 0.86, attach: 0.0 },
  ivySpray:    { cell: 20, aspect: 0.9, attach: 0.0 },
  // garden flowers (petals painted pale so instance/vertex colour tints them to any hue)
  lavender:    { cell: 21, aspect: 0.8, attach: 0.0 },
  hydrangea:   { cell: 22, aspect: 0.94, attach: 0.0 },
  rose:        { cell: 23, aspect: 0.9, attach: 0.0 },
  mapleRed:    { cell: 24, aspect: 0.9, attach: 0.0 },   // autumn / Japanese maple palette
  hollySpray:  { cell: 25, aspect: 0.86, attach: 0.0 },  // spiny glossy holly leaves
  scaleSpray:  { cell: 26, aspect: 0.9, attach: 0.0 },   // flat scale foliage: arborvitae, false cypress, juniper
  // flower-only cards (pale petals: the card's vertex colour sets the bloom hue, leaves come from other cards)
  umbel:       { cell: 27, aspect: 0.94, attach: 0.0 },  // agapanthus head
  tinyFlowers: { cell: 28, aspect: 0.94, attach: 0.0 },  // alyssum, abelia, spirea, viburnum, loropetalum, hawthorn
  starCluster: { cell: 29, aspect: 0.94, attach: 0.0 },  // pentas, verbena
  trumpet:     { cell: 30, aspect: 0.94, attach: 0.0 },  // petunia
  vinca:       { cell: 31, aspect: 0.94, attach: 0.0 },  // vinca, begonia-like flat flowers
  dianthus:    { cell: 32, aspect: 0.94, attach: 0.0 },  // fringed pinks
  salvia:      { cell: 33, aspect: 0.8, attach: 0.0 },   // spikes
  bloom:       { cell: 34, aspect: 0.94, attach: 0.0 },  // camellia, gardenia, azalea
  fanPalm:     { cell: 35, aspect: 0.98, attach: 0.05 }, // palmetto fan leaf
};
const GRID = 6, PAD = 0.03;

/** Map leaf-local coords (lx in [-aspect/2, aspect/2], ly in [0,1]) to atlas UV (flipY=false). */
export function leafUV(type, lx, ly) {
  const t = LEAF_TYPES[type];
  const col = t.cell % GRID, row = Math.floor(t.cell / GRID);
  const cell = 1 / GRID, s = cell * (1 - 2 * PAD);
  return [col * cell + cell / 2 + lx * s, row * cell + cell - cell * PAD - ly * s];
}

// ------------------------------------------------------------------ drawing helpers
// HUE: when set, greens are remapped to another hue (used to paint red/autumn variants of a painter)
let HUE = null;
const css = (h, s, l, a = 1) => { if (HUE !== null && h > 0.12 && h < 0.5) { h = HUE + (h - 0.27) * 0.4; s = Math.max(s, 0.7); l = l * 0.95; } return _css(h, s, l, a); };
const _css = (h, s, l, a = 1) => `hsla(${(h * 360).toFixed(1)},${(s * 100).toFixed(1)}%,${(l * 100).toFixed(1)}%,${a})`;
const smoothT = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gray = (v, a = 1) => { const c = Math.round(clamp01(v) * 255); return `rgba(${c},${c},${c},${a})`; };

function outlinePath(wfn, aspect, n = 90, wob = 0, rng = null, serr = 0, teeth = 0) {
  const p = new Path2D();
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let w = wfn(t) * aspect / 2;
    if (serr) w *= 1 - serr * Math.pow(Math.abs(Math.sin(t * teeth * Math.PI)), 3);
    if (wob && rng) w *= 1 + wob * (noise2(t * 7, 0.3, 11) - 0.5);
    pts.push([w, t]);
  }
  p.moveTo(0, 0);
  for (const [x, y] of pts) p.lineTo(x, y);
  for (let i = pts.length - 1; i >= 0; i--) p.lineTo(-pts[i][0] * 0.985, pts[i][1]);
  p.closePath();
  return p;
}

function heartPath(a, sharp = 1) {
  const p = new Path2D();
  p.moveTo(0, 0.13);
  p.bezierCurveTo(a * 0.25, 0.0, a * 0.95, -0.02, a * 1.0, 0.3);
  p.bezierCurveTo(a * 1.02, 0.58, a * 0.5 * sharp, 0.84, 0, 1.0);
  p.bezierCurveTo(-a * 0.5 * sharp, 0.84, -a * 1.02, 0.58, -a, 0.3);
  p.bezierCurveTo(-a * 0.95, -0.02, -a * 0.25, 0.0, 0, 0.13);
  p.closePath();
  return p;
}

function polarPath(cx, cy, rfn, n = 200) {
  const p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const r = rfn(th);
    const x = cx + Math.sin(th) * r, y = cy - Math.cos(th) * r; // th=0 points down (petiole)
    i ? p.lineTo(x, y) : p.moveTo(x, y);
  }
  p.closePath();
  return p;
}

// Base fill + mottling + midrib light, clipped to leaf.
function fillLeaf(ctx, path, m, rng, base, opt = {}) {
  ctx.save(); ctx.clip(path);
  if (m === 'h') { ctx.fillStyle = gray(0.5); ctx.fillRect(-1, -0.2, 2, 1.4); ctx.restore(); return; }
  const [h, s, l] = base;
  const g = ctx.createLinearGradient(0, 0, 0, 1);
  g.addColorStop(0, css(h - 0.02, s * 0.9, l * 1.12));
  g.addColorStop(0.5, css(h, s, l));
  g.addColorStop(1, css(h + 0.01, s * 1.05, l * (opt.tipLight ?? 1.08)));
  ctx.fillStyle = g; ctx.fillRect(-1, -0.2, 2, 1.4);
  // lighter along midrib, darker toward margins (fake thickness/curvature)
  const gx = ctx.createLinearGradient(-0.5, 0, 0.5, 0);
  gx.addColorStop(0, css(h, s, l * 0.7, 0.45)); gx.addColorStop(0.5, css(h - 0.02, s, l * 1.25, 0.25)); gx.addColorStop(1, css(h, s, l * 0.7, 0.45));
  ctx.fillStyle = gx; ctx.fillRect(-1, -0.2, 2, 1.4);
  // mottling (procedural noise blotches)
  for (let i = 0; i < (opt.mottle ?? 160); i++) {
    const x = rng.float(-0.5, 0.5), y = rng.float(0, 1), r = rng.float(0.006, 0.04);
    ctx.fillStyle = css(h + rng.float(-0.03, 0.03), s, l * rng.float(0.8, 1.25), 0.12);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * rng.float(0.5, 1.5), rng.float(0, 3), 0, 7); ctx.fill();
  }
  ctx.restore();
}

// Edge wear: browned / yellowed rim + necrotic spots near margin.
function edgeWear(ctx, path, m, rng, amt = 1, hue = 0.1, ws = 1) {
  if (m === 'h' || amt <= 0) return;
  ctx.save(); ctx.clip(path);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = css(hue + 0.03, 0.55, 0.42, 0.35 * amt); ctx.lineWidth = 0.045 * ws; ctx.stroke(path);
  ctx.strokeStyle = css(hue, 0.6, 0.28, 0.75 * amt); ctx.lineWidth = 0.014 * ws; ctx.stroke(path);
  ctx.restore();
}

function holes(ctx, n, rng, aspect, area = [0.15, 0.9]) {
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) {
    const y = rng.float(area[0], area[1]), x = rng.sign() * rng.float(0.05, aspect * 0.4), r = rng.float(0.008, 0.025);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * rng.float(0.6, 1.3), rng.float(0, 3), 0, 7); ctx.fill();
  }
  ctx.restore();
}

function veins(ctx, path, m, opt) {
  const { base, mid = 0.012, lat = 0.005, n = 8, angle = 0.9, curve = 0.15, lw = 0.42, len = 0.6, from = 0.05, to = 0.92, color = null, alpha = 0.55 } = opt;
  ctx.save(); ctx.clip(path); ctx.lineCap = 'round';
  const [h, s, l] = base;
  const vcol = (a) => m === 'h' ? gray(0.85, a) : (color ? css(color[0], color[1], color[2], a) : css(h - 0.03, s * 0.8, Math.min(0.85, l * 1.55), a));
  ctx.strokeStyle = vcol(alpha + 0.2); ctx.lineWidth = mid;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0.01, 0.5, 0, 1); ctx.stroke();
  ctx.lineWidth = lat; ctx.strokeStyle = vcol(alpha);
  for (let i = 0; i < n; i++) {
    const y = from + (to - from) * (i + 0.5) / n;
    for (const sd of [-1, 1]) {
      const dx = Math.sin(angle) * len * sd, dy = Math.cos(angle) * len;
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.quadraticCurveTo(dx * 0.5, y + dy * (0.5 - curve), dx, y + dy); ctx.stroke();
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ leaf painters
// Leaf-cluster: twig with N leaves of 'base' painter; leaves deeper in the card are darkened (fake self-shadow).
function spray(ctx, m, r, a, base, { n = 12, size = 0.3, spread = 1, twigs = 1 } = {}) {
  const p = new Path2D();
  const stems = [];
  for (let t = 0; t < twigs; t++) stems.push({ ang: twigs > 1 ? (t - (twigs - 1) / 2) * 0.5 : 0, len: t === 0 || twigs === 1 ? 0.92 : 0.6 });
  ctx.lineCap = 'round';
  for (const st of stems) {
    ctx.strokeStyle = m === 'h' ? gray(0.65) : css(0.08, 0.3, 0.28); ctx.lineWidth = 0.012;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(st.ang) * st.len, Math.cos(st.ang) * st.len); ctx.stroke();
    const sp = new Path2D(); sp.rect(-0.006, 0, 0.012, 0.3); p.addPath(sp);
  }
  const items = [];
  for (let i = 0; i < n; i++) {
    const st = stems[i % stems.length];
    const t = 0.12 + 0.85 * (i / n), sd = i % 2 ? 1 : -1;
    const bx = Math.sin(st.ang) * st.len * t, by = Math.cos(st.ang) * st.len * t;
    const ang = st.ang + sd * r.float(0.5, 1.15) * spread * (1 - t * 0.45);
    const sc = size * r.float(0.8, 1.15) * (1 - t * 0.3);
    items.push({ bx, by, ang, sc, depth: r.next() });
  }
  items.push({ bx: 0, by: 0.86, ang: r.float(-0.15, 0.15), sc: size * 0.9, depth: 1 });
  items.sort((x, y) => x.depth - y.depth); // back to front
  const bt = LEAF_TYPES[base] || { aspect: 0.5 };
  for (const it of items) {
    // keep inside the card
    const sc = Math.min(it.sc, (a / 2 - Math.abs(it.bx)) / Math.max(0.2, Math.abs(Math.sin(it.ang))) * 0.95, (1 - it.by) / Math.max(0.2, Math.cos(it.ang)) * 0.95);
    if (sc <= 0.02) continue;
    const M = new DOMMatrix().translate(it.bx, it.by).rotate(-it.ang * 57.2958).scale(sc, sc);
    ctx.save(); ctx.transform(M.a, M.b, M.c, M.d, M.e, M.f);
    const lp = PAINT[base](ctx, m, r, bt.aspect);
    if (m !== 'h' && it.depth < 0.6) { ctx.clip(lp); ctx.fillStyle = `rgba(10,25,5,${(0.6 - it.depth) * 0.55})`; ctx.fillRect(-1, -0.2, 2, 1.4); }
    ctx.restore();
    p.addPath(lp, M);
  }
  return p;
}

const PAINT = {
  broad(ctx, m, r, a) {
    const base = [0.27 + r.float(-0.01, 0.01), 0.52, 0.31];
    const p = outlinePath((t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8), a, 90, 0.08, r, 0.06, 26);
    fillLeaf(ctx, p, m, r, base); veins(ctx, p, m, { base, n: 7, angle: 0.95, len: 0.45 });
    edgeWear(ctx, p, m, r, 0.8); return p;
  },
  laurel(ctx, m, r, a) {
    const base = [0.31, 0.62, 0.21];
    const p = outlinePath((t) => Math.pow(Math.sin(Math.PI * t), 0.75) * (1 - 0.25 * t), a);
    fillLeaf(ctx, p, m, r, base, { mottle: 80 }); veins(ctx, p, m, { base, n: 10, angle: 1.05, len: 0.3, alpha: 0.3 });
    edgeWear(ctx, p, m, r, 0.4); return p;
  },
  fern(ctx, m, r, a) {
    const base = [0.25, 0.62, 0.36];
    const p = new Path2D(); const N = 22;
    for (let i = 0; i < N; i++) {
      const t = 0.04 + 0.9 * i / N;
      const L = (a / 2) * 1.05 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.12)), 0.9) * (1 - t * 0.35);
      for (const sd of [-1, 1]) {
        const ang = 1.1 - t * 0.35, pw = 0.028 * (1.15 - t * 0.6);
        const ca = Math.cos(ang), sa = Math.sin(ang), y0 = t + (sd > 0 ? 0.012 : 0);
        const seg = 14; const pts = [];
        for (let k = 0; k <= seg; k++) {
          const s = k / seg, w = pw * Math.pow(1 - s, 0.6) * (0.7 + 0.3 * Math.abs(Math.sin(s * 9 * Math.PI)));
          pts.push([s * L, w]);
        }
        // direction along the pinna and its perpendicular
        const dx = sd * sa, dy = ca, px = ca, py = -sd * sa;
        p.moveTo(0, y0);
        for (const [x, w] of pts) p.lineTo(dx * x + px * w, y0 + dy * x + py * w);
        for (let k = pts.length - 1; k >= 0; k--) { const [x, w] = pts[k]; p.lineTo(dx * x - px * w * 0.6, y0 + dy * x - py * w * 0.6); }
        p.closePath();
      }
    }
    // rachis
    p.rect(-0.008, 0, 0.016, 0.97);
    fillLeaf(ctx, p, m, r, base, { mottle: 220 });
    ctx.save(); ctx.clip(p);
    ctx.strokeStyle = m === 'h' ? gray(0.8) : css(0.22, 0.5, 0.3); ctx.lineWidth = 0.012;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 1); ctx.stroke(); ctx.restore();
    edgeWear(ctx, p, m, r, 0.5, 0.12, 0.25); return p;
  },
  palm(ctx, m, r, a) {
    const base = [0.27, 0.55, 0.3];
    const p = new Path2D(); const N = 30;
    for (let i = 0; i < N; i++) {
      const t = 0.03 + 0.95 * i / N;
      const L = (a / 2) * 1.45 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)), 0.7);
      for (const sd of [-1, 1]) {
        const ang = 0.62 - t * 0.2 + r.float(-0.04, 0.04), w = 0.013 * (1.1 - t * 0.5);
        const ex = sd * Math.min(a / 2 * 0.97, Math.sin(ang) * L), ey = t + Math.cos(ang) * L;
        p.moveTo(0, t); p.quadraticCurveTo(ex * 0.5 + sd * w, t + (ey - t) * 0.5 - w, ex, Math.min(0.995, ey));
        p.quadraticCurveTo(ex * 0.5 - sd * w * 0.3, t + (ey - t) * 0.5 + w * 1.6, 0, t + w * 2);
        p.closePath();
      }
    }
    p.rect(-0.009, 0, 0.018, 0.99);
    fillLeaf(ctx, p, m, r, base, { mottle: 200 });
    if (m !== 'h') { ctx.save(); ctx.clip(p); ctx.fillStyle = css(0.16, 0.5, 0.45, 0.22); ctx.fillRect(-1, 0.85, 2, 0.3); ctx.restore(); }
    edgeWear(ctx, p, m, r, 0.5, 0.11, 0.2); return p;
  },
  monstera(ctx, m, r, a) {
    const base = [0.33, 0.66, 0.2];
    const p = heartPath(a / 2, 1.1);
    fillLeaf(ctx, p, m, r, base, { mottle: 120 });
    veins(ctx, p, m, { base, n: 7, angle: 1.0, len: 0.55, from: 0.2, to: 0.9, alpha: 0.4, mid: 0.016 });
    edgeWear(ctx, p, m, r, 0.35);
    // fenestrations: slits from margin + oval holes near midrib
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'round';
    const n = 6;
    for (let i = 0; i < n; i++) {
      const y = 0.22 + 0.62 * (i + 0.5) / n;
      for (const sd of [-1, 1]) {
        const yy = y + r.float(-0.02, 0.02);
        ctx.lineWidth = r.float(0.022, 0.034);
        ctx.beginPath(); ctx.moveTo(sd * r.float(0.15, 0.2), yy); ctx.quadraticCurveTo(sd * 0.35, yy + 0.06, sd * 0.6, yy + 0.16); ctx.stroke();
        if (i > 0 && i < n - 1 && r.chance(0.8)) {
          ctx.beginPath(); ctx.ellipse(sd * r.float(0.07, 0.1), yy - 0.045, 0.014, 0.03, sd * 0.5, 0, 7); ctx.fill();
        }
      }
    }
    ctx.restore(); return p;
  },
  fiddle(ctx, m, r, a) {
    const base = [0.28, 0.55, 0.26];
    const p = outlinePath((t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.35)), 0.55) * (0.5 + 0.5 * Math.pow(t, 0.6)) * 1.12 * (0.93 + 0.07 * Math.sin(t * 22)), a, 120);
    fillLeaf(ctx, p, m, r, base);
    veins(ctx, p, m, { base, n: 9, angle: 1.1, len: 0.45, from: 0.08, alpha: 0.55, mid: 0.02, lat: 0.007, color: [0.2, 0.45, 0.55] });
    edgeWear(ctx, p, m, r, 0.5); return p;
  },
  snake(ctx, m, r, a) {
    const base = [0.3, 0.42, 0.24];
    const p = outlinePath((t) => Math.pow(1 - t, 0.45) * Math.min(1, t * 12 + 0.55) * (0.88 + 0.12 * Math.sin(t * Math.PI)), a, 60);
    fillLeaf(ctx, p, m, r, base, { mottle: 40 });
    ctx.save(); ctx.clip(p);
    if (m === 'h') { ctx.restore(); return p; }
    for (let y = 0.02; y < 1; y += r.float(0.035, 0.06)) { // banded zig-zag pattern
      ctx.strokeStyle = css(0.27, 0.35, r.chance(0.5) ? 0.42 : 0.15, 0.55); ctx.lineWidth = r.float(0.006, 0.016);
      ctx.beginPath(); for (let x = -0.1; x <= 0.1; x += 0.02) ctx.lineTo(x, y + (Math.round(x * 50) % 2 ? 0.012 : -0.012)); ctx.stroke();
    }
    ctx.strokeStyle = css(0.14, 0.75, 0.58, 0.95); ctx.lineWidth = 0.03; ctx.stroke(p); // yellow margin
    ctx.restore(); return p;
  },
  pothos(ctx, m, r, a) {
    const base = [0.27, 0.62, 0.33];
    const p = heartPath(a / 2, 0.8);
    fillLeaf(ctx, p, m, r, base, { mottle: 60 });
    if (m !== 'h') { // golden variegation streaks
      ctx.save(); ctx.clip(p); ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const sd = r.sign(), y = r.float(0.15, 0.95);
        ctx.strokeStyle = css(0.15, 0.7, r.float(0.6, 0.78), r.float(0.25, 0.6)); ctx.lineWidth = r.float(0.004, 0.02);
        ctx.beginPath(); ctx.moveTo(sd * r.float(0, 0.05), y); ctx.quadraticCurveTo(sd * 0.15, y + 0.08, sd * r.float(0.2, 0.4), y + r.float(0.1, 0.2)); ctx.stroke();
      }
      ctx.restore();
    }
    veins(ctx, p, m, { base, n: 5, angle: 0.9, len: 0.5, from: 0.2, alpha: 0.35 });
    edgeWear(ctx, p, m, r, 0.3); return p;
  },
  ivy(ctx, m, r, a) {
    const base = [0.31, 0.45, 0.2];
    const p = polarPath(0, 0.45, (th) => {
      const lobe = Math.pow(Math.abs(Math.cos((th - Math.PI) * 1.25)), 0.6);
      return (0.19 + 0.27 * Math.pow(lobe, 1.5)) * (Math.abs(Math.sin(th / 2)) < 0.14 ? 0.55 : 1);
    });
    fillLeaf(ctx, p, m, r, base, { mottle: 60 });
    ctx.save(); ctx.clip(p); ctx.lineCap = 'round';
    ctx.strokeStyle = m === 'h' ? gray(0.85) : css(0.2, 0.25, 0.55, 0.75); ctx.lineWidth = 0.009;
    for (const th of [Math.PI, Math.PI * 0.55, Math.PI * 1.45, Math.PI * 0.2, Math.PI * 1.8]) {
      ctx.beginPath(); ctx.moveTo(0, 0.45); ctx.lineTo(Math.sin(th) * 0.45, 0.45 - Math.cos(th) * 0.45); ctx.stroke();
    }
    ctx.restore(); edgeWear(ctx, p, m, r, 0.3); return p;
  },
  needles(ctx, m, r, a) {
    const base = [0.4, 0.4, 0.24];
    const p = new Path2D();
    const twig = (x0, y0, ang, len, depth) => {
      const n = Math.floor(len * 120);
      for (let i = 0; i < n; i++) {
        const s = i / n, x = x0 + Math.sin(ang) * s * len, y = y0 + Math.cos(ang) * s * len;
        for (const sd of [-1, 1]) {
          const na = ang + sd * r.float(0.45, 0.85), nl = r.float(0.08, 0.13) * (1 - s * 0.4);
          p.moveTo(x - 0.004, y); p.lineTo(x + Math.sin(na) * nl, y + Math.cos(na) * nl);
          p.lineTo(x + 0.004, y); p.closePath();
        }
      }
      if (depth > 0) for (let k = 1; k < 6; k++) twig(x0 + Math.sin(ang) * len * k / 6, y0 + Math.cos(ang) * len * k / 6, ang + (k % 2 ? 0.75 : -0.75), len * (0.5 - k * 0.05), depth - 1);
    };
    twig(0, 0.02, 0, 0.9, 1);
    fillLeaf(ctx, p, m, r, base, { mottle: 0 });
    if (m !== 'h') { ctx.save(); ctx.clip(p); for (let i = 0; i < 400; i++) { ctx.fillStyle = css(0.38 + r.float(-0.05, 0.05), 0.4, r.float(0.15, 0.32), 0.5); ctx.fillRect(r.float(-0.5, 0.5), r.float(0, 1), 0.02, 0.02); } ctx.restore(); }
    return p;
  },
  blossom(ctx, m, r, a) {
    const p = new Path2D();
    const flowers = [];
    for (let i = 0; i < 13; i++) flowers.push([r.float(-0.34, 0.34), r.float(0.12, 0.88), r.float(0.06, 0.1), r.float(0, 6)]);
    // a few leaves behind
    for (let i = 0; i < 9; i++) { const x = r.float(-0.32, 0.32), y = r.float(0.1, 0.9); p.ellipse(x, y, 0.05, 0.12, r.float(-1, 1), 0, 7); }
    const lp = new Path2D(p);
    fillLeaf(ctx, lp, m, r, [0.28, 0.5, 0.28], { mottle: 20 });
    const hue = r.pick([0.93, 0.95, 0.0, 0.12, 0.75]); const pale = true;
    for (const [x, y, rad, rot] of flowers) {
      const fp = new Path2D();
      for (let k = 0; k < 5; k++) { const th = rot + k * Math.PI * 2 / 5; fp.ellipse(x + Math.cos(th) * rad * 0.55, y + Math.sin(th) * rad * 0.55, rad * 0.55, rad * 0.38, th, 0, 7); }
      p.addPath(fp);
      ctx.save(); ctx.clip(fp);
      if (m === 'h') { ctx.fillStyle = gray(0.6); ctx.fill(fp); }
      else {
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.1);
        g.addColorStop(0, css(hue, pale ? 0.35 : 0.7, 0.72)); g.addColorStop(0.5, css(hue, pale ? 0.25 : 0.65, 0.88)); g.addColorStop(1, css(hue, 0.15, 0.97));
        ctx.fillStyle = g; ctx.fillRect(x - rad * 1.2, y - rad * 1.2, rad * 2.4, rad * 2.4);
        ctx.fillStyle = css(0.13, 0.9, 0.55); ctx.beginPath(); ctx.arc(x, y, rad * 0.16, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    return p;
  },
  banana(ctx, m, r, a) {
    const base = [0.25, 0.55, 0.36];
    const p = outlinePath((t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)), 0.35) * (1 - 0.15 * t) * (0.08 + 0.92 * smoothT(0, 0.14, t)), a, 120, 0.05, r);
    fillLeaf(ctx, p, m, r, base, { mottle: 120 });
    ctx.save(); ctx.clip(p);
    ctx.strokeStyle = m === 'h' ? gray(0.56) : css(0.24, 0.45, 0.46, 0.18); ctx.lineWidth = 0.005;
    for (let y = 0.02; y < 1; y += 0.022) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(sd * 0.1, y + 0.02, sd * 0.25, y + 0.07); ctx.stroke(); }
    ctx.strokeStyle = m === 'h' ? gray(0.9) : css(0.18, 0.45, 0.65, 0.85); ctx.lineWidth = 0.025;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 1); ctx.stroke();
    ctx.restore();
    edgeWear(ctx, p, m, r, 1.0, 0.1);
    // wind tears along lateral veins
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 0.007;
    for (let i = 0; i < 9; i++) {
      const sd = r.sign(), y = r.float(0.15, 0.9), d = r.float(0.04, 0.17);
      ctx.beginPath(); ctx.moveTo(sd * 0.3, y + 0.085); ctx.quadraticCurveTo(sd * (0.25 - d * 0.3), y + 0.07, sd * (0.22 - d), y + 0.055); ctx.stroke();
    }
    ctx.restore(); return p;
  },
  calathea(ctx, m, r, a) {
    const base = [0.32, 0.5, 0.2];
    const p = outlinePath((t) => Math.pow(Math.sin(Math.PI * t), 0.7), a, 90, 0.04, r);
    fillLeaf(ctx, p, m, r, base, { mottle: 40 });
    ctx.save(); ctx.clip(p);
    if (m !== 'h') {
      for (let i = 0; i < 14; i++) { // feathered light pattern
        const y = 0.08 + i * 0.062;
        for (const sd of [-1, 1]) {
          ctx.fillStyle = css(0.26, 0.45, 0.48, 0.85);
          ctx.beginPath(); ctx.ellipse(sd * 0.1, y + 0.02, 0.09, 0.018, sd * -0.5, 0, 7); ctx.fill();
          ctx.fillStyle = css(0.32, 0.55, 0.13, 0.6);
          ctx.beginPath(); ctx.ellipse(sd * 0.19, y + 0.05, 0.05, 0.012, sd * -0.5, 0, 7); ctx.fill();
        }
      }
      ctx.strokeStyle = css(0.92, 0.45, 0.55, 0.8); ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 1); ctx.stroke();
    }
    ctx.restore();
    veins(ctx, p, m, { base, n: 14, angle: 1.0, len: 0.4, alpha: 0.15 }); edgeWear(ctx, p, m, r, 0.4); return p;
  },
  blade(ctx, m, r, a) {
    const p = outlinePath((t) => Math.pow(1 - t, 0.6) * Math.min(1, t * 20 + 0.6), a, 40);
    ctx.save(); ctx.clip(p);
    if (m === 'h') { ctx.fillStyle = gray(0.5); ctx.fillRect(-1, 0, 2, 1); ctx.fillStyle = gray(0.75); ctx.fillRect(-0.004, 0, 0.008, 1); }
    else {
      const g = ctx.createLinearGradient(0, 0, 0, 1);
      g.addColorStop(0, css(0.2, 0.45, 0.2)); g.addColorStop(0.35, css(0.24, 0.55, 0.36)); g.addColorStop(0.85, css(0.22, 0.55, 0.46)); g.addColorStop(1, css(0.13, 0.45, 0.55));
      ctx.fillStyle = g; ctx.fillRect(-1, 0, 2, 1);
      ctx.fillStyle = css(0.22, 0.4, 0.55, 0.35); ctx.fillRect(-0.005, 0, 0.01, 1);
    }
    ctx.restore(); return p;
  },
  maple(ctx, m, r, a) {
    const base = [0.26, 0.55, 0.32];
    const p = polarPath(0, 0.46, (th) => {
      const lobe = Math.pow(Math.abs(Math.cos((th - Math.PI) * 2.5)), 2.0);
      const serr = 1 - 0.06 * Math.abs(Math.sin(th * 30));
      const notch = Math.abs(Math.sin(th / 2)) < 0.15 ? 0.35 : 1;
      return (0.17 + 0.29 * lobe) * serr * notch;
    }, 300);
    fillLeaf(ctx, p, m, r, base);
    ctx.save(); ctx.clip(p); ctx.lineCap = 'round';
    ctx.strokeStyle = m === 'h' ? gray(0.85) : css(0.2, 0.4, 0.5, 0.6); ctx.lineWidth = 0.008;
    for (let k = 0; k < 5; k++) { const th = Math.PI + (k - 2) * Math.PI * 2 / 5; ctx.beginPath(); ctx.moveTo(0, 0.46); ctx.lineTo(Math.sin(th) * 0.5, 0.46 - Math.cos(th) * 0.5); ctx.stroke(); }
    ctx.restore(); edgeWear(ctx, p, m, r, 0.6); return p;
  },
  broadSpray(ctx, m, r, a) { return spray(ctx, m, r, a, 'broad', { n: 22, size: 0.27, spread: 1.35, twigs: 3 }); },
  laurelSpray(ctx, m, r, a) { return spray(ctx, m, r, a, 'laurel', { n: 26, size: 0.26, spread: 1.3, twigs: 3 }); },
  mapleSpray(ctx, m, r, a) { return spray(ctx, m, r, a, 'maple', { n: 9, size: 0.4, spread: 1.0 }); },
  smallSpray(ctx, m, r, a) { return spray(ctx, m, r, a, 'laurel', { n: 34, size: 0.17, spread: 1.1, twigs: 3 }); },
  ivySpray(ctx, m, r, a) { return spray(ctx, m, r, a, 'ivy', { n: 11, size: 0.3, spread: 1.0 }); },
  lavender(ctx, m, r, a) {
    const p = new Path2D(); ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const ang = r.float(-0.45, 0.45), L = r.float(0.65, 0.98), ex = Math.sin(ang) * L * 0.8, ey = Math.cos(ang) * L;
      ctx.strokeStyle = m === 'h' ? gray(0.6) : css(0.25, 0.25, 0.45); ctx.lineWidth = 0.008;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(ex * 0.3, ey * 0.5, ex, ey); ctx.stroke();
      const sp = new Path2D(); sp.moveTo(0, 0); sp.quadraticCurveTo(ex * 0.3, ey * 0.5, ex, ey); p.addPath(sp);
      for (let k = 0; k < 14; k++) { // flower spike
        const t = 0.7 + 0.3 * k / 14, x = ex * t + r.float(-0.012, 0.012), y = ey * t;
        const fp = new Path2D(); fp.ellipse(x, y, 0.016 * (1.2 - t * 0.5), 0.022, ang, 0, 7); p.addPath(fp);
        ctx.fillStyle = m === 'h' ? gray(0.7) : css(0.74 + r.float(-0.02, 0.02), 0.45, r.float(0.55, 0.72)); ctx.fill(fp);
      }
    }
    for (let i = 0; i < 10; i++) { // grey-green basal leaves
      const ang = r.float(-1.2, 1.2), L = r.float(0.15, 0.3), lp = new Path2D();
      lp.ellipse(Math.sin(ang) * L * 0.5, Math.cos(ang) * L * 0.5, 0.012, L * 0.5, -ang, 0, 7); p.addPath(lp);
      ctx.fillStyle = m === 'h' ? gray(0.55) : css(0.3, 0.15, 0.5); ctx.fill(lp);
    }
    return p;
  },
  hydrangea(ctx, m, r, a) {
    const p = new Path2D();
    // two leaves below the head
    for (const sd of [-1, 1]) {
      const M = new DOMMatrix().translate(sd * 0.1, 0.02).rotate(sd * 45).scale(0.45, 0.45);
      ctx.save(); ctx.transform(M.a, M.b, M.c, M.d, M.e, M.f); const lp = PAINT.broad(ctx, m, r, 0.56); ctx.restore();
      p.addPath(lp, M);
    }
    const cx = 0, cy = 0.58, R = 0.38;
    for (let i = 0; i < 90; i++) { // 4-petal florets in a dome
      const ang = r.float(0, 6.28), rr = Math.sqrt(r.next()) * R, x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * 0.92;
      const fs = r.float(0.035, 0.05), rot = r.float(0, 3), fp = new Path2D();
      for (let k = 0; k < 4; k++) { const th = rot + k * Math.PI / 2; fp.ellipse(x + Math.cos(th) * fs * 0.55, y + Math.sin(th) * fs * 0.55, fs * 0.5, fs * 0.42, th, 0, 7); }
      p.addPath(fp);
      const shade = 1 - rr / R * 0.25;
      ctx.fillStyle = m === 'h' ? gray(0.55 + (1 - rr / R) * 0.3) : css(0.62 + r.float(-0.04, 0.04), 0.25, (0.8 + r.float(-0.06, 0.08)) * shade); ctx.fill(fp);
      if (m !== 'h') { ctx.fillStyle = css(0.6, 0.3, 0.5, 0.6); ctx.beginPath(); ctx.arc(x, y, fs * 0.12, 0, 7); ctx.fill(); }
    }
    return p;
  },
  rose(ctx, m, r, a) {
    const p = new Path2D();
    const leaves = spray(ctx, m, r, a, 'broad', { n: 10, size: 0.22, spread: 0.9 });
    p.addPath(leaves);
    for (let i = 0; i < 5; i++) { // blooms: concentric petal rings, pale for tinting
      const x = r.float(-0.26, 0.26), y = r.float(0.4, 0.86), R = r.float(0.1, 0.14);
      for (let ring = 0; ring < 4; ring++) {
        const n = 5 + ring, rr = R * (1 - ring * 0.22), off = r.float(0, 3);
        for (let k = 0; k < n; k++) {
          const th = off + k / n * Math.PI * 2, fp = new Path2D();
          fp.ellipse(x + Math.cos(th) * rr * 0.45, y + Math.sin(th) * rr * 0.45, rr * 0.55, rr * 0.4, th, 0, 7); p.addPath(fp);
          ctx.fillStyle = m === 'h' ? gray(0.5 + ring * 0.08) : css(0.98, 0.25, 0.9 - ring * 0.1 - (k % 2) * 0.04); ctx.fill(fp);
          if (m !== 'h') { ctx.strokeStyle = css(0.98, 0.3, 0.55, 0.35); ctx.lineWidth = 0.003; ctx.stroke(fp); }
        }
      }
    }
    return p;
  },
  hollyLeaf(ctx, m, r, a) { // hidden painter (no cell): used by hollySpray
    const base = [0.34, 0.62, 0.15];
    const p = outlinePath((t) => Math.pow(Math.sin(Math.PI * t), 0.6) * (1 - 0.32 * Math.pow(Math.abs(Math.sin(t * 6 * Math.PI)), 0.35)), a, 140);
    fillLeaf(ctx, p, m, r, base, { mottle: 30 });
    if (m !== 'h') { ctx.save(); ctx.clip(p); ctx.fillStyle = css(0.3, 0.3, 0.6, 0.18); ctx.beginPath(); ctx.ellipse(-0.06, 0.45, 0.06, 0.3, 0.2, 0, 7); ctx.fill(); ctx.restore(); }
    veins(ctx, p, m, { base, n: 5, angle: 1.0, len: 0.2, alpha: 0.25, mid: 0.014 }); return p;
  },
  hollySpray(ctx, m, r, a) { return spray(ctx, m, r, a, 'hollyLeaf', { n: 20, size: 0.27, spread: 1.3, twigs: 3 }); },
  scaleSpray(ctx, m, r, a) { // flattened fronds of scale-like foliage, branching 3 levels
    const p = new Path2D(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const col = (d) => (m === 'h' ? gray(0.55 + d * 0.1) : css(0.3 + r.float(-0.02, 0.02), 0.45, 0.22 + d * 0.06 + r.float(0, 0.04)));
    const frond = (x, y, ang, len, w, depth) => {
      const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
      ctx.strokeStyle = col(depth); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + ex) / 2 + r.float(-0.02, 0.02), (y + ey) / 2, ex, ey); ctx.stroke();
      p.rect(Math.min(x, ex) - w, Math.min(y, ey), Math.abs(ex - x) + 2 * w, Math.abs(ey - y) + 0.01);
      if (depth >= 2) return;
      const n = depth === 0 ? 9 : 5;
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1), sd = i % 2 ? 1 : -1;
        frond(x + Math.sin(ang) * len * t, y + Math.cos(ang) * len * t, ang + sd * r.float(0.6, 0.95), len * (0.42 - t * 0.25), w * 0.7, depth + 1);
      }
    };
    frond(0, 0.02, 0, 0.94, 0.04, 0);
    return new Path2D();
  },
  umbel(ctx, m, r, a) {
    ctx.lineCap = 'round';
    const cx = 0, cy = 0.55, R = 0.36;
    ctx.strokeStyle = m === 'h' ? gray(0.6) : css(0.27, 0.45, 0.35); ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx, cy); ctx.stroke();
    for (let i = 0; i < 46; i++) {
      const ang = r.float(0, 6.28), rr = R * Math.sqrt(r.float(0.15, 1)), x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
      ctx.strokeStyle = m === 'h' ? gray(0.55) : css(0.3, 0.3, 0.45, 0.8); ctx.lineWidth = 0.005; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y - cy, x - cx) - Math.PI / 2);
      ctx.fillStyle = m === 'h' ? gray(0.75) : css(0.62, 0.35, r.float(0.8, 0.92));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0.03, 0.04, 0.02, 0.075); ctx.lineTo(-0.02, 0.075); ctx.quadraticCurveTo(-0.03, 0.04, 0, 0); ctx.fill();
      if (m !== 'h') { ctx.fillStyle = css(0.62, 0.5, 0.6, 0.5); ctx.fillRect(-0.002, 0.01, 0.004, 0.06); }
      ctx.restore();
    }
    return new Path2D();
  },
  tinyFlowers(ctx, m, r, a) {
    for (let i = 0; i < 260; i++) {
      const ang = r.float(0.05, Math.PI - 0.05), rr = Math.sqrt(r.next()) * 0.44, x = Math.cos(ang) * rr, y = 0.04 + Math.sin(ang) * rr * 1.9;
      const s = r.float(0.012, 0.02);
      for (let k = 0; k < 4; k++) { const th = k * Math.PI / 2 + r.float(0, 0.4); ctx.fillStyle = m === 'h' ? gray(0.7) : css(0.12, 0.15, r.float(0.88, 0.97)); ctx.beginPath(); ctx.ellipse(x + Math.cos(th) * s * 0.6, y + Math.sin(th) * s * 0.6, s * 0.55, s * 0.4, th, 0, 7); ctx.fill(); }
      if (m !== 'h') { ctx.fillStyle = css(0.14, 0.7, 0.6); ctx.beginPath(); ctx.arc(x, y, s * 0.22, 0, 7); ctx.fill(); }
    }
    return new Path2D();
  },
  starCluster(ctx, m, r, a) {
    for (let c = 0; c < 6; c++) {
      const cx = r.float(-0.3, 0.3), cy = r.float(0.2, 0.8), R = r.float(0.08, 0.13);
      for (let i = 0; i < 26; i++) {
        const ang = r.float(0, 6.28), rr = Math.sqrt(r.next()) * R, x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr, s = r.float(0.018, 0.026), rot = r.float(0, 6.28);
        ctx.fillStyle = m === 'h' ? gray(0.6 + (1 - rr / R) * 0.2) : css(0.95, 0.15, r.float(0.86, 0.96));
        ctx.beginPath(); for (let k = 0; k < 10; k++) { const th = rot + k * Math.PI / 5, q = k % 2 ? s * 0.42 : s; ctx.lineTo(x + Math.cos(th) * q, y + Math.sin(th) * q); } ctx.closePath(); ctx.fill();
        if (m !== 'h') { ctx.fillStyle = css(0.95, 0.3, 0.6, 0.7); ctx.beginPath(); ctx.arc(x, y, s * 0.18, 0, 7); ctx.fill(); }
      }
    }
    return new Path2D();
  },
  trumpet(ctx, m, r, a) {
    for (let i = 0; i < 7; i++) {
      const x = r.float(-0.3, 0.3), y = r.float(0.15, 0.82), R = r.float(0.09, 0.13), rot = r.float(0, 6.28);
      ctx.beginPath(); for (let k = 0; k <= 60; k++) { const th = rot + k / 60 * 6.283, q = R * (0.9 + 0.1 * Math.cos(th * 5 - rot * 5)); ctx.lineTo(x + Math.cos(th) * q, y + Math.sin(th) * q * 0.9); } ctx.closePath();
      if (m === 'h') { ctx.fillStyle = gray(0.65); ctx.fill(); continue; }
      const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, css(0.15, 0.55, 0.65)); g.addColorStop(0.25, css(0.1, 0.1, 0.9)); g.addColorStop(1, css(0.1, 0.05, 0.97));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = css(0.1, 0.1, 0.8, 0.5); ctx.lineWidth = 0.003;
      for (let k = 0; k < 5; k++) { const th = rot + k * 1.2566; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th) * R * 0.9, y + Math.sin(th) * R * 0.8); ctx.stroke(); }
    }
    return new Path2D();
  },
  vinca(ctx, m, r, a) {
    for (let i = 0; i < 9; i++) {
      const x = r.float(-0.32, 0.32), y = r.float(0.12, 0.85), R = r.float(0.06, 0.085), rot = r.float(0, 6.28);
      for (let k = 0; k < 5; k++) {
        const th = rot + k * 1.2566;
        ctx.fillStyle = m === 'h' ? gray(0.65) : css(0.92, 0.12, r.float(0.9, 0.97));
        ctx.beginPath(); ctx.ellipse(x + Math.cos(th + 0.25) * R * 0.55, y + Math.sin(th + 0.25) * R * 0.55, R * 0.55, R * 0.4, th + 0.25, 0, 7); ctx.fill();
      }
      if (m !== 'h') { ctx.fillStyle = css(0.95, 0.55, 0.65); ctx.beginPath(); ctx.arc(x, y, R * 0.18, 0, 7); ctx.fill(); ctx.fillStyle = css(0.15, 0.7, 0.6); ctx.beginPath(); ctx.arc(x, y, R * 0.07, 0, 7); ctx.fill(); }
    }
    return new Path2D();
  },
  dianthus(ctx, m, r, a) {
    for (let i = 0; i < 8; i++) {
      const x = r.float(-0.32, 0.32), y = r.float(0.15, 0.85), R = r.float(0.06, 0.09), rot = r.float(0, 6.28);
      ctx.beginPath();
      for (let k = 0; k <= 200; k++) { const th = rot + k / 200 * 6.283, petal = Math.abs(Math.cos(th * 2.5 - rot * 2.5)), fr = 1 - 0.12 * Math.abs(Math.sin(th * 40)); ctx.lineTo(x + Math.cos(th) * R * (0.6 + 0.4 * petal) * fr, y + Math.sin(th) * R * (0.6 + 0.4 * petal) * fr); }
      ctx.closePath(); ctx.fillStyle = m === 'h' ? gray(0.65) : css(0.95, 0.2, 0.92); ctx.fill();
      if (m !== 'h') { ctx.strokeStyle = css(0.95, 0.5, 0.45, 0.85); ctx.lineWidth = R * 0.18; ctx.beginPath(); ctx.arc(x, y, R * 0.42, 0, 7); ctx.stroke(); }
    }
    return new Path2D();
  },
  salvia(ctx, m, r, a) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const ang = r.float(-0.4, 0.4), L = r.float(0.6, 0.97), ex = Math.sin(ang) * L * 0.85, ey = Math.cos(ang) * L;
      ctx.strokeStyle = m === 'h' ? gray(0.55) : css(0.78, 0.25, 0.3); ctx.lineWidth = 0.01;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.stroke();
      for (let k = 0; k < 16; k++) {
        const t = 0.45 + 0.55 * k / 16, x = ex * t, y = ey * t;
        for (const sd of [-1, 1]) {
          ctx.fillStyle = m === 'h' ? gray(0.7) : css(0.72, 0.3, r.float(0.78, 0.9));
          ctx.beginPath(); ctx.ellipse(x + sd * 0.016, y + 0.006, 0.014, 0.008, sd * 0.6 - ang, 0, 7); ctx.fill();
        }
      }
    }
    return new Path2D();
  },
  bloom(ctx, m, r, a) {
    for (let i = 0; i < 5; i++) {
      const x = r.float(-0.26, 0.26), y = r.float(0.22, 0.8), R = r.float(0.12, 0.16), off = r.float(0, 3);
      for (let ring = 0; ring < 3; ring++) {
        const n = 6 + ring * 2, rr = R * (1 - ring * 0.28);
        for (let k = 0; k < n; k++) {
          const th = off + ring * 0.4 + k / n * 6.283;
          ctx.fillStyle = m === 'h' ? gray(0.55 + ring * 0.1) : css(0.95, 0.12, 0.95 - ring * 0.05 - (k % 2) * 0.03);
          ctx.beginPath(); ctx.ellipse(x + Math.cos(th) * rr * 0.5, y + Math.sin(th) * rr * 0.5, rr * 0.52, rr * 0.4, th, 0, 7); ctx.fill();
          if (m !== 'h') { ctx.strokeStyle = css(0.95, 0.2, 0.75, 0.4); ctx.lineWidth = 0.003; ctx.stroke(); }
        }
      }
      if (m !== 'h') { for (let k = 0; k < 14; k++) { ctx.fillStyle = css(0.14, 0.8, 0.55); ctx.beginPath(); ctx.arc(x + r.float(-0.02, 0.02), y + r.float(-0.02, 0.02), 0.005, 0, 7); ctx.fill(); } }
    }
    return new Path2D();
  },
  fanPalm(ctx, m, r, a) {
    const base = [0.3, 0.38, 0.32], cx = 0, cy = 0.06, R = 0.47, n = 34;
    const p = new Path2D();
    for (let i = 0; i < n; i++) {
      const a0 = -1.75 + 3.5 * i / n, a1 = -1.75 + 3.5 * (i + 1) / n, am = (a0 + a1) / 2, rr = R * (0.85 + 0.15 * Math.cos(am * 0.8)) * r.float(0.93, 1.02);
      const seg = new Path2D();
      seg.moveTo(cx, cy);
      seg.lineTo(cx + Math.sin(a0) * rr * 0.92, cy + Math.cos(a0) * rr * 0.92);
      seg.lineTo(cx + Math.sin(am - 0.02) * rr, cy + Math.cos(am - 0.02) * rr); // split tip
      seg.lineTo(cx + Math.sin(am) * rr * 0.9, cy + Math.cos(am) * rr * 0.9);
      seg.lineTo(cx + Math.sin(am + 0.02) * rr, cy + Math.cos(am + 0.02) * rr);
      seg.lineTo(cx + Math.sin(a1) * rr * 0.92, cy + Math.cos(a1) * rr * 0.92);
      seg.closePath(); p.addPath(seg);
      ctx.fillStyle = m === 'h' ? gray(i % 2 ? 0.45 : 0.6) : css(base[0] + r.float(-0.02, 0.02), base[1], base[2] * (i % 2 ? 0.85 : 1.08));
      ctx.fill(seg);
    }
    if (m !== 'h') { ctx.save(); ctx.clip(p); ctx.strokeStyle = css(0.2, 0.4, 0.28, 0.6); ctx.lineWidth = 0.004; ctx.stroke(p); ctx.restore(); }
    return p;
  },
  mapleRed(ctx, m, r, a) { HUE = 0.995; try { return spray(ctx, m, r, a, 'maple', { n: 11, size: 0.36, spread: 1.1, twigs: 2 }); } finally { HUE = null; } },
  solid(ctx, m, r, a) {
    const p = new Path2D(); p.rect(-a / 2, 0, a, 1);
    if (m === 'h') { ctx.fillStyle = gray(0.5); ctx.fill(p); return p; }
    ctx.fillStyle = '#ffffff'; ctx.fill(p);
    for (let i = 0; i < 500; i++) { ctx.fillStyle = gray(r.float(0.82, 1), 0.35); ctx.fillRect(r.float(-0.45, 0.45), r.float(0, 1), 0.01, 0.03); }
    return p;
  },
};

// ------------------------------------------------------------------ pixel post-processing
function padTransparent(img, size, cellPx) {
  const d = img.data;
  // 1) each fully transparent texel gets its cell's average opaque colour (kills dark mip fringes)
  for (let cy = 0; cy < size; cy += cellPx) for (let cx = 0; cx < size; cx += cellPx) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = cy; y < cy + cellPx; y += 2) for (let x = cx; x < cx + cellPx; x += 2) {
      const i = (y * size + x) * 4; if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    }
    if (!n) continue; r /= n; g /= n; b /= n;
    for (let y = cy; y < cy + cellPx; y++) for (let x = cx; x < cx + cellPx; x++) {
      const i = (y * size + x) * 4; if (d[i + 3] === 0) { d[i] = r; d[i + 1] = g; d[i + 2] = b; }
    }
  }
  // 2) un-premultiply semi-transparent edge texels toward their opaque neighbour colour
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    const i = (y * size + x) * 4; if (d[i + 3] > 128) continue;
    for (const o of [4, -4, size * 4, -size * 4]) if (d[i + o + 3] > 200) { d[i] = d[i + o]; d[i + 1] = d[i + o + 1]; d[i + 2] = d[i + o + 2]; break; }
  }
}

function heightToNormal(h, size, strength = 2.5, wrap = false) {
  const out = new Uint8Array(size * size * 4);
  const H = (x, y) => {
    if (wrap) { x = (x + size) % size; y = (y + size) % size; } else { x = Math.min(size - 1, Math.max(0, x)); y = Math.min(size - 1, Math.max(0, y)); }
    return h[(y * size + x) * 4] / 255;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
    let nx = -dx * strength, ny = dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * size + x) * 4;
    out[i] = (nx * 0.5 + 0.5) * 255; out[i + 1] = (ny * 0.5 + 0.5) * 255; out[i + 2] = (nz * 0.5 + 0.5) * 255; out[i + 3] = 255;
  }
  return out;
}

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

function dataTex(data, w, h, srgb, wrap = false) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8; t.flipY = false;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true; return t;
}

// ------------------------------------------------------------------ public
/** Build leaf albedo (+alpha) atlas and vein normal atlas. size: 1024 | 2048 */
export function createLeafAtlas({ size = 3072, seed = 7 } = {}) {
  size = Math.round(size / GRID) * GRID;
  const cellPx = size / GRID, s = cellPx * (1 - 2 * PAD);
  const out = {};
  for (const mode of ['a', 'h']) {
    const cv = makeCanvas(size, size), ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, size, size);
    if (mode === 'h') { ctx.fillStyle = gray(0.5); ctx.fillRect(0, 0, size, size); }
    for (const [name, t] of Object.entries(LEAF_TYPES)) {
      const col = t.cell % GRID, row = Math.floor(t.cell / GRID);
      ctx.setTransform(s, 0, 0, -s, col * cellPx + cellPx / 2, row * cellPx + cellPx - cellPx * PAD);
      ctx.save(); PAINT[name](ctx, mode, new RNG(seed * 131 + t.cell), t.aspect); ctx.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    out[mode] = ctx.getImageData(0, 0, size, size);
  }
  padTransparent(out.a, size, cellPx);
  const map = dataTex(out.a.data, size, size, true);
  const normalMap = dataTex(heightToNormal(out.h.data, size, 3.0), size, size, false);
  return { map, normalMap, size };
}

/** Tileable bark albedo + normal (from a fissure displacement field). */
export function createBarkTextures({ w = 512, h = 1024, seed = 3 } = {}) {
  const H = new Uint8ClampedArray(w * h * 4), A = new Uint8ClampedArray(w * h * 4);
  const field = (x, y) => { // ridged, vertically stretched fbm
    const n = fbm2(x * 10 / w, y * 2.2 / h, 5, seed);
    const ridge = 1 - Math.abs(n * 2 - 1);
    const plates = fbm2(x * 3 / w, y * 5 / h, 3, seed + 9);
    return Math.pow(ridge, 1.6) * 0.75 + plates * 0.25;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / w, fy = y / h; // tileable blend in x and y
    const v = (field(x, y) * (1 - fx) + field(x - w, y) * fx) * (1 - fy) + (field(x, y - h) * (1 - fx) + field(x - w, y - h) * fx) * fy;
    const i = (y * w + x) * 4;
    H[i] = H[i + 1] = H[i + 2] = v * 255; H[i + 3] = 255;
    const moss = clamp01((fbm2(x * 4 / w, y * 4 / h, 3, seed + 3) - 0.55) * 4) * (1 - v);
    const l = 0.24 + v * 0.36, cr = l * 1.05, cg = l * 0.86 + moss * 0.12, cb = l * 0.68;
    A[i] = clamp01(cr * (1 - moss * 0.4)) * 255; A[i + 1] = clamp01(cg) * 255; A[i + 2] = clamp01(cb * (1 - moss * 0.3)) * 255; A[i + 3] = 255;
  }
  // rectangular, wrapping Sobel -> tangent-space normal map
  const N = new Uint8Array(w * h * 4);
  const hv = (x, y) => H[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = hv(x + 1, y) - hv(x - 1, y), dy = hv(x, y + 1) - hv(x, y - 1);
    let nx = -dx * 4, ny = dy * 4, nz = 1; const l = Math.hypot(nx, ny, nz);
    const i = (y * w + x) * 4; N[i] = (nx / l * 0.5 + 0.5) * 255; N[i + 1] = (ny / l * 0.5 + 0.5) * 255; N[i + 2] = (nz / l * 0.5 + 0.5) * 255; N[i + 3] = 255;
  }
  return { map: dataTex(new Uint8Array(A.buffer), w, h, true, true), normalMap: dataTex(N, w, h, false, true) };
}

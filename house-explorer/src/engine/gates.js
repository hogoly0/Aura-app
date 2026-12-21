// Garden gates: swinging leaves that work like the doors of the house (click / E, block the way while shut).
// Modern: anthracite aluminium frame with horizontal slats, matching the window frames and the garage door.
// plan: garden.gates = [{ id, a0, a1, z, h, leaves: 1 | 2, swing: -1 | 1 }]; the gate line runs along x.
import * as THREE from '../../vendor/three.module.js';
import { PartBuilder } from './parts.js';

export const METAL = { c: '#54575b', s: 'plain' }, SLAT = { c: '#63666a', s: 'plain' }, STEEL = { c: '#c4c7ca', s: 'plain' };
const GAP = 0.02, TH = 0.045;

/** framed panel of horizontal aluminium slats (9 cm boards, ~1.8 cm shadow gaps); x x0..x1, y y0..y1 */
export function slatPanel(b, x0, x1, y0, y1) {
  const f = 0.05, z = TH / 2;
  b.boxMM(x0, y0, -z, x0 + f, y1, z, METAL); b.boxMM(x1 - f, y0, -z, x1, y1, z, METAL);
  b.boxMM(x0 + f, y0, -z, x1 - f, y0 + f, z, METAL); b.boxMM(x0 + f, y1 - f, -z, x1 - f, y1, z, METAL);
  const H = y1 - y0 - 2 * f, g = 0.018, n = Math.round((H - g) / 0.108), s = (H - g * (n + 1)) / n;
  for (let i = 0; i < n; i++) { const y = y0 + f + g + i * (s + g); b.boxMM(x0 + f, y, -0.011, x1 - f, y + s, 0.011, SLAT); }
}

function buildLeaf(w, h, materials, handle) { // local x 0 (hinge) .. w (latch), y 0 .. h
  const b = new PartBuilder();
  slatPanel(b, 0, w, 0, h);
  if (handle) for (const s of [-1, 1]) { // long bar handle, both faces
    const z = s * 0.06, y0 = h * 0.42, y1 = h * 0.86, x = w - 0.025;
    b.boxMM(x - 0.011, y0, z - 0.011, x + 0.011, y1, z + 0.011, STEEL);
    for (const y of [y0 + 0.05, y1 - 0.07]) b.boxMM(x - 0.008, y, Math.min(s * TH / 2, z - s * 0.011), x + 0.008, y + 0.02, Math.max(s * TH / 2, z - s * 0.011), STEEL);
  }
  return b.build(materials);
}

export function buildGates(list, materials, groundY) {
  const group = new THREE.Group(); group.name = 'gates';
  const interactive = list.map((g) => {
    const n = g.leaves || 1, W = g.a1 - g.a0, w = W / n - GAP * 1.5, y = (g.y ?? groundY) + 0.06, h = g.h ?? 1.1, swing = g.swing ?? -1;
    const object = new THREE.Group(); object.name = `gate:${g.id}`;
    const pivots = Array.from({ length: n }, (_, i) => {
      const p = new THREE.Group(), right = i === 1;
      p.position.set(right ? g.a1 - GAP : g.a0 + GAP, y, g.z);
      p.userData.base = right ? Math.PI : 0;
      p.userData.dir = (right ? 1 : -1) * swing; // rotation.y > 0 turns +x towards -z
      p.add(buildLeaf(w, h, materials, n === 1 || !right)); object.add(p); return p;
    });
    group.add(object);
    const state = { open: 0, target: 0 };
    const d = {
      id: g.id, kind: 'gate', object, pivots, state, opening: { id: g.id, type: 'gate', axis: 'x', c: g.z, t: 0.12, a0: g.a0, a1: g.a1 },
      setOpen(f) { state.open = f; const e = f * f * (3 - 2 * f); for (const p of pivots) p.rotation.y = p.userData.base + p.userData.dir * e * Math.PI * 0.5; },
      toggle() { state.target = state.target > 0.5 ? 0 : 1; },
      update(dt) { if (Math.abs(state.target - state.open) > 1e-3) { const s = Math.min(Math.abs(state.target - state.open), dt * (n > 1 ? 0.6 : 1.1)); this.setOpen(state.open + Math.sign(state.target - state.open) * s); } },
    };
    d.setOpen(0); return d;
  });
  return { group, interactive };
}

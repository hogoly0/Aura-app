// Tools for the things to do: take a moving part out of the finished furniture, fire, steam, running water, sounds with a place, switch plates.
import { THREE, B_, F, M, LIGHT, Batch, adaptGlow, at, loose, paint, Y } from './acts-base.js';
import { ACTS, act, every, audio, sfx, roomLight, lightOf, lightSwitch, seat, extraLamp } from './acts.js';
import { ROOMS, roomById } from './house.js';
export { THREE, F, M, LIGHT, at, loose, Y, ACTS, act, every, audio, sfx, roomLight, lightOf, seat, roomById };
export const PI = Math.PI, HP = PI / 2, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
export const PL = (c) => ({ c, s: 'plain' }), MT = (c) => ({ c, s: 'metal' }), CH = (c) => ({ c, s: 'chrome' }), WD = (c) => ({ c, s: 'wood' }), BR = MT('#c29a55');
/** frame of a piece of furniture: storey, x, z, rot (as given to put); y = height above the floor */
export const frameOf = (lvl, x, z, rot = 0, y = 0) => Object.assign(at(x, (Y[lvl] ?? 0) + y, z, rot), { rot, lvl });
/** local point of a frame in the world */
export const wp = (T, [x, y, z]) => [T.x + x * T.c + z * T.s, T.y + y, T.z - x * T.s + z * T.c];
export const nearEye = (p, eye, d = 9) => Math.abs(eye.y - 1.2 - p[1]) < 4.2 && Math.abs(eye.x - p[0]) < d && Math.abs(eye.z - p[2]) < d;

// ------------------------------------------------------------------ cutting: the triangles of a part leave the merged furniture and become an object of their own, with the very same vertices
const JOBS = [], batchOf = (lvl, shell) => (shell ? B_[lvl] : F[lvl]);
/**
 * cut(T, [x0, y0, z0, x1, y1, z1], { pivot, layers, col, not, sel, shell, mat }): everything that lies wholly inside this box (local to frame T) becomes a group that turns and moves about pivot.
 * col / not = only / never these colours; sel(x, y, z) = finer choice for every corner; shell = take it from the walls' batch instead of the furniture. The group is filled by runCuts().
 */
export function cut(T, box, { pivot = [0, 0, 0], layers = null, col = null, not = null, sel = null, shell = false, mat = null, parent = null } = {}) {
  const g = new THREE.Group(), p = wp(T, pivot); g.position.set(...p); g.rotation.set(0, T.rot || 0, 0, 'YXZ'); g.userData.rest = g.position.clone(); const b = batchOf(T.lvl, shell);
  const e = 1e-4, bx = box.map((v, i) => v + (i < 3 ? -e : e)), cs = [[bx[0], bx[2]], [bx[3], bx[2]], [bx[0], bx[5]], [bx[3], bx[5]]].map(([x, z]) => wp(T, [x, 0, z]));
  JOBS.push({ b, T, bx, g, layers, col: col && [col].flat(1).map(paint), not: not && [not].flat(1).map(paint), sel, mat, n: 0, lo: [Math.min(...cs.map((c) => c[0])), T.y + bx[1], Math.min(...cs.map((c) => c[2]))], hi: [Math.max(...cs.map((c) => c[0])), T.y + bx[4], Math.max(...cs.map((c) => c[2]))] });
  if (!parent) b.objects.push(g); return g;
}
export const batchPush = (lvl, o) => batchOf(lvl).objects.push(o);
/** does all cuts; call once, after everything has been furnished and before the batches are built */
export function runCuts() {
  for (const b of new Set(JOBS.map((j) => j.b))) { const js = JOBS.filter((j) => j.b === b); for (const [k, q] of Object.entries(b.g)) { const L = js.filter((j) => !j.layers || j.layers.includes(k)); if (!L.length || !q.n) continue; const { p, c } = q.a, out = L.map(() => null); let w = 0, run = 0; const same = (i, C) => c[i * 3] === (C[0] & 65535) && c[i * 3 + 1] === (C[1] & 65535) && c[i * 3 + 2] === (C[2] & 65535);
    const flush = (to) => { const n = to - run; if (n > 0 && w !== run) for (const [a, s] of [['p', 3], ['n', 4], ['c', 3], ['s', 1], ['g', 4]]) q.a[a].copyWithin(w * s, run * s, to * s); w += n; };
    for (let i = 0; i < q.n; i += 3) { let hit = -1; for (let m = 0; m < L.length && hit < 0; m++) { const j = L[m], { lo, hi, bx, T } = j; let ok = true; for (let v = i; ok && v < i + 3; v++) { const X = p[v * 3], H = p[v * 3 + 1], Z = p[v * 3 + 2]; if (X < lo[0] || X > hi[0] || H < lo[1] || H > hi[1] || Z < lo[2] || Z > hi[2]) { ok = false; break; } const dx = X - T.x, dz = Z - T.z, x = dx * T.c - dz * T.s, y = H - T.y, z = dx * T.s + dz * T.c; if (x < bx[0] || x > bx[3] || z < bx[2] || z > bx[5] || (j.sel && !j.sel(x, y, z))) ok = false; } if (ok && j.col && !j.col.some((C) => same(i, C))) ok = false; if (ok && j.not && j.not.some((C) => same(i, C))) ok = false; if (ok) hit = m; }
      if (hit >= 0) { const G = (out[hit] ||= new Batch('resz').to(k)); G.grow(3); for (const [a, s] of [['p', 3], ['n', 4], ['c', 3], ['s', 1], ['g', 4]]) G.a[a].set(q.a[a].subarray(i * s, (i + 3) * s), G.n * s); G.n += 3; flush(i); run = i + 3; } }
    out.forEach((G, m) => { if (!G) return; const j = L[m]; j.n += G.n / 3; const mesh = new THREE.Mesh(G.build(), j.mat || M[k]); mesh.castShadow = k === 'solid' || k === 'soft'; mesh.receiveShadow = k !== 'glow' && k !== 'glass'; if (k === 'glass' || k === 'sheer') mesh.renderOrder = 2; mesh.raycast = () => {};
      mesh.position.copy(j.g.userData.rest); mesh.rotation.y = j.T.rot || 0; mesh.updateMatrix(); mesh.matrix.invert(); mesh.matrixAutoUpdate = false; j.g.add(mesh); });
    flush(q.n); q.n = w; } }
  return JOBS.filter((j) => !j.n);
}
/** new movable thing in a frame: draw(b) in local coordinates; hidden until wanted if off */
export function thing(T, draw, { off = false, pos = [0, 0, 0], parent = null, shell = false } = {}) { const g = loose(draw), p = parent ? pos : wp(T, pos); g.position.set(...p); if (!parent) g.rotation.set(0, T.rot || 0, 0, 'YXZ'); g.visible = !off; g.traverse((o) => { o.raycast = () => {}; }); (parent ? parent.children : batchOf(T.lvl, shell).objects).includes(g) || (parent ? parent.add(g) : batchOf(T.lvl, shell).objects.push(g)); return g; }
/** hit box in a frame: c = middle, s = size, both local */
export const touch = (T, id, name, c, s, verb, on, x = {}) => act({ id, name, lvl: T.lvl, at: wp(T, c), size: s, rot: T.rot || 0, verb, on, ...x });
/** seat in a frame: c, s = hit box; eye = local eye point, yaw is added to the frame's front (0 = looks out over local +z) */
export const sitOn = (T, id, name, c, s, eye, { yaw = 0, pitch = 0, ...x } = {}) => seat({ id, name, lvl: T.lvl, at: wp(T, c), size: s, rot: T.rot || 0, eye: wp(T, eye), yaw: (T.rot || 0) + PI + yaw, pitch, ...x });

// ------------------------------------------------------------------ glide: a value that moves to its goal; f(value) only while it moves
export function glide(f, sec = 0.6, v = 0) { const q = { v, to: v, sec, go(t) { this.to = t; } }; every((dt) => { if (q.v === q.to) return; const s = dt / q.sec; q.v = q.v < q.to ? Math.min(q.to, q.v + s) : Math.max(q.to, q.v - s); f(ease(q.v), q.v); }); return q; }

// ------------------------------------------------------------------ fire, steam, water: small shaders on a sheet that turns towards the eye
const SHEET = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), T0 = { value: 0 }, DAY = { value: 1 }, NOISE = 'float h2(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }';
const OUTRO = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const BILL = 'uniform vec2 uS; varying vec2 u; void main(){ u = uv; vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 d = cameraPosition - c.xyz; d.y = 0.0; vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(d))); vec3 w = c.xyz + r * position.x * uS.x + vec3(0.0, position.y * uS.y, 0.0) + normalize(d) * 0.02; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }';
const sheet = (fs, u, add) => { const m = new THREE.Mesh(SHEET, new THREE.ShaderMaterial({ uniforms: { uT: T0, uDay: DAY, uK: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) }, uSeed: { value: 0 }, ...u }, vertexShader: BILL, fragmentShader: `uniform float uT, uK, uSeed, uDay; varying vec2 u; ${NOISE} ${fs}`, transparent: true, depthWrite: false, blending: add ? THREE.CustomBlending : THREE.NormalBlending, ...(add ? { blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : {}) })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 3; m.userData.plain = true; return m; };
let seeds = 1;
/** flame at a world point: w, h in metres; blue = gas; k (0 … 1) is set through .to(v) */
export function flame(lvl, p, w, h, { blue = false, shell = false, parent = null } = {}) {
  const m = sheet(blue ? `void main(){ float x = (u.x - 0.5) * 2.0, n = n2(vec2(u.x * 9.0 + uSeed, uT * 2.0)), top = (0.55 + 0.35 * n) * uK * sqrt(max(1.0 - x * x, 0.0)), t = abs(fract(u.x * 9.0) - 0.5); float a = smoothstep(top, top * 0.4, u.y + t * 0.25) * step(u.y, 0.98); vec3 c = mix(vec3(0.25, 0.75, 2.6), vec3(0.1, 0.22, 1.2), smoothstep(0.0, 0.6, u.y)); gl_FragColor = vec4(c * a * 0.9 * uK, 0.0);${OUTRO} }`
    : `void main(){ float t = uT * 1.15 + uSeed * 7.0; vec2 q = vec2((u.x - 0.5) * 2.0, u.y); q.x += (n2(vec2(uSeed, q.y * 2.2 - t * 1.6)) - 0.5) * 0.75 * q.y; float n = n2(vec2(q.x * 2.6 + uSeed * 3.0, q.y * 2.4 - t * 2.2)) * 0.62 + n2(vec2(q.x * 6.0, q.y * 5.0 - t * 3.4)) * 0.38; float body = 1.0 - abs(q.x) * mix(1.25, 2.6, q.y), top = 1.0 - q.y / max(uK, 0.02); float f = clamp(body, 0.0, 1.0) * clamp(top, 0.0, 1.0); f = smoothstep(0.16, 0.62, f * (0.75 + 0.85 * n)) * smoothstep(0.0, 0.07, u.y); vec3 c = mix(vec3(1.5, 0.22, 0.03), vec3(2.4, 1.1, 0.28), smoothstep(0.15, 0.75, f)); c = mix(c, vec3(2.8, 2.0, 1.0), smoothstep(0.7, 1.0, f) * (1.0 - u.y)); gl_FragColor = vec4(c * f * 0.95, 0.0);${OUTRO} }`, {}, true);
  m.position.set(...p); m.material.uniforms.uS.value.set(w, h); m.material.uniforms.uSeed.value = (seeds++ * 0.731) % 1; m.visible = false; const q = { m, k: 0, goal: 0, to(v) { this.goal = v; m.visible = true; } }; every((dt) => { if (q.k !== q.goal) { q.k += clamp(q.goal - q.k, -dt * 1.6, dt * 0.9); m.material.uniforms.uK.value = q.k; m.visible = q.k > 0.01; } }); (parent || { add: (o) => batchOf(lvl, shell).objects.push(o) }).add(m); return q;
}
/** steam or dust: rises (or spreads) from a world point */
export function steam(lvl, p, w, h, { c = [1.15, 1.17, 1.2], a = 0.34, parent = null } = {}) {
  const m = sheet(`uniform vec3 uC; uniform float uA; void main(){ float t = uT * 0.35 + uSeed * 9.0; vec2 q = vec2((u.x - 0.5) * 2.0, u.y); q.x += (n2(vec2(q.y * 2.0 - t * 1.8, uSeed * 5.0)) - 0.5) * 1.1 * q.y; float n = n2(vec2(q.x * 2.2 + 4.0, q.y * 2.6 - t * 2.4)) * 0.6 + n2(vec2(q.x * 5.0, q.y * 5.5 - t * 3.6)) * 0.4; float s = smoothstep(1.0, 0.2, abs(q.x) / (0.3 + 0.6 * u.y)) * smoothstep(0.0, 0.12, u.y) * smoothstep(1.0, 0.35, u.y); gl_FragColor = vec4(uC * uDay, s * smoothstep(0.25, 0.8, n) * uA * uK);${OUTRO} }`, { uC: { value: new THREE.Vector3(...c) }, uA: { value: a } }, false);
  m.position.set(...p); m.material.uniforms.uS.value.set(w, h); m.material.uniforms.uSeed.value = (seeds++ * 0.377) % 1; m.visible = false; const q = { m, k: 0, goal: 0, puff: 0, to(v) { this.goal = v; m.visible = true; }, burst() { this.k = 1; this.goal = 0; m.visible = true; } }; every((dt) => { if (q.k !== q.goal) { q.k += clamp(q.goal - q.k, -dt * 0.55, dt * 0.6); m.material.uniforms.uK.value = q.k; m.visible = q.k > 0.01; } }); (parent || { add: (o) => batchOf(lvl).objects.push(o) }).add(m); return q;
}
const WVS = 'varying vec2 u; varying vec3 vP, vN; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const wmat = (fs, u = {}) => new THREE.ShaderMaterial({ uniforms: { uT: T0, uDay: DAY, uK: { value: 1 }, ...u }, vertexShader: WVS, fragmentShader: `uniform float uT, uK, uDay; varying vec2 u; varying vec3 vP, vN; ${NOISE} ${fs}`, transparent: true, depthWrite: false, side: THREE.DoubleSide });
/** falling water from the world point p down by h, radius r (several threads for a shower: n, spread) */
export function stream(lvl, p, h, r = 0.007, { n = 1, spread = 0, out = 0, rot = 0, parent = null, col = [1, 1, 1] } = {}) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = rot; const mat = wmat(`void main(){ vec3 V = normalize(cameraPosition - vP); float rim = 1.0 - abs(dot(V, normalize(vN))), s = n2(vec2(u.x * 6.0, u.y * 5.0 + uT * 7.0)); vec3 c = mix(vec3(0.62, 0.74, 0.78), vec3(1.0), smoothstep(0.55, 0.95, s)) * vec3(${col.map((v) => v.toFixed(3))}); gl_FragColor = vec4(c * uDay, min(1.0, (0.3 + 0.35 * rim + 0.25 * s) * ${col[0] < 0.9 ? '1.8' : '1.0'}) * uK);${OUTRO} }`);
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = spread * Math.sqrt((i + 0.4) / n), len = h, x = Math.cos(a) * q, z = Math.sin(a) * q; const pts = [0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(x, -len * t, z + out * Math.sqrt(t))); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, r, 6), mat); m.raycast = () => {}; m.renderOrder = 3; g.add(m); }
  g.visible = false; const q = { g, k: 0, goal: 0, to(v) { this.goal = v; g.visible = true; } }; every((dt) => { if (q.k !== q.goal) { q.k += clamp(q.goal - q.k, -dt * 5, dt * 3.5); g.scale.y = Math.max(0.01, q.k); mat.uniforms.uK.value = q.k; g.visible = q.k > 0.02; } }); (parent || { add: (o) => batchOf(lvl).objects.push(o) }).add(g); return q;
}
/** still or bubbling water level: superellipse or box a x b half sizes; y is set with .m.position.y */
export function pond(lvl, p, a, b, { rot = 0, pow = 0.75, round = 40, bub = false, tint = [0.42, 0.62, 0.66], alpha = 0.55 } = {}) {
  const sh = new THREE.Shape(); for (let i = 0; i <= round; i++) { const t = (i / round) * TAU, c = Math.cos(t), s = Math.sin(t), x = Math.sign(c) * Math.abs(c) ** pow * a, z = Math.sign(s) * Math.abs(s) ** pow * b; i ? sh.lineTo(x, z) : sh.moveTo(x, z); } const geo = new THREE.ShapeGeometry(sh).rotateX(-HP), U = { uBub: { value: bub ? 1 : 0 }, uTint: { value: new THREE.Vector3(...tint) }, uAl: { value: alpha }, uDrop: { value: 0 } };
  const m = new THREE.Mesh(geo, wmat(`uniform float uBub, uAl, uDrop; uniform vec3 uTint; void main(){ vec2 p = vP.xz; float a = n2(p * 9.0 + uT * 0.8), b = n2(p * 14.0 - uT * 0.9), w = abs(a - b); float l = smoothstep(0.1, 0.0, w) * 0.35; vec3 c = uTint * (0.75 + 0.5 * a) + l; float al = uAl; if (uBub > 0.0) { vec2 q = p * 24.0; q.y += uT * 0.7; vec2 i = floor(q), f = fract(q) - 0.5; float r = h2(i + floor(uT * 0.8 + h2(i) * 3.0)), e = length(f - 0.25 * (vec2(h2(i + 3.0), h2(i + 9.0)) - 0.5)); float foam = smoothstep(0.42 * r, 0.42 * r - 0.12, e) * step(0.25, r) + 0.45 * smoothstep(0.45, 0.8, n2(p * 6.0 - uT * 0.5)); c = mix(c, vec3(0.95, 0.98, 1.0), foam * uBub * 0.8); al = mix(al, 0.92, foam * uBub); } vec3 V = normalize(cameraPosition - vP); float fr = pow(1.0 - abs(V.y), 4.0); gl_FragColor = vec4(mix(c, vec3(0.85), fr * 0.6) * uDay, min(1.0, al + fr * 0.3) * uK);${OUTRO} }`, U)); m.position.set(...p); m.rotation.y = rot; m.raycast = () => {}; m.renderOrder = 2; batchOf(lvl).objects.push(m); return { m, U };
}
every((dt, el) => { T0.value = el % 1000; DAY.value = 0.6 + 0.4 * clamp((LIGHT.uInEnv.value - 0.2) / 0.16); });

// ------------------------------------------------------------------ sounds that have a place
export const EYE = { x: 0, y: 0, z: 0 }; every((dt, el, eye) => { EYE.x = eye.x; EYE.y = eye.y; EYE.z = eye.z; });
/** how loud something at p is where one stands: storeys apart it is hardly heard */
export const heard = (p, reach = 3) => { const d = Math.hypot(p[0] - EYE.x, p[2] - EYE.z), dy = Math.abs(EYE.y - 1.3 - p[1]); return d > 22 ? 0 : (dy > 2.8 ? 0.06 : 1) / (1 + (d / reach) ** 2); };
/** one-shot sounds at a place: ping(p, (s) => { s.tone(…); s.noise(…) }) – all sfx, scaled by the distance */
export const ping = (p, fn, reach = 4) => { const k = heard(p, reach); if (k < 0.02 || !ACTS.heardOnce) return; fn({ tone: (f, d, g, t, dl) => sfx.tone(f, d, g * k, t, dl), noise: (d, f, g, t) => sfx.noise(d, f, g * k, t) }); };
let hiss = null; const hissBuf = (A) => { if (hiss) return hiss; hiss = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss; };
/** running sound at a place: kinds water, fire, gas, bubbles, hum, boil */
export function loopAt(p, kind, g = 0.2, reach = 2.6) {
  const q = { on: false, n: null, start() { this.on = true; }, stop() { this.on = false; }, set(v) { this.on = v; } }; let t = 0;
  every((dt) => { if (!q.on && !q.n) return; const k = q.on ? heard(p, reach) : 0; if (q.on && !q.n && k > 0.02) { const a = audio(); if (!a) return; const { A, out } = a, G = A.createGain(), N = []; G.gain.value = 0; G.connect(out); const ns = (f, Q, v, type = 'bandpass') => { const s = A.createBufferSource(), F = A.createBiquadFilter(), v2 = A.createGain(); s.buffer = hissBuf(A); s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = Q; v2.gain.value = v; s.connect(F).connect(v2).connect(G); s.start(0, Math.random()); N.push(s); }, os = (f, v, type = 'sine') => { const o = A.createOscillator(), v2 = A.createGain(); o.type = type; o.frequency.value = f; v2.gain.value = v; o.connect(v2).connect(G); o.start(); N.push(o); };
      if (kind === 'water') { ns(1900, 0.5, 0.5); ns(520, 1.2, 0.4); } else if (kind === 'shower') { ns(3800, 0.3, 0.55, 'highpass'); ns(1200, 0.5, 0.3); } else if (kind === 'fire') { ns(320, 0.4, 0.35, 'lowpass'); } else if (kind === 'gas') ns(2600, 0.7, 0.22); else if (kind === 'bubbles') { ns(380, 0.9, 0.9); ns(140, 0.8, 0.6, 'lowpass'); } else if (kind === 'boil') { ns(700, 1.4, 0.5); ns(3000, 0.6, 0.12); } else if (kind === 'crackle') { ns(4200, 0.8, 0.05); } else { os(98, 0.22, 'triangle'); os(196.6, 0.09); os(49, 0.2); ns(900, 0.5, 0.05); }
      q.n = { G, N, A }; }
    if (!q.n) return; q.n.G.gain.setTargetAtTime(k * g, q.n.A.currentTime, 0.12); if (!q.on) { const n = q.n; q.n = null; setTimeout(() => { n.N.forEach((s) => s.stop()); n.G.disconnect(); }, 600); return; }
    if (k > 0.05 && (t -= dt) < 0) { if (kind === 'fire') { t = 0.08 + Math.random() * 0.5; sfx.noise(0.02 + Math.random() * 0.03, 1200 + Math.random() * 2600, g * k * (0.5 + Math.random())); } else if (kind === 'crackle') { t = 0.2 + Math.random() * 0.7; sfx.noise(0.012, 3000, g * k * 0.7); } else if (kind === 'bubbles' || kind === 'boil') { t = 0.05 + Math.random() * 0.16; sfx.tone(240 + Math.random() * 520, 0.07, g * k * 0.25, 'sine'); } else t = 1; } }); return q;
}

// ------------------------------------------------------------------ light switches with their plates
/** plate on a wall of a room: side N S W E, along = x or z, kind = old (round porcelain, brass knob) or new (square plate) */
export function switchAt(room, side, along, kind = 'old', { y = 1.12, name, c = null } = {}) {
  const r = roomById[room], [x0, z0, x1, z1] = r.r, k = r.tiled && y < r.tiled ? 0.0125 : 0, T = side === 'N' ? at(along, r.y0 + y, z0 + k) : side === 'S' ? at(along, r.y0 + y, z1 - k, PI) : side === 'W' ? at(x0 + k, r.y0 + y, along, HP) : at(x1 - k, r.y0 + y, along, -HP); T.rot = { N: 0, S: PI, W: HP, E: -HP }[side]; T.lvl = r.lvl; const b = F[r.lvl], P = CH(c || '#f1ece0'); let k0;
  const disc = (g, R, za, zb, col, n = 20) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, e = ((i + 1) / n) * TAU, A = [Math.cos(a) * R, Math.sin(a) * R], E = [Math.cos(e) * R, Math.sin(e) * R], f = 0.86; g.quad([A[0], A[1], za], [E[0], E[1], za], [E[0], E[1], zb - 0.002], [A[0], A[1], zb - 0.002], col); g.quad([A[0], A[1], zb - 0.002], [E[0], E[1], zb - 0.002], [E[0] * f, E[1] * f, zb], [A[0] * f, A[1] * f, zb], col); g.tri([0, 0, zb], [A[0] * f, A[1] * f, zb], [E[0] * f, E[1] * f, zb], col); } };
  if (kind === 'old') { const s = b.to('soft').frame(T); disc(s, 0.04, 0.0005, 0.013, P); disc(s, 0.018, 0.013, 0.02, BR, 12); k0 = thing({ ...T, rot: T.rot }, (q) => { q.to().frame().box(-0.004, -0.014, 0.0, 0.004, 0.014, 0.014, BR, 'k'); }, { pos: [0, 0, 0.02] }); k0.rotation.z = 0; }
  else { const g = b.to().frame(T); g.box(-0.041, -0.041, 0.0005, 0.041, 0.041, 0.007, P, 'k'); k0 = thing({ ...T, rot: T.rot }, (q) => { q.to().frame().box(-0.027, -0.027, -0.004, 0.027, 0.027, 0.0045, P, 'k'); }, { pos: [0, 0, 0.007] }); }
  const turn = glide((v) => { if (kind === 'old') k0.rotation.z = v * HP; else k0.rotation.x = 0.09 - v * 0.18; }, 0.12); if (kind !== 'old') k0.rotation.x = 0.09;
  const d = lightSwitch({ room, at: wp(T, [0, 0, 0.03]), rot: T.rot, name: name || `villanykapcsoló` }), on = d.toggle; d.toggle = () => { on.call(d); turn.go(lightOf(room) > 0.3 ? 0 : 1); }; return d;
}
void ROOMS; void adaptGlow;

// ------------------------------------------------------------------ things many homes have
import { world, poster } from './acts-base.js';
/** frame of a piece of furniture by its name; y = its own height above the floor */
export const itemAt = (room, id, y = null) => { const r = roomById[room], i = world.items.find((q) => q.room === room && q.id === id); if (!i) throw new Error(`no furniture ${room} ${id}`); return Object.assign(at(i.x, y !== null ? r.y0 + y : i.on ? i.y0 : r.y0, i.z, i.rot), { rot: i.rot, lvl: i.lvl, room, w: i.w, d: i.d, y1: i.y1 }); };
/** glowing embers: shine by themselves, also with the lamps off */
export const EMBER = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.5, 1.3) });
/** sit where one looks: w = usable width, h = height of the eye, z = local depth of the eye, avoid = local x of people sitting there */
export function settle(room, id, name, { w = 0, h = 1.16, z = 0.06, size = null, c = null, yaw = 0, pitch = -0.05, avoid = [], key = null, T = itemAt(room, id), verb } = {}) {
  const S = size || [Math.max(0.5, T.w - 0.1), 0.62, Math.max(0.5, T.d - 0.1)], q = { eye: [0, 0, 0] }, d = seat({ id: key || `ul-${room}-${id}`, name, lvl: T.lvl, at: wp(T, c || [0, 0.55, 0]), size: S, rot: T.rot, eye: q.eye, yaw: T.rot + PI + yaw, pitch, ...(verb ? { verb } : {}) }), on = d.toggle;
  d.toggle = () => { const dx = EYE.x - T.x, dz = EYE.z - T.z; let x = clamp(dx * T.c - dz * T.s, -w / 2, w / 2); for (const a of avoid) if (Math.abs(x - a) < 0.6) { const k = [a - 0.62, a + 0.62].filter((v) => Math.abs(v) <= w / 2 + 0.01 && !avoid.some((e) => e !== a && Math.abs(e - v) < 0.5)).sort((p, r) => Math.abs(p - x) - Math.abs(r - x)); if (k.length) x = k[0]; } q.eye.splice(0, 3, ...wp(T, [x, h, z])); sfx.noise(0.16, 420, 0.16, 'lowpass'); on.call(d); }; d.T = T; return d;
}
/** open fire in a chimney piece: flames at the local points [x, y, z, w, h], glow = the group of embers; starts burning if lit */
export function hearth(T, id, name, { flames, ember = null, c, s, lit = true, lamp = null, sound = 0.3, verb = ['meggyújtom', 'eloltom'], shell = false }) {
  const L = flames.map(([x, y, z, w, h]) => flame(T.lvl, wp(T, [x, y, z]), w, h, { shell })), P = wp(T, c), snd = loopAt(P, 'fire', sound), set = (v) => { L.forEach((f) => f.to(v ? 1 : 0)); if (ember) ember.visible = !!v; snd.set(!!v); if (lamp) extraLamp(lamp.room, v ? wp(T, lamp.p) : null, lamp.c || '#ff9440', lamp.k || 1.5); };
  const d = touch(T, id, name, c, s, (q) => (q.on ? verb[1] : verb[0]), (q) => { q.on = !q.on; set(q.on); if (q.on) { sfx.noise(0.35, 2400, 0.35); sfx.noise(0.5, 300, 0.4, 'lowpass'); } else sfx.noise(0.9, 3200, 0.22); }); d.on = lit; if (lit) { L.forEach((f) => { f.k = f.goal = 1; f.m.visible = true; f.m.material.uniforms.uK.value = 1; }); set(true); } return d;
}
/** a tap: the water runs from the local point p down by h; steam = hot */
export function tapAt(T, id, name, p, h, { c = null, s = [0.4, 0.42, 0.4], hot = false, r = 0.0065, verb = ['megnyitom', 'elzárom'] } = {}) {
  const W = stream(T.lvl, wp(T, p), h, r), S = loopAt(wp(T, p), 'water', 0.16), V = hot ? steam(T.lvl, wp(T, [p[0], p[1] - h, p[2]]), 0.34, 0.5, { a: 0.22 }) : null;
  return touch(T, id, name, c || [p[0], p[1] - 0.05, p[2]], s, (d) => (d.on ? verb[1] : verb[0]), (d) => { d.on = !d.on; W.to(d.on ? 1 : 0); S.set(d.on); V?.to(d.on ? 1 : 0); sfx.noise(0.05, 1800, 0.2); });
}
/** bath: runs full (level y0 -> y1 with half sizes a0, b0 -> a1, b1), then drains; tap at p */
export function bathAt(T, id, { p, y0, y1, A, B, pow = 0.78, name = 'fürdőkád', c = [0, 0.62, 0], s = null, foam = true }) {
  const P = wp(T, p), W = stream(T.lvl, P, p[1] - y0, 0.011), S = loopAt(P, 'water', 0.24), V = steam(T.lvl, wp(T, [0, y0 + 0.1, 0]), 1.0, 0.9, { a: 0.26 }), Q = pond(T.lvl, wp(T, [0, y0, 0]), 1, 1, { rot: T.rot, pow, tint: [0.5, 0.68, 0.7] }), dr = loopAt(P, 'bubbles', 0.14); Q.m.visible = false; let lv = 0, st = 0; if (foam) Q.U.uBub.value = 0;
  const show = () => { Q.m.visible = lv > 0.01; Q.m.position.y = T.y + y0 + (y1 - y0) * lv; Q.m.scale.set(A[0] + (A[1] - A[0]) * lv, 1, B[0] + (B[1] - B[0]) * lv); if (foam) Q.U.uBub.value = clamp(lv * 1.4 - 0.4) * 0.75; W.g.scale.y = Math.max(0.05, W.k * (1 - (lv * (y1 - y0)) / (p[1] - y0))); };
  every((dt) => { if (!st) return; const o = lv; lv = clamp(lv + (st > 0 ? dt / 14 : -dt / 7)); show(); if (st > 0 && lv === 1 && o < 1) { st = 0; W.to(0); S.stop(); d.on = false; } if (st < 0 && lv === 0) { st = 0; dr.stop(); V.to(0); } });
  const d = touch(T, id, name, c, s || [T.w ?? 1.6, 0.5, T.d ?? 0.7], () => (st > 0 ? 'elzárom a csapot' : st < 0 ? 'bedugom a lefolyót' : lv > 0.5 ? 'leengedem a vizet' : 'megengedem a vizet'), () => { sfx.noise(0.05, 1800, 0.2); if (st > 0) { st = 0; W.to(0); S.stop(); } else if (st < 0) { st = 0; dr.stop(); } else if (lv > 0.5) { st = -1; dr.start(); V.to(0); } else { st = 1; W.to(1); S.start(); V.to(1); } d.on = st > 0; }); d.level = () => lv; return d;
}
/** walk-in shower: head at p, floor h below */
export function showerAt(T, id, p, h, { n = 16, spread = 0.11, c = null, s = [1.0, 1.6, 1.0], name = 'zuhany' } = {}) { const W = stream(T.lvl, wp(T, p), h, 0.0032, { n, spread }), S = loopAt(wp(T, p), 'shower', 0.22), V = steam(T.lvl, wp(T, [p[0], p[1] - h, p[2]]), 1.0, 2.0, { a: 0.28 }); return touch(T, id, name, c || [p[0], p[1] - h / 2, p[2]], s, (d) => (d.on ? 'elzárom' : 'megnyitom'), (d) => { d.on = !d.on; W.to(d.on ? 1 : 0); S.set(d.on); V.to(d.on ? 1 : 0); sfx.noise(0.06, 1500, 0.25); }); }
/** gas or electric ring with a kettle that boils: rings = [[x, z, r]], y = top; spout = where the steam comes out */
export function cooker(T, id, name, { rings, y, spout = null, whistle = false, gas = true, c, s, pot = null }) {
  const L = gas ? rings.map(([x, z, r]) => flame(T.lvl, wp(T, [x, y, z]), r * 2, 0.045, { blue: true })) : [], G = gas ? [] : rings.map(([x, z, r]) => thing(T, (b) => { b.to('soft').frame().lathe([[r, 0], [r * 0.55, 0.0005]], 0, 0, '#ff5a2a', 26); b.to('soft').lathe([[r * 0.45, 0], [0.001, 0.0005]], 0, 0, '#ff5a2a', 20); }, { off: true, pos: [x, y, z] })); for (const g of G) g.traverse((o) => { if (o.isMesh) o.material = EMBER; });
  const P = wp(T, c), S = loopAt(P, gas ? 'gas' : 'hum', gas ? 0.16 : 0.03), Bo = loopAt(P, 'boil', 0.16), V = steam(T.lvl, wp(T, spout || pot), 0.26, 0.55, { a: 0.5 }); let t = 0, w = 0;
  every((dt) => { if (!d.on) return; t += dt; if (t > 5 && !Bo.on) { Bo.start(); V.to(1); } if (whistle && t > 7 && w < 3 && (t - 7) / 1.7 > w) { w++; ping(P, (q) => { q.tone(1880, 1.5, 0.05); q.tone(2510, 1.45, 0.025, 'sine', 0.05); }); } });
  const d = touch(T, id, name, c, s, (q) => (q.on ? 'elzárom' : gas ? 'meggyújtom a gázt' : 'bekapcsolom'), (q) => { q.on = !q.on; t = w = 0; L.forEach((f) => f.to(q.on ? 1 : 0)); G.forEach((g) => { g.visible = q.on; }); S.set(q.on); if (q.on) { if (gas) { [0, 0.09, 0.18].forEach((k) => sfx.tone(3100, 0.02, 0.12, 'square', k)); sfx.noise(0.3, 900, 0.3); } else sfx.click(); } else { Bo.stop(); V.to(0); sfx.click(); } }); return d;
}
/** record on a turntable: the disc is cut out, gets a mark that shows the turning; q = player() */
export function discAt(T, box, pivot, q, { mark = '#e9d6a4', r = 0.045, shine = 0.14 } = {}) {
  const g = cut(T, box, { pivot }), m = thing(T, (b) => { const s = b.to().frame(), y = box[4] - pivot[1] + 0.0008; s.quad([-0.006, y, r * 0.9], [0.006, y, r * 0.9], [0.006, y, r * 0.35], [-0.006, y, r * 0.35], PL(mark)); for (const a of [0.4, 3.5]) { const C = Math.cos(a), S = Math.sin(a), n = 0.018; s.quad([C * r * 1.15 - S * n * 0.4, y, S * r * 1.15 + C * n * 0.4], [C * shine - S * n, y, S * shine + C * n], [C * shine + S * n, y, S * shine - C * n], [C * r * 1.15 + S * n * 0.4, y, S * r * 1.15 - C * n * 0.4], CH('#3a3836')); } }, { parent: g }); void m; let v = 0; every((dt) => { v += ((q.on ? 1 : 0) - v) * Math.min(1, dt * 2.5); if (v > 0.004) g.rotation.y -= dt * v * 3.6; }); return g;
}
/** a turning crank or anything that goes round k times */
export const crank = (g, axis, turns = 4, sec = 1.4) => { let t = 1e9; every((dt) => { if (t >= sec) return; t += dt; g.rotation[axis] = ease(clamp(t / sec)) * TAU * turns; }); return () => { t = 0; for (let i = 0; i < turns * 3; i++) sfx.noise(0.02, 1500, 0.12); }; };
export { poster, world, extraLamp };

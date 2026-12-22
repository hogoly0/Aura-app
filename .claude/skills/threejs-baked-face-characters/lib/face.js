// Face artwork, drawn as crisp 2D vector art in *head-local units*, then
// projected onto the head when the head texture is baked.
// Coordinates: x right (+ = character's left, viewer's right), y up, origin =
// head centre. Default numbers were measured from the reference turnaround.

export const FACE_DEFAULTS = {
  ink: '#3e1e15',          // eye outline / pupil / brows / nose / mouth
  sclera: '#fbf6ef',
  highlight: '#ffffff',
  eyeX: 0.355, eyeY: -0.03,  // eye centre (mirrored)
  eyeRX: 0.228, eyeRY: 0.245, // outer ellipse radii (incl. outline)
  outline: 0.03,
  pupilRX: 0.135, pupilRY: 0.155,
  pupilDX: 0.04, pupilDY: -0.02, // pupil offset (DX toward the nose)
  hlR: 0.04, hlDX: 0.045, hlDY: 0.058,  // catch-light
  hl2R: 0.0,                // optional 2nd small catch-light
  browX: 0.34, browY: 0.32, browW: 0.24, browThick: 0.075, browArch: 0.045, browTilt: 0,
  noseY: -0.215, noseW: 0.075, noseH: 0.055,
  mouthY: -0.285, mouthW: 0.085, mouthDepth: 0.05, mouthStroke: 0.022, mouthStem: 0.04,
  eyePatch: null,           // e.g. '#2a2a30' for a panda
  blush: null,              // e.g. 'rgba(255,120,120,0.35)'
  freckles: null,           // e.g. 'rgba(150,80,45,0.55)': a dusting of dots over each cheek + nose bridge
  brows: true, nose: 'cat', mouth: 'cat', // set 'none' / false to drop a feature (e.g. a 3D beak replaces nose + mouth)
  expression: 'neutral',    // neutral | happy | blink | surprised | wink | sad | stern | calm | smirk
  // ── "adult / serious" options (see the *Adult presets) ──
  eyeStyle: 'round',        // round (toy) | almond (serious: lidded, coloured iris)
  eyeTilt: 0.12,            // almond: outer corner up (radians)
  eyeUpper: 0.85, eyeLower: 0.55, // almond: curve heights of the top / bottom lids (x eyeRY)
  iris: '#c98a2b', irisDark: '#6b3d10', irisR: 0.8, // almond: iris colour, rim colour, radius (x eyeRY)
  pupil: 'round',           // almond: round | slit
  pupilW: 0.035,            // slit half-width
  lidDrop: 0.28,            // almond: how far the upper lid comes down over the iris (0..1 of eyeRY)
  irisLight: null,          // almond: lighter iris centre (optional)
  crease: null,             // almond: lid-crease line colour, e.g. 'rgba(60,30,15,0.5)'
  lidThick: 0.034,          // almond: heavy upper lid line
  browStyle: 'crescent',    // crescent (toy) | wedge (thick inner end, tapering, stern)
  browColor: null,          // brows in their own colour (e.g. a dark fur tone instead of ink)
  shade: null,              // soft brow-ridge shadow over the eyes, e.g. 'rgba(60,30,15,0.28)'
  whiskerDots: null,        // e.g. '#7a3c18' -> 3 rows of whisker-pad dots on the muzzle
  roundIris: null,          // round eyes: iris colour (pupil stays ink), e.g. '#6b3a22'
  lipColor: null,           // mouth 'lips': fill colour
  mouthDown: 0.02,          // flat mouth: how much the corners drop (negative = smile)
  lidFlick: 1,              // almond: outer-corner flick (1 = eyeliner-like, 0 = none -> masculine)
  scar: null,               // e.g. { x0: 0.2, y0: 0.27, x1: 0.36, y1: -0.14, color: '#c9a291', w: 0.018 } (drawn over the eye)
};

/**
 * Draw the face into a canvas that spans x∈[-SPAN,SPAN], y∈[-SPAN,SPAN].
 * Returns {canvas, span}. Transparent where there is no face paint.
 */
export function drawFace(opts = {}, size = 2048, span = 0.85) {
  const f = { ...FACE_DEFAULTS, ...opts };
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  // head units -> pixels (y up)
  const s = size / (2 * span);
  g.translate(size / 2, size / 2);
  g.scale(s, -s);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (f.blush) {
    for (const side of [-1, 1]) {
      const grd = g.createRadialGradient(side * (f.eyeX + 0.12), f.eyeY - 0.27, 0, side * (f.eyeX + 0.12), f.eyeY - 0.27, 0.13);
      grd.addColorStop(0, f.blush); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.beginPath(); g.ellipse(side * (f.eyeX + 0.12), f.eyeY - 0.27, 0.15, 0.1, 0, 0, Math.PI * 2); g.fill();
    }
  }

  if (f.freckles) { // fixed (deterministic) dusting so every bake matches
    g.fillStyle = f.freckles;
    const D = [[0.02, 0.0, 0.017], [0.07, 0.035, 0.014], [0.11, -0.01, 0.016], [0.05, -0.05, 0.013], [0.15, 0.03, 0.012], [0.1, -0.065, 0.012], [0.17, -0.035, 0.013]];
    for (const side of [-1, 1]) for (const [dx, dy, r] of D) {
      g.beginPath(); g.arc(side * (f.eyeX - 0.04 + dx), f.eyeY - 0.24 + dy, r, 0, Math.PI * 2); g.fill();
    }
  }

  if (f.wrinkles) { // age: crow's feet + a soft line under each eye + smile folds
    g.strokeStyle = f.wrinkles; g.lineWidth = 0.011;
    for (const s of [-1, 1]) {
      const ox = s * (f.eyeX + f.eyeRX + 0.025);
      for (const a of [0.45, 0, -0.45]) { g.beginPath(); g.moveTo(ox, f.eyeY + a * 0.06); g.lineTo(ox + s * 0.055, f.eyeY + a * 0.16); g.stroke(); }
      g.beginPath(); g.ellipse(s * f.eyeX, f.eyeY - f.eyeRY * 0.72, f.eyeRX * 0.85, f.eyeRY * 0.5, 0, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
      g.beginPath(); g.moveTo(s * 0.11, f.mouthY + 0.075); g.quadraticCurveTo(s * 0.17, f.mouthY + 0.02, s * 0.15, f.mouthY - 0.05); g.stroke();
    }
  }
  if (f.eyePatch) {
    g.fillStyle = f.eyePatch;
    for (const side of [-1, 1]) {
      g.save(); g.translate(side * (f.eyeX + 0.03), f.eyeY - 0.04); g.rotate(side * 0.45);
      g.beginPath(); g.ellipse(0, 0, f.eyeRX * 1.35, f.eyeRY * 1.45, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  if (f.shade) {
    for (const side of [-1, 1]) {
      const sx = side * f.eyeX, sy = f.eyeY + f.eyeRY * 0.55;
      const grd = g.createRadialGradient(sx, sy, 0, sx, sy, f.eyeRX * 1.5);
      grd.addColorStop(0, f.shade); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.save(); g.translate(sx, sy); g.scale(1, 0.62);
      g.beginPath(); g.arc(0, 0, f.eyeRX * 1.5, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  if (f.whiskerDots) {
    g.fillStyle = f.whiskerDots;
    for (const side of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - (r === 2 ? 1 : 0); k++) {
      g.beginPath(); g.arc(side * (0.1 + k * 0.045 + r * 0.012), f.mouthY + 0.045 - r * 0.035, 0.0085, 0, Math.PI * 2); g.fill();
    }
  }
  for (const side of [-1, 1]) {
    const closed = f.expression === 'blink' || (f.expression === 'wink' && side === 1);
    const happy = f.expression === 'happy';
    drawEye(g, f, side, closed ? 'closed' : happy ? 'happy' : f.expression === 'surprised' ? 'surprised' : 'open');
    if (f.brows !== false) drawBrow(g, f, side);
  }
  if (f.scar) {
    const S = f.scar, w = S.w || 0.018;
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(40,20,12,0.35)'; g.lineWidth = w * 1.9;
    g.beginPath(); g.moveTo(S.x0, S.y0); g.lineTo(S.x1, S.y1); g.stroke();
    g.strokeStyle = S.color || '#c9a291'; g.lineWidth = w;
    g.beginPath(); g.moveTo(S.x0, S.y0); g.lineTo(S.x1, S.y1); g.stroke();
  }
  if (f.nose !== 'none') drawNose(g, f);
  if (f.mouth !== 'none') drawMouth(g, f);
  return { canvas: c, span };
}

function drawEye(g, f, side, mode) {
  if (f.eyeStyle === 'almond') return drawAlmondEye(g, f, side, mode);
  const cx = side * f.eyeX, cy = f.eyeY;
  g.fillStyle = f.ink; g.strokeStyle = f.ink;
  if (mode === 'closed' || mode === 'happy') {
    // closed: downward arc;  happy: upward ^ arc
    g.lineWidth = f.outline * 1.9;
    if (f.eyePatch) g.strokeStyle = f.sclera; // dark-on-dark would vanish (panda)
    g.beginPath();
    const up = mode === 'happy' ? 1 : -1;
    g.moveTo(cx - f.eyeRX * 0.8, cy - up * f.eyeRY * 0.05);
    g.quadraticCurveTo(cx, cy + up * f.eyeRY * 0.55, cx + f.eyeRX * 0.8, cy - up * f.eyeRY * 0.05);
    g.stroke();
    return;
  }
  const k = mode === 'surprised' ? 1.06 : 1;
  // outline (ink ellipse) then sclera inset
  g.beginPath(); g.ellipse(cx, cy, f.eyeRX * k, f.eyeRY * k, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = f.sclera;
  g.beginPath(); g.ellipse(cx, cy, f.eyeRX * k - f.outline, f.eyeRY * k - f.outline, 0, 0, Math.PI * 2); g.fill();
  // pupil, clipped to the sclera so it can kiss the outline like the reference
  g.save();
  g.beginPath(); g.ellipse(cx, cy, f.eyeRX * k - f.outline * 0.5, f.eyeRY * k - f.outline * 0.5, 0, 0, Math.PI * 2); g.clip();
  const pk = mode === 'surprised' ? 0.7 : 1;
  const px = cx - side * f.pupilDX, py = cy + f.pupilDY;
  g.fillStyle = f.roundIris || f.ink; // roundIris: brown iris ring around a darker pupil (reference: sweater boy)
  g.beginPath(); g.ellipse(px, py, f.pupilRX * pk, f.pupilRY * pk, 0, 0, Math.PI * 2); g.fill();
  if (f.roundIris) { g.fillStyle = f.ink; g.beginPath(); g.ellipse(px, py - f.pupilRY * 0.05, f.pupilRX * pk * 0.58, f.pupilRY * pk * 0.6, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
  // catch-lights (same light direction for both eyes = up-right)
  g.fillStyle = f.highlight;
  g.beginPath(); g.arc(px + f.hlDX * pk, py + f.hlDY * pk, f.hlR, 0, Math.PI * 2); g.fill();
  if (f.hl2R > 0) { g.beginPath(); g.arc(px - f.hlDX * 0.8, py - f.hlDY * 0.9, f.hl2R, 0, Math.PI * 2); g.fill(); }
  if (f.lid && mode === 'open') { // villain: heavy upper lid (lid = share of the eye it covers) slanting down toward the nose + a raised lower lid
    const rx = f.eyeRX * k + 0.004, ry = f.eyeRY * k + 0.004, sl = (f.lidTilt ?? 0.3) * side, yl = cy + ry - f.lid * 2 * ry, at = (x) => yl + (x - cx) * sl;
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = f.lidColor; g.beginPath(); g.moveTo(cx - rx, at(cx - rx)); g.lineTo(cx + rx, at(cx + rx)); g.lineTo(cx + rx, cy + ry * 1.1); g.lineTo(cx - rx, cy + ry * 1.1); g.fill();
    g.strokeStyle = f.ink; g.lineWidth = f.outline * 2; g.beginPath(); g.moveTo(cx - rx, at(cx - rx)); g.lineTo(cx + rx, at(cx + rx)); g.stroke();
    if (f.lidLow) { const y2 = cy - ry + f.lidLow * 2 * ry; g.fillStyle = f.lidColor; g.fillRect(cx - rx, cy - ry * 1.1, rx * 2, y2 - cy + ry * 1.1); g.lineWidth = f.outline; g.beginPath(); g.moveTo(cx - rx, y2); g.lineTo(cx + rx, y2); g.stroke(); }
    g.restore();
    if (f.bags) { g.strokeStyle = f.bags; g.lineWidth = 0.014; g.beginPath(); g.ellipse(cx, cy - ry * 0.45, rx * 0.95, ry * 0.85, 0, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  }
  if (f.lashes) { // girl: little curved lash flicks off the outer-upper rim (angles from the outer corner, radians)
    g.strokeStyle = f.ink; g.lineCap = 'round'; g.lineWidth = f.lashW ?? f.outline * 0.9;
    for (const a of f.lashAngles || [0.25, 0.6, 0.95]) {
      const bx = cx + side * f.eyeRX * k * Math.cos(a), by = cy + f.eyeRY * k * Math.sin(a);
      const nx = side * Math.cos(a) / f.eyeRX, ny = Math.sin(a) / f.eyeRY, nl = Math.hypot(nx, ny), L = f.lashes;
      const tx = bx + (nx / nl) * L + side * L * 0.35, ty = by + (ny / nl) * L * 0.7;
      g.beginPath(); g.moveTo(bx - (nx / nl) * 0.004, by - (ny / nl) * 0.004); g.quadraticCurveTo(bx + (nx / nl) * L * 0.6, by + (ny / nl) * L * 0.6, tx, ty); g.stroke();
    }
  }
}

function drawBrow(g, f, side) {
  // fat crescent: thick in the middle, tapering to rounded tips (reference brows)
  const cx = side * f.browX, cy = f.browY + (f.expression === 'surprised' ? 0.05 : 0) + (f.expression === 'sad' ? -0.01 : 0);
  const hw = f.browW / 2, t = f.browThick, arch = f.browArch;
  const ex = f.expression;
  const tilt = (ex === 'sad' ? -0.08 : ex === 'angry' ? 0.12 : f.browTilt + (ex === 'stern' ? 0.08 : ex === 'calm' ? -0.04 : ex === 'smirk' ? side * 0.07 : 0)) * side;
  g.save(); g.translate(cx, cy); g.rotate(tilt);
  const N = 40, top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    const s = -1 + 2 * i / N;
    const x = s * hw, y = arch * (1 - s * s);
    const u = (side * s + 1) / 2; // 0 = inner (nose) end, 1 = outer end
    const th = f.browStyle === 'wedge' ? t * (1 - 0.72 * u) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 8))) / 2 + 0.002 : t * (1 - 0.6 * s * s) / 2;
    // normal of the centre curve
    const dy = -2 * arch * s / hw, len = Math.hypot(1, dy);
    top.push([x - dy / len * th, y + th / len]);
    bot.push([x + dy / len * th, y - th / len]);
  }
  g.fillStyle = f.browColor || f.ink;
  g.beginPath();
  top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]);
  g.closePath(); g.fill();
  const tipR = t * 0.4 / 2;
  if (f.browStyle !== 'wedge') for (const s of [-1, 1]) { g.beginPath(); g.arc(s * hw, 0, tipR, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

function drawNose(g, f) {
  const y = f.noseY, w = f.noseW, h = f.noseH;
  g.fillStyle = f.ink;
  g.beginPath();
  g.moveTo(-w, y + h * 0.5);
  g.bezierCurveTo(-w * 0.95, y + h * 1.05, w * 0.95, y + h * 1.05, w, y + h * 0.5);
  g.bezierCurveTo(w * 0.85, y, w * 0.25, y - h * 0.55, 0, y - h * 0.6);
  g.bezierCurveTo(-w * 0.25, y - h * 0.55, -w * 0.85, y, -w, y + h * 0.5);
  g.fill();
}

function drawMouth(g, f) {
  const y = f.mouthY, w = f.mouthW, d = f.mouthDepth;
  g.strokeStyle = f.ink; g.lineWidth = f.mouthStroke;
  const top = f.noseY - f.noseH * 0.5;
  if (f.mouth === 'grin' && f.expression !== 'sad' && f.expression !== 'surprised') {
    // open D smile: flat-ish top lip, round bottom, tongue in the lower half (clipped to the mouth)
    const h = w * (f.expression === 'happy' ? 1.25 : 1.0);
    g.save(); g.fillStyle = f.ink; g.beginPath();
    g.moveTo(-w, y + h * 0.18); g.quadraticCurveTo(0, y + h * 0.02, w, y + h * 0.18);
    g.bezierCurveTo(w * 0.9, y - h * 0.95, -w * 0.9, y - h * 0.95, -w, y + h * 0.18); g.closePath(); g.fill(); g.clip();
    g.fillStyle = f.tongue || '#e2736b'; g.beginPath(); g.ellipse(0, y - h * 0.72, w * 0.62, h * 0.42, 0, 0, Math.PI * 2); g.fill();
    g.restore(); return;
  }
  if (f.mouth === 'smile' || f.mouth === 'lips') {
    // human mouths (no philtrum stem). smile: one arc (toy). lips: soft filled lips + parting line (adult)
    const ex = f.expression;
    const curve = ex === 'happy' ? 1.7 : ex === 'sad' ? -0.8 : ex === 'surprised' ? 0 : ex === 'stern' ? -0.25 : ex === 'smirk' ? 0.4 : 1;
    if (ex === 'surprised') { g.fillStyle = f.ink; g.beginPath(); g.ellipse(0, y - 0.01, w * 0.45, w * 0.6, 0, 0, Math.PI * 2); g.fill(); return; }
    if (f.mouth === 'lips') {
      g.fillStyle = f.lipColor || 'rgba(160,70,70,0.55)';
      g.beginPath(); g.moveTo(-w * 1.6, y);
      g.bezierCurveTo(-w * 0.9, y + d * 1.1, -w * 0.3, y + d * 1.3, 0, y + d * 0.8);
      g.bezierCurveTo(w * 0.3, y + d * 1.3, w * 0.9, y + d * 1.1, w * 1.6, y);
      g.bezierCurveTo(w * 0.9, y - d * 1.9, -w * 0.9, y - d * 1.9, -w * 1.6, y);
      g.fill();
    }
    const sm = ex === 'smirk' ? 1 : 0;
    g.strokeStyle = f.ink; g.lineWidth = f.mouthStroke;
    g.beginPath(); g.moveTo(-w * 1.6, y + d * 0.2 * curve);
    g.quadraticCurveTo(0, y - d * 1.2 * curve, w * 1.6, y + d * 0.2 * curve + sm * d * 0.9); g.stroke();
    return;
  }
  if (f.expression === 'surprised') {
    g.beginPath(); g.moveTo(0, top); g.lineTo(0, y + 0.01); g.stroke();
    g.fillStyle = f.ink; g.beginPath(); g.ellipse(0, y - 0.03, 0.035, 0.045, 0, 0, Math.PI * 2); g.fill();
    return;
  }
  if (f.mouth === 'flat') {
    // adult muzzle: short philtrum, then two near-straight lips whose corners drop a little
    const dn = f.mouthDown + (f.expression === 'sad' ? 0.03 : f.expression === 'happy' || f.expression === 'calm' ? -0.02 : 0);
    g.beginPath(); g.moveTo(0, top); g.lineTo(0, y + 0.01); g.stroke();
    for (const sd of [-1, 1]) {
      const sm = f.expression === 'smirk' && sd === 1 ? -0.035 : 0;
      g.beginPath(); g.moveTo(0, y + 0.01);
      g.bezierCurveTo(sd * w * 0.6, y - d * 0.35, sd * w * 1.4, y - d * 0.35 - (dn + sm) * 0.5, sd * w * 2.1, y - dn - sm);
      g.stroke();
    }
    return;
  }
  // stem from nose, then the cat "ω" — two arcs meeting under the nose
  g.beginPath(); g.moveTo(0, top); g.lineTo(0, y + 0.005); g.stroke();
  const sad = f.expression === 'sad' ? -1 : 1;
  g.beginPath();
  g.moveTo(-w * 2 + w * 0.05, y + d * 0.55 * sad);
  g.bezierCurveTo(-w * 1.85, y - d * 1.1 * sad, -w * 0.1, y - d * 1.1 * sad, 0, y + 0.005);
  g.bezierCurveTo(w * 0.1, y - d * 1.1 * sad, w * 1.85, y - d * 1.1 * sad, w * 2 - w * 0.05, y + d * 0.55 * sad);
  g.stroke();
}

// ── serious / adult eye: almond shape, coloured iris, heavy upper lid ──
// Local frame: +x = outer corner, eye centred at 0. Expressions mostly move the lids.
function almondPath(g, w, up, lo) {
  g.beginPath();
  g.moveTo(-w, 0);
  g.bezierCurveTo(-w * 0.55, up * 1.33, w * 0.45, up * 1.33, w, 0);
  g.bezierCurveTo(w * 0.45, -lo * 1.33, -w * 0.55, -lo * 1.33, -w, 0);
  g.closePath();
}
function drawAlmondEye(g, f, side, mode) {
  const w = f.eyeRX, h = f.eyeRY;
  const ex = f.expression;
  const lo = h * f.eyeLower * (ex === 'calm' || ex === 'happy' || ex === 'smirk' ? 0.75 : 1);
  const up = h * f.eyeUpper;
  // the visible opening's top IS the upper lid: lidDrop lowers it (0 = wide, 1 = shut)
  const drop = clamp01(f.lidDrop + (ex === 'stern' ? 0.17 : ex === 'calm' ? 0.36 : ex === 'smirk' ? 0.12 : ex === 'sad' ? 0.15 : ex === 'surprised' ? -0.3 : 0));
  const lid = up * (1 - drop);
  if (ex === 'wink' && side === 1) mode = 'closed';
  g.save();
  g.translate(side * f.eyeX, f.eyeY);
  g.rotate(side * (f.eyeTilt + (ex === 'sad' ? -0.2 : 0)));
  g.scale(side, 1);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // lid crease: thin line following the full upper curve — reads as "heavy, adult lid"
  if (f.crease) {
    g.strokeStyle = f.crease; g.lineWidth = f.outline * 0.9;
    g.beginPath(); g.moveTo(-w * 0.75, up * 0.75 + h * 0.08);
    g.bezierCurveTo(-w * 0.4, up * 1.3 + h * 0.12, w * 0.4, up * 1.3 + h * 0.1, w * 0.95, up * 0.3 + h * 0.08); g.stroke();
  }
  if (mode === 'closed') {
    g.strokeStyle = f.ink; g.lineWidth = f.lidThick * 1.05;
    g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(0, -lo * 0.6, w * 1.02, h * 0.05); g.stroke();
    g.restore(); return;
  }
  const open = () => {
    g.beginPath(); g.moveTo(-w, 0);
    g.bezierCurveTo(-w * 0.55, lid * 1.33, w * 0.45, lid * 1.33, w, 0);
    g.bezierCurveTo(w * 0.45, -lo * 1.33, -w * 0.55, -lo * 1.33, -w, 0); g.closePath();
  };
  // thin rim (lower lash line), then the eyeball clipped to the opening
  g.fillStyle = f.ink; g.save(); g.translate(0, -f.outline * 0.35); g.scale(1 + f.outline / w * 0.4, 1 + f.outline / h * 0.35); open(); g.fill(); g.restore();
  open(); g.save(); g.clip();
  g.fillStyle = f.sclera; g.fillRect(-w * 1.2, -h * 1.5, w * 2.4, h * 3);
  const ix = -f.pupilDX, iy = f.pupilDY, R = h * f.irisR;
  const grd = g.createRadialGradient(ix, iy, R * 0.1, ix, iy, R);
  grd.addColorStop(0, f.irisLight || f.iris); grd.addColorStop(0.45, f.iris); grd.addColorStop(0.85, f.iris); grd.addColorStop(1, f.irisDark);
  g.fillStyle = grd; g.beginPath(); g.arc(ix, iy, R, 0, Math.PI * 2); g.fill();
  g.fillStyle = f.ink;
  if (f.pupil === 'slit') {
    const pw = f.pupilW * (ex === 'surprised' ? 2.6 : 1), ph = R * 0.78;
    g.beginPath(); g.moveTo(ix, iy + ph); g.quadraticCurveTo(ix + pw * 2, iy, ix, iy - ph); g.quadraticCurveTo(ix - pw * 2, iy, ix, iy + ph); g.fill();
  } else { g.beginPath(); g.arc(ix, iy, f.pupilRX * (ex === 'surprised' ? 0.75 : 1), 0, Math.PI * 2); g.fill(); }
  // shadow cast by the lid onto the eyeball (soft band under the lid line)
  const sg = g.createLinearGradient(0, lid * 0.95, 0, lid * 0.95 - h * 0.45);
  sg.addColorStop(0, 'rgba(20,10,5,0.45)'); sg.addColorStop(1, 'rgba(20,10,5,0)');
  g.fillStyle = sg; g.fillRect(-w * 1.2, -h * 1.5, w * 2.4, h * 3);
  g.restore();
  // heavy upper lid line, thickest over the outer half, with a short flick at the outer corner
  g.strokeStyle = f.ink; g.lineWidth = f.lidThick;
  g.beginPath(); g.moveTo(-w * 1.02, -h * 0.02);
  g.bezierCurveTo(-w * 0.55, lid * 1.33, w * 0.45, lid * 1.33, w * 1.02, 0);
  const fl = f.lidFlick ?? 1; // outer-corner flick (reads as eyeliner / feminine); 0 for male faces
  if (fl > 0) g.quadraticCurveTo(w * (1 + 0.12 * fl), h * 0.05 * fl, w * (1 + 0.2 * fl), h * 0.12 * fl);
  g.stroke();
  if (f.hlR > 0) {
    g.fillStyle = f.highlight;
    g.beginPath(); g.arc(ix + f.hlDX, Math.min(iy + f.hlDY, lid * 0.85 - f.hlR * 1.5), f.hlR, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));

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
  brows: true, nose: 'cat', mouth: 'cat', // set 'none' / false to drop a feature (e.g. a 3D beak replaces nose + mouth)
  expression: 'neutral',    // neutral | happy | blink | surprised | wink | sad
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

  if (f.eyePatch) {
    g.fillStyle = f.eyePatch;
    for (const side of [-1, 1]) {
      g.save(); g.translate(side * (f.eyeX + 0.03), f.eyeY - 0.04); g.rotate(side * 0.45);
      g.beginPath(); g.ellipse(0, 0, f.eyeRX * 1.35, f.eyeRY * 1.45, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  for (const side of [-1, 1]) {
    const closed = f.expression === 'blink' || (f.expression === 'wink' && side === 1);
    const happy = f.expression === 'happy';
    drawEye(g, f, side, closed ? 'closed' : happy ? 'happy' : f.expression === 'surprised' ? 'surprised' : 'open');
    if (f.brows !== false) drawBrow(g, f, side);
  }
  if (f.nose !== 'none') drawNose(g, f);
  if (f.mouth !== 'none') drawMouth(g, f);
  return { canvas: c, span };
}

function drawEye(g, f, side, mode) {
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
  g.fillStyle = f.ink;
  g.beginPath(); g.ellipse(px, py, f.pupilRX * pk, f.pupilRY * pk, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  // catch-lights (same light direction for both eyes = up-right)
  g.fillStyle = f.highlight;
  g.beginPath(); g.arc(px + f.hlDX * pk, py + f.hlDY * pk, f.hlR, 0, Math.PI * 2); g.fill();
  if (f.hl2R > 0) { g.beginPath(); g.arc(px - f.hlDX * 0.8, py - f.hlDY * 0.9, f.hl2R, 0, Math.PI * 2); g.fill(); }
}

function drawBrow(g, f, side) {
  // fat crescent: thick in the middle, tapering to rounded tips (reference brows)
  const cx = side * f.browX, cy = f.browY + (f.expression === 'surprised' ? 0.05 : 0) + (f.expression === 'sad' ? -0.01 : 0);
  const hw = f.browW / 2, t = f.browThick, arch = f.browArch;
  const tilt = (f.expression === 'sad' ? -0.08 : f.expression === 'angry' ? 0.12 : f.browTilt) * side;
  g.save(); g.translate(cx, cy); g.rotate(tilt);
  const N = 40, top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    const s = -1 + 2 * i / N;
    const x = s * hw, y = arch * (1 - s * s);
    const th = t * (1 - 0.6 * s * s) / 2;
    // normal of the centre curve
    const dy = -2 * arch * s / hw, len = Math.hypot(1, dy);
    top.push([x - dy / len * th, y + th / len]);
    bot.push([x + dy / len * th, y - th / len]);
  }
  g.fillStyle = f.ink;
  g.beginPath();
  top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]);
  g.closePath(); g.fill();
  const tipR = t * 0.4 / 2;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * hw, 0, tipR, 0, Math.PI * 2); g.fill(); }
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
  if (f.expression === 'surprised') {
    g.beginPath(); g.moveTo(0, top); g.lineTo(0, y + 0.01); g.stroke();
    g.fillStyle = f.ink; g.beginPath(); g.ellipse(0, y - 0.03, 0.035, 0.045, 0, 0, Math.PI * 2); g.fill();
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

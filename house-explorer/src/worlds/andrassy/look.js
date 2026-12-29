// Looking round with the mouse, no button held. A click on the picture catches the mouse (pointer lock) and every move turns the head; Esc lets it go.
// Where the page may not catch it (a page inside another page), the place of the cursor steers: still in the middle, turning faster towards the edges.
const KEY = 'andrassy-look', $ = (id) => document.getElementById(id), DX = 0.24, DY = 0.42;
const ease = (v, d) => { const a = Math.abs(v); return a <= d ? 0 : Math.sign(v) * ((a - d) / (1 - d)) ** 1.5; };
/** walking() = the eye is a walker's (not the bird's); turn(yaw, pitch) in radians */
export function makeLook({ cv, walking, turn }) {
  let on = true, works = null, ours = false, mx = NaN, my = NaN, at = null, vx = 0, vy = 0; try { on = localStorage.getItem(KEY) !== '0'; } catch { /* no storage */ }
  const locked = () => document.pointerLockElement === cv, open = (id) => !$(id).classList.contains('min');
  /** something on the screen wants the cursor */
  const busy = () => !walking() || open('panel') || open('log') || open('map') || (!$('talk').hidden && $('talk').querySelectorAll('button').length > 1) || ($('lap')?.style.display || 'none') !== 'none';
  /** the first refusal says once how the cursor steers */
  function refused() { if (works !== null) return; works = false; $('tip')?.remove(); const t = Object.assign(document.createElement('div'), { id: 'tip', innerHTML: '<b>Körülnézés</b>Vidd az egeret a kép széle felé: arra fordulsz, középen megállsz.' }); document.body.append(t); setTimeout(() => t.remove(), 7000); }
  function grab() { if (!on || locked() || busy() || !cv.requestPointerLock) return; const no = refused; try { cv.requestPointerLock()?.catch?.(no); } catch { no(); } }
  document.addEventListener('pointerlockerror', refused); document.addEventListener('pointerlockchange', () => { if (locked()) { works = true; at = null; } });
  document.addEventListener('mousemove', (e) => { if (!locked() || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; turn(-e.movementX * 0.0024, -e.movementY * 0.0024); }); // > 400: a jump some browsers report by mistake
  // only a real move starts the steering: a sheet that closes under a resting cursor does not
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || locked()) return; const still = e.clientX === mx && e.clientY === my, first = Number.isNaN(mx); mx = e.clientX; my = e.clientY; if (e.target !== cv || e.buttons) at = null; else if (!still && !first) at = [(mx / innerWidth) * 2 - 1, (my / innerHeight) * 2 - 1]; }, true);
  document.documentElement.addEventListener('pointerleave', () => { at = null; }); addEventListener('blur', () => { at = null; });
  const sw = $('looksw'), show = () => { sw.classList.toggle('on', on); sw.setAttribute('aria-checked', String(on)); }; sw.hidden = false; show();
  sw.onclick = () => { on = !on; show(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* no storage */ } };
  return { get locked() { return locked(); }, get on() { return on; }, grab,
    update(dt) {
      const b = busy(); if (b) at = null; if (b && locked()) { ours = true; document.exitPointerLock(); } else if (!b && ours) { ours = false; grab(); } // the sheet is closed: catch it again
      const go = on && at && works !== true && !locked(), k = 1 - Math.exp(-dt * 9), tx = go ? -ease(at[0], DX) * 2.3 : 0, ty = go ? -ease(at[1], DY) * 1.1 : 0; vx += (tx - vx) * k; vy += (ty - vy) * k; if (b || (!tx && !ty && Math.abs(vx) + Math.abs(vy) < 0.01)) vx = vy = 0; if (vx || vy) turn(vx * dt, vy * dt);
    } };
}

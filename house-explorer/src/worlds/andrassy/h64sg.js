// The game of the escape flat (no. 64.): which riddle is solved, locks, hints, clock, start again. A locked door always opens from its far side, so nobody is ever shut in.
import { at } from './kit.js';
import { F as FL, mk } from './place.js';
import { roomById } from './house.js';
import { PI, HP, INK } from './h64k.js';
import { NODE, act, chime, every, moving, sfx } from './h64a.js';
import { ACTS } from './acts.js';
import { DOORS, FLAT } from './h64s.js';
export const BRS = { c: '#bb9455', s: 'metal' }, GOLD = { c: '#c9a052', s: 'metal' }, KEYS = 'b0';
/** the riddles in their order: room, name, three hints from vague to plain */
export const RIDDLES = [
  { id: 'ora', room: 'osel', name: 'Az elállt óra', hints: ['Az állóóra akkor állt meg, amikor a Mester eltűnt. Mikor is kezdődött az utolsó előadása?', 'Nézd meg a színlapot az óra mellett: ott van a kezdés időpontja.', 'Állítsd az órát fél kilencre: a kismutató a 8 és a 9 között, a nagymutató lefelé.'] },
  { id: 'kepek', room: 'ossz', name: 'A négy évszak', hints: ['Valaki összevissza forgatta a képeket a falon.', 'Koppints a négy kerek képre: mindegyik negyedet fordul. Az ég legyen felül.', 'Addig fordítsd mind a négyet, amíg a fák egyenesen állnak. Aztán nézd meg a kottát!'] },
  { id: 'zongora', room: 'ossz', name: 'A tehén indulója', hints: ['A zongorán lévő kotta elárul egy dallamot.', 'A billentyűk fölött ott a hangok neve. Egy gyerekdalt keresel, amelyben tehén szerepel.', 'Boci, boci tarka: C – E – C – E – G – G.'] },
  { id: 'feny', room: 'osdo', name: 'A fény útja', hints: ['A lámpás fénye a kristályba vágyik.', 'Három álló tükör van a sarkokban, koppintásra nyolcadot fordulnak. Kezdd azzal, amelyiket már éri a fény.', 'Mindhárom tükör ferdén, 45 fokban álljon úgy, hogy a fény körbefusson a szoba szélén a kristályig.'] },
  { id: 'likor', room: 'oset', name: 'A szivárvány likőrjei', hints: ['Öt üveg, öt szín. Láttál már valahol öt színt egymás után?', 'A kristály a dolgozószobában kirajzolta a sorrendet a táblára.', 'Balról jobbra: kék, sárga, zöld, piros, lila.'] },
  { id: 'merleg', room: 'oset', name: 'A réznyúl súlya', hints: ['A réznyúlnak egyensúlyra van szüksége. A súlyok az ételliftben vannak.', 'Koppints egy súlyra, és átkerül a serpenyőbe, még egyszer, és visszajön. Két súly együtt pont elég.', 'A 8-as és az 5-ös súly kell a serpenyőbe.'] },
  { id: 'lada', room: 'osol', name: 'Az utazóláda zárja', hints: ['A láda három számot kér. Az öltözőben mindhármat meg lehet számolni.', 'Számold meg a cilindereket a polcon, a galambokat a kalitkában és a kártyákat a képen.', 'Öt cilinder, három galamb, hét kártya: 5 – 3 – 7.'] },
  { id: 'szekreny', room: 'osol', name: 'Az eltűnő szekrény', hints: ['A ládában volt valami, ami nélkül nincs bűvész.', 'Vedd ki a pálcát a ládából, és koppints vele a nagy ruhásszekrényre.', 'Állj a ruhásszekrény elé a pálcával, és koppints rá: elgurul, mögötte út nyílik.'] },
];
const S = { solved: new Set(), level: {}, t: 0, run: false, done: null, best: null, wand: false, resets: [], jewels: {}, last: '', solve, reset, hint, say, now: () => cur() }; ACTS.szab = S;
export const G = S, solved = (id) => S.solved.has(id), onReset = (f) => { S.resets.push(f); f(); };
export const mmss = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const eye = { x: 0, y: 0, z: 0 }, roomAt = () => { if (eye.y > 4.6 || eye.x > FLAT[2] || eye.x < FLAT[0] || eye.z < FLAT[1] || eye.z > FLAT[3]) return null; return ['osel', 'ossz', 'osdo', 'oset', 'osol', 'oske'].find((id) => { const [a, b, c, d] = roomById[id].r; return eye.x > a - 0.1 && eye.x < c + 0.1 && eye.z > b - 0.1 && eye.z < d + 0.1; }) || null; };
const cur = () => { const r = roomAt(), open = RIDDLES.filter((q) => !S.solved.has(q.id)); return open.find((q) => q.room === r) || open[0] || null; };
// ------------------------------------------------------------------ what one reads on the screen: a small bar and a card, only inside the flat
let bar = null, card = null, till = 0; const still = () => /[?&]still/.test(location.search);
function ui() {
  if (NODE || bar) return; const st = document.createElement('style'); st.textContent = '#szbar{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));padding:7px 12px;border-radius:10px;background:rgba(16,18,30,.72);color:#f3ead8;font:600 14px/1.3 ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;display:none}#szcard{position:fixed;left:50%;top:max(64px,9vh);transform:translateX(-50%);width:max-content;max-width:min(520px,calc(100vw - 40px));padding:12px 18px 13px;border-radius:12px;background:rgba(35,22,16,.9);border:1px solid #b8935a;color:#f6ecd6;font:16px/1.45 Georgia,serif;text-align:center;pointer-events:none;display:none}#szcard b{display:block;color:#e7c27a;font-size:14px;margin-bottom:3px}@media (pointer:coarse){#szbar{top:max(74px,calc(env(safe-area-inset-top) + 74px))}#szcard{top:112px;font-size:15px}}';
  document.head.append(st); bar = document.createElement('div'); bar.id = 'szbar'; card = document.createElement('div'); card.id = 'szcard'; card.setAttribute('role', 'status'); document.body.append(bar, card);
}
/** card with a title and a text; stays long enough to be read */
export function say(title, text, sec = Math.max(5, text.length * 0.075)) { S.last = `${title}: ${text}`; if (NODE) return; ui(); card.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), document.createTextNode(text)); card.style.display = still() ? 'none' : 'block'; till = performance.now() + sec * 1000; }
const fanfare = () => { chime([523, 659, 784, 1047], 0.13, 0.13, 0.9); chime([262, 330], 0.08, 0.26, 1.2, 'triangle'); };
/** a riddle is done: fanfare, jewel over the door, the door opens by itself */
export function solve(id, text) { if (S.solved.has(id)) return; S.solved.add(id); S.level[id] = 0; fanfare(); const q = RIDDLES.find((r) => r.id === id), n = S.solved.size; say(`${q.name} – megoldva (${n}/${RIDDLES.length})`, text); const d = Object.values(DOORS).find((v) => v.key === id); if (d) setTimeout2(() => { if (S.solved.has(id) && d.target < 0.5) { d.target = 1; sfx.noise(0.4, 500, 0.3); } }, 0.7); }
const later = []; export const setTimeout2 = (f, s) => later.push([s, f]);
export function hint() { const q = cur(); sfx.tone(1760, 1.1, 0.14); sfx.tone(2640, 0.8, 0.06); if (!q) return say('Csengő', 'Minden rejtvényt megoldottál. A télikertben vár a hintaszék és a málnaszörp!'); const k = S.level[q.id] || 0; S.level[q.id] = Math.min(2, k + 1); say(`${q.name} – ${k + 1}. súgás a háromból`, q.hints[k]); }
export function reset() { S.solved.clear(); S.level = {}; S.t = 0; S.run = false; S.done = null; S.wand = false; later.length = 0; for (const f of S.resets) f(); for (const [k, d] of Object.entries(DOORS)) if (k !== 'in') d.target = 0; chime([784, 659, 523, 392], 0.1, 0.12, 0.6); say('Újra az elejéről', 'Minden zár visszakattant, az óra nullán áll. Belülről minden ajtó nyílik, kifelé mindig szabad az út.'); }
/** lock on a door entry: far(eye) = true on the side from which it always opens */
export function lock(d, key, far, text) {
  d.key = key; const own = d.toggle, box = d.col; d.locked = () => d.target < 0.5 && !S.solved.has(key) && !far(eye);
  d.toggle = () => { ACTS.heardOnce = true; if (d.locked()) { sfx.noise(0.05, 900, 0.5); sfx.tone(130, 0.16, 0.25, 'triangle'); sfx.tone(120, 0.16, 0.25, 'triangle', 0.14); say('Zárva', text); return; } sfx.click(); sfx.noise(0.35, 420, 0.22); own.call(d); };
  Object.defineProperty(d, 'verb', { configurable: true, get: () => (d.target > 0.5 ? 'becsukom' : d.locked() ? 'zárva – kipróbálom a kilincset' : 'kinyitom') }); void box; return d;
}
/** glass jewel in a brass setting beside or over a door: garnet while locked, green when the riddle is solved */
export function jewel(key, room, side, along, y = 2.72) {
  const r = roomById[room], [x0, z0, x1, z1] = r.r, T = side === 'N' ? [along, z0, 0] : side === 'S' ? [along, z1, PI] : side === 'W' ? [x0, along, HP] : [x1, along, -HP], P = (c, k) => moving(KEYS, mk(0.2, 0.1, 0.2, (b) => { if (!k) { b.cylRot(0.062, 0.02, [0, 0, 0.012], [HP, 0, 0], BRS, 24); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; b.ico(0.009, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.024, GOLD, 1); } } else { b.lathe([[0.034, 0], [0.03, 0.014], [0.016, 0.022], [0.001, 0.024]], 0, 0, c, 8, 'glow'); } }), T[0], y, T[1], T[2]);
  P(null, 0); const red = P('#a8201c', 1), green = P('#39c46a', 1); for (const g of [red, green]) { g.rotation.order = 'YXZ'; g.rotation.x = HP; g.position.set(T[0] + Math.sin(T[2]) * 0.02, y, T[1] + Math.cos(T[2]) * 0.02); } let was = null; every(() => { const on = S.solved.has(key); if (on !== was) { was = on; green.visible = on; red.visible = !on; } });
}
/** little brass counter bell: x, y, z in the world = where it stands */
export function bell(room, x, y, z) { const g = moving(KEYS, mk(0.12, 0.12, 0.1, (b) => { b.cyl(0.052, 0.056, 0, 0.012, 0, 0, { c: '#4a2c1c', s: 'wood' }, 22); b.lathe([[0.046, 0.014], [0.044, 0.03], [0.034, 0.048], [0.015, 0.058], [0.001, 0.06]], 0, 0, GOLD, 22, 'soft'); b.cyl(0.004, 0.004, 0.058, 0.07, 0, 0, BRS, 8); b.ico(0.009, 0, 0.073, 0, BRS, 1); }), x, y, z); let k = 0; every((dt) => { if (k <= 0) return; k = Math.max(0, k - dt * 2); g.rotation.z = Math.sin(k * 22) * 0.06 * k; }); return act({ id: `ocsengo-${room}`, name: 'súgócsengő', lvl: KEYS, at: [x, y + 0.06, z], size: [0.2, 0.2, 0.2], verb: () => { const q = cur(); return q ? `kérek egy súgást (${Math.min(3, (S.level[q.id] || 0) + 1)}/3)` : 'csengetek egyet'; }, on: () => { k = 1; hint(); } }); }
/** brass crank with a plate: everything back to the start */
export function resetLever(id, room, side, along, y = 1.3) {
  const r = roomById[room], [x0, z0, x1, z1] = r.r, [x, z, a] = side === 'N' ? [along, z0, 0] : side === 'S' ? [along, z1, PI] : side === 'W' ? [x0, along, HP] : [x1, along, -HP], g = FL[KEYS].to().frame(at(x, y, z, a)); g.box(-0.09, -0.14, 0, 0.09, 0.14, 0.014, BRS, 'k'); g.box(-0.012, -0.08, 0.014, 0.012, 0.08, 0.0155, INK, 'k');
  const h = moving(KEYS, mk(0.1, 0.2, 0.3, (b) => { b.limb([0, 0, 0], [0, 0.11, 0.1], 0.009, 0.008, BRS, 8); b.ico(0.022, 0, 0.118, 0.107, { c: '#7a2b28', s: 'chrome' }, 2); }), x + Math.sin(a) * 0.012, y, z + Math.cos(a) * 0.012, a); h.rotation.order = 'YXZ'; let k = 0, armed = 0; every((dt) => { if (armed > 0) armed -= dt; if (k <= 0) return; k = Math.max(0, k - dt * 1.4); h.rotation.x = Math.sin((1 - k) * PI) * 1.25; });
  return act({ id, name: 'újrakezdő kar', lvl: KEYS, at: [x + Math.sin(a) * 0.08, y, z + Math.cos(a) * 0.08], size: [0.26, 0.36, 0.22], rot: a, verb: () => (armed > 0 ? 'igen, minden előről' : 'mindent visszaállítok'), on: () => { if (armed > 0) { armed = 0; k = 1; reset(); } else { armed = 6; sfx.click(); say('Újrakezdés', 'Ha még egyszer meghúzod a kart, minden rejtvény visszaáll az elejére.'); } } });
}
every((dt, el, e) => {
  eye.x = e.x; eye.y = e.y; eye.z = e.z; for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
  const room = roomAt(); if (room) { if (!S.run && S.done === null) { S.run = true; if (!S.greeted) { S.greeted = true; say('A Nagy Fabulini lakása', 'A mester 1911-ben, az utolsó előadása után nyomtalanul eltűnt. Itthon hagyott nyolc rejtvényt és egy titkot. Olvasd el a levelét a konzolasztalon!', 11); } } if (S.run) S.t += dt; }
  if (room === 'oske' && S.run && S.solved.size === RIDDLES.length) { S.run = false; S.done = S.t; if (S.best === null || S.t < S.best) S.best = S.t; S.ondone?.(); fanfare(); chime([1047, 1319, 1568, 2093], 0.07, 0.17, 1.3); say('A télikert!', `Nyolc rejtvény, ${mmss(S.t)} alatt. A mester titka: sosem tűnt el, csak idejött pihenni. Ülj le te is!`, 14); }
  if (NODE) return; if (!bar && room) ui(); if (!bar) return; const show = room && !still(); bar.style.display = show ? 'block' : 'none'; if (show) { const t = `${mmss(S.t)}  ·  ${S.solved.size}/${RIDDLES.length} rejtvény`; if (bar.textContent !== t) bar.textContent = t; } if (till && (performance.now() > till || !room)) { till = 0; card.style.display = 'none'; }
});

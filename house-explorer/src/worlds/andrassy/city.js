// The houses of the avenue between the Oktogon and the Kodály körönd, in their real order on a shortened length.
import { Batch, OPP, X0, XK, RK } from './kit.js';
import { building } from './facade.js';

export const DEPTH = 26; // the side streets are built this deep
export const odd = (a, b, l, r) => [...(l ? [[a, -DEPTH]] : []), [a, 0], [b, 0], ...(r ? [[b, -DEPTH]] : [])];           // left side, faces +z
export const even = (a, b, l, r) => [...(l ? [[b, OPP + DEPTH]] : []), [b, OPP], [a, OPP], ...(r ? [[a, OPP + DEPTH]] : [])]; // right side, faces -z
const P = (pts, main, S) => ({ pts, S: { ...S, main } });
const OCHRE = '#dcb877', CREAM = '#e6d6b4', STONE = '#cdbfa4', ROSE = '#d3a78c', GREY = '#c3c0b6', SAND = '#d8c295', MOSS = '#bfb893';
const MANS = { k: 'mansard', c: '#565d63', h: 3.0, run: 1.5 }, PITCH = { k: 'pitch', c: '#a4553c', h: 3.6, run: 5.2 };
const okto = { h: [5.4, 4.6, 4.2, 4.0, 3.6], ax: 3.4, ground: 'arcade', heads: ['alt', 'flat', 'flat', 'key'], cols: true, apron: 'bal', pil: true, parapet: 'full', urns: true, roof: MANS };
/** corner of the Oktogon: avenue front, cut corner, boulevard front */
const cut = (sx, sz) => { const z = (d) => (sz < 0 ? -d : OPP + d), a = [X0 + sx * 62, z(0)], b = [X0 + sx * 38, z(0)], c = [X0 + sx * 21, z(17)], d = [X0 + sx * 21, z(48)], q = [a, b, c, d]; return sx * -sz > 0 ? q.reverse() : q; };
/** concave corner palace of the körönd: from the avenue round to the side street */
const curve = (sx, sz) => { const out = [], n = 10, a0 = Math.asin(22.6 / RK), a1 = Math.acos(6 / RK); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([XK + sx * Math.cos(a) * RK, 22.6 + sz * Math.sin(a) * RK]); } return sx * -sz > 0 ? out.reverse() : out; };

export const HOUSES = [
  { id: 'okt-a', ...P(cut(1, -1), undefined, { ...okto, c: '#e2cfa6' }) }, { id: 'okt-b', name: 'Andrássy út 52.', ...P(cut(1, 1), undefined, { ...okto, c: '#e2cfa6' }) }, { id: 'okt-c', ...P(cut(-1, -1), undefined, { ...okto, c: '#dcc79c' }) }, { id: 'okt-d', ...P(cut(-1, 1), undefined, { ...okto, c: '#dcc79c' }) },
  // odd side
  { id: '55', ...P(odd(-88, -68, 0, 1), [0], { h: [4.8, 4.4, 4.1, 3.8], c: ROSE, heads: ['seg', 'flat', 'key'], gates: [[0, 3]], bal: [[0, 1, 2, 3, 'iron']], roof: PITCH }) },
  { id: '59', ...P(odd(-56, -34, 1, 0), [1], { h: [4.9, 4.6, 4.2, 3.8], c: OCHRE, heads: ['tri', 'flat', 'key'], apron: 'bal', gates: [[1, 3]], bal: [[1, 1, 3, 3, 'stone']], parapet: 'half', roof: MANS }) },
  { id: '61', ...P(odd(-34, -12.6, 0, 0), [0], { h: [5.0, 4.3, 4.1, 3.7], ax: 3.05, c: GREY, m: 'ashlar', heads: ['flat', 'seg', 'key'], gates: [[0, 5]], bal: [[0, 1, 0, 1, 'iron'], [0, 2, 3, 4, 'iron']], roof: { ...MANS, c: '#4f5a55' } }) },
  { id: '65', ...P(odd(12.6, 34, 0, 1), [0], { h: [4.8, 4.5, 4.2, 3.9], ax: 3.55, c: SAND, heads: ['alt', 'flat', 'key'], cols: true, gates: [[0, 1]], bal: [[0, 1, 3, 5, 'stone']], balD: 1.5, parapet: 'full', roof: MANS }) },
  { id: '67', name: 'Régi Zeneakadémia, Liszt Ferenc Emlékmúzeum', ...P(odd(46, 70, 1, 0), [1], { h: [5.0, 4.9, 4.6], ax: 3.4, c: '#d9cba9', m: 'ashlar', heads: ['alt', 'seg'], cols: true, apron: 'bal', gates: [[1, 3]], bal: [[1, 1, 2, 4, 'stone'], [1, 2, 0, 0, 'stone'], [1, 2, 6, 6, 'stone']], pil: true, parapet: 'full', urns: true, roof: MANS }) },
  { id: '69', name: 'Képzőművészeti Egyetem, Kolbenhain-palota', ...P(odd(70, 98, 0, 0), [0], { h: [5.0, 4.8, 4.5, 4.0], ax: 4.0, c: '#d9bd88', heads: ['alt', 'flat', 'key'], gates: [[0, 3]], walls: [null, { c: '#dfc79a', s: 'plain', m: 'sgraf' }, { c: '#dfc79a', s: 'plain', m: 'sgraf' }], frieze: [1], apron: 'bal', roof: PITCH }) },
  { id: '73', name: 'MÁV-székház', ...P(odd(98, 134, 0, 1), [0], { h: [5.2, 4.7, 4.4, 4.1], ax: 3.6, c: '#a2563f', m: 'brick', t: '#bfae8d', base: '#a99a80', heads: ['tri', 'seg', 'key'], cols: true, gates: [[0, 2], [0, 7]], bal: [[0, 1, 4, 5, 'stone']], pil: true, parapet: 'full', roof: MANS }) },
  { id: '77', ...P(odd(146, 164, 1, 0), [1], { h: [4.6, 4.3, 4.0], c: MOSS, heads: ['seg', 'key'], gates: [[1, 2]], bal: [[1, 1, 2, 2, 'iron']], roof: PITCH }) },
  { id: '81', ...P(odd(164, 179.6, 0, 0), [0], { h: [4.8, 4.5, 4.1, 3.7], c: CREAM, heads: ['tri', 'flat', 'key'], gates: [[0, 2]], parapet: 'half', roof: MANS }) },
  // beyond the Oktogon
  { id: '39', name: 'Terézvárosi Kaszinó', ...P(odd(-242, -212, 0, 0), [0], { h: [5.2, 4.6, 4.2, 3.6], ax: 3.333, c: '#e6d6b2', t: '#e0d5bc', heads: ['alt', 'flat', 'key'], cols: true, apron: 'bal', gates: [[0, 4]], bal: [[0, 1, 3, 5, 'stone']], balD: 1.3, pil: true, parapet: 'full', urns: true, roof: MANS }) },
  // even side
  { id: '58', ...P([[-68, OPP + 17.6], [-68, OPP], [-88, OPP]], [1], { h: [4.8, 4.4, 4.1, 3.8], c: CREAM, heads: ['flat', 'tri', 'key'], gates: [[1, 5]], bal: [[1, 1, 3, 3, 'iron']], roof: MANS }) },
  { id: '60', name: 'Terror Háza Múzeum', ...P(even(-56, -28, 0, 1), [0], { h: [5.0, 4.6, 4.3, 3.9], ax: 3.5, c: '#a9b1b6', t: '#b7bdc0', base: '#9fa7ac', heads: ['tri', 'flat', 'key'], ground: 'rect', roof: { ...MANS, c: '#3f454a' } }) },
  { id: '62', ...P(even(-28, -8, 0, 0), [0], { h: [4.8, 4.4, 4.1, 3.8], c: SAND, heads: ['seg', 'flat', 'key'], gates: [[0, 3]], bal: [[0, 1, 1, 2, 'stone']], roof: PITCH }) },
  { id: '64', ...P(even(-8, 14, 0, 0), [0], { h: [5.0, 4.6, 4.2, 3.8], c: STONE, m: 'ashlar', heads: ['alt', 'flat', 'key'], cols: true, apron: 'bal', gates: [[0, 3]], bal: [[0, 2, 3, 3, 'iron']], parapet: 'full', roof: MANS }) },
  { id: '66', ...P(even(14, 34, 1, 0), [1], { h: [4.7, 4.4, 4.1, 3.7], c: ROSE, heads: ['tri', 'seg', 'key'], gates: [[1, 2]], bal: [[1, 1, 1, 3, 'iron']], roof: PITCH }) },
  { id: '68', ...P(even(46, 66, 0, 1), [0], { h: [4.8, 4.5, 4.1, 3.8], c: OCHRE, heads: ['alt', 'flat', 'key'], gates: [[0, 2]], bal: [[0, 1, 2, 3, 'stone']], parapet: 'half', roof: MANS }) },
  { id: '70', ...P(even(66, 90, 0, 0), [0], { h: [5.0, 4.6, 4.2, 3.8], c: GREY, heads: ['seg', 'tri', 'key'], cols: true, gates: [[0, 3]], pil: true, parapet: 'full', roof: MANS }) },
  { id: '72', ...P(even(90, 114, 0, 0), [0], { h: [4.8, 4.4, 4.1, 3.7], c: MOSS, heads: ['flat', 'seg', 'key'], gates: [[0, 4]], bal: [[0, 1, 2, 4, 'iron']], frieze: [0, 0, 1], roof: PITCH }) },
  { id: '74', name: 'Kolibri Színház, Hübner-ház', ...P(even(114, 134, 1, 0), [1], { h: [4.9, 4.5, 4.2, 3.9], c: '#dda94f', t: '#ead9b0', heads: ['alt', 'flat', 'key'], apron: 'bal', gates: [[1, 3]], bal: [[1, 1, 2, 3, 'stone']], roof: MANS }) },
  { id: '76', ...P(even(146, 162, 0, 1), [0], { h: [4.7, 4.3, 4.0], c: CREAM, heads: ['tri', 'key'], gates: [[0, 2]], roof: PITCH }) },
  { id: '80', ...P(even(162, 179.6, 0, 0), [0], { h: [4.8, 4.5, 4.1, 3.7], c: SAND, heads: ['seg', 'flat', 'key'], gates: [[0, 2]], bal: [[0, 1, 2, 2, 'stone']], roof: MANS }) },
  // the four palaces of the körönd
  { id: '83', name: 'Vasutasház', ...P(curve(-1, -1), undefined, { h: [5.0, 4.6, 4.3, 4.0], ax: 3.6, c: '#d9c7a0', heads: ['alt', 'flat', 'key'], apron: 'bal', roof: { ...MANS, h: 5.2, run: 2.0 }, ground: 'rect' }) },
  { id: '87', name: 'Andrássy-udvar', ...P(curve(1, -1), undefined, { h: [5.0, 4.6, 4.3, 4.0], ax: 3.6, c: '#d8bf8e', walls: [null, { c: '#dfc79a', s: 'plain', m: 'sgraf' }, null], heads: ['tri', 'flat', 'key'], frieze: [1, 0, 1], roof: PITCH, ground: 'rect' }) },
  { id: '88', ...P(curve(-1, 1), undefined, { h: [5.0, 4.6, 4.3, 4.0], ax: 3.6, c: '#d6b57e', walls: [null, null, { c: '#dfc79a', s: 'plain', m: 'sgraf' }], heads: ['seg', 'flat', 'key'], frieze: [1, 1], roof: PITCH, ground: 'rect' }) },
  { id: '92', name: 'Hübner-udvar', ...P(curve(1, 1), undefined, { h: [5.0, 4.7, 4.4, 4.0], ax: 3.6, c: '#cdbd9b', m: 'ashlar', heads: ['alt', 'flat', 'key'], cols: true, roof: { ...MANS, h: 4.2 }, ground: 'rect' }) },
];
export const HERO1 = ['okt-a', 'okt-b', 'okt-c', 'okt-d', '60', '74'], HERO2 = ['67', '69', '73'], RING = ['83', '87', '88', '92'];
const OWN = new Set([...HERO1, ...HERO2, ...RING, '65', '61', '64', '62', '66', '59', '68', '70', '58', '39']); // built by villa.js, h61.js, h64.js, h62.js, h66.js, h59.js, h68.js, h70.js, h58.js, h39.js
/** the plain houses; the named ones are built by heroes1.js, heroes2.js and korond.js */
export function buildCity(only) { const out = []; for (const h of HOUSES) { if (OWN.has(h.id) || only && !only(h)) continue; const b = new Batch(h.id); building(b, h.pts, h.S); out.push(b); } return out; }

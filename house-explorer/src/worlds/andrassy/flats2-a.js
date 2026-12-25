// II. em. 1.: calm Japandi / mid-century family flat.
import { deskLife, corridorConsole } from '../gesztenye/fine.js';
import { poster, at, PROPS } from './kit.js';
import { picture } from './place.js';
import * as A from './flats2-art.js';
import { mk, put, wallPut, palette, fit, windowDress, romanBlind, mouldings, lantern, globe, trio, dome, floorLamp, tableLamp, sconce, rug, roundRug, wish, roundTable, posy, pouf, sideTable, bench, bed, nightstand, bedLife, dresser, roundMirror, mirror, worktop, tub, shower, vanity, wc, heatRail, mat, basket, easyChair, recolour, W, F, BO, LE, MT, PL, ST, CH, GZ, OAK, WAL, BR, BLK, CER, HALF } from './flats2-kit.js';
const Y = 9.0, FRONT = '#d3cab8', SAGE = '#8f9680', FLUSH = { gap: 0.002 }, HANG = { free: true };
const LOUNGE = recolour(PROPS.loungeChair({}), LE('#8d5f47')), FR = '#9a744c';

function salon(S) {
  const r = 'a2salon';
  wallPut(r, 'könyvfal', fit({ w: 5.5, d: 0.38, color: PL(FRONT), seed: 3, cols: [
    { w: 0.92, s: [['door', 0.52], ['open', 0, { shelves: 5, fill: ['mix', 'books', 'half', 'books', 'vases', 'half'] }]] }, { w: 0.92, s: [['door', 0.52], ['open', 0, { shelves: 5, fill: ['books', 'vases', 'books', 'half', 'books', 'mix'] }]] },
    { w: 1.82, s: [['drawers', 0.52, { n: 1 }], ['open', 1.24], ['open', 0, { shelves: 2, fill: ['half', 'books', 'books'] }]] },
    { w: 0.92, s: [['door', 0.52], ['open', 0, { shelves: 5, fill: ['half', 'books', 'mix', 'books', 'half', 'books'] }]] }, { w: 0.92, s: [['door', 0.52], ['open', 0, { shelves: 5, fill: ['vases', 'half', 'books', 'bowl', 'books', 'half'] }]] }] }), 'E', -3.35, FLUSH);
  put(r, 'képtévé', mk(1.5, 0.05, 0.92, (b) => { b.boxMM(-0.75, 0.01, -0.02, 0.75, 0.9, 0.012, OAK); for (const s of [-1, 1]) b.boxMM(s * 0.4 - 0.1, -0.001 + 0.001, -0.025, s * 0.4 + 0.1, 0.012, 0.025, BLK); }), 1.5, -3.35, -HALF, { y: 0.642, on: true, free: true }); poster(at(1.5, Y, -3.35, -HALF), 0, 1.1, 0.0135, 1.44, 0.83, 190, A.danube, { key: 'danube', glow: 0.18 });
  mouldings(r, 'N', [[-4.72, 0.3, 0.9, 2.95], [-2.87, 0.3, 2.6, 2.95], [0.8, 0.3, 0.8, 2.95]]); mouldings(r, 'W', [[-5.4, 0.3, 1.2, 2.95], [-3.98, 0.3, 1.4, 2.95]]); mouldings(r, 'S', [[-1.8, 0.3, 1.0, 2.95]]);
  picture(r, 'N', -2.87, 1.95, 1.6, 1.1, A.arches, { px: 200, frame: FR, fw: 0.03, key: 'arches' }); picture(r, 'W', -5.4, 1.75, 0.7, 1.0, A.ink, { px: 130, frame: '#2f2c2a', fw: 0.025, key: 'ink' });
  for (const x of [-3.6, 0]) wallPut(r, `függöny${x}`, windowDress({ drape: '#b7a78f' }), 'S', x, { gap: 0, solid: false });
  put(r, 'szőnyeg', rug(3.5, 2.9, '#e8dfcd', '#cdbb9c'), -2.75, -3.75, 0, { rug: true });
  put(r, 'kanapé', 'sectional', -3.4, -5.575, 0, { p: { snug: 0.06, w: 2.0, d: 1.0, armLeft: true, armRight: false, color: BO('#e6dcc9'), pillows: [BO('#9c6450'), F('#8a8f6e')] } }); put(r, 'pihenőrész', 'chaise', -1.95, -5.275, 0, { p: { color: BO('#e6dcc9') } });
  put(r, 'takaró', mk(0.5, 0.62, 0.52, (b) => { b.cbox(-0.24, 0.455, -0.3, 0.24, 0.482, 0.3, F('#8a8f6e'), 0.01); }, { y0: 0.45 }), -2.05, -4.85, 0, { on: true, free: true });
  put(r, 'travertin asztal', 'travertineTable', -3.05, -4.02, 0, { p: { w: 1.15, d: 0.66 } }); put(r, 'fotel1', LOUNGE, -3.75, -2.55, Math.PI - 0.25); put(r, 'fotel2', LOUNGE, -2.3, -2.5, Math.PI + 0.25); put(r, 'puff', pouf(0.24, '#8a8f6e'), -1.55, -3.45);
  put(r, 'állólámpa', floorLamp(1.5), -4.7, -5.2); put(r, 'papírlámpa', lantern(2.75), -1.8, -3.35, 0, HANG); put(r, 'lerakó', sideTable(0.17, 0.46), -4.68, -4.6);
  put(r, 'ebédlőszőnyeg', roundRug(1.1, '#cbb78f', '#a98f63'), 0.25, -2.5, 0, { rug: true }); put(r, 'kerek asztal', roundTable(0.52), 0.25, -2.5); put(r, 'váza', posy(0.48), 0.25, -2.5, 0, { y: 0.751, on: true });
  for (const [i, a] of [0.4, 0.4 + HALF, 0.4 + 2 * HALF, 0.4 + 3 * HALF].entries()) put(r, `szék${i}`, wish(), 0.25 + Math.sin(a) * 0.62, -2.5 + Math.cos(a) * 0.62, a + Math.PI, { free: true });
  S.push({ sp: 'oliveTree', x: -1.8, y: Y, z: -1.12, h: 2.05, r: 0.5, seed: 3, params: { pot: 'fiberstone', fill: 'pebbles' } }); put(r, 'olajfa', mk(0.55, 0.55, 0.5, () => {}), -1.8, -1.12);
  put(r, 'játékkosár', basket(0.2, 0.32), 0.95, -5.6);
}
function study(S) {
  const r = 'a2din', c = PL(SAGE);
  for (const [z, seed] of [[-3.45, 1], [-5.8, 2]]) wallPut(r, `szekrény${z}`, fit({ w: 0.6, d: 0.5, color: c, seed, cols: [{ w: 1, s: [['door', 2.1], ['door', 0]] }] }), 'W', z, FLUSH);
  wallPut(r, 'íróasztal', mk(1.75, 0.62, 0.75, (b) => { b.cbox(-0.875, 0.715, -0.31, 0.875, 0.75, 0.31, OAK, 0.006); b.boxMM(0.42, 0.08, -0.31, 0.874, 0.715, 0.24, c); b.boxMM(0.43, 0, -0.31, 0.87, 0.08, 0.2, PL('#3a3733')); for (let i = 0; i < 3; i++) { b.boxOpen('k', 0.422, 0.085 + i * 0.21, 0.24, 0.872, 0.29 + i * 0.21, 0.262, c); b.boxOpen('k', 0.56, 0.25 + i * 0.21, 0.262, 0.73, 0.262 + i * 0.21, 0.278, BR); } b.boxMM(-0.874, 0.55, -0.31, 0.42, 0.715, -0.29, c); b.boxMM(-0.874, 0.61, -0.29, 0.42, 0.715, 0.24, c); }), 'W', -4.625, FLUSH);
  wallPut(r, 'fali polc', fit({ w: 1.75, d: 0.32, color: c, plinth: 0, y0: 1.32, seed: 8, cols: [{ w: 1, s: [['open', 0, { shelves: 3, fill: ['mix', 'books', 'books', 'boxes'] }]] }, { w: 1, s: [['open', 0, { shelves: 3, fill: ['half', 'books', 'half', 'boxes'] }]] }] }), 'W', -4.625, FLUSH);
  put(r, 'íróasztali dolgok', deskLife, -8.56, -4.4, HALF, { y: 0.751, on: true }); put(r, 'íróasztali lámpa', tableLamp(0.42, '#9c6450'), -8.6, -5.25, 0, { y: 0.751, on: true }); put(r, 'forgószék', 'officeChair', -7.95, -4.4, -HALF - 0.3, { free: true });
  wallPut(r, 'könyvtár', fit({ w: 2.94, d: 0.33, color: c, seed: 12, cols: [0, 1, 2].map((i) => ({ w: 1, s: [['door', 0.62], ['open', 0, { shelves: 5, fill: [['books', 'half', 'books', 'mix', 'books', 'books'], ['half', 'books', 'books', 'books', 'half', 'boxes'], ['books', 'books', 'mix', 'books', 'books', 'half']][i] }]] })) }), 'E', -4.63, FLUSH);
  put(r, 'szőnyeg', rug(1.9, 1.7, '#cfc2a4', '#8a8f6e'), -7.0, -4.15, 0, { rug: true }); put(r, 'olvasófotel', easyChair('#9c6450'), -6.45, -3.95, -2.3); put(r, 'kisasztal', sideTable(0.16, 0.5), -6.12, -4.72); put(r, 'könyv', bedLife, -6.12, -4.72, 0.4, { y: 0.501, on: true });
  put(r, 'függő', dome(2.4, 0.3, '#ded5c2'), -7.2, -3.35, 0, HANG); wallPut(r, 'függöny', windowDress({ drape: '#a9aa92' }), 'S', -7.2, { gap: 0, solid: false });
  S.push({ sp: 'rubberPlant', x: -5.86, y: Y, z: -1.16, h: 1.5, r: 0.32, seed: 4 }); put(r, 'gumifa', mk(0.38, 0.38, 0.4, () => {}), -5.86, -1.16);
}
function bedroom(S) {
  const r = 'a2bed', c = PL('#cdbfac');
  wallPut(r, 'ágy', bed({ w: 1.6, l: 2.0, hb: 1.25 }), 'W', -3.25); for (const z of [-2.2, -4.3]) wallPut(r, `éjjeliszekrény${z}`, nightstand(), 'W', z, { gap: 0.18 });
  put(r, 'éjjelilámpa', tableLamp(0.58, '#e3d8c4'), -11.8, -2.2, 0, { y: 0.521, on: true }); put(r, 'könyvek', bedLife, -11.8, -4.3, 1.2, { y: 0.521, on: true });
  wallPut(r, 'ruhásszekrény', fit({ w: 1.2, d: 0.6, color: c, cols: [{ w: 1, s: [['door', 2.3], ['door', 0]] }] }), 'W', -5.5, FLUSH); wallPut(r, 'polc az ajtónál', fit({ w: 0.92, d: 0.34, color: c, seed: 5, cols: [{ w: 1, s: [['door', 0.8], ['open', 0, { shelves: 4, fill: ['mix', 'books', 'half', 'books', 'boxes'] }]] }] }), 'N', -9.562, FLUSH);
  put(r, 'ágyvég pad', bench(1.3, 0.34), -9.98, -3.25, HALF); wallPut(r, 'komód', dresser(0.95, 0.4), 'E', -4.6); wallPut(r, 'tükör', roundMirror(0.36, 1.6), 'E', -4.6, { gap: 0.003 }); put(r, 'komódváza', posy(0.42, '#9c6450', '#8a8f6e', null, 6), -9.33, -4.85, 0, { y: 0.861, on: true });
  picture(r, 'W', -3.25, 2.05, 1.2, 0.8, A.hills, { px: 160, frame: FR, fw: 0.025, key: 'hills' }); mouldings(r, 'W', [[-3.25, 1.42, 2.3, 1.85]], { c: '#ddcfbf', s: 'plain' });
  put(r, 'szőnyeg', rug(1.9, 2.7, '#e9e1d2', '#c9b697'), -10.6, -3.25, 0, { rug: true }); put(r, 'papírlámpa', lantern(2.9, 0.36, 0.6), -10.7, -3.35, 0, HANG); wallPut(r, 'függöny', windowDress({ drape: '#a58f78' }), 'S', -10.8, { gap: 0, solid: false });
  S.push({ sp: 'fiddleLeafFig', x: -9.42, y: Y, z: -1.22, h: 1.7, r: 0.36, seed: 7 }); put(r, 'fikusz', mk(0.4, 0.4, 0.4, () => {}), -9.42, -1.22);
}
function hall(S) {
  const r = 'a2hall', c = PL(FRONT);
  wallPut(r, 'fogasfal', fit({ w: 3.76, d: 0.48, color: c, seed: 21, cols: [{ w: 0.95, s: [['door', 2.3], ['door', 0]] }, { w: 0.62, s: [['open', 2.3, { shelves: 5, fill: ['shoes', 'shoes', 'baskets', 'fold', 'baskets', 'bowl'] }], ['door', 0]] }, { w: 1.24, s: [['drawers', 0.42, { n: 1 }], ['open', 1.88, { fill: 'clothes' }], ['door', 0]] }, { w: 0.95, s: [['door', 2.3], ['door', 0]] }] }), 'W', -9.62, FLUSH);
  put(r, 'szőnyeg', roundRug(1.15, '#cbb78f', '#8a8f6e'), -0.6, -8.9, 0, { rug: true }); put(r, 'előszobaasztal', roundTable(0.42, 0.74, ST('#d8cfbf'), WAL), -0.6, -8.9); put(r, 'virág', posy(0.62, '#8a8f6e', '#6d7a4a', '#c9563c', 4), -0.6, -8.9, 0, { y: 0.741, on: true });
  put(r, 'gömblámpák', trio(3.0), -0.6, -8.9, 0, HANG); wallPut(r, 'pad', bench(1.35, 0.38, '#9c6450'), 'E', -8.35); wallPut(r, 'kerek tükör', roundMirror(0.45, 1.7), 'E', -8.35, { gap: 0.003 }); for (const z of [-9.1, -7.6]) wallPut(r, `falikar${z}`, sconce(1.75), 'E', z, { gap: 0.003 });
  picture(r, 'S', 0.95, 1.75, 0.7, 1.0, A.ink, { frame: '#2f2c2a', fw: 0.02, key: 'ink' }); wallPut(r, 'függöny', windowDress({ hw: 0.6, sill: 0.95, drape: '#a9aa92', w: 2.2, side: 0.34 }), 'N', -0.85, { gap: 0, solid: false });
  S.push({ sp: 'fiddleLeafFig', x: 1.22, y: Y, z: -6.95, h: 2.0, r: 0.44, seed: 2 }); put(r, 'lantlevelű fikusz', mk(0.5, 0.5, 0.5, () => {}), 1.22, -6.95); wallPut(r, 'esernyőtartó', basket(0.15, 0.42, '#3d4248'), 'E', -9.95);
}
function corridor() {
  const r = 'a2corr', c = PL(FRONT);
  wallPut(r, 'folyosói könyvespolc', fit({ w: 3.3, d: 0.22, color: c, seed: 30, cols: [0, 1, 2, 3].map((i) => ({ w: 1, s: [['door', 0.6], ['open', 0, { shelves: 4, fill: ['books', 'half', 'books', 'books', 'mix', 'books'].slice(i).concat('books', 'half', 'vases', 'books').slice(0, 6) }]] })) }), 'S', -4.87, FLUSH);
  wallPut(r, 'konzol', corridorConsole, 'S', -8.9, { scale: 0.95, gap: 0.024 }); picture(r, 'S', -8.9, 1.75, 0.5, 0.7, A.ginkgo, { px: 110, frame: FR, fw: 0.025, key: 'ginkgo' });
  picture(r, 'N', -7.45, 1.7, 0.7, 1.0, A.ink, { px: 130, frame: '#2f2c2a', fw: 0.02, key: 'ink' }); picture(r, 'N', -6.5, 1.7, 0.5, 0.7, A.ginkgo, { frame: FR, fw: 0.05, key: 'ginkgo' }); picture(r, 'N', -5.45, 1.7, 0.99, 0.66, A.hills, { px: 160, frame: '#2f2c2a', fw: 0.02, key: 'hills' });
  picture(r, 'W', -7.05, 1.75, 0.6, 0.8, A.figure, { px: 120, frame: FR, fw: 0.03, key: 'figure' }); for (const x of [-10.0, -5.85]) put(r, `futó${x}`, rug(3.9, 0.72, '#b9ab8b', '#7d8468'), x, -7.16, 0, { rug: true });
  for (const x of [-5.2, -9.6]) put(r, `gömb${x}`, globe(2.9, 0.15), x, -7.05, 0, HANG);
}
function kitchen(S) {
  const r = 'a2kit', c = PL(SAGE), H = 3.68;
  wallPut(r, 'magas szekrénysor', fit({ w: 2.96, d: 0.6, h: H, color: OAK, fr: 'flat', seed: 41, cols: [{ w: 0.78, s: [['door', 2.2], ['door', 0]] }, { w: 0.92, s: [['drawers', 0.8, { n: 3 }], ['open', 0.62, { inner: ST('#d8cfbf'), fill: 'none' }], ['door', 0.78], ['door', 0]] }, { w: 0.62, s: [['drawers', 0.62, { n: 2 }], ['oven', 1.06], ['door', 0.52, { n: 1 }], ['door', 0]] }, { w: 0.62, s: [['door', 0.72], ['door', 1.48, { left: true }], ['door', 0]] }] }), 'W', -9.4, FLUSH);
  wallPut(r, 'alsó szekrények', fit({ w: 3.7, d: 0.6, h: 0.88, color: c, crown: false, seed: 42, cols: [{ w: 0.63, s: [['door', 0]] }, { w: 0.6, s: [['door', 0]] }, { w: 1.24, s: [['door', 0, { low: 0.14 }]] }, { w: 0.6, s: [['drawers', 0]] }, { w: 0.63, s: [['drawers', 0, { n: 2 }]] }] }), 'N', -5.05, FLUSH);
  wallPut(r, 'munkalap', worktop({ w: 3.7, sink: 0, hob: 1.22, stuff: [['board', -0.98], ['jars', -1.45], ['crock', 0.72], ['fruit', 0.5, 0.12]] }), 'N', -5.05, { gap: 0.014 });
  wallPut(r, 'felső szekrény bal', fit({ w: 1.09, d: 0.36, h: H, y0: 1.52, plinth: 0, color: c, seed: 43, cols: [{ w: 1, s: [['open', 0.36, { fill: 'cups' }], ['door', 1.0], ['door', 0]] }] }), 'N', -6.354, FLUSH); wallPut(r, 'felső szekrény jobb', fit({ w: 1.06, d: 0.36, h: H, y0: 1.52, plinth: 0, color: c, seed: 44, cols: [{ w: 1, s: [['open', 0.36, { fill: 'jars' }], ['door', 1.0], ['door', 0]] }] }), 'N', -3.732, FLUSH);
  put(r, 'kávéfülke', worktop({ w: 0.8, d: 0.36, y: 0.88, up: 0, stuff: [['coffee', -0.15, 0], ['kettle', 0.2, 0]] }), -6.62, -9.28, HALF, { on: true, free: true, y: 0.021 });
  wallPut(r, 'vászonroló', romanBlind(1.38), 'N', -5.05, { gap: 0.11 });
  put(r, 'reggelizőasztal', roundTable(0.42, 0.75, ST('#e4dccd')), -4.95, -9.6); for (const [i, [x, z, a]] of [[-4.4, -9.6, -HALF], [-5.1, -9.02, Math.PI + 0.2], [-5.35, -10.05, 0.75]].entries()) put(r, `szék${i}`, wish('#c9b083', '#6f4a30'), x, z, a, { free: true });
  put(r, 'tulipánok', posy(0.36, '#e9e2d4', '#7d8a5a', '#d98f7a', 9), -4.95, -9.6, 0, { y: 0.751, on: true }); put(r, 'függő', dome(2.9, 0.27, '#9c6450'), -5.0, -9.7, 0, HANG); picture(r, 'E', -9.7, 1.95, 0.5, 0.7, A.ginkgo, { frame: FR, fw: 0.03, key: 'ginkgo' });
}
function bath(S) {
  const r = 'a2bath'; put(r, 'kád', tub(1.68, 0.76), -9.58, -10.6, HALF); put(r, 'zuhany', shower(1.1, 1.15), -7.652, -10.923); wallPut(r, 'dupla mosdó', vanity({ w: 1.34 }), 'E', -9.45); wallPut(r, 'WC', wc, 'W', -8.95, { gap: 0.014 }); wallPut(r, 'törölközőszárító', heatRail(0.52), 'S', -7.52, { gap: 0.014 });
  put(r, 'szőnyeg', mat(0.6, 1.0, '#e6dcc8'), -8.8, -10.4, 0, { rug: true }); put(r, 'szőnyeg2', mat(0.55, 1.2, '#8a8f6e'), -7.95, -9.45, 0, { rug: true }); put(r, 'szennyestartó', basket(0.2, 0.46), -7.4, -8.45); put(r, 'gömb', globe(2.9, 0.18), -8.5, -9.7, 0, HANG);
  S.push({ sp: 'zzPlant', x: -8.72, y: Y, z: -11.18, h: 0.85, r: 0.26, seed: 2 }); put(r, 'növény', mk(0.32, 0.32, 0.3, () => {}), -8.72, -11.18);
}
function wardrobe() {
  const r = 'a2ward', c = OAK, o = (a, f, s = 0) => ['open', a, { shelves: s, fill: f }];
  wallPut(r, 'gardrób nyugat', fit({ w: 2.7, d: 0.55, color: PL(FRONT), seed: 51, cols: [{ w: 0.95, s: [o(1.32, 'clothes'), o(1.1, 'clothes'), o(0, ['boxes'])] }, { w: 0.8, s: [['drawers', 0.72, { n: 4 }], o(1.7, ['fold', 'fold', 'fold', 'baskets'], 3), o(0, ['boxes'])] }, { w: 0.95, s: [o(0.36, 'shoes'), o(2.06, 'clothes'), o(0, ['boxes'])] }] }), 'W', -10.148, FLUSH);
  wallPut(r, 'gardrób kelet', fit({ w: 3.55, d: 0.42, color: PL(FRONT), seed: 52, cols: [{ w: 0.95, s: [o(2.42, 'clothes'), o(0, ['boxes'])] }, { w: 0.8, s: [o(2.42, ['shoes', 'shoes', 'shoes', 'baskets', 'fold', 'bowl'], 5), o(0, ['baskets'])] }, { w: 0.8, s: [['drawers', 0.95, { n: 4 }], o(1.47, ['fold', 'fold', 'half'], 2), o(0, ['boxes'])] }, { w: 1.0, s: [o(1.32, 'clothes'), o(1.1, 'clothes'), o(0, ['baskets'])] }] }), 'E', -9.722, FLUSH);
  wallPut(r, 'állótükör', mirror(0.9, 2.3, 0.05), 'N', -11.14, { gap: 0.004 }); put(r, 'puff', pouf(0.22), -11.14, -11.12); put(r, 'szőnyeg', rug(0.8, 2.0, '#d8cbb3', '#a98f63'), -11.14, -9.9, 0, { rug: true }); put(r, 'gömb', globe(2.9, 0.15), -11.2, -9.6, 0, HANG);
}
export function furnishA() { const S = []; palette('a'); for (const f of [salon, study, bedroom, hall, corridor, kitchen, bath, wardrobe]) f(S); return S.map((s) => ({ ...s, near: true })); }

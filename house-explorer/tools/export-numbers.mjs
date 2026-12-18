// Generates docs/WORKING_NUMBERS.md from the live plan + validator, so the numbers never drift.
// usage: node tools/export-numbers.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as planModule from '../src/house/plan.js';
import { assemble } from '../src/engine/assemble.js';
import { validate } from '../src/engine/validate.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = planModule;
const f = (n) => (typeof n === 'number' ? +n.toFixed(3) : n);
const col = (c) => (c && typeof c === 'object' ? `${c.c} (${c.s})` : c);
const deg = (r) => `${Math.round((r * 180) / Math.PI)}°`;
const model = assemble(planModule);
const v = validate(model, { zfight: true, reach: true });

const L = [];
L.push('# Working numbers – generated from `src/house/plan.js`', '');
L.push(`> Regenerate with \`node tools/export-numbers.mjs\`. Validator: **${v.ok ? 'ALL CHECKS PASSED' : v.errors.length + ' errors'}**.`, '');
L.push('## Global constants', '', '| name | value | note |', '|---|---|---|');
L.push(`| H | ${P.H} m | floor to ceiling |`, `| T_EXT | ${P.T_EXT} m | exterior walls |`, `| T_INT | ${P.T_INT} m | partitions |`);
L.push(`| DOOR_H | ${P.DOOR_H} m | door head |`, `| WIN_SILL / WIN_HEAD | ${P.WIN_SILL} / ${P.WIN_HEAD} m | standard window |`);
L.push(`| GROUND_Y | ${P.GROUND_Y} m | ground below finished floor |`, `| wall base | ${P.plan.base} m | walls start 2 cm under floor (no floor/wall seam) |`);
L.push(`| roof slab | ${P.roof.thickness} m | overhang 0.25 m |`, '| image scale | 75 px/m, origin px (186,185) | plan X→+x east, plan Y→+z south |', '');
L.push('## Walls (rect = [x0, z0, x1, z1])', '', '| # | rect | thickness |', '|---|---|---|');
P.walls.forEach((w, i) => { const [x0, z0, x1, z1] = w.rect; L.push(`| ${i} | [${[x0, z0, x1, z1].map(f).join(', ')}] | ${f(Math.min(x1 - x0, z1 - z0))} |`); });
L.push('', '## Rooms (clear interior rects)', '', '| id | name | rects | area m² | floor | wall |', '|---|---|---|---|---|---|');
for (const r of P.rooms) {
  const a = r.rects.reduce((s, [x0, z0, x1, z1]) => s + (x1 - x0) * (z1 - z0), 0);
  L.push(`| ${r.id} | ${r.name} | ${r.rects.map((rc) => `[${rc.map(f).join(', ')}]`).join(' + ')} | ${a.toFixed(2)} | ${col(r.floor)} | ${col(r.wall)}${r.wainscot ? ` / tile to ${r.wainscot.h} m` : ''} |`);
}
L.push('', '## Openings', '', '| id | type | wall axis | centre c | from–to | width | sill–head | hinge / swing |', '|---|---|---|---|---|---|---|---|');
for (const o of P.openings) L.push(`| ${o.id} | ${o.type} | ${o.axis} | ${o.c} | ${f(o.a0)}–${f(o.a1)} | ${f(o.a1 - o.a0)} | ${o.sill}–${o.head} | ${o.hinge ? `${o.hinge} / ${o.swing > 0 ? '+' : '−'}` : o.swing ? `swing ${o.swing}` : '–'} |`);
L.push('', '## Props (world placement after assembly)', '', '| id | room | type | x | z | y | rot | w×d×h | tris |', '|---|---|---|---|---|---|---|---|---|');
for (const it of model.items) L.push(`| ${it.id} | ${it.room || 'outside'} | ${it.it.type} | ${f(it.x)} | ${f(it.z)} | ${f(it.y)} | ${deg(it.rot)} | ${f(it.spec.w)}×${f(it.spec.d)}×${f(it.spec.h)} | ${it.tris} |`);
L.push('', '## Site works', '', '| id | rect | top |', '|---|---|---|');
for (const s of P.site) L.push(`| ${s.id} | [${s.rect.join(', ')}] | ${s.top} |`);
if (P.garden?.pool) { const g = P.garden.pool; L.push('', '## Pool', '', '| water rect | deck rect | deck top | depth | water below coping |', '|---|---|---|---|---|', `| [${g.water.join(', ')}] | [${g.deck.join(', ')}] | ${g.top} | ${g.depth} | ${g.waterDrop} |`); }
L.push('', '## Validator stats', '', '```json', JSON.stringify(v.info, null, 1), '```', '');
L.push(fs.readFileSync(path.join(root, 'docs', 'STANDARDS.md'), 'utf8'));

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs', 'WORKING_NUMBERS.md'), L.join('\n'));
console.log('wrote docs/WORKING_NUMBERS.md', v.ok ? '(valid)' : v.errors);

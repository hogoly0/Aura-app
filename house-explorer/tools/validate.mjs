// node tools/validate.mjs  -> runs every check, exits 1 on any error
import * as planModule from '../src/house/plan.js';
import { assemble } from '../src/engine/assemble.js';
import { validate } from '../src/engine/validate.js';

const t0 = Date.now();
const model = assemble(planModule);
const res = validate(model);
// z-fight also with every door / slider / garage door fully open
for (const it of model.interactive) it.setOpen(1);
const errs2 = [];
const { zFightCheck } = await import('../src/engine/validate.js');
zFightCheck(model, errs2);
res.errors.push(...errs2.map((e) => e + ' (doors open)'));
for (const it of model.interactive) it.setOpen(0);
console.log(`props: ${model.items.length}, max prop tris: ${res.info.maxPropTris}`);
console.log('tris per type:', JSON.stringify(res.info.propTris));
console.log('z-fight scan:', JSON.stringify(res.info.zfight));
console.log('garage level profile (inside -> drive):', JSON.stringify(res.info.garageLevel));
console.log('reach:', JSON.stringify(res.info.reach));
if (res.errors.length) { console.log(`\n${res.errors.length} ERRORS`); res.errors.forEach((e) => console.log(' ', e)); }
else console.log('\nALL CHECKS PASSED');
console.log(`(${Date.now() - t0} ms)`);
process.exit(res.errors.length ? 1 : 0);

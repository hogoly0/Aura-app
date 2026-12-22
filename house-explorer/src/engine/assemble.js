// Assemble the whole house scene graph from plan data. Runs in browser AND node (no DOM use).
import { buildGates } from './gates.js';
import * as THREE from '../../vendor/three.module.js';
import { buildZen, planBeds } from './zen.js';
import { PartBuilder, makeMaterials } from './parts.js';
import { PROPS } from './props.js';
import { buildStructure } from './structure.js';
import { buildGround, buildPool } from './landscape.js';
import { against } from '../house/plan.js';

export function propSpec(type, opts = {}) {
  const f = PROPS[type];
  if (!f) throw new Error(`unknown prop type ${type}`);
  return f(opts || {});
}

/** world footprint polygon (4 corners) of a prop at (x,z,rot) */
export function footprint(x, z, rot, w, d, round = false) {
  const c = Math.cos(rot), s = Math.sin(rot);
  if (round) return Array.from({ length: 12 }, (_, k) => [x + (w / 2) * Math.cos((k * Math.PI) / 6), z + (d / 2) * Math.sin((k * Math.PI) / 6)]);
  // rotY(rot): local (lx,lz) -> (lx*c + lz*s, -lx*s + lz*c)
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
}

export function assemble(planModule, materials = makeMaterials()) {
  const { plan, furniture, exterior, site, GROUND_Y } = planModule;
  const root = new THREE.Group(); root.name = 'house';
  const structure = buildStructure(plan, materials);
  root.add(structure.slab, structure.walls, structure.floors, structure.roof, structure.openingGroup);

  // ---- site works ----
  const sitePB = new PartBuilder();
  for (const s of site) {
    if (s.topN === undefined) { sitePB.boxMM(s.rect[0], GROUND_Y, s.rect[1], s.rect[2], s.top, s.rect[3], s.color); continue; }
    // ramp: top runs from topN (north edge) to top (south edge)
    const [x0, z0, x1, z1] = s.rect, g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (x0 + x1) / 2, p.getY(i) < 0 ? GROUND_Y : p.getZ(i) < 0 ? s.topN : s.top, p.getZ(i) + (z0 + z1) / 2);
    g.computeVertexNormals(); sitePB._push(g, s.color);
  }
  const siteObj = sitePB.build(materials); siteObj.name = 'site';
  root.add(siteObj);
  // ---- landscape: pool + ground with a cut-out under the pool deck ----
  const garden = planModule.garden || {};
  const pool = garden.pool ? buildPool(garden.pool, materials) : null;
  if (pool) root.add(pool);
  const ground = buildGround(GROUND_Y, garden.pool?.deck, materials);
  root.add(ground);
  // ---- Japanese side gardens: raked gravel paths, cobble edging, stepping stones (engine/zen.js)
  const slabs = [...site.map((s) => s.rect), ...(garden.pool ? [garden.pool.deck] : [])];
  const zen = buildZen(garden.zen || [], GROUND_Y, materials, garden.beds || [], slabs);
  root.add(zen.group);

  // ---- props ----
  const items = [];
  const byId = {};
  const place = (it, isExterior) => {
    const spec = propSpec(it.type, it.opts);
    const pb = new PartBuilder();
    spec.build(pb);
    const obj = pb.build(materials);
    obj.name = `prop:${it.id}`;
    let x, z, rot, y = 0;
    if (it.on) {
      const p = byId[it.on];
      if (!p) throw new Error(`${it.id}: parent ${it.on} not placed yet`);
      rot = p.rot;
      const [ox, oz] = it.offset || [0, 0];
      const c = Math.cos(rot), s = Math.sin(rot);
      x = p.x + ox * c + oz * s; z = p.z - ox * s + oz * c;
      y = p.y + p.spec.h;
    } else if (it.wall) {
      const [side, face, along] = it.wall;
      ({ x, z, rot } = against(side, face, along, spec.d));
    } else ({ x, z, rot } = it.at);
    if (it.y !== undefined) y = it.y;
    else if (isExterior && spec.exterior) y = GROUND_Y;
    obj.position.set(x, y, z);
    obj.rotation.y = rot;
    obj.userData.item = it.id;
    root.add(obj);
    const rec = { id: it.id, it, spec, obj, x, z, y, rot, room: it.room, exterior: isExterior,
      poly: spec.footprint ? footprint(x, z, rot, spec.footprint[0], spec.footprint[1], spec.round) : footprint(x, z, rot, spec.w, spec.d, spec.round), y0: y + (spec.y0 || 0), y1: y + spec.h, tris: obj.userData.tris };
    items.push(rec); byId[it.id] = rec;
  };
  furniture.forEach((it) => place(it, false));
  exterior.forEach((it) => place(it, true));
  // garden gates open and shut like the house doors (engine/gates.js)
  const gates = buildGates(garden.gates || [], materials, GROUND_Y);
  root.add(gates.group);
  // curved planting beds: planted once the props stand (they avoid the ones inside a bed)
  zen.bedItems = planBeds(zen.beds, items, GROUND_Y, slabs);

  return { root, structure, items, byId, interactive: [...structure.interactive, ...gates.interactive], materials, plan, pool, ground, garden, zen };
}

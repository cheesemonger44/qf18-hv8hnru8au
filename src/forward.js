// The ground between the guns and the front line: what the infantry kept there, and what was left of the
// country. Sources and assumptions: docs/wire-and-ruin-notes.md.
//   · a signboard at the entrance of each communication trench, where it begins (src/roadplan.js,
//     TRENCH_HEADS): "signposts should always be placed at the entrance to communication trenches" (NIOTW,
//     p. 31). The names are ASSUMED: London streets, as the British named many of theirs.
//   · on the farmland, a battalion headquarters in dug-outs in a bank by the entrance on the main road, its
//     reserve near it (the reserve "more usually of dugouts, often formed by improving the cover afforded by
//     some natural feature": NIOTW p. 20). Where, and its board, ASSUMED. (On the downs it is in the sunken
//     road: src/roads.js.)
//   · a forward dump by another entrance: coils of barbed wire, screw pickets, knife-rests, sandbags, boxes
//     of small-arms ammunition, duckboards, water tins: the stores of the wiring parties and the trenches
//     (NIOTW pp. 32–33; the brigade workshop making up knife-rests and trench signboards, p. 47). Its place and quantities ASSUMED.
//   · at each trench head a track or road reaches: rations and water in petrol tins; by the head nearest the
//     main road's end, a water point; the forward dump also the engineers' (R.E.) dump; UP and DOWN boards
//     (see below; docs/battlefield-notes.md).
//   · stretches of old trench between the support and reserve lines, given up when the line was straightened or
//     dug forward, half fallen in and grassed over (src/oldline.js has the old lines behind the guns): on the
//     farmland the first trenches of 1914, on the downs the French trenches of 1915 (ASSUMED).
//   · a plough and a harrow left in the fields when the farmers went (ASSUMED).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { zBritish, zBritishSupport, zBritishReserve, nearTrench, OPEN } from './front.js';
import { nearRoad, nearestOn, roadPlan, TRENCH_HEADS } from './roadplan.js';
import { buildTrenches } from './trenches.js';

const rng = (seed) => { let k = seed; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; };
const col = (r, g, b) => new THREE.Color(r, g, b);
const NAMES = ['CHEAPSIDE', 'BOND ST.', 'PICCADILLY', 'REGENT ST.', 'OXFORD ST.', 'HIGH HOLBORN', 'STRAND', 'FLEET ST.'];

export function buildForward(scene, { groundMat } = {}) {
  const group = new THREE.Group(); group.name = 'forward';
  if (OPEN || !MAP.commTrenchesB) return group;
  const rand = rng(1915);
  const parts = [];
  const add = (geo, c, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), k = 0.85 + rand() * 0.3;
    for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  const WOOD = col(0.06, 0.045, 0.03), BAGS = MAP.summer ? col(0.075, 0.066, 0.048) : col(0.06, 0.052, 0.04), IRON = col(0.02, 0.015, 0.012);
  const BOX = col(0.09, 0.075, 0.05), TIN = col(0.05, 0.06, 0.045), SPOIL = MAP.summer ? col(0.1, 0.1, 0.06) : col(0.085, 0.08, 0.06);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const stoves = [];   // (where smoke goes up at dawn and dusk: src/stoves.js)
  group.userData.stoves = stoves;

  // ---- signboards at the communication trenches' entrances ----
  const entrances = TRENCH_HEADS.map((h) => ({ x: h.x, z: h.z, i: h.i, name: NAMES[h.i % NAMES.length] }));
  [...entrances].sort((a, b) => a.x - b.x).forEach((e, k) => { e.up = k % 2 === 0; });
  for (const e of entrances) {
    // the trench's mouth at the road's edge (it comes in square, along −z: src/targets.js): its sides
    // built up with sandbags, timber steps down to the floor, 6 ft below (steps' make ASSUMED)
    const g0 = H(e.x, e.z);
    // (in courses of single bags, headers and stretchers, a little out of true)
    const bag = new THREE.BoxGeometry(0.5, 0.15, 0.27);
    for (const sd of [-1, 1]) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) {
      const z = e.z - 0.3 - k * 0.52 - (c % 2) * 0.26, x = e.x + sd * (1.0 + (c % 2) * 0.04);
      add(bag, BAGS, x, H(x, z) - 0.02 + c * 0.15 + 0.075, z, Math.PI / 2 + (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.08);
    }
    for (let k = 0; k < 4; k++) {
      const z = e.z - 0.35 - k * 0.55, topY = g0 - 0.4 - k * 0.38, floor = g0 - 1.95;
      add(box(0.95, topY - floor, 0.55), WOOD, e.x, (topY + floor) / 2, z);
    }
    const x = e.x + 1.9, z = e.z - 2.6, g = H(x, z);
    add(box(0.09, 1.9, 0.09), WOOD, x, g + 0.95, z, 0, (rand() - 0.5) * 0.08);
    group.add(board(e.name, x, g + 1.65, z + 0.06, 0.95));
    // and which way it is to be used: the communication trenches were one-way, some for going up to the
    // line and some for coming down, so that parties carrying up did not meet the relieved and the wounded
    // coming back (which trenches, ASSUMED: every other one)
    group.add(board(e.up ? 'UP' : 'DOWN', x, g + 1.33, z + 0.06, 0.5));
  }

  // ---- the battalion headquarters: dug-outs in a bank by the entrance nearest the main road (on the downs,
  // in the sunken road instead: src/roads.js) ----
  const mainPts = roadPlan().find((r) => r.id === 'main').pts;
  if (!roadPlan().some((r) => r.kind === 'sunken')) {
    const e = entrances.reduce((a, b) => (nearestOn(mainPts, b.x, b.z).d < nearestOn(mainPts, a.x, a.z).d ? b : a));
    const x0 = e.x - 26, z0 = e.z - 8;   // (beside the entrance, forward of the road)
    // a low bank of spoil and sandbags with two entrances framed in timber, steps going down
    add(box(14, 1.2, 4).translate(0, 0.6, 0), SPOIL, x0 + 5, H(x0 + 5, z0), z0, 0.02);
    for (const dx of [1.5, 8.5]) {
      const x = x0 + dx, g = H(x, z0 + 2);
      add(box(1.6, 1.4, 0.5), BAGS, x - 1.2, g + 0.7, z0 + 2.2);
      add(box(1.6, 1.4, 0.5), BAGS, x + 1.2, g + 0.7, z0 + 2.2);
      add(box(1.1, 0.12, 0.2), WOOD, x, g + 1.35, z0 + 2.1);            // the lintel
      for (const s of [-0.5, 0.5]) add(box(0.12, 1.4, 0.12), WOOD, x + s, g + 0.7, z0 + 2.1);
      add(box(0.95, 1.2, 0.05), col(0.008, 0.007, 0.006), x, g + 0.62, z0 + 2.05);   // the dark doorway
    }
    add(box(0.09, 1.9, 0.09), WOOD, x0 + 5, H(x0 + 5, z0 + 3) + 0.95, z0 + 3);
    group.add(board('BN. H.Q.', x0 + 5, H(x0 + 5, z0 + 3) + 1.65, z0 + 3.06, 0.75));
    // the stovepipes up through the bank (ASSUMED)
    for (const dx of [3.2, 10.4]) { const x = x0 + dx, z = z0 - 0.6, y = H(x, z) + 1.2; add(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), IRON, x, y + 0.35, z); stoves.push({ x, y: y + 0.8, z, k: 0.8 }); }
  }

  // ---- the forward dump by another entrance, one at the end of a track (src/roadplan.js), the nearest the
  // middle: the stores of the wiring parties and the trenches ----
  const tracked = entrances.filter((e) => roadPlan().some((r) => r.head === e.i));
  if (tracked.length) {
    const e = tracked.reduce((a, b) => (Math.abs(b.x) < Math.abs(a.x) ? b : a)), x0 = e.x + 6, z0 = e.z + 1;
    const coil = new THREE.TorusGeometry(0.28, 0.12, 6, 12);
    for (let i = 0; i < 14; i++) add(coil, IRON, x0 + (i % 7) * 0.62, H(x0, z0) + 0.13 + Math.floor(i / 7) * 0.24, z0 + (rand() - 0.5) * 0.1, Math.PI / 2 + (rand() - 0.5) * 0.2, Math.PI / 2);
    // bundles of screw pickets, 5 ft 10½ in (NIOTW fig. 24)
    for (let b = 0; b < 3; b++) for (let i = 0; i < 9; i++) add(box(0.03, 0.03, 1.8), IRON, x0 + 5.0 + (i % 3) * 0.05 + b * 0.5, H(x0, z0) + 0.04 + Math.floor(i / 3) * 0.045, z0 - 1.8 + (rand() - 0.5) * 0.04);
    // boxes of small-arms ammunition, sandbags in bales, duckboards stacked, petrol tins of water
    for (let i = 0; i < 12; i++) add(box(0.3, 0.2, 0.42), BOX, x0 + 1 + (i % 4) * 0.36, H(x0, z0) + 0.1 + Math.floor(i / 4) * 0.21, z0 - 3.4, (rand() - 0.5) * 0.06);
    for (let i = 0; i < 4; i++) add(box(0.7, 0.35, 0.5), BAGS, x0 + 3.2 + i * 0.75, H(x0, z0) + 0.17, z0 - 3.6);
    for (let i = 0; i < 6; i++) add(box(0.65, 0.08, 1.85), WOOD, x0 + 7.5, H(x0, z0) + 0.04 + i * 0.09, z0 - 3.5, (rand() - 0.5) * 0.08);
    for (let i = 0; i < 8; i++) add(box(0.24, 0.34, 0.17), TIN, x0 + 9 + (i % 4) * 0.27, H(x0, z0) + 0.17, z0 - 1.5 - Math.floor(i / 4) * 0.2);
    // the engineers' stores: timber in stacks, sheets of corrugated iron, frames for revetting (ASSUMED)
    for (let i = 0; i < 10; i++) add(box(0.22, 0.08, 3.6), col(0.12, 0.09, 0.06), x0 + 14 + (i % 5) * 0.24, H(x0, z0) + 0.05 + Math.floor(i / 5) * 0.09, z0 - 2.2, (rand() - 0.5) * 0.03);
    for (let i = 0; i < 9; i++) add(box(0.76, 0.02, 2.0), col(0.11, 0.115, 0.11), x0 + 15.8, H(x0, z0) + 0.03 + i * 0.03, z0 + 0.6, (rand() - 0.5) * 0.06);
    for (let i = 0; i < 4; i++) {
      // an A-frame (for revetting a trench in soft ground), stood on end against the stack
      const x = x0 + 17.6 + i * 0.35, z = z0 - 1.4, g = H(x, z);
      for (const s of [-1, 1]) add(box(0.07, 1.9, 0.07), col(0.12, 0.09, 0.06), x, g + 0.9, z + s * 0.32, 0, 0.05, s * 0.18);
      for (const y of [0.45, 1.2]) add(box(0.05, 0.05, 0.9 - y * 0.25), col(0.12, 0.09, 0.06), x, g + y, z);
    }
    add(box(0.09, 1.9, 0.09), WOOD, x0 + 13, H(x0 + 13, z0 + 1.2) + 0.95, z0 + 1.2);
    group.add(board('R.E. DUMP', x0 + 13, H(x0 + 13, z0 + 1.2) + 1.65, z0 + 1.26, 0.85));
    // two knife-rests ready to go up (NIOTW fig. 36)
    for (let k = 0; k < 2; k++) {
      const x = x0 + 11 + k * 0.9, z = z0 - 2.5, g = H(x, z);
      for (const u of [-0.9, 0.9]) for (const s of [-1, 1]) add(box(0.035, 0.95, 0.035), WOOD, x + s * 0.2, g + 0.38, z + u, 0, 0, s * 0.5);
      add(box(0.04, 0.04, 2.0), WOOD, x, g + 0.42, z);
    }
  }

  // ---- where the communication trenches begin: the infantry's supply, set down at the trench heads ----
  // Everything for the battalions in the line came up by night to the heads of the communication trenches,
  // on wagons and limbers along the tracks, and went on from there by hand, by carrying parties. Here, by
  // each head a track or road reaches:
  //   · rations, in sandbags, a company's to a bag or two, and boxes (biscuit, jam, bully beef);
  //   · water, carried up in two-gallon petrol tins: rows of them, filled, waiting for the carrying parties,
  //     and the empties brought back (FLIMSIES: the tins re-used for water);
  // by the head nearest the main road's end, a water point: canvas tanks on frames, filled from the water
  // carts that came up at night (one left there), and the tins filled from them;
  // and the forward dump (above) made an engineers' (R.E.) dump: timber, corrugated iron, frames for
  // revetting the trenches. Quantities and places ASSUMED.
  const served = entrances.filter((e) => roadPlan().some((r) => r.head === e.i) || nearRoad(e.x, e.z + 4) < 16);
  const clear = (x, z, r = 2.2) => nearRoad(x, z) > r && !nearTrench(x, z, 3);
  // somewhere beside the entrance, off the road and the track: the first of a few tries that is clear
  const near = (e, tries) => { for (const [dx, dz] of tries) { const x = e.x + dx, z = e.z + dz; if (clear(x, z) && clear(x + 3, z) && clear(x - 3, z)) return [x, z]; } return null; };
  const TINW = col(0.055, 0.06, 0.05), RATION = MAP.summer ? col(0.11, 0.098, 0.07) : col(0.095, 0.085, 0.062);
  const tin = (x, z, y = 0, ry = 0) => add(box(0.24, 0.34, 0.17), TINW, x, H(x, z) + 0.17 + y, z, ry + (rand() - 0.5) * 0.12);
  const end = mainPts[mainPts.length - 1];
  const waterAt = served.length ? served.reduce((a, b) => (Math.hypot(b.x - end[0], b.z - end[1]) < Math.hypot(a.x - end[0], a.z - end[1]) ? b : a)) : null;
  for (const e of served) {
    const at = near(e, [[-7, 5], [7, 5], [-8, 10], [8, 10], [-12, 4], [12, 4]]);
    if (!at) continue;
    const [x0, z0] = at;
    // the ration bags in a heap, tied at the neck; boxes stacked by them
    for (let i = 0; i < 14; i++) { const a = rand() * 6.28, r = rand() * 1.1; add(new THREE.SphereGeometry(0.26, 7, 5).scale(1, 0.75, 1.25), RATION, x0 + Math.cos(a) * r, H(x0, z0) + 0.18 + (r < 0.5 ? 0.25 : 0), z0 + Math.sin(a) * r, rand() * 3); }
    for (let i = 0; i < 8; i++) add(box(0.5, 0.28, 0.36), BOX, x0 + 1.8 + (i % 2) * 0.52, H(x0, z0) + 0.14 + Math.floor(i / 4) * 0.29, z0 - 0.6 + Math.floor(i / 2) % 2 * 0.38, (rand() - 0.5) * 0.08);
    // the water tins in rows
    for (let i = 0; i < 24; i++) tin(x0 - 2.2 + (i % 8) * 0.27, z0 + 1.6 + Math.floor(i / 8) * 0.22);
    for (let i = 0; i < 6; i++) tin(x0 - 3.6 + rand() * 0.8, z0 + 1.2 + rand() * 0.8, 0, rand() * 3);   // (empties back from the line, thrown down)
    // a dug-out by it for the men of the dump, its stove's smoke
    if (rand() < 0.6) stoves.push({ x: x0 - 4, y: H(x0 - 4, z0 - 2) + 0.4, z: z0 - 2, k: 0.5 });
  }
  if (waterAt) {
    const at = near(waterAt, [[14, 8], [-14, 8], [16, 14], [-16, 14], [20, 6], [-20, 6]]);
    if (at) {
      const [x0, z0] = at, g0 = H(x0, z0);
      // two canvas tanks on their frames
      for (let k = 0; k < 2; k++) {
        const x = x0 + k * 4.6, z = z0, g = H(x, z);
        add(new THREE.CylinderGeometry(1.6, 1.6, 1.0, 14, 1, true), col(0.14, 0.13, 0.09), x, g + 0.5, z);
        add(new THREE.CircleGeometry(1.55, 14).rotateX(-Math.PI / 2), col(0.03, 0.035, 0.035), x, g + 0.88, z);
        for (let n = 0; n < 6; n++) { const a = n / 6 * Math.PI * 2; add(box(0.07, 1.1, 0.07), WOOD, x + Math.cos(a) * 1.65, g + 0.55, z + Math.sin(a) * 1.65); }
      }
      // a water cart, its shafts down on the ground: the tank on two wheels, the pump at the back
      {
        const x = x0 + 2.3, z = z0 + 5.2, g = H(x, z), CART = col(0.06, 0.07, 0.05);
        add(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 14).rotateZ(Math.PI / 2), CART, x, g + 1.15, z);
        for (const s of [-1, 1]) {
          add(new THREE.TorusGeometry(0.66, 0.05, 6, 18).rotateY(Math.PI / 2), WOOD, x + s * 0.98, g + 0.68, z);
          for (let n = 0; n < 6; n++) add(box(0.04, 1.28, 0.05), WOOD, x + s * 0.98, g + 0.68, z, 0, n / 6 * Math.PI);
          add(box(0.06, 0.08, 2.4), WOOD, x + s * 0.5, g + 0.5, z - 1.7, 0, -0.32);   // the shafts, down
        }
        add(box(2.1, 0.08, 0.08), IRON, x, g + 0.68, z);   // the axle
        add(box(0.3, 0.45, 0.3), IRON, x, g + 1.2, z + 1.05);   // the pump and filters at the back
      }
      // tins being filled, in rows by the tanks
      for (let i = 0; i < 40; i++) tin(x0 - 2.5 + (i % 10) * 0.27, z0 - 2.6 - Math.floor(i / 10) * 0.22);
      add(box(0.09, 1.9, 0.09), WOOD, x0 - 3.2, g0 + 0.95, z0 + 1.6);
      group.add(board('WATER', x0 - 3.2, g0 + 1.65, z0 + 1.66, 0.7));
    }
  }

  // ---- smoke from the braziers in the support and reserve trenches, at dawn and dusk (src/stoves.js) ----
  for (const zf of [zBritishSupport, zBritishReserve]) for (let x = -2600 + rand() * 120; x < 2600; x += 150 + rand() * 110) {
    if (rand() < 0.25) continue;
    const z = zf(x) + 0.6;
    if (nearRoad(x, z) < 4) continue;
    stoves.push({ x, y: H(x, z) - 0.8, z, k: 0.35 + rand() * 0.35 });
  }

  // ---- old trenches between the support and reserve lines, given up and grassed over (ASSUMED) ----
  // Stretches of an earlier line, left behind when the line was straightened or dug forward: on the farmland the
  // first trenches of 1914, dug where the armies met; on the downs the French trenches of the 1915 fighting.
  // Built as the old lines behind the guns are (src/oldline.js), in the ground's own turf, a broken stake or two.
  if (groundMat) {
    const fire = [];
    for (let n = 0; n < 6; n++) {
      const xc = -2200 + n * 800 + (rand() - 0.5) * 300, len = 90 + rand() * 90;
      const back = (zBritishSupport(xc) - zBritish(xc)) + 40 + rand() * (zBritishReserve(xc) - zBritishSupport(xc) - 60);
      const ph = rand() * 6, zf = (x) => zBritish(x) + back + 6 * Math.sin(x / 70 + ph);
      // trimmed back from the communication trenches and roads that cross it
      const ok = (x) => !nearTrench(x, zf(x), 8) && nearRoad(x, zf(x)) > 6;
      let x0 = xc - len / 2, x1 = xc + len / 2;
      for (let x = xc; x <= x1; x += 2) if (!ok(x)) { x1 = x - 6; break; }
      for (let x = xc; x >= x0; x -= 2) if (!ok(x)) { x0 = x + 6; break; }
      if (x1 - x0 < 40) continue;
      fire.push({ zf, s: -1, x0, x1, kind: 'old', id: 'old-' + n });
      for (let k = 0; k < 4; k++) { const sx = x0 + rand() * (x1 - x0), sz = zf(sx) + (rand() - 0.5) * 2.5; add(box(0.06, 0.4 + rand() * 0.5, 0.06), WOOD, sx, H(sx, sz) + 0.2, sz, 0, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.6); }
    }
    if (fire.length) { const t = buildTrenches(scene, { fire, comm: [] }, { turf: groundMat }); t.name = 'old trenches'; }
  }

  // ---- a plough and a harrow left in the fields (ASSUMED) ----
  {
    const spot = (z0) => { for (let k = 0; k < 40; k++) { const x = -1500 + rand() * 3000, z = zBritish(x) + z0 + rand() * 150; if (!nearTrench(x, z, 15) && nearRoad(x, z) > 10) return [x, z]; } return null; };
    const p = spot(560);
    if (p) {
      const [x, z] = p, g = H(x, z), yaw = rand() * 6;
      add(box(0.12, 0.12, 2.6), IRON, x, g + 0.5, z, yaw, 0.15);                                     // the beam
      for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12).rotateZ(Math.PI / 2), IRON, x + Math.cos(yaw) * s * 0.4, g + 0.35, z - Math.sin(yaw) * s * 0.4, yaw);
      add(box(0.5, 0.35, 0.05), IRON, x + Math.sin(yaw) * 1.1, g + 0.2, z + Math.cos(yaw) * 1.1, yaw + 0.6, 0.3);   // the mouldboard
      for (const s of [-1, 1]) add(box(0.05, 0.05, 1.1), WOOD, x + Math.sin(yaw) * 1.6 + Math.cos(yaw) * s * 0.3, g + 0.65, z + Math.cos(yaw) * 1.6 - Math.sin(yaw) * s * 0.3, yaw, -0.5);   // the handles
    }
    const h = spot(420);
    if (h) {
      const [x, z] = h, g = H(x, z), yaw = rand() * 6;
      for (let i = 0; i < 5; i++) add(box(1.8, 0.08, 0.08), IRON, x + Math.sin(yaw) * (i - 2) * 0.4, g + 0.15, z + Math.cos(yaw) * (i - 2) * 0.4, yaw, 0, 0.1);
      for (const s of [-1, 1]) add(box(0.08, 0.08, 1.8), IRON, x + Math.cos(yaw) * s * 0.85, g + 0.16, z - Math.sin(yaw) * s * 0.85, yaw);
    }
  }

  const mesh = new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'forward things';
  group.add(mesh);
  scene.add(group);
  return group;
}

// a painted board on a post (black on pale planks, as the boards of the time)
function board(text, x, y, z, w) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const k = c.getContext('2d');
  k.fillStyle = '#cfc6b0'; k.fillRect(0, 0, 512, 128);
  for (let n = 0; n < 60; n++) { k.fillStyle = `rgba(110,90,60,${Math.random() * 0.14})`; k.fillRect(0, Math.random() * 128, 512, 1 + Math.random() * 2); }
  k.fillStyle = '#17130d'; k.font = 'bold 66px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText(text, 256, 68, 480);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: 0.95 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, w / 4, 0.03), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), wood]);
  m.position.set(x, y, z); m.rotation.z = (Math.random() - 0.5) * 0.06; m.castShadow = true;
  return m;
}

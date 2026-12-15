// Targets downrange: the trenches and wire of both front lines, a machine-gun post, the German
// support line, a company of infantry in the open (src/infantry.js), a hostile field battery at the edge of a wood, and the village (built with the landscape).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zBritishReserve, oldRoadCrossings, GERMAN_MG, zGermanWire, zBritish, zBritishSupport, zGerman, zSupport, zSecond, SECOND_X0, SECOND_X1, FRONT_X0, FRONT_X1, HOSTILE, COLUMN, CAMP, RAILHEAD, RAIL_HALF, OPEN, REDOUBTS, OUTPOSTS } from './front.js';
import { VILLAGE, prism } from './landscape.js';

import { buildTrenches, buildPillbox, buildSangar } from './trenches.js';
import { OLD_LINES, OLD_X0, OLD_X1, oldLineLanes } from './oldline.js';
import { buildWire } from './wire.js';
import { MAP, ENEMY } from './maps.js';
import { H } from './ground.js';
import { TRENCH_HEADS } from './roadplan.js';
import { mulberry } from './util.js';

// group: how they are listed in the Target box
const FRONT = 'Their front system', BEHIND = 'Behind their front', DEEP = 'Their second line and beyond';
export const TARGETS = [
  { id: 'wire', group: FRONT, name: `${ENEMY} wire`, sub: MAP.dry ? 'the belt in front of their front line' : 'the belt in front of their front line: not galvanised but rusted, brown close to, a dark band a long way off', x: 60, z: zGerman(60) + 26, ammo: 'shrapnel', look: 70 },
  { id: 'front', group: FRONT, name: `${ENEMY} front-line trench`, sub: 'infantry in the fire bays', x: -240, z: zGerman(-240), ammo: 'shrapnel', look: 70 },
  { id: 'mg', group: FRONT, name: 'Machine-gun post', sub: MAP.dry ? 'a stone sangar roofed with timber, in their front line' : 'a concrete emplacement in their front line', x: MAP.mgX, z: zGerman(MAP.mgX), ammo: 'he', look: 55 },
  { id: 'support', group: FRONT, name: 'Support trench', sub: '200 yds behind their front line', x: -120, z: zSupport(-120), ammo: 'he', look: 70 },
  { id: 'infantry', group: BEHIND, name: 'Infantry in the open', sub: 'a company moving up the track in column, four abreast', x: COLUMN.x, z: COLUMN.z, ammo: 'shrapnel', look: 55, converge: true },
  { id: 'village', group: BEHIND, name: 'Village crossroads', sub: MAP.flat ? 'billets and the road junction' : MAP.dry ? 'billets and the road junction, out on the plain' : 'billets and the road junction, on the ridge', x: VILLAGE.x, z: VILLAGE.y, ammo: 'he', look: 160 },
  ...(MAP.forts || []).filter((f) => f.held === 'german').map((f) => ({ id: 'fort', group: BEHIND, name: f.name, sub: 'concrete and steel under earth, inside a dry ditch: work for the heavy howitzers; the field guns search its approaches', x: f.x, z: f.z + f.r * 0.6, ammo: 'he', look: 220 })),
  { id: 'battery', group: BEHIND, name: 'Hostile battery', sub: 'four field guns at the edge of a wood', x: HOSTILE.x, z: HOSTILE.z, ammo: 'he', look: 80 },
  { id: 'wire2', group: DEEP, name: 'Second-line wire', sub: 'the belt in front of their second position', x: 180, z: zSecond(180) + 28, ammo: 'shrapnel', look: 70 },
  { id: 'second', group: DEEP, name: 'Second-line trench', sub: 'their second position, about 3,300 yds behind their front line', x: -300, z: zSecond(-300), ammo: 'he', look: 70 },
  { id: 'camp', group: DEEP, name: MAP.dry ? 'Reserve camp' : 'Reserve hutments', sub: MAP.dry ? 'a reserve battalion\'s tents beside an olive grove' : 'a reserve battalion\'s huts at the edge of a wood', x: CAMP.x, z: CAMP.z, ammo: 'he', look: 110 },
  { id: 'railhead', group: DEEP, name: 'Railhead and dumps', sub: 'stores and ammunition at the end of a light railway', x: RAILHEAD.x, z: RAILHEAD.z, ammo: 'he', look: 160 },
  // Your own position: the ground under you at the moment you call for fire on it (src/main.js, markMine),
  // where it stays as you move on; called again, it moves to where you are then. Not on the map until called.
  // (pick: its line in the target boxes; said: what the officers call it in their orders)
  { id: 'mine', group: 'Where you are', name: 'Your position', pick: 'Fire on my position', said: 'the observer\u2019s position', sub: 'where you called for fire', x: 0, z: 0, ammo: 'he', look: 60, mine: true, marked: false },
];
for (const t of TARGETS) t.y = H(t.x, t.z);

// ---------- geometry helpers ----------
// A communication trench: zig-zags from one line back to the next.
function zigzag(ax, az, bx, bz, amp = 5, step = 14) {
  const n = Math.floor(Math.hypot(bx - ax, bz - az) / step);
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([ax + (bx - ax) * t + (i % 2 ? amp : -amp), az + (bz - az) * t]); }
  return pts;
}
// A strip along a polyline with a cross-section profile [[offset, height], …]; for a line running +x, offsets are towards +z.
export function profileStrip(pts, profile, colour, rand, vary = 0.12) {
  const pos = [], col = [], idx = [];
  const nP = profile.length;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = -tz, nz = tx;
    for (const [off, h] of profile) {
      const x = pts[i][0] + nx * off, z = pts[i][1] + nz * off;
      pos.push(x, H(x, z) + h * (0.85 + rand() * 0.3) + (MAP.flat ? 0 : 0.07), z);
      const k = 1 - vary + rand() * vary * 2;
      col.push(colour.r * k, colour.g * k, colour.b * k);
    }
    if (i < pts.length - 1) {
      const r0 = i * nP, r1 = (i + 1) * nP;
      for (let j = 0; j < nP - 1; j++) idx.push(r0 + j, r1 + j, r0 + j + 1, r0 + j + 1, r1 + j, r1 + j + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const coloured = (geo, c, m4) => {
  const g = (geo.index ? geo.toNonIndexed() : geo.clone());
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (m4) g.applyMatrix4(m4);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
export const M = (x, y, z, ry = 0, rx = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(...s));

export function buildTargets(scene) {
  const rand = mulberry(1917);
  const col = (r, g, b) => new THREE.Color(r, g, b);
  const geos = [];
  const chalk = col(0.22, 0.21, 0.18), earth = col(0.13, 0.105, 0.075), floor = col(0.028, 0.022, 0.017), bags = col(0.24, 0.22, 0.17);

  // Each trench is dug into the ground (src/trenches.js): collected here, built below.
  const fireLines = [], commLines = [];
  // (each line's character, src/trenches.js CHAR: ours and theirs, front, support and behind)
  const KIND = { zBritish: 'front', zBritishSupport: 'support', zBritishReserve: 'reserve', zGerman: 'gfront', zSupport: 'gsupport', zSecond: 'gsecond' };
  const trench = (zf, facing, x0 = FRONT_X0, x1 = FRONT_X1, id = null) => fireLines.push({ zf, s: facing, x0, x1, id, kind: KIND[id] || (OPEN ? (facing < 0 ? 'outpost' : 'redoubt') : 'front') });   // facing: +1 if the enemy is on the +z side of the line
  // German lines face +z (the British), the British line −z; offsets in profileStrip are towards +z.
  if (OPEN) {
    // An open front (front.js): each Ottoman redoubt a closed work round its low rise, the front face
    // towards the British, the sides bent back to the rear trench, a trench up the middle between them
    for (const r of REDOUBTS) {
      trench(r.zf, 1, r.x0, r.x1); trench(r.zr, 1, r.b0, r.b1);
      for (const [xa, xb, out] of [[r.x0 + 3, r.b0 + 3, -1], [r.x1 - 3, r.b1 - 3, 1]]) {
        const za = r.zf(xa) - 3, zb2 = r.zr(xb) + 3, mx = (xa + xb) / 2 + out * (18 + rand() * 14), mz = (za + zb2) / 2 + (rand() - 0.5) * 20;
        commLines.push({ pts: [...zigzag(xa, za, mx, mz, 2, 11), ...zigzag(mx, mz, xb, zb2, 2, 11).slice(1)] });
      }
      commLines.push({ pts: zigzag(r.xc + 40, r.zf(r.xc + 40) - 3, r.xc + 60, r.zr(r.xc + 60) + 3) });
    }
    // and the British outposts: a short fire trench each, and a trench back up the slope to it
    for (const ox of OUTPOSTS) {
      trench(zBritish, -1, ox - 18, ox + 18);
      commLines.push({ pts: zigzag(ox + 2, zBritish(ox + 2) + 3, ox - 12, zBritish(ox - 12) + 110, 3, 12) });
    }
  } else {
    trench(zGerman, 1, FRONT_X0, FRONT_X1, 'zGerman'); trench(zSupport, 1, FRONT_X0, FRONT_X1, 'zSupport');
    trench(zBritish, -1, FRONT_X0, FRONT_X1, 'zBritish');
    // the British support trench, behind their front line, with its own belt of wire (below), and the
    // reserve line behind that
    trench(zBritishSupport, -1, FRONT_X0, FRONT_X1, 'zBritishSupport');
    trench(zBritishReserve, -1, FRONT_X0, FRONT_X1, 'zBritishReserve');
  }
  // their second position, with short communication trenches back to its dug-outs
  trench(zSecond, 1, SECOND_X0, SECOND_X1, 'zSecond');
  for (const x of [-1300, -500, 300, 1100]) {
    commLines.push({ pts: zigzag(x, zSecond(x) - 3, x - 20, zSecond(x - 20) - 140) });
  }
  // A communication trench through the lines: zig-zagging between them, and running straight for its last
  // few yards into each fire trench so that it meets it square; it opens into each (src/trenches.js, the
  // fire trench's wall left out on its side) and stops at none. lines: the fire trenches it passes, in
  // order, as [zf, fire line]; dir: +1 if it runs towards +z; end: [x, z] where it ends, if beyond the last line.
  const gapsOf = new Map();   // fire line → its junctions and bridges
  const addGap = (line, g) => { if (!gapsOf.has(line)) gapsOf.set(line, []); gapsOf.get(line).push(g); };
  const commThrough = (lines, x0, x1, dir, end) => {
    const z0 = lines[0][0](x0), zEnd = end ? end[1] : lines[lines.length - 1][0](x1);
    const xOf = (z) => x0 + (x1 - x0) * (z - z0) / (zEnd - z0);
    const meet = (zf) => { let x = x0; for (let k = 0; k < 6; k++) x = xOf(zf(x)); return x; };
    const leg = (a, b, walls, trim) => {
      // straight 6 m out of a, zig-zag, straight 6 m into b
      const a2 = [a[0], a[1] + dir * 6], b2 = [b[0], b[1] - dir * 6], d = Math.abs(b2[1] - a2[1]);
      const mid = d > 16 ? zigzag(a2[0], a2[1], b2[0], b2[1]) : [a2, b2];
      mid[0] = a2; mid[mid.length - 1] = b2;
      commLines.push({ pts: [a, ...mid, b], walls, trim });
    };
    addGap(lines[0][1], { x: x0, kind: 'comm-back' });
    let a = [x0, z0 + dir * 0.45];   // (from the edge of the fire trench's floor: its back wall is opened there)
    lines.slice(1).forEach(([zf, line], i) => {
      const x = meet(zf), last = i === lines.length - 2 && !end;
      leg(a, [x, zf(x) - dir * 0.5], [false, false], [5, 5]);
      addGap(line, { x, kind: last ? 'comm-front' : 'comm-through' });
      a = [x, zf(x) + dir * 0.45];
    });
    if (end) leg(a, end, [false, true], [5, 3]);
  };
  for (const x of OPEN ? [] : MAP.commTrenchesG) commThrough([[zGerman, 'zGerman'], [zSupport, 'zSupport']], x, x + 40, -1);
  // ours: from the front line back past the support and reserve lines to where each begins, by a road or at
  // the end of a track worn to it (src/roadplan.js, TRENCH_HEADS), running obliquely back to it
  if (!OPEN) MAP.commTrenchesB.forEach((x, i) => {
    const h = TRENCH_HEADS[i] || { x: x - 30, z: zBritishReserve(x - 30) + 120 };
    commThrough([[zBritish, 'zBritish'], [zBritishSupport, 'zBritishSupport'], [zBritishReserve, 'zBritishReserve']], x, h.x, 1, [h.x, h.z]);
  });
  // the old road's bridges over our support and reserve lines (src/front.js; built in src/roads.js)
  for (const c of oldRoadCrossings()) addGap(c.id === 'support' ? 'zBritishSupport' : 'zBritishReserve', { x: c.x, kind: 'bridge' });
  // (each fire line gets its junctions and bridges)
  for (const f of fireLines) f.gaps = gapsOf.get(f.id) || [];
  // Verdun, summer 1916 (MAP.holedFront): the front lines were no longer continuous trenches but shell holes
  // joined by scraps of trench and sandbags (docs/verdun-notes.md). Each front line in pieces 15–50 m long,
  // kept whole where a communication trench joins, at the machine-gun post and at the observer's post; the
  // gaps between held from shell holes, overlapping along the line (lineHoles: made by src/craters.js)
  const lineHoles = [];
  if (MAP.holedFront) {
    const r2 = mulberry(1607), out = [], posts = (MAP.ops || []).filter((o) => o.kind === 'trench').map((o) => o.x);
    for (const f of fireLines) {
      if (f.id !== 'zBritish' && f.id !== 'zGerman') { out.push(f); continue; }
      const must = [...f.gaps.map((g) => g.x), ...(f.id === 'zGerman' ? [MAP.mgX] : posts)].sort((p, q) => p - q);
      for (let x = f.x0; x < f.x1;) {
        let b = Math.min(f.x1, x + 15 + r2() * 35);
        for (const m of must) if (m >= x - 12 && m <= b + 12) b = Math.min(f.x1, Math.max(b, m + 16));
        out.push({ ...f, x0: x, x1: b, gaps: f.gaps.filter((g) => g.x > x && g.x < b) });
        const next = must.find((m) => m > b);
        let gap = 18 + r2() * 55;
        if (next !== undefined && b + gap > next - 16) gap = Math.max(0, next - 16 - b);
        for (let hx = b + 4; hx < b + gap - 3; hx += 7 + r2() * 6) lineHoles.push({ x: hx, z: f.zf(hx) + (r2() - 0.5) * 6, r: 2.2 + r2() * 1.6, age: 0.1 + r2() * 0.3 });
        x = b + gap;
      }
    }
    fireLines.length = 0; fireLines.push(...out);
  }
  // Where a line meets the Meuse (MAP.valley) it stops short of the river and the canal: across the water and
  // its banks the line was held by posts, not dug (the water meadows wet, the river a barrier). ASSUMED.
  const dryRuns = (zf, x0, x1, off = 0, m = 25) => {
    const RV = MAP.valley; if (!RV) return [[x0, x1]];
    const runs = []; let a = null;
    for (let x = x0; x <= x1 + 2; x += 2) { const dry = x <= x1 && !RV.inWater(x, zf(x) + off, m); if (dry && a === null) a = x; if (!dry && a !== null) { if (x - 2 - a > 6) runs.push([a, x - 2]); a = null; } }
    return runs;
  };
  if (MAP.valley) {
    const out = [];
    for (const f of fireLines) for (const [a, b] of dryRuns(f.zf, f.x0, f.x1)) out.push({ ...f, x0: a, x1: b, gaps: f.gaps.filter((g) => g.x > a && g.x < b) });
    fireLines.length = 0; fireLines.push(...out);
  }

  // Machine-gun post: a concrete emplacement in the German front line; in Palestine a stone sangar (src/trenches.js)
  (MAP.dry ? buildSangar : buildPillbox)(scene, TARGETS.find((q) => q.id === 'mg'), 1);
  // the other machine guns along their line, at the other re-entrants of the wire (src/front.js, GERMAN_MG):
  // sandbagged emplacements in the parapet, timber and earth over them, a loophole looking out down the
  // lane through the wire (their make ASSUMED)
  for (const x of GERMAN_MG) {
    if (Math.abs(x - MAP.mgX) < 1) continue;
    const z = zGerman(x) + 2.7, g = H(x, z);
    geos.push(coloured(new THREE.BoxGeometry(3.4, 1.0, 2.2), bags, M(x, g + 0.4, z)));
    geos.push(coloured(new THREE.BoxGeometry(3.9, 0.22, 2.8), col(0.13, 0.10, 0.07), M(x, g + 0.98, z)));
    geos.push(coloured(new THREE.BoxGeometry(3.6, 0.35, 2.6), earth, M(x, g + 1.25, z - 0.1)));
    geos.push(coloured(new THREE.BoxGeometry(1.3, 0.2, 0.06), floor, M(x, g + 0.62, z + 1.12)));
  }

  // Hostile battery: four 7.7 cm field guns in pits under camouflage nets, 20 yds apart.
  const grey = col(0.20, 0.21, 0.18), wood = col(0.13, 0.10, 0.07), net = col(0.045, 0.06, 0.03);
  for (let i = 0; i < 4; i++) {
    const x = HOSTILE.x - 27 + i * 18, z = HOSTILE.z, gy = H(x, z);
    const ring = new THREE.TorusGeometry(3.4, 0.7, 6, 20).rotateX(Math.PI / 2);
    ring.scale(1, 0.55, 1);
    geos.push(coloured(ring, earth, M(x, gy + 0.18, z)));
    // the gun, facing the British (+z)
    for (const s of [-1, 1]) geos.push(coloured(new THREE.CylinderGeometry(0.66, 0.66, 0.09, 14).rotateZ(Math.PI / 2), wood, M(x + s * 0.78, gy + 0.66, z)));
    geos.push(coloured(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6).rotateZ(Math.PI / 2), grey, M(x, gy + 0.66, z)));
    geos.push(coloured(new THREE.BoxGeometry(1.45, 1.05, 0.04), grey, M(x, gy + 1.0, z + 0.25, 0, -0.12)));
    geos.push(coloured(new THREE.CylinderGeometry(0.05, 0.065, 2.2, 10).rotateX(Math.PI / 2), grey, M(x, gy + 1.0, z + 0.9, 0, -0.08)));
    geos.push(coloured(new THREE.BoxGeometry(0.2, 0.15, 2.6), grey, M(x, gy + 0.42, z - 1.5, 0, -0.22)));
    // camouflage net on poles
    geos.push(coloured(new THREE.PlaneGeometry(8, 8, 6, 6).rotateX(-Math.PI / 2), net, M(x, gy + 2.1, z - 0.4)));
    for (const [px, pz] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.2], [3.6, 3.2]]) geos.push(coloured(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 5), wood, M(x + px, gy + 1.05, z - 0.4 + pz)));
  }
  // ammunition dug-outs and a track behind the battery
  for (let i = 0; i < 3; i++) geos.push(coloured(new THREE.BoxGeometry(4, 0.9, 2.6), earth, M(HOSTILE.x - 18 + i * 18, H(HOSTILE.x - 18 + i * 18, HOSTILE.z - 12) + 0.45, HOSTILE.z - 12)));

  // Reserve hutments: two rows of tarred wooden huts with felt roofs, at the edge of the wood behind.
  {
    const tar = col(0.085, 0.07, 0.055), felt = col(0.05, 0.05, 0.052), plank = col(0.16, 0.13, 0.09);
    const hut = (x, z, w, d, h, wall) => {
      const g = H(x, z), sink = 0.6;
      geos.push(coloured(new THREE.BoxGeometry(w, h + sink, d), wall, M(x, g - sink + (h + sink) / 2, z)));
      geos.push(coloured(prism(w + 0.5, d + 0.7, d * 0.42), felt, M(x, g + h, z)));
    };
    if (MAP.dry) {
      // in Palestine, under canvas: rows of bell tents, and a few larger tents for the cookhouse and stores
      const canvas = col(0.3, 0.27, 0.2);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
        const x = CAMP.x - 60 + i * 15 + (r % 2) * 5 + (rand() - 0.5) * 2, z = CAMP.z - 30 + r * 16 + (rand() - 0.5) * 2, g = H(x, z), c = canvas.clone().multiplyScalar(0.9 + rand() * 0.2);
        geos.push(coloured(new THREE.CylinderGeometry(2.1, 2.15, 0.5, 12, 1, true), c, M(x, g + 0.25, z)));
        geos.push(coloured(new THREE.ConeGeometry(2.12, 2.3, 12), c, M(x, g + 1.65, z)));
      }
      for (const [dx, dz, w, d] of [[80, -6, 12, 6], [80, 14, 8, 5], [-84, 4, 7, 5]]) {
        const x = CAMP.x + dx, z = CAMP.z + dz, g = H(x, z);
        geos.push(coloured(new THREE.BoxGeometry(w, 1.8, d), canvas, M(x, g + 0.9, z)));
        geos.push(coloured(prism(w + 0.3, d + 0.4, 1.3), canvas.clone().multiplyScalar(0.9), M(x, g + 1.8, z)));
      }
    } else {
      for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) hut(CAMP.x - 56 + i * 28 + (rand() - 0.5) * 3, CAMP.z - 12 + r * 22, 18, 6, 2.5, tar);
      hut(CAMP.x + 70, CAMP.z - 2, 9, 5, 2.8, plank);    // cookhouse
      hut(CAMP.x - 76, CAMP.z + 4, 7, 4, 2.4, plank);    // orderly room
    }
  }
  // Railhead: a light railway's line and a siding, with wagons standing on it, a stores shed and dumps of
  // ammunition and stores under tarpaulins.
  {
    const R = RAILHEAD, ballast = col(0.16, 0.15, 0.13), rail = col(0.09, 0.08, 0.07);
    const line = (z0, x0, x1) => { const pts = []; for (let x = x0; x <= x1; x += 8) pts.push([x, z0]); return pts; };
    for (const [z0, x0, x1] of [[R.z, R.x - RAIL_HALF, R.x + RAIL_HALF], [R.z + 9, R.x - 220, R.x + 160]]) {
      const pts = line(z0, x0, x1);
      geos.push(profileStrip(pts, [[-1.3, 0.02], [-0.9, 0.14], [0.9, 0.14], [1.3, 0.02]], ballast, rand, 0.08));
      for (const s of [-0.3, 0.3]) geos.push(profileStrip(pts, [[s - 0.04, 0.2], [s, 0.27], [s + 0.04, 0.2]], rail, rand, 0.02));
    }
    const wagon = col(0.17, 0.14, 0.11), steel = col(0.12, 0.12, 0.12);
    for (let i = 0; i < 9; i++) {
      const x = R.x - 200 + i * 9, z = R.z + 9, g = H(x, z);
      geos.push(coloured(new THREE.BoxGeometry(7.2, 1.3, 2.1), i % 3 ? wagon : steel, M(x, g + 1.15, z)));
      geos.push(coloured(new THREE.BoxGeometry(6.4, 0.35, 1.5), steel, M(x, g + 0.4, z)));
    }
    // the stores shed
    {
      const x = R.x + 60, z = R.z + 26, g = H(x, z);
      geos.push(coloured(new THREE.BoxGeometry(44, 5.6, 9), col(0.24, 0.21, 0.16), M(x, g + 2.4, z)));
      geos.push(coloured(prism(44.6, 9.8, 3.4), col(0.15, 0.15, 0.15), M(x, g + 5.2, z)));
    }
    // dumps: stacks of shell boxes and stores under tarpaulins
    const tarp = col(0.11, 0.12, 0.08), boxes = col(0.19, 0.15, 0.10);
    for (let i = 0; i < 14; i++) {
      const x = R.x - 120 + (i % 7) * 24 + (rand() - 0.5) * 4, z = R.z - 16 - Math.floor(i / 7) * 14 + (rand() - 0.5) * 3, g = H(x, z);
      const w = 6 + rand() * 4, d = 3 + rand() * 1.5, h = 1.4 + rand() * 0.9;
      geos.push(coloured(new THREE.BoxGeometry(w, h + 0.3, d), i % 3 ? tarp : boxes, M(x, g + (h - 0.3) / 2, z, (rand() - 0.5) * 0.1)));
    }
  }

  const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  merged.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const works = new THREE.Mesh(merged, mat);
  works.receiveShadow = true; works.castShadow = true;
  works.matrixAutoUpdate = false;
  scene.add(works);

  const trenchWorks = buildTrenches(scene, { fire: fireLines, comm: commLines });

  // Barbed wire, strand by strand on its pickets (src/wire.js; sources in docs/wire-and-ruin-notes.md).
  // British belts face −z (side 1), the enemy's +z (side −1). state: the share of each belt cut by shellfire
  // and patched since; gaps: patrol lanes through our own front belt, every 200–300 yds (ASSUMED).
  const specs = [];
  const belt = (zf, off, depth, style, side, o = {}) => specs.push({ zf, off, depth, style, side, x0: FRONT_X0, x1: FRONT_X1, seed: specs.length + 1, ...o });
  if (OPEN) {
    // an open front: a thin belt, a couple of rows of pickets, in front of each redoubt; a little in front
    // of each outpost; the ground between open, covered by fire
    for (const r of REDOUBTS) belt(r.zf, 20, 6, 'thin', -1, { x0: r.x0 - 25, x1: r.x1 + 25, height: 0.8, state: { cut: 0.2, patched: 0.05 } });
    for (const ox of OUTPOSTS) belt(zBritish, -14, 4, 'thin', 1, { x0: ox - 30, x1: ox + 30, height: 0.75, state: { cut: 0.05, patched: 0.1 } });
    belt(zSecond, 24, 6, 'thin', -1, { x0: SECOND_X0, x1: SECOND_X1, height: 0.8, state: { cut: 0.05, patched: 0.02 } });
  } else {
    // theirs: two belts, each about 30 yds deep and 15 yds apart, 3–5 ft high (Wynne): the nearer starting
    // 10 m out (ASSUMED); much of it cut by our fire, some of it patched. Not parallel to the trench: laid in a
    // saw-tooth, its re-entrants opposite the machine guns, with a lane left through the wire in each, so that
    // an attack is funnelled into the lanes and the guns sweep them and, obliquely, the faces of the wire
    // either side (src/front.js, GERMAN_MG; docs/trench-notes.md)
    const lanes = GERMAN_MG.map((x) => ({ x, w: 13 }));
    belt(zGermanWire, 23.5, 27, 'german', -1, { height: 1.2, lanes, state: { cut: 0.35, patched: 0.12 } });
    belt(zGermanWire, 64.5, 27, 'german', -1, { height: 1.2, lanes, state: { cut: 0.25, patched: 0.1 } });
    belt(zSupport, 18, 10, 'german', -1, { height: 1.1, state: { cut: 0.2, patched: 0.08 } });
    belt(zSecond, 28, 10, 'german', -1, { x0: SECOND_X0, x1: SECOND_X1, height: 1.1, state: { cut: 0.06, patched: 0.03 } });
    // ours: the near edge about 20 yds from the trench, about 10 yds broad, 2 ft 6 in to 3 ft high (NIOTW
    // p. 32), with lanes for the patrols; here and there a second belt, its outer edge 45 yds out
    const gaps = []; for (let x = FRONT_X0 + 120; x < FRONT_X1; x += 190 + rand() * 90) gaps.push(x);
    belt(zBritish, -22.5, 9, 'british', 1, { height: 0.85, gaps, state: { cut: 0.22, patched: 0.2 } });
    for (let x = FRONT_X0; x < FRONT_X1; x += 700) if (rand() < 0.6) belt(zBritish, -38, 6, 'british', 1, { x0: x, x1: x + 300 + rand() * 300, height: 0.8, state: { cut: 0.25, patched: 0.1 } });
    belt(zBritishSupport, -16, 5.5, 'british', 1, { height: 0.8, state: { cut: 0.1, patched: 0.1 } });
    belt(zBritishReserve, -14, 4, 'thin', 1, { height: 0.75, state: { cut: 0.06, patched: 0.05 } });
    // the old lines behind the guns (src/oldline.js): their wire long neglected, many pickets leaning or down,
    // lanes cut through it where the roads and tracks cross (ASSUMED); in front of each line, on the side its
    // enemy was. Ours galvanised, so still grey; the old German wire rusted black.
    for (const l of OLD_LINES) belt(l.z, 15 * l.s, 6, l.wire, -l.s, { x0: OLD_X0, x1: OLD_X1, height: 0.85, lanes: oldLineLanes(l), state: { cut: l.wire === 'german' ? 0.65 : 0.55, patched: 0 } });
  }
  if (MAP.valley) { const out = []; for (const sp of specs) for (const [a, b] of dryRuns(sp.zf, sp.x0, sp.x1, 0, 15)) out.push({ ...sp, x0: a, x1: b }); specs.length = 0; specs.push(...out); }
  const wire = buildWire(scene, specs);

  return { targets: TARGETS, works, wire, trenches: trenchWorks, trenchLines: trenchWorks.userData.lines, lineHoles };
}

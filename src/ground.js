// The shape of the ground: H(x, z) is its height (m) anywhere, for the map in use (src/maps.js).
// On the flat map it is 0 everywhere. On a hilly map the height comes from a profile along the line of
// fire, bent and varied across it, with hills, a fold in the ground and a little noise, and levelled
// where the batteries, the village and the hostile battery stand.
//
// Close in, the ground is drawn as a 10 m grid, and H reads that grid back exactly as the GPU draws it
// (the same two triangles per cell), so the men, craters, grass and shells all sit on the surface you
// see. Further out a coarse grid carries the ground on to the horizon.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { BATTERIES, GUN_INTERVAL, GUNS_PER_BATTERY } from './positions.js';
import { sunkenAt, SUNK_DEPTH } from './roadplan.js';
import { sstep } from './util.js';


// smooth value noise, −1…1
function hash(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

// a smooth curve through the profile's points without overshoot (monotone cubic)
function pchip(points) {
  const P = points.slice().sort((a, b) => a[0] - b[0]);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), n = P.length;
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (xs[k] > x) hi = k; else lo = k; }
    const h = xs[hi] - xs[lo], t = (x - xs[lo]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h * m[lo] + (-2 * t3 + 3 * t2) * ys[hi] + (t3 - t2) * h * m[hi];
  };
}

// ravines cut into the ground (MAP.ravines): each a line [[x, z, floor, w], …] along its bottom, the floor's
// height (and its half-width w, or the ravine's own w) running from the head to the mouth; within w of the
// line the ground falls to the floor, its sides steepest half-way down, a flat bottom along the line
const RAVINES = (MAP.ravines || []).map((R) => {
  const pts = R.pts.map(([x, z, f, w]) => [x, z, f, w ?? R.w]), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), W = Math.max(...pts.map((p) => p[3]));
  return { pts, box: [Math.min(...xs) - W, Math.max(...xs) + W, Math.min(...zs) - W, Math.max(...zs) + W] };
});
function carve(R, x, z, h) {
  if (x < R.box[0] || x > R.box[1] || z < R.box[2] || z > R.box[3]) return h;
  let best = Infinity, f = 0, w = 1;
  for (let i = 0; i + 1 < R.pts.length; i++) {
    const [ax, az, af, aw] = R.pts[i], [bx, bz, bf, bw] = R.pts[i + 1], ex = bx - ax, ez = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    const d = Math.hypot(x - ax - ex * t, z - az - ez * t), wt = aw + (bw - aw) * t;
    if (d / wt < best) { best = d / wt; f = af + (bf - af) * t; w = wt; }
  }
  if (best >= 1 || h <= f) return h;
  return f + (h - f) * sstep(0.12, 1, best);
}

// the close-in grid's extent (below)
export const GRID = { x0: -3400, x1: 3400, z0: -6200, z1: 3700, step: 10 };   // (back past the British light railway's yard)
let raw = () => 0;
if (!MAP.flat) {
  const prof = pchip(MAP.profile);
  const shift = (x) => 70 * Math.sin(x / 900) + 30 * (Math.sin(x / 340 + 2.1) - Math.sin(2.1));
  const amp = (x) => 1 + 0.18 * Math.sin(x / 1300 + 0.5) - 0.18 * Math.sin(0.5);
  const F = MAP.fold;
  const natural = (x, z) => {
    // (on the dry hills the brow must run along the gun line itself, not wander in front of it: there the
    // profile's sideways wander fades out near the guns)
    const sk = MAP.dry ? sstep(250, 1100, Math.abs(z - 30)) : 1;
    let h = prof(z + shift(x) * sk) * amp(x);
    for (const b of MAP.bumps) { const dx = (x - b.x) / b.r, dz = (z - b.z) / b.r; h += b.h * Math.exp(-(dx * dx + dz * dz)); }
    // the country beyond what is built (MAP.far: a, the height of its rises and falls, m; s, their spacing; ridged,
    // sharp-crested hills rather than rounded ones): nothing within 200 m of the close-in grid, all of it 2 km
    // out, so that the horizon is ridges and valleys and not the profile drawn out sideways
    const FR = MAP.far;
    if (FR) {
      const out = Math.hypot(Math.max(GRID.x0 - x, 0, x - GRID.x1), Math.max(GRID.z0 - z, 0, z - GRID.z1));
      if (out > 200) {
        const n1 = vnoise(x / FR.s + 41.3, z / FR.s + 7.7), n2 = vnoise(x / (FR.s * 0.42) + 3.1, z / (FR.s * 0.42) + 19.9);
        const r = FR.ridged ? 1 - 2 * Math.abs(n1) : n1;
        h += sstep(200, 2000, out) * FR.a * (0.7 * r + 0.3 * n2);
      }
    }
    // the plateau's own rise and fall between the ravines (MAP.relief): knolls, saddles and hollows. In the
    // guns' corridor of fire (guard: x0, x1, z0, z1) the rises are kept low, so the line of fire still clears
    // the crest; the hollows stay
    const RL = MAP.relief;
    if (RL) {
      let r = RL.a * vnoise(x / RL.s + 31.7, z / RL.s + 12.3) + RL.a2 * vnoise(x / RL.s2 + 3.9, z / RL.s2 + 27.1);
      // (none round the observation posts themselves: they keep the heights they were sited on)
      for (const [ox, oz] of RL.keep || []) r *= sstep(120, 380, Math.hypot(x - ox, z - oz));
      const [gx0, gx1, gz0, gz1] = RL.guard;
      const open = sstep(-100, 300, Math.max(gx0 - x, x - gx1, gz0 - z, z - gz1));
      let sight = 1;   // (along a line of sight, neither rises nor hollows: both can hide what it looks at)
      for (const [ax, az, bx, bz] of RL.sight || []) {
        const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
        sight = Math.min(sight, sstep(40, 170, Math.hypot(x - ax - ex * t, z - az - ez * t)));
      }
      h += r * (0.12 + 0.88 * sight) * (r > 0 ? 0.12 + 0.88 * open : 0.7 + 0.3 * open);
    }
    for (const R of RAVINES) h = carve(R, x, z, h);
    if (F) {
      const w = sstep(F.z0, F.z0 + 250, z) * (1 - sstep(F.z1 - 250, F.z1, z));
      if (w > 0) { const dx = (x - MAP.trackX(z)) / F.width; h -= F.depth * Math.exp(-dx * dx) * w; }
    }
    // the sunken road, cut down below the fields (its steep banks are built: src/roads.js)
    const sr = sunkenAt(x, z);
    if (sr && sr.d < 16) h -= SUNK_DEPTH * Math.max(0, sr.k) * (1 - sstep(4, 15, sr.d));
    // gentler round the brigade, so the guns' line of fire clears the brow in front of them
    const calm = 0.2 + 0.8 * sstep(700, 1500, Math.hypot(x + 100, z - 150));
    h += calm * (8 * vnoise(x / 650, z / 650) + 3.2 * vnoise(x / 240 + 17.3, z / 240 + 3.1)) + 0.9 * vnoise(x / 90 + 5.7, z / 90 + 11.9);
    // a river valley (the Meuse): a flat floor `depth` below the guns, its sides falling steeply to it; the
    // river and the canal in their beds along the floor
    const RV = MAP.valley;
    if (RV) {
      const xc = RV.x(z), k = 1 - sstep(RV.floor / 2, RV.floor / 2 + RV.side, Math.abs(x - xc));
      if (k > 0) {
        h += (-RV.depth + 0.4 * vnoise(x / 60, z / 60) - h) * k;
        for (const [off, w, d] of [[RV.riverAt(z), RV.riverW, 2.6], [RV.canal, RV.canalW, 2.0]]) h -= d * k * (1 - sstep(w / 2, w / 2 + 6, Math.abs(x - xc - off)));
      }
    }
    // the forts: a low polygonal mound inside a dry ditch, a glacis rising gently to the ditch's outer edge
    for (const f of MAP.forts || []) {
      const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz);
      if (d > f.r * 1.7) continue;
      const seg = (2 * Math.PI) / 5, a = (((Math.atan2(dz, dx) - f.rot) % seg) + seg) % seg - seg / 2;
      const s2 = d * Math.cos(a) / (f.r * Math.cos(seg / 2));   // 1 at the ditch's outer edge, along each face
      h += 5 * (1 - sstep(0.72, 0.84, s2))                       // the mound, its rampart falling to the ditch
        - 5.5 * sstep(0.8, 0.86, s2) * (1 - sstep(0.97, 1.02, s2))   // the ditch, 5½ m below the ground outside
        + 1.6 * sstep(1.0, 1.08, s2) * (1 - sstep(1.15, 1.6, s2));   // the glacis
    }
    return h;
  };
  // levelled places: a rectangle (or circle) brought to the height at its centre, blended into the
  // ground round it; `k` is how fully it is levelled
  const pads = [];
  const rect = (x0, x1, z0, z1, blend, k = 1) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; pads.push({ x0, x1, z0, z1, blend, k, h: natural(cx, cz) }); };
  for (const b of Object.values(BATTERIES)) {
    // the guns stand from x down to x − 3 intervals; the wheel ruts run back 50 m behind them
    // (on the brow of the dry hills the ground must fall away at once in front of the guns, for they fire
    // down: there the levelling stops at the guns and blends in only behind them)
    if (MAP.dry) rect(b.x - (GUNS_PER_BATTERY - 1) * GUN_INTERVAL - 16, b.x + 16, b.z + 2, b.z + 58, 14);
    else rect(b.x - (GUNS_PER_BATTERY - 1) * GUN_INTERVAL - 16, b.x + 16, b.z - 22, b.z + 58, 70);
  }
  // the siege batteries (src/heavies.js): four howitzers `interval` yds apart from x to the left
  for (const hb of Object.values(MAP.heavies || {})) {
    const w = 3 * hb.interval * 0.9144;
    rect(hb.x - w - 22, hb.x + 22, hb.z - 24, hb.z + 26, 60);
  }
  const V = MAP.village, Hs = MAP.hostile;
  rect(V.x - 250, V.x + 260, V.z - 80, V.z + 60, 160, 0.8);
  rect(Hs.x - 45, Hs.x + 30, Hs.z - 25, Hs.z + 15, 50);
  const C = MAP.camp, R = MAP.railhead;
  rect(C.x - 80, C.x + 80, C.z - 40, C.z + 30, 80);
  rect(R.x - 640, R.x + 640, R.z - 25, R.z + 30, 120, 0.85);
  // the British rear (src/rear.js): the dump, the wagon lines, the camp and the railhead stand on level ground
  const Q = MAP.rear;
  if (Q) {
    rect(Q.dump.x - 45, Q.dump.x + 45, Q.dump.z - 30, Q.dump.z + 30, 60);
    rect(Q.ads.x - 35, Q.ads.x + 35, Q.ads.z - 25, Q.ads.z + 25, 50);
    rect(Q.wagons.x - 120, Q.wagons.x + 120, Q.wagons.z - 60, Q.wagons.z + 70, 90, 0.9);
    rect(Q.camp.x - 110, Q.camp.x + 110, Q.camp.z - 70, Q.camp.z + 70, 90, 0.9);
    if (Q.railhead) rect(Q.railhead.x - 640, Q.railhead.x + 640, Q.railhead.z - 45, Q.railhead.z + 40, 120, 0.85);
    if (Q.camels) rect(Q.camels.x - 80, Q.camels.x + 80, Q.camels.z - 50, Q.camels.z + 50, 70, 0.9);
    if (Q.water) rect(Q.water.x - 30, Q.water.x + 30, Q.water.z - 25, Q.water.z + 25, 50);
  }
  raw = (x, z) => {
    let h = natural(x, z);
    for (const p of pads) {
      const dx = Math.max(p.x0 - x, 0, x - p.x1), dz = Math.max(p.z0 - z, 0, z - p.z1);
      const out = Math.hypot(dx, dz);
      if (out >= p.blend) continue;
      h += (p.h - h) * p.k * (1 - sstep(0, p.blend, out));
    }
    return h;
  };
}

// ---------------- the close-in grid ----------------
const NX = Math.round((GRID.x1 - GRID.x0) / GRID.step) + 1, NZ = Math.round((GRID.z1 - GRID.z0) / GRID.step) + 1;
let grid = null;
function bake() {
  grid = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    const z = GRID.z0 + j * GRID.step;
    for (let i = 0; i < NX; i++) grid[j * NX + i] = raw(GRID.x0 + i * GRID.step, z);
  }
}

// height of the ground (m)
export const H = MAP.flat ? () => 0 : (x, z) => {
  if (!grid) bake();
  const gx = (x - GRID.x0) / GRID.step, gz = (z - GRID.z0) / GRID.step;
  if (gx < 0 || gz < 0 || gx >= NX - 1 || gz >= NZ - 1) return raw(x, z);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * NX + i;
  const a = grid[k], b = grid[k + 1], c = grid[k + NX], d = grid[k + NX + 1];
  // the cell's two triangles, split from (i+1, j) to (i, j+1) as the mesh is
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
};
// the upward normal of the ground
export const groundNormal = (x, z, out = new THREE.Vector3()) => {
  if (MAP.flat) return out.set(0, 1, 0);
  const e = 2;
  return out.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize();
};
// the highest point of the ground along a line (x fixed) between two z's
export const crest = (x, zA, zB) => {
  let best = { z: zA, h: -Infinity };
  for (let z = zA; z >= zB; z -= 5) { const h = H(x, z); if (h > best.h) best = { z, h }; }
  return best;
};

// ---------------- meshes ----------------
function gridMesh(x0, x1, z0, z1, step, height, mat) {
  const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1;
  const pos = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, k = (j * nx + i) * 3;
    pos[k] = x; pos[k + 1] = height(x, z, i, j); pos[k + 2] = z;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let n = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[n++] = a; idx[n++] = c; idx[n++] = b;   // split b–c, as H reads it
    idx[n++] = b; idx[n++] = c; idx[n++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  return mesh;
}
// the ground meshes for a hilly map: the close-in grid, and a coarse one out to the horizon (sunk out of
// sight under the close-in grid where they overlap)
export function buildTerrain(mat) {
  if (!grid) bake();
  const group = new THREE.Group();
  const core = gridMesh(GRID.x0, GRID.x1, GRID.z0, GRID.z1, GRID.step, (x, z, i, j) => grid[j * NX + i], mat);
  const inside = (x, z) => x > GRID.x0 && x < GRID.x1 && z > GRID.z0 && z < GRID.z1;
  const outer = gridMesh(-17000, 17000, -18200, 14200, 200, (x, z) => raw(x, z) - (inside(x, z) ? 12 : 0), mat);
  group.add(outer, core);
  group.userData.meshes = [core, outer];
  return group;
}

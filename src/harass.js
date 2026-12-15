// Where the whole map is shelled (MAP.harassed: Verdun, summer 1916, at full strength; the Somme farmland and
// the downs more lightly, a number below 1 (HK)): not only the belt either side of no man's
// land but everything within the enemy's reach, lightly, and more heavily round what his guns aimed at: the
// batteries (counter-battery fire), the roads and the heads of the communication trenches, the dumps and the
// camps, the observation posts and the ravines the reliefs and supplies came up by; the same on the enemy's side
// from ours. Falling off with distance from the line, and nothing at the town (docs/verdun-notes.md; the weights
// ASSUMED).
//   harassMap(): a texture of it for the ground shader (src/front.js, shelling())
//   harassSpots(n): n old shell holes to dig, placed by it (src/craters.js, from src/main.js)
import * as THREE from 'three';
import { MAP } from './maps.js';
import { BATTERIES, GUN_INTERVAL, GUNS_PER_BATTERY } from './positions.js';
import { roadPlan, nearRoad } from './roadplan.js';
import { HARASS_BOX, HOSTILE, CAMP, RAILHEAD, HK, inWorks, nearTrench } from './front.js';
import { FARM } from './landscape.js';
import { mulberry } from './util.js';

const [X0, X1, Z0, Z1] = HARASS_BOX, CELL = 25, NX = Math.round((X1 - X0) / CELL), NZ = Math.round((Z1 - Z0) / CELL);
let grid = null;

function build() {
  const [S0, S1] = MAP.shelled;
  const spots = [];   // [x, z, r, k]
  const spot = (x, z, r, k) => spots.push([x, z, r, k]);
  for (const b of Object.values(BATTERIES)) spot(b.x - 1.5 * GUN_INTERVAL, b.z, 150, 0.55);
  spot(HOSTILE.x, HOSTILE.z, 150, 0.5);
  spot(CAMP.x, CAMP.z, 170, 0.3); spot(RAILHEAD.x, RAILHEAD.z, 220, 0.3);
  const Q = MAP.rear;
  if (Q) {
    spot(Q.dump.x, Q.dump.z, 110, 0.35); spot(Q.wagons.x, Q.wagons.z, 160, 0.25); spot(Q.camp.x, Q.camp.z, 150, 0.2);
    spot(Q.ads.x, Q.ads.z, 90, 0.12); if (Q.railhead) spot(Q.railhead.x, Q.railhead.z, 180, 0.25);
  }
  for (const [x, z] of MAP.heads || []) spot(x, z, 80, 0.35);
  for (const o of MAP.ops || []) if (o.z !== undefined) spot(o.x, o.z, 70, 0.3);
  for (const r of roadPlan()) {
    if (!['main', 'lane', 'made'].includes(r.kind)) continue;
    let carry = 0;
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      for (let d = carry; d < L; d += 110) spot(ax + (bx - ax) * d / L, az + (bz - az) * d / L, 50, 0.22);
      carry = (carry - L) % 110 + 110;
    }
  }
  for (const R of MAP.ravines || []) if (R.pts.length > 20) R.pts.forEach(([x, z, , w], i) => { if (i % 3 === 0) spot(x, z, 0.6 * (w ?? R.w), 0.25); });
  grid = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL;
    const dz = z < S0 ? S0 - z : z > S1 ? z - S1 : 0, near = Math.exp(-dz / 2500);
    let v = 0.3 * Math.exp(-dz / 800) + 0.07 * near;
    for (const [sx, sz, r, k] of spots) { const dx = (x - sx) / r, dy = (z - sz) / r, e = dx * dx + dy * dy; if (e < 9) v += k * (0.4 + 0.6 * near) * Math.exp(-e); }
    grid[i + j * NX] = Math.min(1, v * HK);
  }
}

export function harassAt(x, z) {
  if (!MAP.harassed) return 0;
  if (!grid) build();
  const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : grid[i + j * NX];
}

export function harassMap() {
  if (!MAP.harassed) return null;
  if (!grid) build();
  const t = new THREE.DataTexture(grid, NX, NZ, THREE.RedFormat, THREE.FloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// old shell holes, dug where the map says the shelling fell: not in the belt (it has its own), on the roads,
// in the trenches, among the guns, the rear's buildings or the village, nor in the river
export function harassSpots(n) {
  if (!MAP.harassed) return [];
  const rand = mulberry(1608), out = [], guns = [];
  n = Math.round(n * HK);
  for (const b of Object.values(BATTERIES)) for (let g = 0; g < GUNS_PER_BATTERY; g++) guns.push([b.x - g * GUN_INTERVAL, b.z]);
  const V = MAP.village, RV = MAP.valley;
  for (let tries = 0; out.length < n && tries < n * 60; tries++) {
    const x = X0 + 200 + rand() * (X1 - X0 - 400), z = Z0 + 600 + rand() * (Z1 - Z0 - 900), h = harassAt(x, z);
    if (rand() > h * h * 2.2 / (HK * HK)) continue;   // (fewer holes on a quieter front, n, each placed the same way)
    if (inWorks(x, z) || nearTrench(x, z, 10) || nearRoad(x, z) < 4) continue;
    if (guns.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 30)) continue;
    if (Math.abs(x - V.x) < 320 && Math.abs(z - V.z) < 160) continue;
    if (Math.hypot(x - FARM.x, z - FARM.y) < 70) continue;
    if (RV && Math.abs(x - RV.x(z)) < RV.floor / 2 + 40) continue;
    out.push({ x, z, r: 1.6 + rand() * 2.2, age: 0.3 + rand() * 0.6 });
  }
  return out;
}

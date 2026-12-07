// Where the roads run behind the British line (and the one old road across it): the plan only, shared by
// what draws them (src/roads.js), what must keep off them (trees, hedges, grass: landscape.js,
// environment.js) and the supply tour (src/supply.js). No three.js here.
//
// The country had its roads before the war, and the army used them. Each map has its own (MAP.net,
// src/maps.js): a main road up from the rear to a road-head, where wheeled traffic stops and the old road to
// the village goes on, unused, across the lines; a lane behind the batteries; a road further back; on the
// farmland a second road forward on the right, on the downs a sunken road along the back of the crest, on the
// dry hills tracks down the wadis to the outposts. No road runs along close behind the front line. The army
// added spurs of made road and track to what it put down beside them: the light railway's yard, the camp,
// the dressing station, the dump, each battery; and tracks worn across the fields from the roads to where
// the communication trenches begin. Each battery's track runs back only as far as the lane, so that the
// traffic is on a road the enemy already knows rather than on tracks converging on the guns (FAJ-1917,
// docs/roads-and-supply-notes.md). Where each runs is the demonstration's (ASSUMED); what each is made of
// and why is in the notes.
import { MAP } from './maps.js';
import { BATTERIES, GUN_INTERVAL } from './positions.js';

const Q = MAP.rear, NET = MAP.net;
const YD = 0.9144;
export const ROAD_X0 = -3350, ROAD_X1 = 3350;

// the surface of the country's roads: the farmland and the downs had metalled roads (the main road's crown
// paved, as many in the north of France were); the dry hills only tracks
export const COUNTRY = MAP.dry ? 'dry' : MAP.summer ? 'summer' : 'wet';

// the lane behind the guns and the road further back: z at x
export const laneZ = NET.lane;
export const rearRoadZ = NET.rearRoad;

// the road-head: where the main road ends and the old road goes on to the village (on the dry hills the old
// track starts on its own, short of the brow); the enemy knows it, and shells it
const MAIN_END = NET.main[NET.main.length - 1];
export const HEAD = NET.oldFrom !== undefined ? { x: MAP.trackX(NET.oldFrom), z: NET.oldFrom, alone: true } : { x: MAIN_END[0], z: MAIN_END[1] };
// where the communication trenches begin (MAP.heads, one for each of MAP.commTrenchesB)
export const TRENCH_HEADS = (MAP.heads || []).map(([x, z], i) => ({ x, z, i }));

// sample a curve z = f(x) (or x = f(z), swapped) every `step` metres
const alongX = (f, x0, x1, step = 4) => { const p = []; for (let x = x0; x <= x1 + 1e-6; x += step) p.push([x, f(x)]); return p; };
const alongZ = (f, z0, z1, step = 4) => { const p = []; const s = z1 > z0 ? step : -step; for (let z = z0; s > 0 ? z <= z1 : z >= z1; z += s) p.push([f(z), z]); return p; };

// the nearest point to (x, z) on a polyline: { x, z, d, i } (i the segment)
export function nearestOn(pts, x, z) {
  let best = { x: pts[0][0], z: pts[0][1], d: Infinity, i: 0 };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { x: px, z: pz, d, i };
  }
  return best;
}

// The sunken road (the downs): the ground is cut down along it (src/ground.js), and its banks built steep
// (src/roads.js). sunkenAt: { d, s, k } for the nearest sunken road, d the distance from its centre line, s how far
// along it, k how deep it is there (0 to 1: it deepens from where it leaves the road-head, and runs out at its far end)
export const SUNK_DEPTH = 3.2;   // (m: about 10 ft; Masefield's at Beaumont Hamel was 12–15 ft. ASSUMED)
export const SUNKEN = (NET.roads || []).filter((r) => r.kind === 'sunken').map((r) => {
  const segs = []; let L = 0;
  for (let i = 0; i + 1 < r.pts.length; i++) { const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], l = Math.hypot(bx - ax, bz - az); segs.push({ ax, az, bx, bz, l, s0: L }); L += l; }
  const xs = r.pts.map((p) => p[0]), zs = r.pts.map((p) => p[1]);
  return { ...r, segs, L, box: [Math.min(...xs) - 40, Math.max(...xs) + 40, Math.min(...zs) - 40, Math.max(...zs) + 40] };
});
export function sunkenAt(x, z) {
  let best = null;
  for (const r of SUNKEN) {
    if (x < r.box[0] || x > r.box[1] || z < r.box[2] || z > r.box[3]) continue;
    for (const g of r.segs) {
      const dx = g.bx - g.ax, dz = g.bz - g.az, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (g.l * g.l)));
      const d = Math.hypot(x - g.ax - dx * t, z - g.az - dz * t);
      if (!best || d < best.d) { const s = g.s0 + g.l * t; best = { d, s, L: r.L, k: Math.min(1, s / 40, (r.L - s) / 70) }; }
    }
  }
  return best;
}

// the wagons' track back from a battery position (the course the ground's shader had drawn, and that
// src/batterystore.js puts each battery's ammunition beside, 30 m back)
export const batteryTrackX = (sx, along) => sx + 9 * Math.sin(along / 55 + sx * 0.01) + along * 0.08 * Math.sin(sx * 0.37);

// the batteries' positions (centres), as brigade.js and heavies.js have them
export function positionSites() {
  const out = [];
  for (const [id, b] of Object.entries(BATTERIES)) out.push({ id, x: b.x - 1.5 * GUN_INTERVAL, z: b.z, heavy: false });
  for (const b of Object.values(MAP.heavies || {})) out.push({ id: b.id, x: b.x - 1.5 * b.interval * YD, z: b.z, heavy: true });
  return out;
}

// a track worn across the fields from a to b: not quite straight, as tracks across open fields go
const worn = (a, b, seed) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 20)), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, w = Math.sin(Math.PI * t) * (5 * Math.sin(t * 7.3 + seed) + 3 * Math.sin(t * 17.1 + seed * 2));
    pts.push([a[0] + (b[0] - a[0]) * t + nx * w, a[1] + (b[1] - a[1]) * t + nz * w]);
  }
  return pts;
};

// Each road: { id, name, kind, pts: [[x, z], …] } (and for some: sign, from, posts)
//   kind: 'main'   the main road: a paved crown, earth shoulders, ditches (on the dry hills, a made track)
//         'lane'   a narrower metalled lane
//         'sunken' a lane worn down between steep banks (the downs: chalk)
//         'made'   a made road the army laid: rubble and chalk on the earth
//         'track'  an earth track, two wheel ruts
//         'path'   a path worn by men and pack animals, no ruts
//         'old'    the pre-war track to the village, across the lines: cut by the trenches, lost in no man's land
let PLAN = null;
export function roadPlan() {
  if (PLAN) return PLAN;
  const roads = [];
  roads.push({ id: 'main', name: 'The main road', kind: 'main', pts: NET.main });
  roads.push({ id: 'lane', name: 'The lane behind the guns', kind: 'lane', pts: [...alongX(laneZ, NET.laneX[0], NET.laneX[1], 4), ...(NET.laneOn || [])] });
  roads.push({ id: 'rear', name: 'The road behind', kind: 'lane', pts: alongX(rearRoadZ, NET.rearX[0], NET.rearX[1], 5) });
  for (const r of NET.roads || []) roads.push({ ...r, posts: r.kind === 'path' });
  // the spurs the army made, each from the nearest road (main, lane, the road behind, others but tracks):
  // to the light railway's yard (where the lorries unload), the camp, the dressing station, the dump, and on
  // the dry hills the camel lines and the water point. Each from where it leaves the road, with a board there.
  const trunk = roads.filter((r) => !['track', 'path', 'old'].includes(r.kind));
  const spur = (id, name, sign, sx, sz, r) => {
    let best = null;
    for (const t of trunk) { const n = nearestOn(t.pts, sx, sz); if (!best || n.d < best.d) best = { ...n, from: t.id }; }
    const L = best.d, ux = (sx - best.x) / L, uz = (sz - best.z) / L, ex = sx - ux * r, ez = sz - uz * r;
    const mid = [(best.x + ex) / 2 - uz * L * 0.04, (best.z + ez) / 2 + ux * L * 0.04];
    roads.push({ id, name, kind: 'made', sign, from: best.from, pts: [[best.x, best.z], mid, [ex, ez]] });
    return best;
  };
  if (Q.railhead) { const R = Q.railhead, fx = R.flip || 1; spur('yard', 'To the light railway yard', 'LIGHT RLY', R.x - 520 * fx, R.z + 48, 8); }
  spur('camp', 'To the camp', 'CAMP', Q.camp.x, Q.camp.z, 85);
  spur('ads', 'To the dressing station', 'A.D.S.', Q.ads.x, Q.ads.z, 22);
  const dj = spur('dump', 'To the dump', 'DUMP', Q.dump.x, Q.dump.z, 35);
  if (Q.camels) spur('camels', 'To the camel lines', 'CAMEL LINES', Q.camels.x, Q.camels.z, 55);
  if (Q.water) spur('water', 'To the water point', 'WATER', Q.water.x, Q.water.z, 25);
  // the track from the dump to the lane (unless the dump's road is the lane)
  if (dj.from !== 'lane') {
    const lx = Q.dump.x + 10, a = [Q.dump.x + 10, Q.dump.z - 25];
    roads.push({ id: 'dumptrack', name: 'The dump to the lane', kind: 'track', pts: worn(a, [lx, laneZ(lx)], 2.1) });
  }
  // the wagons' track up from the wagon lines to the lane (MAP.rear.track)
  roads.push({ id: 'wagons', name: 'The wagons’ track', kind: 'track', sign: 'WAGON LINES', from: 'lane', pts: Q.track.map(([x, z]) => [x, z]).reverse() });
  // each battery's track, back to the lane (the field batteries) or to the road behind (the heavies)
  for (const s of positionSites()) {
    const end = s.heavy ? rearRoadZ : laneZ, pts = [];
    for (let along = -8; ; along += 4) {
      const x = batteryTrackX(s.x, along), z = s.z + along;
      pts.push([x, z]);
      if (z >= end(x) || along > 4000) break;
    }
    roads.push({ id: 'bt-' + s.id, name: 'Battery track', kind: 'track', battery: s.id, pts });
  }
  // the old track to the village, from the road-head across the lines (the village's side is the enemy's)
  roads.push({ id: 'old', name: 'The old road to the village', kind: 'old', pts: alongZ(MAP.trackX, HEAD.z - 1, MAP.village.z, 4) });
  // tracks worn across the fields to where the communication trenches begin, each from the nearest road or
  // track already there, the nearest first; marked with posts for finding the way at night (src/roads.js)
  {
    const net = roads.filter((r) => ['main', 'lane', 'sunken', 'made'].includes(r.kind)).map((r) => r.pts);
    const left = TRENCH_HEADS.slice();
    while (left.length) {
      let best = null;
      for (const h of left) for (const pts of net) { const n = nearestOn(pts, h.x, h.z); if (!best || n.d < best.n.d) best = { h, n }; }
      left.splice(left.indexOf(best.h), 1);
      if (best.n.d < 16) continue;   // (on the road itself)
      const pts = worn([best.n.x, best.n.z], [best.h.x, best.h.z + 2], best.h.i * 1.7 + 0.4);
      roads.push({ id: 'head-' + best.h.i, name: 'The track to a communication trench', kind: 'track', head: best.h.i, posts: true, pts });
      net.push(pts);
    }
  }
  PLAN = roads;
  return roads;
}

// half-width of each kind, out to the edge of whatever belongs to it (banks, ditches)
export const HALF = { main: 5.0, lane: 3.4, sunken: 17.5, made: 3.0, track: 2.6, path: 1.6, old: 2.4 };   // (the sunken road's: out to the edge of its banks)

// A grid over the roads' segments, for finding which roads are near a point (cells 40 m; a segment is filed
// in every cell within 12 m of it, so anything within 12 m of a road's edge is found)
let grid = null;
const CELL = 40, MARGIN = 12;
function index() {
  grid = new Map();
  for (const r of roadPlan()) for (let i = 0; i + 1 < r.pts.length; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], m = HALF[r.kind] + MARGIN;
    const s = { id: r.id, kind: r.kind, ax, az, bx, bz };
    for (let cx = Math.floor((Math.min(ax, bx) - m) / CELL); cx <= Math.floor((Math.max(ax, bx) + m) / CELL); cx++)
      for (let cz = Math.floor((Math.min(az, bz) - m) / CELL); cz <= Math.floor((Math.max(az, bz) + m) / CELL); cz++) {
        const k = cx * 100003 + cz;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(s);
      }
  }
}
// the roads near (x, z): [{ id, kind, d }], d the distance from the road's centre line
export function roadsAt(x, z) {
  if (!grid) index();
  const list = grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
  if (!list) return [];
  const best = new Map();
  for (const s of list) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
    const d = Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
    const b = best.get(s.id);
    if (!b || d < b.d) best.set(s.id, { id: s.id, kind: s.kind, d });
  }
  return [...best.values()];
}
// distance from (x, z) to the nearest road's edge (negative: on it); Infinity when none within 12 m
export function nearRoad(x, z) {
  let best = Infinity;
  for (const r of roadsAt(x, z)) best = Math.min(best, r.d - HALF[r.kind]);
  return best;
}

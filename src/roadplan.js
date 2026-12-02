// Where the roads run behind the British line (and the one old road across the lines): the plan only,
// shared by what draws them (src/roads.js), what must keep off them (trees, hedges, grass: landscape.js,
// environment.js) and the supply tour (main.js). No three.js here.
//
// The country had its roads before the war, and the army used them: a main road coming up from the rear,
// a lateral road across the front a little behind the British line (the one with the telegraph poles and,
// on the farmland, the poplars), a lane behind the batteries (the poplars there), and a second lateral
// road further back. The army added spurs of made road and track to what it put down beside them: the
// light railway's yard, the camp, the dressing station, the dump, the wagon lines, each battery. Each
// battery's track runs back only as far as the lane, so that the traffic is on a road the enemy already
// knows rather than on tracks converging on the guns (FAJ-1917, docs/roads-and-supply-notes.md).
// Where each runs is the demonstration's (ASSUMED); what each is made of and why is in the notes.
import { MAP } from './maps.js';
import { BATTERIES, GUN_INTERVAL } from './positions.js';

const Q = MAP.rear;
const YD = 0.9144;
export const ROAD_X0 = -3350, ROAD_X1 = 3350;

// the surface of the country's roads: the farmland and the downs had metalled roads (the main road's crown
// paved, as many in the north of France were); the dry hills only tracks
export const COUNTRY = MAP.dry ? 'dry' : MAP.summer ? 'summer' : 'wet';

// the lateral roads
export const laneZ = (x) => 478 + 10 * Math.sin(x / 200);          // (its poplars stand 8 m in front of it: landscape.js)
export const rearRoadZ = (x) => 1800 + 25 * Math.sin(x / 380 + 1);

// the main road's junction with the forward lateral road: the crossroads the enemy knows and shells
export const MAIN_X = -1100;
export const JUNCTION = { x: MAIN_X, z: MAP.roadZ(MAIN_X) };

// sample a curve z = f(x) (or x = f(z), swapped) every `step` metres
const alongX = (f, x0, x1, step = 4) => { const p = []; for (let x = x0; x <= x1 + 1e-6; x += step) p.push([x, f(x)]); return p; };
const alongZ = (f, z0, z1, step = 4) => { const p = []; const s = z1 > z0 ? step : -step; for (let z = z0; s > 0 ? z <= z1 : z >= z1; z += s) p.push([f(z), z]); return p; };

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

// Each road: { id, name, kind, pts: [[x, z], …] }
//   kind: 'main'   the main road: a paved crown, earth shoulders, ditches (on the dry hills, a made track)
//         'route'  the forward lateral road: metalled, ditched
//         'lane'   a narrower metalled lane
//         'made'   a made road the army laid: rubble and chalk on the earth
//         'track'  an earth track, two wheel ruts
//         'old'    the pre-war track to the village, across the lines: cut by the trenches, lost in no man's land
export function roadPlan() {
  if (!Q) return [];
  const j = JUNCTION;
  const roads = [];
  const main = [[-1080, 3700], [-1040, 3450], [-1010, 3000], [-1040, 2600], [-1090, 2200], [-1130, rearRoadZ(-1130)], [-1170, 1400],
    [-1200, 1000], [-1190, 600], [-1150, 200], [-1120, -300], [-1105, (j.z - 300) / 2], [j.x, j.z]];
  roads.push({ id: 'main', name: 'The main road', kind: 'main', pts: main });
  roads.push({ id: 'route', name: 'The lateral road', kind: 'route', pts: alongX(MAP.roadZ, ROAD_X0, ROAD_X1, 4) });
  roads.push({ id: 'lane', name: 'The lane behind the guns', kind: 'lane', pts: alongX(laneZ, -1185, 1150, 4) });
  roads.push({ id: 'rear', name: 'The rear road', kind: 'lane', pts: alongX(rearRoadZ, ROAD_X0, ROAD_X1, 5) });
  // spurs the army made: to the light railway's yard (where the lorries unload), the camp, the dressing
  // station, the dump; and the track from the dump to the lane
  roads.push({ id: 'yard', name: 'To the light railway yard', kind: 'made', pts: [[-1013, 3415], [-930, 3408], [-820, 3403], [-690, 3400]] });
  roads.push({ id: 'camp', name: 'To the camp', kind: 'made', pts: [[-1048, 2540], [-1100, 2522], [-1150, 2505]] });
  roads.push({ id: 'ads', name: 'To the dressing station', kind: 'made', pts: [[-1199, 1045], [-1290, 1034], [-1380, 1030], [-1425, 1030]] });
  roads.push({ id: 'dump', name: 'To the dump', kind: 'made', pts: [[-1200, 995], [-1050, 990], [-900, 992], [-745, 994]] });
  roads.push({ id: 'dumptrack', name: 'The dump to the lane', kind: 'track', pts: [[-690, 975], [-660, 860], [-610, 700], [-575, 560], [-565, laneZ(-565)]] });
  // the wagons' track up from the wagon lines to the lane (MAP.rear.track)
  roads.push({ id: 'wagons', name: 'The wagons’ track', kind: 'track', pts: Q.track.map(([x, z]) => [x, z]) });
  // each battery's track, back to the lane (the field batteries) or to the rear road (the heavies)
  for (const s of positionSites()) {
    const end = s.heavy ? rearRoadZ : laneZ, pts = [];
    for (let along = -8; ; along += 4) {
      const x = batteryTrackX(s.x, along), z = s.z + along;
      pts.push([x, z]);
      if (z >= end(x)) break;
    }
    roads.push({ id: 'bt-' + s.id, name: 'Battery track', kind: 'track', battery: s.id, pts });
  }
  // the old track to the village, from the lateral road across the lines (the village's side is the enemy's)
  let z0 = MAP.roadZ(0); for (let k = 0; k < 4; k++) z0 = MAP.roadZ(MAP.trackX(z0));
  roads.push({ id: 'old', name: 'The old road to the village', kind: 'old', pts: alongZ(MAP.trackX, z0 - 1, MAP.village.z, 4) });
  return roads;
}

// half-width of each kind, out to the edge of whatever belongs to it (banks, ditches)
export const HALF = { main: 5.0, route: 4.9, lane: 3.4, made: 3.0, track: 2.6, old: 2.4 };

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

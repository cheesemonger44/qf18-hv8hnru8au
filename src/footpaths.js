// The footpaths up to the observation posts. The officers, signallers and linemen of each battery went up
// from its command post to its OPs by day and by night, by the shortest way the ground allowed, and wore a
// path through the grass or the corn; the telephone line was laid beside it, so that a lineman walking out
// to mend a break could follow it (src/ops.js). Not to the OP in the front line, which was reached by the
// trenches. Where each path runs is ASSUMED: a wandering line from the command post to the back of the post;
// none forward of the reserve line (in the open country, 250 m behind the front), where by day the way up was
// by the communication trenches, out of the enemy's sight (the telephone line still goes on over the ground).
//
// Laid out here, apart from what is built at the posts, so that the grass (src/environment.js) and the
// standing corn (src/corn.js) can be kept off them: nearFootpath(x, z).
import { nearRoad, sunkenAt } from './roadplan.js';
import { nearTrench, zBritish, zBritishReserve, OPEN } from './front.js';
import { OPS, commandPost, opFace } from './opsites.js';

let PATHS = null;
const CELL = 16, grid = new Map();
const forwardLimit = (x) => (OPEN ? zBritish(x) + 250 : zBritishReserve(x) + 12);

// each path: { pts: [[x, z], ...] every 4 m, keep: [bool] (false where it crosses a road, a trench or the
// sunken road, where nothing is drawn), op, battery }
export function footpaths() {
  if (PATHS) return PATHS;
  PATHS = [];
  for (const o of OPS) {
    if (o.kind === 'trench') continue;
    // the way into the post: the back of a dug-in post (turned to face the enemy), the foot of the tree's
    // ladder, the farm's gateway on the side away from the line
    let ex = o.x, ez = o.z;
    if (o.kind === 'crest' || o.kind === 'summit') { const f = opFace(o), lx = -1.05, lz = 3.2; ex += lx * Math.cos(f) + lz * Math.sin(f); ez += -lx * Math.sin(f) + lz * Math.cos(f); }
    else if (o.kind === 'tree') ez += 2.4;
    else ez += 14;
    for (const b of o.serves) {
      const c = commandPost(b), ax = c.x + 2.6, az = c.z - 0.6;   // (from beside the dug-out)
      const d = Math.hypot(ex - ax, ez - az), n = Math.ceil(d / 4), nx = -(ez - az) / d, nz = (ex - ax) / d;
      const seed = b.charCodeAt(0) * 1.37 + o.x * 0.003, amp = Math.min(12, d * 0.025);
      const pts = [], keep = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, w = Math.sin(t * Math.PI) * (amp * Math.sin(t * 4.3 + seed) + 2.2 * Math.sin(t * 15 + seed * 1.7) + 0.6 * Math.sin(t * 41 + seed));
        const x = ax + (ex - ax) * t + nx * w, z = az + (ez - az) * t + nz * w;
        pts.push([x, z]);
        keep.push(!(z < forwardLimit(x) || nearRoad(x, z) < 0.8 || nearTrench(x, z, 2.5) || (sunkenAt(x, z) || { d: 99 }).d < 19));
      }
      PATHS.push({ pts, keep, op: o.id, battery: b });
      for (let i = 0; i + 1 < pts.length; i++) {
        if (!keep[i] && !keep[i + 1]) continue;
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], seg = [x0, z0, x1, z1];
        for (const [x, z] of [[x0, z0], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
          const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
          if (!grid.has(k)) grid.set(k, new Set());
          grid.get(k).add(seg);
        }
      }
    }
  }
  return PATHS;
}

// how far (x, z) is from the middle of the nearest footpath (99 if none is near)
export function nearFootpath(x, z) {
  footpaths();
  let best = 99;
  const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const set = grid.get(`${ci + a},${cj + b}`);
    if (!set) continue;
    for (const [x0, z0, x1, z1] of set) {
      const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / L2));
      best = Math.min(best, Math.hypot(x - x0 - dx * t, z - z0 - dz * t));
    }
  }
  return best;
}

// Old lines behind the guns: trenches given up long ago, each map's own (MAP.oldLines; the history behind
// each is in src/maps.js and docs/battlefield-notes.md).
//   · the farmland, where the front had not moved since 1914: a reserve line dug and wired in 1915, about
//     1,300 yds behind the guns, never fought in.
//   · the downs, where the French offensives of 1915 carried the front forward two miles and more: the front
//     lines of early 1915, the old German line (facing back towards us, the way it faced the French) and the
//     old French line 200 yds behind it, with the old no man's land between them.
// Each is a fire trench in the crenellated trace of 1915, fire bays about 10 yds long between traverses about
// 4 yds across (NIOTW, figs. 4–6), half fallen in and grassed over, its wire rusting on leaning pickets in
// front of it (src/targets.js, src/wire.js), with lanes cut through where the roads and tracks now cross it.
// Where each lies and its state are ASSUMED.
import { MAP } from './maps.js';
import { nearRoad, roadsAt, HALF } from './roadplan.js';
import { inRear } from './front.js';
import { buildTrenches } from './trenches.js';

// [{ id, z(x), s, wire, name }]; s: +1 if the line faced +z (its enemy on that side), as for the trenches
export const OLD_LINES = MAP.oldLines || [];
export const OLD_X0 = -2700, OLD_X1 = 2700;
// how far (x, z) is from the nearest old line's middle (along z: the lines run across the map)
export const nearOldLine = (x, z) => (OLD_LINES.length && x > OLD_X0 && x < OLD_X1 ? Math.min(...OLD_LINES.map((l) => Math.abs(z - l.z(x)))) : 99);
// the old no man's land between two old lines facing each other (the downs): { near(x), far(x) }, or null
export const OLD_NML = (() => {
  const a = OLD_LINES.find((l) => l.s > 0), b = OLD_LINES.find((l) => l.s < 0);
  return a && b ? { near: a.z, far: b.z } : null;
})();
// where the roads and tracks cross a line, a lane through: [{ x, w }]
export const oldLineLanes = (line) => {
  const out = [];
  let open = null;
  for (let x = OLD_X0; x <= OLD_X1; x += 2) {
    const z = line.z(x), on = nearRoad(x, z) < 4 || inRear(x, z);
    if (on && open === null) open = x;
    if (!on && open !== null) { out.push({ x: (open + x) / 2, w: x - open + 8 }); open = null; }
  }
  return out;
};

// Built as the trenches in use are (src/trenches.js), a real cut in the ground, but of the kind 'old': shallow,
// its sides fallen in to a grassed hollow, the parapet, traverses and parados worn down to low grassy banks and
// mounds, in the ground's own turf. In stretches between the lanes where the roads and tracks cross it.
export function buildOldLine(scene, { groundMat }) {
  if (!OLD_LINES.length || !groundMat) return null;
  const fire = [];
  for (const line of OLD_LINES) {
    const blocked = (x) => [-5, 0, 5, 9].some((dz) => { const z = line.z(x) + dz * -line.s; return nearRoad(x, z) < 4 || inRear(x, z) || roadsAt(x, z).some((r) => r.d < HALF[r.kind] + 5); });
    let start = null;
    for (let x = OLD_X0; x <= OLD_X1; x += 1) {
      const b = blocked(x) || x === OLD_X1;
      if (!b && start === null) start = x;
      if (b && start !== null) { if (x - start > 30) fire.push({ zf: line.z, s: line.s, x0: start + 2, x1: x - 2, kind: 'old', id: line.id }); start = null; }
    }
  }
  if (!fire.length) return null;
  const group = buildTrenches(scene, { fire, comm: [] }, { turf: groundMat });
  group.name = 'old lines';
  return group;
}

// What the ground is like where a shell lands: how wet, and how far down the chalk lies. The crater
// (src/craters.js) and the burst (src/effects.js) both depend on it (docs/ground-notes.md, "Craters and
// bursts by the ground").
//
// Wet ground, 0 dry to 1 sodden: the season's (the dry hills none, the summer farmland a little, the spring
// downs more), more in rain, and more again in the shelled belt, where the drains are broken and the earth
// churned. Over 0.45 or so it is mud. Topsoil over the chalk: thin on the downs, deeper loam on the farmland
// (both ASSUMED); a crater that goes deeper than that throws up chalk.
import { MAP } from './maps.js';
import { SHELLED_Z0, SHELLED_Z1, worksMask } from './front.js';
import { sstep } from './util.js';

const BASE = MAP.dry ? 0 : MAP.summer ? 0.25 : 0.5;
const TOPSOIL = MAP.dry ? Infinity : MAP.id === 'downs' ? 0.35 : MAP.soil === 'limestone' ? 0.3 : 1.0;   // metres (on the Meuse heights, limestone: ASSUMED)
export const soil = { rain: () => 0 };   // (set by main.js: the weather's wet, 0 to 1)

// (x, z) → { wet, mud: 0 to 1, chalk: the depth of topsoil over it, m }
export function soilAt(x, z) {
  if (MAP.dry) return { wet: 0, mud: 0, chalk: TOPSOIL };
  const churned = sstep(SHELLED_Z0 - 60, SHELLED_Z0, z) * (1 - sstep(SHELLED_Z1, SHELLED_Z1 + 60, z)) * worksMask(x, z);
  const wet = Math.min(1, BASE + 0.6 * soil.rain() + 0.25 * churned * (BASE + soil.rain()));
  return { wet, mud: sstep(0.45, 0.9, wet), chalk: TOPSOIL };
}

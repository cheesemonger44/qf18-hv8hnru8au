// Mine craters: where the lines were fought over underground (sources: docs/battlefield-notes.md).
//   · the farmland: a field of craters in no man's land, about 250 yds of it, as at La Boisselle, Fricourt and
//     the Redan Ridge, where "for about 200 yards, the No Man's Land is a succession of pits in the chalk where
//     mines have been sprung" (MASEFIELD). The French began mining there at Christmas 1914 and the British
//     took the workings over in the summer of 1915 (WP-OVILLERS). Some craters from 1915, weeds coming back
//     over their lips; most from this spring, raw chalk and earth; water standing in a few. The smaller ones from
//     charges blown to wreck the enemy's galleries (camouflets that broke the surface). Sizes: "pits and craters from
//     twenty to fifty feet deep, and sometimes fifty yards long" (MASEFIELD). Where, how many and how big: ASSUMED.
//   · the downs: a few old craters in the old no man's land of 1915 (src/oldline.js), blown by the French under
//     the German forward posts before the May offensive (French sappers had been tunnelling at Carency since
//     January 1915: WP-ARTOIS2), grown over in the two years since. Where and how big: ASSUMED.
// Drawn by src/craters.js (a second, chalk set); outlined on the fire plan.
import { MAP } from './maps.js';
import { zBritish, zGerman, inRear } from './front.js';
import { nearRoad } from './roadplan.js';
import { OLD_NML } from './oldline.js';

const rng = (seed) => { let k = seed; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; };

// [{ x, z, r, d, age, water, turf }] (r: radius at ground level, d: depth, m; age 0 fresh to 1 grown over; turf:
// grassed right over);
// MINES.field: where to write "Craters" on the fire plan
export const MINES = (() => {
  const out = [];
  if (MAP.mines) {
    const rand = rng(1915), { x0, x1 } = MAP.mines;
    // the middle of no man's land between the two sides' wire (ours to 45 m out, theirs to 92 m: src/targets.js)
    const mid = (x) => (zBritish(x) - 45 + zGerman(x) + 92) / 2;
    // a cluster, not a row: big and small, blown at different times along about 250 yds, each clear of its
    // neighbours' holes but its lip running into theirs
    const clear = (c) => out.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > Math.max(1.6 * o.r + c.r, 1.6 * c.r + o.r));
    for (let tries = 0; tries < 600 && out.length < 13; tries++) {
      const big = rand() < 0.45, r = big ? 11 + rand() * 6 : 4.5 + rand() * 5.5;
      const x = x0 + r + rand() * (x1 - x0 - 2 * r), c = { x, z: mid(x) + (rand() - 0.5) * (66 - 2 * r), r };
      if (!clear(c)) continue;
      const old = rand() < 0.3;
      out.push({ ...c, d: r * (big ? 0.55 + rand() * 0.15 : 0.45 + rand() * 0.1), age: old ? 0.5 + rand() * 0.2 : rand() * 0.25, water: old && rand() < 0.6 });
    }
    out.field = { x: (x0 + x1) / 2, z: mid((x0 + x1) / 2) - 40 };
  }
  if (OLD_NML) {
    const rand = rng(1917);
    for (const cx of [-1850, -480, 760, 2050]) {
      const x = cx + (rand() - 0.5) * 200, r = 8 + rand() * 4, z = OLD_NML.near(x) + 30 + r * 1.3;
      if (nearRoad(x, z) < r * 2 + 6 || inRear(x, z)) continue;
      out.push({ x, z, r, d: r * 0.5, age: 0.92 + rand() * 0.08, water: rand() < 0.3, turf: true });
    }
  }
  return out;
})();

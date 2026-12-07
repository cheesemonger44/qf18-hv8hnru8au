// Where the observation posts stand, each battery's command post and brigade headquarters: the sites
// alone, without what is built at them (src/ops.js), so that the footpaths up to the posts
// (src/footpaths.js) can be laid out before the ground's grass and corn are planted.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H, crest } from './ground.js';
import { zBritish, zGerman } from './front.js';
import { BATTERIES, BATTERY_IDS } from './positions.js';

// the highest ground within r of (x, z)
export function summit(x, z, r) {
  let best = { x, z, h: -Infinity };
  for (let dz = -r; dz <= r; dz += 5) for (let dx = -r; dx <= r; dx += 5) {
    if (dx * dx + dz * dz > r * r) continue;
    const h = H(x + dx, z + dz);
    if (h > best.h) best = { x: x + dx, z: z + dz, h };
  }
  return best;
}

// Where each OP stands, and the observer's eye.
export const OPS = (MAP.ops || []).map((o) => {
  let x = o.x, z = o.z;
  if (o.kind === 'crest') z = o.z ?? crest(o.x, -250, -1000).z;   // (or where the map puts it: on a convex slope, forward of the crest)
  else if (o.kind === 'summit') ({ x, z } = summit(o.x, o.z, o.r || 80));
  else if (o.kind === 'trench') z = zBritish(o.x) - 0.9;   // on the fire step, against the parapet
  const y = H(x, z);
  const serves = o.serves === 'all' ? BATTERY_IDS.slice() : o.serves;
  return { ...o, x, z, y, serves, eyeH: o.eye, pos: new THREE.Vector3(x, y, z), eye: new THREE.Vector3(x, y + o.eye, z), log: [] };
});

// Each battery's command post, where the telephones from its OPs come in: a sandbagged dug-out to the
// right of the guns.
export const commandPost = (b) => { const B = BATTERIES[b], x = B.x + 26, z = B.z + 16; return new THREE.Vector3(x, H(x, z), z); };

// Brigade headquarters: where the lieutenant-colonel commanding the brigade worked, in a dug-out some way
// behind the batteries, wired to each battery's command post (and through them to the posts) and back to
// the divisional artillery. Behind the middle of the gun line unless the map says otherwise.
export const BRIGADE_HQ = (() => {
  const h = MAP.hq || { x: 110, z: 660 };
  return new THREE.Vector3(h.x, H(h.x, h.z), h.z);
})();
// which way a post faces: towards the stretch of the German line in front of the brigade
export const opFace = (o) => { const fx = THREE.MathUtils.clamp(o.x, -400, 400); return Math.atan2(-(fx - o.x), -(zGerman(fx) - o.z)); };


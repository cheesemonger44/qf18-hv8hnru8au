// What the Verdun map has that the others do not (MAP.valley, MAP.forts, MAP.town: src/maps.js), after
// docs/verdun-notes.md:
//   · the Meuse along the floor of its valley on the left, with the canal beside it, lined with poplars, and
//     the railway along the foot of the valley side (the shape of the valley: src/ground.js)
//   · the forts: a polygonal mound of earth over concrete, inside a dry ditch, its turrets and observation
//     cupolas showing through the earth and its barracks' concrete front facing the gorge, the side away from
//     the enemy it was built against. The one on the far ridge was taken in the first days, like Douaumont,
//     and has been shelled by both sides since: its earth churned into overlapping shell holes. The one on the
//     right, on the near ridge, is still held.
//   · the town, some miles down the valley behind the guns, out of sight from the guns, seen from the heights:
//     the cathedral, the citadel, the ramparts, the river between its quays, the roofs, shelled (src/town.js).
// Sizes and places ASSUMED (no particular fort or view is drawn).
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { waterMaterial } from './water.js';
import { mulberry } from './util.js';
import { buildTown } from './town.js';
import { ruinAt, beltAt, inFarBelt } from './front.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });

// a strip along the valley at `off` from its middle (a number, or a function of z), `w` wide, at height y(x, z), from z0 to z1
function strip(RV, off, w, y, z0 = -9000, z1 = 9000, step = 30) {
  const pos = [], idx = [];
  for (let z = z0, i = 0; z <= z1; z += step, i++) {
    const xc = RV.x(z) + (typeof off === 'function' ? off(z) : off);
    for (const s of [-1, 1]) { const x = xc + (s * w) / 2; pos.push(x, y(x, z), z); }
    if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function buildValley(RV) {
  const group = new THREE.Group(); group.name = 'meuse';
  const water = waterMaterial(mat(0x1f2a28, { roughness: 0.12, metalness: 0.1, envMapIntensity: 0.8 }));
  const lvl = -RV.depth - 1.1;
  group.add(new THREE.Mesh(strip(RV, RV.riverAt, RV.riverW + 4, () => lvl, -9000, 9000, 15), water));
  group.add(new THREE.Mesh(strip(RV, RV.canal, RV.canalW + 4, () => lvl + 0.5), water));
  // the towpath beside the canal, and the railway on its low bank of ballast at the valley's edge
  group.add(new THREE.Mesh(strip(RV, RV.canal - RV.canalW / 2 - 4, 4, (x, z) => H(x, z) + 0.06), mat(0x7a7262)));
  const ballast = new THREE.Mesh(strip(RV, RV.rail, 5, (x, z) => H(x, z) + 0.35, -9000, 9000, 20), mat(0x5f5a52));
  ballast.receiveShadow = true; group.add(ballast);
  for (const s of [-0.72, 0.72]) group.add(new THREE.Mesh(strip(RV, RV.rail + s, 0.1, (x, z) => H(x, z) + 0.5, -9000, 9000, 20), mat(0x3a3836, { metalness: 0.6, roughness: 0.4 })));
  // poplars along both banks of the canal, about 12 m apart
  // (where the front crosses the valley they are shattered as the woods are: in the belt nearly all gone, the
  // rest bare trunks snapped off; in the wrecked ground either side of it thinned and many of them broken)
  const pts = [], snags = [];
  const rand = mulberry(1916);
  for (const s of [-1, 1]) for (let z = -7000; z < 7000; z += 11 + rand() * 3) {
    const x = RV.x(z) + RV.canal + s * (RV.canalW / 2 + 7);
    if (rand() < 0.08) continue;   // (gaps where trees were felled or shelled)
    if (MAP.town && Math.abs(z - MAP.town.z) < 640) continue;   // (none in the town: its quays, src/town.js)
    const hit = Math.max(beltAt(x, z), inFarBelt(x, z) ? 0.8 : 0, 0.85 * ruinAt(x, z));
    if (hit > 0.05) { if (rand() < hit * 0.75) continue; if (rand() < hit * 1.2) { snags.push([x, z, 0.8 + 0.4 * rand()]); continue; } }
    pts.push([x, z, 0.8 + 0.4 * rand()]);
  }
  const crown = new THREE.SphereGeometry(1, 8, 6).scale(2.4, 11, 2.4).translate(0, 15, 0);
  const trunk = new THREE.CylinderGeometry(0.2, 0.32, 6, 6).translate(0, 3, 0);
  for (const [geo, m] of [[crown, mat(0x34442a)], [trunk, mat(0x4a4236)]]) {
    const im = new THREE.InstancedMesh(geo, m, pts.length);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3();
    pts.forEach(([x, z, k], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, H(x, z) - 0.2, z), q, S.set(k, k, k))));
    im.castShadow = true; im.receiveShadow = true; group.add(im);
  }
  if (snags.length) {   // the shattered ones: a trunk snapped off at 2–8 m, leaning, its bark stripped grey
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.3, 1, 5).translate(0, 0.5, 0), mat(0x5e5850), snags.length);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = new THREE.Vector3();
    snags.forEach(([x, z, k], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, H(x, z) - 0.2, z), q.setFromEuler(e.set((rand() - 0.5) * 0.4, rand() * 6.28, (rand() - 0.5) * 0.4)), S.set(k, 2 + rand() * 6, k))));
    im.castShadow = true; im.receiveShadow = true; group.add(im);
  }
  return group;
}

// a fort: its concrete and steel, on the mound src/ground.js raises; shell holes for src/craters.js
function buildFort(group, f, rand, spots) {
  const lost = f.held === 'german';
  const concrete = mat(lost ? 0x6f6c66 : 0x7c7870, { roughness: 0.97 }), steel = mat(0x3d403e, { metalness: 0.5, roughness: 0.55 });
  const g = new THREE.Group(); g.position.set(f.x, 0, f.z); group.add(g);
  const at = (lx, lz) => { const c = Math.cos(f.rot), s = Math.sin(f.rot); return [lx * c - lz * s, lx * s + lz * c]; };
  const put = (geo, m, lx, lz, dy = 0, ry = 0) => {
    const [x, z] = at(lx, lz), o = new THREE.Mesh(geo, m);
    o.position.set(x, H(f.x + x, f.z + z) + dy, z); o.rotation.y = ry - f.rot; o.castShadow = o.receiveShadow = true; g.add(o); return o;
  };
  const R = f.r;
  // the barracks' front, facing the gorge (+z, away from where the enemy was expected): a long concrete wall,
  // half buried by the mound, with its windows; its roof a concrete carapace under the earth
  const wall = new THREE.BoxGeometry(R * 0.6, 6, 2.5), wy = H(f.x + at(0, R * 0.55)[0], f.z + at(0, R * 0.55)[1]);
  const wm = put(wall, concrete, 0, R * 0.55); wm.position.y = wy - 2.2;
  const win = new THREE.BoxGeometry(1.4, 1.6, 0.3), dark = mat(0x151514);
  for (let i = 0; i < 10; i++) { const o = put(win, dark, -R * 0.26 + (i * R * 0.52) / 9, R * 0.55 + 1.3); o.position.y = wy - 0.3; }
  // turrets (a gun turret, its steel dome just above the concrete round it) and observation cupolas
  const dome = (r) => new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.38, 1);
  const collar = (r) => new THREE.CylinderGeometry(r * 1.9, r * 2.2, 1.4, 20);
  for (const [lx, lz, r] of [[-R * 0.2, -R * 0.15, 2.6], [R * 0.25, R * 0.1, 2.0]]) { put(collar(r), concrete, lx, lz, 0.2); put(dome(r), steel, lx, lz, 0.85); }
  for (const [lx, lz] of [[-R * 0.45, -R * 0.35], [R * 0.4, -R * 0.4], [0, R * 0.35]]) { put(collar(0.75), concrete, lx, lz, 0.1); put(dome(0.75), steel, lx, lz, 0.6); }
  // flanking casemates at the corners of the ditch, their concrete showing
  for (let k = 0; k < 5; k += 2) { const a = f.rot + (k + 0.5) * (2 * Math.PI / 5), d = R * 0.9; put(new THREE.BoxGeometry(9, 4, 6), concrete, Math.cos(a) * d, Math.sin(a) * d, -3.6, -a); }
  // shell holes: overlapping over the whole of the lost fort and its glacis; scattered on the one still held
  const n = lost ? 320 : 70;
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R * 1.55;
    spots.push({ x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d, r: (lost ? 2.2 : 1.6) + rand() * (lost ? 3 : 1.8), age: lost ? 0.15 * rand() : 0.3 + 0.5 * rand() });
  }
}

export function buildVerdun(scene) {
  const out = { craterSpots: [], group: new THREE.Group(), plumes: [] };
  if (MAP.id !== 'verdun') return out;
  const rand = mulberry(1916);
  scene.add(out.group);
  if (MAP.valley) out.group.add(buildValley(MAP.valley));
  for (const f of MAP.forts || []) buildFort(out.group, f, rand, out.craterSpots);
  if (MAP.town) out.plumes = buildTown(out.group, rand, strip).plumes;   // (houses burning: smoke, src/main.js)
  return out;
}

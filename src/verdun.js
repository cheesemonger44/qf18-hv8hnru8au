// What the Verdun map has that the others do not (MAP.valley, MAP.forts, MAP.town: src/maps.js), after
// docs/verdun-notes.md:
//   · the Meuse along the floor of its valley on the left, with the canal beside it, lined with poplars, and
//     the railway along the foot of the valley side (the shape of the valley: src/ground.js)
//   · the forts: a polygonal mound of earth over concrete, inside a dry ditch, its turrets and observation
//     cupolas showing through the earth and its barracks' concrete front facing the gorge, the side away from
//     the enemy it was built against. The one on the far ridge was taken in the first days, like Douaumont,
//     and has been shelled by both sides since: its earth churned into overlapping shell holes. The one on the
//     right, on the near ridge, is still held.
//   · the town, some miles down the valley behind the guns: roofs, the cathedral's two towers and the walls
//     of the citadel, out of sight from the guns, seen from the heights.
// Sizes and places ASSUMED (no particular fort or view is drawn).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { waterMaterial } from './water.js';
import { mulberry } from './util.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });

// a strip along the valley at `off` from its middle, `w` wide, at height y(x, z), from z0 to z1
function strip(RV, off, w, y, z0 = -9000, z1 = 9000, step = 30) {
  const pos = [], idx = [];
  for (let z = z0, i = 0; z <= z1; z += step, i++) {
    const xc = RV.x(z) + off;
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
  group.add(new THREE.Mesh(strip(RV, RV.river, RV.riverW + 4, () => lvl), water));
  group.add(new THREE.Mesh(strip(RV, RV.canal, RV.canalW + 4, () => lvl + 0.5), water));
  // the towpath beside the canal, and the railway on its low bank of ballast at the valley's edge
  group.add(new THREE.Mesh(strip(RV, RV.canal - RV.canalW / 2 - 4, 4, (x, z) => H(x, z) + 0.06), mat(0x7a7262)));
  const ballast = new THREE.Mesh(strip(RV, RV.rail, 5, (x, z) => H(x, z) + 0.35, -9000, 9000, 20), mat(0x5f5a52));
  ballast.receiveShadow = true; group.add(ballast);
  for (const s of [-0.72, 0.72]) group.add(new THREE.Mesh(strip(RV, RV.rail + s, 0.1, (x, z) => H(x, z) + 0.5, -9000, 9000, 20), mat(0x3a3836, { metalness: 0.6, roughness: 0.4 })));
  // poplars along both banks of the canal, about 12 m apart
  const pts = [];
  const rand = mulberry(1916);
  for (const s of [-1, 1]) for (let z = -7000; z < 7000; z += 11 + rand() * 3) {
    const x = RV.x(z) + RV.canal + s * (RV.canalW / 2 + 7);
    if (rand() < 0.08) continue;   // (gaps where trees were felled or shelled)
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

// the town: a mass of roofs down the valley, the cathedral's two towers above them, the citadel's walls
function buildTown(group, T, rand) {
  const houses = [], C = new THREE.Color();
  const box = (w, h, d, x, z, ry, c) => {
    const y = H(x, z);
    const b = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), r = new THREE.CylinderGeometry(0.01, w * 0.72, h * 0.45, 4, 1).rotateY(Math.PI / 4).scale(1, 1, d / w).translate(0, h + h * 0.22, 0);
    for (const [geo, col] of [[b, c], [r, 0x6e4a3a]]) {
      geo.rotateY(ry).translate(x, y, z); geo.deleteAttribute('uv');
      const n = geo.attributes.position.count, cs = new Float32Array(n * 3); C.set(col);
      for (let i = 0; i < n; i++) cs.set([C.r, C.g, C.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(cs, 3)); houses.push(geo.index ? geo.toNonIndexed() : geo);
    }
  };
  for (let i = 0; i < 520; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 520;
    const x = T.x + Math.cos(a) * d * 0.7, z = T.z + Math.sin(a) * d, RV = MAP.valley;
    if (RV && (Math.abs(x - RV.x(z) - RV.river) < RV.riverW / 2 + 14 || Math.abs(x - RV.x(z) - RV.canal) < RV.canalW / 2 + 12)) continue;   // (the quays)
    box(7 + rand() * 7, 7 + rand() * 6, 9 + rand() * 6, x, z, Math.round(rand() * 4) * (Math.PI / 2) + 0.1, rand() < 0.5 ? 0xbdb3a0 : 0xa89f8e);
  }
  const geo = mergeGeometries(houses);
  group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  const stone = mat(0xb8ae9a);
  const cy = H(T.x, T.z - 120);
  const nave = new THREE.Mesh(new THREE.BoxGeometry(24, 26, 95), stone); nave.position.set(T.x + 40, cy + 13, T.z - 120); group.add(nave);
  for (const s of [-1, 1]) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(11, 48, 11), stone); tw.position.set(T.x + 40 + s * 9, cy + 24, T.z - 175); group.add(tw);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(7.5, 10, 4).rotateY(Math.PI / 4), mat(0x4e5250)); sp.position.set(T.x + 40 + s * 9, cy + 53, T.z - 175); group.add(sp);
  }
  // the citadel's walls, on the rise at the town's edge
  const wall = new THREE.Mesh(new THREE.TorusGeometry(160, 6, 4, 5).rotateX(Math.PI / 2).scale(1, 2.2, 1), stone);
  wall.position.set(T.x + 260, H(T.x + 260, T.z - 260) + 4, T.z - 260); group.add(wall);
}

export function buildVerdun(scene) {
  const out = { craterSpots: [], group: new THREE.Group() };
  if (MAP.id !== 'verdun') return out;
  const rand = mulberry(1916);
  scene.add(out.group);
  if (MAP.valley) out.group.add(buildValley(MAP.valley));
  for (const f of MAP.forts || []) buildFort(out.group, f, rand, out.craterSpots);
  if (MAP.town) buildTown(out.group, MAP.town, rand);
  return out;
}

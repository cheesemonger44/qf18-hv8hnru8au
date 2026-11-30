// The heavy artillery behind the brigade: Royal Garrison Artillery batteries of the corps' heavy
// artillery, not under the brigade's orders. On the summer farmland, a siege battery of four 6-inch
// 26-cwt howitzers (src/heavy/how6.js). The 60-pounders and the 8-inch and 9.2-inch howitzers follow.
//
// Sources and every assumption: docs/heavy-artillery-notes.md. In short:
//   · the mix: on 1 July 1916 the heavies stood about one to every 58½ yds of front (Official History);
//     on our 750 yds that is about 13 pieces, which in the proportions of the day is roughly a battery
//     each of 60-pdrs and 6-in howitzers and a section each of 8-in and 9.2-in howitzers
//   · four howitzers to a siege battery in 1916 (six from 1917)
//   · where: no rule has been found. The battery stands about 1,100 yds behind A Battery (≈2,700 yds
//     behind the British front line), from where it reaches the German second position and their
//     batteries with plenty in hand (ASSUMED, from the ranges)
//   · 30 yds between howitzers (ASSUMED: no figure found)
//   · the position as a photograph of a 6-in howitzer in action on the Somme on 15 September 1916 shows
//     one: no deep pit, a low wall of sandbags, planks and timber underfoot, the 100-lb shells stood on
//     their bases beside the trail. No heap of empty cases: the charges were in silk bags.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { mulberry } from './environment.js';
import { strip, faceWay, merge, mergeAll, sandbagTexture, spoilTexture } from './trenches.js';
import { bakeObject, bakeGun, Instancer, Rack } from './bake.js';
import { ballisticsFor } from './ballistics.js';
import { buildHow6, buildShell6, H6 } from './heavy/how6.js';

const YD = 0.9144;
// The 6-in 26-cwt's ballistics with the full charge: 1,400 ft/s and 9,500 yds with the 100-lb shell
// (Wikipedia, citing Hogg & Thurston and Clarke; the handbook has no range table). Only the full charge
// is modelled so far: the reduced charges' velocities have not been found.
export const HOW6_SPEC = {
  charges: [{ name: '3 (full)', mv: 1400 * 0.3048, calib: [9500 / 1.0936, 45] }],
  muzzleH: 1.3, calibH: 1.3, elevMax: 45, tableStep: 0.1,
};

export function heavySites() {
  const Q = MAP.heavies;
  if (!Q) return [];
  return Object.values(Q).map((b) => {
    const cx = b.x - 1.5 * b.interval * YD;
    return { id: b.id, name: b.name, sub: b.sub, x: cx, z: b.z, y: H(cx, b.z), view: [48, 22, 60], r: 80 };
  });
}

export function buildHeavies(scene, m, targets) {
  const Q = MAP.heavies;
  if (!Q) return null;
  const rand = mulberry(1917);
  const out = { batteries: [], pieces: [] };
  for (const bat of Object.values(Q)) {
    // the line the battery is laid on, and the elevation for it
    const t = targets.find((x) => x.id === bat.lay) || targets[0];
    const cx = bat.x - 1.5 * bat.interval * YD;
    const dx = t.x - cx, dz = t.z - bat.z, rangeYds = Math.hypot(dx, dz) * 1.0936;
    const yaw = Math.atan2(-dx, -dz);
    const B = ballisticsFor(HOW6_SPEC);
    const qe = B.yardsToQE(rangeYds, 0, 'he');
    const pieces = [];
    for (let n = 1; n <= 4; n++) {
      // numbered from the right, as the field batteries are; the line of guns square to the line of fire
      const off = -(n - 1) * bat.interval * YD;
      const x = bat.x + Math.cos(yaw) * off, z = bat.z - Math.sin(yaw) * off;
      const gun = buildHow6(m);
      bakeGun(gun, gun.keep);
      gun.root.position.set(x, H(x, z), z);
      gun.root.rotation.y = yaw;
      gun.setElev(qe);
      gun.setTrav((rand() - 0.5) * 0.6);
      scene.add(gun.root);
      pieces.push({ gun, x, z, yaw, no: n });
    }
    buildPosition(scene, m, pieces, rand);
    // the four drawn as instances of a spare build, each following its own howitzer's moving parts
    const template = buildHow6(m);
    bakeGun(template, template.keep);
    template.root.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);
    bat.instancer = new Instancer(scene, template, pieces.map((p) => p.gun));
    out.batteries.push(Object.assign(bat, { pieces, target: t, rangeYds, qe }));
    out.pieces.push(...pieces);
  }
  // each frame (after world matrices are up to date): copy moved howitzers into their instances
  out.update = (cam) => { for (const b of out.batteries) b.instancer.update(cam); };
  out.moved = (piece) => { for (const b of out.batteries) { const k = b.pieces.indexOf(piece); if (k >= 0) b.instancer.dirty[k] = true; } };
  return out;
}

// The position, as on the Somme in 1916: no deep pit; a low sandbag wall round the front and the side
// open to the enemy, planks and baulks of timber underfoot, the trail's end dug in, shells stood up on
// their bases and cartridges in their boxes behind the trail, and a dug-out between the howitzers.
function buildPosition(scene, m, pieces, rand) {
  const lit = (map, color, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 1, metalness: 0, vertexColors: true, ...extra });
  const off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const sand = sandbagTexture(51), spoil = spoilTexture(52, true);
  for (const t of [sand, spoil]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mats = [lit(sand, 0xc8c0b0, off), lit(spoil, MAP.summer ? 0xb8ae9a : 0x948a7a, off)];
  const geos = [], plainG = [];
  const col = (r, g, b) => new THREE.Color(r, g, b);
  const PLANK = col(0.2, 0.15, 0.1), BAULK = col(0.13, 0.1, 0.07), CRATE = col(0.24, 0.18, 0.11), DARK = col(0.02, 0.018, 0.015);
  const boxAt = (w, h, d, x, y, z, c, ry = 0, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 0.85 + ((i * 7919) % 13) / 45; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    plainG.push(g);
  };
  // shells: 100-lb H.E., stood on their bases (instanced)
  const shellParts = bakeObject(buildShell6(m));
  const shells = new Rack(scene, shellParts, pieces.length * 24);
  let nShell = 0;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  for (const p of pieces) {
    const { x, z, yaw } = p, gy = H(x, z);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    // local (u right, w back) → world
    const W = (u, w) => [x + c * u + s * w, z - s * u + c * w];
    // the sandbag wall: round the front from the right flank to the left, about 2½ ft high, lower at
    // the ends, open behind for the trail, the ammunition and the detachment
    const path = [];
    for (let i = 0; i <= 16; i++) {
      const a = -1.95 + (3.9 * i) / 16;
      path.push(W(Math.sin(a) * 4.6, -Math.cos(a) * 4.6 - 0.6));
    }
    const prof = [[0, 0], [-0.08, 0.72], [-0.5, 0.82], [-1.1, 0.55], [-1.8, 0.15], [-2.2, 0]];
    const hScale = (i) => (i < 2 || i > 14 ? 0.55 : 1);
    const par = strip(path, prof, { mats: [0, 0, 1, 1, 1], lift: 0.005, jitter: 0.1, rand, hScale, uLen: 1.8 });
    geos.push(faceWay(par, prof.length, 2, new THREE.Vector3(0, 1, 0)));
    // planks under the wheels and baulks under the trail
    for (let i = 0; i < 8; i++) {
      const [px, pz] = W((rand() - 0.5) * 0.05, -0.95 + i * 0.27);
      boxAt(3.4, 0.06, 0.24, px, gy + 0.03, pz, PLANK.clone().multiplyScalar(0.8 + rand() * 0.35), -yaw + (rand() - 0.5) * 0.03);
    }
    for (const u of [-0.32, 0.32]) {
      const [px, pz] = W(u, 2.6);
      boxAt(0.25, 0.14, 2.6, px, gy + 0.07, pz, BAULK, -yaw + (u > 0 ? 0.04 : -0.04));
    }
    // the trail's end dug in: a pit for the spade and the earth thrown up behind it
    {
      const [px, pz] = W(0, H6.spadeZ * 0.0254 + 0.35);
      const mound = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.22, 0.55).translate(px, gy, pz);
      mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, gy);
      geos.push(mound);
    }
    // shells stood on their bases, to the right rear of the trail, in rows (P-SEPT15); two dozen
    for (let i = 0; i < 24; i++) {
      const row = Math.floor(i / 8), k = i % 8;
      const [px, pz] = W(1.4 + k * 0.17 + (row % 2) * 0.08, 2.0 + row * 0.18);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28).multiply(up);
      M.compose(new THREE.Vector3(px, gy + 0.005, pz), q, new THREE.Vector3(1, 1, 1));
      shells.set(nShell++, M);
    }
    // cartridges in their boxes, to the left rear (ASSUMED: plain wooden boxes; the 1916 packing has not
    // been found), a box open with two cartridges in it
    for (let k = 0; k < 4; k++) {
      const [px, pz] = W(-1.7 - (k % 2) * 0.62, 2.2 + Math.floor(k / 2) * 0.5);
      boxAt(0.56, 0.3, 0.42, px, gy + 0.15, pz, CRATE.clone().multiplyScalar(0.85 + rand() * 0.25), -yaw + (rand() - 0.5) * 0.2);
    }
    {
      const [px, pz] = W(-1.4, 3.3);
      boxAt(0.56, 0.06, 0.42, px, gy + 0.03, pz, CRATE, -yaw + 0.5);
    }
    // a dug-out between this howitzer and the next (to the left)
    if (p.no < 4) {
      const [px, pz] = W(-13.7, 2.0);
      dugout(px, pz, 3.0, 2.4, 1.3, -yaw);
    }
  }
  function dugout(x, z, w, d, hgt, ry) {
    const g = H(x, z);
    const walls = new THREE.BoxGeometry(w, hgt, d).rotateY(ry).translate(x, g + hgt / 2 - 0.1, z);
    walls.clearGroups(); walls.addGroup(0, walls.index.count, 0); uvBox(walls, g);
    geos.push(walls);
    const mound = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2 + 0.6, 0.6, d / 2 + 0.6).rotateY(ry).translate(x, g + hgt - 0.15, z);
    mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, g);
    geos.push(mound);
    const c = Math.cos(ry), s = Math.sin(ry), fx = x + s * (d / 2 + 0.03), fz = z + c * (d / 2 + 0.03);
    boxAt(0.75, 0.95, 0.06, fx, g + 0.45, fz, DARK, ry);
  }
  function uvBox(geo, gy) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv || new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i));
      if (ny > 0.6) uv.setXY(i, x / 2.4, z / 2.4); else uv.setXY(i, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? z : x) / 1.8, y - gy);
    }
    geo.setAttribute('uv', uv);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  }
  const group = new THREE.Group();
  for (const [mi, list] of merge(geos)) {
    const mm = new THREE.Mesh(mergeAll(list), mats[mi < 0 ? 1 : mi]);
    mm.castShadow = mm.receiveShadow = true;
    group.add(mm);
  }
  if (plainG.length) {
    const pm = new THREE.Mesh(mergeAll(plainG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    pm.castShadow = pm.receiveShadow = true;
    group.add(pm);
  }
  shells.flush();
  scene.add(group);
  return group;
}

// The small things of men living at a gun position, as the photographs of battery positions in 1916–17
// show them lying about: blankets and greatcoats spread on the dug-out roofs to air, the two-gallon petrol
// tins the water came up in (the men's tea tasted of petrol), mess tins, a dixie and the remains of a small
// fire by a dug-out door, ration boxes, picks and shovels, filled sandbags kept for repairs, and the
// latrine behind its screen of sacking.
//
// Behind each field battery, the camp that grew up round it over the weeks: two curved corrugated-iron
// shelters half buried and earthed over at the flanks for the men off duty, one with a tarpaulin lean-to at
// its end; a tarpaulin over the command post's door; and the stores of a position: a stack of timber for
// revetting, rolls of barbed wire and coils of telephone cable, a spare wheel, bales of empty sandbags, a
// handcart for the rounds, and a rubbish heap of broken boxes and tins. (Corrugated-iron "elephant"
// shelters, and the stores, are in the photographs of battery positions of 1916–17; which, how many and where
// ASSUMED: docs/ground-notes.md, "A position lived in".)
//
// What each thing is comes from the photographs and memoirs (docs/ground-notes.md); how many and where are
// ASSUMED. No order forbidding cooking smoke at a position seen from the air has been found, though
// concealment orders of the time are full of the like; here the fire is out by day, its ashes cold.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { BATTERIES, GUN_INTERVAL, GUNS_PER_BATTERY } from './positions.js';
import { lcg } from './util.js';
import { commandPost } from './opsites.js';
import { REAR } from './emplacements.js';


export function buildLitter(scene, { heavies, latrines = [] }) {
  const parts = [], rand = lcg(1917);
  const C = (hex) => new THREE.Color(hex);
  const KHAKI = C(0x4a4430), GREY = C(0x4c4a46), BLANKET = C(0x5a4c3c), TIN = C(0x3e4a3a), STEEL = C(0x3a3a38), WOOD = C(0x6a5238),
    HANDLE = C(0x7a6040), BAG = MAP.dry ? C(0xb8a888) : C(0x8a7c62), SACK = C(0x9a8a66), ASH = C(0x3a3632), BLACK = C(0x1c1a18), STONE = C(0x6e6a62);
  // a piece: geometry placed at (x, y, z), turned yaw (and tilted), in a colour (a little varied)
  const put = (geo, color, x, y, z, yaw = 0, rx = 0, rz = 0) => {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), k = 0.85 + rand() * 0.3;
    for (let i = 0; i < n; i++) { a[i * 3] = color.r * k; a[i * 3 + 1] = color.g * k; a[i * 3 + 2] = color.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // local placement in a frame (origin, yaw; u right, w back, as the guns face)
  const frame = (ox, oz, yaw) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return (u, w) => { const x = ox + u * c + w * s, z = oz - u * s + w * c; return [x, H(x, z), z]; };
  };

  // things by a dug-out's door (at u, w in the frame, the door facing +w)
  const doorStuff = (at, yaw, u, w, roofY, wide) => {
    // a two-gallon petrol tin of water, and another empty on its side
    { const [x, y, z] = at(u + 0.75, w + 0.35); put(box(0.24, 0.34, 0.17), TIN, x, y + 0.17, z, yaw + rand() * 0.4); }
    if (rand() < 0.6) { const [x, y, z] = at(u + 1.1, w + 0.6); put(box(0.24, 0.17, 0.34), TIN, x, y + 0.085, z, yaw + rand() * 3); }
    // mess tins
    for (let i = 0; i < 2; i++) { const [x, y, z] = at(u - 0.6 + rand() * 0.3, w + 0.4 + rand() * 0.4); put(box(0.18, 0.06, 0.13), STEEL, x, y + 0.03, z, rand() * 3); }
    // a pick or a shovel leaning by the door
    { const [x, y, z] = at(u - 0.75, w + 0.12); const tilt = 0.28;
      put(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 5).translate(0, 0.5, 0), HANDLE, x, y, z, yaw, -tilt);
      put(box(0.22, 0.28, 0.02).translate(0, 1.05, 0), STEEL, x, y, z, yaw, -tilt); }
    // a blanket or a greatcoat spread on the roof to air
    if (rand() < 0.75) { const [x, , z] = at(u + (rand() - 0.5) * wide * 0.4, w - 0.9); put(box(1.4, 0.04, 1.0), rand() < 0.5 ? BLANKET : KHAKI, x, roofY, z, yaw + (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.25, (rand() - 0.5) * 0.25); }
  };
  // a cooking place: a ring of bricks and stones, the ashes of a small fire, the dixie on it, ration boxes
  const cookPlace = (at, yaw, u, w) => {
    const [cx, cy, cz] = at(u, w);
    put(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 12), ASH, cx, cy + 0.01, cz);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; put(box(0.2, 0.1, 0.12), i % 3 ? STONE : C(0x7a3a28), cx + Math.cos(a) * 0.46, cy + 0.05, cz + Math.sin(a) * 0.46, -a); }
    // the dixie: an oval camp kettle with its lid
    put(new THREE.CylinderGeometry(0.2, 0.18, 0.3, 12).scale(1.3, 1, 0.85), BLACK, cx, cy + 0.17, cz, yaw);
    put(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 12).scale(1.3, 1, 0.85), STEEL, cx, cy + 0.33, cz, yaw);
    for (let i = 0; i < 2; i++) { const [x, y, z] = at(u + 0.9 + i * 0.1, w + 0.3 - i * 0.55); put(box(0.62, 0.3, 0.34), WOOD, x, y + 0.15 + (i ? 0 : 0), z, yaw + (rand() - 0.5) * 0.3); }
  };
  // filled sandbags kept for repairs, in a low stack, and a bundle of empties
  const bagStack = (at, yaw, u, w) => {
    for (let i = 0; i < 10; i++) {
      const row = i < 6 ? 0 : 1, k = row ? i - 6 : i;
      const [x, y, z] = at(u + (k % 3) * 0.48 + row * 0.24, w + Math.floor(k / 3) * 0.3);
      put(box(0.46, 0.14, 0.28), BAG, x, y + 0.07 + row * 0.14, z, yaw + (rand() - 0.5) * 0.15);
    }
    const [x, y, z] = at(u + 1.7, w + 0.2); put(box(0.5, 0.1, 0.32), SACK, x, y + 0.05, z, yaw + 0.4);
  };
  // the latrine: a screen of sacking on poles, open at the back, over a trench (ASSUMED size)
  const latrine = (x, z, yaw) => {
    const at = frame(x, z, yaw), g = H(x, z);
    for (const [u, w, len, ry] of [[0, -0.9, 2.0, 0], [-1.0, 0, 1.8, Math.PI / 2], [1.0, 0, 1.8, Math.PI / 2]]) {
      const [px, , pz] = at(u, w); put(box(len, 1.5, 0.03), SACK, px, g + 0.85, pz, yaw + ry);
    }
    for (const [u, w] of [[-1, -0.9], [1, -0.9], [-1, 0.9], [1, 0.9]]) { const [px, , pz] = at(u, w); put(new THREE.CylinderGeometry(0.035, 0.04, 1.7, 5), WOOD, px, g + 0.85, pz); }
    const [tx, , tz] = at(0, 0); put(box(1.6, 0.02, 0.5), C(0x2a2620), tx, g + 0.012, tz, yaw);
  };

  // the field batteries (src/emplacements.js: the detachments' dug-outs between the guns at w 2.5, their
  // doors facing back; the stores at w 7.5)
  const I = GUN_INTERVAL;
  for (const bat of Object.values(BATTERIES)) {
    const at = frame(bat.x, bat.z, 0);
    for (let i = 1; i <= GUNS_PER_BATTERY; i++) {
      const u = I / 2 - i * I, w = 2.5 + 1.0, roof = H(bat.x + u, bat.z + 2.5) + 1.62;
      doorStuff(at, 0, u - 2.4 * 0.2, w, roof, 2.4);
    }
    cookPlace(at, 0, -1.5 * I - 3.5, 5.2);
    bagStack(at, 0, -2.5 * I - 3.5, 11.6);
  }
  // the heavy batteries: by each piece's dug-out or at its left rear (ASSUMED)
  for (const bat of heavies ? heavies.batteries : []) {
    for (const p of bat.pieces) {
      const at = frame(p.x, p.z, p.yaw);
      doorStuff(at, p.yaw, -6.5, 6.5, H(p.x, p.z) + 0.05, 1.5);
    }
    const p0 = bat.pieces[1] || bat.pieces[0];
    cookPlace(frame(p0.x, p0.z, p0.yaw), p0.yaw, -8, 10);
    bagStack(frame(p0.x, p0.z, p0.yaw), p0.yaw, 4, 12);
  }
  // a curved corrugated-iron shelter, half sunk, its axis along u: the iron in bands, sandbagged ends with a
  // dark door in one, earth heaped along both flanks
  const IRON = C(0x3c3a36), EARTH = MAP.dry ? C(0x7c6c52) : MAP.summer ? C(0x7a6a50) : C(0x4e4032), RUST = C(0x5a3a24);
  const shelter = (at, u, w, len = 3.2, R = 1.05) => {
    const [x, y, z] = at(u, w), g = new THREE.CylinderGeometry(R, R, len, 28, 1, true, Math.PI, Math.PI).rotateZ(-Math.PI / 2).toNonIndexed();
    g.translate(x, y - 0.35, z);
    const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const ang = Math.atan2(p.getY(i) - y + 0.35, p.getZ(i) - z), k = 0.8 + 0.2 * Math.round((Math.sin(ang * 28) + 1) / 2), rs = 0.35 * Math.max(0, Math.sin(p.getX(i) * 2.3 + ang * 3)); a.set([(IRON.r * (1 - rs) + RUST.r * rs) * k, (IRON.g * (1 - rs) + RUST.g * rs) * k, (IRON.b * (1 - rs) + RUST.b * rs) * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
    parts.push(g);
    for (const sd of [-1, 1]) {
      put(box(0.4, R * 0.95, R * 1.7), BAG, x + sd * (len / 2 + 0.15), y + R * 0.4 - 0.35, z);
      put(new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(len / 2 + 0.3, 0.6, 0.7), EARTH, x, y - 0.05, z + sd * (R + 0.15));
    }
    put(box(0.04, 0.8, 0.7), BLACK, x + len / 2 + 0.36, y + 0.4, z);
  };
  // a tarpaulin lean-to on two poles
  const leanTo = (at, u, w) => {
    const [x, y, z] = at(u, w);
    put(box(1.7, 0.02, 1.9), C(0x4a4636), x, y + 1.05, z, 0, 0, 0.45);
    for (const dz of [-0.85, 0.85]) put(new THREE.CylinderGeometry(0.035, 0.04, 0.75, 5), WOOD, x + 0.75, y + 0.37, z + dz);
  };
  const timberStack = (at, u, w) => {
    const [x, y, z] = at(u, w);
    for (let l = 0; l < 4; l++) for (let k = 0; k < 6; k++) put(box(2.6, 0.06, 0.22), WOOD, x + (rand() - 0.5) * 0.1, y + 0.03 + l * 0.065, z - 0.7 + k * 0.26, (rand() - 0.5) * 0.04);
    for (const dz of [-0.75, 0.75]) put(box(0.12, 0.1, 0.12), WOOD, x - 1.1, y + 0.3, z + dz);
  };
  const wireStore = (at, u, w) => {
    const [x, y, z] = at(u, w);
    for (let k = 0; k < 4; k++) put(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 10), RUST, x + k * 0.55, y + 0.24, z + (rand() - 0.5) * 0.2, 0, 0, Math.PI / 2);
    for (let k = 0; k < 8; k++) put(box(1.3, 0.025, 0.025), RUST, x + 0.9, y + 0.03 + (k % 3) * 0.03, z + 0.55 + k * 0.03, (rand() - 0.5) * 0.08);   // screw pickets
    for (let k = 0; k < 3; k++) put(new THREE.TorusGeometry(0.22, 0.04, 5, 14).rotateX(Math.PI / 2), BLACK, x - 0.8, y + 0.04 + k * 0.07, z + 1.1 + (rand() - 0.5) * 0.08);   // telephone cable
  };
  const spareWheel = (at, u, w, R = 0.67) => {
    const [x, y, z] = at(u, w);
    // (leaning back against the shelter)
    put(new THREE.TorusGeometry(R - 0.04, 0.045, 6, 28), WOOD, x, y + R * 0.95, z, 0, -0.25);
    put(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10), STEEL, x, y + R * 0.95, z, 0, Math.PI / 2 - 0.25);
    for (let k = 0; k < 6; k++) put(box(0.04, R * 1.8, 0.04), WOOD, x, y + R * 0.95, z, 0, -0.25, k * Math.PI / 6);
  };
  const handcart = (at, u, w) => {
    const [x, y, z] = at(u, w), yaw = 0.6;
    put(box(1.2, 0.06, 0.7), WOOD, x, y + 0.42, z, yaw);
    for (const sd of [-1, 1]) {
      put(box(1.2, 0.18, 0.04), WOOD, x - Math.sin(yaw) * sd * 0.35, y + 0.52, z - Math.cos(yaw) * sd * 0.35, yaw);
      put(new THREE.TorusGeometry(0.36, 0.03, 5, 18), STEEL, x - Math.sin(yaw) * sd * 0.42, y + 0.36, z - Math.cos(yaw) * sd * 0.42, yaw);
      put(box(0.9, 0.04, 0.04), WOOD, x + Math.cos(yaw) * 0.95 - Math.sin(yaw) * sd * 0.28, y + 0.36, z - Math.sin(yaw) * 0.95 - Math.cos(yaw) * sd * 0.28, yaw, 0, 0.35);
    }
  };
  const rubbish = (at, u, w) => {
    for (let k = 0; k < 7; k++) { const [x, y, z] = at(u + (rand() - 0.5) * 2.4, w + (rand() - 0.5) * 1.8); put(box(0.5 + rand() * 0.3, 0.05, 0.3), WOOD, x, y + 0.05 + rand() * 0.15, z, rand() * 3, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.6); }
    for (let k = 0; k < 9; k++) { const [x, y, z] = at(u + (rand() - 0.5) * 2.2, w + (rand() - 0.5) * 1.6); put(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 7), rand() < 0.5 ? TIN : STEEL, x, y + 0.05, z, 0, rand() < 0.5 ? Math.PI / 2 : 0); }
    put(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.25, 0.9), EARTH, ...at(u, w));
  };
  for (const [b, bat] of Object.entries(BATTERIES)) {
    const at = frame(bat.x, bat.z, 0);
    for (const [u, w] of REAR.shelters) shelter(at, u, w);
    leanTo(at, ...REAR.lean); spareWheel(at, ...REAR.wheel); timberStack(at, ...REAR.timber); wireStore(at, ...REAR.wire);
    for (let k = 0; k < 3; k++) { const [x, y, z] = at(REAR.bales[0] - 0.6 + k * 0.65, REAR.bales[1] + (rand() - 0.5) * 0.2); put(box(0.6, 0.3, 0.42), SACK, x, y + 0.15, z, (rand() - 0.5) * 0.3); }
    handcart(at, ...REAR.cart); rubbish(at, ...REAR.rubbish);
    // a tarpaulin over the command post's door (src/ops.js cpPost: the door at 0.9, 1.21 from its centre)
    const c = commandPost(b);
    put(box(1.5, 0.02, 1.3), C(0x4a4636), c.x + 0.9, c.y + 1.2, c.z + 1.75, 0, 0.32);
    for (const dx of [0.25, 1.55]) put(new THREE.CylinderGeometry(0.03, 0.035, 1.0, 5), WOOD, c.x + dx, c.y + 0.5, c.z + 2.35);
  }
  for (const l of latrines) latrine(l.x, l.z, l.yaw);

  const geo = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  scene.add(mesh);
  return mesh;
}

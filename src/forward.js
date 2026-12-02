// The ground between the guns and the front line: what the infantry kept there, and what was left of the
// country. Sources and assumptions: docs/wire-and-ruin-notes.md.
//   · a signboard at the entrance of each communication trench, where it leaves the lateral road: "signposts
//     should always be placed at the entrance to communication trenches" (NIOTW, p. 31). The names are
//     ASSUMED: London streets, as the British named many of theirs.
//   · a battalion headquarters in dug-outs in the road's bank by one of the entrances, its reserve near it
//     (the reserve "more usually of dugouts, often formed by improving the cover afforded by some natural
//     feature": NIOTW p. 20). Where, and its board, ASSUMED.
//   · a forward dump by another entrance: coils of barbed wire, screw pickets, knife-rests, sandbags, boxes
//     of small-arms ammunition, duckboards, water tins: the stores of the wiring parties and the trenches
//     (NIOTW pp. 32–33; the brigade workshop making up knife-rests and trench signboards, p. 47). Its place and quantities ASSUMED.
//   · old trenches of the earlier fighting, filled in and grown over, two low banks along a zig-zag with a
//     few broken stakes (ASSUMED: the line here had been held since 1914–15).
//   · a plough and a harrow left in the fields when the farmers went (ASSUMED).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { zBritish, zBritishSupport, zBritishReserve, commEndZ, nearTrench, OPEN } from './front.js';
import { nearRoad } from './roadplan.js';

const rng = (seed) => { let k = seed; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; };
const col = (r, g, b) => new THREE.Color(r, g, b);
const NAMES = ['CHEAPSIDE', 'BOND ST.', 'PICCADILLY', 'REGENT ST.', 'OXFORD ST.', 'HIGH HOLBORN', 'STRAND', 'FLEET ST.'];

export function buildForward(scene) {
  const group = new THREE.Group(); group.name = 'forward';
  if (OPEN || !MAP.commTrenchesB) return group;
  const rand = rng(1915);
  const parts = [];
  const add = (geo, c, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), k = 0.85 + rand() * 0.3;
    for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  const WOOD = col(0.06, 0.045, 0.03), BAGS = MAP.summer ? col(0.075, 0.066, 0.048) : col(0.06, 0.052, 0.04), IRON = col(0.02, 0.015, 0.012);
  const BOX = col(0.09, 0.075, 0.05), TIN = col(0.05, 0.06, 0.045), SPOIL = MAP.summer ? col(0.1, 0.1, 0.06) : col(0.085, 0.08, 0.06);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ---- signboards at the communication trenches' entrances ----
  const entrances = MAP.commTrenchesB.map((cx, i) => { const x = cx - 30, z = commEndZ(x); return { x, z, name: NAMES[i % NAMES.length] }; });
  for (const e of entrances) {
    // the trench's mouth at the road's edge (it comes in square, along −z: src/targets.js): its sides
    // built up with sandbags, timber steps down to the floor, 6 ft below (steps' make ASSUMED)
    const g0 = H(e.x, e.z);
    // (in courses of single bags, headers and stretchers, a little out of true)
    const bag = new THREE.BoxGeometry(0.5, 0.15, 0.27);
    for (const sd of [-1, 1]) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) {
      const z = e.z - 0.3 - k * 0.52 - (c % 2) * 0.26, x = e.x + sd * (1.0 + (c % 2) * 0.04);
      add(bag, BAGS, x, H(x, z) - 0.02 + c * 0.15 + 0.075, z, Math.PI / 2 + (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.08);
    }
    for (let k = 0; k < 4; k++) {
      const z = e.z - 0.35 - k * 0.55, topY = g0 - 0.4 - k * 0.38, floor = g0 - 1.95;
      add(box(0.95, topY - floor, 0.55), WOOD, e.x, (topY + floor) / 2, z);
    }
    const x = e.x + 1.9, z = e.z - 2.6, g = H(x, z);
    add(box(0.09, 1.9, 0.09), WOOD, x, g + 0.95, z, 0, (rand() - 0.5) * 0.08);
    group.add(board(e.name, x, g + 1.65, z + 0.06, 0.95));
  }

  // ---- the battalion headquarters: dug-outs in the bank by the entrance nearest the main road ----
  {
    const e = entrances.reduce((a, b) => (Math.abs(b.x + 1100) < Math.abs(a.x + 1100) ? b : a));
    const x0 = e.x + 10, z0 = e.z - 2;
    // a low bank of spoil and sandbags with two entrances framed in timber, steps going down
    add(box(14, 1.2, 4).translate(0, 0.6, 0), SPOIL, x0 + 5, H(x0 + 5, z0), z0, 0.02);
    for (const dx of [1.5, 8.5]) {
      const x = x0 + dx, g = H(x, z0 + 2);
      add(box(1.6, 1.4, 0.5), BAGS, x - 1.2, g + 0.7, z0 + 2.2);
      add(box(1.6, 1.4, 0.5), BAGS, x + 1.2, g + 0.7, z0 + 2.2);
      add(box(1.1, 0.12, 0.2), WOOD, x, g + 1.35, z0 + 2.1);            // the lintel
      for (const s of [-0.5, 0.5]) add(box(0.12, 1.4, 0.12), WOOD, x + s, g + 0.7, z0 + 2.1);
      add(box(0.95, 1.2, 0.05), col(0.008, 0.007, 0.006), x, g + 0.62, z0 + 2.05);   // the dark doorway
    }
    add(box(0.09, 1.9, 0.09), WOOD, x0 + 5, H(x0 + 5, z0 + 3) + 0.95, z0 + 3);
    group.add(board('BN. H.Q.', x0 + 5, H(x0 + 5, z0 + 3) + 1.65, z0 + 3.06, 0.75));
  }

  // ---- the forward dump by another entrance: the stores of the wiring parties and the trenches ----
  {
    const e = entrances[Math.min(entrances.length - 1, 3)], x0 = e.x - 14, z0 = e.z + 1;
    const coil = new THREE.TorusGeometry(0.28, 0.12, 6, 12);
    for (let i = 0; i < 14; i++) add(coil, IRON, x0 + (i % 7) * 0.62, H(x0, z0) + 0.13 + Math.floor(i / 7) * 0.24, z0 + (rand() - 0.5) * 0.1, Math.PI / 2 + (rand() - 0.5) * 0.2, Math.PI / 2);
    // bundles of screw pickets, 5 ft 10½ in (NIOTW fig. 24)
    for (let b = 0; b < 3; b++) for (let i = 0; i < 9; i++) add(box(0.03, 0.03, 1.8), IRON, x0 + 5.0 + (i % 3) * 0.05 + b * 0.5, H(x0, z0) + 0.04 + Math.floor(i / 3) * 0.045, z0 - 1.8 + (rand() - 0.5) * 0.04);
    // boxes of small-arms ammunition, sandbags in bales, duckboards stacked, petrol tins of water
    for (let i = 0; i < 12; i++) add(box(0.3, 0.2, 0.42), BOX, x0 + 1 + (i % 4) * 0.36, H(x0, z0) + 0.1 + Math.floor(i / 4) * 0.21, z0 - 3.4, (rand() - 0.5) * 0.06);
    for (let i = 0; i < 4; i++) add(box(0.7, 0.35, 0.5), BAGS, x0 + 3.2 + i * 0.75, H(x0, z0) + 0.17, z0 - 3.6);
    for (let i = 0; i < 6; i++) add(box(0.65, 0.08, 1.85), WOOD, x0 + 7.5, H(x0, z0) + 0.04 + i * 0.09, z0 - 3.5, (rand() - 0.5) * 0.08);
    for (let i = 0; i < 8; i++) add(box(0.24, 0.34, 0.17), TIN, x0 + 9 + (i % 4) * 0.27, H(x0, z0) + 0.17, z0 - 1.5 - Math.floor(i / 4) * 0.2);
    // two knife-rests ready to go up (NIOTW fig. 36)
    for (let k = 0; k < 2; k++) {
      const x = x0 + 11 + k * 0.9, z = z0 - 2.5, g = H(x, z);
      for (const u of [-0.9, 0.9]) for (const s of [-1, 1]) add(box(0.035, 0.95, 0.035), WOOD, x + s * 0.2, g + 0.38, z + u, 0, 0, s * 0.5);
      add(box(0.04, 0.04, 2.0), WOOD, x, g + 0.42, z);
    }
  }

  // ---- old trenches, filled in and grown over (ASSUMED) ----
  for (let n = 0; n < 6; n++) {
    let x = -2200 + n * 800 + (rand() - 0.5) * 300;
    const back = (zBritishSupport(x) - zBritish(x)) + 40 + rand() * (zBritishReserve(x) - zBritishSupport(x) - 60);
    let z = zBritish(x) + back;
    const pts = [];
    for (let i = 0; i < 14; i++) { pts.push([x, z]); x += 9 + rand() * 6; z += (i % 2 ? 4 : -4) + (rand() - 0.5) * 3; }
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), yaw = -Math.atan2(bz - az, bx - ax), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (const side of [-1, 1]) {
        const mx = (ax + bx) / 2 + nx * side * 1.1, mz = (az + bz) / 2 + nz * side * 1.1;
        if (nearTrench(mx, mz, 4) || nearRoad(mx, mz) < 1) continue;
        add(new THREE.CylinderGeometry(0.6, 0.6, L, 6, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.4, 1), SPOIL.clone().multiplyScalar(0.9 + rand() * 0.3), mx, H(mx, mz) - 0.02, mz, yaw);
      }
      if (rand() < 0.35) { const sx = ax + (rand() - 0.5) * 1.5, sz = az + (rand() - 0.5) * 1.5; add(box(0.06, 0.4 + rand() * 0.5, 0.06), WOOD, sx, H(sx, sz) + 0.2, sz, 0, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.6); }
    }
  }

  // ---- a plough and a harrow left in the fields (ASSUMED) ----
  {
    const spot = (z0) => { for (let k = 0; k < 40; k++) { const x = -1500 + rand() * 3000, z = zBritish(x) + z0 + rand() * 150; if (!nearTrench(x, z, 15) && nearRoad(x, z) > 10) return [x, z]; } return null; };
    const p = spot(560);
    if (p) {
      const [x, z] = p, g = H(x, z), yaw = rand() * 6;
      add(box(0.12, 0.12, 2.6), IRON, x, g + 0.5, z, yaw, 0.15);                                     // the beam
      for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12).rotateZ(Math.PI / 2), IRON, x + Math.cos(yaw) * s * 0.4, g + 0.35, z - Math.sin(yaw) * s * 0.4, yaw);
      add(box(0.5, 0.35, 0.05), IRON, x + Math.sin(yaw) * 1.1, g + 0.2, z + Math.cos(yaw) * 1.1, yaw + 0.6, 0.3);   // the mouldboard
      for (const s of [-1, 1]) add(box(0.05, 0.05, 1.1), WOOD, x + Math.sin(yaw) * 1.6 + Math.cos(yaw) * s * 0.3, g + 0.65, z + Math.cos(yaw) * 1.6 - Math.sin(yaw) * s * 0.3, yaw, -0.5);   // the handles
    }
    const h = spot(420);
    if (h) {
      const [x, z] = h, g = H(x, z), yaw = rand() * 6;
      for (let i = 0; i < 5; i++) add(box(1.8, 0.08, 0.08), IRON, x + Math.sin(yaw) * (i - 2) * 0.4, g + 0.15, z + Math.cos(yaw) * (i - 2) * 0.4, yaw, 0, 0.1);
      for (const s of [-1, 1]) add(box(0.08, 0.08, 1.8), IRON, x + Math.cos(yaw) * s * 0.85, g + 0.16, z - Math.sin(yaw) * s * 0.85, yaw);
    }
  }

  const mesh = new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'forward things';
  group.add(mesh);
  scene.add(group);
  return group;
}

// a painted board on a post (black on pale planks, as the boards of the time)
function board(text, x, y, z, w) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const k = c.getContext('2d');
  k.fillStyle = '#cfc6b0'; k.fillRect(0, 0, 512, 128);
  for (let n = 0; n < 60; n++) { k.fillStyle = `rgba(110,90,60,${Math.random() * 0.14})`; k.fillRect(0, Math.random() * 128, 512, 1 + Math.random() * 2); }
  k.fillStyle = '#17130d'; k.font = 'bold 66px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText(text, 256, 68, 480);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: 0.95 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, w / 4, 0.03), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), wood]);
  m.position.set(x, y, z); m.rotation.z = (Math.random() - 0.5) * 0.06; m.castShadow = true;
  return m;
}

// What is in the trenches, bay by bay, different in each line (built near the camera only, in 150 m pieces).
// Sources and what is ASSUMED: docs/trench-notes.md. In short:
//   · our front line: one or two loopholes in each bay, steel loophole plates "probably the best form"
//     (NIOTW pp. 29–30); periscopes, and "small pieces of mirror set up at an angle on the parados" (p. 30);
//     boxes of small-arms ammunition and bombs on the fire step; filled sandbags stacked behind the parados
//     for repairing gaps (p. 29); sump pits at intervals to one side, covered with planks, pumped out (p. 37);
//     a gas gong now and then (ASSUMED: a shell case hung on a frame)
//   · our support line: deep dugouts behind the parados, entered from the trench, each with two ways in
//     (pp. 30, 34); fewer loopholes; stores
//   · our reserve line: mostly dugouts (p. 20)
//   · theirs: deep dugouts ("Stollen"), about 50 yds apart in pairs of entrances (Wikipedia, Battle of the
//     Somme: deepened to 20–30 ft, about 50 yds apart, for 25 men each); their entrances heavily timbered, on
//     the trench's front side (ASSUMED); in the front line steel loophole shields (ASSUMED), many entrances
//     blown in where the bay is
// Water stands in the bottom of some bays on the wet map.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { CHAR } from './trenches.js';

const rng = (seed) => { let k = Math.abs(Math.floor(seed)) % 2147483646 + 1; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; };
const col = (r, g, b) => new THREE.Color(r, g, b);
const CHUNK = 150, NEAR = 380, DROP = 460, BAGS_NEAR = 170, BAGS_DROP = 230;
const WET = !MAP.summer && !MAP.dry;

// A sandbag, filled "only three-fourths full and well beaten" (NIOTW p. 28): a flattened pillow of hessian about
// 20 in. by 11 in. by 5 in. (ASSUMED), its ends pinched where it was tied and folded under.
function bagGeometry() {
  const L = 0.5, T = 0.13, D = 0.28;
  const g = new THREE.BoxGeometry(L, T, D, 6, 2, 3), P = g.attributes.position;
  for (let v = 0; v < P.count; v++) {
    const x = P.getX(v), y = P.getY(v), z = P.getZ(v), ex = Math.abs(x) / (L / 2), ez = Math.abs(z) / (D / 2);
    const pinch = 1 - 0.45 * Math.pow(ex, 4);
    P.setXYZ(v, x * (1 - 0.04 * ez), y * pinch * (1 - 0.35 * ez * ez) + (y > 0 ? 0.012 * (1 - ex * ex) : 0), z * (1 - 0.22 * Math.pow(ex, 4)));
  }
  g.computeVertexNormals();
  return g;
}
// hessian: a coarse weave, a seam along one side
function hessianTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#b9a98a'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) { g.fillStyle = `rgba(80,65,45,${0.18 + Math.random() * 0.12})`; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,45,30,${Math.random() * 0.25})`; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 16, 3 + Math.random() * 10, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(60,48,32,0.5)'; g.fillRect(0, 118, 128, 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildTrenchLife(scene, lines) {
  const group = new THREE.Group(); group.name = 'trench life';
  const api = { depth: null };
  scene.add(group);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1 });
  const water = new THREE.MeshStandardMaterial({ color: 0x101314, roughness: 0.25, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const chunks = [];
  for (const L of lines || []) {
    for (let x = L.x0; x < L.x1; x += CHUNK) {
      const cx = x + CHUNK / 2, cz = L.zf(cx);
      chunks.push({ L, x0: x, x1: Math.min(L.x1, x + CHUNK), c: new THREE.Vector3(cx, H(cx, cz), cz), obj: null });
    }
  }
  const STEEL = col(0.05, 0.05, 0.047), WOOD = col(0.06, 0.045, 0.03), BOX = col(0.085, 0.066, 0.042), SACK = col(0.11, 0.095, 0.065);
  const RIFLE = col(0.035, 0.026, 0.018), BRASS = col(0.2, 0.14, 0.06), BAGS = col(0.075, 0.066, 0.048), DARK = col(0.006, 0.006, 0.005), TIN = col(0.05, 0.06, 0.045);

  function build(ch) {
    const { L } = ch, { zf, s, kind } = L, parts = [], wet = [];
    const r = rng(ch.x0 * 13 + kind.length * 977 + s * 31);
    // a point in the trench's cross-section: o across (towards the enemy positive), h up from the ground there
    const at = (x, o) => { const z = zf(x) + s * o; return [x, H(x, z), z]; };
    const along = Math.atan2(zf(ch.x0 + 1) - zf(ch.x0 - 1), 2);   // (the trench's line)
    const add = (geo, c, x, o, h, yaw = 0, rx = 0, rz = 0) => {
      const [px, gy, pz] = at(x, o), g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.deleteAttribute('uv');
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(px, gy + h, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, -along + yaw, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
      const n = g.attributes.position.count, a = new Float32Array(n * 3), k = (0.85 + r() * 0.3) * 0.5;   // (dark: the sky lights them strongly)
      for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      parts.push(g);
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const FRONT = s;   // (the trench's front, towards its enemy, in the frame's z: rotating by s turns things to face it)
    const faceIn = s > 0 ? Math.PI : 0;   // (a thing on the front wall faces into the trench: away from the enemy)

    // pieces
    const loophole = (x) => {
      // a steel loophole plate set in the sandbag face, a little oblique, its flap shut or open
      const obl = (r() - 0.5) * 0.7;
      add(box(0.62, 0.46, 0.035), STEEL, x, 1.03, 0.2, faceIn + obl);
      add(box(0.09, 0.14, 0.04), DARK, x, 1.01, 0.2, faceIn + obl);
      if (r() < 0.6) add(box(0.5, 0.6, 0.02), SACK, x, 0.98, -0.25, faceIn + obl, 0.08);   // (the curtain on the firer's side)
    };
    const periscope = (x) => {
      add(box(0.06, 1.6, 0.1), WOOD, x, 0.93, -0.6, faceIn, -0.12);
      add(box(0.09, 0.32, 0.13), RIFLE, x, 0.98, 0.35, faceIn, -0.12);
    };
    const mirror = (x) => {
      const ph = 0.45 * ((CHAR[kind] || CHAR.front).pdoK);
      add(box(0.03, 0.6, 0.03), WOOD, x, -1.9, ph + 0.2, 0, 0.2);
      add(box(0.22, 0.16, 0.01), col(0.25, 0.27, 0.28), x, -1.85, ph + 0.5, faceIn + Math.PI, -0.5);
    };
    const ammo = (x, o = 0.72, h = -1.3) => { for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) add(box(0.42, 0.2, 0.3), BOX, x + k * 0.46, o, h + 0.1 + (r() < 0.3 ? 0.2 : 0), r() * 0.2); };
    const rifle = (x) => add(box(0.04, 1.12, 0.06), RIFLE, x, 0.82, -1.3 + 0.55, faceIn, -0.35, (r() - 0.5) * 0.2);
    const gong = (x) => {
      // a shell case hung from a frame on the trench floor, to beat as the gas alarm (ASSUMED)
      for (const d of [-0.3, 0.3]) add(box(0.05, 1.5, 0.05), WOOD, x + d, -0.6, -1.95 + 0.75);
      add(box(0.7, 0.05, 0.05), WOOD, x, -0.6, -0.45);
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 10), BRASS, x, -0.6, -0.72);
    };
    const sump = (x) => {
      for (let k = 0; k < 3; k++) add(box(0.9, 0.04, 0.24), WOOD, x + (k - 1) * 0.26, -0.15, -1.92, Math.PI / 2 + (r() - 0.5) * 0.1);
      if (WET) {
        add(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), STEEL, x + 0.55, -0.55, -1.4);
        add(box(0.04, 0.04, 0.55), STEEL, x + 0.55, -0.55, -0.84, 0, 0.4);
      }
    };
    const bagsBehind = (x) => { for (let k = 0; k < 8; k++) add(box(0.5, 0.15, 0.28), BAGS, x + (k % 4) * 0.52, -4.4, 0.08 + Math.floor(k / 4) * 0.15, (r() - 0.5) * 0.1); };
    const dugout = (x, german) => {
      // a doorway in the wall, framed in timber, dark within: ours behind the parados (in the back wall), theirs
      // into the front wall (ASSUMED), heavier timbered
      const o = german ? 0.98 : -0.98, yaw = german ? faceIn : faceIn + Math.PI, t = german ? 0.16 : 0.11;
      for (const d of [-0.5, 0.5]) add(box(t, 1.75, t), WOOD, x + d, o, -1.95 + 0.87, yaw);
      add(box(1.2, t, t + 0.04), WOOD, x, o, -0.15, yaw);
      add(box(0.9, 1.62, 0.02), DARK, x, o * 1.01, -1.95 + 0.81, yaw);
      if (!german && r() < 0.7) add(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 8).rotateZ(Math.PI / 2), SACK, x, o * 0.95, -0.32, yaw);   // (the gas blanket, rolled up: ASSUMED)
      if (german) for (let k = 0; k < 3; k++) add(box(0.9, 0.06, 0.25), WOOD, x, o * (1.02 + k * 0.03), -1.95 - 0.05 - k * 0.18, yaw);   // (the first steps going down)
    };
    const blownIn = (x) => {
      // a doorway smashed in: its frame down, earth over it
      add(box(1.2, 0.14, 0.14), WOOD, x, s > 0 ? 0.6 : -0.6, -1.7, 0.6, 0.3, 0.5);
      add(new THREE.SphereGeometry(0.9, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.9, 1), MAP.dry ? col(0.2, 0.17, 0.12) : col(0.13, 0.115, 0.09), x, s > 0 ? 0.6 : -0.6, -1.95);
    };
    const waterIn = (b) => {
      const [x0, g0, z0] = at(b.x0 + 0.5, 0), [x1, g1, z1] = at(b.x1 - 0.5, 0);
      const g = new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), 0.95).rotateX(-Math.PI / 2).rotateY(-along);
      g.translate((x0 + x1) / 2, Math.min(g0, g1) - 1.95 + 0.07, (z0 + z1) / 2);
      wet.push(g);
    };

    let n = 0;
    for (const b of L.bays) {
      if (b.x1 < ch.x0 || b.x0 >= ch.x1) continue;
      n++;
      const mid = (b.x0 + b.x1) / 2, len = b.x1 - b.x0;
      if (b.blown) { if (kind.startsWith('g') && r() < 0.5) blownIn(mid); continue; }
      if (kind === 'front' || kind === 'outpost') {
        loophole(b.x0 + len * 0.3); if (r() < 0.5) loophole(b.x0 + len * 0.72);
        if (r() < 0.35) periscope(b.x0 + len * (0.4 + r() * 0.3));
        if (r() < 0.25) mirror(b.x0 + len * r());
        if (r() < 0.7) ammo(b.x0 + 1 + r() * (len - 3));
        if (r() < 0.5) rifle(b.x0 + 0.5 + r() * (len - 1));
        if (r() < 0.16) gong(b.x0 + len * 0.5);
        if (r() < 0.33) sump(b.x0 + len * (0.2 + r() * 0.6));
        if (r() < 0.33) bagsBehind(b.x0 + r() * (len - 2));
      } else if (kind === 'support' || kind === 'reserve') {
        if (n % (kind === 'reserve' ? 1 : 2) === 0) dugout(b.x0 + len * (0.3 + r() * 0.4), false);
        if (kind === 'support' && r() < 0.5) loophole(b.x0 + len * 0.5);
        if (r() < 0.5) ammo(b.x0 + 1 + r() * (len - 3), -0.3, -1.95);
        if (r() < 0.3) for (let k = 0; k < 4; k++) add(box(0.24, 0.34, 0.17), TIN, b.x0 + 1 + k * 0.27, -0.7, -1.78);
        if (r() < 0.25) sump(b.x0 + len * (0.2 + r() * 0.6));
      } else if (kind.startsWith('g')) {
        // their dug-outs about every 50 yds, two entrances each (about every third bay, in pairs)
        if (n % 3 === 0 || n % 3 === 1) { if (n % 3 === 0 || r() < 0.9) dugout(b.x0 + len * 0.5, true); }
        if (kind === 'gfront') { if (r() < 0.6) loophole(b.x0 + len * 0.4); if (r() < 0.3) periscope(b.x0 + len * 0.7); }
        if (r() < 0.4) ammo(b.x0 + 1 + r() * (len - 3));
      } else {
        if (r() < 0.4) ammo(b.x0 + 1 + r() * (len - 3));
      }
      if (WET && r() < 0.4) waterIn(b);
    }
    const obj = new THREE.Group();
    if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts, false), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; if (api.depth) m.customDepthMaterial = api.depth; obj.add(m); }
    if (wet.length) { const w = new THREE.Mesh(mergeGeometries(wet, false), water); w.receiveShadow = true; w.matrixAutoUpdate = false; obj.add(w); }
    return obj;
  }

  // ---------------- the sandbags, one by one, close to ----------------
  // Laid in courses along each sandbagged face, alternate courses half a bag along, each course set back a
  // little (a batter) and a little out of true: on the inner face of the parapet above ground, down the front
  // wall of a sandbagged trench to the fire step, and on the faces of the traverses. Far off, the textured
  // faces stand for them.
  const bagGeo = bagGeometry(), bagMat = new THREE.MeshStandardMaterial({ map: hessianTexture(), roughness: 0.95, metalness: 0 });
  function buildBags(ch) {
    const { L } = ch, { zf, s, kind } = L, C = CHAR[kind] || CHAR.front, list = [];
    const r = rng(ch.x0 * 7 + kind.length * 131 + 5);
    const tone = () => { const k = 0.07 + r() * 0.035; return [k * 1.15, k, k * 0.72]; };
    // one course after another up a face: from a to b along the ground (xz), heights h0 to h1 above the ground,
    // n the face's outward normal (xz), set back by 'batter' per course into the face
    const face = (ax, az, bx, bz, h0, h1, nx, nz, batter = 0.02, fresh = 0) => {
      const len = Math.hypot(bx - ax, bz - az); if (len < 0.3) return;
      const tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(-tz, tx);
      let c = 0;
      for (let h = h0 + 0.065; h < h1; h += 0.13, c++) {
        const back = c * batter;
        for (let u = (c % 2) * 0.26 - 0.12; u < len - 0.2; u += 0.52) {
          const uu = Math.max(0.2, u + (r() - 0.5) * 0.03), x = ax + tx * uu - nx * back + nx * 0.14, z = az + tz * uu - nz * back + nz * 0.14;
          const col = fresh && r() < fresh ? [0.2, 0.18, 0.13] : tone();
          list.push({ x, y: H(x, z) + h + (r() - 0.5) * 0.015, z, yaw: yaw + (r() - 0.5) * 0.08, tilt: (r() - 0.5) * 0.05, col });
        }
      }
    };
    const bagged = C.parFace === 'bags';
    for (const b of L.bays) {
      if (b.x1 < ch.x0 || b.x0 >= ch.x1 || b.blown) continue;
      // (along the bay, in short straight lengths following the trench)
      for (let x = b.x0; x < b.x1 - 0.1; x += 2) {
        const xe = Math.min(b.x1, x + 2), o = (xx, oo) => zf(xx) + s * oo, inward = -s;
        if (bagged) face(x, o(x, 1.0), xe, o(xe, 1.0), 0, 0.5 * C.parK, 0, inward, 0.02, b.repaired ? 0.7 : 0);
        if (C.wallF === 0) face(x, o(x, 0.92), xe, o(xe, 0.92), -1.25, 0, 0, inward, 0.008);
      }
    }
    for (const t of L.traverses || []) {
      if (t.cx < ch.x0 || t.cx >= ch.x1) continue;
      const top = t.gy + t.h - H(t.cx, t.cz), hb = t.gy - H(t.cx, t.cz);
      // (the two faces towards the bays, and the face towards the trench stepping back round behind it)
      face(t.x0 + 0.05, t.z0, t.x0 + 0.05, t.z1, hb, top - 0.1, -1, 0, 0.028);
      face(t.x1 - 0.05, t.z1, t.x1 - 0.05, t.z0, hb, top - 0.1, 1, 0, 0.028);
      const zb = zf(t.cx) - s * 4.0, nz = Math.sign(zb - t.cz);
      face(t.x1, zb, t.x0, zb, hb, top - 0.1, 0, nz, 0.028);
    }
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(bagGeo, bagMat, list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    list.forEach((b, i) => { e.set(b.tilt, b.yaw, (r() - 0.5) * 0.05, 'YXZ'); im.setMatrixAt(i, m4.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e), one)); im.setColorAt(i, c.setRGB(...b.col)); });
    im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); if (api.depth) im.customDepthMaterial = api.depth;
    return im;
  }

  let frame = 0;
  const update = (cam) => {
    if (frame++ % 7) return;
    let budget = 2;
    for (const ch of chunks.map((c) => [c.c.distanceTo(cam), c]).sort((a, b) => a[0] - b[0])) {
      const [d, c] = ch;
      if (d < NEAR && !c.obj && budget-- > 0) { c.obj = build(c); group.add(c.obj); }
      else if (d > DROP && c.obj) { group.remove(c.obj); c.obj.traverse((o) => o.geometry && o.geometry.dispose()); c.obj = null; }
      if (d < BAGS_NEAR && c.bags === undefined && budget-- > 0) { c.bags = buildBags(c); if (c.bags) group.add(c.bags); }
      else if (d > BAGS_DROP && c.bags !== undefined) { if (c.bags) { group.remove(c.bags); c.bags.dispose(); } c.bags = undefined; }
    }
  };
  // (depth: a material for the shadows they cast, set from outside: craters.cutDepth, src/main.js)
  Object.assign(api, { group, update, chunks, materials: [mat, water, bagMat] });
  return api;
}

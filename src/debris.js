// The litter of the shelled ground, close round the camera: clods and lumps of earth thrown up by the
// shells, lumps of chalk in chalk country, splintered timber from revetments and duckboards, old wooden
// stakes from wire long since cut, and scraps of iron (shell fragments, tins). The ground's shader gives the
// churned colour and the hollows; this gives it the broken surface that a shader cannot, seen from a man's
// height. Within about 170 m of the camera (the small clods within 34 m), placed afresh as it moves, the
// same way each time.
//
// What lay about in no man's land is from the photographs of 1916 (the Somme, Arras): the proportions and
// sizes here are the demonstration's own.
import * as THREE from 'three';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { zBritish, zGerman, SHELLED_Z0, SHELLED_Z1, FRONT_X0, FRONT_X1, worksMask, ruinAt, nearTrench } from './front.js';

// two layers: close round the camera, small clods densely; and out to R, the bigger pieces more sparsely
const R = 170, CELL = 3.0, RC = 34, CELLC = 0.7;   // the radius covered, and the cell each item may stand in
const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// how churned the ground is (as the ground's shader has it, src/front.js shelling): 1 in no man's land
export function churnAt(x, z) {
  const xin = smooth(FRONT_X0 - 60, FRONT_X0, x) * (1 - smooth(FRONT_X1, FRONT_X1 + 60, x)) * worksMask(x, z);
  const band = smooth(SHELLED_Z0 - 40, SHELLED_Z0, z) * (1 - smooth(SHELLED_Z1, SHELLED_Z1 + 40, z)) * xin;
  const zb = zBritish(x), zg = zGerman(x);
  const nml = smooth(zg - 30, zg + 10, z) * (1 - smooth(zb - 10, zb + 30, z));
  return Math.max(band * (0.45 + 0.55 * nml), ruinAt(x, z) * 0.22);
}

export function buildDebris(scene, { holes = () => [] } = {}) {
  const chalk = !MAP.dry;
  // (no shadows received: on pieces this small the shadow map only speckles them)
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const mk = (geo, color, cap, m = mat) => {
    const im = new THREE.InstancedMesh(geo, m.clone(), cap);
    im.material.color.set(color);
    im.count = 0; im.receiveShadow = false; im.castShadow = false; im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    scene.add(im);
    return im;
  };
  // a lump of earth: a rounded, knobbly stone shape, flattened (several kinds, so no two piles look alike)
  const lump = (seed, flat) => {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = 0.72 + 0.45 * hash(Math.round(v.x * 50), Math.round(v.y * 50) + seed * 31, Math.round(v.z * 50));
      p.setXYZ(i, v.x * k, v.y * k * flat, v.z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const sets = {
    clod: mk(lump(1, 0.62), MAP.dry ? 0x7d654b : 0x4e3d2d, 14000),
    clod2: mk(lump(2, 0.5), MAP.dry ? 0x735c44 : 0x463628, 6000),
    chalk: mk(lump(3, 0.7), MAP.dry ? 0x8c8270 : 0x878175, 5000),
    timber: mk(new THREE.BoxGeometry(1, 1, 1), 0x4a3a2a, 700),
    stake: mk(new THREE.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0), 0x3b3024, 450),
    iron: mk(new THREE.TetrahedronGeometry(1, 0), 0x3a3530, 1400, new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.4 })),
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const put = (set, x, y, z, rx, ry, rz, sx, sy, sz, tint) => {
    const im = sets[set]; if (im.count >= im.instanceMatrix.count) return;
    q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); m4.compose(p.set(x, y, z), q, s.set(sx, sy, sz));
    im.setMatrixAt(im.count, m4); im.setColorAt(im.count, c.setScalar(tint)); im.count++;
  };
  let at = null;
  const update = (cam) => {
    if (at && Math.hypot(cam.x - at.x, cam.z - at.z) < 6 && Math.abs(cam.y - at.y) < 30) return;
    at = { x: cam.x, y: cam.y, z: cam.z };
    for (const im of Object.values(sets)) im.count = 0;
    const done = () => { for (const im of Object.values(sets)) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } };
    // (high above the ground, a man's-height litter is lost: nothing is placed)
    const hAbove = cam.y - H(cam.x, cam.z);
    if (hAbove > 90) return done();
    let any = false;
    for (let a = 0; a < 6.28 && !any; a += 0.785) for (const rr of [0, 60, 140]) if (churnAt(cam.x + Math.cos(a) * rr, cam.z + Math.sin(a) * rr) > 0.02) any = true;
    if (!any) return done();
    const near = holes().filter((h) => Math.hypot(h.x - cam.x, h.z - cam.z) < R + 12);
    const inHole = (x, z) => near.some((h) => Math.abs(h.x - x) < h.r * 1.7 && Math.hypot(h.x - x, h.z - z) < h.r * 1.7);
    // the close layer: small clods and chalk, two to five together, thick on the ground
    if (hAbove < 30) {
      const i0 = Math.floor((cam.x - RC) / CELLC), i1 = Math.floor((cam.x + RC) / CELLC), j0 = Math.floor((cam.z - RC) / CELLC), j1 = Math.floor((cam.z + RC) / CELLC);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const cx = (i + 0.5) * CELLC, cz = (j + 0.5) * CELLC, d = Math.hypot(cx - cam.x, cz - cam.z);
        if (d > RC) continue;
        const ch = churnAt(cx, cz);
        if (ch < 0.03 || hash(i, j, 1) > ch * 1.25 * (1 - smooth(RC * 0.6, RC, d) * 0.8)) continue;
        if (nearTrench(cx, cz, 3.2)) continue;
        const x = cx + (hash(i, j, 2) - 0.5) * CELLC, z = cz + (hash(i, j, 3) - 0.5) * CELLC;
        if (inHole(x, z)) continue;
        const y = H(x, z), n = 2 + Math.floor(hash(i, j, 7) * 4);
        for (let k = 0; k < n; k++) {
          const a = hash(i, j, 20 + k) * 6.283, rr = hash(i, j, 30 + k) * 0.45, sz = 0.025 + Math.pow(hash(i, j, 40 + k), 3) * 0.13;
          const set = chalk && hash(i, j, 50 + k) < 0.18 ? 'chalk' : hash(i, j, 55 + k) < 0.35 ? 'clod2' : 'clod';
          put(set, x + Math.cos(a) * rr, y - sz * 0.25, z + Math.sin(a) * rr, (hash(i, j, 60 + k) - 0.5) * 0.7, a, (hash(i, j, 70 + k) - 0.5) * 0.7, sz * (1 + hash(i, j, 75 + k) * 0.5), sz, sz, 0.65 + 0.5 * hash(i, j, 80 + k));
        }
      }
    }
    // the far layer: bigger clods and lumps of chalk, timber, stakes and iron, out to R
    const i0 = Math.floor((cam.x - R) / CELL), i1 = Math.floor((cam.x + R) / CELL), j0 = Math.floor((cam.z - R) / CELL), j1 = Math.floor((cam.z + R) / CELL);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL, d = Math.hypot(cx - cam.x, cz - cam.z);
      if (d > R) continue;
      const ch = churnAt(cx, cz);
      if (ch < 0.03 || hash(i, j, 101) > ch * (1 - smooth(R * 0.7, R, d) * 0.9)) continue;
      if (nearTrench(cx, cz, 3.5)) continue;
      const x = cx + (hash(i, j, 102) - 0.5) * CELL, z = cz + (hash(i, j, 103) - 0.5) * CELL;
      if (inHole(x, z)) continue;
      const y = H(x, z), ry = hash(i, j, 104) * 6.283, kind = hash(i, j, 105), tint = 0.75 + 0.45 * hash(i, j, 106);
      // a clump of big clods (and in chalk country, chalk)
      const n = 1 + Math.floor(hash(i, j, 107) * 4);
      for (let k = 0; k < n; k++) {
        const a = hash(i, j, 120 + k) * 6.283, rr = hash(i, j, 130 + k) * 1.1, sz = 0.08 + Math.pow(hash(i, j, 140 + k), 2) * 0.26;
        const set = chalk && hash(i, j, 150 + k) < 0.22 ? 'chalk' : hash(i, j, 155 + k) < 0.4 ? 'clod2' : 'clod';
        put(set, x + Math.cos(a) * rr, y - sz * 0.3, z + Math.sin(a) * rr, (hash(i, j, 160 + k) - 0.5) * 0.6, a, (hash(i, j, 170 + k) - 0.5) * 0.6, sz * (1 + hash(i, j, 175 + k) * 0.6), sz, sz, 0.7 + 0.45 * hash(i, j, 180 + k));
      }
      if (kind < 0.05 * ch + 0.006) {
        // splintered timber from revetments and duckboards, lying, a little sunk
        const L = 0.6 + hash(i, j, 108) * 1.6;
        put('timber', x, y + 0.02, z, (hash(i, j, 109) - 0.5) * 0.25, ry, (hash(i, j, 110) - 0.5) * 0.15, 0.09 + hash(i, j, 111) * 0.08, 0.05, L, tint * 0.9);
      } else if (kind < 0.075 * ch + 0.009) {
        // an old wooden stake, from wire long since cut, leaning
        put('stake', x, y - 0.1, z, (hash(i, j, 112) - 0.5) * 0.7, ry, (hash(i, j, 113) - 0.5) * 0.7, 0.06, 0.5 + hash(i, j, 114) * 0.9, 0.06, tint);
      } else if (kind < 0.18 * ch + 0.015) {
        // scraps of iron: shell fragments, tins, a piece of corrugated sheet
        const sz = 0.04 + hash(i, j, 115) * 0.12;
        put('iron', x, y + sz * 0.15, z, (hash(i, j, 116) - 0.5) * 1.2, ry, (hash(i, j, 117) - 0.5) * 1.2, sz * 1.6, sz * 0.45, sz, 0.7 + 0.5 * hash(i, j, 118));
      }
    }
    done();
  };
  return { update, sets };
}

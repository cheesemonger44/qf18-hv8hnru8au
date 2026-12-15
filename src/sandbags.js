// The sandbag walls of the gun pits, bag by bag, as the photographs of battery positions show them after some
// weeks in use: not a clean wall of bricks but bags of every shape, filled "only three-fourths full and well
// beaten" (NIOTW p. 28) and settled since into each other, the courses wavering and sagging where the earth
// under them gave, the upper ones leaning; the top course broken, a bag or two pushed askew or gone; bags
// rotted or burst by splinters, their earth run out in a fan at the foot, and here and there new ones,
// paler, where the wall was patched; the hessian stained with the soil of the place (chalk on the downs,
// clay at Verdun) and darkest low down where the mud splashed; grass growing out of the earth behind them and
// at the foot where no one treads. "Sandbags do not stand the weather so well" as hurdles (NIOTW p. 28);
// "Nature has already begun to change those heaps to her own colours" (Masefield, The Old Front Line, 1917).
// Laid in courses of stretchers and headers by turns, as revetting was done (general practice; the share of
// each, the sizes, how much each wall has settled, the bursts and patches are ASSUMED). docs/ground-notes.md.
//
// A wall is laid along a line on the ground (the inner face of an earthwork, or the middle of a free-standing
// wall); each battery's bags are drawn as instances of three bags (plump, slumped, burst) and shown within
// 240 m of the camera, beyond which the earthworks' textured faces stand for them.
import * as THREE from 'three';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { mulberry } from './util.js';

const L = 0.5, T = 0.13, D = 0.28;   // a filled bag, about 20 × 5 × 11 in. (as src/trenchlife.js)
const FAR = 240;
// the soil the bags are stained with (linear colours: Verdun's clay, the dust of the dry hills, the chalk of
// the summer farmland, the downs' chalky mud in spring), the hessian's own, and the grass
const SOIL = MAP.id === 'verdun' ? [0.2, 0.12, 0.065] : MAP.dry ? [0.36, 0.28, 0.18] : MAP.summer ? [0.3, 0.28, 0.24] : [0.16, 0.145, 0.12];
const HESSIAN = [0.34, 0.28, 0.19];
const GRASS = MAP.dry ? [0.24, 0.19, 0.09] : MAP.summer ? [0.1, 0.12, 0.04] : [0.06, 0.1, 0.03];

// a bag lying along x: a flattened pillow, its ends pinched where it was tied and folded under; slumped: lower,
// spread at the foot, sagging in the middle and one end drooping; burst: slumped, one end emptied flat
function bagGeometry(kind) {
  const g = new THREE.BoxGeometry(L, T, D, 5, 1, 3), P = g.attributes.position;
  for (let v = 0; v < P.count; v++) {
    const x = P.getX(v), y = P.getY(v), z = P.getZ(v), ex = Math.abs(x) / (L / 2), ez = Math.abs(z) / (D / 2), top = y > 0;
    const pinch = 1 - 0.45 * ex ** 4;
    let yy = y * pinch * (1 - 0.35 * ez * ez) + (top ? 0.012 * (1 - ex * ex) : 0), xx = x * (1 - 0.04 * ez), zz = z * (1 - 0.22 * ex ** 4);
    if (kind > 0) {
      yy = yy * 0.78 - (top ? 0.016 * (1 - ex * ex) * (1 - ez * ez) : 0) - (top && x > 0 ? 0.022 * ex * ex : 0) - 0.012;
      zz *= top ? 1.04 : 1.12;
    }
    if (kind === 2 && x > 0.04) { const k = Math.min(1, (x - 0.04) / 0.12); if (top) yy = yy * (1 - 0.65 * k) - 0.025 * k; zz *= 1 + 0.12 * k; xx += 0.03 * k; }
    P.setXYZ(v, xx, yy, zz);
  }
  g.computeVertexNormals();
  return g;
}
// hessian: a coarse weave, a seam, stains
function hessianTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = mulberry(77);
  g.fillStyle = '#c2b496'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) { g.fillStyle = `rgba(80,65,45,${0.16 + r() * 0.14})`; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '60,46,30' : '150,140,120'},${r() * 0.22})`; g.beginPath(); g.ellipse(r() * 128, r() * 128, 4 + r() * 18, 3 + r() * 10, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(60,48,32,0.5)'; g.fillRect(0, 118, 128, 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// a tuft of grass: a few blades leaning out from a point (instanced, coloured each its own)
function tuftGeometry() {
  const pos = [], r = mulberry(5);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, lean = 0.15 + r() * 0.5, h = 0.6 + r() * 0.5, w = 0.035, tx = Math.cos(a) * lean * h, tz = Math.sin(a) * lean * h;
    const cx = -Math.sin(a) * w, cz = Math.cos(a) * w;
    pos.push(-cx, 0, -cz, cx, 0, cz, tx, h, tz);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
let SHARED = null;
const shared = () => SHARED || (SHARED = {
  geos: [0, 1, 2].map(bagGeometry),
  mat: new THREE.MeshStandardMaterial({ map: hessianTexture(), roughness: 1, metalness: 0 }),
  spill: (() => { const g = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), P = g.attributes.position;   // (a lumpy heap)
    const hash = (x, z, k) => { const h = Math.sin(Math.round(x * 50) * 12.99 + Math.round(z * 50) * 78.23 + k) * 43758.55; return h - Math.floor(h); };
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), k = 0.75 + 0.5 * hash(x, z, 1); P.setXYZ(i, x * k, P.getY(i) * (0.6 + 0.8 * hash(x, z, 2)), z * k); }
    g.computeVertexNormals(); return g; })(),
  spillMat: new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }),
  tuft: tuftGeometry(),
  tuftMat: new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
});

// a battery's bags: wall() lays them, tuft() plants grass, finish(parent) makes the meshes
export function bagLayer(seed) {
  const r = mulberry(seed), bags = [[], [], []], spills = [], tufts = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const tone = (up, fresh) => {
    if (fresh) { const k = 1.05 + r() * 0.2; return [0.44 * k, 0.37 * k, 0.24 * k]; }
    // weathered greyer, some rotting dark, stained with the soil (most low down, where the mud splashed)
    const k = 0.7 + r() * 0.45, st = Math.min(1, 0.2 + 0.55 * (1 - up) + r() * 0.35), rot = r() < 0.2 ? 0.7 : 1, grey = r() * 0.5;
    return [0, 1, 2].map((i) => ((HESSIAN[i] * (1 - grey) + 0.25 * grey) * (1 - st) + SOIL[i] * st) * k * rot);
  };
  const put = (kind, x, y, z, yaw, pitch, roll, sx, sy, sz, col) => {
    e.set(pitch, yaw, roll, 'YXZ');
    bags[kind].push({ m: m4.compose(v.set(x, y, z), q.setFromEuler(e), s.set(sx, sy, sz)).clone(), c: col });
  };
  const spillAt = (x, z, rad, yaw) => { const k = 0.3 + r() * 0.15; spills.push({ m: m4.compose(v.set(x, H(x, z) - 0.015, z), q.setFromEuler(e.set(0, yaw + (r() - 0.5) * 0.6, 0)), s.set(rad, 0.05 + rad * 0.15, rad * (0.45 + r() * 0.3))).clone(), c: SOIL.map((x, i) => x * k * [1.15, 0.95, 0.7][i]) }); };
  const api = {
    // pts: [[x, z]...] along the ground; inside: [x, z], a point on the side the face looks to; h: its height.
    // o.free: a free-standing wall, two bags thick, centred on the line; o.batter: how far each course is set
    // back; o.gaps: [[x, z, r, h]], recesses left in the wall below h; o.grass: the share of the foot grown over
    wall(pts, inside, h, o = {}) {
      const segs = []; let total = 0;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < 1e-3) continue;
        const tx = (bx - ax) / len, tz = (bz - az) / len, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        const sg = Math.sign(-tz * (inside[0] - mx) + tx * (inside[1] - mz)) || 1;
        segs.push({ ax, az, tx, tz, nx: -tz * sg, nz: tx * sg, s0: total, len }); total += len;
      }
      const at = (d) => { let sg = segs[0]; for (const g of segs) if (d >= g.s0) sg = g; const t = d - sg.s0; return { x: sg.ax + sg.tx * t, z: sg.az + sg.tz * t, ...sg }; };
      const nC = Math.max(1, Math.round(h / 0.118)), batter = o.batter ?? 0.03, ph = [0, 1, 2, 3].map(() => r() * 100);
      // the wall's settlement: low waves along it, more the higher the course
      const sink = (d) => 0.035 * Math.sin(d / 2.1 + ph[0]) + 0.02 * Math.sin(d / 0.83 + ph[1]);
      const bulge = (d) => 0.03 * Math.sin(d / 2.7 + ph[2]) + 0.015 * Math.sin(d / 1.1 + ph[3]);
      for (let c = 0; c < nC; c++) {
        const header = c % 2 === 1, step = header ? 0.29 : 0.5, up = c / Math.max(1, nC - 1), topC = c === nC - 1;
        for (let d = (header ? 0.16 : 0.27) + r() * 0.08; d < total - 0.14; d += step * (0.94 + r() * 0.14)) {
          if (topC && r() < 0.16) continue;                                   // (gone from the top)
          const g = at(d), y0 = c * 0.118, slope = (sink(d + 0.2) - sink(d - 0.2)) / 0.4 * up;
          if (o.gaps && o.gaps.some(([x, z, rr, hh]) => y0 > 0.05 && y0 < hh && Math.hypot(g.x - x, g.z - z) < rr)) continue;   // (a recess)
          const kind = r() < 0.06 ? 2 : r() < 0.25 + 0.25 * (1 - up) ? 1 : 0, fresh = r() < 0.08;
          const sx = 0.86 + r() * 0.24, sy = (kind ? 0.9 : 0.82) + r() * 0.3, sz = 0.88 + r() * 0.22, col = tone(up, fresh);
          const y = y0 + sink(d) * up - 0.03 * up * up + (r() - 0.5) * 0.02;
          const set = c * batter + Math.max(-0.02, bulge(d) * up) + (r() - 0.5) * 0.03;
          const pitch = (r() - 0.5) * 0.12 - 0.08 * up * Math.sign(bulge(d)), roll = Math.atan(slope) + (r() - 0.5) * 0.1;
          const lay = (off, yaw0) => {
            let x = g.x - g.nx * off, z = g.z - g.nz * off, yy = H(x, z) + y + T * sy * 0.45, yaw = yaw0 + (r() - 0.5) * 0.16;
            if (topC && r() < 0.22) { yaw += (r() - 0.5) * 1.3; yy += 0.03; x -= g.nx * 0.1; z -= g.nz * 0.1; }   // (pushed askew)
            put(kind, x, yy, z, yaw, pitch, roll, sx, sy, sz, col);
            if (kind === 2 && c < 3) spillAt(x + g.nx * 0.3, z + g.nz * 0.3, 0.22 + r() * 0.2, yaw0);       // (its earth run out)
          };
          const along = Math.atan2(-g.tz, g.tx);
          if (o.free) {
            if (header) lay(set * 0.3, along + Math.PI / 2);
            else { lay(-D * 0.5 + set * 0.3, along); if (r() < 0.93) lay(D * 0.5 + set * 0.3 + 0.01, along); }
          } else lay((header ? L * sx : D * sz) / 2 - 0.02 + set, header ? along + Math.PI / 2 : along);
        }
      }
      // earth crumbled from the wall at its foot, and grass at the foot where no one treads
      for (let d = r() * 1.5; d < total; d += 1.2 + r() * 1.8) {
        const g = at(d), off = (o.free ? -0.32 : -0.05) - r() * 0.1;
        if (r() < 0.6) spillAt(g.x - g.nx * off, g.z - g.nz * off, 0.16 + r() * 0.2, Math.atan2(-g.tz, g.tx));
        if (r() < (o.grass ?? 0.5)) api.tuft(g.x + g.nx * 0.12 + (r() - 0.5) * 0.3, g.z + g.nz * 0.12, 0.12 + r() * 0.12);
        if (o.free && r() < 0.6) api.tuft(g.x - g.nx * 0.45, g.z - g.nz * 0.45, 0.15 + r() * 0.15);
      }
      return api;
    },
    tuft(x, z, size, y = null) {
      const k = 0.7 + r() * 0.5, dry = r() * 0.4;
      tufts.push({ m: m4.compose(v.set(x, y ?? H(x, z), z), q.setFromEuler(e.set(0, r() * 6.28, 0)), s.set(size * (0.8 + r() * 0.5), size, size * (0.8 + r() * 0.5))).clone(),
        c: GRASS.map((g, i) => (g * (1 - dry) + [0.24, 0.2, 0.1][i] * dry) * k) });
      return api;
    },
    random: r,
    // the meshes, in a LOD at the middle of the battery (empty beyond FAR)
    finish(parent) {
      const S = shared(), all = [], c = new THREE.Color();
      const mk = (geo, mat, list, cast) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((b, i) => { im.setMatrixAt(i, b.m); if (b.c) im.setColorAt(i, c.setRGB(...b.c)); });
        im.castShadow = cast; im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere();
        all.push(im);
      };
      bags.forEach((list, k) => mk(S.geos[k], S.mat, list, true));
      mk(S.spill, S.spillMat, spills, false);
      mk(S.tuft, S.tuftMat, tufts, false);
      if (!all.length) return null;
      const box = new THREE.Box3(); for (const im of all) { im.computeBoundingBox(); box.union(im.boundingBox); }
      const mid = box.getCenter(new THREE.Vector3()), lod = new THREE.LOD(), near = new THREE.Group();
      near.position.copy(mid).negate(); near.add(...all);
      lod.position.copy(mid); lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), FAR);
      lod.name = 'sandbags';
      parent.add(lod);
      return lod;
    },
  };
  return api;
}

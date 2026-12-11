// Shell damage to the trenches as the session goes on. H.E. only: shrapnel "made no impression on trenches
// and other earthworks", and gas does none. An H.E. shell bursting on or beside a trench knocks the parapet,
// parados and traverses down round it (the earth built up lowered, so its crater shows), blows earth into the
// trench nearly to the top, breaks the revetment and throws sandbags about, as in the bays blown in before
// the session (src/trenches.js). How far round, by the shell: the 18-pr's small filling a gap of a couple of
// metres, the 6-in's twice that (ASSUMED). Sources and what is ASSUMED: docs/trench-notes.md.
import * as THREE from 'three';
import { H } from './ground.js';
import { mergeAll, dcol, earthLump, DEBRIS } from './trenches.js';
import { soilAt } from './soil.js';
import { sstep } from './util.js';

const SLOTS = 128, SV = 2100, SI = 2300;   // (the debris of the last 128 hits, each in its own block of one mesh)
const SEG = 10, CELL = 4;
const CHALK = new THREE.Color(0.25, 0.24, 0.21);

// works: the trench group (src/trenches.js), with its centre lines (userData.paths) and the meshes of earth
// built up above the ground (userData.above). Returns damage(pos, size, crater) → whether it hit a trench;
// size: the burst's (1 the 18-pr's, 2 the 6-in's); crater: the one it made ({ x, z, r, d }: craters.last), if any.
export function buildTrenchDamage(scene, works) {
  const paths = works.userData.paths, above = works.children.filter((m) => m.userData.above);
  // the centre lines' segments, by 10 m cell
  const segs = new Map(), key = (gx, gz) => (gx + 32768) * 65536 + gz + 32768;
  paths.forEach((L, li) => {
    for (let i = 0; i + 1 < L.pts.length; i++) {
      const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1];
      for (let gx = Math.floor(Math.min(ax, bx) / SEG); gx <= Math.floor(Math.max(ax, bx) / SEG); gx++) for (let gz = Math.floor(Math.min(az, bz) / SEG); gz <= Math.floor(Math.max(az, bz) / SEG); gz++) {
        const k = key(gx, gz); (segs.get(k) || segs.set(k, []).get(k)).push(li, i);
      }
    }
  });
  // the nearest point of any trench to (x, z) within maxD: its line, the point, the way along and across
  // (across: towards the enemy for a fire trench), and how far across from it (x, z) is
  const nearest = (x, z, maxD, skip = []) => {
    let best = null;
    const r = Math.ceil(maxD / SEG), cx = Math.floor(x / SEG), cz = Math.floor(z / SEG);
    for (let gx = cx - r; gx <= cx + r; gx++) for (let gz = cz - r; gz <= cz + r; gz++) {
      const list = segs.get(key(gx, gz)); if (!list) continue;
      for (let j = 0; j < list.length; j += 2) {
        const L = paths[list[j]]; if (skip.includes(L)) continue;
        const [ax, az] = L.pts[list[j + 1]], [bx, bz] = L.pts[list[j + 1] + 1];
        const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (d < maxD && (!best || d < best.dist)) {
          const len = Math.sqrt(len2), tx = dx / len, tz = dz / len;
          let nx = -tz, nz = tx; if (L.s && nz * L.s < 0) { nx = -nx; nz = -nz; }
          best = { L, px, pz, tx, tz, nx, nz, dist: d, across: (x - px) * nx + (z - pz) * nz };
        }
      }
    }
    return best;
  };

  // the earth built up: its vertices by 4 m cell (made the first time a trench is hit)
  let cells = null;
  const indexVerts = () => {
    cells = above.map((m) => {
      const A = m.geometry.attributes.position.array, M = new Map();
      for (let v = 0, n = A.length / 3; v < n; v++) { const k = key(Math.floor(A[v * 3] / CELL), Math.floor(A[v * 3 + 2] / CELL)); (M.get(k) || M.set(k, []).get(k)).push(v); }
      return M;
    });
  };
  // (indexed while the page is idle, not on the first hit)
  if (window.requestIdleCallback) requestIdleCallback(() => { if (!cells) indexVerts(); }, { timeout: 8000 });
  // knocked down round (x, z): lowered to a sixth of its height or less within about half R, less out to R;
  // flat inside the crater's hole (radius hole), where the crater cuts it away (craters.cutMaterial, src/main.js)
  const knockDown = (x, z, R, hole) => {
    if (!cells) indexVerts();
    const r = Math.ceil(R * 1.15 / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    above.forEach((m, mi) => {
      const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, A = P.array, B = N.array, touched = [];
      for (let gx = cx - r; gx <= cx + r; gx++) for (let gz = cz - r; gz <= cz + r; gz++) {
        const list = cells[mi].get(key(gx, gz)); if (!list) continue;
        for (const v of list) {
          const vx = A[v * 3], vz = A[v * 3 + 2], dist = Math.hypot(vx - x, vz - z), t = sstep(R * 1.15, R * 0.45, dist);
          if (t <= 0) continue;
          const g = H(vx, vz), h = A[v * 3 + 1] - g;
          if (h < 0.03) continue;
          A[v * 3 + 1] = dist < hole ? g - 0.02 : g + h * (1 - 0.85 * t) - 0.04 * t;
          const k = 1 - 0.6 * t, ny = B[v * 3 + 1] * k + 0.6 * t, l = Math.hypot(B[v * 3] * k, ny, B[v * 3 + 2] * k) || 1;
          B[v * 3] *= k / l; B[v * 3 + 1] = ny / l; B[v * 3 + 2] *= k / l;
          touched.push(v);
        }
      }
      if (!touched.length) return;
      // (uploaded in runs of nearby vertices, not the whole mesh)
      touched.sort((a, b) => a - b);
      for (let i = 0; i < touched.length;) {
        let j = i; while (j + 1 < touched.length && touched[j + 1] - touched[j] < 64) j++;
        for (const at of [P, N]) at.addUpdateRange(touched[i] * 3, (touched[j] - touched[i] + 1) * 3);
        i = j + 1;
      }
      P.needsUpdate = N.needsUpdate = true;
    });
  };

  // the debris: one mesh, a block of it to each hit, the oldest block used again once all are
  const geo = new THREE.BufferGeometry();
  const attr = (n) => new THREE.BufferAttribute(new Float32Array(SLOTS * SV * n), n).setUsage(THREE.DynamicDrawUsage);
  const pos = attr(3), nor = attr(3), col = attr(3), idx = new THREE.BufferAttribute(new Uint32Array(SLOTS * SI), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('color', col); geo.setIndex(idx);
  geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'trench damage (shelling)';
  scene.add(mesh);
  let slot = 0, used = 0;
  // (as much of a hit's debris as its block holds, the most telling first)
  const put = (all) => {
    const geos = [];
    for (let i = 0, nv = 0, ni = 0; i < all.length; i++) {
      const g = all[i]; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count;
      if (nv > SV || ni > SI) break;
      geos.push(g);
    }
    if (!geos.length) return;
    const m = mergeAll(geos), nv = m.attributes.position.count, ni = m.index.count;
    const k = slot; slot = (slot + 1) % SLOTS; used = Math.max(used, k + 1);
    pos.array.set(m.attributes.position.array, k * SV * 3); nor.array.set(m.attributes.normal.array, k * SV * 3); col.array.set(m.attributes.color.array, k * SV * 3);
    const I = idx.array; for (let i = 0; i < ni; i++) I[k * SI + i] = m.index.array[i] + k * SV;
    I.fill(k * SV, k * SI + ni, (k + 1) * SI);
    for (const a of [pos, nor, col]) { a.addUpdateRange(k * SV * 3, nv * 3); a.needsUpdate = true; }
    idx.addUpdateRange(k * SI, SI); idx.needsUpdate = true;
    geo.setDrawRange(0, used * SI);
  };

  // what one hit leaves: c the nearest point of the trench, R the reach of the burst
  // (hole: the crater's; the earth blown into the trench lies either side of it, and the crater is the rest)
  const debrisFor = (c, size, R, chalky, hole, dep) => {
    const rnd = Math.random, out = [], fire = !!c.L.s, C = c.L.C;
    const at = (u, o) => { const x = c.px + c.tx * u + c.nx * o, z = c.pz + c.tz * u + c.nz * o; return [x, H(x, z), z]; };
    const side = Math.sign(c.across) || 1, from = (x, z) => Math.hypot(x - c.bx, z - c.bz), inHole = (x, z, rad = 0) => from(x, z) < hole + rad;
    // (how deep the crater's bowl is at e from its middle, or a little less: what lies under it stays)
    const under = (e) => e >= hole * 0.93 ? 0 : dep * 0.85 * Math.sqrt(1 - (e / (hole * 0.93)) ** 2);
    // earth blown in: lumpy heaps along the trench, nearly to the top where the burst was nearest, less to the
    // sides; under the crater, filling the trench to just below its bowl (the crater cuts away what is above)
    if (Math.abs(c.across) < R + 1.5) {
      const n = Math.min(6, Math.round(2 + 1.5 * size)), span = Math.min(R, 3) * 1.2 + hole;
      for (let k = 0; k < n; k++) {
        const u = (n > 1 ? k / (n - 1) - 0.5 : 0) * span + (rnd() - 0.5) * 0.6, o = side * (0.1 + rnd() * 0.4) * (fire ? 1 : 0.5);
        const [x, gy, z] = at(u, o), rad = (0.55 + rnd() * 0.4) * Math.sqrt(size) * (fire ? 1 : 0.75);
        let top = gy - 0.3 - rnd() * 0.35 - 0.6 * Math.abs(u) / (span || 1);
        if (inHole(x, z, rad)) top = Math.min(top, gy - under(Math.max(0, from(x, z) - rad)) - 0.08);
        // (a lump's top about a third of its radius above its middle: src/trenches.js, earthLump)
        out.push(dcol(earthLump(rad, rnd, 1).translate(x, top - rad * 0.36, z), DEBRIS.FALLEN.clone().lerp(CHALK, 0.6 * chalky * rnd()).multiplyScalar(0.8 + rnd() * 0.4)));
      }
      // the revetment broken and hanging into it
      if (fire) for (let i = 0; i < 1 + Math.round(size * 0.6); i++) {
        const [x, gy, z] = at((rnd() - 0.5) * span, (rnd() < 0.5 ? 0.9 : -0.9));
        out.push(dcol(new THREE.BoxGeometry(1.2, 0.9, 0.04).rotateX((rnd() - 0.5) * 1.2).rotateZ((rnd() - 0.5) * 0.8).rotateY(Math.atan2(-c.tz, c.tx)).translate(x, gy - 1.0, z), C && C.wallB === 3 ? new THREE.Color(0.11, 0.085, 0.06) : DEBRIS.TIM));
      }
    }
    // sandbags thrown out of a sandbagged parapet
    if (fire && C && C.parFace === 'bags') for (let i = 0; i < Math.round(2 + 3 * size); i++) {
      const [x, gy, z] = at((rnd() - 0.5) * 2 * (R + 1.5), side * (0.8 + rnd() * (R + 2.5)) * (rnd() < 0.75 ? 1 : -1));
      if (!inHole(x, z, 0.3)) out.push(dcol(new THREE.BoxGeometry(0.5, 0.15, 0.28).rotateY(rnd() * 3).rotateX((rnd() - 0.5) * 0.6).translate(x, gy + 0.06, z), DEBRIS.OLD));
    }
    // clods and lumps about (chalk among them where the crater goes down into it)
    for (let k = 0; k < 4 + 3 * size; k++) {
      const o = (rnd() - 0.5) * 2 * (R + 2), [x, gy, z] = at((rnd() - 0.5) * 2 * (R + 1), o), sunk = Math.abs(o) < 0.9 ? 0.5 + rnd() * 0.3 : 0;
      if (!inHole(x, z, 0.2)) out.push(dcol(new THREE.IcosahedronGeometry(0.08 + rnd() * 0.12 * Math.sqrt(size), 0).translate(x, gy - sunk + 0.03, z), rnd() < chalky * 0.6 ? CHALK : DEBRIS.SPOIL.clone().multiplyScalar(0.5)));
    }
    return out;
  };

  const damage = (pt, size = 1, crater = null) => {
    const R = 1.5 * size, c = nearest(pt.x, pt.z, R + 3.5);
    if (!c) return false;
    // (its crater, if it made one where it burst; or one about as wide as the burst is big and two-thirds as
    // deep: src/heavies.js, the guns' specs)
    const cr = crater && Math.abs(crater.x - pt.x) < 0.01 && Math.abs(crater.z - pt.z) < 0.01 ? crater : null;
    const hole = cr ? cr.r : 0.95 * size, dep = cr ? cr.d : 0.62 * size;
    const S = soilAt(pt.x, pt.z), chalky = sstep(S.chalk * 0.7, S.chalk * 1.5, dep);
    c.bx = pt.x; c.bz = pt.z;
    knockDown(pt.x, pt.z, R, hole);
    put(debrisFor(c, size, R, chalky, hole, dep));
    return true;
  };
  // (for a crater's lip, cut where it would lie across a trench's open top: the nearest two trenches, src/craters.js)
  damage.near = (x, z, maxD) => {
    const out = [], skip = [];
    for (let k = 0; k < 2; k++) {
      const c = nearest(x, z, maxD, skip); if (!c) break;
      skip.push(c.L); out.push({ px: c.px, pz: c.pz, nx: c.nx, nz: c.nz, wF: c.L.wF, wB: c.L.wB });
    }
    return out;
  };
  damage.material = mesh.material; damage.mesh = mesh;
  return damage;
}

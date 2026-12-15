// The marks a battery leaves on the ground by living and firing there.
//
//   · Blast marks. Each round's blast scorches, flattens and scours the ground in a fan in front of the
//     muzzle: sooty and bare close in, the grass beaten flat and yellowed further out. In the air
//     photographs of the time they were one of the two signs that a battery was in action (the other, its
//     tracks): "Another indication is the blast marks in front of the gun muzzles" (Ives, Airplane
//     Photography, 1920, on reading the photographs of 1917–18; docs/ground-notes.md). Here each gun has
//     been in action some days (its old mark already made, weathered) and a fresh one, sootier, builds up
//     over it as it fires, the grass blown flatter and scoured away close in (wearAt): faster for a bigger
//     gun and a heavier charge. The howitzers', fired high over the parapet, are shorter, wider and burnt
//     hardest close in. Their size, shape and how fast they build are ASSUMED: no source measures one.
//   · Footpaths. Men walk the shortest way, not the way the duckboards go: from each gun pit to its
//     detachment's dug-out and to the ammunition store, from pit to pit, from the guns to the command post, from the dump by the wagons' track to the stores
//     (the rounds were carried up by hand, at night), from the command post back to the track, and out to
//     the latrine. Worn through the grass to bare earth where most used, faint where least. A position could
//     not be hidden "without the position being given away in the air photograph by tracks and gun pits"
//     (Heming, after the war, quoted by the Australian War Memorial; docs/ground-notes.md). Where each path
//     runs is ASSUMED, from where the
//     things it joins stand (src/emplacements.js, src/batterystore.js, src/heavies.js).
//
// Each battery's paths are painted once into a texture laid over the ground; each gun's blast mark is a
// fan of its own, whose strength follows the rounds it has fired. wearAt(x, z) gives both, for the grass
// (src/environment.js) to thin and flatten where they are.
import * as THREE from 'three';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { BATTERIES, GUN_INTERVAL, GUNS_PER_BATTERY } from './positions.js';
import { lcg } from './util.js';
import { buildEmpties } from './empties.js';

const PX = 8;                                  // texels to the metre
const AREAS = [], FANS = [];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the wagons' track back from a battery's centre, as the ground's shader draws it (src/landscape.js)
const trackX = (sx, along) => sx + 9 * Math.sin(along / 55 + sx * 0.01) + along * 0.08 * Math.sin(sx * 0.37);

// how worn and how blasted (x, z) is, 0–1 each, for the grass
export function wearAt(x, z) {
  let path = 0, blast = 0;
  for (const a of AREAS) {
    const dx = x - a.ox, dz = z - a.oz, u = dx * a.c - dz * a.s, w = dx * a.s + dz * a.c;
    if (u < a.u0 || u >= a.u1 || w < a.w0 || w >= a.w1) continue;
    const i = Math.floor((u - a.u0) * PX), j = Math.floor((w - a.w0) * PX);
    path = Math.max(path, Math.min(1, a.mask[j * a.W + i] / 170));
  }
  for (const f of FANS) {
    const dx = x - f.x, dz = z - f.z, r = Math.hypot(dx, dz);
    if (r > f.L || r < 0.3) continue;
    const off = Math.abs(Math.atan2(dx * f.fz - dz * f.fx, dx * f.fx + dz * f.fz)), across = 1 - smooth(f.half * 0.6, f.half, off);   // off the line of fire
    blast = Math.max(blast, across * (1 - smooth(f.L * 0.55, f.L, r)) * (0.6 + 0.4 * f.k));
    path = Math.max(path, across * (1 - smooth(f.L * f.core * 0.6, f.L * f.core, r)) * (0.8 + 0.2 * f.k));   // (scoured bare close in)
  }
  return { path, blast };
}

// the blast mark's texture, in (across the fan, out from the muzzle): soot and bare earth close in, the
// grass beaten flat and bleached further out, in streaks along the rays of the blast
// (fresh: the soot of the latest rounds, blacker and closer in, over the old mark)
function fanTexture(fresh = false) {
  const W = 128, Hh = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d'), rand = lcg(fresh ? 4473 : 4471);
  // scorched and scoured close in; beyond it the grass beaten flat and bleached; neither even
  const scorch = fresh ? [24, 21, 19] : MAP.dry ? [92, 80, 62] : MAP.summer ? [62, 52, 38] : [40, 33, 26];
  const pale = fresh ? (MAP.dry ? [150, 132, 100] : MAP.summer ? [132, 118, 72] : [104, 94, 62]) : MAP.dry ? [120, 106, 82] : MAP.summer ? [100, 92, 60] : [80, 72, 52];
  // value noise on a coarse grid, smoothly interpolated (blotches a metre or two across)
  const noise = (gw, gh, seed) => {
    const r = lcg(seed), v = Array.from({ length: (gw + 1) * (gh + 1) }, r);
    return (u, w) => {
      const x = u * gw, y = w * gh, i = Math.min(gw - 1, Math.floor(x)), j = Math.min(gh - 1, Math.floor(y)), fx = x - i, fy = y - j;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), at = (a, b2) => v[b2 * (gw + 1) + a];
      return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy;
    };
  };
  const blot = noise(6, 14, fresh ? 95 : 91), fine = noise(24, 48, 92), reach = noise(12, 1, fresh ? 96 : 93);
  const streak = new Float32Array(W);
  for (let i = 0; i < W; i++) streak[i] = 0.55 + 0.45 * rand();
  for (let k = 0; k < 2; k++) for (let i = 1; i < W - 1; i++) streak[i] = (streak[i - 1] + streak[i] * 2 + streak[i + 1]) / 4;
  const img = g.createImageData(W, Hh), d = img.data;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), v = y / (Hh - 1);                       // across, out
    const end = 0.55 + 0.45 * reach(u, 0);                         // (each ray reaches its own distance)
    const edge = smooth(0, 0.35, u) * smooth(0, 0.35, 1 - u) * (1 - smooth(end * 0.6, end, v));
    const soot = (1 - smooth(fresh ? 0.18 : 0.3, fresh ? 0.55 : 0.75, v)) * (0.6 + 0.6 * blot(u, v));
    const k = Math.min(1, soot), n = 0.8 + 0.4 * fine(u, v);
    const o = (y * W + x) * 4;
    for (let ch = 0; ch < 3; ch++) d[o + ch] = (pale[ch] * (1 - k) + scorch[ch] * k) * n;
    const a = edge * streak[x] * (0.35 + 0.65 * blot(u, v * 1.3)) * (0.5 + 0.5 * k) * (0.75 + 0.5 * fine(u, v));
    d[o + 3] = Math.min(255, a * (fresh ? 560 : 480));
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildWear(scene, { brigade, heavies, craters }) {
  const group = new THREE.Group(); group.name = 'wear'; scene.add(group);
  const earth = MAP.dry ? [150, 128, 96] : MAP.summer ? [104, 90, 66] : [60, 48, 36];
  const decalMat = (map, extra = {}) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: MAP.summer || MAP.dry ? 1 : 0.8, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3, ...extra });

  // ---- the footpaths, one texture to a battery ----
  // frame: origin (ox, oz), yaw as the guns' (0: facing −z); u to the right, w to the rear
  const area = (ox, oz, yaw, u0, u1, w0, w1, seed, paths) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const W = Math.ceil((u1 - u0) * PX), Hh = Math.ceil((w1 - w0) * PX);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
    const g = cv.getContext('2d'), rand = lcg(seed);
    const toPx = (u, w) => [(u - u0) * PX, (w - w0) * PX];
    // a path: worn along a wandering line, heavier where used most, broken and faint in places
    for (const { pts, k = 1, wd = 0.7 } of paths) {
      const ph = rand() * 100, ph2 = rand() * 100;
      let along = 0;
      for (let p = 0; p < pts.length - 1; p++) {
        const [ua, wa] = pts[p], [ub, wb] = pts[p + 1], L = Math.hypot(ub - ua, wb - wa), nu = -(wb - wa) / L, nw = (ub - ua) / L;
        for (let t = 0; t < L; t += 0.25) {
          const f = t / L, a = along + t;
          const end = smooth(0, 2, a) * smooth(0, 2, Math.max(0, L - t + (p < pts.length - 2 ? 9 : 0)));
          const wob = 0.35 * Math.sin(a / 4.1 + ph) + 0.18 * Math.sin(a / 1.7 + ph2);
          const use = k * end * (0.55 + 0.45 * smooth(-0.3, 0.6, Math.sin(a / 9 + ph2)));
          const u = ua + (ub - ua) * f + nu * wob, w = wa + (wb - wa) * f + nw * wob;
          const [x, y] = toPx(u, w);
          // the trodden edge, and the bare earth down the middle
          g.fillStyle = `rgba(${earth[0]},${earth[1]},${earth[2]},${0.07 * use})`;
          g.beginPath(); g.ellipse(x, y, wd * 1.4 * PX, wd * 1.1 * PX, rand() * 3, 0, 6.3); g.fill();
          const kk = 0.8 + 0.35 * rand();
          g.fillStyle = `rgba(${earth[0] * kk | 0},${earth[1] * kk | 0},${earth[2] * kk | 0},${0.32 * use})`;
          g.beginPath(); g.ellipse(x + (rand() - 0.5) * 2, y + (rand() - 0.5) * 2, wd * 0.5 * PX * (0.7 + 0.5 * rand()), wd * 0.35 * PX, rand() * 3, 0, 6.3); g.fill();
        }
        along += L;
      }
    }
    // (none drawn over a shell hole: the ground's own hollow shows there)
    g.globalCompositeOperation = 'destination-out';
    for (const h of craters ? craters.holes : []) {
      const dx = h.x - ox, dz = h.z - oz, u = dx * c - dz * s, w = dx * s + dz * c;
      if (u < u0 - 6 || u > u1 + 6 || w < w0 - 6 || w > w1 + 6) continue;
      const [x, y] = toPx(u, w);
      g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, h.r * 1.25 * PX, 0, 6.3); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    const alpha = g.getImageData(0, 0, W, Hh).data, mask = new Uint8Array(W * Hh);
    for (let i = 0; i < W * Hh; i++) mask[i] = alpha[i * 4 + 3];
    AREAS.push({ ox, oz, c, s, u0, u1, w0, w1, W, mask });
    // laid over the ground, following its shape, 2 m to a cell
    const nu = Math.ceil((u1 - u0) / 2), nw = Math.ceil((w1 - w0) / 2);
    const geo = new THREE.PlaneGeometry(1, 1, nu, nw), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = u0 + uv.getX(i) * (u1 - u0), w = w0 + (1 - uv.getY(i)) * (w1 - w0);
      const x = ox + u * c + w * s, z = oz - u * s + w * c;
      pos.setXYZ(i, x, H(x, z) + 0.035, z);
    }
    geo.computeVertexNormals();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.flipY = true;
    // (the plane's v runs from w1 at the bottom to w0 at the top; the canvas's rows from w0 down)
    const m = new THREE.Mesh(geo, decalMat(tex));
    m.receiveShadow = true; m.renderOrder = 1; m.matrixAutoUpdate = false;
    group.add(m);
  };

  // the field batteries (src/emplacements.js: the guns at u = −(n − 1)·interval, w = 0; the detachments'
  // dug-outs between them at w 2.5, the ammunition stores at w 7.5, the duckboard walk at w 9.5 to the
  // command post at u 26, w 16; src/batterystore.js: the dump beside the track 30 m behind the centre)
  const I = GUN_INTERVAL;
  for (const [b, bat] of Object.entries(BATTERIES)) {
    const sx = bat.x - 1.5 * I, along = 30;
    const dumpU = trackX(sx, along) + 5.5 - bat.x, trackU = (a) => trackX(sx, a) - bat.x;
    const paths = [];
    for (let n = 1; n <= GUNS_PER_BATTERY; n++) {
      const gx = -(n - 1) * I;
      paths.push({ pts: [[gx + 0.3, 4.0], [gx - I / 2 - 0.5, 4.3]], k: 1 });                                      // to the dug-out
      if (n < GUNS_PER_BATTERY) paths.push({ pts: [[gx - 0.6, 4.2], [gx - I / 2 + 1.5, 7.0], [gx - I / 2 - 0.36, 8.7]], k: 0.9 });   // to the store
      paths.push({ pts: [[gx + 0.8, 4.4], [gx + 2.6, 8.8]], k: 0.5, wd: 0.55 });                                // a short cut to the walk
      if (n < GUNS_PER_BATTERY) paths.push({ pts: [[gx - 1.5, 4.6], [gx - I / 2, 5.6], [gx - I + 1.5, 4.6]], k: 0.6, wd: 0.6 });   // to the next pit
    }
    // from the right of the line to the command post
    paths.push({ pts: [[1.6, 4.4], [9, 6.5], [17, 11.5], [24.5, 15]], k: 0.75 });
    // beside the duckboards (men step off them to pass)
    const x0 = -(GUNS_PER_BATTERY - 1) * I - 3;
    paths.push({ pts: [[x0, 10.5], [-I, 10.6], [I * 0.5, 10.4], [22, 10.5]], k: 0.35, wd: 0.5 });
    // the rounds carried up from the dump to the stores, and the command post's way to the track
    const mid = -1.5 * I;
    paths.push({ pts: [[dumpU - 7, along], [dumpU - 10, 20], [mid + 2, 12], [mid, 8.7]], k: 1.1, wd: 0.85 });
    paths.push({ pts: [[dumpU - 9, 21], [-I * 0.5 - 0.4, 9.2]], k: 0.7 });
    paths.push({ pts: [[dumpU - 9, 21], [-2.5 * I - 0.4, 9.2]], k: 0.7 });
    paths.push({ pts: [[24, 17], [18, 24], [trackU(26) + 1.5, 27]], k: 0.6 });
    // out to the latrine, behind the left flank (ASSUMED: where it stood is not recorded)
    const lat = [x0 - 14, 36];
    paths.push({ pts: [[x0, 9.5], [x0 - 6, 20], lat], k: 0.6, wd: 0.6 });
    area(bat.x, bat.z, 0, x0 - 24, 34, -12, 46, 900 + b.charCodeAt(0), paths);
    AREAS[AREAS.length - 1].latrine = { x: bat.x + lat[0], z: bat.z + lat[1], yaw: 0.3 };
  }

  // the heavy batteries (src/heavies.js: four pieces in a line square to the line of fire; the dump beside
  // their wagons' track 36 m behind the centre, src/batterystore.js)
  for (const bat of heavies ? heavies.batteries : []) {
    const yaw = bat.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
    const ox = bat.pieces[0].x, oz = bat.pieces[0].z;
    const loc = (x, z) => { const dx = x - ox, dz = z - oz; return [dx * c - dz * s, dx * s + dz * c]; };
    const sx = bat.x - 1.5 * bat.interval * 0.9144, along = 36;
    const dump = loc(trackX(sx, along) + 6, bat.z + along);
    const us = bat.pieces.map((p) => loc(p.x, p.z)[0]);
    const umin = Math.min(...us), umax = Math.max(...us);
    const paths = [];
    for (const u of us) paths.push({ pts: [[u, 4.5], [u + 1.5, 10]], k: 0.9 });
    for (let i = 0; i + 1 < us.length; i++) paths.push({ pts: [[us[i] - 2.5, 5], [(us[i] + us[i + 1]) / 2, 6.5], [us[i + 1] + 2.5, 5]], k: 0.55, wd: 0.6 });   // pit to pit
    paths.push({ pts: [[umin - 4, 10.5], [(umin + umax) / 2, 11], [umax + 4, 10.5]], k: 0.8, wd: 0.8 });
    paths.push({ pts: [dump, [dump[0] - 4, (dump[1] + 11) / 2], [(umin + umax) / 2 + 3, 11]], k: 1.1, wd: 0.9 });
    const lat = [umin - 16, 32];
    paths.push({ pts: [[umin - 4, 10.5], [umin - 9, 22], lat], k: 0.55, wd: 0.6 });
    area(ox, oz, yaw, Math.min(umin, dump[0]) - 26, Math.max(umax, dump[0]) + 14, -16, Math.max(46, dump[1] + 12), 977 + Math.round(ox), paths);
    AREAS[AREAS.length - 1].latrine = { x: ox + lat[0] * c + lat[1] * s, z: oz - lat[0] * s + lat[1] * c, yaw: yaw + 0.3 };
  }

  // ---- the blast marks, a fan to each gun ----
  // L: how far the mark reaches from the muzzle; half: its half-angle (ASSUMED: the 60-pounder's long
  // reach is its heavy charge low over the ground; the howitzers', fired high, the shortest)
  // core: the share of it scoured bare (more as the rounds are fired); burn: how hard the soot lies close in
  // (the howitzers' blast, fired high, strikes the ground short and steep); rate: the rounds that bring the
  // fresh mark most of the way (the heavier the charge, the fewer)
  const SIZE = { qf18: [15, 0.5, 0.35, 1, 70], fr75: [15, 0.5, 0.35, 1, 70], how45: [9, 0.62, 0.5, 1.5, 60], how6: [12, 0.62, 0.5, 1.5, 30], gun60: [24, 0.42, 0.3, 1, 30], bange155: [27, 0.42, 0.3, 1, 30], rim155: [13, 0.6, 0.5, 1.5, 35] };
  const fanTex = fanTexture(), freshTex = fanTexture(true);
  const fanGeo = (L, half, burn) => {
    const NA = 10, NR = 8, v = [], uvs = [], idx = [];
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
      const a = -half + (2 * half * i) / NA, r = 0.4 + (L - 0.4) * (j / NR);
      v.push(Math.sin(a) * r, 0, -Math.cos(a) * r); uvs.push(i / NA, 1 - Math.pow(j / NR, burn));
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b2 = a + NA + 1; idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
    return g;
  };
  const byId = new Map();
  const _m = new THREE.Vector3();
  const addFan = (id, type, mx, mz, yaw, piece) => {
    const [L, half, core, burn, rate] = SIZE[type] || SIZE.qf18;
    const geo = fanGeo(L, half, 1 / burn), pos = geo.attributes.position, c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), lz = pos.getZ(i), x = mx + lx * c + lz * s, z = mz - lx * s + lz * c;
      pos.setXYZ(i, x, H(x, z) + 0.045, z);
    }
    geo.computeVertexNormals();
    // the old mark, and the fresh one over it, which builds up as the gun fires
    const mat = decalMat(fanTex, { opacity: 0.85 }), fresh = decalMat(freshTex, { opacity: 0 });
    for (const [mm, o] of [[mat, 1], [fresh, 2]]) { const m = new THREE.Mesh(geo, mm); m.receiveShadow = true; m.renderOrder = o; m.matrixAutoUpdate = false; group.add(m); }
    const f = { id, x: mx, z: mz, fx: -s, fz: -c, L, half, core, rate, mat, fresh, piece, n: 0, k: 0 };
    FANS.push(f); byId.set(id, f);
  };
  scene.updateMatrixWorld(true);
  // (each at its muzzle as it stands laid, the fan on the battery's line of fire: a gun swings only a few
  // degrees either side of it, and the mark is the sum of all its rounds)
  for (const p of brigade ? brigade.pieces : []) {
    p.gun.muzzle.getWorldPosition(_m);
    addFan(p.id, p.type, p.x, p.z - Math.max(1.2, Math.hypot(_m.x - p.x, _m.z - p.z)), 0, p);
  }
  for (const p of heavies ? heavies.pieces : []) {
    p.gun.muzzle.getWorldPosition(_m);
    const d = Math.max(1.2, Math.hypot(_m.x - p.x, _m.z - p.z));
    addFan(p.id, p.type, p.x - Math.sin(p.yaw) * d, p.z - Math.cos(p.yaw) * d, p.yaw, p);
  }
  const empties = buildEmpties(group, { brigade, heavies });   // the fired cases and the packing, heaped by each gun (src/empties.js)

  const api = {
    group,
    latrines: AREAS.map((a) => a.latrine).filter(Boolean),
    // a gun has fired: its fresh mark a little darker, the more for a heavier charge (the 4.5-in's charges
    // 1–5: src/piece.js); its case and packing on the heaps
    fired(id) {
      empties.fired(id);
      const f = byId.get(id); if (!f) return;
      const p = f.piece, w = p && p.type === 'how45' ? 0.4 + 0.6 * ((p.charge ?? 4) + 1) / 5 : 1;
      f.n += w; f.k = 1 - Math.exp(-f.n / f.rate);
      f.fresh.opacity = 0.9 * f.k; f.mat.opacity = 0.85 + 0.15 * f.k;
    },
    marks: (id) => { const f = byId.get(id); return f && { n: f.n, k: f.k }; },
    empties,
  };
  group.userData.api = api;   // (for the console: scene.getObjectByName('wear').userData.api)
  return api;
}

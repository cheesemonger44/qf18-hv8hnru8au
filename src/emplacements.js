// The battery positions dug in, as a battery expecting to stay more than a day or two made them by the
// middle of the war.
//   · each gun in an emplacement: a parapet of earth and sandbags round its front and sides, about
//     3 ft high, open at the back for the trail, the ammunition and the detachment, wide enough for the
//     gun to be swung round onto a new line inside it (35° either way here). Built up from the ground
//     rather than dug down, as was usual on wet ground, so the gun and its detachment stand as before.
//   · a platform of planks under the wheels, so the gun did not sink and lose its laying
//   · recesses in the side walls for ready-use ammunition
//   · between the guns, a sandbagged dug-out for each detachment and a small ammunition store
//   · duckboards behind the guns to the command post
//   · the ground worn bare round each gun (dust in summer, mud in spring), a heap of empty cases, and the
//     craters of the enemy's counter-battery fire about the position
//   · aiming posts: two posts for each gun, one beyond the other, red and white, which the layer used to
//     lay for line and to relay on after each round, the gun shifting as it fired
//   · camouflage nets on poles over each emplacement, garnished with strips of scrim (a setting, off at
//     first: they hide the guns from the air, and so from you)
// The earthworks are fixed to the ground; the gun turns inside them.
import * as THREE from 'three';
import { BATTERIES, GUN_INTERVAL, GUNS_PER_BATTERY } from './positions.js';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { mulberry } from './environment.js';
import { strip, faceWay, merge, mergeAll, sandbagTexture, spoilTexture, duckboardTexture } from './trenches.js';

// every gun's place, and the line its battery is laid on (0: straight ahead, −z)
export const GUN_SPOTS = Object.entries(BATTERIES).flatMap(([b, bat]) => Array.from({ length: GUNS_PER_BATTERY }, (_, i) => ({ b, no: i + 1, x: bat.x - i * GUN_INTERVAL, z: bat.z, how: bat.type === 'how45' })));
const R = 4.4, ARC = THREE.MathUtils.degToRad(75), BACK = 1.7;   // the parapet's inner face: radius, arc either side, how far back the sides run
// the post positions for each gun: front-left of it, the near post and the far one
const POSTS = [{ d: 23, a: -0.52 }, { d: 46, a: -0.52 }];

// is (x, z) on the earthworks (for keeping the grass off them)?
export function onEmplacement(x, z) {
  for (const s of GUN_SPOTS) {
    const dx = x - s.x, dz = z - s.z;
    if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue;
    const r = Math.hypot(dx, dz), a = Math.atan2(dx, -dz);
    if (dz < BACK + 0.5 && r > R - 0.2 && r < R + 2.6 && Math.abs(a) < Math.PI * 0.75) return true;   // the parapet
    if (Math.abs(dx) < 1.9 && Math.abs(dz - 0.1) < 1.4) return true;                                   // the platform
  }
  return false;
}

// how worn the ground is at (x, z), 0–1: trodden bare in the pit and round its mouth, less further out
export function wornAt(x, z) {
  let w = 0;
  for (const s of GUN_SPOTS) {
    const dx = x - s.x, dz = z - s.z - 1.2;
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
    w = Math.max(w, 1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz * 0.9), 3.5, 7.5));
  }
  return w;
}

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// worn ground round a gun: bare and trodden, darker and wet in spring, pale and dusty in summer, its edge
// ragged where the turf survives
function wornTexture(summer) {
  const rand = mulberry(summer ? 61 : 62);
  return canvasTex(256, 256, (g, W, Hh) => {
    const base = summer ? [100, 86, 64] : [58, 46, 34];
    for (let i = 0; i < 2200; i++) {
      const a = rand() * Math.PI * 2, d = Math.pow(rand(), 0.6) * 128, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 1.05;
      const edge = 1 - Math.max(0, (d - 70) / 58), k = 0.75 + rand() * 0.45;
      g.fillStyle = `rgba(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0},${(0.25 + rand() * 0.4) * edge})`;
      g.beginPath(); g.ellipse(x, y, 4 + rand() * 10, 3 + rand() * 7, rand() * 3, 0, 6.3); g.fill();
    }
    if (!summer) for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(40,44,46,${0.25 + rand() * 0.3})`; g.beginPath(); g.ellipse(128 + (rand() - 0.5) * 140, 128 + (rand() - 0.5) * 140, 4 + rand() * 12, 2 + rand() * 6, rand() * 3, 0, 6.3); g.fill(); }   // puddles
    // wheel and boot marks
    g.strokeStyle = summer ? 'rgba(80,66,46,0.35)' : 'rgba(24,18,12,0.45)'; g.lineWidth = 3;
    for (let i = 0; i < 30; i++) { g.beginPath(); const x = 60 + rand() * 136, y = 60 + rand() * 136; g.moveTo(x, y); g.quadraticCurveTo(x + (rand() - 0.5) * 60, y + 30, x + (rand() - 0.5) * 40, y + 60); g.stroke(); }
  });
}
// the camouflage net: a square mesh of cord, with strips of scrim (green, brown, khaki) knotted into it
function netTexture() {
  const rand = mulberry(71);
  return canvasTex(512, 512, (g, W, Hh) => {
    g.clearRect(0, 0, W, Hh);
    const cols = ['74,82,48', '92,78,52', '60,66,40', '110,100,70', '52,46,34'];
    // (garnished thickly: three-quarters and more of the net covered)
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(${cols[Math.floor(rand() * cols.length)]},${0.8 + rand() * 0.2})`;
      g.save(); g.translate(rand() * W, rand() * Hh); g.rotate(rand() * Math.PI);
      g.fillRect(-14 - rand() * 18, -4, 28 + rand() * 36, 6 + rand() * 6); g.restore();
    }
    g.strokeStyle = 'rgba(58,52,40,0.9)'; g.lineWidth = 2;
    for (let x = 0; x <= W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
    for (let y = 0; y <= Hh; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  });
}

export function buildEmplacements(scene) {
  const rand = mulberry(1916);
  const summer = !!MAP.summer;
  const lit = (map, color, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 1, metalness: 0, vertexColors: true, ...extra });
  const off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const sand = sandbagTexture(41), spoil = spoilTexture(42, true), duck = duckboardTexture();
  for (const t of [sand, spoil, duck]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mats = [lit(sand, 0xc8c0b0, off), lit(spoil, summer ? 0xb8ae9a : 0x948a7a, off)];
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const geos = [], plainG = [];
  const col = (r, g, b) => new THREE.Color(r, g, b);
  const PLANK = col(0.2, 0.15, 0.1), DARK = col(0.02, 0.018, 0.015), CRATE = col(0.24, 0.18, 0.11), TIMBER = col(0.13, 0.1, 0.07);
  const boxAt = (w, h, d, x, y, z, c, ry = 0, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 0.85 + ((i * 7919) % 13) / 45; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    plainG.push(g);
  };
  // a sandbagged dug-out: walls of bags, a mound of earth over a timber roof, a dark way in
  const dugout = (x, z, w, d, hgt) => {
    const g = H(x, z);
    const walls = new THREE.BoxGeometry(w, hgt, d).translate(x, g + hgt / 2 - 0.1, z);
    walls.groups.forEach((gr) => { gr.materialIndex = 0; });
    texBox(walls, g);
    geos.push(walls);
    const mound = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2 + 0.5, 0.55, d / 2 + 0.5).translate(x, g + hgt - 0.15, z);
    mound.clearGroups(); mound.addGroup(0, mound.index.count, 1);
    texBox(mound, g);
    geos.push(mound);
    boxAt(0.75, 0.95, 0.06, x - w * 0.2, g + 0.45, z + d / 2 + 0.02, DARK);
    for (const s of [-1, 1]) boxAt(0.1, 1.05, 0.1, x - w * 0.2 + s * 0.42, g + 0.5, z + d / 2 + 0.05, TIMBER);
    boxAt(1.0, 0.1, 0.12, x - w * 0.2, g + 1.02, z + d / 2 + 0.05, TIMBER);
  };
  // texture coordinates from the world position, in metres (sides 1.8 × 1 m a tile, tops 2.4 m)
  function texBox(geo, gy) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv || new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i));
      if (ny > 0.6) uv.setXY(i, x / 2.4, z / 2.4); else uv.setXY(i, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? z : x) / 1.8, y - gy);
    }
    geo.setAttribute('uv', uv);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  }

  const worn = new THREE.MeshStandardMaterial({ map: wornTexture(summer), transparent: true, depthWrite: false, roughness: summer ? 1 : 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const wornGeo = [];
  const caseSpots = [];
  for (const s of GUN_SPOTS) {
    const gy = H(s.x, s.z);
    // the parapet: round the front in an arc, then straight back along each side, lower towards the back
    const path = [];
    path.push([s.x - R * Math.sin(ARC), s.z + BACK]);
    for (let i = 0; i <= 14; i++) { const a = -ARC + (2 * ARC) * i / 14; path.push([s.x + R * Math.sin(a), s.z - R * Math.cos(a)]); }
    path.push([s.x + R * Math.sin(ARC), s.z + BACK]);
    // (offsets to the outside are negative, the path running round from the left)
    const prof = [[0, 0], [-0.1, 0.78], [-0.45, 0.95], [-1.2, 0.7], [-2.1, 0.22], [-2.7, 0]];
    const hScale = (i) => (i === 0 || i === path.length - 1 ? 0.55 : 1);
    const par = strip(path, prof, { mats: [0, 0, 1, 1, 1], lift: MAP.flat ? 0.005 : 0.03, jitter: 0.12, rand, hScale, uLen: 1.8 });
    geos.push(faceWay(par, prof.length, 2, new THREE.Vector3(0, 1, 0)));
    // recesses in the side walls, with boxes of rounds in them
    for (const sd of [-1, 1]) for (const dz of [-0.3, 0.9]) {
      const x = s.x + sd * (R * Math.sin(ARC) - 0.02), z = s.z + dz;
      boxAt(0.05, 0.45, 0.8, x, gy + 0.32, z, DARK);
      boxAt(0.3, 0.22, 0.62, x - sd * 0.18, gy + 0.11, z, CRATE);
    }
    // the platform: planks laid across under the wheels
    for (let i = 0; i < 9; i++) boxAt(3.6, 0.05, 0.27, s.x, gy + 0.012, s.z - 1.1 + i * 0.3 + (rand() - 0.5) * 0.02, PLANK.clone().multiplyScalar(0.85 + rand() * 0.3), (rand() - 0.5) * 0.015);
    // the empty cases, thrown in a heap at the left rear, and a broken box or two
    caseSpots.push({ x: s.x - 2.9, z: s.z + 2.6, how: s.how });
    boxAt(0.55, 0.28, 0.4, s.x - 3.5, gy + 0.14, s.z + 3.6, CRATE, 0.4);
    boxAt(0.55, 0.06, 0.4, s.x - 2.4, gy + 0.03, s.z + 3.9, CRATE, -0.7);
    // the worn ground
    wornGeo.push(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2).translate(s.x, gy + 0.01, s.z + 1.2));
    // the camouflage net (below)
  }
  // between the guns of each battery: a dug-out for the detachments and a store for ammunition; and the
  // duckboards behind the guns to the command post
  for (const [b, bat] of Object.entries(BATTERIES)) {
    for (let i = 0; i <= GUNS_PER_BATTERY; i++) {
      const x = bat.x + GUN_INTERVAL / 2 - i * GUN_INTERVAL;
      if (i > 0) dugout(x, bat.z + 2.5, 2.4, 2.0, 1.2);                    // detachments' dug-out
      if (i > 0 && i < GUNS_PER_BATTERY) dugout(x, bat.z + 7.5, 1.8, 1.6, 1.0);  // ammunition store
    }
    const pz = bat.z + 9.5, x0 = bat.x - (GUNS_PER_BATTERY - 1) * GUN_INTERVAL - 3, x1 = bat.x + 22;
    const walk = []; for (let x = x0; x <= x1; x += 2) walk.push([x, pz + Math.sin(x * 0.07) * 0.6]);
    walk.push([bat.x + 24, bat.z + 13]);
    const dg = strip(walk, [[0.35, 0.07], [-0.35, 0.07]], { uLen: 1.2, lift: 0.02 });
    dg.clearGroups(); dg.addGroup(0, dg.index.count, 2);
    geos.push(faceWay(dg, 2, 0, new THREE.Vector3(0, 1, 0)));
    for (let n = 0; n < GUNS_PER_BATTERY; n++) {
      const gx = bat.x - n * GUN_INTERVAL;
      const sp = strip([[gx - 1.2, bat.z + 3.2], [gx - 1.2, pz]], [[0.3, 0.07], [-0.3, 0.07]], { uLen: 1.2, lift: 0.02 });
      sp.clearGroups(); sp.addGroup(0, sp.index.count, 2);
      geos.push(faceWay(sp, 2, 0, new THREE.Vector3(0, 1, 0)));
    }
  }
  const group = new THREE.Group();
  const all = [...mats, lit(duck, 0xd8d0c4, off)];
  for (const [mi, list] of merge(geos)) {
    const m = new THREE.Mesh(mergeAll(list), all[mi < 0 ? 1 : mi]);
    m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false;
    group.add(m);
  }
  { const m = new THREE.Mesh(mergeAll(plainG), plain); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); }
  { const m = new THREE.Mesh(mergeAll(wornGeo), worn); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); }

  // the heaps of empty cases: brass, lying every which way
  {
    const brass = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: 0.85, roughness: 0.4 });
    const per = 28, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), brass, caseSpots.length * per);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let k = 0;
    for (const c of caseSpots) for (let i = 0; i < per; i++) {
      const a = rand() * 6.28, d = Math.pow(rand(), 0.7) * 0.9, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d * 0.7;
      const r = c.how ? 0.064 : 0.045, len = c.how ? 0.09 : 0.3;
      q.setFromEuler(e.set(Math.PI / 2 + (rand() - 0.5) * 0.4, rand() * 6.28, 0, 'YXZ'));
      m4.compose(new THREE.Vector3(x, H(x, z) + r + Math.max(0, 0.9 - d) * 0.12 * rand(), z), q, new THREE.Vector3(r, len, r));
      im.setMatrixAt(k++, m4);
    }
    im.castShadow = true; im.receiveShadow = true;
    group.add(im);
  }

  scene.add(group);

  // ---------------- camouflage nets ----------------
  const nets = new THREE.Group();
  {
    const tex = netTexture(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    // (blended, not cut out: a cut-out net would wink on and off at a distance)
    const netMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1 });
    const ng = [], poles = [];
    for (const s of GUN_SPOTS) {
      const gy = H(s.x, s.z), top = 2.9, cz = s.z - 0.4;
      // a flat top over the gun, and its sides slanting down to pegs in the ground, so it throws no
      // hard-edged shadow for an air observer to see
      const tx = 3.6, tz = 3.2, bx = 7.2, bz = 6.6;
      const P = (x, z, y) => [s.x + x, gy + y, cz + z];
      const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); const uv = [a, b, c, a, c, d].flatMap((v) => [v[0] / 4, v[2] / 4 + v[1] / 6]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(18).fill(1), 3)); return g; };
      const T = [P(-tx, -tz, top), P(tx, -tz, top), P(tx, tz, top), P(-tx, tz, top)];
      const Bt = [P(-bx, -bz, 0.1), P(bx, -bz, 0.1), P(bx, bz, 0.1), P(-bx, bz, 0.1)];
      ng.push(quad(T[0], T[1], T[2], T[3]));
      for (let i = 0; i < 4; i++) ng.push(quad(Bt[i], Bt[(i + 1) % 4], T[(i + 1) % 4], T[i]));
      for (const c of T) poles.push(new THREE.CylinderGeometry(0.04, 0.05, top, 5).toNonIndexed().translate(c[0], gy + top / 2, c[2]));
    }
    nets.add(new THREE.Mesh(mergeAll(ng), netMat));
    const pm = new THREE.Mesh(mergeAll(poles.map((g) => { g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })), new THREE.MeshStandardMaterial({ color: 0x2a2016, roughness: 1 }));
    pm.castShadow = true;
    nets.add(pm);
    nets.visible = false;
    scene.add(nets);
  }

  // the aiming posts: two for each gun, red and white in 1 ft bands, about 6 ft high, planted in line with
  // its dial sight (as the gun stands laid on its zero line), so that from the sight the near post hides
  // the far one
  const posts = new Map();
  const placePosts = (pieces) => {
    const pg = [], eye = new THREE.Vector3();
    for (const p of pieces) {
      p.site.updateMatrixWorld(true);
      p.gun.sightEye.getWorldPosition(eye);
      const pair = POSTS.map(({ d, a }) => { const x = eye.x + Math.sin(a) * d, z = eye.z - Math.cos(a) * d; return new THREE.Vector3(x, H(x, z), z); });
      posts.set(p.id, { near: pair[0], far: pair[1] });
      for (const q of pair) for (let k = 0; k < 6; k++) {
        const seg = new THREE.CylinderGeometry(0.025, 0.025, 0.305, 6).toNonIndexed().translate(q.x, q.y + 0.15 + k * 0.305, q.z);
        const c = k % 2 ? new THREE.Color(0.72, 0.7, 0.66) : new THREE.Color(0.5, 0.06, 0.04);
        const n = seg.attributes.position.count, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
        seg.setAttribute('color', new THREE.BufferAttribute(a, 3));
        seg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        pg.push(seg);
      }
    }
    const m = new THREE.Mesh(mergeAll(pg), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
    m.castShadow = true; m.matrixAutoUpdate = false;
    group.add(m);
  };

  return {
    group, nets, placePosts,
    postsFor: (id) => posts.get(id),
    setNets(on) { nets.visible = on; },
    // the craters of the enemy's counter-battery fire about the positions: mostly short and over, a few
    // close (a field gun's and a 5.9-in howitzer's)
    seedCraters(craters) {
      const r2 = mulberry(1917);
      for (const [b, bat] of Object.entries(BATTERIES)) {
        for (let i = 0; i < 9; i++) {
          const x = bat.x - 1.5 * GUN_INTERVAL + (r2() - 0.5) * 110, z = bat.z + (r2() - 0.5) * 120;
          // (not on an emplacement, a dug-out, the duckboards or a command post)
          if (GUN_SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 9) || Math.abs(z - bat.z - 9.5) < 3 || Math.hypot(x - bat.x - 26, z - bat.z - 16) < 8) continue;
          craters.add(new THREE.Vector3(x, H(x, z), z), r2() < 0.7 ? { r: 1.4, d: 0.7 } : { r: 2.6, d: 1.4 }, { age: 0.15 + 0.6 * r2() });   // (from the past week or two)
        }
      }
    },
  };
}

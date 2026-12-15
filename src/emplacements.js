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
//   · the ground worn bare round each gun (dust in summer, mud in spring), and the craters of the enemy's
//     counter-battery fire about the position (the empty cases and their baskets or boxes: src/empties.js)
//   · the parapet's inner face sandbagged, bag by bag, settled and weathered (src/sandbags.js); the earth
//     behind them grown over
//   · an ammunition niche at each gun's right rear, outside the parapet: a sandbagged recess roofed with
//     corrugated iron and earth, its mouth to the pit, the rounds stacked in it bases out. By 1916 the
//     wagons went back to the wagon lines and the rounds came up at night into niches and stores by the guns
//     (as in the photographs of positions held for weeks; how big and where ASSUMED)
//   · the ground round the pits churned: trodden to mud or dust, rutted where the guns were run in and out,
//     heaps of spoil where men dug, and the shell holes of the past days' counter-battery fire near the
//     guns, some half filled in (ASSUMED in extent)
//   · aiming posts: two posts for each gun, one beyond the other, red and white, which the layer used to
//     lay for line and to relay on after each round, the gun shifting as it fired
// The earthworks are fixed to the ground; the gun turns inside them.
import * as THREE from 'three';
import { BATTERIES, GUN_INTERVAL, GUNS_PER_BATTERY } from './positions.js';
import { H } from './ground.js';
import { MAP } from './maps.js';

import { strip, faceWay, merge, mergeAll, sandbagTexture, spoilTexture, duckboardTexture } from './trenches.js';
import { mulberry } from './util.js';
import { bagLayer } from './sandbags.js';

// the camp behind each field battery (src/litter.js), in its frame (u right, w back from the guns' line),
// kept clear of the shell holes seeded here
export const REAR = { shelters: [[-48, 17], [-4, 16.5]], lean: [-1.2, 16.5], wheel: [-6.4, 15.3], timber: [-40, 14], wire: [7, 20.5], bales: [-44, 12], cart: [-20.5, 12.6], rubbish: [-56, 25] };
const clearOfRear = (bat, x, z, r = 4.5) => !Object.values(REAR).some((v) => (Array.isArray(v[0]) ? v : [v]).some(([u, w]) => Math.hypot(x - bat.x - u, z - bat.z - w) < r));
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
    if (Math.abs(dx - 5.9) < 1.2 && Math.abs(dz - 2.7) < 1.4) return true;                             // the ammunition niche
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
    // churned patches, puddled in spring
    for (let i = 0; i < 70; i++) {
      const x = 40 + rand() * 176, y = 40 + rand() * 176, k = 0.6 + rand() * 0.3;
      g.fillStyle = summer ? `rgba(${118 * k | 0},${100 * k | 0},${72 * k | 0},0.35)` : `rgba(${34 * k | 0},${27 * k | 0},${20 * k | 0},0.5)`;
      g.beginPath(); g.ellipse(x, y, 3 + rand() * 9, 2 + rand() * 5, rand() * 3, 0, 6.3); g.fill();
    }
    // the ruts where the gun was run in from behind, a wheel's track apart (1.5 m: 18 px)
    g.strokeStyle = summer ? 'rgba(70,56,38,0.45)' : 'rgba(20,15,10,0.6)'; g.lineWidth = 4;
    for (const off of [-9, 9]) { g.beginPath(); g.moveTo(128 + off, 120); g.bezierCurveTo(128 + off + 6, 170, 128 + off - 10, 210, 128 + off + 4, 256); g.stroke(); }
    // wheel and boot marks
    g.strokeStyle = summer ? 'rgba(80,66,46,0.35)' : 'rgba(24,18,12,0.45)'; g.lineWidth = 3;
    for (let i = 0; i < 30; i++) { g.beginPath(); const x = 60 + rand() * 136, y = 60 + rand() * 136; g.moveTo(x, y); g.quadraticCurveTo(x + (rand() - 0.5) * 60, y + 30, x + (rand() - 0.5) * 40, y + 60); g.stroke(); }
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
  const cylAt = (r, len, x, y, z, c, ry = 0, rx = 0, seg = 8) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    plainG.push(g);
  };
  // a heap of spoil: earth thrown out where men dug, low and lumpy
  const spoilHeap = (x, z, w, d, h, ry) => {
    const g = H(x, z), m = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = m.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.35 * rand(); p.setXYZ(i, p.getX(i) * (0.9 + 0.2 * rand()), p.getY(i) * k, p.getZ(i) * (0.9 + 0.2 * rand())); }
    m.scale(w / 2, h, d / 2).rotateY(ry).translate(x, g - 0.05, z);
    m.clearGroups(); m.addGroup(0, m.index.count, 1);
    texBox(m, g); m.computeVertexNormals();
    geos.push(m);
  };
  // an ammunition niche: sandbag walls, a roof of corrugated iron under earth, its mouth facing -u (to the
  // pit), the rounds in it stacked bases out
  const IRON = col(0.16, 0.155, 0.15), BRASS = col(0.55, 0.42, 0.18);
  const niche = (x, z) => {
    const g = H(x, z), w = 1.3, d = 1.9, hgt = 0.95;
    const walls = new THREE.BoxGeometry(w, hgt, d).translate(x, g + hgt / 2 - 0.08, z);
    walls.groups.forEach((gr) => { gr.materialIndex = 0; });
    texBox(walls, g); geos.push(walls);
    boxAt(w + 0.35, 0.04, d + 0.3, x, g + hgt - 0.02, z, IRON, 0, 0.06);
    const mound = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2 + 0.25, 0.42, d / 2 + 0.25).translate(x, g + hgt - 0.05, z);
    mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); texBox(mound, g); geos.push(mound);
    // the mouth, and the rounds' bases in it: two rows of six (each a round in its case)
    boxAt(0.04, 0.6, 1.3, x - w / 2 - 0.01, g + 0.38, z, DARK);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) cylAt(0.042, 0.03, x - w / 2 - 0.03, g + 0.2 + r * 0.22, z - 0.5 + k * 0.2, BRASS, Math.PI / 2, Math.PI / 2);
    for (const sd of [-1, 1]) boxAt(0.1, 0.8, 0.1, x - w / 2 - 0.04, g + 0.38, z + sd * 0.7, TIMBER);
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
  const layers = {};
  for (const s of GUN_SPOTS) {
    const gy = H(s.x, s.z);
    // the parapet: round the front in an arc, then straight back along each side, lower towards the back
    const path = [];
    path.push([s.x - R * Math.sin(ARC), s.z + BACK]);
    for (let i = 0; i <= 14; i++) { const a = -ARC + (2 * ARC) * i / 14; path.push([s.x + R * Math.sin(a), s.z - R * Math.cos(a)]); }
    path.push([s.x + R * Math.sin(ARC), s.z + BACK]);
    // (offsets to the outside are negative, the path running round from the left; the earth's face set back
    // behind the sandbags, whose inner face is on the line: src/sandbags.js)
    const prof = [[-0.14, 0], [-0.24, 0.74], [-0.5, 0.88], [-1.2, 0.68], [-2.1, 0.22], [-2.7, 0]];
    const hScale = (i) => (i === 0 || i === path.length - 1 ? 0.55 : 1);
    const par = strip(path, prof, { mats: [0, 0, 1, 1, 1], lift: MAP.flat ? 0.005 : 0.03, jitter: 0.12, rand, hScale, uLen: 1.8 });
    geos.push(faceWay(par, prof.length, 2, new THREE.Vector3(0, 1, 0)));
    // the sandbags on its inner face (the ends left short of the recesses' back), and grass on the earth
    // behind, an old position's, thicker towards the outer foot
    const bags = (layers[s.b] ||= bagLayer(4100 + s.b.charCodeAt(0)));
    bags.wall(path, [s.x, s.z], 0.8, { gaps: [-1, 1].flatMap((sd) => [-0.3, 0.9].map((dz) => [s.x + sd * R * Math.sin(ARC), s.z + dz, 0.45, 0.52])) });
    for (let k = 0; k < 26; k++) {
      const i = Math.floor(bags.random() * (path.length - 1)), t = bags.random(), px = path[i][0] + (path[i + 1][0] - path[i][0]) * t, pz = path[i][1] + (path[i + 1][1] - path[i][1]) * t;
      const ox = px - s.x, oz = pz - s.z, ol = Math.hypot(ox, oz), d = 0.55 + Math.sqrt(bags.random()) * 2.0, x = px + ox / ol * d, z = pz + oz / ol * d;
      let y = 0; for (let j = 1; j < prof.length; j++) if (-prof[j][0] >= d) { const [a0, h0] = prof[j - 1], [a1, h1] = prof[j], f = (d + a0) / (a0 - a1); y = h0 + (h1 - h0) * f; break; }
      bags.tuft(x, z, 0.14 + bags.random() * 0.16, H(x, z) + y - 0.02);
    }
    // recesses in the side walls, with boxes of rounds in them
    for (const sd of [-1, 1]) for (const dz of [-0.3, 0.9]) {
      const x = s.x + sd * (R * Math.sin(ARC) + 0.14), z = s.z + dz;
      boxAt(0.05, 0.45, 0.8, x, gy + 0.32, z, DARK);
      boxAt(0.3, 0.22, 0.62, x - sd * 0.34, gy + 0.11, z, CRATE);
    }
    // the platform: planks laid across under the wheels
    for (let i = 0; i < 9; i++) boxAt(3.6, 0.05, 0.27, s.x, gy + 0.012, s.z - 1.1 + i * 0.3 + (rand() - 0.5) * 0.02, PLANK.clone().multiplyScalar(0.85 + rand() * 0.3), (rand() - 0.5) * 0.015);
    // a broken box or two (the empty cases' heap and the empties: src/empties.js)
    boxAt(0.55, 0.28, 0.4, s.x - 3.5, gy + 0.14, s.z + 3.6, CRATE, 0.4);
    boxAt(0.55, 0.06, 0.4, s.x - 2.4, gy + 0.03, s.z + 3.9, CRATE, -0.7);
    // the ammunition niche, at the right rear outside the parapet
    niche(s.x + 5.9, s.z + 2.7);
    // spoil heaps where men dug (the pit's floor levelled, the niche, a drain)
    spoilHeap(s.x - 6.4, s.z + 4.4 + rand() * 1.2, 1.6 + rand(), 1.1 + rand() * 0.6, 0.3 + rand() * 0.15, rand() * 3);
    if (rand() < 0.6) spoilHeap(s.x + 7.6, s.z - 1.0 - rand() * 2, 1.2 + rand() * 0.8, 0.9 + rand() * 0.4, 0.25 + rand() * 0.1, rand() * 3);
    // the worn ground: wider than the pit, churned and rutted where the gun was run in from behind
    wornGeo.push(new THREE.PlaneGeometry(21, 21).rotateX(-Math.PI / 2).translate(s.x, gy + 0.01, s.z + 2.6));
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

  for (const l of Object.values(layers)) l.finish(group);
  scene.add(group);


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
    group, placePosts,
    postsFor: (id) => posts.get(id),
    // the craters of the enemy's counter-battery fire about the positions: mostly short and over, a few
    // close (a field gun's and a 5.9-in howitzer's)
    seedCraters(craters) {
      const r2 = mulberry(1917);
      for (const [b, bat] of Object.entries(BATTERIES)) {
        for (let i = 0; i < 9; i++) {
          const x = bat.x - 1.5 * GUN_INTERVAL + (r2() - 0.5) * 110, z = bat.z + (r2() - 0.5) * 120;
          // (not on an emplacement, a dug-out, the duckboards or a command post)
          if (GUN_SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 9) || Math.abs(z - bat.z - 9.5) < 3 || Math.hypot(x - bat.x - 26, z - bat.z - 16) < 8 || !clearOfRear(bat, x, z, 6)) continue;
          craters.add(new THREE.Vector3(x, H(x, z), z), r2() < 0.7 ? { r: 1.4, d: 0.7 } : { r: 2.6, d: 1.4 }, { age: 0.15 + 0.6 * r2() });   // (from the past week or two)
        }
        // and a few close among the guns, half filled in by the detachments (shallower, older)
        for (let i = 0; i < 4; i++) {
          const x = bat.x - r2() * 3 * GUN_INTERVAL + (r2() - 0.5) * 8, z = bat.z - 9 + r2() * 30;
          if (GUN_SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 8.5) || Math.abs(z - bat.z - 9.5) < 2.5 || Math.abs(z - bat.z - 2.5) < 2.5 || Math.abs(z - bat.z - 7.5) < 2 || !clearOfRear(bat, x, z)) continue;
          craters.add(new THREE.Vector3(x, H(x, z), z), { r: 1.2 + r2() * 0.8, d: 0.35 }, { age: 0.5 + 0.3 * r2() });
        }
      }
    },
  };
}

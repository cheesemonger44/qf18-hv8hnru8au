// The village behind the German lines: a street village of the kind found all over the chalk country
// of northern France, and a target. Houses stand close along the street, gable or eaves to it, brick or
// plastered over timber and clay (torchis) and limewashed, the plaster's foot tarred black against the damp,
// under red pantiles or slate, with shuttered windows; between them garden walls with gates; behind them barns
// and farmyards on a back lane, some barns still thatched, and orchards; the church on a small square where
// the track from the front comes in; a pond at the end of the street, a calvary where it leaves the village
// (sources and what is ASSUMED: docs/village-notes.md).
//
// About a mile behind the German front line, it has been shelled: few houses whole, most with their roofs
// holed to the rafters or tiles shaken off, some broken down to ragged walls over heaps of rubble that spill
// into the street, the clay walls knocked out of their timber frames, the corners and a gable or two left
// standing. The church tower has lost its spire. The houses take more damage as they are shelled (hit,
// below): a roof holed, then the roof gone and the walls broken, then a heap of rubble. The church stays as
// it is.
//
// And it is lived in: the enemy's troops are billeted in it and work from it. No one is shown (the scope of
// the demonstration), only what they leave: stovepipes out of boarded windows (their smoke at dawn, with the
// stoves of the line: src/stoves.js), cellars sandbagged as shelters from the shells, holes in roofs
// patched with tarpaulin, firewood stacked by the doors, wagons and farm carts in the street and the yards,
// an engineers' park of timber and wire at the end of the village, screens of slashed hessian hung across
// the track where it runs towards the line in our observers' view, the board of the local commandant's
// office, and a cemetery of wooden crosses beyond the last houses.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { waterMaterial } from './water.js';
import { mulberry } from './environment.js';

export const VILLAGE_C = new THREE.Vector2(MAP.village.x, MAP.village.z);
const CHALK = MAP.id === 'downs';

// Places round the village kept for its own things (the landscape keeps its trees off them: src/landscape.js)
const VX = MAP.village.x, VZ = MAP.village.z;
export const VILLAGE_SPOTS = {
  pond: MAP.dry ? null : { x: VX - 280, z: VZ - 17, r: 10 },
  calvary: MAP.dry ? null : { x: VX + 282, z: VZ + 7, r: 3 },
  cemetery: MAP.dry ? null : { x: VX + 322, z: VZ - 34, hx: 15, hz: 11 },
  park: { x: VX - 316, z: VZ + 30, hx: 16, hz: 12 },
};
export const nearVillageSpot = (x, z, m = 4) => Object.values(VILLAGE_SPOTS).some((s) => s && (s.r ? Math.hypot(x - s.x, z - s.z) < s.r + m : Math.abs(x - s.x) < s.hx + m && Math.abs(z - s.z) < s.hz + m));

// ---------------- textures ----------------
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const stains = (g, W, Hh, rand, n, rgb, a) => {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${a * (0.3 + rand() * 0.7)})`; g.beginPath(); g.ellipse(rand() * W, rand() * Hh, 8 + rand() * 40, 6 + rand() * 30, rand() * 3, 0, 6.3); g.fill(); }
};
// chips knocked out by splinters and bullets
const chips = (g, W, Hh, rand, n, rgb) => {
  for (let i = 0; i < n; i++) { const s = 1 + rand() * 2.5; g.fillStyle = `rgba(${rgb},${0.35 + rand() * 0.45})`; g.fillRect(rand() * W, rand() * Hh, s, s * (0.6 + rand() * 0.8)); }
};
// brick in English bond, weathered: one tile 1.5 m × 0.75 m
function brickTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 128, (g, W, Hh) => {
    g.fillStyle = '#6e6458'; g.fillRect(0, 0, W, Hh);
    const rows = 11, bh = Hh / rows;
    for (let r = 0; r < rows; r++) {
      const header = r % 2 === 1, bw = header ? W / 14 : W / 7;
      for (let i = -1; i < (header ? 15 : 8); i++) {
        const k = 0.72 + rand() * 0.42, x = i * bw + (header ? bw / 2 : 0), burnt = rand() < 0.08;
        g.fillStyle = burnt ? `rgb(${70 * k | 0},${42 * k | 0},${34 * k | 0})` : `rgb(${118 * k | 0},${64 * k | 0},${46 * k | 0})`;
        g.fillRect(x + 1, r * bh + 1, bw - 2, bh - 2);
      }
    }
    stains(g, W, Hh, rand, 14, '40,34,28', 0.25);
    chips(g, W, Hh, rand, 40, '150,110,90');
  });
}
// limewash over clay on a timber frame (torchis), weathered: the wash thick and thin, patches where the
// plaster has fallen away to the clay and straw beneath and in some the timber frame showing, rain streaks,
// splinter marks; one tile 6 m × 6 m. (The foot of the wall, darker, is in the vertices: grimy below.)
function renderTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(512, 512, (g, W, Hh) => {
    g.fillStyle = '#b6ad9a'; g.fillRect(0, 0, W, Hh);
    stains(g, W, Hh, rand, 46, '166,158,140', 0.14);
    stains(g, W, Hh, rand, 20, '128,118,100', 0.08);
    for (let i = 0; i < 3; i++) {
      const x = rand() * W, y = rand() * Hh, rw = 8 + rand() * 22, rh = 6 + rand() * 16;
      g.save(); g.beginPath();
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, r = 0.65 + rand() * 0.5; g.lineTo(x + Math.cos(a) * rw * r, y + Math.sin(a) * rh * r); }
      g.closePath();
      g.fillStyle = `rgba(${130 + rand() * 16 | 0},${110 + rand() * 12 | 0},${88 + rand() * 10 | 0},0.7)`; g.fill();
      g.clip();
      if (rand() < 0.55) {   // the oak frame: studs and a brace, grey with age
        g.fillStyle = 'rgba(74,62,48,0.95)';
        for (let sx = x - rw - rand() * 16; sx < x + rw; sx += 16 + rand() * 6) g.fillRect(sx, y - rh, 5, rh * 2);
        g.save(); g.translate(x, y); g.rotate(0.65 + rand() * 0.35); g.fillRect(-rw * 1.6, -2.5, rw * 3.2, 5); g.restore();
      }
      g.strokeStyle = 'rgba(160,136,86,0.4)'; g.lineWidth = 1;
      for (let k = 0; k < 26; k++) { const px = x + (rand() - 0.5) * rw * 2, py = y + (rand() - 0.5) * rh * 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (rand() - 0.5) * 8, py + (rand() - 0.5) * 8); g.stroke(); }
      g.restore();
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(84,78,66,${0.04 + rand() * 0.08})`; g.fillRect(rand() * W, rand() * Hh * 0.4, 1 + rand() * 4, 40 + rand() * 260); }
    stains(g, W, Hh, rand, 14, '96,90,76', 0.12);
    chips(g, W, Hh, rand, 140, '110,98,80');
  });
}
// pantiles in rows, faded orange-red with lichen: one tile 1.2 m × 1.2 m
function pantileTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, W, Hh);
    const rows = 7, cols = 6, tw = W / cols, th = Hh / rows;
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const k = 0.7 + rand() * 0.4, x = i * tw, y = r * th;
      const grd = g.createLinearGradient(x, 0, x + tw, 0);
      grd.addColorStop(0, `rgb(${90 * k | 0},${42 * k | 0},${28 * k | 0})`);
      grd.addColorStop(0.45, `rgb(${150 * k | 0},${72 * k | 0},${46 * k | 0})`);
      grd.addColorStop(1, `rgb(${70 * k | 0},${34 * k | 0},${22 * k | 0})`);
      g.fillStyle = grd; g.fillRect(x + 1, y + 2, tw - 2, th - 3);
    }
    stains(g, W, Hh, rand, 18, '80,90,60', 0.25);
  });
}
// slates in courses, blue-grey: one tile 1.2 m × 1.2 m
function slateTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#1e2024'; g.fillRect(0, 0, W, Hh);
    const rows = 10, th = Hh / rows;
    for (let r = 0; r < rows; r++) for (let i = -1; i < 9; i++) {
      const k = 0.75 + rand() * 0.35, tw = W / 8, x = i * tw + (r % 2) * tw / 2;
      g.fillStyle = `rgb(${64 * k | 0},${66 * k | 0},${70 * k | 0})`; g.fillRect(x + 1, r * th + 1, tw - 2, th - 2);
    }
  });
}
// thatch, years old: grey-brown straw laid in courses down the slope, mossy and rotten in patches;
// one tile 1.2 m × 1.2 m, the straw running down the slope
function thatchTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#54483a'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 2800; i++) {
      const x = rand() * W, y = rand() * Hh, l = 6 + rand() * 18, k = 0.7 + rand() * 0.5;
      g.strokeStyle = `rgba(${118 * k | 0},${104 * k | 0},${80 * k | 0},0.5)`; g.lineWidth = 1 + rand();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 2, y + l); g.stroke();
    }
    stains(g, W, Hh, rand, 16, '46,56,34', 0.35);
    stains(g, W, Hh, rand, 10, '36,32,28', 0.3);
    for (let y = 0; y < Hh; y += 32) { g.fillStyle = 'rgba(28,24,18,0.2)'; g.fillRect(0, y, W, 3); }
  });
}
// dressed chalk and limestone, in courses of different heights, a few flints, for the church: one tile 3 m × 1.5 m
function stoneTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#6a665c'; g.fillRect(0, 0, W, Hh);
    let y = 0;
    while (y < Hh) {
      const bh = 18 + rand() * 22; let x = -rand() * 40;
      while (x < W) {
        const bw = 30 + rand() * 70, k = 0.78 + rand() * 0.3, flint = rand() < 0.1;
        g.fillStyle = flint ? `rgb(${58 * k | 0},${58 * k | 0},${60 * k | 0})` : `rgb(${158 * k | 0},${152 * k | 0},${136 * k | 0})`;
        g.fillRect(x + 2, y + 2, bw - 3 - rand() * 2, bh - 3 - rand() * 2); x += bw;
      }
      y += bh;
    }
    stains(g, W, Hh, rand, 30, '60,58,50', 0.2);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(50,48,42,${0.04 + rand() * 0.08})`; g.fillRect(rand() * W, rand() * Hh * 0.5, 2 + rand() * 4, 60 + rand() * 160); }
    chips(g, W, Hh, rand, 160, '70,66,58');
  });
}
// rubble: broken brick, plaster and slates, dust over all
function rubbleTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#6a5a4c'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 1400; i++) {
      const k = rand(), x = rand() * W, y = rand() * Hh, s = 2 + rand() * 9;
      g.fillStyle = k < 0.45 ? `rgba(${120 + rand() * 30 | 0},${58 + rand() * 20 | 0},${40 + rand() * 14 | 0},0.85)` : k < 0.7 ? `rgba(${170 + rand() * 30 | 0},${164 + rand() * 30 | 0},${146 + rand() * 30 | 0},0.7)` : k < 0.8 ? 'rgba(52,54,60,0.8)' : 'rgba(40,32,24,0.6)';
      g.save(); g.translate(x, y); g.rotate(rand() * 3); g.fillRect(-s / 2, -s / 3, s, s * 0.6); g.restore();
    }
  });
}
// the street's broken-stone surface, grey (the colour is in the vertices): one tile 2 m
function streetTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#b0aca4'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 1500; i++) {
      const x = rand() * W, y = rand() * Hh, s = 2 + rand() * 7, v = 170 + rand() * 70 | 0;
      g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.6)`;
      g.save(); g.translate(x, y); g.rotate(rand() * 3); g.fillRect(-s / 2, -s / 3, s, s * 0.7); g.restore();
    }
    stains(g, W, Hh, rand, 30, '110,104,96', 0.35);
  });
}
// hessian, slashed into strips so the wind blows through it, frayed at the foot (alpha: the cuts)
function hessianTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#7a6a4c'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < W; i += 2) { g.fillStyle = `rgba(40,32,20,${0.08 + rand() * 0.1})`; g.fillRect(i, 0, 1, Hh); g.fillRect(0, i, W, 1); }
    stains(g, W, Hh, rand, 22, '50,44,30', 0.3);
    for (let x = 4; x < W; x += 9 + rand() * 7) g.clearRect(x, Hh * (0.12 + rand() * 0.2), 1.5 + rand(), Hh);
    for (let x = 0; x < W; x += 3) g.clearRect(x, Hh - 4 - rand() * 18, 3, 30);
  });
}
// the board of the local commandant's office (the wording a commonplace of the German occupation; where
// it hangs, ASSUMED)
function signTex() {
  return canvasTex(512, 112, (g, W, Hh) => {
    g.fillStyle = '#d8d2c2'; g.fillRect(0, 0, W, Hh);
    g.strokeStyle = '#1a1814'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, Hh - 12);
    g.fillStyle = '#1a1814'; g.font = 'bold 58px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Ortskommandantur', W / 2, Hh / 2 + 3);
  });
}

// ---------------- geometry with texture coordinates in metres ----------------
// a box in a building's own frame (x along the street front, y up from the base, z outwards), its texture
// coordinates from that frame, so the brick or plaster runs on across the whole building (hs: height
// segments, so that the grime at a wall's foot can be graded in its vertices)
function box(w, h, d, x, y, z, tile = [1.5, 0.75], hs = 1) {
  const g = new THREE.BoxGeometry(w, h, d, 1, hs, 1).translate(x, y, z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const u = ay > 0.5 ? p.getX(i) : ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u / tile[0], v / tile[1]);
  }
  return g;
}
// a small piece, turned about its own middle, then placed
const piece = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
const cyl = (r, len, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
// a quad from four corners (in order round it), with texture coordinates (u, v in metres) at each
function quad(a, b, c, d, uvs, tile) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  const U = uvs.map(([u, v]) => [u / tile[0], v / tile[1]]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([...U[0], ...U[1], ...U[2], ...U[0], ...U[2], ...U[3]], 2));
  g.computeVertexNormals();
  return g;
}
const tri = (a, b, c, uvs, tile) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.flatMap(([u, v]) => [u / tile[0], v / tile[1]]), 2));
  g.computeVertexNormals();
  return g;
};
// A wall broken off ragged, along x from xs[0] to the last, its broken top at the heights ys (from the
// base), t thick, carried down to -drop; its faces at z = ±t/2
function ragged(xs, ys, t, drop, tile) {
  const pos = [], uv = [], z = t / 2;
  const U = (u, v) => [u / tile[0], v / tile[1]];
  const Q = (a, b, c, d, ua, ub, uc, ud) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); };
  const n = xs.length;
  for (let i = 0; i + 1 < n; i++) {
    const x0 = xs[i], x1 = xs[i + 1], y0 = ys[i], y1 = ys[i + 1];
    Q([x0, -drop, z], [x1, -drop, z], [x1, y1, z], [x0, y0, z], U(x0, -drop), U(x1, -drop), U(x1, y1), U(x0, y0));
    Q([x1, -drop, -z], [x0, -drop, -z], [x0, y0, -z], [x1, y1, -z], U(-x1, -drop), U(-x0, -drop), U(-x0, y0), U(-x1, y1));
    Q([x0, y0, z], [x1, y1, z], [x1, y1, -z], [x0, y0, -z], U(x0, 0), U(x1, 0), U(x1, t), U(x0, t));
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]]) {
    const x = xs[i], y = ys[i];
    Q([x, -drop, s * z], [x, -drop, -s * z], [x, y, -s * z], [x, y, s * z], U(0, -drop), U(t, -drop), U(t, y), U(0, y));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// a heap of rubble: a low dome, lumpy (the same lump at the same point, so its seams stay closed)
function lumpy(sx, sy, sz, seed, seg = 10) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(3, seg >> 1), 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(z * 50) * 78.233 + Math.round(y * 50) * 37.719 + seed) * 43758.5453;
    const k = 0.74 + 0.46 * (h - Math.floor(h));
    p.setXYZ(i, x * k, y > 0.01 ? y * k : 0, z * k);
    uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 2);
  }
  return g.scale(sx, sy, sz);
}
const smooth01 = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export function buildVillage(scene) {
  const rand0 = mulberry(1914);
  let rand = rand0;   // (each house draws from its own, so that one can be built again, worse, alone)
  const tex = {
    brick: brickTex(3), render: renderTex(4), tile: pantileTex(5), slate: slateTex(6), stone: stoneTex(7), rubble: rubbleTex(8),
    thatch: thatchTex(9), street: streetTex(10), hessian: hessianTex(11), sign: signTex(),
  };
  // (every surface coloured in its vertices as well: each house its own shade, the foot of its walls grimy)
  const mat = (map, color, side = THREE.DoubleSide, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 0.95, metalness: 0, side, vertexColors: true, ...extra });
  const MATS = {
    // (in dry country every house is mud-brick or stone under limewash: pale, almost white in the sun)
    // (in dry country 'brick' is mud-brick under a mud plaster, ochre; 'render' is limewash)
    brick: MAP.dry ? mat(tex.render, 0xb89870) : mat(tex.brick, 0xa89c90), render: mat(tex.render, MAP.dry ? 0xd6cdb8 : 0x9c968a),
    // (roofs one-sided: through a hole you see into the dark loft, not the underside of the far slope)
    tile: mat(tex.tile, 0xb4a496, THREE.FrontSide), slate: mat(tex.slate, 0xa69a8e, THREE.FrontSide, { envMapIntensity: 0.6 }), thatch: mat(tex.thatch, 0xa09078, THREE.FrontSide),
    stone: mat(tex.stone, 0x8e8a7e), rubble: mat(tex.rubble, 0x9a9082),
    wood: mat(null, 0x2a2016, THREE.DoubleSide, { roughness: 1 }),
    char: mat(null, 0x0f0c0a, THREE.DoubleSide, { roughness: 1 }),
    dark: mat(null, 0x060505, THREE.DoubleSide, { roughness: 1 }),
    // (where tiles are shaken off: one-sided, like the roof, so that it does not show through a hole from inside)
    bare: mat(null, 0x0b0a09, THREE.FrontSide, { roughness: 1 }),
    shutter: mat(null, 0xffffff, THREE.DoubleSide, { roughness: 0.9 }),
    tar: mat(null, 0x151312, THREE.DoubleSide, { roughness: 0.8 }),
    tarp: mat(null, 0x3c3d30, THREE.DoubleSide, { roughness: 1, envMapIntensity: 0.3 }),
    bag: mat(null, MAP.dry ? 0x8c8068 : 0x8a7c62),
    paint: mat(null, 0xffffff, THREE.DoubleSide, { roughness: 0.85 }),
    iron: mat(null, 0x332d27, THREE.DoubleSide, { roughness: 0.8, metalness: 0.25, envMapIntensity: 0.4 }),
    street: mat(tex.street, 0xffffff, THREE.FrontSide, { roughness: 0.97, envMapIntensity: 0.45 }),
    screen: mat(tex.hessian, 0xffffff, THREE.DoubleSide, { alphaTest: 0.5, roughness: 1 }),
    sign: mat(tex.sign, 0xffffff, THREE.DoubleSide, { roughness: 0.9 }),
    water: waterMaterial(mat(null, 0x1a1d16, THREE.FrontSide, { roughness: 0.22, envMapIntensity: 0.5 })),   // (murky, scummed; moving: src/water.js)
  };
  // windows, sills, shutters and the dark loft floors lie a few centimetres off the walls and roofs: drawn
  // a little nearer than they are, so the wall behind never shows through them at a distance
  for (const k of ['wood', 'char', 'dark', 'bare', 'shutter', 'tarp', 'sign', 'street', 'water']) Object.assign(MATS[k], { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const emptyParts = () => Object.fromEntries(Object.keys(MATS).map((k) => [k, []]));
  let parts = emptyParts();
  let frame = new THREE.Matrix4();
  const WHITE = new THREE.Color(1, 1, 1), tint = new THREE.Color(1, 1, 1);
  // colour a piece in its vertices with the tint (grime: darker towards the foot of a wall, below about
  // a metre, where the mud splashes up; y from the building's base)
  const paint = (g, grime) => {
    if (g.attributes.color) return g;
    const n = g.attributes.position.count, a = new Float32Array(n * 3), P = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = grime ? 0.6 + 0.4 * smooth01((P.getY(i) + 0.15) / 1.3) : 1;
      a[i * 3] = tint.r * k; a[i * 3 + 1] = tint.g * k; a[i * 3 + 2] = tint.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const put = (kind, g, grime = false) => { paint(g, grime); g.applyMatrix4(frame); parts[kind].push(g); };
  const withTint = (c, f) => { const keep = tint.clone(); tint.copy(c); f(); tint.copy(keep); };
  const SHUT = [new THREE.Color(0.16, 0.22, 0.17), new THREE.Color(0.2, 0.2, 0.22), new THREE.Color(0.22, 0.15, 0.1), new THREE.Color(0.25, 0.25, 0.22)];
  const coloured = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const hseg = (h) => Math.max(2, Math.ceil(h / 1.1));

  // on a slope a building stands on its highest corner, its walls carried down to the lowest
  const footing = (x, z, rot, w, d) => {
    let lo = Infinity, hi = -Infinity;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      const lx = a * w / 2, lz = b * d / 2;
      const g = H(x + Math.cos(rot) * lx + Math.sin(rot) * lz, z - Math.sin(rot) * lx + Math.cos(rot) * lz);
      lo = Math.min(lo, g); hi = Math.max(hi, g);
    }
    return { base: hi, drop: hi - lo + (MAP.flat ? 0.05 : 0.4) };
  };
  // sandbags, one by one: a bag (in the frame), and a wall of them from (x0, z0) to (x1, z1), so many courses
  const BAGC = new THREE.Color(1, 1, 1);
  const bag = (x, y, z, ry) => withTint(BAGC.clone().multiplyScalar(0.75 + rand() * 0.35), () => put('bag', piece(0.5, 0.15, 0.26, x + (rand() - 0.5) * 0.04, y + 0.075, z + (rand() - 0.5) * 0.04, 0, ry + (rand() - 0.5) * 0.14, (rand() - 0.5) * 0.06)));
  const bagWall = (x0, z0, x1, z1, y0, courses) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.5)), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let c = 0; c < courses; c++) for (let i = 0; i < n - (c % 2); i++) {
      const t = (i + 0.5 + (c % 2) * 0.5) / n;
      bag(x0 + (x1 - x0) * t, y0 + c * 0.14, z0 + (z1 - z0) * t, ry);
    }
  };
  // a pitched roof, ridge along x: each slope in strips along the ridge; `holes` lists the strips blown
  // away on each slope, where the rafters show. o.tarp: the holes patched with tarpaulins (a billet); o.strip:
  // so many patches where the blast of shells nearby has shaken the tiles or slates off
  const roof = (w, d, hr, kind, holes = [[], []], oh = 0.35, o = {}) => {
    if (kind === 'thatch') oh = 0.55;
    const n = Math.max(2, Math.round(w / 1.3)), sl = Math.hypot(d / 2 + oh, hr + oh * hr / (d / 2));
    const ye = -oh * hr / (d / 2);   // (the eaves dip below the wall top by the overhang)
    const nl = Math.hypot(d / 2 + oh, hr - ye);
    // a point on slope s, x along the ridge, t from the eaves (0) to the ridge (1), lifted off the slope
    const at = (s, x, t, lift = 0) => [x, ye + (hr - ye) * t + lift * (d / 2 + oh) / nl, s * (d / 2 + oh) * (1 - t) + lift * s * (hr - ye) / nl];
    const sheet = (s, A, B, C, D, k) => put(k, quad(...(s > 0 ? [A, B, C, D] : [B, A, D, C]), [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1]));
    for (const s of [1, -1]) {
      const missing = holes[s > 0 ? 0 : 1];
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 - oh + (w + 2 * oh) * i / n, x1 = -w / 2 - oh + (w + 2 * oh) * (i + 1) / n;
        if (missing.includes(i)) {
          // the rafters left standing (some of them)
          for (let xr = x0 + 0.3; xr < x1; xr += 0.6) if (rand() < 0.75) {
            const r = new THREE.BoxGeometry(0.09, 0.13, sl).rotateX(s * Math.atan2(hr - ye, d / 2 + oh)).translate(xr, (hr + ye) / 2, s * (d / 2 + oh) / 2);
            put('char', r);
          }
          continue;
        }
        const a = [x0, ye, s * (d / 2 + oh)], b = [x1, ye, s * (d / 2 + oh)], c = [x1, hr, 0], e = [x0, hr, 0];
        put(kind, quad(...(s > 0 ? [a, b, c, e] : [b, a, e, c]), (s > 0 ? [[x0, 0], [x1, 0], [x1, sl], [x0, sl]] : [[x1, 0], [x0, 0], [x0, sl], [x1, sl]]), [1.2, 1.2]));
      }
      // tarpaulins over the holes, sagging between the rafters, lashed down beyond the holes' edges
      if (o.tarp && missing.length) {
        const sorted = [...new Set(missing)].sort((p, q) => p - q), runs = [];
        for (const i of sorted) { if (runs.length && runs[runs.length - 1][1] === i - 1) runs[runs.length - 1][1] = i; else runs.push([i, i]); }
        for (const [i0, i1] of runs) {
          if (rand() < 0.25) continue;
          const xa = -w / 2 - oh + (w + 2 * oh) * i0 / n - 0.2, xb = -w / 2 - oh + (w + 2 * oh) * (i1 + 1) / n + 0.2;
          const X = [xa, (xa + xb) / 2, xb], T = [0.03, 0.5, 0.97];
          // (lifted clear of the rafters' tops, 0.065 m above the slope, with a sag in the middle; each sheet
          // weathered its own shade)
          withTint(WHITE.clone().multiplyScalar(0.7 + rand() * 0.6), () => {
            for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) {
              const P = (ip, iq) => at(s, X[ip], T[iq], 0.15 - (ip === 1 ? 0.035 : 0) - (iq === 1 ? 0.035 : 0));
              sheet(s, P(p, q), P(p + 1, q), P(p + 1, q + 1), P(p, q + 1), 'tarp');
            }
          });
        }
      }
    }
    if (kind !== 'thatch') for (let k = 0; k < (o.strip || 0); k++) {
      const s = rand() < 0.5 ? 1 : -1, pw = 0.5 + rand() * 1.3, ph = 0.18 + rand() * 0.3;
      const x = (rand() - 0.5) * (w - pw), t = 0.08 + rand() * (0.85 - ph);
      if (holes[s > 0 ? 0 : 1].includes(Math.floor((x + w / 2 + oh) / ((w + 2 * oh) / n)))) continue;
      sheet(s, at(s, x, t, 0.03), at(s, x + pw, t, 0.03), at(s, x + pw * (0.75 + rand() * 0.3), t + ph, 0.03), at(s, x + rand() * 0.25 * pw, t + ph, 0.03), 'bare');
    }
    if (kind === 'thatch') {
      // thatch is thick: its eaves a deep, rounded edge, its ridge a roll
      const ang = Math.atan2(hr - ye, d / 2 + oh);
      for (const s of [1, -1]) {
        const [, y, z] = at(s, 0, 0.06, -0.12);
        put('thatch', box(w + 2 * oh, 0.34, 0.7, 0, 0, 0, [1.2, 1.2]).rotateX(s * ang).translate(0, y, z));
      }
      put('thatch', cyl(0.3, w + 2 * oh - 0.2, 0, hr + 0.02, 0, 0, 0, Math.PI / 2, 10));
    } else put(kind, box(w + 2 * oh, 0.14, 0.28, 0, hr + 0.03, 0, [1.2, 1.2]));   // the ridge
  };
  // windows and a door on a face (z = zf, facing out, +z if zf > 0): dark panes, a sill, shutters standing
  // open, some hanging askew. In a billet (use): some windows boarded up or hung with sacking, the cellar's
  // window at the foot of the wall sandbagged (ground: the ground's height under the face at x)
  const openings = (w, h, zf, storeys, door, use = false, ground = () => 0) => {
    const sg = zf >= 0 ? 1 : -1, at = (o) => zf + sg * o;
    const sc = SHUT[Math.floor(rand() * SHUT.length)];
    const n = Math.max(1, Math.floor((w - 1.5) / 2.6));
    for (let st = 0; st < storeys; st++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5), y = 1.0 + st * 2.7;
      if (st === 0 && door && i === Math.floor(n / 2)) {
        put('dark', box(1.0, 2.1, 0.06, x, 1.05, at(0.02)));
        put('wood', box(1.2, 0.12, 0.1, x, 2.15, at(0.04)));
        continue;
      }
      if (rand() < 0.1) continue;
      if (st === 0 && use && rand() < 0.35) { const g0 = ground(x); bagWall(x - 0.75, at(0.2), x + 0.75, at(0.2), g0, 3 + Math.floor(rand() * 2)); }
      const r = rand();
      if (use && r < 0.3) {
        put('dark', box(0.85, 1.15, 0.05, x, y + 0.58, at(0.02)));
        for (let b = 0; b < 4; b++) if (rand() < 0.85) withTint(WHITE.clone().multiplyScalar(1.4 + rand() * 0.8), () => put('wood', piece(1.05, 0.2, 0.035, x, y + 0.14 + b * 0.29, at(0.06), 0, 0, (rand() - 0.5) * 0.12)));
      } else if (use && r < 0.45) put('tarp', box(0.85, 1.15, 0.05, x, y + 0.58, at(0.03)));
      else put('dark', box(0.85, 1.15, 0.05, x, y + 0.58, at(0.02)));
      put('wood', box(1.05, 0.08, 0.14, x, y - 0.02, at(0.06)));
      if (rand() < 0.75) for (const s of [-1, 1]) {
        const open = rand() < 0.8, askew = open && rand() < 0.12;
        put('shutter', coloured(piece(0.44, 1.2, 0.04, x + s * (open ? 0.68 : 0.22), y + 0.58 - (askew ? 0.12 : 0), at(open ? 0.05 : 0.07), 0, 0, askew ? s * (0.15 + rand() * 0.25) : 0), sc));
      }
    }
  };

  // ---------------- a house ----------------
  // (x, z): the middle of its front; face: the way its front faces (+1: +z); w along the street, d deep,
  // h to the eaves; damage 0: whole, 1: roof holed, 2: roof gone and walls broken, 3: a heap of rubble.
  // opts.rot: turned to any angle instead (its front faces (sin rot, cos rot)); opts.loft: a hole knocked
  // through the gable at local +x, at that height above the ground (an observation post in the loft);
  // opts.use: lived in (billeted); opts.sign: the commandant's board by the door
  const stoveSrc = [];
  let collecting = true;
  const house = (x, z, face, w, d, h, opts = {}) => {
    const rot = opts.rot ?? (face > 0 ? 0 : Math.PI);
    const cx = x - Math.sin(rot) * (d / 2), cz = z - Math.cos(rot) * (d / 2);   // centre: d/2 back from the front
    const { base, drop } = footing(cx, cz, rot, w, d);
    frame = new THREE.Matrix4().compose(new THREE.Vector3(cx, base, cz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(1, 1, 1));
    // the ground's height under a point of the house's own frame, from its base
    const gy = (lx, lz) => H(cx + Math.cos(rot) * lx + Math.sin(rot) * lz, cz - Math.sin(rot) * lx + Math.cos(rot) * lz) - base;
    const wall = MAP.dry ? (rand() < 0.5 ? 'render' : 'brick') : opts.wall || (rand() < 0.55 ? 'render' : 'brick'), tiles = opts.roof || (rand() < 0.65 ? 'tile' : 'slate');
    const tile = wall === 'brick' && !MAP.dry ? [1.5, 0.75] : [6, 6];
    const dmg = opts.damage ?? 0, use = !!opts.use && dmg < 3, storeys = h > 5.2 ? 2 : 1, hr = d * (tiles === 'slate' ? 0.55 : tiles === 'thatch' ? 0.62 : 0.45);
    // each house its own shade: the limewash whiter, creamier or washed with ochre; the brick redder or
    // browner; the roof's tiles newer or more faded
    const kW = 0.86 + rand() * 0.2, warm = rand();
    const wallT = wall === 'render' && !MAP.dry
      ? (rand() < 0.15 ? new THREE.Color(1.08 * kW, 0.96 * kW, 0.76 * kW) : new THREE.Color(kW * (1 + 0.05 * warm), kW * (1 + 0.01 * warm), kW * (1 - 0.08 * warm)))
      : new THREE.Color(kW * (1 + 0.06 * warm), kW, kW * (1 - 0.05 * warm));
    const roofT = WHITE.clone().multiplyScalar(0.82 + rand() * 0.3);
    if (dmg <= 1) {
      tint.copy(wallT);
      put(wall, box(w, h + drop, d, 0, (h - drop) / 2, 0, tile, hseg(h + drop)), true);
      // the plinth: on a plastered wall, tarred black against the damp (or brick)
      if (!MAP.dry && wall === 'render') { tint.copy(WHITE); put(rand() < 0.6 ? 'tar' : 'brick', box(w + 0.08, 0.55 + drop, d + 0.08, 0, (0.55 - drop) / 2, 0), true); tint.copy(wallT); }
      if (MAP.dry) {
        // a flat roof of beaten earth on poles, behind a low parapet; holed where a shell came through
        openings(w, h, d / 2, storeys, true, use, (lx) => gy(lx, d / 2));
        openings(w, h, -d / 2, Math.min(storeys, 1), false, use, (lx) => gy(lx, -d / 2));
        tint.copy(wallT);
        put('rubble', box(w - 0.1, 0.22, d - 0.1, 0, h + 0.05, 0, [3, 3]));
        for (const [ww, dd, xx, zz] of [[w, 0.25, 0, d / 2 - 0.12], [w, 0.25, 0, -d / 2 + 0.12], [0.25, d, w / 2 - 0.12, 0], [0.25, d, -w / 2 + 0.12, 0]]) put(wall, box(ww, 0.55, dd, xx, h + 0.27, zz, tile));
        if (dmg === 1) put('dark', box(1.6 + rand() * 1.5, 0.05, 1.4 + rand(), (rand() - 0.5) * (w - 3), h + 0.17, (rand() - 0.5) * (d - 2.5)));
        // some roofed with a low dome over the main room
        else if (rand() < 0.3) put(wall, new THREE.SphereGeometry(Math.min(w, d) * 0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate((rand() - 0.5) * (w - Math.min(w, d)) * 0.6, h + 0.15, 0));
        if (use && rand() < 0.4) bagWall(-w / 2 + 0.6, -d / 2 - 0.4, -w / 2 + 2.6, -d / 2 - 0.4, gy(-w / 2 + 1.6, -d / 2 - 0.4), 4);
        return;
      }
      // the gables
      for (const s of [-1, 1]) put(wall, tri([s * w / 2, h, -s * d / 2], [s * w / 2, h, s * d / 2], [s * w / 2, h + hr, 0], [[-d / 2, h], [d / 2, h], [0, h + hr]], tile));
      if (opts.loft) {
        // the observers' hole, the tiles of the gable's edge knocked about round it, and the barn's own
        // loft door below it (where the hay went in)
        put('dark', box(0.08, 0.9, 1.4, w / 2 + 0.02, opts.loft - (base - H(cx, cz)), 0.25));
        put('dark', box(0.08, 1.6, 1.3, w / 2 + 0.02, h - 0.3, -1.6));
        put('wood', box(0.12, 0.1, 1.5, w / 2 + 0.06, h - 1.15, -1.6));
      }
      openings(w, h, d / 2, storeys, true, use, (lx) => gy(lx, d / 2));
      openings(w, h, -d / 2, Math.min(storeys, 1), false, use, (lx) => gy(lx, -d / 2));
      if (use) billet(w, d, h, gy, opts.sign);
      frame.multiply(new THREE.Matrix4().makeTranslation(0, h, 0));
      tint.copy(roofT);
      // tiles shaken off: many on a holed roof, a few even on a whole one
      const strip = tiles === 'thatch' ? 0 : dmg === 1 ? 2 + Math.floor(rand() * 6) : rand() < 0.55 ? 1 + Math.floor(rand() * 3) : 0;
      if (dmg === 1) {
        // a hole or two blown through the roof
        const n = Math.max(2, Math.round(w / 1.3)), holes = [[], []];
        for (let k = 0; k < 1 + Math.floor(rand() * 3); k++) { const sd = rand() < 0.6 ? 0 : 1, i0 = Math.floor(rand() * (n - 1)), len = 2 + Math.floor(rand() * Math.min(4, n - 2)); for (let i = i0; i < Math.min(n, i0 + len); i++) holes[sd].push(i); }
        put('char', box(w - 0.3, 0.06, d - 0.3, 0, 0.02, 0));   // the loft floor, dark, seen through the holes
        roof(w, d, hr, tiles, holes, undefined, { tarp: use, strip });
      } else roof(w, d, hr, tiles, undefined, undefined, { strip });
      // the chimney (whole houses only)
      tint.copy(wallT);
      if (dmg === 0 || rand() < 0.5) put('brick', box(0.7, 1.6 + hr, 0.7, w * 0.3 * (rand() < 0.5 ? 1 : -1), hr * 0.5, -d * 0.15));
      return;
    }
    // Broken: the walls broken off ragged, standing highest at the corners, where the walls brace each
    // other, from a man's height to the eaves; bites out of them where windows were; here and there a gable
    // still standing to its peak; a burnt house blackened. Of a plastered house's walls, some are only the
    // timber frame now, the clay knocked out of it.
    const burnt = !MAP.dry && (tiles === 'thatch' || rand() < 0.22);
    tint.copy(burnt ? wallT.clone().multiplyScalar(0.55) : wallT);
    const t = wall === 'brick' ? 0.42 : 0.32;
    const CH = [0, 1, 2, 3].map(() => (dmg === 2 ? h * (0.4 + 0.6 * rand()) : 0.4 + rand() * 1.5));
    const gable = !MAP.dry && dmg === 2 && rand() < 0.35 ? (rand() < 0.5 ? 1 : 3) : -1;
    // wall k runs from corner k to corner k+1 (round from the front left: -x+z, +x+z, +x-z, -x-z)
    const XF = [[0, 0, d / 2 - t / 2], [Math.PI / 2, w / 2 - t / 2, 0], [Math.PI, 0, -d / 2 + t / 2], [-Math.PI / 2, -w / 2 + t / 2, 0]];
    for (let k = 0; k < 4; k++) {
      const len = k % 2 ? d : w, n = Math.max(3, Math.round(len / 0.6)), xs = [], ys = [];
      // the broken top: a wandering line, smoothed (masonry breaks away in lumps and steps, not in teeth), with
      // here and there a deeper bite where a shell or a splinter took a piece out
      let v = rand();
      const raw = [];
      for (let i = 0; i <= n; i++) {
        xs.push(-len / 2 + len * i / n + (i > 0 && i < n ? (rand() - 0.5) * (len / n) * 0.6 : 0));
        v = Math.min(1, Math.max(0, v + (rand() - 0.5) * 0.4));
        raw.push(dmg === 2 ? 0.5 + v * h * 0.7 : 0.25 + v * 1.1);
      }
      const sm = raw.map((y, i) => (i === 0 || i === n ? y : 0.25 * raw[i - 1] + 0.5 * y + 0.25 * raw[i + 1]));
      for (let i = 1; i < n - 1; i++) if (rand() < 0.07) { const f = 0.45 + rand() * 0.2; sm[i] *= f; sm[i + 1] *= f + 0.15; i++; }
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        let y = sm[i];
        y = Math.max(y, CH[k] - len * u * (0.8 + rand() * 0.5), CH[(k + 1) % 4] - len * (1 - u) * (0.8 + rand() * 0.5));
        if (k === gable) y = Math.max(y, h + hr * (1 - Math.abs(2 * u - 1)) - (rand() < 0.2 ? rand() * 1.4 : rand() * 0.25));
        ys.push(Math.max(0.2, y));
      }
      const [ry, tx, tz] = XF[k];
      const place = (g) => g.rotateY(ry).translate(tx, 0, tz);
      if (wall === 'render' && !MAP.dry && dmg === 2 && k !== gable && rand() < 0.45) {
        // the frame: posts, the sill and a rail, a brace, some broken short; the clay left low between them
        const yAt = (xq) => { let i = 0; while (i < xs.length - 2 && xs[i + 1] < xq) i++; const f = (xq - xs[i]) / (xs[i + 1] - xs[i] || 1); return ys[i] + (ys[i + 1] - ys[i]) * Math.min(1, Math.max(0, f)); };
        withTint(burnt ? WHITE.clone().multiplyScalar(0.35) : WHITE.clone().multiplyScalar(1.5), () => {
          for (let xq = -len / 2 + 0.08; xq <= len / 2; xq += 0.85 + rand() * 0.2) {
            if (rand() < 0.18) continue;
            const ph = Math.max(0.4, yAt(xq) * (rand() < 0.25 ? 0.4 + rand() * 0.4 : 1));
            put(burnt ? 'char' : 'wood', place(piece(0.15, ph + drop, 0.15, xq, (ph - drop) / 2, 0)));
          }
          put(burnt ? 'char' : 'wood', place(piece(len, 0.18, 0.17, 0, 0.1, 0)));
          const rail = 1.5 + rand() * 0.3;
          if (Math.min(...ys) > rail) put('wood', place(piece(len * (0.5 + rand() * 0.5), 0.14, 0.15, (rand() - 0.5) * len * 0.3, rail, 0)));
          put(burnt ? 'char' : 'wood', place(piece(Math.min(2.2, len * 0.5), 0.13, 0.13, (rand() - 0.5) * len * 0.5, 0.9, 0, 0, 0, 0.6 * (rand() < 0.5 ? 1 : -1))));
        });
        put(wall, place(ragged(xs, ys.map((y) => Math.min(y, 0.3 + rand() * 0.7)), t, drop, tile)), true);
      } else put(wall, place(ragged(xs, ys, t, drop, tile)), true);
      // the chimney stack up the standing gable
      if (k === gable && rand() < 0.6) put('brick', place(box(0.7, 1.4, 0.6, 0, h + hr - 0.3, -0.35)));
    }
    // the first floor's joists, broken, hanging out of the walls (two-storeyed houses)
    if (dmg === 2 && storeys === 2) for (let j = 0; j < 3 + Math.floor(rand() * 3); j++) {
      const xj = (rand() - 0.5) * (w - 1), len = 1.2 + rand() * 1.8, sag = 0.15 + rand() * 0.6;
      put('char', piece(0.12, 0.2, len, xj, 2.7 - Math.sin(sag) * len / 2, d / 2 - t - Math.cos(sag) * len / 2, -sag));
    }
    // the rubble: a heap inside, the fallen walls spilling out over the front into the street and the
    // yard behind, broken brick, tiles and lumps of wall thrown about; the roof's timbers among it, some
    // leaning against the walls
    tint.copy(WHITE);
    put('rubble', lumpy(w * 0.5 + 0.6, dmg === 3 ? h * 0.32 : 1.1 + rand() * 0.8, d * 0.5 + 0.6, rand() * 100).translate(0, -0.2, 0));
    put('rubble', lumpy(w * (0.28 + rand() * 0.15), (dmg === 3 ? 0.8 : 0.45) + rand() * 0.35, 1.5 + rand() * 0.8, rand() * 100, 8).translate((rand() - 0.5) * w * 0.4, gy(0, d / 2 + 0.6) - 0.15, d / 2 + 0.5));
    put('rubble', lumpy(w * 0.25, 0.4 + rand() * 0.3, 1.2, rand() * 100, 8).translate((rand() - 0.5) * w * 0.5, gy(0, -d / 2 - 0.5) - 0.15, -d / 2 - 0.4));
    for (let k = 0; k < 22; k++) {
      const fx = (rand() - 0.5) * (w + 3), fz = rand() < 0.65 ? d / 2 + rand() * 4.5 : -d / 2 - rand() * 3, y0 = gy(fx, fz), r = rand();
      if (r < 0.35) withTint(wallT.clone().multiplyScalar(0.62), () => put(wall, box(0.25 + rand() * 0.4, 0.16 + rand() * 0.25, 0.25 + rand() * 0.35, 0, 0, 0, tile).rotateY(rand() * 3).rotateZ((rand() - 0.5) * 0.7).rotateX((rand() - 0.5) * 0.5).translate(fx, y0 + 0.06, fz)));
      else if (r < 0.65) put('rubble', new THREE.DodecahedronGeometry(0.18 + rand() * 0.3, 0).scale(1, 0.6, 1).translate(fx, y0 + 0.04, fz));
      else if (r < 0.85) withTint(roofT, () => put(MAP.dry || tiles === 'thatch' ? 'rubble' : tiles === 'slate' ? 'slate' : 'tile', piece(0.32, 0.025, 0.24, fx, y0 + 0.03, fz, (rand() - 0.5) * 0.4, rand() * 3, (rand() - 0.5) * 0.4)));
      else put('char', piece(0.12, 0.15, 1 + rand() * 2.5, fx, y0 + 0.1, fz, (rand() - 0.5) * 0.3, rand() * 3, 0));
    }
    for (let k = 0; k < 3; k++) put('char', new THREE.BoxGeometry(0.15, 0.18, d * (0.6 + rand() * 0.5)).rotateX(0.3 + rand() * 0.5).rotateY(rand() * 3).translate((rand() - 0.5) * w * 0.6, 1.0, (rand() - 0.5) * d * 0.4));
    if (dmg === 2) for (let k = 0; k < 2; k++) if (rand() < 0.6) {
      // a rafter fallen against a wall
      const lean = 0.7 + rand() * 0.4, len = 3 + rand() * 2, sx = rand() < 0.5 ? 1 : -1;
      put('char', piece(0.1, len, 0.14, sx * (w / 2 - t - Math.sin(lean) * len / 2), Math.cos(lean) * len / 2, (rand() - 0.5) * (d - 2), 0, 0, -sx * lean));
    }
    // a cellar still used under the ruin: its entrance cleared through the rubble behind and sandbagged
    // round, a stovepipe up through the heap
    if (use && dmg === 2) {
      const ex = (rand() - 0.5) * (w - 4), g0 = gy(ex, -d / 2 - 1.3);
      cellarSteps(ex, -d / 2 - 0.2, g0, -1);
      if (!MAP.dry && rand() < 0.6) stovepipe(ex + 1.5, 0.3, -d / 2 + 1.2, 2.2 + rand() * 0.6);
    }
  };
  // steps down to a cellar, going down towards the wall at z0 from outside it (sg: the way out from the
  // wall, ±1 along z), with a low wall of sandbags round them and a sheet of corrugated iron over the top
  const cellarSteps = (x, z0, g0, sg) => {
    const z1 = z0 + sg * 2.1;
    tint.copy(WHITE);
    put('dark', piece(1.0, 0.04, 1.9, x, g0 + 0.02, (z0 + z1) / 2));
    bagWall(x - 0.78, z0, x - 0.78, z1, g0, 4);
    bagWall(x + 0.78, z0, x + 0.78, z1, g0, 4);
    bagWall(x - 0.78, z1 + sg * 0.2, x + 0.78, z1 + sg * 0.2, g0, 3);
    put('wood', piece(0.12, 1.3, 0.12, x - 0.55, g0 + 0.45, z0 + sg * 0.1));
    put('wood', piece(0.12, 1.3, 0.12, x + 0.55, g0 + 0.45, z0 + sg * 0.1));
    put('wood', piece(1.3, 0.14, 0.14, x, g0 + 1.05, z0 + sg * 0.1));
    put('iron', piece(1.8, 0.025, 1.3, x, g0 + 0.78, z0 + sg * 0.75, sg * 0.12, 0, 0));
  };
  // a stovepipe: out of the wall (or up out of a heap), up past the eaves, a cap on it; its smoke at dawn
  const stovepipe = (x, y0, z, top, sg = 0) => {
    tint.copy(WHITE);
    if (sg) put('iron', cyl(0.06, 0.55, x, y0, z - sg * 0.27, Math.PI / 2));
    put('iron', cyl(0.06, top - y0, x, (top + y0) / 2, z));
    put('iron', new THREE.ConeGeometry(0.13, 0.12, 8).translate(x, top + 0.12, z));
    if (collecting) { const p = new THREE.Vector3(x, top + 0.25, z).applyMatrix4(frame); stoveSrc.push({ x: p.x, y: p.y, z: p.z, k: 0.7 }); }
  };
  // what the billeted men leave about a house: the stovepipe of their stove, firewood stacked against the
  // back wall, a cellar's steps sandbagged, the commandant's board
  const billet = (w, d, h, gy, sign) => {
    if (!MAP.dry && rand() < 0.45) {
      const sg = rand() < 0.5 ? 1 : -1, px = (rand() - 0.5) * (w - 2.5);
      stovepipe(px, 1.7, sg * (d / 2 + 0.55), h + 0.5, sg);
    }
    if (!MAP.dry && rand() < 0.4) withTint(WHITE.clone().multiplyScalar(2.2), () => {
      const x0 = (rand() - 0.5) * (w - 3), g0 = gy(x0, -d / 2 - 0.5);
      for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - r; i++) {
        const lr = 0.06 + rand() * 0.04;
        put('wood', cyl(lr, 0.9 + rand() * 0.2, x0 - 0.8 + (i + r * 0.5) * 0.19, g0 + 0.08 + r * 0.16, -d / 2 - 0.5 + (rand() - 0.5) * 0.08, Math.PI / 2, 0, 0, 6));
      }
    });
    if (rand() < 0.3) { const ex = (rand() < 0.5 ? 1 : -1) * (w / 2 - 1.3); cellarSteps(ex, -d / 2 - 0.15, gy(ex, -d / 2 - 1.2), -1); }
    if (sign) { tint.copy(WHITE); put('sign', new THREE.PlaneGeometry(1.9, 0.42).translate(1.9, 2.55, d / 2 + 0.05)); }
  };
  // a garden wall between houses, along the street, with a gateway
  const gardenWall = (x0, x1, z, face) => {
    if (x1 - x0 < 1.5) return;
    frame = new THREE.Matrix4().makeTranslation(0, 0, 0);
    const len = x1 - x0, gate = len > 4 ? x0 + len * (0.3 + rand() * 0.4) : null;
    for (const [a, b] of gate ? [[x0, gate - 1.3], [gate + 1.3, x1]] : [[x0, x1]]) {
      if (b - a < 0.4) continue;
      const cx = (a + b) / 2, hgt = rand() < 0.25 ? 0.6 + rand() * 0.6 : 1.8;   // (some knocked down)
      const g = box(b - a, hgt + 0.5, 0.35, 0, (hgt - 0.5) / 2, 0);
      g.translate(cx, H(cx, z), z);
      tint.setScalar(0.85 + rand() * 0.2);
      put('brick', g);
    }
    tint.copy(WHITE);
  };

  // ---------------- the street ----------------
  const V = VILLAGE_C, track = MAP.trackX(V.y);
  // (few houses whole, many holed, nearly half broken down or heaps: ASSUMED)
  const DMG = () => { const k = rand(); return k < 0.15 ? 0 : k < 0.55 ? 1 : k < 0.85 ? 2 : 3; };
  // billeted: most of the houses with a roof, some of the broken ones (in their cellars)
  const USE = (dmg) => rand() < (dmg <= 1 ? 0.6 : dmg === 2 ? 0.3 : 0);
  const houses = [];
  const addHouse = (x, z, face, w, d, h, o) => houses.push({ a: [x, z, face, w, d, h], o, dmg: o.damage, seed: 7000 + houses.length * 131, cx: x, cz: z - face * d / 2, r: Math.max(w, d) / 2 });
  for (const side of [-1, 1]) {
    // each side of the street: houses close along it, fronts 2–4 m back from the roadway, with walls between
    let x = V.x - 245 + rand() * 6;
    const front = V.y + side * 5;
    while (x < V.x + 255) {
      const w = 7 + rand() * 6, gap = rand() < 0.35 ? 0.2 : 2 + rand() * 7;
      const xc = x + w / 2;
      const square = side > 0 && Math.abs(xc - V.x) < 34;             // the church and its square
      const crossing = Math.abs(xc - track) < 10 || Math.abs(xc - V.x) < 6;   // the crossroads
      if (!square && !crossing) {
        const zf = front + side * (rand() * 2.5), dmg = DMG();
        addHouse(xc, zf, -side, w, 6 + rand() * 3, 4.8 + rand() * 2.6, { damage: dmg, use: USE(dmg) });
        gardenWall(x + w + 0.2, x + w + gap - 0.2, front + side * 0.5, -side);
      }
      x += w + gap;
    }
  }
  // the back lane: barns and farmyards, gable-end on, behind the houses on the far side; some barns still
  // thatched (the old roof of the country, giving way to tiles: ASSUMED one in three)
  for (let i = 0; i < 12; i++) {
    const x = V.x - 200 + i * 36 + (rand() - 0.5) * 10;
    if (Math.abs(x - track) < 14) continue;
    const dmg = DMG();
    addHouse(x, V.y - 32 - rand() * 6, 1, 14 + rand() * 6, 7 + rand() * 2, 5 + rand() * 1.5, { wall: rand() < 0.5 ? 'brick' : 'render', roof: !MAP.dry && rand() < 0.35 ? 'thatch' : 'tile', damage: dmg, use: USE(dmg) });
  }
  // the commandant's office: the house on the street opposite the church, kept with its roof (not in dry country)
  if (!MAP.dry) {
    const cand = houses.filter((hs) => hs.a[2] === 1 && Math.abs(hs.a[1] - V.y) < 12).sort((p, q) => Math.abs(p.a[0] - V.x) - Math.abs(q.a[0] - V.x))[0];
    if (cand) { cand.dmg = Math.min(cand.dmg, 1); cand.o = { ...cand.o, damage: cand.dmg, use: true, sign: true }; }
  }
  const clearOfHouses = (x, z, m = 1.5) => houses.every((hs) => Math.hypot(x - hs.cx, z - hs.cz) > hs.r + m);

  // ---------------- the church (or, in dry country, the mosque) ----------------
  if (MAP.dry) {
    // a square prayer hall under a dome, a porch along its front, and a slim minaret with its balcony,
    // the top of it shot away
    const cx = V.x, cz = V.y + 26;
    const { base: y0, drop } = footing(cx, cz, 0, 30, 18);
    frame = new THREE.Matrix4().makeTranslation(cx, y0, cz);
    const st = [3, 3];
    put('render', box(14, 8 + drop, 14, 0, (8 - drop) / 2, 0, st, hseg(8 + drop)), true);
    put('render', new THREE.SphereGeometry(6.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(0, 8, 0));
    put('dark', box(3.0, 2.0, 0.1, -1.5, 13.0, 0).rotateY(0.3));   // a shell-hole in the dome
    put('render', box(14, 4.2 + drop, 5, 0, (4.2 - drop) / 2, 9.5, st, hseg(4.2 + drop)), true);
    for (let i = 0; i < 4; i++) put('dark', box(1.8, 2.6, 0.1, -4.5 + i * 3, 1.3, 12.05));   // the arches of the porch
    for (let i = 0; i < 3; i++) put('dark', box(1.0, 2.0, 0.1, -4 + i * 4, 5.2, -7.05));
    const mx = 9.5, mz = -5;
    put('render', new THREE.CylinderGeometry(1.0, 1.2, 17 + drop, 12).translate(mx, (17 - drop) / 2, mz));
    put('render', new THREE.CylinderGeometry(1.7, 1.4, 0.6, 12).translate(mx, 14.5, mz));   // the balcony
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, hh = 0.6 + rand() * 1.8; put('render', box(0.7, hh, 0.5, mx + Math.cos(a) * 0.75, 17 + hh / 2, mz + Math.sin(a) * 0.75).rotateY(0)); }
    put('rubble', lumpy(3.5, 1.2, 3, 7, 10).translate(mx + 4, 0, mz - 3));
    for (const [w2, x2, z2, ry] of [[40, 0, 15, 0], [40, 0, -12, 0], [27, -20, 1.5, Math.PI / 2], [27, 20, 1.5, Math.PI / 2]]) {
      const g = box(w2, 1.8, 0.6, 0, 0.7, 0, st); g.rotateY(ry); g.translate(x2, 0, z2); put('render', g);
    }
  } else {
    const cx = V.x, cz = V.y + 26;
    const { base: y0, drop } = footing(cx, cz, 0, 46, 12);
    frame = new THREE.Matrix4().makeTranslation(cx, y0, cz);
    const st = [3, 1.5];
    // the nave, its roof holed, a shell's breach in its south wall; the chancel
    put('stone', box(26, 10 + drop, 11, 0, (10 - drop) / 2, 0, st, hseg(10 + drop)), true);
    for (const s of [-1, 1]) put('stone', tri([s * 13, 10, -s * 5.5], [s * 13, 10, s * 5.5], [s * 13, 16, 0], [[-5.5, 10], [5.5, 10], [0, 16]], st));
    for (let i = 0; i < 4; i++) put('dark', box(1.4, 3.6, 0.1, -8 + i * 5.5, 5.5, 5.55));   // the tall windows, their glass gone
    for (let i = 0; i < 4; i++) put('dark', box(1.4, 3.6, 0.1, -8 + i * 5.5, 5.5, -5.55));
    put('dark', box(2.8, 3.4, 0.12, -5.2, 1.6, 5.57));
    put('rubble', lumpy(2.6, 0.9, 1.7, 3, 9).translate(-5.2, -0.15, 6.4));
    { const keep = frame.clone(); frame.multiply(new THREE.Matrix4().makeTranslation(0, 10, 0)); put('char', box(25.6, 0.06, 10.6, 0, 0.02, 0)); roof(26, 11, 6, 'slate', [[4, 5, 6, 7, 8], [11, 12, 13]], 0.3, { strip: 6 }); frame = keep; }
    { const keep = frame.clone(); frame.multiply(new THREE.Matrix4().makeTranslation(17.5, 0, 0)); put('stone', box(9, 8 + drop, 8, 0, (8 - drop) / 2, 0, st, hseg(8 + drop)), true); frame.multiply(new THREE.Matrix4().makeTranslation(0, 8, 0)); roof(9, 8, 4.2, 'slate', undefined, undefined, { strip: 3 }); frame = keep; }
    // the west tower: its spire gone, its top broken off ragged (highest at the corners), a shell-hole in its face
    const tx = -16.5, TH = 17;
    put('stone', box(7.5, TH + drop, 7.5, tx, (TH - drop) / 2, 0, st, hseg(TH + drop)), true);
    put('rubble', box(6.6, 0.3, 6.6, tx, TH + 0.1, 0, [3, 3]));
    {
      const CP = [0, 1, 2, 3].map(() => 1.5 + rand() * 3.5);
      for (let k = 0; k < 4; k++) {
        const n = 10, xs = [], ys = []; let v = rand();
        for (let i = 0; i <= n; i++) {
          const u = i / n; v = Math.min(1, Math.max(0, v + (rand() - 0.5) * 0.6));
          xs.push(-3.75 + 7.5 * u);
          ys.push(Math.max(0.3 + v * 1.6, CP[k] - 7.5 * u * (0.9 + rand() * 0.4), CP[(k + 1) % 4] - 7.5 * (1 - u) * (0.9 + rand() * 0.4)));
        }
        const a = k * Math.PI / 2;
        put('stone', ragged(xs, ys, 0.9, 0, st).rotateY(a).translate(tx + 3.3 * Math.sin(a), TH, 3.3 * Math.cos(a)));
      }
    }
    put('dark', box(1.0, 2.6, 0.1, tx, 13, 3.8)); put('dark', box(2.2, 1.8, 0.1, tx - 1.2, 9, -3.8));
    put('dark', box(1.6, 3.2, 0.1, tx - 3.8, 2.0, 0).rotateY(Math.PI / 2));
    // the fallen spire's rubble beside it; the churchyard wall, broken in places, and the graves in it,
    // iron crosses and stones, some knocked askew
    frame = new THREE.Matrix4().makeTranslation(cx, y0, cz);
    put('rubble', lumpy(5, 1.8, 4, 11, 10).translate(tx - 7, 0, 3));
    for (const [w2, x2, z2, ry] of [[52, 0, 14, 0], [52, 0, -14, 0], [28, -26, 0, Math.PI / 2], [28, 26, 0, Math.PI / 2]]) {
      const n = Math.round(w2 / 3);
      for (let i = 0; i < n; i++) {
        if (z2 > 0 && i === Math.floor(n / 2)) continue;   // (the gate, on the square)
        if (rand() < 0.2) continue;
        const hgt = rand() < 0.2 ? 0.5 + rand() * 0.5 : 1.5, lx = -w2 / 2 + (i + 0.5) * w2 / n;
        const g = box(w2 / n + 0.02, hgt, 0.5, lx, hgt / 2 - 0.3, 0, st); g.rotateY(ry); g.translate(x2, 0, z2); put('stone', g);
      }
    }
    for (let i = 0; i < 26; i++) {
      const gx = -22 + rand() * 44, gz = (rand() < 0.5 ? 1 : -1) * (7 + rand() * 4.5);
      if (gx < -12 && gx > -21) continue;
      const lean = rand() < 0.3 ? (rand() - 0.5) * 0.8 : (rand() - 0.5) * 0.1;
      if (rand() < 0.6) { put('iron', piece(0.05, 1.1, 0.05, gx, 0.45, gz, 0, 0, lean)); put('iron', piece(0.45, 0.05, 0.05, gx - Math.sin(lean) * 0.25, 0.75, gz, 0, 0, lean)); }
      else put('stone', piece(0.7, 0.9, 0.14, gx, 0.35, gz, lean, (rand() - 0.5) * 0.2, 0));
      put('stone', piece(0.8, 0.1, 1.9, gx, 0.02, gz + (gz > 0 ? 1.0 : -1.0), 0, 0, 0));
    }
  }

  // ---------------- the farm behind our line ----------------
  // A courtyard farm of the country: the house, the barn and the cart shed round a yard, a wall closing
  // it. A few hundred yards behind our front line, within reach of every gun the enemy has, it has been
  // shelled to a ruin: the house's roof gone and its walls broken, the cart shed knocked down, the yard wall
  // down in long stretches, rubble in the yard, the ricks long gone. On the farmland the barn still stands,
  // its roof holed, for its loft is an observation post (the Farm OP, src/maps.js), looking out over the
  // line through a hole knocked in the gable end; elsewhere it is broken like the rest. The barn is
  // plastered over timber and clay and limewashed, the house brick (materials and damage ASSUMED).
  {
    const keepRand = rand;
    rand = mulberry(1913);
    const F = MAP.farm, R = 0.3;
    const front = (cx, cz, rot, d) => [cx + Math.sin(rot) * d / 2, cz + Math.cos(rot) * d / 2];
    const op = (MAP.ops || []).find((o) => o.kind === 'loft');
    collecting = false;
    { const [x, z] = front(F.x, F.z, R, 7); house(x, z, 1, 12, 7, 6.5, { rot: R, wall: 'brick', roof: 'tile', damage: 2 }); }
    { const rb = R + Math.PI / 2, [x, z] = front(F.x + 22, F.z - 14, rb, 10); house(x, z, 1, 22, 10, 7, { rot: rb, wall: 'render', roof: 'tile', damage: op ? 1 : 2, loft: op ? op.eye : null }); }
    { const [x, z] = front(F.x - 6, F.z - 24, R, 6); house(x, z, 1, 14, 6, 4, { rot: R, wall: 'brick', roof: 'tile', damage: 3 }); }
    collecting = true;
    // the yard's wall, brick, broken down in places; a gateway on the side away from the line
    frame = new THREE.Matrix4();
    tint.copy(WHITE);
    const yard = [[-8, 6], [34, 6], [34, -30], [-14, -30]];
    for (let k = 0; k < yard.length; k++) {
      const [ax, az] = yard[k], [bx, bz] = yard[(k + 1) % yard.length], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 3);
      for (let i = 0; i < n; i++) {
        if (k === 0 && Math.abs(i - n * 0.55) < 1) continue;   // (the gateway)
        if (rand() < 0.35) continue;                          // (knocked down)
        const t = (i + 0.5) / n, lx = ax + (bx - ax) * t, lz = az + (bz - az) * t;
        const wx = F.x + Math.cos(R) * lx + Math.sin(R) * lz, wz = F.z - Math.sin(R) * lx + Math.cos(R) * lz;
        const hgt = rand() < 0.45 ? 0.3 + rand() * 0.9 : 2.0;
        const g = box(L / n + 0.02, hgt + 0.5, 0.35, 0, (hgt - 0.5) / 2, 0);
        g.rotateY(R - Math.atan2(bz - az, bx - ax)); g.translate(wx, H(wx, wz), wz);
        put('brick', g);
      }
    }
    // rubble: the fallen walls in heaps in the yard and against the buildings, broken brick and tile
    for (const [lx, lz, sx, sz] of [[4, -4, 5, 3.5], [-3, -18, 6, 4], [22, -2, 3.5, 2.5], [10, -26, 4, 3], [30, -20, 3, 4], [-11, -8, 3, 2.5]]) {
      const wx = F.x + Math.cos(R) * lx + Math.sin(R) * lz, wz = F.z - Math.sin(R) * lx + Math.cos(R) * lz;
      put('rubble', lumpy(sx * (0.8 + rand() * 0.4), 0.6 + rand() * 0.7, sz, rand() * 100, 9).rotateY(R + rand()).translate(wx, H(wx, wz) - 0.1, wz));
    }
    rand = keepRand;
  }

  // ---------------- the village in use, and its street ----------------
  frame = new THREE.Matrix4();
  tint.copy(WHITE);
  // The street: broken stone on the earth, cambered, two ruts worn in it, earth shoulders and grass verges
  // up to the house fronts; mud carried over it in patches by the wheels; brick dust and broken tile in
  // front of the ruined houses. On the downs its stone is chalk and flint, white; in dry country beaten earth.
  {
    const half = [[0, 0.12, 'M'], [0.55, 0.115, 'M'], [0.9, 0.075, 'M'], [1.2, 0.075, 'M'], [1.55, 0.11, 'M'], [2.2, 0.09, 'E'], [2.8, 0.05, 'E'], [3.5, 0.0, 'V']];
    const prof = [...half.slice(1).reverse().map(([o, h, k]) => [-o, h, k]), ...half];
    const COL = MAP.dry ? { M: [0.36, 0.3, 0.21], E: [0.32, 0.265, 0.19], V: [0.27, 0.225, 0.16] }
      : CHALK ? { M: [0.4, 0.385, 0.35], E: [0.2, 0.18, 0.15], V: [0.1, 0.11, 0.06] }
        : { M: [0.16, 0.13, 0.098], E: [0.13, 0.1, 0.07], V: [0.09, 0.1, 0.05] };
    const MUD = MAP.dry ? COL.E : CHALK ? [0.22, 0.2, 0.17] : [0.11, 0.085, 0.06], DUST = [0.24, 0.13, 0.09];
    const ruinsBy = houses.filter((hs) => hs.dmg >= 2 && Math.abs(hs.a[1] - V.y) < 12);
    const pos = [], uv = [], cl = [], idx = [], nP = prof.length;
    let rows = 0;
    for (let x = V.x - 385; x <= V.x + 405; x += 2, rows++) {
      for (const [o, hh, k] of prof) {
        const z = V.y + o;
        pos.push(x, H(x, z) + hh + 0.012, z); uv.push(o / 2, x / 2);
        const rut = Math.abs(Math.abs(o) - 1.05) < 0.2 ? 0.7 : 1;
        const m = Math.max(0, Math.sin(x / 7.3 + o * 0.8) * Math.sin(x / 3.1 - o * 1.6) * 1.4 - 0.1) * (k === 'V' ? 0.3 : 1);
        let c = COL[k].map((v, j) => v + (MUD[j] - v) * Math.min(1, m));
        const ruin = ruinsBy.find((hs) => Math.abs(x - hs.a[0]) < hs.a[3] / 2 + 2 && Math.sign(o || 1) === Math.sign(hs.a[1] - V.y));
        if (ruin && Math.abs(o) > 1.2) c = c.map((v, j) => v + (DUST[j] - v) * 0.4);
        const k2 = rut * (0.9 + 0.2 * Math.sin(x * 1.7 + o * 3.1) * Math.sin(x * 0.37));
        cl.push(c[0] * k2, c[1] * k2, c[2] * k2);
      }
      if (rows > 0) for (let j = 0; j < nP - 1; j++) { const a = (rows - 1) * nP + j, b = rows * nP + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    g.setIndex(idx);
    parts.street.push(g);
  }
  // Screens across the track where it runs from the village towards the line, in our observers' view: slashed
  // hessian hung between poles, high enough for a wagon to pass under, so that nothing on the track can be
  // watched along its length (a screen across the road, between trees, houses or poles, for a road running
  // towards the front: CAMOUFLAGE-1918; where and how many here ASSUMED). Not in dry country.
  if (!MAP.dry) for (const dz of [65, 125, 195, 280]) {
    const zc = V.y + dz, xc = MAP.trackX(zc), a = Math.atan2(MAP.trackX(zc + 1) - MAP.trackX(zc - 1), 2), g0 = H(xc, zc);
    const cs = Math.cos(a), sn = -Math.sin(a), lean = (rand() - 0.5) * 0.06;
    for (const s of [-1, 1]) put('wood', cyl(0.08, 6.2, xc + s * 4.5 * cs, g0 + 2.9, zc + s * 4.5 * sn, 0, 0, lean, 6));
    const sheet = new THREE.PlaneGeometry(8.6, 2.6, 8, 1), P = sheet.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) / 4.3; P.setY(i, P.getY(i) - 0.3 * (1 - u * u)); }
    put('screen', sheet.rotateY(a).translate(xc, g0 + 4.35, zc));
    put('wood', cyl(0.012, 9, xc, g0 + 5.62, zc, 0, a, Math.PI / 2, 4));
  }
  // Wagons in the street and the yards: the army's four-wheeled wagons, painted field grey, some with a tilt;
  // the farms' own two-wheeled carts, tipped up on their shafts (how many and where ASSUMED)
  const wagon = (x, z, ry, four) => {
    frame = new THREE.Matrix4().compose(new THREE.Vector3(x, H(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
    const body = four ? new THREE.Color(0.042, 0.047, 0.038) : new THREE.Color(0.05, 0.039, 0.028).multiplyScalar(0.8 + rand() * 0.4);
    withTint(body, () => {
      if (four) {
        put('paint', piece(3.0, 0.5, 1.3, 0, 1.1, 0)); put('paint', piece(3.0, 0.1, 1.3, 0, 0.82, 0));
        put('paint', piece(0.1, 0.5, 1.3, -1.55, 1.1, 0));
        if (rand() < 0.5) withTint(WHITE.clone().multiplyScalar(1.3), () => put('tarp', new THREE.CylinderGeometry(0.68, 0.68, 2.9, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 1.35, 0)));
      } else put('paint', piece(2.1, 0.55, 1.25, -0.3, 1.0, 0, 0, 0, -0.35));
    });
    withTint(WHITE.clone().multiplyScalar(1.3), () => {
      const W2 = four ? [[-1.0, 0.62], [1.05, 0.5]] : [[0.05, 0.78]];
      for (const [wx, r] of W2) for (const s of [-1, 1]) {
        put('wood', new THREE.TorusGeometry(r - 0.04, 0.045, 5, 18).translate(wx, r, s * (four ? 0.78 : 0.74)));
        for (let sp = 0; sp < 6; sp++) put('wood', piece(0.04, r * 2 - 0.1, 0.04, wx, r, s * (four ? 0.78 : 0.74), 0, 0, sp * Math.PI / 6));
      }
      if (four) put('wood', piece(3.0, 0.07, 0.07, 2.9, 0.45, 0, 0, 0, -0.22));
      else for (const s of [-1, 1]) put('wood', piece(2.6, 0.07, 0.07, 2.0, 0.55, s * 0.5, 0, 0, -0.32));
    });
    frame = new THREE.Matrix4();
  };
  {
    let n4 = 0, n2 = 0;
    for (let tries = 0; tries < 400 && (n4 < (MAP.dry ? 0 : 3) || n2 < 4); tries++) {
      const four = n4 < (MAP.dry ? 0 : 3) && rand() < 0.5, inStreet = four || rand() < 0.3;
      const side = rand() < 0.5 ? 1 : -1, x = V.x - 230 + rand() * 460, z = inStreet ? V.y + side * 4.6 : V.y + side * (13 + rand() * 12);
      if ([-3, 0, 3].some((o) => !clearOfHouses(x + o, z, 1.2)) || Math.abs(x - track) < 9 || (side > 0 && Math.abs(x - V.x) < 30 && !inStreet)) continue;
      wagon(x, z, inStreet ? (rand() < 0.5 ? 0 : Math.PI) : rand() * 6.28, four);
      if (four) n4++; else n2++;
    }
  }
  // The engineers' park at the end of the village: stacks of timber and planks, coils of barbed wire,
  // bundles of pickets, corrugated iron, rolls of wire netting, filled sandbags (contents ASSUMED)
  {
    const P = VILLAGE_SPOTS.park, g0 = H(P.x, P.z);
    frame = new THREE.Matrix4().makeTranslation(P.x, g0, P.z);
    for (let s = 0; s < 3; s++) withTint(WHITE.clone().multiplyScalar(1.6 + rand() * 0.6), () => {
      const sx = -10 + s * 7, sz = -6;
      for (let r = 0; r < 4 + s; r++) for (let i = 0; i < 6; i++) put('wood', piece(4.2 + (rand() - 0.5) * 0.3, 0.12, 0.2, sx, 0.08 + r * 0.13, sz + i * 0.24 + (rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.03, 0));
    });
    tint.copy(WHITE);
    for (let i = 0; i < 14; i++) put('iron', new THREE.TorusGeometry(0.32, 0.12, 5, 10).rotateY(Math.PI / 2 + (rand() - 0.5) * 0.3).translate(-8 + (i % 7) * 0.7, 0.44 + Math.floor(i / 7) * 0.78, 2 + (rand() - 0.5) * 0.2));
    for (let b = 0; b < 4; b++) for (let i = 0; i < 12; i++) put('wood', cyl(0.035, 1.6, 0 + b * 1.6 + (rand() - 0.5) * 0.15, 0.05 + Math.floor(i / 4) * 0.07, 2 + (i % 4) * 0.08, Math.PI / 2, 0, Math.PI / 2, 5));
    for (let i = 0; i < 9; i++) put('iron', piece(2.0, 0.02, 0.7, 7, 0.02 + i * 0.03, 1.5 + (rand() - 0.5) * 0.1, 0, (rand() - 0.5) * 0.08, 0));
    for (let i = 0; i < 4; i++) put('iron', cyl(0.25, 1.1, 7 + (i - 1.5) * 0.55, 0.25, 5, Math.PI / 2, 0, 0, 10));
    for (let c = 0; c < 4; c++) for (let i = 0; i < 6 - c; i++) bag(-2 + i * 0.52 + c * 0.26, c * 0.15, 6, 0);
    frame = new THREE.Matrix4();
  }
  // The cemetery beyond the last houses: the dead of the troops billeted here and in the line, buried in rows,
  // a low mound and a wooden cross to each, the oldest rows grassing over, the last raw clay; a larger cross; a fence of posts and rails (its make ASSUMED).
  // Not in dry country.
  if (VILLAGE_SPOTS.cemetery) {
    const C = VILLAGE_SPOTS.cemetery, g0 = H(C.x, C.z);
    frame = new THREE.Matrix4().makeTranslation(C.x, g0, C.z);
    withTint(WHITE.clone().multiplyScalar(1.2), () => {
      for (let r = 0; r < 5; r++) for (let i = 0; i < 12; i++) {
        if (r === 4 && i > 7) continue;   // (the last row not yet full)
        const gx = -9 + i * 1.6, gz = -6.5 + r * 2.8, lean = (rand() - 0.5) * 0.08;
        put('wood', piece(0.07, 0.95, 0.05, gx, 0.42, gz - 0.9, lean, 0, (rand() - 0.5) * 0.06));
        put('wood', piece(0.45, 0.06, 0.05, gx, 0.7, gz - 0.9, lean, 0, 0));
        withTint(r === 4 ? new THREE.Color(0.42, 0.31, 0.2) : r < 2 ? new THREE.Color(0.26, 0.27, 0.13) : new THREE.Color(0.33, 0.27, 0.17), () => put('bag', lumpy(0.45, 0.22, 0.95, r * 13 + i, 6).translate(gx, -0.05, gz)));
      }
      put('wood', piece(0.18, 3.2, 0.16, 0, 1.5, -9.2)); put('wood', piece(1.5, 0.16, 0.16, 0, 2.4, -9.2));
      for (let x = -C.hx; x <= C.hx; x += 2.5) for (const z of [-C.hz, C.hz]) { put('wood', piece(0.1, 1.1, 0.1, x, 0.5, z)); if (x + 2.5 <= C.hx) put('wood', piece(2.5, 0.07, 0.05, x + 1.25, 0.85, z)); }
      for (let z = -C.hz; z <= C.hz; z += 2.5) for (const x of [-C.hx, C.hx]) { put('wood', piece(0.1, 1.1, 0.1, x, 0.5, z)); if (z + 2.5 <= C.hz) put('wood', piece(0.05, 0.07, 2.5, x, 0.85, z + 1.25)); }
    });
    frame = new THREE.Matrix4();
  }
  // The calvary where the street leaves the village: a tall cross on a stepped stone base (ASSUMED)
  if (VILLAGE_SPOTS.calvary) {
    const C = VILLAGE_SPOTS.calvary, g0 = H(C.x, C.z);
    frame = new THREE.Matrix4().makeTranslation(C.x, g0, C.z);
    put('stone', box(1.8, 0.6, 1.8, 0, 0.15, 0, [3, 1.5])); put('stone', box(1.1, 0.5, 1.1, 0, 0.6, 0, [3, 1.5]));
    put('iron', piece(0.14, 4.4, 0.12, 0, 3.0, 0, 0, 0, 0.04)); put('iron', piece(1.5, 0.12, 0.1, 0.1, 4.3, 0, 0, 0, 0.04));
    frame = new THREE.Matrix4();
  }
  // The pond at the end of the street (chalk country has no streams: the villages watered their beasts at
  // ponds by the street, GOUY), its banks trodden to mud
  if (VILLAGE_SPOTS.pond) {
    const P = VILLAGE_SPOTS.pond;
    let wl = H(P.x, P.z);   // (the water at the highest of the ground under it, so none shows through)
    for (let a = 0; a < 6.28; a += 0.4) for (const k of [0.5, 1]) wl = Math.max(wl, H(P.x + Math.cos(a) * 9 * k, P.z + Math.sin(a) * 6 * k));
    const water = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), Pw = water.attributes.position;
    for (let i = 0; i < Pw.count; i++) { const x = Pw.getX(i), z = Pw.getZ(i), r = 1 + 0.12 * Math.sin(Math.atan2(z, x) * 3 + 1) + 0.06 * Math.sin(Math.atan2(z, x) * 7); Pw.setXYZ(i, P.x + x * 8 * r, wl + 0.03, P.z + z * 5.2 * r); }
    put('water', water);
    // the bank: poached mud at the water's edge, falling away to the ground (on a slope, built up on the low
    // side), trodden paler and drier going out
    const bank = new THREE.RingGeometry(1, 1.8, 28, 3).rotateX(-Math.PI / 2), Pb = bank.attributes.position, bc = new Float32Array(Pb.count * 3);
    const bankC = CHALK ? [0.12, 0.112, 0.095] : [0.075, 0.06, 0.042];
    for (let i = 0; i < Pb.count; i++) {
      const x = Pb.getX(i), z = Pb.getZ(i), rr = Math.hypot(x, z), an = Math.atan2(z, x), r = 1 + 0.12 * Math.sin(an * 3 + 1) + 0.06 * Math.sin(an * 7);
      const wx = P.x + Math.cos(an) * 8 * r * rr, wz = P.z + Math.sin(an) * 5.2 * r * rr, t = Math.min(1, (rr - 1) / 0.8);
      const gH = H(wx, wz) + 0.02, k = 0.7 + 0.45 * t + (Math.sin(an * 11) * 0.5 + 0.5) * 0.15;
      Pb.setXYZ(i, wx, t >= 0.99 ? gH : Math.max(gH, wl + 0.02 - 0.08 * t + (gH - wl) * t * t), wz);
      bc.set([bankC[0] * k, bankC[1] * k, bankC[2] * k * 0.95], i * 3);
    }
    bank.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    put('street', bank);
  }
  // The well on the square: a brick drum, its windlass on two posts under a little roof (in dry country a
  // stone well-head and a trough)
  {
    const wx = Math.abs(V.x + 22 - track) > Math.abs(V.x - 22 - track) ? V.x + 22 : V.x - 22, wz = V.y + 8.5, g0 = H(wx, wz);
    frame = new THREE.Matrix4().makeTranslation(wx, g0, wz);
    const k = MAP.dry ? 'render' : 'brick';
    { const drum = new THREE.CylinderGeometry(0.85, 0.9, 0.95, 14, 1, true).translate(0, 0.45, 0), uv = drum.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.6, uv.getY(i) * 1.27); put(k, drum); }
    put(k, new THREE.TorusGeometry(0.86, 0.1, 5, 14).rotateX(Math.PI / 2).translate(0, 0.93, 0));
    put('dark', new THREE.CircleGeometry(0.8, 14).rotateX(-Math.PI / 2).translate(0, 0.6, 0));
    if (MAP.dry) put('render', box(2.2, 0.5, 0.6, 0, 0.25, 1.4, [3, 3]));
    else {
      for (const s of [-1, 1]) put('wood', piece(0.14, 2.1, 0.14, s * 0.95, 1.05, 0));
      put('wood', cyl(0.1, 2.0, 0, 1.7, 0, 0, 0, Math.PI / 2, 8));
      put('tile', quad([-1.2, 2.2, 0.9], [1.2, 2.2, 0.9], [1.2, 2.65, 0], [-1.2, 2.65, 0], [[0, 0], [2.4, 0], [2.4, 1], [0, 1]], [1.2, 1.2]));
      put('tile', quad([1.2, 2.2, -0.9], [-1.2, 2.2, -0.9], [-1.2, 2.65, 0], [1.2, 2.65, 0], [[0, 0], [2.4, 0], [2.4, 1], [0, 1]], [1.2, 1.2]));
    }
    frame = new THREE.Matrix4();
  }
  // a direction post at the crossroads, its boards pointing along the street and down the track (blank at
  // this distance)
  {
    const px = track + 4.2, pz = V.y + 4.4, g0 = H(px, pz);
    frame = new THREE.Matrix4().makeTranslation(px, g0, pz);
    put('wood', piece(0.12, 3.0, 0.12, 0, 1.5, 0));
    withTint(new THREE.Color(0.55, 0.54, 0.5), () => {
      put('paint', piece(1.3, 0.24, 0.03, 0.62, 2.7, 0)); put('paint', piece(1.3, 0.24, 0.03, -0.62, 2.4, 0));
      put('paint', piece(0.03, 0.24, 1.2, 0, 2.1, 0.58));
    });
    frame = new THREE.Matrix4();
  }
  // Shell holes in the gardens, the yards and the square, months old most of them (src/craters.js; how many
  // ASSUMED), none in the street (filled to keep the traffic moving) or under the houses
  const craterSpots = [];
  for (let tries = 0; tries < 500 && craterSpots.length < 34; tries++) {
    const x = V.x - 265 + rand() * 530, z = V.y + (rand() < 0.5 ? 1 : -1) * (6 + rand() * 66), r = 1.0 + Math.pow(rand(), 1.8) * 2.6;
    if (Math.abs(z - V.y) < 4.5 + r || !clearOfHouses(x, z, r + 1) || nearVillageSpot(x, z, r + 2)) continue;
    if (Math.abs(x - V.x) < 30 && z > V.y + 9 && z < V.y + 44) continue;   // (the church and churchyard)
    if (craterSpots.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 1)) continue;
    craterSpots.push({ x, z, r, age: 0.15 + rand() * 0.75 });
  }

  // ---------------- merge, one mesh per material ----------------
  const merge = (P) => {
    const group = new THREE.Group();
    for (const [k, list] of Object.entries(P)) {
      if (!list.length) continue;
      const geos = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) n.deleteAttribute(a); if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); if (!n.attributes.color) coloured(n, WHITE); return n; });
      const merged = mergeList(geos);
      merged.computeVertexNormals();
      const m = new THREE.Mesh(merged, MATS[k]);
      m.castShadow = !['street', 'water', 'sign'].includes(k); m.receiveShadow = true; m.matrixAutoUpdate = false;
      group.add(m);
    }
    return group;
  };
  const root = new THREE.Group();
  root.name = 'village';
  root.add(merge(parts));   // the church, the walls, the street and what stands about: as they are
  // the houses, built again (each from its own seed, so the rest stay as they were) when one is hit
  let built = null;
  const buildHouses = () => {
    parts = emptyParts();
    for (const hs of houses) { rand = mulberry(hs.seed); tint.copy(WHITE); house(...hs.a, { ...hs.o, damage: hs.dmg }); }
    collecting = false;
    if (built) { root.remove(built); built.traverse((o) => o.geometry && o.geometry.dispose()); }
    built = merge(parts); root.add(built);
    parts = null;
  };
  buildHouses();
  scene.add(root);
  // A shell bursting in the village: the houses within reach of it may be knocked down a stage, the more
  // likely the heavier the shell (power: about 0.3 for an 18-pr H.E. shell up to 1 for the 6-in's 100 lb)
  // and the nearer. How much one round did to a house is not from a source: chosen to look right.
  let pending = 0;
  const hit = (x, z, power) => {
    const reach = 3 + 7 * power;
    let n = 0;
    for (const hs of houses) {
      if (hs.dmg >= 3) continue;
      const d = Math.max(0, Math.hypot(x - hs.cx, z - hs.cz) - hs.r);
      if (d > reach) continue;
      if (Math.random() < power * (1 - d / reach) * 0.9 + (d < 0.5 ? 0.2 : 0)) { hs.dmg = Math.min(3, hs.dmg + (power > 0.75 && Math.random() < 0.4 ? 2 : 1)); n++; }
    }
    if (n && !pending) pending = setTimeout(() => { pending = 0; buildHouses(); }, 250);
    return n;
  };
  const standing = () => houses.filter((h) => h.dmg < 2).length / houses.length;
  // stoves: where the billets' stovepipes are (src/stoves.js); craterSpots: the old shell holes (src/craters.js)
  return { group: root, hit, standing, houses, stoves: stoveSrc, craterSpots };
}
function mergeList(geos) {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'uv', 'color']) {
    if (!geos[0].attributes[k]) continue;
    const size = geos[0].attributes[k].itemSize, total = geos.reduce((a, g) => a + g.attributes[k].count * size, 0), arr = new Float32Array(total);
    let off = 0; for (const g of geos) { arr.set(g.attributes[k].array, off); off += g.attributes[k].count * size; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

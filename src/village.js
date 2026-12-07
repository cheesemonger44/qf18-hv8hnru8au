// The village behind the German lines: a street village of the kind found all over the chalk country
// of northern France, and a target. Houses stand close along the street, gable or eaves to it, brick or
// plastered over timber and clay, under red pantiles or slate, with shuttered windows; between them garden
// walls with gates; behind them barns and farmyards on a back lane, and orchards; the church on a small
// square where the track from the front comes in.
//
// About a mile behind the German front line, it has been shelled: some houses still whole, many with
// their roofs holed to the rafters, some broken down to jagged walls over heaps of rubble. The church
// tower has lost its spire. The houses take more damage as they are shelled (hit, below): a roof holed, then
// the roof gone and the walls broken, then a heap of rubble. The church stays as it is.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { mulberry } from './environment.js';

export const VILLAGE_C = new THREE.Vector2(MAP.village.x, MAP.village.z);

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
// brick in English bond, weathered: one tile 1.5 m × 0.75 m
function brickTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 128, (g, W, Hh) => {
    g.fillStyle = '#6e6458'; g.fillRect(0, 0, W, Hh);
    const rows = 11, bh = Hh / rows;
    for (let r = 0; r < rows; r++) {
      const header = r % 2 === 1, bw = header ? W / 14 : W / 7;
      for (let i = -1; i < (header ? 15 : 8); i++) {
        const k = 0.75 + rand() * 0.4, x = i * bw + (header ? bw / 2 : 0);
        g.fillStyle = `rgb(${120 * k | 0},${62 * k | 0},${44 * k | 0})`;
        g.fillRect(x + 1, r * bh + 1, bw - 2, bh - 2);
      }
    }
    stains(g, W, Hh, rand, 14, '40,34,28', 0.25);
  });
}
// whitewashed plaster over timber and clay, weathered: a few patches fallen away to the clay beneath,
// green damp at the foot, rain streaks; one tile 3 m × 3 m
function renderTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = '#b2a996'; g.fillRect(0, 0, W, Hh);
    stains(g, W, Hh, rand, 24, '150,142,124', 0.12);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(128,98,72,${0.35 + rand() * 0.3})`; g.beginPath(); g.ellipse(rand() * W, rand() * Hh, 5 + rand() * 12, 4 + rand() * 8, rand() * 3, 0, 6.3); g.fill(); }
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(90,84,72,${0.04 + rand() * 0.07})`; g.fillRect(rand() * W, 0, 1 + rand() * 3, 20 + rand() * 100); }
    const grd = g.createLinearGradient(0, Hh, 0, Hh * 0.8); grd.addColorStop(0, 'rgba(70,74,52,0.35)'); grd.addColorStop(1, 'rgba(70,74,52,0)');
    g.fillStyle = grd; g.fillRect(0, Hh * 0.8, W, Hh * 0.2);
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
// dressed chalk and limestone, for the church: one tile 2 m × 1 m
function stoneTex(seed) {
  const rand = mulberry(seed);
  return canvasTex(256, 128, (g, W, Hh) => {
    g.fillStyle = '#7a766c'; g.fillRect(0, 0, W, Hh);
    const rows = 4, bh = Hh / rows;
    for (let r = 0; r < rows; r++) { let x = (r % 2) * 20 - 30; while (x < W) { const bw = 40 + rand() * 50, k = 0.8 + rand() * 0.3; g.fillStyle = `rgb(${160 * k | 0},${154 * k | 0},${138 * k | 0})`; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3); x += bw; } }
    stains(g, W, Hh, rand, 16, '60,58,50', 0.25);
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

// ---------------- geometry with texture coordinates in metres ----------------
// a box in a building's own frame (x along the street front, y up from the base, z outwards), its texture
// coordinates from that frame, so the brick or plaster runs on across the whole building
function box(w, h, d, x, y, z, tile = [1.5, 0.75]) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const u = ay > 0.5 ? p.getX(i) : ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u / tile[0], v / tile[1]);
  }
  return g;
}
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

export function buildVillage(scene) {
  const rand0 = mulberry(1914);
  let rand = rand0;   // (each house draws from its own, so that one can be built again, worse, alone)
  const tex = { brick: brickTex(3), render: renderTex(4), tile: pantileTex(5), slate: slateTex(6), stone: stoneTex(7), rubble: rubbleTex(8) };
  const mat = (map, color, side = THREE.DoubleSide) => new THREE.MeshStandardMaterial({ map, color, roughness: 0.95, metalness: 0, side });
  const MATS = {
    // (in dry country every house is mud-brick or stone under limewash: pale, almost white in the sun)
    // (in dry country 'brick' is mud-brick under a mud plaster, ochre; 'render' is limewash)
    brick: MAP.dry ? mat(tex.render, 0xb89870) : mat(tex.brick, 0xb0a498), render: mat(tex.render, MAP.dry ? 0xd6cdb8 : 0x9c9688),
    // (roofs one-sided: through a hole you see into the dark loft, not the underside of the far slope)
    tile: mat(tex.tile, 0xb4a496, THREE.FrontSide), slate: mat(tex.slate, 0x9a9a9c, THREE.FrontSide),
    stone: mat(tex.stone, 0x8e8a7e), rubble: mat(tex.rubble, 0x9a9082),
    wood: new THREE.MeshStandardMaterial({ color: 0x2a2016, roughness: 1 }),
    char: new THREE.MeshStandardMaterial({ color: 0x0f0c0a, roughness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x060505, roughness: 1 }),
    shutter: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9 }),
  };
  // windows, sills, shutters and the dark loft floors lie a few centimetres off the walls and roofs: drawn
  // a little nearer than they are, so the wall behind never shows through them at a distance
  for (const k of ['wood', 'char', 'dark', 'shutter']) Object.assign(MATS[k], { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const emptyParts = () => Object.fromEntries(Object.keys(MATS).map((k) => [k, []]));
  let parts = emptyParts();
  let frame = new THREE.Matrix4();
  const put = (kind, g) => { g.applyMatrix4(frame); parts[kind].push(g); };
  const SHUT = [new THREE.Color(0.16, 0.22, 0.17), new THREE.Color(0.2, 0.2, 0.22), new THREE.Color(0.22, 0.15, 0.1), new THREE.Color(0.25, 0.25, 0.22)];
  const coloured = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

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
  // a pitched roof, ridge along x: each slope in strips along the ridge; `holes` lists the strips blown
  // away on each slope, where the rafters show
  const roof = (w, d, hr, kind, holes = [[], []], oh = 0.35) => {
    const n = Math.max(2, Math.round(w / 1.3)), sl = Math.hypot(d / 2 + oh, hr + oh * hr / (d / 2));
    const ye = -oh * hr / (d / 2);   // (the eaves dip below the wall top by the overhang)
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
    }
    // the ridge
    put(kind, box(w + 2 * oh, 0.14, 0.28, 0, hr + 0.03, 0, [1.2, 1.2]));
  };
  // windows and a door on a face (z = zf, facing +z): dark panes, a sill, shutters standing open
  const openings = (w, h, zf, storeys, door, sideways = false) => {
    const sc = SHUT[Math.floor(rand() * SHUT.length)];
    const n = Math.max(1, Math.floor((w - 1.5) / 2.6));
    for (let st = 0; st < storeys; st++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5), y = 1.0 + st * 2.7;
      if (st === 0 && door && i === Math.floor(n / 2)) {
        put('dark', box(1.0, 2.1, 0.06, x, 1.05, zf + 0.02));
        put('wood', box(1.2, 0.12, 0.1, x, 2.15, zf + 0.04));
        continue;
      }
      if (rand() < 0.1) continue;
      put('dark', box(0.85, 1.15, 0.05, x, y + 0.58, zf + 0.02));
      put('wood', box(1.05, 0.08, 0.14, x, y - 0.02, zf + 0.06));
      if (rand() < 0.75) for (const s of [-1, 1]) {
        const open = rand() < 0.8;
        put('shutter', coloured(box(0.44, 1.2, 0.04, x + s * (open ? 0.68 : 0.22), y + 0.58, zf + (open ? 0.05 : 0.07)), sc));
      }
    }
  };

  // ---------------- a house ----------------
  // (x, z): the middle of its front; face: the way its front faces (+1: +z); w along the street, d deep,
  // h to the eaves; damage 0: whole, 1: roof holed, 2: roof gone and walls broken, 3: a heap of rubble.
  // opts.rot: turned to any angle instead (its front faces (sin rot, cos rot)); opts.loft: a hole knocked
  // through the gable at local +x, at that height above the ground (an observation post in the loft)
  const house = (x, z, face, w, d, h, opts = {}) => {
    const rot = opts.rot ?? (face > 0 ? 0 : Math.PI);
    const cx = x - Math.sin(rot) * (d / 2), cz = z - Math.cos(rot) * (d / 2);   // centre: d/2 back from the front
    const { base, drop } = footing(cx, cz, rot, w, d);
    frame = new THREE.Matrix4().compose(new THREE.Vector3(cx, base, cz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(1, 1, 1));
    const wall = MAP.dry ? (rand() < 0.5 ? 'render' : 'brick') : opts.wall || (rand() < 0.55 ? 'render' : 'brick'), tiles = opts.roof || (rand() < 0.65 ? 'tile' : 'slate');
    const tile = wall === 'brick' ? [1.5, 0.75] : [3, 3];
    const dmg = opts.damage ?? 0, storeys = h > 5.2 ? 2 : 1, hr = d * (tiles === 'slate' ? 0.55 : 0.45);
    if (dmg <= 1) {
      put(wall, box(w, h + drop, d, 0, (h - drop) / 2, 0, tile));
      if (MAP.dry) {
        // a flat roof of beaten earth on poles, behind a low parapet; holed where a shell came through
        openings(w, h, d / 2, storeys, true);
        openings(w, h, -d / 2, Math.min(storeys, 1), false);
        put('rubble', box(w - 0.1, 0.22, d - 0.1, 0, h + 0.05, 0, [3, 3]));
        for (const [ww, dd, xx, zz] of [[w, 0.25, 0, d / 2 - 0.12], [w, 0.25, 0, -d / 2 + 0.12], [0.25, d, w / 2 - 0.12, 0], [0.25, d, -w / 2 + 0.12, 0]]) put(wall, box(ww, 0.55, dd, xx, h + 0.27, zz, tile));
        if (dmg === 1) put('dark', box(1.6 + rand() * 1.5, 0.05, 1.4 + rand(), (rand() - 0.5) * (w - 3), h + 0.17, (rand() - 0.5) * (d - 2.5)));
        // some roofed with a low dome over the main room
        else if (rand() < 0.3) put(wall, new THREE.SphereGeometry(Math.min(w, d) * 0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate((rand() - 0.5) * (w - Math.min(w, d)) * 0.6, h + 0.15, 0));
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
      openings(w, h, d / 2, storeys, true);
      openings(w, h, -d / 2, Math.min(storeys, 1), false);
      frame.multiply(new THREE.Matrix4().makeTranslation(0, h, 0));
      if (dmg === 1) {
        // a hole or two blown through the roof
        const n = Math.max(2, Math.round(w / 1.3)), holes = [[], []];
        for (let k = 0; k < 1 + Math.floor(rand() * 3); k++) { const sd = rand() < 0.6 ? 0 : 1, i0 = Math.floor(rand() * (n - 1)), len = 2 + Math.floor(rand() * Math.min(4, n - 2)); for (let i = i0; i < Math.min(n, i0 + len); i++) holes[sd].push(i); }
        put('char', box(w - 0.3, 0.06, d - 0.3, 0, 0.02, 0));   // the loft floor, dark, seen through the holes
        roof(w, d, hr, tiles, holes);
      } else roof(w, d, hr, tiles);
      // the chimney (whole houses only)
      if (dmg === 0 || rand() < 0.5) put('brick', box(0.7, 1.6 + hr, 0.7, w * 0.3 * (rand() < 0.5 ? 1 : -1), hr * 0.5, -d * 0.15));
      return;
    }
    // broken: the walls in ragged lengths, standing to anything from a man's height to the eaves, the
    // gaps where windows were, the roof fallen in and a heap of rubble inside
    const keep = dmg === 2 ? 1 : 0.4, t = 0.45;
    for (const [len, lx, lz, ry] of [[w, 0, d / 2, 0], [w, 0, -d / 2, 0], [d, w / 2, 0, Math.PI / 2], [d, -w / 2, 0, Math.PI / 2]]) {
      const n = Math.max(2, Math.round(len / 1.4));
      let hh = h * (0.4 + rand() * 0.6);
      for (let i = 0; i < n; i++) {
        hh = THREE.MathUtils.clamp(hh + (rand() - 0.5) * h * 0.5, 0.8, h + (rand() < 0.15 ? hr * 0.6 : 0));
        if (rand() > keep * (rand() < 0.15 ? 0 : 1)) { hh = 0.4 + rand() * 0.5; }
        const sx = -len / 2 + len * (i + 0.5) / n, sw = len / n + 0.02;
        const g = box(sw, hh + drop, t, sx, (hh - drop) / 2, 0, tile);
        g.rotateY(ry); g.translate(lx, 0, lz);
        put(wall, g);
      }
    }
    // the rubble, and a beam or two among it
    const heap = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    { const uv = heap.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 2); }
    put('rubble', heap.scale(w * 0.5 + 0.6, dmg === 3 ? h * 0.35 : 1.2 + rand() * 0.8, d * 0.5 + 0.6).translate(0, -0.2, 0));
    for (let k = 0; k < 3; k++) put('char', new THREE.BoxGeometry(0.15, 0.18, d * (0.6 + rand() * 0.5)).rotateX(0.3 + rand() * 0.5).rotateY(rand() * 3).translate((rand() - 0.5) * w * 0.6, 1.0, (rand() - 0.5) * d * 0.4));
  };
  // a garden wall between houses, along the street, with a gateway
  const gardenWall = (x0, x1, z, face) => {
    if (x1 - x0 < 1.5) return;
    frame = new THREE.Matrix4().makeTranslation(0, 0, 0);
    const len = x1 - x0, gate = len > 4 ? x0 + len * (0.3 + rand() * 0.4) : null;
    for (const [a, b] of gate ? [[x0, gate - 1.3], [gate + 1.3, x1]] : [[x0, x1]]) {
      if (b - a < 0.4) continue;
      const cx = (a + b) / 2, hgt = rand() < 0.2 ? 0.6 + rand() * 0.6 : 1.8;   // (some knocked down)
      const g = box(b - a, hgt + 0.5, 0.35, 0, (hgt - 0.5) / 2, 0);
      g.translate(cx, H(cx, z), z);
      parts.brick.push(g);
    }
  };

  // ---------------- the street ----------------
  const V = VILLAGE_C, track = MAP.trackX(V.y);
  const DMG = () => { const k = rand(); return k < 0.35 ? 0 : k < 0.7 ? 1 : k < 0.9 ? 2 : 3; };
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
        const zf = front + side * (rand() * 2.5);
        addHouse(xc, zf, -side, w, 6 + rand() * 3, 4.8 + rand() * 2.6, { damage: DMG() });
        gardenWall(x + w + 0.2, x + w + gap - 0.2, front + side * 0.5, -side);
      }
      x += w + gap;
    }
  }
  // the back lane: barns and farmyards, gable-end on, behind the houses on the far side
  for (let i = 0; i < 12; i++) {
    const x = V.x - 200 + i * 36 + (rand() - 0.5) * 10;
    if (Math.abs(x - track) < 14) continue;
    addHouse(x, V.y - 32 - rand() * 6, 1, 14 + rand() * 6, 7 + rand() * 2, 5 + rand() * 1.5, { wall: rand() < 0.5 ? 'brick' : 'render', roof: 'tile', damage: DMG() });
  }

  // ---------------- the church (or, in dry country, the mosque) ----------------
  if (MAP.dry) {
    // a square prayer hall under a dome, a porch along its front, and a slim minaret with its balcony,
    // the top of it shot away
    const cx = V.x, cz = V.y + 26;
    const { base: y0, drop } = footing(cx, cz, 0, 30, 18);
    frame = new THREE.Matrix4().makeTranslation(cx, y0, cz);
    const st = [3, 3];
    put('render', box(14, 8 + drop, 14, 0, (8 - drop) / 2, 0, st));
    put('render', new THREE.SphereGeometry(6.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(0, 8, 0));
    put('dark', box(3.0, 2.0, 0.1, -1.5, 13.0, 0).rotateY(0.3));   // a shell-hole in the dome
    put('render', box(14, 4.2 + drop, 5, 0, (4.2 - drop) / 2, 9.5, st));
    for (let i = 0; i < 4; i++) put('dark', box(1.8, 2.6, 0.1, -4.5 + i * 3, 1.3, 12.05));   // the arches of the porch
    for (let i = 0; i < 3; i++) put('dark', box(1.0, 2.0, 0.1, -4 + i * 4, 5.2, -7.05));
    const mx = 9.5, mz = -5;
    put('render', new THREE.CylinderGeometry(1.0, 1.2, 17 + drop, 12).translate(mx, (17 - drop) / 2, mz));
    put('render', new THREE.CylinderGeometry(1.7, 1.4, 0.6, 12).translate(mx, 14.5, mz));   // the balcony
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, hh = 0.6 + rand() * 1.8; put('render', box(0.7, hh, 0.5, mx + Math.cos(a) * 0.75, 17 + hh / 2, mz + Math.sin(a) * 0.75).rotateY(0)); }
    put('rubble', new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(3.5, 1.2, 3).translate(mx + 4, 0, mz - 3));
    for (const [w2, x2, z2, ry] of [[40, 0, 15, 0], [40, 0, -12, 0], [27, -20, 1.5, Math.PI / 2], [27, 20, 1.5, Math.PI / 2]]) {
      const g = box(w2, 1.8, 0.6, 0, 0.7, 0, st); g.rotateY(ry); g.translate(x2, 0, z2); put('render', g);
    }
  } else {
    const cx = V.x, cz = V.y + 26;
    const { base: y0, drop } = footing(cx, cz, 0, 46, 12);
    frame = new THREE.Matrix4().makeTranslation(cx, y0, cz);
    const st = [2, 1];
    // the nave, its roof holed; the chancel
    put('stone', box(26, 10 + drop, 11, 0, (10 - drop) / 2, 0, st));
    for (const s of [-1, 1]) put('stone', tri([s * 13, 10, -s * 5.5], [s * 13, 10, s * 5.5], [s * 13, 16, 0], [[-5.5, 10], [5.5, 10], [0, 16]], st));
    for (let i = 0; i < 4; i++) put('dark', box(1.4, 3.6, 0.1, -8 + i * 5.5, 5.5, 5.55));   // the tall windows, their glass gone
    for (let i = 0; i < 4; i++) put('dark', box(1.4, 3.6, 0.1, -8 + i * 5.5, 5.5, -5.55));
    { const keep = frame.clone(); frame.multiply(new THREE.Matrix4().makeTranslation(0, 10, 0)); put('char', box(25.6, 0.06, 10.6, 0, 0.02, 0)); roof(26, 11, 6, 'slate', [[4, 5, 6, 7, 8], [11, 12, 13]], 0.3); frame = keep; }
    { const keep = frame.clone(); frame.multiply(new THREE.Matrix4().makeTranslation(17.5, 0, 0)); put('stone', box(9, 8 + drop, 8, 0, (8 - drop) / 2, 0, st)); frame.multiply(new THREE.Matrix4().makeTranslation(0, 8, 0)); roof(9, 8, 4.2, 'slate'); frame = keep; }
    // the west tower: its spire gone, its top broken off ragged, a shell-hole in its face
    const tx = -16.5;
    put('stone', box(7.5, 17 + drop, 7.5, tx, (17 - drop) / 2, 0, st));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = 3.1, hh = 1 + rand() * 3.5; put('stone', box(2.2, hh, 1.1, tx + Math.cos(a) * r, 17 + hh / 2, Math.sin(a) * r, st).rotateY(0)); }
    put('dark', box(1.0, 2.6, 0.1, tx, 13, 3.8)); put('dark', box(2.2, 1.8, 0.1, tx - 1.2, 9, -3.8));
    put('dark', box(1.6, 3.2, 0.1, tx - 3.8, 2.0, 0).rotateY(Math.PI / 2));
    // the fallen spire's rubble beside it, and the churchyard wall
    frame = new THREE.Matrix4().makeTranslation(cx, y0, cz);
    put('rubble', new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(5, 1.8, 4).translate(tx - 7, 0, 3));
    for (const [w2, x2, z2, ry] of [[52, 0, 14, 0], [52, 0, -14, 0], [28, -26, 0, Math.PI / 2], [28, 26, 0, Math.PI / 2]]) {
      const g = box(w2, 1.4, 0.5, 0, 0.5, 0, st); g.rotateY(ry); g.translate(x2, 0, z2); put('stone', g);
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
    { const [x, z] = front(F.x, F.z, R, 7); house(x, z, 1, 12, 7, 6.5, { rot: R, wall: 'brick', roof: 'tile', damage: 2 }); }
    { const rb = R + Math.PI / 2, [x, z] = front(F.x + 22, F.z - 14, rb, 10); house(x, z, 1, 22, 10, 7, { rot: rb, wall: 'render', roof: 'tile', damage: op ? 1 : 2, loft: op ? op.eye : null }); }
    { const [x, z] = front(F.x - 6, F.z - 24, R, 6); house(x, z, 1, 14, 6, 4, { rot: R, wall: 'brick', roof: 'tile', damage: 3 }); }
    // the yard's wall, brick, broken down in places; a gateway on the side away from the line
    frame = new THREE.Matrix4();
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
        parts.brick.push(g);
      }
    }
    // rubble: the fallen walls in heaps in the yard and against the buildings, broken brick and tile
    for (const [lx, lz, sx, sz] of [[4, -4, 5, 3.5], [-3, -18, 6, 4], [22, -2, 3.5, 2.5], [10, -26, 4, 3], [30, -20, 3, 4], [-11, -8, 3, 2.5]]) {
      const wx = F.x + Math.cos(R) * lx + Math.sin(R) * lz, wz = F.z - Math.sin(R) * lx + Math.cos(R) * lz;
      parts.rubble.push(new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(sx * (0.8 + rand() * 0.4), 0.6 + rand() * 0.7, sz).rotateY(R + rand()).translate(wx, H(wx, wz) - 0.1, wz));
    }
    rand = keepRand;
  }

  // ---------------- merge, one mesh per material ----------------
  const merge = (P) => {
    const group = new THREE.Group();
    for (const [k, list] of Object.entries(P)) {
      if (!list.length) continue;
      const geos = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) n.deleteAttribute(a); if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); if (k === 'shutter' && !n.attributes.color) coloured(n, SHUT[0]); if (k !== 'shutter' && n.attributes.color) n.deleteAttribute('color'); return n; });
      const merged = mergeList(geos);
      merged.computeVertexNormals();
      const m = new THREE.Mesh(merged, MATS[k]);
      m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
      group.add(m);
    }
    return group;
  };
  const root = new THREE.Group();
  root.add(merge(parts));   // the church, the walls: as they are
  // the houses, built again (each from its own seed, so the rest stay as they were) when one is hit
  let built = null;
  const buildHouses = () => {
    parts = emptyParts();
    for (const hs of houses) { rand = mulberry(hs.seed); house(...hs.a, { ...hs.o, damage: hs.dmg }); }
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
  return { group: root, hit, standing, houses };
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

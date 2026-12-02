// Trenches dug into the ground, and the wire in front of them.
//
// A trench is a real cut below the ground, as the shell craters are (src/craters.js): the ground is drawn
// first; then the opening of each trench, where it can be seen, is marked in the stencil buffer and the
// depth there is cleared; then the inside of the trench (its walls, fire step and floor, all below ground)
// is drawn only where it is marked. A hill in front of a trench stays solid, because the opening is only
// marked where it passes the depth test against the ground.
//
// A fire trench, as the manuals laid it down (and much as the Germans dug theirs):
//   · about 6 ft deep, 6 ft wide at the top and 3 ft at the bottom
//   · a fire step on the side towards the enemy, about 2 ft high, so a man could see and fire over the
//     parapet, which is revetted with sandbags
//   · duckboards along the floor; the back wall revetted with corrugated iron and hurdles
//   · the spoil thrown up in front as the parapet (about 2–3 ft high) and behind as a lower parados
// Communication trenches are narrower and plainer, with no fire step.
//
// The wire: a belt of tangled wire on posts and screw pickets. The posts and some strands are drawn as
// such (src/targets.js); the tangle itself is a textured "tent" over the belt, so that from afar it reads
// as the dark, hazy band a belt of wire was, and close to as a tangle of strands and barbs.
import * as THREE from 'three';
import { H } from './ground.js';
import { mulberry } from './environment.js';
import { MAP } from './maps.js';

// ---------------- textures ----------------
const canvasTex = (w, h, draw, repeat = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
// sandbags laid in courses, each bag stuffed full and a little slumped, no two alike, the sacking
// grey-khaki and muddied, the joints between them dark; one tile is 1.8 m along and 1 m up (u, v in
// metres): three bags to a course, four courses
export function sandbagTexture(seed) {
  const rand = mulberry(seed);
  return canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#3a3226'; g.fillRect(0, 0, W, Hh);
    const rows = 4, bw = W / 3, bh = Hh / rows;
    for (let r = 0; r < rows; r++) for (let i = -1; i < 4; i++) {
      const x = i * bw + (r % 2) * bw * (0.4 + rand() * 0.2) + (rand() - 0.5) * 10, y = r * bh + (rand() - 0.5) * 4;
      const k = 0.85 + rand() * 0.2, w = bw * (0.95 + rand() * 0.08), h = bh * (0.96 + rand() * 0.08);
      const base = [84 * k, 78 * k, 62 * k];
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, `rgb(${base[0] * 1.12 | 0},${base[1] * 1.12 | 0},${base[2] * 1.08 | 0})`);
      grd.addColorStop(0.55, `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`);
      grd.addColorStop(1, `rgb(${base[0] * 0.62 | 0},${base[1] * 0.62 | 0},${base[2] * 0.58 | 0})`);
      g.fillStyle = grd;
      g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 3, [h * 0.45, h * 0.45, h * 0.3, h * 0.3]); g.fill();
      // the weave, a crease, and mud splashed up from below
      g.strokeStyle = 'rgba(30,26,18,0.12)'; g.lineWidth = 1;
      for (let l = 0; l < 8; l++) { const yy = y + h * (0.2 + l * 0.09); g.beginPath(); g.moveTo(x + w * 0.08, yy); g.lineTo(x + w * 0.92, yy + (rand() - 0.5) * 2); g.stroke(); }
      g.strokeStyle = 'rgba(30,26,18,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + w * (0.3 + rand() * 0.4), y + h * 0.2); g.quadraticCurveTo(x + w * 0.5, y + h * 0.5, x + w * (0.3 + rand() * 0.4), y + h * 0.85); g.stroke();
      for (let k2 = 0; k2 < 14; k2++) { g.fillStyle = `rgba(50,40,28,${0.08 + rand() * 0.2})`; g.beginPath(); g.arc(x + rand() * w, y + h * (0.5 + rand() * 0.5), 1 + rand() * 5, 0, 6.3); g.fill(); }
    }
  });
}
// spoil: earth and broken chalk thrown up from the digging, weathered: broad paler and darker patches,
// with fine grit and flecks of chalk over them
export function spoilTexture(seed, chalk) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = chalk ? '#6e665a' : '#52443a'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 90; i++) {
      const pale = rand() < (chalk ? 0.45 : 0.15);
      g.fillStyle = pale ? `rgba(150,144,128,${0.12 + rand() * 0.2})` : `rgba(58,48,36,${0.12 + rand() * 0.2})`;
      // (drawn wrapped, so the tile repeats without a seam)
      const x = rand() * W, y = rand() * Hh, rx = 12 + rand() * 40, ry = 8 + rand() * 26, a = rand() * 3;
      for (const dx of [-W, 0, W]) for (const dy of [-Hh, 0, Hh]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, 6.3); g.fill(); }
    }
    for (let i = 0; i < 6000; i++) {
      const pale = rand() < (chalk ? 0.3 : 0.08);
      g.fillStyle = pale ? `rgba(196,190,174,${0.2 + rand() * 0.45})` : `rgba(${40 + rand() * 50 | 0},${32 + rand() * 40 | 0},${24 + rand() * 28 | 0},${0.2 + rand() * 0.35})`;
      g.fillRect(rand() * W, rand() * Hh, 1 + rand() * 2.2, 1 + rand() * 2.2);
    }
  });
}
// duckboards: slats across the floor on two runners, with mud between and on them; one tile is 1.2 m
export function duckboardTexture() {
  const rand = mulberry(41);
  return canvasTex(256, 128, (g, W, Hh) => {
    g.fillStyle = '#231b12'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 9; i++) {
      const x = i * (W / 9) + 2, k = 0.75 + rand() * 0.35;
      g.fillStyle = `rgb(${88 * k | 0},${70 * k | 0},${50 * k | 0})`;
      g.fillRect(x, 10, W / 9 - 9, Hh - 20);
      g.fillStyle = `rgba(40,30,20,${0.3 + rand() * 0.4})`; g.fillRect(x, 10 + rand() * (Hh - 40), W / 9 - 9, 6 + rand() * 20);
    }
  });
}
// the back wall: sheets of corrugated iron, rusty and dented, held by stakes, with earth showing between
function revetTexture() {
  const rand = mulberry(43);
  return canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#4a3c2c'; g.fillRect(0, 0, W, Hh);
    for (let s = 0; s < 4; s++) {
      const x0 = s * W / 4 + 4 + rand() * 6, w = W / 4 - 10, y0 = 6 + rand() * 20;
      for (let x = 0; x < w; x += 6) { const k = 0.7 + 0.3 * Math.sin(x * 0.9); g.fillStyle = `rgb(${(78 + rand() * 30) * k | 0},${(64 + rand() * 14) * k | 0},${(48 + rand() * 8) * k | 0})`; g.fillRect(x0 + x, y0, 6, Hh - y0 - 10); }
      for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(120,60,24,${0.2 + rand() * 0.35})`; g.beginPath(); g.arc(x0 + rand() * w, y0 + rand() * (Hh - y0), 3 + rand() * 12, 0, 6.3); g.fill(); }
      g.fillStyle = '#2a2016'; g.fillRect(x0 - 5, 0, 5, Hh);   // a stake
    }
  });
}
// the wire: strands looping and crossing, with barbs, on a clear ground; one tile is 4 m along the belt
export function wireTexture() {
  const rand = mulberry(97);
  return canvasTex(1024, 256, (g, W, Hh) => {
    g.clearRect(0, 0, W, Hh);
    g.lineCap = 'round';
    for (let i = 0; i < 48; i++) {
      g.strokeStyle = `rgba(${40 + rand() * 25 | 0},${34 + rand() * 18 | 0},${28 + rand() * 12 | 0},0.95)`;
      g.lineWidth = 1.4 + rand() * 1.6;
      const x0 = rand() * W, y0 = rand() * Hh;
      g.beginPath(); g.moveTo(x0, y0);
      let x = x0, y = y0;
      for (let k = 0; k < 4; k++) {
        const nx = x + (rand() - 0.3) * 260, ny = rand() * Hh;
        g.bezierCurveTo(x + (rand() - 0.5) * 200, y + (rand() - 0.5) * 200, nx + (rand() - 0.5) * 200, ny + (rand() - 0.5) * 200, nx, ny);
        // (wrapping round the tile's ends so it repeats)
        x = ((nx % W) + W) % W; y = ny; g.moveTo(x, y);
      }
      g.stroke();
    }
    // barbs
    g.strokeStyle = 'rgba(36,30,24,0.95)'; g.lineWidth = 1.5;
    for (let i = 0; i < 450; i++) { const x = rand() * W, y = rand() * Hh, a = rand() * 3.14; g.beginPath(); g.moveTo(x - Math.cos(a) * 4, y - Math.sin(a) * 4); g.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); g.stroke(); }
  });
}

// ---------------- a strip along a polyline, with a cross-section and texture coordinates ----------------
// profile: [[offset across (towards +z for a line running +x), height above the ground], …] in order;
// mats: a material index for each segment of the profile (a geometry group each). u runs along the line
// in metres / uLen; v across the profile in metres. shade(h): a colour factor for a point at height h.
export function strip(pts, profile, { uLen = 1.8, mats = null, shade = () => 1, lift = 0, jitter = 0, rand = Math.random, hScale = null } = {}) {
  const nP = profile.length, pos = [], uv = [], col = [], groups = [];
  // the cumulative length across the profile, for v
  const vAt = [0];
  for (let j = 1; j < nP; j++) vAt.push(vAt[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  let along = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) along += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    // the offsets mitred at a corner, so the strip keeps its width round it
    const seg = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    const n1 = i > 0 ? seg(pts[i - 1], pts[i]) : seg(pts[i], pts[i + 1]), n2 = i < pts.length - 1 ? seg(pts[i], pts[i + 1]) : n1;
    let nx = n1[0] + n2[0], nz = n1[1] + n2[1];
    const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    const k = 1 / Math.max(0.4, nx * n1[0] + nz * n1[1]);
    nx *= k; nz *= k;
    const wob = jitter ? (rand() - 0.5) * jitter : 0;
    for (let j = 0; j < nP; j++) {
      const [off, h] = profile[j], x = pts[i][0] + nx * off, z = pts[i][1] + nz * off;
      const hh = (h > 0.05 ? h * (1 + wob) : h) * (hScale && h > 0 ? hScale(i) : 1);
      pos.push(x, H(x, z) + hh + (h >= 0 ? lift : 0), z);
      uv.push(along / uLen, vAt[j]);
      const k = shade(h);
      col.push(k, k, k);
    }
  }
  const idx = [];
  for (let j = 0; j < nP - 1; j++) {
    const start = idx.length;
    for (let i = 0; i < pts.length - 1; i++) { const r0 = i * nP, r1 = (i + 1) * nP; idx.push(r0 + j, r1 + j, r0 + j + 1, r0 + j + 1, r1 + j, r1 + j + 1); }
    groups.push({ start, count: idx.length - start, mat: mats ? mats[j] : 0 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  for (const gr of groups) g.addGroup(gr.start, gr.count, gr.mat);
  g.computeVertexNormals();
  return g;
}
// turn a strip's triangles round if its normals point the wrong way: `want` is the way the segment j of
// the profile should face (as a function of the strip's first row), checked on one triangle
export function faceWay(g, nP, j, want) {
  const p = g.attributes.position, idx = g.index.array;
  const a = new THREE.Vector3().fromBufferAttribute(p, j), b = new THREE.Vector3().fromBufferAttribute(p, nP + j), c = new THREE.Vector3().fromBufferAttribute(p, j + 1);
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  if (n.dot(want) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.computeVertexNormals(); }
  return g;
}
// the end of a trench: a wall closing the cut, fanned from the middle of its top
function endWall(pts, profile, atStart, shade) {
  const i = atStart ? 0 : pts.length - 1, o = atStart ? 1 : pts.length - 2;
  let tx = pts[o][0] - pts[i][0], tz = pts[o][1] - pts[i][1];
  const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  const nx = -tz, nz = tx;
  const P = profile.map(([off, h]) => { const x = pts[i][0] + nx * off * (atStart ? 1 : -1), z = pts[i][1] + nz * off * (atStart ? 1 : -1); return [x, H(x, z) + Math.min(0, h), z]; });
  // (for the far end the offsets are mirrored, so the walk across is the same way round)
  const cx = pts[i][0], cz = pts[i][1], top = [cx, H(cx, cz), cz];
  const pos = [], col = [];
  for (let j = 0; j < P.length - 1; j++) for (const v of [top, P[j], P[j + 1]]) { pos.push(...v); const k = shade(v[1] - H(v[0], v[2])); col.push(k, k, k); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const uv = []; for (let k = 0; k < pos.length / 3; k++) uv.push(pos[k * 3] * 0.5 + pos[k * 3 + 2] * 0.5, pos[k * 3 + 1]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // facing into the trench (along it, from this end)
  const n = new THREE.Vector3(...[0, 1, 2].map((c) => pos[3 + c] - pos[c])).cross(new THREE.Vector3(...[0, 1, 2].map((c) => pos[6 + c] - pos[c])));
  if (n.x * tx + n.z * tz < 0) { const p = g.attributes.position.array; for (let k = 0; k < p.length; k += 9) for (let c = 0; c < 3; c++) { const t = p[k + 3 + c]; p[k + 3 + c] = p[k + 6 + c]; p[k + 6 + c] = t; } g.computeVertexNormals(); }
  return g;
}
export const merge = (list) => {
  // merge geometries keeping each one's groups (by material index)
  const byMat = new Map();
  for (const g of list) {
    const src = g.index ? g : null;
    if (!src) { (byMat.get(-1) || byMat.set(-1, []).get(-1)).push(g); continue; }
    for (const gr of g.groups) {
      const sub = new THREE.BufferGeometry();
      for (const k of Object.keys(g.attributes)) sub.setAttribute(k, g.attributes[k]);
      sub.setIndex(Array.from(g.index.array.slice(gr.start, gr.start + gr.count)));
      (byMat.get(gr.materialIndex) || byMat.set(gr.materialIndex, []).get(gr.materialIndex)).push(sub.toNonIndexed());
    }
  }
  return byMat;
};

// ---------------- the layout of a fire trench ----------------
// A fire bay 8 m long, then the trench steps back 5 m (centre to centre), runs 4.5 m behind the traverse,
// and steps forward again to the next bay: the traverse a block of earth about 3.5 m across and as deep
// as the step back, so a shell bursting in one bay, or a man firing along the trench from its end, cannot
// sweep the next. (Period manuals: bays of 6–10 yds, traverses of 3–4 yds.)
const BAY = 8, STEP = 1, ROUND = 4.5, BACK = 5;
function fireLayout(zf, s, x0, x1) {
  const back = -s * BACK, path = [], bays = [], detours = [], traverses = [];
  for (let x = x0; x < x1; x += BAY + 2 * STEP + ROUND) {
    const xb = x + BAY, xc = xb + STEP, xd = xc + ROUND, xe = xd + STEP;
    const bay = [];
    for (let t = x; t < xb - 0.01; t += 2) bay.push([t, zf(t)]);
    bay.push([xb, zf(xb)]);
    path.push(...bay);
    const det = [[xc, zf(xc) + back], [(xc + xd) / 2, zf((xc + xd) / 2) + back], [xd, zf(xd) + back]];
    path.push(...det);
    bays.push(bay); detours.push(det);
    // the block between the steps: from the front of the step back to the parapet's line
    traverses.push({ x0: xc + 0.55, x1: xd - 0.55, z0: zf(xc) + back + s * 1.0, z1: zf(xc) + s * 1.0 });
    if (xe >= x1) path.push([xe, zf(xe)]);
  }
  return { path, bays, detours, traverses };
}

// ---------------- the holes in the ground: shared with the craters ----------------
// Materials for marking an opening (where it can be seen) and clearing the depth inside it.
export function holeMaterials() {
  const mark = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const clear = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
  clear.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragDepth = 1.0;'); };
  clear.customProgramCacheKey = () => 'hole-clear';
  return { mark, clear };
}
// draw order: the ground, then the marks, then the clears, then everything else; the insides last of the opaque
export const ORDER = { ground: -10, mark: -9, clear: -8, inside: 1 };

// ---------------- the trenches ----------------
// lines: { fire: [{ pts, s }], comm: [{ pts }] }; s: +1 if the enemy is on the +z side of the line
export function buildTrenches(scene, lines) {
  const rand = mulberry(1915);
  const chalk = true;   // (both maps are chalk country: the spoil is pale)
  const T = {
    bags: sandbagTexture(11), spoil: spoilTexture(12, chalk), earth: spoilTexture(13, false), duck: duckboardTexture(), revet: revetTexture(),
  };
  const lit = (map, color = 0xffffff, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 1, metalness: 0, vertexColors: true, ...extra });
  // above ground: the parapet's sandbags, its spoil, and the lower parados behind
  // (their feet lie on the ground: drawn a little nearer than they are, so the ground never shows through)
  const off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const above = [lit(T.bags, 0xd8d0c0, off), lit(T.spoil, 0xb8b2a4, off), lit(T.spoil, 0x9a9282, off)];
  // inside (drawn only through the opening): the revetted front wall, the fire step, the duckboards, the back wall
  const inside = (map, color) => lit(map, color, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
  const insideMats = [inside(T.bags, 0xc8c0b0), inside(T.earth, 0x9a8a72), inside(T.duck, 0xffffff), inside(T.revet, 0xd0c8b8)];
  const { mark, clear } = holeMaterials();

  const aboveG = [], insideG = [], openG = [];
  const dark = (h) => (h >= 0 ? 1 : 0.32 + 0.68 * Math.pow(Math.max(0, 1 + h / 2.0), 1.3));   // less sky reaches the bottom
  const lift = MAP.flat ? 0.01 : 0.04;

  // the fire trenches: fire bays with a traverse between each, the trench stepping back round it
  const textureUV = (geo, gy) => {
    // boxes: texture coordinates from position, in metres (sides 1.8 × 0.8 m a tile, tops 2.4 m)
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i));
      if (ny > 0.5) { uv[i * 2] = x / 2.4; uv[i * 2 + 1] = z / 2.4; } else { uv[i * 2] = (Math.abs(n.getZ(i)) > 0.5 ? x : z) / 1.8; uv[i * 2 + 1] = (y - gy) / 0.8; }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const c = new Float32Array(p.count * 3).fill(1); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  };
  for (const { zf, s, x0, x1 } of lines.fire) {
    const S = (p) => p.map(([o, h]) => [o * s, h]);
    const { path, bays, detours, traverses } = fireLayout(zf, s, x0, x1);
    // the inside: front wall (sandbags) → fire step → its riser → duckboards → back wall (revetted)
    const inP = S([[1.0, 0], [0.92, -1.25], [0.55, -1.3], [0.5, -1.95], [-0.45, -1.95], [-1.0, 0]]);
    const g = strip(path, inP, { mats: [0, 1, 1, 2, 3], shade: dark, uLen: 1.8 });
    insideG.push(faceWay(g, inP.length, 3, new THREE.Vector3(0, 1, 0)));
    insideG.push(endWall(path, inP, true, dark), endWall(path, inP, false, dark));
    // the opening, marked flat on the ground (several points across, so it follows the ground exactly)
    openG.push(strip(path, S([[1.0, 0], [0.5, 0], [0, 0], [-0.5, 0], [-1.0, 0]])));
    // the parapet, along the front of the bays and the traverses: its sandbagged inner face and top, then
    // the spoil sloping away towards the enemy
    const front = []; for (let x = x0; x <= x1; x += 4) front.push([x, zf(x)]);
    const par = strip(front, S([[1.0, 0], [1.08, 0.5], [1.3, 0.72], [1.75, 0.8], [2.4, 0.66], [3.4, 0.28], [4.5, 0]]), { mats: [0, 0, 0, 1, 1, 1], lift, jitter: 0.25, rand, uLen: 1.8 });
    aboveG.push(faceWay(par, 7, 2, new THREE.Vector3(0, 1, 0)));
    // the parados: behind each bay, and behind each step back round a traverse
    for (const piece of [...bays.map((b) => b.slice(1, -1)), ...detours]) {
      if (piece.length < 2) continue;
      const pdo = strip(piece, S([[-1.0, 0], [-1.25, 0.32], [-1.9, 0.45], [-2.9, 0.2], [-3.8, 0]]), { mats: [2, 2, 2, 2], lift, jitter: 0.3, rand, uLen: 2.4 });
      aboveG.push(faceWay(pdo, 5, 1, new THREE.Vector3(0, 1, 0)));
    }
    // the traverses: blocks of earth faced with sandbags, between the bays, as high as the parapet
    for (const t of traverses) {
      const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, gy = Math.min(H(t.x0, t.z0), H(t.x1, t.z1), H(cx, cz));
      const hgt = 1.05 + 0.15 * rand();
      const box = new THREE.BoxGeometry(t.x1 - t.x0, hgt, Math.abs(t.z1 - t.z0));
      box.translate(cx, gy - 0.3 + hgt / 2, cz);   // (its top a little above the parapet's, its foot sunk in)
      // (the box's groups: +x −x +y −y +z −z; the top is spoil, the sides sandbags)
      box.groups.forEach((gr, gi) => { gr.materialIndex = gi === 2 ? 1 : 0; });
      aboveG.push(textureUV(box, gy - 0.3));
    }
  }
  // the communication trenches: narrower, no fire step, low banks of spoil either side
  for (const { pts } of lines.comm) {
    const inP = [[0.8, 0], [0.45, -1.8], [-0.45, -1.8], [-0.8, 0]];
    const g = strip(pts, inP, { mats: [1, 2, 3], shade: dark, uLen: 1.8 });
    insideG.push(faceWay(g, 4, 1, new THREE.Vector3(0, 1, 0)));
    insideG.push(endWall(pts, inP, true, dark), endWall(pts, inP, false, dark));
    openG.push(strip(pts, [[0.8, 0], [0, 0], [-0.8, 0]]));
    for (const sd of [1, -1]) {
      const bank = strip(pts, [[0.8 * sd, 0], [1.2 * sd, 0.35], [1.9 * sd, 0.3], [2.8 * sd, 0]].sort((a, b) => a[0] - b[0]), { mats: [2, 2, 2], lift, jitter: 0.3, rand, uLen: 2.4 });
      aboveG.push(faceWay(bank, 4, 1, new THREE.Vector3(0, 1, 0)));
    }
  }
  const group = new THREE.Group();
  const add = (byMat, mats, order, cast, receive) => {
    for (const [mi, list] of byMat) {
      const geo = mergeAll(list);
      const m = new THREE.Mesh(geo, mi < 0 ? mats[1] : mats[mi]);
      m.renderOrder = order; m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false;
      group.add(m);
    }
  };
  add(merge(aboveG), above, 0, true, true);
  // (the end walls have no groups: earth)
  add(merge(insideG), insideMats, ORDER.inside, true, true);
  const openGeo = mergeAll(openG.map((g) => g.toNonIndexed()));
  for (const [mat, order] of [[mark, ORDER.mark], [clear, ORDER.clear]]) {
    const m = new THREE.Mesh(openGeo, mat);
    m.renderOrder = order; m.matrixAutoUpdate = false;
    group.add(m);
  }
  scene.add(group);
  return group;
}
export function mergeAll(list) {
  const geos = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) n.deleteAttribute(k); return n; });
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'color']) {
    const size = k === 'uv' ? 2 : 3;
    const total = geos.reduce((a, g) => a + (g.attributes[k] ? g.attributes[k].count : g.attributes.position.count) * size, 0);
    const arr = new Float32Array(total);
    let off = 0;
    for (const g of geos) {
      const n = g.attributes.position.count;
      if (g.attributes[k]) arr.set(g.attributes[k].array, off); else if (k === 'color') arr.fill(1, off, off + n * size);
      off += n * size;
    }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

// ---------------- the wire ----------------
// belts: [{ zf, off, depth, x0, x1, height }]: a belt `depth` metres deep, its middle `off` metres from the
// trench line zf(x) (towards +z positive)
export function buildWireTangle(scene, belts) {
  const tex = wireTexture();
  // (blended, not cut out: strands far thinner than a pixel would otherwise wink on and off as the view
  // moves; blended, a distant belt is a steady haze and a near one a tangle)
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.7, metalness: 0.4, side: THREE.DoubleSide,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const geos = [];
  for (const b of belts) {
    const pts = [];
    for (let x = b.x0; x <= b.x1; x += 6) pts.push([x, b.zf(x) + b.off]);
    const d = b.depth / 2, h = b.height;
    // a low tent of tangle over the belt, and a fence of it down the middle
    for (const prof of [[[-d, 0.05], [-d * 0.35, h * 0.85], [0, h]], [[0, h], [d * 0.35, h * 0.85], [d, 0.05]], [[0, 0.02], [0, h * 0.95]]]) {
      geos.push(strip(pts, prof, { uLen: 4 }));
    }
  }
  const geo = mergeAll(geos);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  return mesh;
}

// ---------------- a concrete machine-gun post ----------------
// Cast in place in the front line: walls and roof of reinforced concrete about 3 ft thick, a single wide
// loophole splayed outwards towards the enemy, the earth heaped back over the roof and against the sides
// so only the front shows, sandbags round the loophole, and a way in from the trench behind.
// The concrete: grey, marked by the boards of its formwork, streaked and stained, chipped by fire.
function concreteTexture() {
  const rand = mulberry(77);
  return canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#7d7a72'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '60,58,52' : '140,136,126'},${0.08 + rand() * 0.12})`; g.beginPath(); g.ellipse(rand() * W, rand() * Hh, 20 + rand() * 60, 10 + rand() * 30, 0, 0, 6.3); g.fill(); }
    // the boards of the formwork
    for (let y = 0; y < Hh; y += 21 + rand() * 4) { g.fillStyle = 'rgba(40,38,34,0.25)'; g.fillRect(0, y, W, 1.5); for (let x = 0; x < W; x += 3) { g.fillStyle = `rgba(50,48,42,${rand() * 0.08})`; g.fillRect(x, y, 3, 20); } }
    // rain streaks and rust from the reinforcing
    for (let i = 0; i < 70; i++) { const x = rand() * W; g.fillStyle = `rgba(${rand() < 0.2 ? '110,70,40' : '50,48,44'},${0.08 + rand() * 0.15})`; g.fillRect(x, rand() * Hh * 0.3, 1 + rand() * 3, 40 + rand() * 160); }
    // chips and scars where bullets and splinters struck
    for (let i = 0; i < 90; i++) { const x = rand() * W, y = rand() * Hh, r = 1 + rand() * 4; g.fillStyle = 'rgba(165,160,150,0.6)'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.fillStyle = 'rgba(40,38,34,0.5)'; g.beginPath(); g.arc(x + 0.8, y + 0.8, r * 0.6, 0, 6.3); g.fill(); }
  });
}
// t: where it stands { x, z } (in the trench line); s: +1 if it faces +z (a German post facing the British)
export function buildPillbox(scene, t, s = 1) {
  const conc = new THREE.MeshStandardMaterial({ map: concreteTexture(), color: 0x9a968c, roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x050504, roughness: 1 });
  const bagsM = new THREE.MeshStandardMaterial({ map: sandbagTexture(31), color: 0xd0c8b8, roughness: 1 });
  const earthM = new THREE.MeshStandardMaterial({ map: spoilTexture(32, true), color: 0xa8a090, roughness: 1 });
  const group = new THREE.Group();
  // in the parapet, just in front of the trench: its back to the trench's front lip
  const cz = t.z + s * 2.9, gy = H(t.x, cz);
  group.position.set(t.x, gy, cz);
  group.rotation.y = s > 0 ? 0 : Math.PI;   // its front (local +z) towards the enemy
  const add = (geo, mat, x, y, z, uvScale = [1, 1]) => {
    const uv = geo.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvScale[0], uv.getY(i) * uvScale[1]);
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m;
  };
  // the block: 5.2 m wide, 3.6 m deep, standing 1.1 m above the ground, its top edges taken off
  const W = 5.2, D = 3.6, Hh = 1.1, sink = 0.9;
  const shape = new THREE.Shape([[-D / 2, -sink], [D / 2, -sink], [D / 2, Hh - 0.3], [D / 2 - 0.35, Hh], [-D / 2 + 0.2, Hh], [-D / 2, Hh - 0.2]].map(([a, b]) => new THREE.Vector2(a, b)));
  const block = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
  block.rotateY(-Math.PI / 2); block.translate(W / 2, 0, 0);   // (profile in z–y, extruded along x)
  // texture coordinates by face, in metres (a tile 2.5 m × 1.25 m)
  { const p = block.attributes.position, n = block.attributes.normal, uv = block.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)); uv.setXY(i, (ax > 0.5 ? p.getZ(i) : p.getX(i)) / 2.5, (Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)) / 1.25); } }
  add(block, conc, 0, 0, 0);
  // the loophole: a wide, low slot, splayed outwards, dark within
  const lw = 1.9, lh = 0.22, ly = 0.48, fz = D / 2;
  // (drawn on the face: the black slot, inside the shadowed splay that widens out to the face)
  const reveal = conc.clone(); reveal.color.multiplyScalar(0.42); reveal.polygonOffset = true; reveal.polygonOffsetFactor = -2;
  const rv = new THREE.Shape([[-lw / 2 - 0.42, ly - lh / 2 - 0.14], [lw / 2 + 0.42, ly - lh / 2 - 0.14], [lw / 2 + 0.42, ly + lh / 2 + 0.12], [-lw / 2 - 0.42, ly + lh / 2 + 0.12]].map(([a, b]) => new THREE.Vector2(a, b)));
  add(new THREE.ShapeGeometry(rv), reveal, 0, 0, fz + 0.01);
  const slot = new THREE.MeshBasicMaterial({ color: 0x020202, polygonOffset: true, polygonOffsetFactor: -4 });
  add(new THREE.PlaneGeometry(lw, lh), slot, 0, ly, fz + 0.015);
  // the splay's edges catching the light: a paler sill
  const sill = conc.clone(); sill.color.multiplyScalar(1.15); sill.polygonOffset = true; sill.polygonOffsetFactor = -3;
  add(new THREE.PlaneGeometry(lw + 0.6, 0.1), sill, 0, ly - lh / 2 - 0.08, fz + 0.012);
  // earth heaped over the roof and against the sides and back, the turf grown back in places
  const mound = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  add(mound.clone(), earthM, 0, Hh - 0.25, -0.55, [3, 2]).scale.set(W / 2 + 1.4, 0.6, D / 2 + 0.6);
  for (const sd of [-1, 1]) add(mound.clone(), earthM, sd * (W / 2 + 0.2), -0.1, -0.2, [2, 2]).scale.set(1.6, Hh + 0.1, D / 2 + 1.0);
  // sandbags either side of the front, and a low wall of them along the top edge
  for (const sd of [-1, 1]) add(new THREE.BoxGeometry(0.75, 0.9, 1.2), bagsM, sd * (W / 2 - 0.1), 0.45, D / 2 - 0.2, [0.42, 0.9]).rotation.y = sd * 0.25;
  add(new THREE.BoxGeometry(W - 0.8, 0.3, 0.6), bagsM, 0, Hh + 0.12, D / 2 - 0.55, [W / 1.8, 0.3]);
  // the way in, from the trench behind: a dark doorway at the back, steps down
  add(new THREE.BoxGeometry(0.85, 1.4, 0.06), dark, -1.2, -0.25, -D / 2 - 0.02);
  group.traverse((o) => { o.matrixAutoUpdate = true; });
  scene.add(group);
  return group;
}

// ---------------- a stone sangar: the machine-gun post on rocky ground ----------------
// Where the ground was too stony to dig, both sides built up instead: a sangar, a breastwork of
// unmortared stones piled into a horseshoe in front of the trench, about 3 ft thick and 3–4 ft high, a
// low slot left in its face for the gun, roofed over with timber and brushwood with earth and more stones
// on top against splinters. No concrete: the Ottoman army in Palestine had almost none.
// t: where it stands { x, z } (in the trench line); s: +1 if it faces +z
export function buildSangar(scene, t, s = 1) {
  const rand = mulberry(2917);
  const group = new THREE.Group();
  const cz = t.z + s * 2.6, gy = H(t.x, cz);
  group.position.set(t.x, gy, cz);
  group.rotation.y = s > 0 ? 0 : Math.PI;   // its front (local +z) towards the enemy
  const parts = [];
  const tint = (geo, c) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const stoneGeo = () => new THREE.IcosahedronGeometry(1, 0);   // (each one stretched its own way below)
  const stoneCol = () => { const v = 0.085 + rand() * 0.075; return new THREE.Color(v * 1.15, v * 0.97, v * 0.72); };   // (weathered, dusty limestone)
  const stone = (x, y, z, r, ry = rand() * 6.28) => {
    const g = stoneGeo().scale(r * (1.1 + rand() * 0.5), r * (0.55 + rand() * 0.25), r * (0.8 + rand() * 0.3));
    g.rotateY(ry).translate(x, y, z);
    parts.push(tint(g, stoneCol()));
  };
  // the wall: a horseshoe open at the back (towards the trench), two stones thick, four courses high,
  // the slot for the gun left in its face between the second and third courses
  const R = 2.5, courses = [0.16, 0.42, 0.7, 0.96];
  for (const [ci, y] of courses.entries()) {
    for (const ring of [0, 1]) {
      const r = R + ring * 0.55 - ci * 0.08, n = Math.round((Math.PI * 1.15 * r) / 0.5);
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI * 0.575 + (i + (rand() - 0.5) * 0.5) / n * Math.PI * 1.15 + (ci % 2) * 0.08;   // 0 straight ahead
        if (ci === 2 && Math.abs(a) < 0.34) continue;   // the slot
        const rr = r + (rand() - 0.5) * 0.2;
        stone(Math.sin(a) * rr, y + (rand() - 0.5) * 0.1, Math.cos(a) * rr - 0.4, 0.2 + rand() * 0.14, a + (rand() - 0.5) * 0.9);
      }
    }
  }
  // spoil and loose stones fallen at the foot of the wall
  for (let i = 0; i < 26; i++) { const a = -1.9 + rand() * 3.8, r = R + 0.9 + rand() * 0.8; stone(Math.sin(a) * r, 0.02, Math.cos(a) * r - 0.4, 0.1 + rand() * 0.12); }
  // the roof: timbers laid across the wall, brushwood over them, then earth and stones
  const TIMBER = new THREE.Color(0.08, 0.058, 0.036), BRUSH = new THREE.Color(0.055, 0.05, 0.03), EARTH = new THREE.Color(0.13, 0.105, 0.07);
  for (let i = 0; i < 9; i++) {
    const z = -1.6 + i * 0.5, half = Math.sqrt(Math.max(0.5, (R + 0.3) ** 2 - (z + 0.4) ** 2));
    parts.push(tint(new THREE.CylinderGeometry(0.08, 0.09, half * 2 + 0.3, 6).rotateZ(Math.PI / 2).rotateY((rand() - 0.5) * 0.1).translate((rand() - 0.5) * 0.2, 1.18, z), TIMBER));
  }
  parts.push(tint(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(R + 0.45, 0.16, R * 0.9).translate(0, 1.2, -0.25), BRUSH));
  parts.push(tint(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(R - 0.1, 0.3, R * 0.75).translate(0, 1.24, -0.35), EARTH));
  for (let i = 0; i < 14; i++) { const a = rand() * 6.28, r = rand() * R * 0.8; stone(Math.cos(a) * r, 1.55 + rand() * 0.08, Math.sin(a) * r * 0.8 - 0.3, 0.14 + rand() * 0.1); }
  const geo = parts.length ? mergeAll(parts) : null;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  // the dark inside, seen through the slot
  const dark = new THREE.Mesh(new THREE.BoxGeometry(R * 1.6, 0.95, R * 1.4), new THREE.MeshStandardMaterial({ color: 0x050403, roughness: 1 }));
  dark.position.set(0, 0.55, -0.5);
  group.add(dark);
  scene.add(group);
  return group;
}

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

import { MAP } from './maps.js';
import { mulberry } from './util.js';
import { waterMaterial } from './water.js';
import { soil } from './soil.js';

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
// with fine grit and flecks of chalk over them. In chalk country a trench is dug through a foot or two of
// soil into the chalk, and most of what is thrown up is chalk: "the enemy parapet is whitish from the
// chalk", our communication trenches "like long white mole-runs" (Masefield, The Old Front Line, 1917).
export function spoilTexture(seed, chalk) {
  const rand = mulberry(seed);
  return canvasTex(256, 256, (g, W, Hh) => {
    g.fillStyle = chalk ? '#7f7a6e' : '#52443a'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 90; i++) {
      const pale = rand() < (chalk ? 0.55 : 0.15);
      g.fillStyle = pale ? `rgba(${chalk ? '182,178,166' : '150,144,128'},${0.14 + rand() * 0.22})` : `rgba(58,48,36,${0.12 + rand() * 0.2})`;
      // (drawn wrapped, so the tile repeats without a seam)
      const x = rand() * W, y = rand() * Hh, rx = 12 + rand() * 40, ry = 8 + rand() * 26, a = rand() * 3;
      for (const dx of [-W, 0, W]) for (const dy of [-Hh, 0, Hh]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, 6.3); g.fill(); }
    }
    for (let i = 0; i < 6000; i++) {
      const pale = rand() < (chalk ? 0.38 : 0.08);
      g.fillStyle = pale ? `rgba(${chalk ? '214,210,198' : '196,190,174'},${0.2 + rand() * 0.45})` : `rgba(${40 + rand() * 50 | 0},${32 + rand() * 40 | 0},${24 + rand() * 28 | 0},${0.2 + rand() * 0.35})`;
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
// hurdles: withies woven between stakes, as the manual prefers for revetting (NIOTW p. 28)
function hurdleTexture() {
  const rand = mulberry(47);
  return canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#2a2116'; g.fillRect(0, 0, W, Hh);
    for (let y = 4, row = 0; y < Hh; y += 9, row++) {
      for (let x = 0; x < W; x += 2) {
        const over = Math.sin((x / 64 + row * 0.5) * Math.PI) > 0, v = (over ? 96 : 66) + rand() * 26;
        g.fillStyle = `rgb(${v | 0},${(v * 0.82) | 0},${(v * 0.58) | 0})`;
        g.fillRect(x, y + Math.sin(x / 64 * Math.PI) * 2, 2, 7);
      }
    }
    for (let x = 0; x < W; x += 64) { g.fillStyle = '#1c150e'; g.fillRect(x - 4, 0, 8, Hh); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,30,20,${rand() * 0.4})`; g.fillRect(rand() * W, rand() * Hh, 20 + rand() * 60, 4 + rand() * 10); }
  });
}
// boards: planks laid edge to edge behind uprights, as the German trenches were often revetted (ASSUMED)
function boardsTexture() {
  const rand = mulberry(53);
  return canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#1e1710'; g.fillRect(0, 0, W, Hh);
    for (let y = 0; y < Hh; y += 32) {
      const v = 80 + rand() * 30;
      g.fillStyle = `rgb(${v | 0},${(v * 0.8) | 0},${(v * 0.6) | 0})`; g.fillRect(0, y + 2, W, 28);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(30,22,14,${0.2 + rand() * 0.3})`; g.fillRect(0, y + 4 + rand() * 24, W, 1); }
    }
    for (let x = 40; x < W; x += 128) { g.fillStyle = '#18120c'; g.fillRect(x, 0, 14, Hh); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(60,40,25,${rand() * 0.35})`; g.beginPath(); g.ellipse(rand() * W, rand() * Hh, 10 + rand() * 40, 5 + rand() * 20, 0, 0, 7); g.fill(); }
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
// (prev, next: the points before and after it, where it carries on as another strip, so its ends mitre to them)
export function strip(pts, profile, { uLen = 1.8, mats = null, shade = () => 1, lift = 0, jitter = 0, rand = Math.random, hScale = null, prev = null, next = null } = {}) {
  const nP = profile.length, pos = [], uv = [], col = [], groups = [];
  // the cumulative length across the profile, for v
  const vAt = [0];
  for (let j = 1; j < nP; j++) vAt.push(vAt[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  let along = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) along += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    // the offsets mitred at a corner, so the strip keeps its width round it
    const seg = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    const n1 = i > 0 ? seg(pts[i - 1], pts[i]) : prev ? seg(prev, pts[i]) : seg(pts[i], pts[i + 1]), n2 = i < pts.length - 1 ? seg(pts[i], pts[i + 1]) : next ? seg(pts[i], next) : n1;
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
      // (only the vertices this group uses, still indexed)
      const at = new Map(), idx = [], sub = new THREE.BufferGeometry();
      for (let i = gr.start; i < gr.start + gr.count; i++) { const v = g.index.array[i]; let j = at.get(v); if (j === undefined) at.set(v, (j = at.size)); idx.push(j); }
      for (const k of Object.keys(g.attributes)) {
        const a = g.attributes[k], n = a.itemSize, arr = new Float32Array(at.size * n);
        for (const [v, j] of at) for (let c = 0; c < n; c++) arr[j * n + c] = a.array[v * n + c];
        sub.setAttribute(k, new THREE.BufferAttribute(arr, n));
      }
      sub.setIndex(idx);
      (byMat.get(gr.materialIndex) || byMat.set(gr.materialIndex, []).get(gr.materialIndex)).push(sub);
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
function fireLayout(zf, s, x0, x1, gaps = []) {
  const back = -s * BACK, path = [], bays = [], detours = [], traverses = [];
  for (let x = x0; x < x1; x += BAY + 2 * STEP + ROUND) {
    const xb = x + BAY, xc = xb + STEP, xd = xc + ROUND, xe = xd + STEP;
    const bay = [];
    for (let t = x; t < xb - 0.01; t += 2) bay.push([t, zf(t)]);
    bay.push([xb, zf(xb)]);
    path.push(...bay);
    // (where a communication trench joins or a road is bridged over, no traverse: the bay runs straight on)
    if (gaps.some((g) => { const w = g.kind === 'bridge' ? 2.6 : 1.3; return g.x + w + 2 > xb && g.x - w - 2 < xe; })) {
      const run = []; for (let t = xb + 1; t < xe; t += 1) run.push([t, zf(t)]);
      path.push(...run); bays.push([[xb, zf(xb)], ...run, [xe, zf(xe)]]);
      if (xe >= x1) path.push([xe, zf(xe)]);
      continue;
    }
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
// opts.turf: the ground's material, for an old line's grassed banks and sides (CHAR.old: src/oldline.js)
export function buildTrenches(scene, lines, opts = {}) {
  const rand = mulberry(1915);
  const chalk = true;   // (both maps are chalk country: the spoil is pale)
  const T = {
    bags: sandbagTexture(11), spoil: spoilTexture(12, chalk), earth: spoilTexture(13, false), duck: duckboardTexture(), revet: revetTexture(), hurdle: hurdleTexture(), boards: boardsTexture(),
  };
  const lit = (map, color = 0xffffff, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 1, metalness: 0, vertexColors: true, ...extra });
  // above ground: the parapet's sandbags, its spoil, and the lower parados behind
  // (their feet lie on the ground: drawn a little nearer than they are, so the ground never shows through)
  const off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  // (and, for the older, less shelled lines, spoil grassed over)
  const above = [lit(T.bags, 0xd8d0c0, off), lit(T.spoil, 0xb8b2a4, off), lit(T.spoil, 0x9a9282, off), lit(T.spoil, 0x6f7a4a, off)];
  // inside (drawn only through the opening): the revetted front wall, the fire step, the duckboards, the back wall
  const inside = (map, color) => lit(map, color, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
  const insideMats = [inside(T.bags, 0xc8c0b0), inside(T.earth, 0x9a8a72), inside(T.duck, 0xffffff), inside(T.revet, 0xd0c8b8), inside(T.hurdle, 0xd8ccb8), inside(T.boards, 0xd0c4b0)];
  // an old line, grassed over (CHAR.old): its banks and slumped sides the ground's own turf (src/environment.js,
  // BANK_TURF), so they are the same grass as the fields round them; 6 its sides, 7 its floor, ranker and darker
  if (opts.turf) {
    const turf = (extra, color = 0xffffff) => {
      const m = opts.turf.clone();
      m.onBeforeCompile = opts.turf.onBeforeCompile;
      m.defines = { ...(m.defines || {}), BANK_TURF: '' };
      m.customProgramCacheKey = () => 'bank-turf';
      m.color = new THREE.Color(color);
      Object.assign(m, extra);
      return m;
    };
    above[3] = turf(off);
    insideMats[6] = turf({ vertexColors: true, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
    insideMats[7] = turf({ vertexColors: true, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }, 0x9aa080);
  } else { insideMats[6] = inside(T.earth, 0x6c7646); insideMats[7] = inside(T.earth, 0x4f5636); }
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
  const info = [], debris = [];
  // (every trench's centre line, for the session's shell damage: s the enemy's side of a fire trench, 0 for a
  // communication trench; C its character)
  const paths = [];
  for (const { zf, s, x0, x1, gaps = [], kind = 'front', id } of lines.fire) {
    const S = (p) => p.map(([o, h]) => [o * s, h]);
    const C = CHAR[kind] || CHAR.front;
    const { path, bays, detours, traverses } = fireLayout(zf, s, x0, x1, gaps);
    paths.push({ pts: path, s, C, wF: C.wF || 1.0, wB: C.wB || 1.0 });
    // each bay: blown in by shellfire, repaired, or whole (not where a trench joins or a road crosses)
    const rb = mulberry(Math.floor(Math.abs(x0) * 7 + (id || kind).length * 131 + s * 17));
    const bayInfo = bays.map((b) => {
      const bx0 = b[0][0], bx1 = b[b.length - 1][0], clear = !gaps.some((q) => q.x > bx0 - 4 && q.x < bx1 + 4);
      const u = rb(), v = rb();
      return { x0: bx0, x1: bx1, blown: clear && u < C.damage, repaired: clear && v < C.repair };
    });
    const blownAt = (x) => bayInfo.find((b) => b.blown && x > b.x0 - 0.5 && x < b.x1 + 0.5);
    const travList = [];
    info.push({ kind, id, zf, s, x0, x1, bays: bayInfo, gaps, traverses: travList });
    // the inside: front wall (sandbags) → fire step → its riser → duckboards → back wall (revetted).
    // Where a communication trench joins, the wall on its side is left out, so the one opens into the other:
    // 'comm-back' (it leaves from behind), 'comm-front' (it comes in from in front) or 'comm-through'.
    const PROF = {
      // (an old line: no fire step, its sides fallen in to a shallow, grassed hollow, rank weeds in the bottom)
      n: C.old ? [S([[C.wF, 0], [1.12, -0.1], [0.85, -0.38], [0.45, -0.66], [-0.2, -0.74], [-0.7, -0.5], [-1.0, -0.18], [-C.wB, 0]]), [6, 6, 6, 7, 6, 6, 6], 3]
        : [S([[1.0, 0], [0.92, -1.25], [0.55, -1.3], [0.5, -1.95], [-0.45, -1.95], [-1.0, 0]]), [C.wallF, 1, 1, 2, C.wallB], 3],
      'comm-back': [S([[1.0, 0], [0.92, -1.25], [0.55, -1.3], [0.5, -1.95], [-0.45, -1.95]]), [C.wallF, 1, 1, 2], 3],
      'comm-front': [S([[0.5, -1.95], [-0.45, -1.95], [-1.0, 0]]), [2, C.wallB], 0],
      'comm-through': [S([[0.5, -1.95], [-0.45, -1.95]]), [2], 0],
    };
    const joins = gaps.filter((q) => q.kind !== 'bridge');
    {
      // the path with each junction's edges added as points (the path runs straight there, and its x only
      // ever increases), then cut into runs of segments of one kind, each run sharing its ends with the next
      const P = path.slice();
      for (const q of joins) for (const ex of [q.x - 0.8, q.x + 0.8]) {
        const i = P.findIndex(([x]) => x > ex);
        if (i > 0) P.splice(i, 0, [ex, zf(ex)]);
      }
      // each bay faced as it came: its front and back walls and whether it has duckboards (WALLS); the
      // traverses round between them as the line's own (CHAR)
      const W = C.old ? null : WALLS[MAP.nation === 'french' && !kind.startsWith('g') && WALLS[kind] ? 'fr' : kind], rv = mulberry(Math.floor(Math.abs(x0) * 13 + s * 71 + kind.length * 7));
      const pick = (a) => a[Math.floor(rv() * a.length)];
      const faced = bayInfo.map(() => (W ? [pick(W[0]), pick(W[1]), rv() < W[2] ? 2 : 1] : null));
      const bayOf = (mx) => bayInfo.findIndex((b) => mx > b.x0 - 0.01 && mx < b.x1 + 0.01);
      const kindOf = (a, b) => { const mx = (a[0] + b[0]) / 2, q = joins.find((g) => Math.abs(mx - g.x) < 0.8); return (q ? q.kind : 'n') + '|' + bayOf(mx); };
      const runs = [];
      for (let i = 0; i + 1 < P.length; i++) {
        const k = kindOf(P[i], P[i + 1]), last = runs[runs.length - 1];
        if (last && last.k === k) last.pts.push(P[i + 1]); else runs.push({ k, pts: [P[i], P[i + 1]] });
      }
      runs.forEach((r, ri) => {
        const [k, bi] = r.k.split('|'), f = faced[+bi];
        let [prof, mats, fj] = PROF[k];
        if (f) { const [F, B, fl] = f; mats = { n: [F, 1, 1, fl, B], 'comm-back': [F, 1, 1, fl], 'comm-front': [fl, B], 'comm-through': [fl] }[k]; }
        const g = strip(r.pts, prof, { mats, shade: dark, uLen: 1.8, prev: ri ? runs[ri - 1].pts.at(-2) : null, next: runs[ri + 1]?.pts[1] });
        insideG.push(faceWay(g, prof.length, fj, new THREE.Vector3(0, 1, 0)));
      });
      const [inP] = PROF.n;
      insideG.push(endWall(path, inP, true, dark), endWall(path, inP, false, dark));
      // the cut ends: where a fire trench's wall is opened for a communication trench, the earth either side
      // of the opening is faced off square: the end of the fire step and front wall, or of the back wall,
      // filled in the plane of the opening's edge (both faces)
      const CAP = { front: [[0.5, 0], [1.0, 0], [0.92, -1.25], [0.55, -1.3], [0.5, -1.95]], back: [[-0.45, 0], [-0.45, -1.95], [-1.0, 0]] };
      for (const q of joins) for (const sd of [-1, 1]) for (const wall of q.kind === 'comm-through' ? ['back', 'front'] : [q.kind === 'comm-back' ? 'back' : 'front']) {
        const x = q.x + sd * 0.8, z0 = zf(x);
        const V = CAP[wall].map(([o, h]) => { const z = z0 + s * o; return [x, H(x, z) + h, z]; });
        const pos = [];
        for (let k = 1; k + 1 < V.length; k++) pos.push(...V[0], ...V[k], ...V[k + 1], ...V[0], ...V[k + 1], ...V[k]);
        const cg = new THREE.BufferGeometry();
        cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const n = pos.length / 3;
        cg.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, k) => (k % 2 ? pos[Math.floor(k / 2) * 3 + 1] : pos[Math.floor(k / 2) * 3 + 2]) * 0.6), 2));
        cg.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, k) => { const v = Math.floor(k / 3); return dark(pos[v * 3 + 1] - H(pos[v * 3], pos[v * 3 + 2])); }), 3));
        cg.computeVertexNormals();
        insideG.push(cg);
      }
    }
    // (the gaps in the parapet and parados: wider for a road than for a trench)
    const inParGap = (x) => gaps.some((q) => Math.abs(x - q.x) < (q.kind === 'bridge' ? 2.6 : 1.3));
    const runsOf = (pts) => { const out = []; let cur = []; for (const p of pts) { if (inParGap(p[0])) { if (cur.length > 1) out.push(cur); cur = []; } else cur.push(p); } if (cur.length > 1) out.push(cur); return out; };
    // the opening, marked flat on the ground (several points across, so it follows the ground exactly)
    const wF = C.wF || 1.0, wB = C.wB || 1.0;
    openG.push(strip(path, S([[wF, 0], [wF / 2, 0], [0, 0], [-wB / 2, 0], [-wB, 0]])));
    // the parapet, along the front of the bays and the traverses: its sandbagged inner face and top, then
    // the spoil sloping away towards the enemy
    const front = []; for (let x = x0; x <= x1; x += 2) front.push([x, zf(x)]);
    const k = C.parK, face = C.parFace === 'bags' ? [0, 0, 0, 1, 1, 1] : C.parFace === 'grass' ? [3, 3, 3, 3, 3, 3] : [1, 1, 1, 1, 1, 1];
    // (an old line's banks worn down unevenly along it: higher here, slumped almost flat there)
    const worn = (x) => (C.old ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.043 + 1.3) * Math.sin(x * 0.011 + 0.4), 0.8) : 1);
    for (const run of runsOf(front)) {
      // (the top irregular, as the manual wants it, NIOTW p. 29; knocked down where the bay is blown in)
      const prof = C.old ? [[wF, 0], [wF + 0.4, 0.5 * k], [wF + 1.0, 0.78 * k], [wF + 1.7, 0.72 * k], [wF + 2.5, 0.3 * k], [wF + 3.3, 0]]
        : [[1.0, 0], [1.08, 0.5 * k], [1.3, 0.72 * k], [1.75, 0.8 * k], [2.4, 0.66 * k], [3.4, 0.28 * k], [4.5, 0]];
      const par = strip(run, S(prof), { mats: face, lift, jitter: C.jitter, rand, uLen: 1.8, hScale: (i) => (blownAt(run[i][0]) ? 0.3 : 1) * worn(run[i][0]) });
      aboveG.push(faceWay(par, prof.length, 2, new THREE.Vector3(0, 1, 0)));
    }
    // the parados: behind each bay, and behind each step back round a traverse
    for (const whole of [...bays.map((b) => b.slice(1, -1)), ...detours]) for (const piece of runsOf(whole)) {
      if (piece.length < 2) continue;
      const kp = C.pdoK, pm = C.parFace === 'grass' ? 3 : 2;
      const prof = C.old ? [[-wB, 0], [-wB - 0.45, 0.32 * kp], [-wB - 1.1, 0.45 * kp], [-wB - 1.9, 0.2 * kp], [-wB - 2.7, 0]]
        : [[-1.0, 0], [-1.25, 0.32 * kp], [-1.9, 0.45 * kp], [-2.9, 0.2 * kp], [-3.8, 0]];
      const pdo = strip(piece, S(prof), { mats: [pm, pm, pm, pm], lift, jitter: C.jitter + 0.05, rand, uLen: 2.4, hScale: (i) => (blownAt(piece[i][0]) ? 0.6 : 1) * worn(piece[i][0]) });
      aboveG.push(faceWay(pdo, 5, 1, new THREE.Vector3(0, 1, 0)));
    }
    // each end of a gap in the parapet and parados faced with sandbags, so the earth does not run into it
    for (const q of gaps) {
      const hw = q.kind === 'bridge' ? 2.6 : 1.3;
      for (const sd of [-1, 1]) {
        const x = q.x + sd * (hw + 0.2), gy = H(x, zf(x));
        for (const [o0, o1, h] of [[1.0, 2.6, 0.75], [-1.0, -2.4, 0.45]]) {
          const c0 = zf(x) + s * (o0 + o1) / 2, box = new THREE.BoxGeometry(0.45, h, Math.abs(o1 - o0));
          box.translate(x, gy + h / 2 - 0.05, c0);
          box.groups.forEach((gr, gi) => { gr.materialIndex = gi === 2 ? 1 : 0; });
          aboveG.push(textureUV(box, gy - 0.05));
        }
      }
    }
    // a bay blown in: the parapet knocked down into the trench, earth heaped in it nearly to the top, the
    // revetment broken and hanging, sandbags scattered; a bay repaired: a course or two of new sandbags along
    // the parapet, paler than the old (the filled sandbags kept behind the parados for "building up a gap
    // formed by artillery fire": NIOTW p. 29). How many of each, by line: ASSUMED.
    const { SPOIL, OLD, NEW, TIM, FALLEN } = DEBRIS;
    const at = (x, o) => { const z = zf(x) + s * o; return [x, H(x, z), z]; };
    for (const b of bayInfo) {
      const mx = (b.x0 + b.x1) / 2;
      if (b.blown) {
        // the earth fallen in: lumpy heaps along the bay, spilling down from the broken parapet (highest on the
        // front side, sloping away to the back), not a smooth mound
        for (let k = 0; k < 6; k++) {
          const x = mx + (k / 5 - 0.5) * (b.x1 - b.x0) * 0.8 + (rb() - 0.5) * 0.8, o = 0.15 + rb() * 0.5, [cx, gy, cz] = at(x, o);
          const rad = 0.8 + rb() * 0.6, lump = earthLump(rad, rb);
          const top = gy - 0.35 - (1 - o) * 0.45 - rb() * 0.35;   // (its top a little below the ground: the trench nearly filled)
          debris.push(dcol(lump.translate(cx, top - rad * 0.55, cz), FALLEN.clone().multiplyScalar(0.8 + rb() * 0.4)));
        }
        // clods and lumps over it (chalk on the downs)
        for (let k = 0; k < 14; k++) { const [px, py, pz] = at(mx + (rb() - 0.5) * (b.x1 - b.x0) * 0.8, (rb() - 0.5) * 1.4); debris.push(dcol(new THREE.DodecahedronGeometry(0.1 + rb() * 0.12, 0).translate(px, py - 0.45 - rb() * 0.3, pz), !MAP.summer && !MAP.dry && rb() < 0.4 ? new THREE.Color(0.25, 0.24, 0.21) : SPOIL.clone().multiplyScalar(0.5))); }
        for (let i = 0; i < 3; i++) { const [px, py, pz] = at(mx + (rb() - 0.5) * 6, -0.9 * (rb() < 0.5 ? 1 : -1)); debris.push(dcol(new THREE.BoxGeometry(1.2, 0.9, 0.04).rotateX((rb() - 0.5) * 1.2).rotateZ((rb() - 0.5) * 0.8).translate(px, py - 1.0, pz), C.wallB === 3 ? new THREE.Color(0.11, 0.085, 0.06) : TIM)); }
        for (let i = 0; i < 9; i++) { const [px, py, pz] = at(mx + (rb() - 0.5) * 7, 1.2 + rb() * 2); debris.push(dcol(new THREE.BoxGeometry(0.5, 0.15, 0.28).rotateY(rb() * 3).rotateX((rb() - 0.5) * 0.6).translate(px, py + 0.1, pz), OLD)); }
      }
      if (b.repaired && !b.blown && C.parFace === 'bags') {
        for (let row = 0; row < 2; row++) for (let x = b.x0 + 0.3; x < b.x1 - 0.3; x += 0.52) {
          const [px, py, pz] = at(x + (row % 2) * 0.26, 1.2 + row * 0.08);
          debris.push(dcol(new THREE.BoxGeometry(0.5, 0.15, 0.28).rotateY((rb() - 0.5) * 0.1).translate(px, py + 0.5 * k + 0.08 + row * 0.15, pz), NEW.clone().multiplyScalar(0.9 + rb() * 0.2)));
        }
      } else if (b.repaired && b.blown) {
        // (half built up again: new bags laid across the gap)
        for (let x = b.x0 + 0.5; x < b.x1 - 0.5; x += 0.52) { const [px, py, pz] = at(x, 1.15); debris.push(dcol(new THREE.BoxGeometry(0.5, 0.15, 0.28).translate(px, py + 0.12, pz), NEW)); }
      }
    }
    // the traverses: blocks of earth faced with sandbags, between the bays, as high as the parapet
    const travInfo = travList;
    for (const t0 of traverses) {
      // (an old line's traverses: narrower between its wider, fallen-in trench, and worn down to grassy mounds)
      const t = C.old ? { x0: t0.x0 + 0.75, x1: t0.x1 - 0.75, z0: t0.z0 + s * (wB - 1.0), z1: t0.z1 + s * (wF - 1.0) } : t0;
      const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, gy = Math.min(H(t.x0, t.z0), H(t.x1, t.z1), H(cx, cz));
      const hgt = C.old ? (0.3 + 0.15 * rand()) * worn(cx) + 0.12 : 1.05 + 0.15 * rand(), w = t.x1 - t.x0, d = Math.abs(t.z1 - t.z0);
      if (C.old) {
        // a grassy mound on the ground, rounded all over, running into the parapet in front: a grid over the
        // block (kept clear of the trench round it), raised in a rounded square, its edges just under the ground
        const W = w - 0.2, D = d - 0.3, g = new THREE.PlaneGeometry(W, D, 8, 10).rotateX(-Math.PI / 2), P = g.attributes.position, ph = rand() * 10;
        const zc = cz + s * 0.05, uv = new Float32Array(P.count * 2);
        for (let v = 0; v < P.count; v++) {
          const X = P.getX(v), Z = P.getZ(v), ex = Math.abs(X) / (W / 2), ez = Math.abs(Z) / (D / 2), q = Math.pow(Math.pow(ex, 4) + Math.pow(ez, 4), 0.25);
          const bump = q < 1 ? Math.pow(0.5 + 0.5 * Math.cos(q * Math.PI), 0.7) : 0, x = cx + X, z = zc + Z;
          P.setXYZ(v, x, H(x, z) - 0.06 + hgt * bump * (1 + 0.12 * Math.sin(X * 2.3 + ph) * Math.cos(Z * 1.7 + ph)), z);
          uv[v * 2] = x / 2.4; uv[v * 2 + 1] = z / 2.4;
        }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
        g.computeVertexNormals();
        g.addGroup(0, g.index.count, 3);
        travInfo.push({ x0: t.x0, x1: t.x1, z0: Math.min(t.z0, t.z1), z1: Math.max(t.z0, t.z1), cx, cz, gy, h: hgt });
        aboveG.push(g);
        continue;
      }
      // (not a block: its sides battered back as they rise, its top rounded and uneven, earth thrown up on it)
      const box = new THREE.BoxGeometry(w, hgt, d, 6, 3, 6), P = box.attributes.position, ph = rand() * 10;
      for (let v = 0; v < P.count; v++) {
        const X = P.getX(v), Y = P.getY(v), Z = P.getZ(v), up = (Y + hgt / 2) / hgt;
        const k = 1 - (C.old ? 0.45 : 0.12) * up, ex = Math.abs(X) / (w / 2), ez = Math.abs(Z) / (d / 2);
        const crown = up > 0.99 ? 0.16 * (1 - ex * ex) * (1 - ez * ez) + 0.06 * Math.sin(X * 3.1 + ph) * Math.cos(Z * 2.3 + ph) - 0.08 * Math.max(ex, ez) : 0;
        P.setXYZ(v, X * k, Y + crown, Z * (1 - 0.06 * up));
      }
      box.computeVertexNormals();
      travInfo.push({ x0: t.x0, x1: t.x1, z0: Math.min(t.z0, t.z1), z1: Math.max(t.z0, t.z1), cx, cz, gy: gy - 0.3, h: hgt });
      box.translate(cx, gy - 0.3 + hgt / 2, cz);   // (its top a little above the parapet's, its foot sunk in)
      // (the box's groups: +x −x +y −y +z −z; the top is spoil, the sides sandbags)
      box.groups.forEach((gr, gi) => { gr.materialIndex = C.old ? 3 : gi === 2 ? 1 : 0; });
      aboveG.push(textureUV(box, gy - 0.3));
    }
  }
  // the communication trenches: narrower, no fire step, low banks of spoil either side
  // (walls: an end wall at each end, or not where it opens into a fire trench; trim: metres of its banks left
  // off at each end, clear of a fire trench's parapet and parados or of a road's bank)
  for (const { pts: raw, walls = [true, true], trim = [0, 0] } of lines.comm) {
    // (every metre or so, so that the banks can be trimmed to the metre)
    const pts = [];
    for (let i = 0; i + 1 < raw.length; i++) { const [ax, az] = raw[i], [bx, bz] = raw[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az))); for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
    pts.push(raw[raw.length - 1]);
    paths.push({ pts, s: 0, C: null, wF: 0.8, wB: 0.8 });
    // (its floor as deep as the fire trenches', so the two meet flush where they join)
    const inP = [[0.8, 0], [0.45, -1.95], [-0.45, -1.95], [-0.8, 0]];
    const g = strip(pts, inP, { mats: [1, 2, 3], shade: dark, uLen: 1.8 });
    insideG.push(faceWay(g, 4, 1, new THREE.Vector3(0, 1, 0)));
    if (walls[0]) insideG.push(endWall(pts, inP, true, dark));
    if (walls[1]) insideG.push(endWall(pts, inP, false, dark));
    openG.push(strip(pts, [[0.8, 0], [0, 0], [-0.8, 0]]));
    const along = [0]; for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = along[along.length - 1], bankPts = pts.filter((_, i) => along[i] >= trim[0] && along[i] <= L - trim[1]);
    if (bankPts.length < 2) continue;
    for (const sd of [1, -1]) {
      const bank = strip(bankPts, [[0.8 * sd, 0], [1.2 * sd, 0.35], [1.9 * sd, 0.3], [2.8 * sd, 0]].sort((a, b) => a[0] - b[0]), { mats: [2, 2, 2], lift, jitter: 0.3, rand, uLen: 2.4 });
      aboveG.push(faceWay(bank, 4, 1, new THREE.Vector3(0, 1, 0)));
    }
  }
  // Water standing on the floors. A trench was a drain for the ground round it: in wet weather water ran in
  // and lay on the floor in its low stretches, over the duckboards, knee-deep where the sumps had failed; in
  // summer its floor dried out but for the lowest places (the duckboards were laid to keep men out of it,
  // NIOTW; docs/ground-notes.md, "Water in the trenches"). Drawn as a sheet along each floor, level across each
  // dip in it: each point's height above the lowest floor within 15 m (in uv.y), the sheet raised there to
  // that lowest floor plus how deep the water stands (uDepth: the season and the rain, the figures ASSUMED),
  // and kept under the floor where the floor is higher. None in the dry hills, nor in the old lines' hollows.
  const waterG = [];
  if (!MAP.dry) for (const P of paths) {
    if (P.C && P.C.old) continue;
    const g = faceWay(strip(P.pts, [[-0.42, -1.95], [0.42, -1.95]]), 2, 0, new THREE.Vector3(0, 1, 0));
    const pos = g.attributes.position, uv = g.attributes.uv, n = P.pts.length, y = new Float32Array(n), a = new Float32Array(n);
    for (let i = 0; i < n; i++) { y[i] = (pos.getY(2 * i) + pos.getY(2 * i + 1)) / 2; a[i] = uv.getX(2 * i) * 1.8; }
    for (let i = 0, lo = 0, hi = 0; i < n; i++) {
      let m = y[i];
      for (let j = i; j >= 0 && a[i] - a[j] < 15; j--) m = Math.min(m, y[j]);
      for (let j = i; j < n && a[j] - a[i] < 15; j++) m = Math.min(m, y[j]);
      for (const k of [2 * i, 2 * i + 1]) { pos.setY(k, y[i]); uv.setY(k, y[i] - m); }
    }
    waterG.push(g);
  }
  const DEPTH = { value: 0 }, SEASON = MAP.summer ? -0.04 : 0.05;
  const waterMat = waterMaterial(new THREE.MeshStandardMaterial({ color: 0x2a2820, roughness: 0.1, metalness: 0.15, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }));
  const wPrev = waterMat.onBeforeCompile;
  waterMat.onBeforeCompile = (sh, r) => {
    wPrev(sh, r);
    sh.uniforms.uDepth = DEPTH;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uDepth;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += uDepth > uv.y ? uDepth - uv.y : -0.05;');
  };
  const group = new THREE.Group();
  if (waterG.length) {
    const wm = new THREE.Mesh(mergeAll(waterG), waterMat);
    wm.renderOrder = ORDER.inside + 0.5; wm.matrixAutoUpdate = false; wm.receiveShadow = true; wm.name = 'water in the trenches';
    wm.onBeforeRender = () => { DEPTH.value = Math.max(0, SEASON + 0.22 * soil.rain()); };
    wm.frustumCulled = false;
    group.add(wm);
  }
  const add = (byMat, mats, order, cast, receive, tag = {}) => {
    for (const [mi, list] of byMat) {
      const geo = mergeAll(list);
      const m = new THREE.Mesh(geo, mi < 0 ? mats[1] : mats[mi]);
      m.renderOrder = order; m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false;
      Object.assign(m.userData, tag);
      group.add(m);
    }
  };
  // (above: what shellfire knocks down, src/trenchdamage.js)
  add(merge(aboveG), above, 0, true, true, { above: true });
  if (debris.length) {
    const dm = new THREE.Mesh(mergeAll(debris), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    dm.castShadow = dm.receiveShadow = true; dm.matrixAutoUpdate = false; dm.name = 'trench damage and repairs';
    group.add(dm);
  }
  // (the end walls have no groups: earth)
  add(merge(insideG), insideMats, ORDER.inside, true, true, { inside: true });
  const openGeo = mergeAll(openG);
  for (const [mat, order] of [[mark, ORDER.mark], [clear, ORDER.clear]]) {
    const m = new THREE.Mesh(openGeo, mat);
    m.renderOrder = order; m.matrixAutoUpdate = false;
    group.add(m);
  }
  group.userData.lines = info;
  group.userData.paths = paths;
  scene.add(group);
  return group;
}
// The debris of a bay blown in (here, and by the session's shelling: src/trenchdamage.js): fallen earth (warm
// and dark, or the sky's light turns it grey-blue), clods, old sandbags and new, broken revetment
export const DEBRIS = {
  SPOIL: MAP.dry ? new THREE.Color(0.2, 0.17, 0.12) : new THREE.Color(0.13, 0.115, 0.09), OLD: new THREE.Color(0.075, 0.066, 0.05),
  NEW: new THREE.Color(0.2, 0.18, 0.13), TIM: new THREE.Color(0.06, 0.045, 0.03),
  FALLEN: MAP.dry ? new THREE.Color(0.11, 0.08, 0.05) : MAP.summer ? new THREE.Color(0.07, 0.048, 0.028) : new THREE.Color(0.055, 0.04, 0.026),
};
// a heap of fallen earth, lumpy, not a smooth mound (each corner pushed in or out by where it is, so faces that
// share it stay joined)
export function earthLump(rad, rb, detail = 2) {
  const g = new THREE.IcosahedronGeometry(rad, detail), P = g.attributes.position, seed = rb() * 100;
  for (let v = 0; v < P.count; v++) {
    const X = P.getX(v), Y = P.getY(v), Z = P.getZ(v), f = 0.75 + 0.45 * (0.5 + 0.5 * Math.sin(X * 5.1 + seed) * Math.cos(Z * 4.3 - seed * 0.7 + Y * 3.7));
    P.setXYZ(v, X * f, Math.max(-0.2, Y) * f * 0.7, Z * f);
  }
  g.computeVertexNormals();
  return g;
}
// a geometry coloured all over (for mergeAll: position, normal, uv, colour)
export function dcol(g, c) {
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// What each line was like (indices into the inside materials: 0 sandbags, 1 earth, 3 corrugated iron, 4 hurdles,
// 5 boards). parK, pdoK: the parapet's and parados's height; damage, repair: the share of bays blown in, and
// repaired (ASSUMED shares). Sources and what is ASSUMED: docs/trench-notes.md.
//   front: our front line, sandbagged, its parados as high as its parapet and both tops irregular (NIOTW p. 29)
//   support: hurdle-revetted (the manual's best revetment, NIOTW p. 28), lower, less sandbagged
//   reserve: older and less shelled, hurdled, its spoil grassed over
//   gfront, gsupport, gsecond: the enemy's, timber-revetted (ASSUMED); the front line knocked about by our
//     bombardment, the second position hardly touched
//   redoubt, outpost: the open front's works, lighter
//   old: an old line, given up long ago (src/oldline.js): shallow, its sides fallen in, grassed over; wF, wB:
//     how far its opening reaches in front and behind (m), wider than a trench in use, its sides slumped
// How each bay's walls were faced, the materials (insideMats) 0 sandbags, 1 bare earth, 3 corrugated iron,
// 4 hurdles (wattle), 5 planks; [front wall, back wall] each a choice (repeats weight it), and the chance of
// duckboards on its floor (else trodden earth). A line was revetted with what came up the communication
// trench that week, so no two bays quite alike (NIOTW p. 28: hurdles). The Germans faced and floored theirs
// as a rule; the French with fascines and wattle where they could, but often bare, with logs or nothing
// underfoot (Musée de l'Armée, the Aisne trench model of 1915). The proportions ASSUMED:
// docs/trench-notes.md, "Each bay faced as it came".
export const WALLS = {
  front: [[0, 0, 0, 4], [3, 3, 4, 5, 1], 0.85],
  support: [[4, 4, 1, 0], [4, 1, 3], 0.7],
  reserve: [[4, 1, 1], [1, 1, 4], 0.4],
  gfront: [[5, 5, 4], [5, 5, 1], 0.9],
  gsupport: [[5, 4], [4, 5, 1], 0.8],
  gsecond: [[5, 5, 4], [5, 4], 0.9],
  fr: [[4, 4, 1, 1, 0], [1, 1, 4, 3], 0.4],
};
export const CHAR = {
  front: { wallF: 0, wallB: 3, parFace: 'bags', parK: 1.0, pdoK: 1.8, jitter: 0.35, damage: 0.12, repair: 0.3 },
  support: { wallF: 4, wallB: 4, parFace: 'spoil', parK: 0.8, pdoK: 1.2, jitter: 0.25, damage: 0.07, repair: 0.12 },
  reserve: { wallF: 4, wallB: 1, parFace: 'grass', parK: 0.6, pdoK: 0.9, jitter: 0.2, damage: 0.03, repair: 0.04 },
  gfront: { wallF: 5, wallB: 5, parFace: 'bags', parK: 1.0, pdoK: 1.1, jitter: 0.3, damage: 0.32, repair: 0.1 },
  gsupport: { wallF: 5, wallB: 4, parFace: 'spoil', parK: 0.9, pdoK: 1.0, jitter: 0.25, damage: 0.16, repair: 0.06 },
  gsecond: { wallF: 5, wallB: 5, parFace: 'spoil', parK: 0.95, pdoK: 1.0, jitter: 0.15, damage: 0.03, repair: 0.02 },
  redoubt: { wallF: 0, wallB: 1, parFace: 'bags', parK: 0.8, pdoK: 0.8, jitter: 0.25, damage: 0.1, repair: 0.05 },
  outpost: { wallF: 0, wallB: 1, parFace: 'bags', parK: 0.85, pdoK: 1.0, jitter: 0.3, damage: 0.05, repair: 0.2 },
  old: { wallF: 6, wallB: 6, parFace: 'grass', parK: 0.5, pdoK: 0.6, jitter: 0.45, damage: 0, repair: 0, old: true, wF: 1.35, wB: 1.25 },
};
// one geometry of many (position, normal, uv and colour; indexed, so shared vertices are drawn once)
export function mergeAll(list) {
  const SIZE = { position: 3, normal: 3, uv: 2, color: 3 };
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const arrs = Object.fromEntries(Object.entries(SIZE).map(([k, n]) => [k, new Float32Array(nv * n)])), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    for (const [k, size] of Object.entries(SIZE)) {
      if (g.attributes[k]) arrs[k].set(g.attributes[k].array, vo * size);
      else if (k === 'color') arrs[k].fill(1, vo * size, (vo + n) * size);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo;
    else for (let i = 0; i < n; i++) idx[io++] = i + vo;
    vo += n;
  }
  const out = new THREE.BufferGeometry();
  for (const [k, size] of Object.entries(SIZE)) out.setAttribute(k, new THREE.BufferAttribute(arrs[k], size));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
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

// Shell craters, left where rounds strike the ground and kept for the rest of the session.
//
// Each crater is a real hollow below the ground. An invisible disc marks the hole in the stencil
// buffer; the ground is not drawn there, so the bowl beneath shows through. Round it there is a raised
// lip of thrown-up earth and a scatter of spoil. All of it is instanced, so hundreds of craters cost a
// handful of draw calls.
//
// Sizes per shell (radius and depth at ground level, metres), roughly as period reports describe them:
//   4.5-in howitzer H.E. (35 lb shell, 4.3 lb amatol)   ~3 m across, ~1 m deep
//   18-pr H.E. (18½ lb shell, under 1 lb of filling)     ~1.8 m across, ~0.45 m deep
//   60-pr and 6-in H.E. (scaled by the cube root of the filling, ASSUMED)  ~3.4 and ~4.2 m across
//   shrapnel bursting on graze (a small powder charge)    a shallow scrape, ~0.7–0.9 m across
//   shrapnel bursting in the air                          no crater: the balls only kick up dust
// A fresh crater also depends on the ground (src/soil.js): deeper in mud, chalk thrown up where it goes
// through the topsoil, water seeping into it in sodden ground.
//
// Where craters overlap, each one's bowl and lip are cut away inside its neighbours' holes (cutAway, below),
// so the ground left is what neither blast removed: no lip across another's hole, no wall standing in it.
import * as THREE from 'three';

import { H, groundNormal } from './ground.js';
import { holeMaterials, ORDER } from './trenches.js';
import { MAP } from './maps.js';
import { waterMaterial } from './water.js';
import { mulberry, sstep } from './util.js';
import { soilAt, soil } from './soil.js';

// The first OLD instances are the old craters of the shelled ground, placed once and kept (add with
// { old: true }); the rest are the session's own, the oldest reused once there are more than that.
// (old: the shelled belt's, the roads', the ground behind our line and the old no man's land of 1915)
const OLD_N = MAP.holedFront ? 4000 : MAP.harassed ? 3600 : 3200, CAP_N = OLD_N + 900;   // (more where the front is held from shell holes, src/targets.js, or the map shelled all over, src/harass.js)

// chalk: the spoil of a mine crater, blown up from the chalk under the soil: white lumps, grey flints, a little earth
function earthTexture(seed, repeat, chalk = false) {
  const rand = mulberry(seed);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = chalk ? '#9a917e' : '#6c5a45'; g.fillRect(0, 0, 256, 256);   // freshly turned earth, lighter than the turf
  for (let i = 0; i < 2600; i++) {
    const k = rand();
    // clods, darker damp earth and a few flecks of chalk
    g.fillStyle = chalk ? (k < 0.12 ? `rgba(60,56,50,${0.25 + rand() * 0.3})` : k < 0.38 ? `rgba(102,80,56,${0.2 + rand() * 0.3})` : k < 0.7 ? `rgba(214,208,192,${0.2 + rand() * 0.35})` : `rgba(130,122,106,${0.15 + rand() * 0.25})`)   // flints, earth, chalk lumps, shadow
      : k < 0.05 ? `rgba(205,198,178,${0.25 + rand() * 0.3})` : k < 0.55 ? `rgba(40,30,20,${0.15 + rand() * 0.25})` : `rgba(140,118,90,${0.1 + rand() * 0.25})`;   // chalk, damp clods, dry earth
    const r = 1 + rand() * (k < 0.05 ? 1.5 : 5);
    g.beginPath(); g.arc(rand() * 256, rand() * 256, r, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.repeat.set(...repeat);   // round the crater and down its side, so the clods aren't stretched
  return t;
}
// the spoil thrown out round the crater: dark and lumpy near the lip, scattered further out
function spoilTexture(chalk = false) {
  const rand = mulberry(31);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  if (chalk) { grd.addColorStop(0, 'rgba(150,142,124,0.6)'); grd.addColorStop(0.45, 'rgba(146,138,120,0.32)'); grd.addColorStop(1, 'rgba(146,138,120,0)'); }
  else { grd.addColorStop(0, 'rgba(78,62,44,0.8)'); grd.addColorStop(0.45, 'rgba(86,70,50,0.5)'); grd.addColorStop(1, 'rgba(86,70,50,0)'); }   // (turned earth: browner and lighter than the turf in shade)
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2, d = 40 + Math.pow(rand(), 1.6) * 88;
    const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
    g.fillStyle = chalk ? `rgba(${rand() < 0.3 ? '90,84,74' : '232,228,216'},${0.25 + rand() * 0.45 * (1 - d / 140)})`
      : rand() < 0.15 ? `rgba(170,160,140,${0.2 + rand() * 0.3})` : `rgba(${rand() < 0.5 ? '44,34,24' : '96,80,58'},${0.25 + rand() * 0.45 * (1 - d / 140)})`;
    g.beginPath(); g.arc(x, y, 0.8 + rand() * 3.2 * (1 - d / 150), 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// a lathe with a ragged edge, so no two craters look turned on a lathe
// (big: a mine crater's, blown by a charge far down and running into its neighbours, more irregular still)
function ragged(geo, amt, big = false) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z);
    const k = 1 + amt * (Math.sin(a * 5 + 1.3) * 0.6 + Math.sin(a * 9 + 4.1) * 0.4) + (big ? 0.09 * Math.sin(a * 2 + 0.7) + 0.06 * Math.sin(a * 3 + 2.2) + 0.03 * Math.sin(a * 13 + 0.4) : 0);
    p.setXYZ(i, Math.cos(a) * r * k, v.y, Math.sin(a) * r * k);
  }
  geo.computeVertexNormals();
  return geo;
}

// Up to 8 neighbours a crater: each crater's inverse matrix (3 rows, world to the unit bowl) in a float
// texture, 64 craters to a row, and each instance's neighbours in two vec4 attributes (−1: none). A bowl or
// lip fragment inside a neighbour's hole (above its bowl, within its ragged edge) is not drawn, nor does
// it cast a shadow.
const NB = 8, ROW = 64;
// (whether the point w3 is in crater idx's hole: within its ragged edge and above its bowl)
const HOLE_GLSL = (big) => /* glsl */`
uniform highp sampler2D tCrater;
bool inHoleAt(float idx, vec3 w3) {
  ivec2 b = ivec2(int(mod(idx, ${ROW}.0)) * 3, int(idx / ${ROW}.0));
  vec4 w = vec4(w3, 1.0);
  vec3 l = vec3(dot(texelFetch(tCrater, b, 0), w), dot(texelFetch(tCrater, b + ivec2(1, 0), 0), w), dot(texelFetch(tCrater, b + ivec2(2, 0), 0), w));
  float a = atan(l.z, l.x);
  float k = 1.0 + 0.07 * (sin(a * 5.0 + 1.3) * 0.6 + sin(a * 9.0 + 4.1) * 0.4)${big ? ' + 0.09 * sin(a * 2.0 + 0.7) + 0.06 * sin(a * 3.0 + 2.2) + 0.03 * sin(a * 13.0 + 0.4)' : ''};
  float rho = length(l.xz) / k;
  if (rho >= 0.99) return false;
  float t = asin(rho) / 1.5707963;
  return l.y > -sqrt(1.0 - rho * rho) * (1.0 - 0.15 * t * t) + 0.01;
}`;
const CUT_GLSL = (big) => HOLE_GLSL(big) + /* glsl */`
flat varying vec4 vNbA; flat varying vec4 vNbB; varying vec3 vCw;
bool inHole(float idx) { return inHoleAt(idx, vCw); }`;
// Every crater is listed in the 8 m cells it reaches, up to eight to a cell, in a texture (CELLS square,
// wrapping round every CELLS cells; its second half the fifth to eighth), so that anything drawn can be cut
// away inside any crater's hole: craters.cutMaterial
const CELLS = 256, CELL_M = 8;
const ANY_GLSL = /* glsl */`
uniform highp sampler2D tCell;
varying vec3 vAw;
bool inAnyHole(vec3 w) {
  ivec2 c = ivec2(floor(w.xz / ${CELL_M}.0)) & ${CELLS - 1};
  for (int L = 0; L < 2; L++) {
    vec4 e = texelFetch(tCell, ivec2(c.x, c.y + L * ${CELLS}), 0);
    for (int i = 0; i < 4; i++) { if (e[i] < 0.0) return false; if (inHoleAt(e[i], w)) return true; }
  }
  return false;
}`;
// (trench: a lip is cut away too where it would lie across a trench's open top, so the trench runs into the
// crater: tr and tr2, the two nearest trenches' middles there (x, z) and the way across each over its
// half-width, or zero where none; two, for where a communication trench joins a fire trench)
function cutAway(mat, tex, big, trench = false) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.tCrater = { value: tex };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nbA; attribute vec4 nbB; flat varying vec4 vNbA; flat varying vec4 vNbB; varying vec3 vCw;' + (trench ? ' attribute vec4 tr; attribute vec4 tr2; flat varying vec4 vTr; flat varying vec4 vTr2;' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vNbA = nbA; vNbB = nbB; vCw = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;' + (trench ? ' vTr = tr; vTr2 = tr2;' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CUT_GLSL(big) + (trench ? '\nflat varying vec4 vTr; flat varying vec4 vTr2;\nbool overTrench(vec4 t) { return dot(t.zw, t.zw) > 0.0 && abs(dot(vCw.xz - t.xy, t.zw)) < 1.0; }' : ''))
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${trench ? `
  if (overTrench(vTr) || overTrench(vTr2)) discard;` : ''}
  if (vNbA.x >= 0.0) {
    float nb[8] = float[8](vNbA.x, vNbA.y, vNbA.z, vNbA.w, vNbB.x, vNbB.y, vNbB.z, vNbB.w);
    for (int i = 0; i < 8; i++) { if (nb[i] < 0.0) break; if (inHole(nb[i])) discard; }
  }`);
  };
  mat.customProgramCacheKey = () => 'crater-cut' + (big ? '-big' : '') + (trench ? '-tr' : '') + mat.type;
  return mat;
}

// opts.chalk: a set of mine craters (src/mines.js), white chalk thrown up from under the soil; opts.cap: how many,
// all of them kept (old)
export function buildCraters(scene, ground, { chalk = false, cap = 0 } = {}) {
  const OLD = cap || OLD_N, CAP = cap || CAP_N;
  // the bowl: unit radius at ground level, unit depth; seen only through the hole
  const bowlPts = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; bowlPts.push(new THREE.Vector2(Math.max(0.001, Math.sin(t * Math.PI / 2) * 1.0), -Math.cos(t * Math.PI / 2) * (1 - 0.15 * t * t))); }
  bowlPts.push(new THREE.Vector2(1.02, 0.02));
  const SEG = chalk ? 56 : 28, SEG_FAR = chalk ? 20 : 10;
  // darker towards the floor, where less sky reaches: the strongest cue that it is a hollow
  const bowlOf = (pts, seg) => {
    const g = ragged(new THREE.LatheGeometry(pts, seg), 0.07, chalk), pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = 0.38 + 0.62 * Math.pow(THREE.MathUtils.clamp(1 + pos.getY(i), 0, 1), 0.8); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  // the lip: earth thrown up round the edge, rising to about a third of the depth
  const rimPts = [[0.96, -0.02], [1.02, 0.22], [1.12, 0.4], [1.3, 0.32], [1.55, 0.13], [1.8, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  // (near the camera in full; further off in coarser facets: craters.update, below)
  const bowlGeo = bowlOf(bowlPts, SEG), bowlFar = bowlOf(bowlPts.filter((_, i) => i % 2 === 0 || i === bowlPts.length - 1), SEG_FAR);
  const rimGeo = ragged(new THREE.LatheGeometry(rimPts, SEG), 0.07, chalk), rimFar = ragged(new THREE.LatheGeometry(rimPts, SEG_FAR), 0.07, chalk);
  const capGeo = ragged(new THREE.CircleGeometry(1.0, SEG).rotateX(-Math.PI / 2), 0.07, chalk);
  const spoilGeo = new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2);

  // inside faces only: the outside of the near wall must not show through the hole (it would read as a mound)
  const bowlMat = new THREE.MeshStandardMaterial({ map: earthTexture(7, chalk ? [14, 4] : [7, 2], chalk), color: chalk ? 0xc9b9a0 : 0xffffff, vertexColors: true, roughness: 1, side: THREE.BackSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
  const rimMat = new THREE.MeshStandardMaterial({ map: earthTexture(8, chalk ? [18, 3] : [9, 1.5], chalk), color: chalk ? 0xc6b49a : 0xb09c82, roughness: 1, side: THREE.DoubleSide });
  const cutTex = new THREE.DataTexture(new Float32Array(ROW * 3 * Math.ceil(CAP / ROW) * 4), ROW * 3, Math.ceil(CAP / ROW), THREE.RGBAFormat, THREE.FloatType);
  cutTex.needsUpdate = true;
  cutAway(bowlMat, cutTex, chalk); cutAway(rimMat, cutTex, chalk, true);
  const depthMat = cutAway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), cutTex, chalk);
  const rimDepth = cutAway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), cutTex, chalk, true);
  // the hole: marked in the stencil where it can be seen, after the ground, and the depth there cleared (src/trenches.js)
  const { mark: capMat, clear: clearMat } = holeMaterials();
  const spoilMat = new THREE.MeshStandardMaterial({ map: spoilTexture(chalk), transparent: true, depthWrite: false, roughness: 1,
    polygonOffset: true, polygonOffsetFactor: -3, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  // and the ground is not drawn where a hole is
  Object.assign(ground.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });

  const make = (geo, mat, order, cast, receive) => {
    const im = new THREE.InstancedMesh(geo, mat, CAP);
    im.count = 0; im.renderOrder = order; im.castShadow = cast; im.receiveShadow = receive;
    im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(im);
    return im;
  };
  const caps = make(capGeo, capMat, ORDER.mark, false, false);
  const clears = make(capGeo, clearMat, ORDER.clear, false, false);
  const bowls = make(bowlGeo, bowlMat, ORDER.inside, true, true), bowlsFar = make(bowlFar, bowlMat, ORDER.inside, false, true);
  const rims = make(rimGeo, rimMat, 0, true, true), rimsFar = make(rimFar, rimMat, 0, false, true);
  bowls.frustumCulled = rims.frustumCulled = true;   // (their bounds: craters.update)
  // (each near and far pair shares its neighbour lists, packed in the same order)
  const nbAttrs = [[bowls, rims], [bowlsFar, rimsFar]].map((pair) => {
    const A = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4).fill(-1), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4).fill(-1), 4);
    A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage);
    for (const im of pair) { im.geometry.setAttribute('nbA', A); im.geometry.setAttribute('nbB', B); im.customDepthMaterial = depthMat; }
    return [A, B];
  });
  // (the lips' trench cut, near and far)
  const trAttrs = [rims, rimsFar].map((im) => {
    const A = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * 8), 8, 1).setUsage(THREE.DynamicDrawUsage);
    im.geometry.setAttribute('tr', new THREE.InterleavedBufferAttribute(A, 4, 0)); im.geometry.setAttribute('tr2', new THREE.InterleavedBufferAttribute(A, 4, 4));
    im.customDepthMaterial = rimDepth;
    return A;
  });
  const spoil = make(spoilGeo, spoilMat, 0, false, true);
  // standing water in some of the old craters: a flat, dark, glossy pool part-way down the bowl, seen
  // through the hole like the bowl itself
  // (its surface moving in the wind and the rain, and shivered by blasts: src/water.js)
  const poolMat = waterMaterial(new THREE.MeshStandardMaterial({ color: 0x1d1c17, roughness: 0.08, metalness: 0.15,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }));
  const pools = make(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), poolMat, ORDER.inside + 0.5, false, true);
  // (instances not used yet are shrunk to nothing, so a gap in the old block draws nothing)
  {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const im of [caps, clears, spoil, pools]) for (let i = 0; i < CAP; i++) im.setMatrixAt(i, zero);
    const white = new THREE.Color(1, 1, 1);
    for (const im of [bowls, bowlsFar, rims, rimsFar, spoil]) for (let i = 0; i < CAP; i++) im.setColorAt(i, white);
  }
  // Age. A fresh crater is raw: its lip sharp and high, its earth bare and lighter than the turf, its spoil
  // thrown out round it. Over the months weeds and grass come back over the spoil and down into the bowl,
  // and rain and frost wear the lip down; an old crater is a softened, green hollow. (In the photographs of
  // 1916 the old craters of the earlier fighting are grown over between the fresh ones; how fast is ASSUMED.)
  // (in dry country nothing much grows back: the lip only weathers to the colour of the dust)
  const GROWN = MAP.dry ? new THREE.Color(0.95, 0.9, 0.8) : MAP.summer ? new THREE.Color(0.62, 0.68, 0.46) : new THREE.Color(0.56, 0.62, 0.46);
  // (and after a year or two a hollow in the turf, green as the grass round it: opts.turf)
  const TURF = MAP.summer ? new THREE.Color(0.95, 1.55, 0.62) : new THREE.Color(0.85, 1.4, 0.62);
  const tint = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1), CHALK = new THREE.Color(1.7, 2.0, 2.45);   // (on the brown earth: pale grey-white)

  let n = 0, old = 0, top = 0;   // the session's craters, the old ones, and the highest instance used + 1
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const tilt = new THREE.Quaternion(), nrm = new THREE.Vector3(), up = new THREE.Vector3();
  const craters = { changed: false, list: [], holes: [] };   // (holes: where each is, for what must not stand in one)
  // each crater's bowl and lip (matrix, colour), shared out between the near and far meshes by craters.update
  const MB = new Float32Array(CAP * 16), MR = new Float32Array(CAP * 16), CB = new Float32Array(CAP * 3), CR = new Float32Array(CAP * 3), live = new Uint8Array(CAP);
  const NBR = new Float32Array(CAP * NB).fill(-1), CX = new Float32Array(CAP), CZ = new Float32Array(CAP), CR2 = new Float32Array(CAP), TR = new Float32Array(CAP * 8);
  const grid = new Map(), CELL = 8;
  let reach = 0;   // (the widest crater's reach yet, for the search)
  const cellOf = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const unlink = (i) => {
    for (let a = 0; a < NB; a++) {
      const j = NBR[i * NB + a]; if (j < 0) break;
      const L = Array.from(NBR.subarray(j * NB, j * NB + NB)).filter((v) => v >= 0 && v !== i);
      NBR.fill(-1, j * NB, j * NB + NB); NBR.set(L, j * NB);
    }
    NBR.fill(-1, i * NB, i * NB + NB);
    const c = grid.get(cellOf(CX[i], CZ[i])), at = c ? c.indexOf(i) : -1; if (at >= 0) c.splice(at, 1);
  };
  const addTo = (i, j) => { for (let a = 0; a < NB; a++) if (NBR[i * NB + a] < 0) { NBR[i * NB + a] = j; return; } };
  const link = (i, x, z, R) => {
    CX[i] = x; CZ[i] = z; CR2[i] = R; reach = Math.max(reach, R);
    const span = Math.ceil((R + reach) / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let gx = cx - span; gx <= cx + span; gx++) for (let gz = cz - span; gz <= cz + span; gz++) {
      const c = grid.get(`${gx},${gz}`); if (!c) continue;
      for (const j of c) if (Math.hypot(CX[j] - x, CZ[j] - z) < R + CR2[j]) { addTo(i, j); addTo(j, i); }
    }
    const key = cellOf(x, z); (grid.get(key) || grid.set(key, []).get(key)).push(i);
  };
  // (the cells each crater is listed in, by their first texel's index)
  const cellTex = new THREE.DataTexture(new Float32Array(CELLS * CELLS * 2 * 4).fill(-1), CELLS, CELLS * 2, THREE.RGBAFormat, THREE.FloatType);
  cellTex.needsUpdate = true;
  const inCells = new Array(CAP);
  const slotAt = (t, k) => (t + (k >> 2) * CELLS * CELLS) * 4 + (k & 3);
  const uncell = (i) => {
    const D = cellTex.image.data;
    for (const t of inCells[i] || []) {
      const L = []; for (let k = 0; k < 8; k++) { const v = D[slotAt(t, k)]; if (v >= 0 && v !== i) L.push(v); }
      for (let k = 0; k < 8; k++) D[slotAt(t, k)] = k < L.length ? L[k] : -1;
    }
    inCells[i] = null;
  };
  const encell = (i, x, z, R) => {
    const D = cellTex.image.data, list = [], m = CELLS - 1;
    for (let gx = Math.floor((x - R) / CELL_M); gx <= Math.floor((x + R) / CELL_M); gx++) for (let gz = Math.floor((z - R) / CELL_M); gz <= Math.floor((z + R) / CELL_M); gz++) {
      const t = (gz & m) * CELLS + (gx & m);
      let k = 0; while (k < 8 && D[slotAt(t, k)] >= 0) k++;
      D[slotAt(t, k < 8 ? k : i % 8)] = i;   // (a full cell: one listed already gives way)
      list.push(t);
    }
    inCells[i] = list; cellTex.needsUpdate = true;
  };
  // Cut any material away inside the craters' holes
  craters.cutMaterial = (mat) => {
    if (mat.userData.craterCut) return mat;
    mat.userData.craterCut = true;
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(mat, sh, r);
      sh.uniforms.tCrater = { value: cutTex }; sh.uniforms.tCell = { value: cellTex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAw;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\n  vAw = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n  vAw = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HOLE_GLSL(chalk) + ANY_GLSL)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (inAnyHole(vAw)) discard;');
    };
    mat.needsUpdate = true;
    return mat;
  };
  // (and for the shadows they cast: a mesh's customDepthMaterial)
  craters.cutDepth = craters.cutMaterial(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const _inv = new THREE.Matrix4();
  let dirty = true, sortedAt = 0;
  const lodAt = new THREE.Vector3(Infinity, 0, 0), NEAR = 260;
  // size: { r, d } radius and depth in metres
  // opts.old: one of the old craters of the shelled ground (kept for good); opts.water: with a pool in it;
  // opts.age: 0 fresh (the default) to 1, grown over and worn down (opts.turf: grassed right over, years old); opts.stretch, opts.yaw: drawn out long (a man's
  // scrape in the ground rather than a shell's hole) and which way
  // Water in the old craters: how much stands in each follows the ground and the weather, not chance alone.
  // It drains to the low ground (a crater lower than the ground 40 m round it fills first), lies longer in
  // the wet seasons than in summer, not at all in the dry hills, and rises as the rain goes on; an old,
  // puddled bowl holds it better than a fresh one in broken ground. (So in the photographs: the shell holes
  // of the valleys and hollows brimming in the autumn, the summer's dry but for the deepest. The weights
  // ASSUMED: docs/ground-notes.md, "Water in the shell holes".) opts.water: one that holds water whatever the
  // weather (the forts' ditches, the mines' old craters).
  const SEASON = MAP.dry ? -9 : MAP.summer ? 0.05 : 0.3, POOL = new Float32Array(CAP * 8);   // x, g, z, r·sq, r, d, need, (unused)
  let poolWet = -1;
  const pose = (i, wet) => {
    const o = i * 8, need = POOL[o + 6];
    const fill = POOL[o + 4] > 0 ? Math.min(1, Math.max(0, SEASON + 0.5 * wet - need) * 1.6) : 0;
    if (fill <= 0) pools.setMatrixAt(i, m.makeScale(0, 0, 0));
    else pools.setMatrixAt(i, m.compose(p.set(POOL[o], POOL[o + 1] - POOL[o + 5] * (0.86 - 0.36 * fill), POOL[o + 2]), q.identity(), s.set(POOL[o + 3] * (0.5 + 0.34 * fill), 1, POOL[o + 4] * (0.5 + 0.34 * fill))));
  };
  craters.setWet = (wet) => {
    if (Math.abs(wet - poolWet) < 0.04) return;
    poolWet = wet;
    for (let i = 0; i < old; i++) pose(i, wet);
    pools.instanceMatrix.needsUpdate = true;
  };
  craters.add = (pos, size, opts = {}) => {
    if (!size) return;
    if (MAP.valley && MAP.valley.inWater(pos.x, pos.z, 3)) return;   // (in the Meuse or the canal: no hole, only the splash)
    let i;
    if (opts.old) { if (old >= OLD) return; i = old++; } else { i = OLD + (n % (CAP - OLD)); n++; }
    if (live[i]) { unlink(i); uncell(i); }
    top = Math.max(top, i + 1);
    let r = size.r * (0.85 + Math.random() * 0.3), d = size.d * (0.85 + Math.random() * 0.3);
    // a fresh one by the ground: in mud the shell goes in further before it bursts, and the crater is
    // deeper (ASSUMED: a quarter or so deeper, a tenth wider, sodden); where it goes down through the
    // topsoil it throws up chalk; in sodden ground water seeps into it
    let chalky = 0, mud = 0, seep = false;
    if (!opts.old && !chalk) {
      const S = soilAt(pos.x, pos.z);
      mud = S.mud; r *= 1 + 0.1 * mud; d *= 1 + 0.3 * mud;
      chalky = sstep(S.chalk * 0.7, S.chalk * 1.5, d);
      seep = S.wet > 0.7 && d > 0.3;
    }
    const sq = (0.85 + Math.random() * 0.3) * (opts.stretch || 1);          // not quite round
    craters.holes.push({ x: pos.x, z: pos.z, r: r * Math.max(1, sq) });
    if (craters.holes.length > CAP) craters.holes.shift();
    // on a slope the crater lies in the slope
    q.setFromAxisAngle(Y, opts.yaw ?? Math.random() * Math.PI * 2);
    q.premultiply(tilt.setFromUnitVectors(Y, groundNormal(pos.x, pos.z, nrm)));
    up.set(0, 1, 0).applyQuaternion(q);
    const g = H(pos.x, pos.z);
    p.set(pos.x, g, pos.z);
    caps.setMatrixAt(i, m.compose(p.set(pos.x, g, pos.z).addScaledVector(up, 0.002), q, s.set(r * sq, 1, r)));
    clears.setMatrixAt(i, m);
    m.compose(p.set(pos.x, g, pos.z), q, s.set(r * sq, d, r)).toArray(MB, i * 16);
    // (and its inverse, for the neighbours' cut; a little over its full reach, ragged edge and all, found)
    _inv.copy(m).invert();
    const e = _inv.elements, T = cutTex.image.data, o = ((Math.floor(i / ROW) * ROW * 3) + (i % ROW) * 3) * 4;
    for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) T[o + row * 4 + c] = e[c * 4 + row];
    cutTex.needsUpdate = true;
    link(i, pos.x, pos.z, r * Math.max(sq, 1) * (chalk ? 1.25 : 1.1));
    encell(i, pos.x, pos.z, r * Math.max(sq, 1) * 1.1);
    craters.last = { x: pos.x, z: pos.z, r: r * Math.min(sq, 1), d };   // (its narrowest radius: src/trenchdamage.js)
    // (a trench its lip would lie across: craters.trenchAt, src/trenchdamage.js)
    TR.fill(0, i * 8, i * 8 + 8);
    (craters.trenchAt ? craters.trenchAt(pos.x, pos.z, r * Math.max(sq, 1) * 1.8 + 1.2) : []).forEach((tw, k) => {
      const hw = (tw.wF + tw.wB) / 2, c = (tw.wF - tw.wB) / 2;
      TR.set([tw.px + tw.nx * c, tw.pz + tw.nz * c, tw.nx / hw, tw.nz / hw], i * 8 + k * 4);
    });
    const age = Math.min(1, Math.max(0, opts.age || 0));
    m.compose(p, q, s.set(r * sq, d * (1 - 0.6 * age), r)).toArray(MR, i * 16);
    live[i] = 1; dirty = true;
    spoil.setMatrixAt(i, m.compose(p.set(pos.x, g, pos.z).addScaledVector(up, 0.006), q, s.set(r * sq * (1 - 0.55 * age), 1, r * (1 - 0.55 * age))));
    const G = opts.turf ? TURF : GROWN;
    // (fresh: chalk thrown up pales it, and wet earth is darker)
    const raw = (k) => tint.copy(WHITE).lerp(CHALK, chalky * k).multiplyScalar(1 - 0.3 * mud);
    raw(0.75).lerp(G, age * 0.9).toArray(CR, i * 3);
    spoil.setColorAt(i, raw(0.6).lerp(G, age));
    raw(0.55).lerp(G, age * (opts.turf ? 0.9 : 0.75)).toArray(CB, i * 3);
    // the pool: its surface level (not tilted with the slope), about half-way down; as wide as the bowl is there
    if (opts.old) {
      // how low it lies: below the ground 40 m round it, by up to 6 m
      const around = (H(pos.x + 40, pos.z) + H(pos.x - 40, pos.z) + H(pos.x, pos.z + 40) + H(pos.x, pos.z - 40)) / 4;
      const low = sstep(0, 6, around - g), rand = Math.random();
      POOL.set([pos.x, g, pos.z, r * sq, r, d, opts.water ? -0.6 + 0.3 * rand : 0.25 + 0.9 * rand - 0.55 * low - 0.25 * age], i * 8);
      pose(i, Math.max(0, poolWet));
    } else if (seep) pools.setMatrixAt(i, m.compose(p.set(pos.x, g - d * 0.78, pos.z), q.identity(), s.set(r * sq * 0.6, 1, r * 0.6)));
    else pools.setMatrixAt(i, m.makeScale(0, 0, 0));
    for (const im of [caps, clears, spoil, pools]) { im.count = top; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    craters.changed = true;
  };
  // Within NEAR metres of the camera, the bowls and lips at full detail and casting shadows; further off,
  // coarser and casting none. Shared out again when the camera has moved 30 m, or a crater has been made
  // (at most five times a second).
  craters.update = (cam) => {
    const now = performance.now();
    craters.setWet(soil.rain());
    if (lodAt.distanceToSquared(cam) < 900 && !(dirty && now - sortedAt > 200)) return;
    lodAt.copy(cam); dirty = false; sortedAt = now;
    let nn = 0, nf = 0;
    for (let i = 0; i < top; i++) {
      if (!live[i]) continue;
      const dx = MB[i * 16 + 12] - cam.x, dy = MB[i * 16 + 13] - cam.y, dz = MB[i * 16 + 14] - cam.z;
      const near = dx * dx + dy * dy + dz * dz < NEAR * NEAR, k = near ? nn++ : nf++;
      const [b, l] = near ? [bowls, rims] : [bowlsFar, rimsFar];
      b.instanceMatrix.array.set(MB.subarray(i * 16, i * 16 + 16), k * 16); l.instanceMatrix.array.set(MR.subarray(i * 16, i * 16 + 16), k * 16);
      b.instanceColor.array.set(CB.subarray(i * 3, i * 3 + 3), k * 3); l.instanceColor.array.set(CR.subarray(i * 3, i * 3 + 3), k * 3);
      const [A, B] = nbAttrs[near ? 0 : 1];
      A.array.set(NBR.subarray(i * NB, i * NB + 4), k * 4); B.array.set(NBR.subarray(i * NB + 4, i * NB + 8), k * 4);
      trAttrs[near ? 0 : 1].array.set(TR.subarray(i * 8, i * 8 + 8), k * 8);
    }
    bowls.count = rims.count = nn; bowlsFar.count = rimsFar.count = nf;
    for (const im of [bowls, rims, bowlsFar, rimsFar]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    for (const [A, B] of nbAttrs) { A.needsUpdate = true; B.needsUpdate = true; }
    for (const A of trAttrs) A.needsUpdate = true;
    bowls.computeBoundingSphere(); rims.computeBoundingSphere();
    craters.changed = true;
  };
  craters.count = () => old + Math.min(n, CAP - OLD);
  return craters;
}

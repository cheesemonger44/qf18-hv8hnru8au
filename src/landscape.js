// The countryside around the battery: open fields in long strips, copses, haystacks, hedged closes
// round the village and farm, a road with telegraph poles, a farm and a village with a church downrange.
// These repeated, familiar-sized objects are what give the eye its sense of distance.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry } from './environment.js';
import { inWorks, SHELLED_GLSL, HOSTILE, CAMP, RAILHEAD, ruinAt, nearTrench, zBritish, zGerman, shelledBehind } from './front.js';
import { MAP } from './maps.js';
import { nearRoad } from './roadplan.js';
import { H as GH, groundNormal } from './ground.js';
import { swayInWind } from './wind.js';

// The fields. Northern France, Picardy and Artois, where both the Western Front maps lie, was open-field
// country: no hedges between the fields, which were long narrow strips, a few tens of yards wide and
// hundreds long, divided again and again by inheritance. The strips lie side by side in blocks, each
// block's strips running its own way, and are marked off only by a furrow or a stone; grass headlands
// and farm tracks run along the ends of the blocks. Hedges grew round the villages, which stood in a
// ring of small grass closes and orchards, and round the farms. The woods were copses with straight
// edges, kept for timber and game. Near the front, the fields had been left since 1914 and run to weeds.
//
// The layout is worked out the same way here and in the ground shader (an integer hash both can compute
// exactly), so that the woods, haystacks and closes are where the shader paints them.
export const CX = 240, CZ = 190;          // (a nominal field, for placing things relative to sites)
const BS = 560;                           // the blocks: one to a cell of this size, irregular in shape
const SEED = (MAP.seed * 2654435761) >>> 0;
const WOODP = MAP.dry ? 0 : 0.075;        // the share of blocks that are woods
const FRONTZ = (zBritish(0) + zGerman(0)) / 2;
export const VILLAGE = new THREE.Vector2(MAP.village.x, MAP.village.z);
export const FARM = new THREE.Vector2(MAP.farm.x, MAP.farm.z);
export const roadZ = MAP.roadZ;
export const trackX = MAP.trackX;

export const FIELD = { PASTURE: 0, MEADOW: 1, STUBBLE: 2, PLOUGHED: 3, FALLOW: 4, WOOD: 5, VILLAGE: 6 };

const ih = (x) => { x >>>= 0; x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0; x ^= x >>> 16; return x >>> 0; };
const hh = (a, b, s) => ih((Math.imul((a + 65536) >>> 0, 0x8da6b343) ^ ih((Math.imul((b + 65536) >>> 0, 0xd8163841) ^ ((s ^ SEED) >>> 0)) >>> 0)) >>> 0) / 4294967295;
const blockC = (i, j) => [(i + 0.15 + 0.7 * hh(i, j, 1)) * BS, (j + 0.15 + 0.7 * hh(i, j, 2)) * BS];

// the zones laid over the strips, last first: the guns' grass, the village and its closes, the woods
// behind the hostile battery and the camps. kind 0: every strip whose middle is within r; kind 1: a
// rectangle; kind 2: a rectangle with a hedge round it (a close).
const ZMAX = 64;

// ---------- field layout, shared by the ground shader (as a texture of zones) and the placing of things ----------
// sites: other battery positions [{x, z, r}] to be kept as open pasture
export function buildFields(sites = []) {
  const zones = [];
  const circle = (x, z, r, t) => zones.push({ kind: 0, x, z, hx: r + 70, hz: r + 70, r, t });
  const rect = (x, z, hx, hz, t, hedged) => zones.push({ kind: hedged ? 2 : 1, x, z, hx, hz, r: 0, t });
  const rand = mulberry(MAP.seed + 5);
  // the hostile battery stands in a meadow at the edge of a wood, which runs on behind it; so do the reserve hutments
  circle(HOSTILE.x, HOSTILE.z - 260, 300, FIELD.WOOD); circle(HOSTILE.x, HOSTILE.z, 110, FIELD.MEADOW);
  circle(CAMP.x, CAMP.z - 250, 280, FIELD.WOOD); circle(CAMP.x, CAMP.z, 120, FIELD.MEADOW);
  rect(RAILHEAD.x, RAILHEAD.z, 840, 95, FIELD.PASTURE);
  if (MAP.rear) {
    const Q = MAP.rear;
    circle(Q.camp.x - CX, Q.camp.z + CZ, 220, FIELD.WOOD); circle(Q.camp.x, Q.camp.z, 120, FIELD.MEADOW);
    circle(Q.dump.x, Q.dump.z, 110, FIELD.PASTURE); circle(Q.ads.x, Q.ads.z, 100, FIELD.PASTURE);
    circle(Q.wagons.x + 60, Q.wagons.z, 200, FIELD.PASTURE);
    rect(Q.railhead.x, Q.railhead.z, 840, 95, FIELD.PASTURE);
  }
  // the batteries stand on grass
  circle(0, 0, 150, FIELD.PASTURE);
  for (const s of sites) circle(s.x, s.z, THREE.MathUtils.clamp(s.r || 0, 80, 120), FIELD.PASTURE);
  // the village, and its ring of small closes, hedged, grazed or orchards
  rect(VILLAGE.x, VILLAGE.y, 270, 80, FIELD.VILLAGE);
  const closes = [];
  const close = (cx, cz, hx, hz) => {
    if (Math.abs(cx - trackX(cz)) < hx + 6 || Math.abs(cz - roadZ(cx)) < hz + 8 || inWorks(cx, cz)) return;
    closes.push({ x: cx, z: cz, hx, hz });
    rect(cx, cz, hx, hz, rand() < 0.7 ? FIELD.PASTURE : FIELD.MEADOW, true);
  };
  // behind the houses on either side of the street, side by side, one or two deep
  for (const side of [-1, 1]) {
    for (let x = VILLAGE.x - 330 - rand() * 60; x < VILLAGE.x + 330 + rand() * 60;) {
      const w = 45 + rand() * 85, d = 45 + rand() * 95, cx = x + w / 2;
      x += w;
      if (rand() < 0.12) continue;   // (a gap: open field comes up to the gardens)
      close(cx, VILLAGE.y + side * (80 + d / 2), w / 2, d / 2);
      if (rand() < 0.45) { const d2 = 40 + rand() * 70, w2 = w * (0.6 + rand() * 0.4); close(cx + (rand() - 0.5) * (w - w2), VILLAGE.y + side * (80 + d + d2 / 2), w2 / 2, d2 / 2); }
    }
  }
  // and at either end of the village, on both sides of the street as it runs out into the fields
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    let x = VILLAGE.x + end * 270;
    for (let k = 0; k < 2; k++) {
      const w = 50 + rand() * 60;
      close(x + end * w / 2, VILLAGE.y + side * 42.5, w / 2, 37.5);
      x += end * w;
    }
  }
  // the farm in its own close
  closes.push({ x: FARM.x, z: FARM.y, hx: 95, hz: 80 });
  rect(FARM.x, FARM.y, 95, 80, FIELD.PASTURE, true);
  if (zones.length > ZMAX) zones.length = ZMAX;

  // the zones as a texture for the shader: row 0 (x, z, half-width, half-depth), row 1 (type, kind, r)
  const data = new Float32Array(ZMAX * 2 * 4);
  for (let k = 0; k < ZMAX; k++) {
    const Z = zones[k];
    if (!Z) { data[k * 4 + 2] = -1; continue; }
    data.set([Z.x, Z.z, Z.hx, Z.hz], k * 4);
    data.set([Z.t, Z.kind, Z.r, 0], (ZMAX + k) * 4);
  }
  const tex = new THREE.DataTexture(data, ZMAX, 2, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;

  // the same sums as fieldAt() in the shader
  const info = (x, z) => {
    const c0x = Math.floor(x / BS), c0z = Math.floor(z / BS);
    let best = Infinity, bi = 0, bj = 0, cx = 0, cz = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const [ox, oz] = blockC(c0x + i, c0z + j), d = (x - ox) ** 2 + (z - oz) ** 2;
      if (d < best) { best = d; bi = c0x + i; bj = c0z + j; cx = ox; cz = oz; }
    }
    const a = (hh(bi, bj, 3) < 0.5 ? 0 : 1.5708) + (hh(bi, bj, 4) - 0.5) * 0.9;
    const dx = Math.cos(a), dz = Math.sin(a), W = 16 + 26 * hh(bi, bj, 5);
    const qx = x - cx, qz = z - cz, u = qx * dx + qz * dz, v = -qx * dz + qz * dx;
    const i = Math.floor(v / W), pr = Math.floor(i / 2), merged = hh(bi * 131 + pr, bj, 7) < 0.35;
    const key = merged ? pr * 2 : i, vlo = key * W, vw = merged ? 2 * W : W;
    const split = hh(bi * 131 + key, bj, 8) < 0.35, us = (hh(bi * 131 + key, bj, 9) - 0.5) * BS * 0.6;
    const k2 = key * 2 + (split && u > us ? 1 : 0);
    const r1 = hh(bi * 131 + k2, bj, 10), r2 = hh(bi * 131 + k2, bj, 11);
    const nf = 1 - THREE.MathUtils.smoothstep(Math.abs(cz - FRONTZ), 1200, 3500);
    const wood = MAP.dry ? r2 > 0.95 : hh(bi, bj, 6) < WOODP && !(Math.abs(cx) < 420 && cz < -200 && cz > -5400);
    let t = wood ? FIELD.WOOD : r2 < 0.1 + 0.55 * nf ? FIELD.FALLOW : r1 < 0.07 ? FIELD.PASTURE : r1 < 0.3 ? FIELD.MEADOW : r1 < 0.66 ? FIELD.STUBBLE : FIELD.PLOUGHED;
    // the zones
    const sx = cx + dx * (Math.floor(u / 70) + 0.5) * 70 - dz * (vlo + vw / 2), sz = cz + dz * (Math.floor(u / 70) + 0.5) * 70 + dx * (vlo + vw / 2);
    for (const Z of zones) {
      if (Math.abs(x - Z.x) > Z.hx || Math.abs(z - Z.z) > Z.hz) continue;
      if (Z.kind > 0 || Math.hypot(sx - Z.x, sz - Z.z) < Z.r) t = Z.t;
    }
    return { t, block: [bi, bj] };
  };
  return { tex, closes, info, typeAt: (x, z) => info(x, z).t };
}

// GLSL used by the ground shader. Expects `uniform sampler2D fieldMap;` and world position `p`.
export const FIELD_GLSL = SHELLED_GLSL + /* glsl */`
  // the fields: see buildFields(). fieldMap holds the zones laid over the strips.
  const float BS = ${BS.toFixed(1)};
  uint ihu(uint x) { x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u; return x; }
  float hh(int a, int b, uint s) { return float(ihu((uint(a + 65536) * 0x8da6b343u) ^ ihu((uint(b + 65536) * 0xd8163841u) ^ (s ^ ${SEED}u)))) / 4294967295.0; }
  vec2 blockC(ivec2 c) { return (vec2(c) + 0.15 + 0.7 * vec2(hh(c.x, c.y, 1u), hh(c.x, c.y, 2u))) * BS; }
  struct Fld { int t; float g; vec2 local; float edge; float head; float track; float close; };
  Fld fieldAt(vec2 p) {
    Fld F;
    ivec2 c0 = ivec2(floor(p / BS)), cb = c0; vec2 cc = vec2(0.0); float best = 1e20;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      ivec2 c = c0 + ivec2(i, j); vec2 o = blockC(c), d = p - o; float dd = dot(d, d);
      if (dd < best) { best = dd; cb = c; cc = o; }
    }
    // the distance to the block's edge (its headland), and the block beyond it
    float head = 1e9; ivec2 nb = cb;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      ivec2 c = cb + ivec2(i, j); if (c == cb) continue;
      vec2 o = blockC(c); float e = dot(0.5 * (o + cc) - p, normalize(o - cc));
      if (e < head) { head = e; nb = c; }
    }
    float a = (hh(cb.x, cb.y, 3u) < 0.5 ? 0.0 : 1.5708) + (hh(cb.x, cb.y, 4u) - 0.5) * 0.9;
    vec2 dir = vec2(cos(a), sin(a)), prp = vec2(-dir.y, dir.x);
    float W = 16.0 + 26.0 * hh(cb.x, cb.y, 5u);
    vec2 q = p - cc; float u = dot(q, dir), v = dot(q, prp);
    int i = int(floor(v / W)), pr = int(floor(float(i) / 2.0));
    bool merged = hh(cb.x * 131 + pr, cb.y, 7u) < 0.35;
    int key = merged ? pr * 2 : i;
    float vlo = float(key) * W, vw = merged ? 2.0 * W : W;
    bool split = hh(cb.x * 131 + key, cb.y, 8u) < 0.35;
    float us = (hh(cb.x * 131 + key, cb.y, 9u) - 0.5) * BS * 0.6;
    int k2 = key * 2 + ((split && u > us) ? 1 : 0);
    float r1 = hh(cb.x * 131 + k2, cb.y, 10u), r2 = hh(cb.x * 131 + k2, cb.y, 11u);
    float nf = 1.0 - smoothstep(1200.0, 3500.0, abs(cc.y - ${FRONTZ.toFixed(1)}));
    bool wood = ${MAP.dry ? 'r2 > 0.95' : `hh(cb.x, cb.y, 6u) < ${WOODP.toFixed(3)} && !(abs(cc.x) < 420.0 && cc.y < -200.0 && cc.y > -5400.0)`};
    F.t = wood ? 5 : r2 < 0.1 + 0.55 * nf ? 4 : r1 < 0.07 ? 0 : r1 < 0.3 ? 1 : r1 < 0.66 ? 2 : 3;
    F.g = hh(cb.x * 131 + k2, cb.y, 12u);
    float across = v - vlo;
    F.local = vec2(u, across);
    F.edge = min(across, vw - across);
    if (split) F.edge = min(F.edge, abs(u - us));
    F.head = head;
    ivec2 lo = cb.x * 1000 + cb.y < nb.x * 1000 + nb.y ? cb : nb, hi = lo == cb ? nb : cb;
    F.track = (hh(lo.x * 1000 + lo.y, hi.x * 1000 + hi.y, 13u) < 0.3 && !wood) ? 1.0 : 0.0;
    F.close = 0.0;
    // the zones
    vec2 sp = cc + dir * ((floor(u / 70.0) + 0.5) * 70.0) + prp * (vlo + vw * 0.5);
    for (int k = 0; k < ${ZMAX}; k++) {
      vec4 A = texelFetch(fieldMap, ivec2(k, 0), 0);
      if (A.z < 0.0) break;
      vec2 dz = abs(p - A.xy);
      if (dz.x > A.z || dz.y > A.w) continue;
      vec4 B = texelFetch(fieldMap, ivec2(k, 1), 0);
      if (B.y < 0.5) { if (distance(sp, A.xy) < B.z) { F.t = int(B.x + 0.5); F.g = hh(k, 7, 14u); } }
      else {
        F.t = int(B.x + 0.5); F.g = hh(k, 7, 14u);
        F.local = p - A.xy + A.zw; F.edge = 1e3; F.track = 0.0;
        F.head = B.y > 1.5 ? min(A.z - dz.x, A.w - dz.y) : 1e3;
        F.close = B.y > 1.5 ? 1.0 : 0.0;
      }
    }
    return F;
  }
  float roadZ(float x) { return ${roadZ.glsl('x')}; }
  float trackX(float z) { return ${trackX.glsl('z')}; }
  float vnoiseG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
  // dry country (the dry hills map): no fields at all. Bare ground, sand and dust in broad sweeps, scrub in
  // patches, stone showing through; and round the village its gardens, small irrigated plots, green.
  vec3 dryColour(vec2 p, vec3 detail) {
    float n1 = vnoiseG(p / 210.0), n3 = vnoiseG(p / 11.0 + 3.0), n4 = vnoiseG(p / 3.0 + 1.0);
    // scrub: ragged patches of different sizes (two scales, the finer one breaking up the edges), thick in
    // some stretches of country and thin in others
    float n2 = 0.6 * vnoiseG(p / 60.0 + 7.0) + 0.4 * vnoiseG(p / 17.0 + 11.0);
    float lots = smoothstep(0.2, 0.75, vnoiseG(p / 480.0 + 5.0));
    vec3 c = mix(vec3(0.2, 0.135, 0.072), vec3(0.15, 0.105, 0.06), n1);
    c = mix(c, vec3(0.075, 0.068, 0.032), smoothstep(0.6 - 0.12 * lots, 0.78, n2) * (0.35 + 0.5 * lots));
    c = mix(c, vec3(0.16, 0.135, 0.1), smoothstep(0.72, 0.92, n3) * 0.4);
    c *= 0.9 + 0.2 * n4;
    {
      float cd = distance(cameraPosition.xz, p), nearK = 1.0 - smoothstep(25.0, 160.0, cd);
      float grit = vnoiseG(p / 0.45 + 2.0), fine = vnoiseG(p / 0.13 + 5.0), close = 1.0 - smoothstep(4.0, 30.0, cd);
      c *= 1.0 + (grit - 0.5) * 0.3 * nearK + (fine - 0.5) * 0.25 * close;
      gBump += (n4 * 0.07 + grit * 0.045 + smoothstep(0.72, 0.92, n3) * 0.1) * nearK + fine * 0.015 * close;   // (stony, uneven ground)
      // pebbles and small stones, pale limestone and dark flint, faded to a tint when smaller than a pixel
      vec2 sc = floor(p / 0.22), so = (vec2(hash12(sc + 2.1), hash12(sc + 6.3)) - 0.5) * 0.1;
      float sh = hash12(sc * 1.3 + 8.8), sr = 0.02 + 0.035 * hash12(sc + 4.4);
      float sdot = 1.0 - smoothstep(sr * 0.7, sr, length(fract(p / 0.22) * 0.22 - 0.11 - so));
      float ssee = 1.0 - smoothstep(0.012, 0.03, fwidth(p.x));
      vec3 stoneCol = hash12(sc + 9.9) < 0.6 ? vec3(0.3, 0.27, 0.22) : vec3(0.06, 0.055, 0.05);
      c = mix(c, stoneCol, sh < 0.3 ? sdot * ssee : 0.0);
      gBump += (sh < 0.3 ? sdot * sr * 0.6 * ssee : 0.0);
    }
    // the gardens round the village: the hedged closes (buildFields), watered from the wells, in beds of
    // vegetables and green crops, or dug over and bare; the prickly-pear hedges stand along their edges
    {
      float garden = 0.0, gk = 0.0; vec2 gl = vec2(0.0);
      for (int k = 0; k < ${ZMAX}; k++) {
        vec4 A = texelFetch(fieldMap, ivec2(k, 0), 0);
        if (A.z < 0.0) break;
        vec2 dz = abs(p - A.xy);
        if (dz.x > A.z - 1.6 || dz.y > A.w - 1.6) continue;
        if (texelFetch(fieldMap, ivec2(k, 1), 0).y < 1.5) continue;
        garden = 1.0; gl = p - A.xy; gk = hh(k, 3, 15u);
      }
      float along = gk < 0.5 ? gl.x : gl.y;
      float beds = smoothstep(0.25, 0.32, fract(along / 2.6 + gk * 7.0)) * (1.0 - smoothstep(0.88, 0.95, fract(along / 2.6 + gk * 7.0)));
      vec3 tilled = vec3(0.15, 0.11, 0.07) * (0.85 + 0.3 * n3), green = vec3(0.04, 0.07, 0.018) * (0.75 + 0.5 * n3);
      vec3 gc = gk < 0.25 ? tilled * (0.9 + 0.15 * beds) : mix(tilled, green, beds * (0.75 + 0.25 * n4));
      c = mix(c, gc, garden * 0.92);
      gBump += garden * beds * 0.05;
    }
    float dr = abs(p.y - roadZ(p.x));
    float road = 1.0 - smoothstep(2.6, 3.6, dr);
    float dt = abs(p.x - trackX(p.y));
    road = max(road, (1.0 - smoothstep(1.6, 2.4, dt)) * step(p.y, roadZ(p.x)) * step(${VILLAGE.y.toFixed(1)}, p.y));
    c = mix(c, vec3(0.26, 0.215, 0.15), road);
    return shelling(p, c);
  }
  vec3 fieldColour(vec2 p, vec3 detail, float dist) {
    ${MAP.dry ? 'return dryColour(p, detail);' : ''}
    Fld F = fieldAt(p);
    int t = F.t;
    vec2 local = F.local;
    float fg = F.g;
    float shade = 0.82 + 0.36 * fg;
    vec3 col;
    if (t == 0) col = vec3(0.046, 0.074, 0.018);
    else if (t == 1) col = vec3(0.070, 0.088, 0.028);
    else if (t == 2) col = vec3(0.16, 0.13, 0.058);
    else if (t == 3) col = vec3(0.070, 0.050, 0.032);
    else if (t == 4) col = vec3(0.085, 0.085, 0.038);
    else if (t == 5) col = vec3(0.022, 0.032, 0.012);
    else col = vec3(0.065, 0.070, 0.035);
    ${MAP.dry ? `// dry country: no green fields: bleached grazing, scrub, patches of stubble and bare red-brown earth
    if (t == 0) col = vec3(0.115, 0.098, 0.052);
    else if (t == 1) col = vec3(0.082, 0.076, 0.042);
    else if (t == 2) col = vec3(0.19, 0.155, 0.095);
    else if (t == 3) col = vec3(0.13, 0.088, 0.058);
    else if (t == 4) col = vec3(0.16, 0.135, 0.078);
    else if (t == 5) col = vec3(0.06, 0.064, 0.034);
    else col = vec3(0.12, 0.10, 0.06);` : ''}
    col *= shade;
    // within a field: damper and drier stretches, the grass or crop a shade different over tens of metres
    col *= 0.92 + 0.16 * vnoiseG(p / 70.0 + fg * 13.0);
    // the detail of each surface close to: faded out with distance, before it can shimmer
    float cd = distance(cameraPosition.xz, p), nearK = 1.0 - smoothstep(25.0, 160.0, cd);
    float m1 = vnoiseG(p / 6.0 + fg * 7.0), m2 = vnoiseG(p / 1.7 + 4.0), m3 = vnoiseG(p / 0.5 + 9.0);
    // flowers: a dot of colour in one cell in so many, faded to a tint when a dot is smaller than a pixel
    vec2 fc = floor(p / 0.32), fo = (vec2(hash12(fc + 1.3), hash12(fc + 7.9)) - 0.5) * 0.18;
    float fh = hash12(fc * 1.7 + 3.1), fdot = 1.0 - smoothstep(0.035, 0.06, length(fract(p / 0.32) * 0.32 - 0.16 - fo));
    float fsee = 1.0 - smoothstep(0.012, 0.03, fwidth(p.x));
    if (t == 0 || t == 1) {
      // pasture and meadow: mottled, clover lighter, docks and thistles darker; tussocky underfoot
      float m4 = vnoiseG(p / 0.16 + 2.7), close = 1.0 - smoothstep(4.0, 30.0, cd);
      col *= 0.82 + 0.26 * m1 + (m2 - 0.5) * 0.24 * nearK + (m4 - 0.5) * 0.3 * close;
      gBump += (m2 * 0.09 + m3 * 0.04) * nearK + m4 * 0.02 * close;
      // buttercups and daisies, many in the hay meadow, a few in the pasture
      float dn = t == 1 ? 0.07 : 0.02;
      vec3 fl = hash12(fc + 5.5) < 0.6 ? vec3(0.55, 0.42, 0.02) : vec3(0.6, 0.6, 0.55);
      col = mix(col, fl, (fh < dn ? fdot * fsee : 0.0) + dn * 0.6 * (1.0 - fsee));
    } else if (t == 3) {
      // the plough: clods, and the furrows in relief
      col *= 0.88 + 0.24 * m3 * nearK + (1.0 - nearK) * 0.12;
      gBump += (m3 * 0.04 + m2 * 0.03) * nearK;
    } else if (t == 2) {
      // stubble: straw catching the light in the rows
      col *= 0.92 + 0.16 * m3 * nearK + (1.0 - nearK) * 0.08;
      gBump += m3 * 0.015 * nearK;
    } else if (t == 4) {
      // fallow, run to weeds, with poppies
      col *= 0.82 + 0.3 * m1 + (m2 - 0.5) * 0.2 * nearK;
      gBump += (m2 * 0.06 + m3 * 0.02) * nearK;
      col = mix(col, vec3(0.5, 0.035, 0.02), (fh < 0.09 ? fdot * fsee : 0.0) + 0.05 * (1.0 - fsee));
    } else if (t == 5) {
      // under the trees: leaf litter
      col *= 0.8 + 0.35 * m1;
    }
    // furrows and drill rows, faded out before they alias: ploughed up and down the strip
    if (t == 3 || t == 2) {
      float along = local.y;
      float spacing = t == 3 ? 1.3 : 0.55;
      float fw = fwidth(along) / spacing;
      float aa = 1.0 - smoothstep(0.15, 0.7, fw);
      float amp = aa * (t == 3 ? 0.35 : 0.15);
      float wv = sin(along * 6.2832 / spacing);
      col *= 1.0 + amp * wv;
      // (the relief fades out sooner than the colour: its slope is what lights it, and it aliases first)
      gBump += wv * (1.0 - smoothstep(0.04, 0.2, fw)) * (t == 3 ? 0.06 : 0.015);
    }
    // (the grass texture's mottle belongs to grass: on the crops and the plough it would look sprayed on)
    col *= mix(vec3(1.0), clamp(detail, vec3(0.6), vec3(1.5)), t <= 1 || t == 4 ? 1.0 : 0.3);
    // No two strips quite alike, and none of one flat colour: each its own tint (riper or greener, warmer
    // or cooler), broad patches where the soil is wetter or thinner, and in the crops and the plough, long
    // streaks along the way it was drilled, as a field looks from a little way off
    {
      float tint = hash12(vec2(fg * 91.0, 3.3));
      col *= mix(vec3(0.93, 1.03, 0.9), vec3(1.08, 0.99, 0.86), tint);
      col *= 0.93 + 0.14 * vnoiseG(p / 230.0 + fg * 5.0);
      // the corn and the plough: faint bands the width of the seed drill's pass (about 2 m), each pass a
      // shade different from the last, crisp-edged, running the length of the strip, as fields look from
      // the air; faded out before they are finer than a pixel
      if (t == 2 || t == 3) {
        float pass = local.y / 2.1, fwp = fwidth(pass);
        float band = smoothstep(0.5 - fwp, 0.5 + fwp, fract(pass)) * 2.0 - 1.0;
        col *= 1.0 + band * 0.045 * (1.0 - smoothstep(0.3, 0.6, fwp));
      }
      ${MAP.summer ? `// July: half the hay meadows cut, the hay lying in windrows down the strip to dry, pale on the
      // green aftermath
      if (t == 1 && fg < 0.5) {
        // (raked by hand or horse rake: each row wandering a little, fuller in places, thin in others)
        float row = local.y / 4.5 + 0.08 * sin(local.x / 9.0 + floor(local.y / 4.5) * 2.3), fwr = fwidth(row), f = fract(row);
        float hw = 0.08 + 0.06 * vnoiseG(vec2(local.x / 6.0, floor(local.y / 4.5) * 3.1));
        float wind = smoothstep(0.5 - hw - fwr, 0.5 - hw + fwr, f) * (1.0 - smoothstep(0.5 + hw - fwr, 0.5 + hw + fwr, f));
        float seeW = 1.0 - smoothstep(0.25, 0.6, fwr);
        col = mix(col * vec3(1.1, 1.0, 0.75), vec3(0.14, 0.125, 0.06) * (0.85 + 0.3 * m1), wind * seeW * 0.6 + (1.0 - seeW) * 0.12);
        gBump += wind * seeW * 0.08 * nearK;
      }` : ''}
    }
    // between the strips, only a furrow; along the ends of the blocks, a grass headland; in the closes,
    // darker margins where the hedges shade them
    {
      // (drawn only while it is wider than a pixel: further off, a dark line a pixel wide would run the
      // length of every strip and the fields would look ruled out in ink; the change of crop shows the edge)
      float fe = fwidth(F.edge), ln = (1.0 - smoothstep(0.5 - fe, 0.5 + fe, F.edge)) * (1.0 - smoothstep(0.25, 0.8, fe));
      col = mix(col, col * 0.8 + vec3(0.008, 0.012, 0.003), ln * 0.45);
      // a narrow grass balk between crops, weedy, with poppies in it in summer
      if ((t == 2 || t == 3) && F.close < 0.5) {
        float balk = (1.0 - smoothstep(0.4, 1.1, F.edge)) * (1.0 - smoothstep(0.3, 0.9, fe));
        col = mix(col, vec3(0.058, 0.074, 0.024) * (0.8 + 0.4 * m1), balk * 0.7);
        ${MAP.summer ? 'col = mix(col, vec3(0.5, 0.035, 0.02), balk * (fh < 0.2 ? fdot * fsee : 0.0));' : ''}
      }
      float fh = fwidth(F.head), hd = (1.0 - smoothstep(2.8 - fh, 2.8 + fh, F.head)) * (1.0 - F.close);
      vec3 grass = vec3(0.06, 0.078, 0.026) * (0.8 + 0.4 * m1);
      col = mix(col, grass, hd * 0.85);
      col = mix(col, vec3(0.028, 0.040, 0.012), (1.0 - smoothstep(2.0, 7.0, F.head)) * 0.85 * F.close);
    }
    // the road, the track to the village and the village street
    float dr = abs(p.y - roadZ(p.x));
    float road = 1.0 - smoothstep(2.6, 3.6, dr);
    float dt = abs(p.x - trackX(p.y));
    road = max(road, (1.0 - smoothstep(1.6, 2.4, dt)) * step(p.y, roadZ(p.x)) * step(${VILLAGE.y.toFixed(1)}, p.y));
    float ds = abs(p.y - ${VILLAGE.y.toFixed(1)});
    road = max(road, (1.0 - smoothstep(3.0, 4.0, ds)) * step(${(VILLAGE.x - 380).toFixed(1)}, p.x) * step(p.x, ${(VILLAGE.x + 400).toFixed(1)}));
    // a farm track along the ends of some blocks: bare earth, two wheel ruts, grass down the middle
    {
      float e = F.head, onTrack = F.track * (1.0 - smoothstep(1.7, 2.3, e));
      float rut = 1.0 - smoothstep(0.18, 0.38, abs(e - 0.8));
      vec3 earth = vec3(0.10, 0.085, 0.058) * (0.85 + 0.3 * m3);
      col = mix(col, mix(earth, earth * 0.7, rut), onTrack * (0.35 + 0.65 * smoothstep(0.25, 0.45, e)));
      gBump -= onTrack * rut * 0.07 * nearK;
    }
    // the roads: two wheel ruts worn into them, and loose stones
    {
      float across = dr < dt ? dr : dt;
      float rut = (1.0 - smoothstep(0.22, 0.42, abs(across - 1.1))) * road;
      col = mix(col, col * 0.72, rut * 0.8);
      col *= 1.0 + (m3 - 0.5) * 0.22 * road * nearK;
      gBump += (-rut * 0.06 + m3 * 0.02 * road) * nearK;
    }
    return shelling(p, col);
  }
  // Round each battery position the grass is trodden thin and yellow by the detachments, worn to bare earth
  // in patches, and crossed by footpaths: to the command post, the ammunition, the dug-outs, each other.
  // (uSites: x, z and the radius of each position; the paths are the contour lines of a slow noise, which
  // wander as paths do.)
  vec3 wornGround(vec2 p, vec3 c) {
    float worn = 0.0, track = 0.0;   // (track: none now)
    for (int k = 0; k < 10; k++) {
      vec3 s = uSites[k]; if (s.z <= 0.0) continue;
      worn = max(worn, 1.0 - smoothstep(s.z * 0.45, s.z * 1.25, distance(p, s.xy)));
      // (the wagons' track back from the position is a solid one now: src/roads.js)
    }
    if (worn <= 0.0 && track <= 0.0) return c;
    float cd = distance(cameraPosition.xz, p), nearK = 1.0 - smoothstep(25.0, 200.0, cd);
    float n1 = vnoiseG(p / 34.0 + 4.1), w = 0.022 * (1.0 + 1.5 * (1.0 - nearK));
    // (one set of paths, coming and going: well worn in places, faint or lost in others)
    float path = (1.0 - smoothstep(w * 0.5, w, abs(n1 - 0.5))) * smoothstep(0.3, 0.65, vnoiseG(p / 45.0 + 6.0));
    float patchy = smoothstep(0.45, 0.8, vnoiseG(p / 11.0 + 1.7));
    float grain = 0.85 + 0.3 * vnoiseG(p / 0.9 + 3.0);
    vec3 trodden = c * vec3(1.15, 1.05, 0.75) + vec3(0.012, 0.008, 0.0);
    vec3 bare = vec3(0.105, 0.085, 0.058) * grain;
    c = mix(c, trodden, worn * 0.6);
    c = mix(c, bare, clamp(patchy * 0.45 + path * 0.9, 0.0, 1.0) * worn);
    gBump -= path * worn * 0.025 * nearK;
    return c;
  }
`;

// ---------- geometry helpers ----------
export function prism(w, d, h) {
  // roof: ridge along X, eaves along ±Z
  const x = w / 2, z = d / 2;
  const v = [
    -x, 0, z, x, 0, z, x, h, 0, -x, 0, z, x, h, 0, -x, h, 0,   // front slope
    x, 0, -z, -x, 0, -z, -x, h, 0, x, 0, -z, -x, h, 0, x, h, 0, // back slope
    -x, 0, -z, -x, 0, z, -x, h, 0,                                // gable
    x, 0, z, x, 0, -z, x, h, 0,                                   // gable
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

class Batch {
  constructor() { this.parts = []; }
  add(geo, pos, rotY, color, scale) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY || 0), scale || new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.parts.push(g);
  }
  mesh(mat) { return new THREE.Mesh(mergeGeometries(this.parts, false), mat); }
}

// ---------- the landscape ----------
// opts.corridors: lines of sight [{ ax, az, bx, bz }] kept clear of trees (battery to target)
// opts.detail: places [{ x, z, r }] where the hedges and trees get their close-up shapes
export function buildLandscape(scene, fields, sites = [], opts = {}) {
  const corridors = opts.corridors || [], detail = opts.detail || [];
  const inCorridor = (x, z) => corridors.some((c) => {
    const dx = c.bx - c.ax, dz = c.bz - c.az, L2 = dx * dx + dz * dz;
    const t = ((x - c.ax) * dx + (z - c.az) * dz) / L2;
    if (t < 0.03 || t > 1) return false;
    return Math.hypot(x - (c.ax + dx * t), z - (c.az + dz * t)) < 12 + Math.sqrt(L2) * t * 0.01;
  });
  const nearDetail = (x, z) => detail.some((d) => Math.hypot(x - d.x, z - d.z) < d.r);
  const rand = mulberry(77);
  const col = (r, g, b) => new THREE.Color(r, g, b);

  // hedges, hedgerow trees, woods and haystacks are all instanced
  const bushes = [], trees = [], stacks = [];
  // near the front the trees are shell-stripped: bare trunks with a few broken limbs, or stumps
  // (snags); the nearer the front, the more of them, until in a wood there that is all that is left
  const snags = [];
  const plant = (t) => { const ru = ruinAt(t.x, t.z); if (ru > 0 && rand() < ru * 1.1) snags.push({ x: t.x, z: t.z, s: t.s, stump: rand() < 0.25 + ru * 0.3 }); else trees.push(t); };
  const nearOrigin = (x, z) => Math.hypot(x, z - 0) < 170;
  const nearVillage = (x, z) => Math.hypot(x - VILLAGE.x, (z - VILLAGE.y) * 1.3) < 330;
  const nearFarm = (x, z) => Math.hypot(x - FARM.x, z - FARM.y) < 70;
  const onRoad = (x, z) => Math.abs(z - roadZ(x)) < 7 || (Math.abs(x - trackX(z)) < 5 && z < roadZ(x) && z > VILLAGE.y) || nearRoad(x, z) < 1.5;
  const nearSite = (x, z) => sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
  const blocked = (x, z) => nearOrigin(x, z) || nearSite(x, z) || nearVillage(x, z) || nearFarm(x, z) || onRoad(x, z) || inWorks(x, z);
  // a clear view from the guns to the village: no trees in a narrow wedge along that bearing
  const inVillageSight = (x, z) => (z < -60 && z > VILLAGE.y + 300 && Math.abs(x - z * (VILLAGE.x / VILLAGE.y)) < 18 + (-z) * 0.012) || inCorridor(x, z);

  const X0 = -3200, X1 = 3200, Z0 = -7000, Z1 = 3700;   // out past their railhead and our light railway's yard
  const SP = 10;
  // in dry country the closes round the village are hedged with prickly pear (cacti, below), the gardens'
  // hedges in southern Palestine; there are no others
  const cacti = [];
  const addHedgeRun = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.floor(len / (MAP.dry ? 2.3 : SP));
    if (rand() < 0.12) return;   // (a side left open, or a gate)
    for (let i = 0; i < n; i++) {
      const t = (i + rand() * 0.4) / n;
      const x = ax + (bx - ax) * t + (rand() - 0.5) * 1.5, z = az + (bz - az) * t + (rand() - 0.5) * 1.5;
      // (the closes' hedges run up to the backs of the houses, but not across the street)
      if (nearOrigin(x, z) || nearSite(x, z) || nearFarm(x, z) || onRoad(x, z) || inWorks(x, z) || (Math.abs(z - VILLAGE.y) < 78 && Math.abs(x - VILLAGE.x) < 300)) continue;
      const ru = ruinAt(x, z);
      if (rand() < ru * 0.8) continue;   // (the hedges broken up, more of them the nearer the front)
      if (MAP.dry) { if (rand() > ru * 1.2) cacti.push({ x, z, ry: rand() * 6.28, s: 0.75 + rand() * 0.55 }); continue; }
      bushes.push({ x, z, along: Math.atan2(bx - ax, bz - az), s: 0.8 + rand() * 0.5, dead: ru });
      if (rand() < 0.045 && Math.abs(x) > 30 && !inVillageSight(x, z)) plant({ x: x + (rand() - 0.5) * 3, z: z + (rand() - 0.5) * 3, s: 0.8 + rand() * 0.6, kind: 0 });
    }
  };
  // hedges only round the closes about the village and the farm (open-field country: see buildFields);
  // in dry country a few fig and olive trees stand in the gardens
  for (const c of fields.closes) {
    if (MAP.dry) for (let k = 0; k < 2 + rand() * 5; k++) { const x = c.x + (rand() - 0.5) * c.hx * 1.6, z = c.z + (rand() - 0.5) * c.hz * 1.6; if (!onRoad(x, z) && !inWorks(x, z)) trees.push({ x, z, s: 0.38 + rand() * 0.2, kind: 0 }); }
    const x0 = c.x - c.hx, x1 = c.x + c.hx, z0 = c.z - c.hz, z1 = c.z + c.hz;
    addHedgeRun(x0, z0, x1, z0); addHedgeRun(x1, z0, x1, z1); addHedgeRun(x1, z1, x0, z1); addHedgeRun(x0, z1, x0, z0);
  }
  // the woods, filled with trees; haystacks in the hay meadows
  {
    const step = MAP.dry ? 18 : 15;
    for (let gx = X0; gx < X1; gx += step) for (let gz = Z0; gz < Z1; gz += step) {
      const x = gx + (rand() - 0.5) * step * 0.7, z = gz + (rand() - 0.5) * step * 0.7;
      if (fields.typeAt(x, z) !== FIELD.WOOD || blocked(x, z) || rand() < 0.12) continue;
      if (MAP.dry) {   // (in dry country an olive grove, in rows)
        for (const [ox, oz] of [[0, 0], [9, 0], [0, 9], [9, 9]]) if (!inVillageSight(gx + ox, gz + oz) && fields.typeAt(gx + ox, gz + oz) === FIELD.WOOD) plant({ x: gx + ox, z: gz + oz, s: 0.42 + rand() * 0.18, kind: 0 });
        continue;
      }
      const far = Math.hypot(x, z) > 3200;
      if (far && rand() < 0.53) continue;   // (thinner far off, where they are bigger)
      if (inVillageSight(x, z)) continue;
      plant({ x, z, s: (far ? 1.15 : 0.85) + rand() * 0.6, kind: 0 });
    }
    for (let gx = X0; !MAP.dry && gx < X1; gx += 50) for (let gz = Z0; gz < Z1; gz += 50) {
      const x = gx + rand() * 50, z = gz + rand() * 50;
      if (rand() < 0.16 && fields.typeAt(x, z) === FIELD.MEADOW && !blocked(x, z)) {
        const n = 1 + Math.floor(rand() * 3);
        for (let i = 0; i < n; i++) stacks.push({ x: x + (rand() - 0.5) * 30, z: z + (rand() - 0.5) * 30, s: 0.8 + rand() * 0.5 });
      }
    }
  }
  // in no man's land and the trench lines: the stumps of the hedgerow trees and orchards that stood there
  for (let i = 0; i < 260; i++) {
    const x = X0 + 200 + rand() * (X1 - X0 - 400), zb = zBritish(x), zg = zGerman(x);
    const z = zg - 300 + rand() * (zb - zg + 520);
    if (nearTrench(x, z, 6) || !inWorks(x, z)) continue;
    snags.push({ x, z, s: 0.7 + rand() * 0.5, stump: rand() < 0.6 });
  }
  // poplar avenue along the road
  for (let x = -1500; MAP.poplars && x <= 1500; x += 13 + rand() * 4) {
    if (Math.abs(x - trackX(roadZ(x))) < 8 || inVillageSight(x, roadZ(x) - 6.5)) continue;
    // (near the line the poplars are shattered: stripped trunks and stumps, a few still in leaf)
    const w = Math.min(1, shelledBehind(x, roadZ(x)) * 1.4 + 0.15), sz = 0.85 + rand() * 0.3;
    if (rand() < 0.8 * w) snags.push({ x, z: roadZ(x) - 6.5, s: sz, stump: rand() < 0.45 });
    else trees.push({ x, z: roadZ(x) - 6.5, s: sz, kind: 1 });
  }
  // orchards round the village: fruit trees in rows in the gardens and closes behind the houses
  for (const side of [-1, 1]) for (let x = VILLAGE.x - 230; x <= VILLAGE.x + 240; x += 8 + rand() * 3) for (let r = 0; r < 3; r++) {
    const z = VILLAGE.y + side * ((side < 0 ? 48 : 22) + r * 8 + rand() * 3), tx = x + (rand() - 0.5) * 2;
    if (side > 0 && Math.abs(tx - VILLAGE.x) < 40) continue;   // (the churchyard)
    // (on the near side, not in the way of the observers' view of the village)
    if (Math.abs(tx - trackX(VILLAGE.y)) < 10 || (side > 0 && inVillageSight(tx, z)) || rand() < 0.25) continue;
    trees.push({ x: tx, z, s: 0.5 + rand() * 0.25, kind: 0 });
  }
  // a line of poplars on the road behind the battery position
  for (let x = -700; x <= 900; x += 15 + rand() * 6) trees.push({ x, z: 470 + Math.sin(x / 200) * 10, s: 0.8 + rand() * 0.4, kind: 1 });

  // dry country: no hedges, but scrub scattered over the open ground, none on the roads or in the works
  if (MAP.dry) {
    for (let i = 0; i < 11000; i++) {
      const x = X0 + rand() * (X1 - X0), z = -5200 + rand() * 8800;
      if (blocked(x, z) || rand() < ruinAt(x, z) * 0.85) continue;
      bushes.push({ x, z, along: rand() * 6.28, s: 0.5 + rand() * 0.7, dead: 0 });
    }
  }
  // --- instanced hedges: rounder bushes close to the battery, cheaper ones further out ---
  // hedges barely lean, but their leaves shiver; trees bend from the ground up (src/wind.js)
  const hedge = { stiffness: 0.03, flutter: 0.03, maxHeight: 2 };
  const bushMat = swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), hedge);
  const bushMatNear = swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), hedge);
  const nearGeo = smoothBlob(2, 0.2, 3);
  const farGeo = new THREE.IcosahedronGeometry(1, 0); jitter(farGeo, 0.18, 3);
  const bushNear = (b) => Math.hypot(b.x, b.z) < 650 || nearDetail(b.x, b.z);
  const nearB = bushes.filter(bushNear);
  const farB = bushes.filter((b) => !bushNear(b));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const Y = new THREE.Vector3(0, 1, 0);
  for (const [list, geo, mat] of [[nearB, nearGeo, bushMatNear], [farB, farGeo, bushMat]]) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((b, i) => {
      q.setFromAxisAngle(Y, b.along + (rand() - 0.5) * 0.6);
      // Low, trimmed field hedges (about 0.8–1.2 m), so the layer can see over them from the
      // sights (eye about 1.08 m) to the church and roofs of the village downrange.
      const top = 0.8 + rand() * 0.4;
      const h = top / 1.45;
      if (MAP.dry) s.set((0.9 + rand() * 0.6) * b.s, h * 0.9, (1.1 + rand() * 0.8) * b.s);   // (scrub: low, round bushes)
      else s.set((1.1 + rand() * 0.5) * b.s, h, (4.2 + rand() * 1.6) * b.s);
      p.set(b.x, GH(b.x, b.z) + h * 0.45, b.z);
      im.setMatrixAt(i, m4.compose(p, q, s));
      if (MAP.dry) c.setHSL(0.13 + rand() * 0.06, 0.16 + rand() * 0.12, 0.035 + rand() * 0.03);   // grey-olive scrub
      else c.setHSL(0.20 + rand() * 0.08 - b.dead * 0.1, (0.40 + rand() * 0.25) * (1 - b.dead * 0.5), 0.026 + rand() * 0.026);
      im.setColorAt(i, c);
    });
    im.castShadow = list === nearB;   // (the hedges near the guns and the line of fire cast their shadows)
    addChunked(scene, im);
  }

  // --- shell-stripped trees: a bare trunk, broken off, with a few stubs of limbs; or a stump ---
  // (modelled in metres, 8 m tall; each is scaled evenly across and to its own height)
  if (snags.length) {
    const clean = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
    const limb = (y, a, tilt, len, r) => new THREE.CylinderGeometry(r * 0.45, r, len, 5).translate(0, len / 2, 0).rotateZ(tilt).rotateY(a).translate(0, y, 0);
    const snagGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.15, 0.36, 8, 7).translate(0, 4, 0),
      new THREE.ConeGeometry(0.15, 0.7, 5).translate(0.05, 8.3, 0),   // the splintered top
      limb(4.6, 0.4, 0.95, 1.7, 0.13), limb(5.7, 2.6, 1.1, 1.2, 0.11), limb(6.7, 4.4, 0.8, 0.9, 0.09), limb(3.8, 5.5, 1.25, 0.8, 0.12),
    ].map(clean));
    const stumpGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.3, 0.42, 1, 7).translate(0, 0.5, 0),
      new THREE.ConeGeometry(0.3, 0.45, 6).translate(0.08, 1.2, 0),   // splintered where it broke
    ].map(clean));
    const snagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    for (const stump of [false, true]) {
      const list = snags.filter((t) => t.stump === stump);
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(stump ? stumpGeo : snagGeo, snagMat, list.length);
      im.castShadow = true; im.receiveShadow = true;
      list.forEach((t, i) => {
        const w = (0.8 + rand() * 0.5) * t.s;
        const sy = stump ? 0.8 + rand() * 1.8 : ((5 + rand() * 7) * t.s) / 8;
        // (a little out of true: some lean)
        q.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.16, rand() * 6.28, (rand() - 0.5) * 0.16));
        im.setMatrixAt(i, m4.compose(p.set(t.x, GH(t.x, t.z) - 0.1, t.z), q, s.set(w, sy, w)));
        // the bark stripped and the wood weathered grey, or charred
        c.setHSL(0.08 + rand() * 0.04, 0.1 + rand() * 0.1, rand() < 0.2 ? 0.025 + rand() * 0.02 : 0.1 + rand() * 0.07);
        im.setColorAt(i, c);
      });
      addChunked(scene, im);
    }
  }

  // --- instanced trees (crowns + trunks) ---
  // a crown of several masses of foliage, not one ball: an irregular outline against the sky
  const crownNear = lobed((seed) => smoothBlob(3, 0.16, seed));
  const crownFar = lobed((seed) => { const g = new THREE.IcosahedronGeometry(1, 1); jitter(g, 0.18, seed); return g; });
  const tree = { stiffness: 0.0016, flutter: 0.012 };
  const crownMat = swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), tree);
  const crownMatNear = swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), tree);
  const leafTex = leafTexture();
  const leafMat = swayInWind(new THREE.MeshStandardMaterial({ map: leafTex, color: 0xffffff, roughness: 0.85, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide }), tree);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 1, 6).translate(0, 0.5, 0);
  const trunkMat = swayInWind(new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 1 }), { stiffness: 0.0016, flutter: 0 });   // bends with its crown
  const isNear = (t) => Math.hypot(t.x, t.z) < 900 || Math.abs(t.x) < 160 || nearDetail(t.x, t.z);   // close to the guns, the line of fire or a target
  const nearT = trees.filter(isNear), farT = trees.filter((t) => !isNear(t));
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  let ti = 0;
  const crowns = [];
  for (const [list, geo, mat] of [[nearT, crownNear, crownMatNear], [farT, crownFar, crownMat]]) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => {
      const poplar = t.kind === 1;
      const H = (poplar ? 21 : 13 + rand() * 6) * t.s;
      const R = (poplar ? 2.4 : 4.5 + rand() * 2.5) * t.s;
      q.setFromAxisAngle(Y, rand() * 6.28);
      s.set(R, poplar ? H * 0.46 : R * (0.8 + rand() * 0.25), R * (0.9 + rand() * 0.2));
      const g = GH(t.x, t.z);
      p.set(t.x, g + (poplar ? H * 0.55 : H - s.y * 0.85), t.z);
      im.setMatrixAt(i, m4.compose(p, q, s));
      if (MAP.dry) c.setHSL(0.17 + rand() * 0.05, 0.14 + rand() * 0.1, 0.04 + rand() * 0.025);   // olive and fig: grey-green
      else c.setHSL(0.20 + rand() * 0.07, 0.40 + rand() * 0.2, 0.032 + rand() * 0.025);
      im.setColorAt(i, c);
      s.set(t.s * (poplar ? 1 : 1.3), H * (poplar ? 0.4 : 0.55), t.s * (poplar ? 1 : 1.3));
      p.set(t.x, g - (MAP.flat ? 0 : 0.4), t.z);
      trunks.setMatrixAt(ti++, m4.compose(p, q, s));
    });
    crowns.push(im);
    // Close to, the foliage itself: sprays of leaves on cards set all over the crown's masses, cut out of a
    // leaf texture, over a darker core a little smaller than the crown (the shade inside the tree). The
    // cards' normals point out from the crown, so it is lit as one rounded mass, light on the sun's side;
    // through the gaps the core and the sky show. Each card sways with the tree.
    if (list === nearT && list.length) {
      im.geometry = crownNear.clone().scale(0.86, 0.86, 0.86);
      const leaves = new THREE.InstancedMesh(leafCards(), leafMat, list.length);
      leaves.customDepthMaterial = new THREE.MeshDepthMaterial({ map: leafTex, alphaTest: 0.42, depthPacking: THREE.RGBADepthPacking });
      for (let i = 0; i < list.length; i++) {
        im.getMatrixAt(i, m4); leaves.setMatrixAt(i, m4);
        im.getColorAt(i, c); leaves.setColorAt(i, c.multiplyScalar(1.25));
        c.multiplyScalar(0.55 / 1.25); im.setColorAt(i, c);   // (the core in the crown's own shade)
      }
      crowns.push(leaves);
    }
  }
  for (const im of [...crowns, trunks]) { im.castShadow = true; addChunked(scene, im); }

  // --- dry country: scrub, date palms, cypresses and stones (the dry hills map) ---
  if (MAP.dry) {
    const palms = [], cypresses = [], stones = [];
    // date palms: a grove round the village's gardens, clumps out on the plain and in the gullies
    for (let i = 0; i < 260; i++) {
      const a = rand() * 6.28, r = 170 + rand() * 170, x = VILLAGE.x + Math.cos(a) * r, z = VILLAGE.y + Math.sin(a) * r / 1.5;
      // (clear of the houses along the street, the roads and the works)
      if (Math.abs(z - VILLAGE.y) > 75 && !onRoad(x, z) && !inWorks(x, z)) palms.push({ x, z, h: 8 + rand() * 7, lean: (rand() - 0.5) * 0.12 });
    }
    for (let c = 0; c < 26; c++) {
      const cx = X0 + 400 + rand() * (X1 - X0 - 800), cz = -6000 + rand() * 4700;
      if (Math.abs(cz - VILLAGE.y) < 400 && Math.abs(cx - VILLAGE.x) < 500) continue;
      for (let k = 0; k < 4 + rand() * 14; k++) { const x = cx + (rand() - 0.5) * 90, z = cz + (rand() - 0.5) * 70; if (!blocked(x, z)) palms.push({ x, z, h: 7 + rand() * 8, lean: (rand() - 0.5) * 0.16 }); }
    }
    // cypresses: tall and dark, round the mosque and its burial ground
    for (let i = 0; i < 14; i++) { const a = rand() * 6.28, r = 32 + rand() * 30; cypresses.push({ x: VILLAGE.x + Math.cos(a) * r, z: VILLAGE.y + 26 + Math.sin(a) * r * 0.7, h: 9 + rand() * 5 }); }
    // stones and boulders: most on the steeper slopes of the ridge and the gullies
    for (let i = 0; i < 9000 && stones.length < 2400; i++) {
      const x = X0 + rand() * (X1 - X0), z = -2600 + rand() * 3200;
      if (blocked(x, z)) continue;
      const steep = 1 - groundNormal(x, z, new THREE.Vector3()).y;
      if (rand() > 0.08 + steep * 40) continue;
      stones.push({ x, z, s: 0.25 + Math.pow(rand(), 2.5) * 1.8 });
    }
    // the palm: a slender ringed trunk, and a crown of long fronds arching out and down
    const trunkG = new THREE.CylinderGeometry(0.15, 0.22, 1, 7, 6).translate(0, 0.5, 0);
    { const p0 = trunkG.attributes.position; for (let i = 0; i < p0.count; i++) { const y = p0.getY(i); const k = 1 + 0.07 * Math.sin(y * 70); p0.setX(i, p0.getX(i) * k); p0.setZ(i, p0.getZ(i) * k); } trunkG.computeVertexNormals(); }
    const fronds = [];
    for (let f = 0; f < 20; f++) {
      const a = (f / 20) * Math.PI * 2 + rand() * 0.3, droop = (f % 3 === 0 ? 0.05 : 0.3) + rand() * 0.85, len = 3.0 + rand() * 1.6;
      const g = new THREE.ConeGeometry(0.62, len, 3, 1).scale(1, 1, 0.3).translate(0, len / 2, 0).rotateX(Math.PI / 2 - droop * 0.9).rotateY(a);
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      fronds.push(g.index ? g.toNonIndexed() : g);
    }
    const crownG = mergeGeometries(fronds);
    const palmTrunkM = new THREE.MeshStandardMaterial({ color: 0x5a4a36, roughness: 1, flatShading: true });
    const palmCrownM = swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), { stiffness: 0.0012, flutter: 0.02 });
    const pT = new THREE.InstancedMesh(trunkG, palmTrunkM, palms.length), pC = new THREE.InstancedMesh(crownG, palmCrownM, palms.length);
    palms.forEach((t, i) => {
      const g = GH(t.x, t.z);
      q.setFromEuler(new THREE.Euler(t.lean, rand() * 6.28, t.lean * 0.6));
      pT.setMatrixAt(i, m4.compose(p.set(t.x, g - 0.2, t.z), q, s.set(1, t.h, 1)));
      const top = new THREE.Vector3(0, t.h - 0.3, 0).applyQuaternion(q);
      q.setFromAxisAngle(Y, rand() * 6.28);
      const k = 0.85 + rand() * 0.35;
      pC.setMatrixAt(i, m4.compose(p.set(t.x + top.x, g + top.y, t.z + top.z), q, s.set(k, k, k)));
      c.setHSL(0.2 + rand() * 0.06, 0.35 + rand() * 0.2, 0.035 + rand() * 0.03); pC.setColorAt(i, c);
    });
    pT.castShadow = pC.castShadow = true;
    const cyG = new THREE.ConeGeometry(1, 1, 8, 2).translate(0, 0.5, 0);
    const cy = new THREE.InstancedMesh(cyG, new THREE.MeshStandardMaterial({ color: 0x14200f, roughness: 1, flatShading: true }), cypresses.length);
    cypresses.forEach((t, i) => cy.setMatrixAt(i, m4.compose(p.set(t.x, GH(t.x, t.z) - 0.3, t.z), q.identity(), s.set(0.9 + rand() * 0.5, t.h, 0.9 + rand() * 0.5))));
    cy.castShadow = true;
    const stG = new THREE.IcosahedronGeometry(1, 0); jitter(stG, 0.3, 5);
    const st = new THREE.InstancedMesh(stG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), stones.length);
    stones.forEach((t, i) => {
      q.setFromEuler(new THREE.Euler(rand() * 3, rand() * 6.28, rand() * 3));
      st.setMatrixAt(i, m4.compose(p.set(t.x, GH(t.x, t.z) + t.s * 0.15, t.z), q, s.set(t.s * (0.8 + rand() * 0.5), t.s * (0.5 + rand() * 0.4), t.s * (0.8 + rand() * 0.5))));
      const v = 0.32 + rand() * 0.18; c.setRGB(v * 1.05, v * 0.94, v * 0.8).multiplyScalar(0.55); st.setColorAt(i, c);
    });
    st.castShadow = true; st.receiveShadow = true;
    // prickly pear: clumps of flat, oval pads growing out of one another, grey-green, two or three
    // metres high, planted close as a hedge round the gardens
    const pads = [];
    const pad = (x, y, z, a, tilt, k) => pads.push(new THREE.SphereGeometry(1, 8, 6).scale(0.32 * k, 0.44 * k, 0.05 * k).rotateZ(tilt).rotateY(a).translate(x, y, z));
    for (let i = 0; i < 5; i++) {   // the lowest pads, from the ground
      const a = i * 1.26 + rand() * 0.5, r = 0.25 + rand() * 0.2;
      pad(Math.cos(a) * r, 0.42, Math.sin(a) * r, a + Math.PI / 2 + (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.5, 1.1);
      for (let j = 0; j < 2; j++) {   // pads growing from their edges, and again from those
        const b = a + (rand() - 0.5) * 1.4, r2 = r + 0.15 + rand() * 0.2, y2 = 1.05 + rand() * 0.25;
        pad(Math.cos(b) * r2, y2, Math.sin(b) * r2, b + Math.PI / 2 + (rand() - 0.5) * 0.8, (rand() - 0.5) * 0.8, 0.95);
        if (rand() < 0.7) { const c2 = b + (rand() - 0.5) * 1.2, r3 = r2 * 0.8 + rand() * 0.2; pad(Math.cos(c2) * r3, y2 + 0.62 + rand() * 0.2, Math.sin(c2) * r3, c2 + Math.PI / 2 + (rand() - 0.5), (rand() - 0.5) * 0.9, 0.82); }
      }
    }
    const padGeo = mergeGeometries(pads.map((g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; }));
    const ca = new THREE.InstancedMesh(padGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), Math.max(1, cacti.length));
    ca.count = cacti.length;
    cacti.forEach((t, i) => {
      q.setFromAxisAngle(Y, t.ry);
      ca.setMatrixAt(i, m4.compose(p.set(t.x, GH(t.x, t.z) - 0.05, t.z), q, s.set(t.s * (0.9 + rand() * 0.3), t.s, t.s * (0.9 + rand() * 0.3))));
      c.setHSL(0.22 + rand() * 0.05, 0.16 + rand() * 0.1, 0.028 + rand() * 0.016); ca.setColorAt(i, c);
    });
    ca.castShadow = true; ca.receiveShadow = true;
    for (const im of [pT, pC, cy, st, ca]) addChunked(scene, im);
  }

  // --- the country beyond: woods, lines of trees and villages out to the horizon ---
  // Past the landscape modelled field by field, the ground runs on for miles with nothing on it, which
  // reads as a flat white band at the horizon. Out there, from 2½ to 8 miles off, a scatter of woods,
  // hedgerow trees and villages, each a church tower with its roofs round it, in a few draw calls;
  // the haze turns them to faint grey-blue shapes, as distant country looks.
  {
    const crowns2 = [], roofs = [], towers = [];
    const inside = (x, z) => x > X0 - 300 && x < X1 + 300 && z > Z0 - 300 && z < Z1 + 300;
    const spot = (rMin, rMax) => { for (;;) { const a = rand() * Math.PI * 2, r = rMin + rand() * (rMax - rMin), x = Math.sin(a) * r, z = -Math.cos(a) * r - 1500; if (!inside(x, z)) return [x, z]; } };
    for (let i = 0; i < 70; i++) {   // woods
      const [cx, cz] = spot(4200, 13000), R = 90 + rand() * 260, n = 14 + Math.floor(rand() * 30);
      for (let k = 0; k < n; k++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * R; crowns2.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, 9 + rand() * 5]); }
    }
    for (let i = 0; i < 90; i++) {   // lines of hedgerow trees and roadside poplars
      const [x0, z0] = spot(4000, 13000), a = rand() * Math.PI, n = 8 + Math.floor(rand() * 22), stepL = 14 + rand() * 10;
      for (let k = 0; k < n; k++) if (rand() < 0.8) crowns2.push([x0 + Math.cos(a) * k * stepL, z0 + Math.sin(a) * k * stepL, 7 + rand() * 4]);
    }
    for (let i = 0; i < 14; i++) {   // villages
      const [cx, cz] = spot(4500, 12500);
      towers.push([cx, cz]);
      for (let k = 0; k < 10 + rand() * 14; k++) roofs.push([cx + (rand() - 0.5) * 220, cz + (rand() - 0.5) * 160, rand() * 6.28]);
      for (let k = 0; k < 12; k++) { const a = rand() * 6.28, r = 120 + rand() * 120; crowns2.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, 5 + rand() * 3]); }
    }
    const farMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    const place = (list, geo, set) => {
      const im = new THREE.InstancedMesh(geo, farMat, list.length);
      list.forEach((e, i) => { set(e); im.setMatrixAt(i, m4.compose(p, q, s)); im.setColorAt(i, c); });
      im.computeBoundingSphere();
      scene.add(im);
    };
    const blob = new THREE.IcosahedronGeometry(1, 1); jitter(blob, 0.2, 11);
    place(crowns2, blob, ([x, z, r]) => {
      q.setFromAxisAngle(Y, rand() * 6.28); s.set(r, r * (0.8 + rand() * 0.3), r);
      p.set(x, GH(x, z) + r * 1.3, z);
      if (MAP.dry) c.setHSL(0.16 + rand() * 0.05, 0.2, 0.035 + rand() * 0.02); else c.setHSL(0.22 + rand() * 0.05, 0.35, 0.03 + rand() * 0.02);
    });
    place(roofs, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), ([x, z, a]) => {
      q.setFromAxisAngle(Y, a); s.set(8 + rand() * 8, 6 + rand() * 4, 7 + rand() * 6);
      p.set(x, GH(x, z), z); if (MAP.dry) c.setHSL(0.09, 0.3, 0.2 + rand() * 0.08); else c.setHSL(0.05, 0.25, 0.07 + rand() * 0.05);
    });
    // (the church tower; in dry country the mosque's minaret, slim and pale)
    place(towers, MAP.dry ? new THREE.CylinderGeometry(0.5, 0.6, 1, 10).translate(0, 0.5, 0) : new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), ([x, z]) => {
      q.identity(); if (MAP.dry) s.set(3, 20 + rand() * 8, 3); else s.set(7, 24 + rand() * 10, 7);
      p.set(x, GH(x, z), z); if (MAP.dry) c.setHSL(0.1, 0.2, 0.3); else c.setHSL(0.1, 0.12, 0.12);
    });
  }

  // --- haystacks ---
  const stackGeo = mergeGeometries([
    new THREE.CylinderGeometry(1.6, 1.8, 2.2, 10).translate(0, 1.1, 0),
    new THREE.ConeGeometry(1.75, 1.8, 10).translate(0, 3.1, 0),
  ].map((g) => g.toNonIndexed()));
  const stackMat = new THREE.MeshStandardMaterial({ color: 0x8c7440, roughness: 1, flatShading: true });
  const stackMesh = new THREE.InstancedMesh(stackGeo, stackMat, stacks.length);
  stacks.forEach((h, i) => {
    q.setFromAxisAngle(Y, rand() * 6.28);
    s.setScalar(h.s);
    p.set(h.x, GH(h.x, h.z), h.z);
    stackMesh.setMatrixAt(i, m4.compose(p, q, s));
  });
  addChunked(scene, stackMesh);

  // --- buildings: one merged, vertex-coloured mesh ---
  const B = new Batch();
  const walls = [col(0.62, 0.58, 0.50), col(0.42, 0.25, 0.17), col(0.50, 0.47, 0.40), col(0.58, 0.55, 0.47)];
  const roofs = [col(0.16, 0.16, 0.19), col(0.38, 0.16, 0.10), col(0.30, 0.14, 0.09)];
  // on a slope a building stands on its highest corner, its walls carried down to the lowest
  const footing = (x, z, rot, w, d) => {
    let lo = Infinity, hi = -Infinity;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      const lx = a * w / 2, lz = b * d / 2;
      const g = GH(x + Math.cos(rot) * lx + Math.sin(rot) * lz, z - Math.sin(rot) * lx + Math.cos(rot) * lz);
      lo = Math.min(lo, g); hi = Math.max(hi, g);
    }
    return { base: hi, drop: hi - lo + (MAP.flat ? 0 : 0.4) };
  };
  const house = (x, z, rot, w, d, h, wall, roof) => {
    const { base, drop } = footing(x, z, rot, w, d);
    B.add(new THREE.BoxGeometry(w, h + drop, d), new THREE.Vector3(x, base + (h - drop) / 2, z), rot, wall);
    B.add(prism(w + 0.6, d + 0.8, d * 0.55), new THREE.Vector3(x, base + h, z), rot, roof);
    // chimney
    const cx = Math.cos(rot) * (w * 0.3), cz = -Math.sin(rot) * (w * 0.3);
    B.add(new THREE.BoxGeometry(0.8, 2.2, 0.8), new THREE.Vector3(x + cx, base + h + d * 0.45, z + cz), rot, walls[1]);
  };
  // (the village itself is built in src/village.js)
  // farm: house, barn, cart shed, haystacks
  {
    house(FARM.x, FARM.y, 0.3, 12, 7, 6.5, walls[0], roofs[1]);
    house(FARM.x + 22, FARM.y - 14, 0.3 + Math.PI / 2, 22, 10, 7, col(0.24, 0.18, 0.13), roofs[0]);
    house(FARM.x - 6, FARM.y - 24, 0.3, 14, 6, 4, col(0.30, 0.22, 0.15), roofs[2]);
    for (let i = 0; i < 4; i++) {
      B.add(stackGeo, new THREE.Vector3(FARM.x + 30 + i * 6, GH(FARM.x + 30 + i * 6, FARM.y + 18), FARM.y + 18), 0, col(0.55, 0.45, 0.25), new THREE.Vector3(1.2, 1.2, 1.2));
    }
  }
  // The telegraph line along the road: the civil line of before the war, a few hundred yards behind the
  // British front line, wrecked by two years of shelling and machine-gun fire (the army's own lines were
  // buried or run on its own poles, and kept clear of roads: NIOTW p. 55). Each pole standing, leaning, snapped
  // with its top lying by it, or a splintered stump; the wires sagging between poles still standing, and
  // where one is down, trailing to the ground and lying in loops along the verge. How many of each, by how
  // near the front the stretch is (src/front.js, shelledBehind), is ASSUMED.
  const wire = [];
  {
    const r = mulberry(1914), POLE = col(0.07, 0.055, 0.04), SPLINT = col(0.15, 0.12, 0.085);
    const poles = [];
    for (let x = -3000; x <= 3000; x += 55) {
      const z = roadZ(x) + 6, g = GH(x, z), w = Math.min(1, shelledBehind(x, z) * 1.4 + 0.15), u = r();
      const state = u < 0.12 * (1 - w) + 0.04 ? 'up' : u < 0.12 * (1 - w) + 0.04 + 0.22 ? 'lean' : u < 0.7 ? 'snapped' : 'stump';
      const lean = state === 'lean' ? 0.18 + r() * 0.45 : (r() - 0.5) * 0.05, dir = r() * Math.PI * 2;
      const h = state === 'snapped' ? 1.2 + r() * 2.6 : state === 'stump' ? 0.3 + r() * 0.7 : 7.5;
      const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(dir) * lean, 0, Math.cos(dir) * lean));
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(tilt);
      // the pole (a splintered top where it has broken)
      const pg = new THREE.CylinderGeometry(state === 'up' || state === 'lean' ? 0.11 : 0.12, 0.14, h, 6).translate(0, h / 2, 0).applyQuaternion(tilt);
      B.add(pg, new THREE.Vector3(x, g, z), 0, POLE);
      if (state === 'snapped' || state === 'stump') {
        for (let k = 0; k < 3; k++) B.add(new THREE.ConeGeometry(0.05, 0.25 + r() * 0.3, 4).translate(0, h + 0.1, 0).applyQuaternion(tilt), new THREE.Vector3(x + (r() - 0.5) * 0.12, g, z + (r() - 0.5) * 0.12), r() * 3, SPLINT);
      }
      if (state === 'snapped') {
        // the top, lying on the ground beside it, its crossarm still on
        const L = 7.5 - h, a = r() * Math.PI * 2, cx = x + Math.cos(a) * (L / 2 + 0.5), cz = z + Math.sin(a) * (L / 2 + 0.5);
        B.add(new THREE.CylinderGeometry(0.11, 0.12, L, 6).rotateZ(Math.PI / 2).rotateY(-a), new THREE.Vector3(cx, GH(cx, cz) + 0.12, cz), 0, POLE);
        const ex = x + Math.cos(a) * (L + 0.3), ez = z + Math.sin(a) * (L + 0.3);
        B.add(new THREE.BoxGeometry(0.12, 0.12, 1.6).rotateY(-a + Math.PI / 2 + (r() - 0.5) * 0.6), new THREE.Vector3(ex, GH(ex, ez) + 0.2, ez), 0, POLE);
      }
      const top = new THREE.Vector3(x, g, z).addScaledVector(up, h);
      if (state === 'up' || state === 'lean') B.add(new THREE.BoxGeometry(0.12, 0.12, 1.6).applyQuaternion(tilt), top.clone().addScaledVector(up, -0.5), 0, POLE);
      poles.push({ x, z, g, state, top: top.clone().addScaledVector(up, -0.45) });
    }
    // the wires: two on each side of the crossarm
    const seg = (a, b) => wire.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const lying = (a, b, wob) => {   // a wire lying along the ground from a to b, in loose loops
      let prev = a;
      for (let k = 1; k <= 12; k++) {
        const t = k / 12, x = a.x + (b.x - a.x) * t + Math.sin(t * 9 + wob) * 0.6, z2 = a.z + (b.z - a.z) * t + Math.cos(t * 7 + wob) * 0.8;
        const p = new THREE.Vector3(x, Math.max(GH(x, z2) + 0.04, (k === 12 ? b.y : -1e9)), z2);
        if (k < 3 && a.y > GH(a.x, a.z) + 0.5) p.y = a.y + (p.y - a.y) * (k / 3);   // (falling from a pole's top)
        seg(prev, p); prev = p;
      }
    };
    for (let i = 0; i + 1 < poles.length; i++) {
      const A = poles[i], Bp = poles[i + 1];
      for (const [dz, k] of [[-0.65, 0], [-0.35, 1], [0.35, 2], [0.65, 3]]) {
        const aUp = A.state === 'up' || A.state === 'lean', bUp = Bp.state === 'up' || Bp.state === 'lean';
        const a = aUp ? A.top.clone().add(new THREE.Vector3(0, 0, dz)) : new THREE.Vector3(A.x, GH(A.x, A.z + dz) + 0.05, A.z + dz);
        const b = bUp ? Bp.top.clone().add(new THREE.Vector3(0, 0, dz)) : new THREE.Vector3(Bp.x, GH(Bp.x, Bp.z + dz) + 0.05, Bp.z + dz);
        if (aUp && bUp && r() < 0.6) {
          // still strung: sagging between the poles
          for (let s2 = 0; s2 < 6; s2++) {
            const t0 = s2 / 6, t1 = (s2 + 1) / 6, sag = (t) => -0.45 * 4 * t * (1 - t);
            seg(new THREE.Vector3(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0 + sag(t0), a.z + (b.z - a.z) * t0), new THREE.Vector3(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1 + sag(t1), a.z + (b.z - a.z) * t1));
          }
        } else if (r() < 0.55) lying(a, b, i * 4 + k);   // (down: some has gone altogether, cut or taken for other uses)
      }
    }
  }
  const buildings = B.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  buildings.receiveShadow = false;
  scene.add(buildings);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  scene.add(new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.55 })));

  return { counts: { bushes: bushes.length, trees: trees.length, stacks: stacks.length } };
}

// Split an instanced mesh into map tiles, each with its own bounds, so the tiles out of view are skipped.
const TILE = 1400;
function addChunked(scene, im) {
  const tiles = new Map();
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, m4);
    const key = Math.floor(m4.elements[12] / TILE) + ',' + Math.floor(m4.elements[14] / TILE);
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(i);
  }
  for (const list of tiles.values()) {
    const t = new THREE.InstancedMesh(im.geometry, im.material, list.length);
    list.forEach((i, j) => {
      im.getMatrixAt(i, m4); t.setMatrixAt(j, m4);
      if (im.instanceColor) { im.getColorAt(i, c); t.setColorAt(j, c); }
    });
    t.castShadow = im.castShadow; t.receiveShadow = im.receiveShadow;
    if (im.customDepthMaterial) t.customDepthMaterial = im.customDepthMaterial;
    t.computeBoundingSphere();
    scene.add(t);
  }
}

function jitter(geo, amt, seed) {
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + Math.sin(v.x * 4.1 + seed) * Math.cos(v.y * 3.3 + v.z * 2.7 + seed) * amt;
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

// The leaf texture: a spray of small leaves, thick in the middle and thinning to the edges, on a clear
// ground; shades of a light grey-green, to be coloured by each tree.
function leafTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), r = mulberry(4242);
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * S * 0.46, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
    const L = 9 + r() * 9, W = L * (0.38 + r() * 0.15), k = 150 + r() * 105;
    g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
    g.fillStyle = `rgb(${k * 0.86 | 0},${k | 0},${k * 0.7 | 0})`;
    g.beginPath(); g.ellipse(0, 0, L / 2, W / 2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(60,70,40,0.35)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Leaf cards for a crown (in the crown's own unit size, matching lobed() below): 80 of them over the
// surfaces of its masses, turned every way but roughly facing out; their normals point out from the crown.
function leafCards() {
  const L = [[0, 0, 0, 1], [0.58, 0.12, 0.12, 0.62], [-0.5, 0.22, -0.28, 0.6], [0.06, 0.52, -0.46, 0.55], [-0.22, -0.18, 0.52, 0.58], [0.3, 0.58, 0.38, 0.5]];
  const r = mulberry(909), pos = [], nrm = [], uv = [], idx = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 80; k++) {
    const [lx, ly, lz, lr] = L[Math.min(L.length - 1, Math.floor(Math.pow(r(), 1.4) * L.length))];
    n.set(r() * 2 - 1, r() * 1.6 - 0.5, r() * 2 - 1).normalize();
    const c = new THREE.Vector3(lx, ly, lz).addScaledVector(n, lr * (0.78 + r() * 0.3)).multiplyScalar(0.78);
    const face = n.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.4)).normalize();
    t1.crossVectors(face, Math.abs(face.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize(); t2.crossVectors(face, t1);
    const half = (0.26 + r() * 0.14), rot = r() * Math.PI * 2, cs = Math.cos(rot), sn = Math.sin(rot);
    const base = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const u = (a * cs - b * sn) * half, w = (a * sn + b * cs) * half;
      v.copy(c).addScaledVector(t1, u).addScaledVector(t2, w);
      pos.push(v.x, v.y, v.z);
      const out = v.clone().sub(new THREE.Vector3(0, 0.12, 0)).normalize();   // (out from the crown's middle)
      nrm.push(out.x, out.y, out.z);
      uv.push((a + 1) / 2, (b + 1) / 2);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}
// A tree's crown: a main mass and five smaller ones round and above it, each lumpy in its own way,
// scaled back to about the size of one ball, so it reads as clumps of foliage, not a single sphere.
function lobed(make) {
  const L = [[0, 0, 0, 1], [0.58, 0.12, 0.12, 0.62], [-0.5, 0.22, -0.28, 0.6], [0.06, 0.52, -0.46, 0.55], [-0.22, -0.18, 0.52, 0.58], [0.3, 0.58, 0.38, 0.5]];
  const parts = L.map(([x, y, z, r], i) => make(11 + i * 7).scale(r, r, r).translate(x, y, z));
  return mergeGeometries(parts).scale(0.78, 0.78, 0.78);
}
// A lumpy sphere with shared vertices, so it shades smoothly like a mass of foliage.
function smoothBlob(detail, amt, seed) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  jitter(g, amt, seed);
  return g;
}

// The countryside around the battery: open fields in long strips, copses, haystacks, hedged closes
// round the village and farm, a road with telegraph poles, a farm and a village with a church downrange.
// These repeated, familiar-sized objects are what give the eye its sense of distance.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

import { inWorks, inFarBelt, SHELLED_GLSL, HOSTILE, CAMP, RAILHEAD, ruinAt, nearTrench, zBritish, zGerman, shelledBehind } from './front.js';
import { MAP } from './maps.js';
import { dimmed } from './sky.js';
import { nearRoad, roadPlan, HEAD, laneZ } from './roadplan.js';
import { H as GH, groundNormal } from './ground.js';
import { swayInWind } from './wind.js';
import { nearVillageSpot, VILLAGE_SPOTS } from './village.js';
import { mulberry } from './util.js';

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
const WOODP = MAP.dry ? 0 : MAP.woods ?? 0.075;        // the share of blocks that are woods
const FRONTZ = (zBritish(0) + zGerman(0)) / 2;
// The season in the fields (docs/country-notes.md). Midsummer, 1 July: the corn standing and ripening, the
// harvest still to come (late July and August), the beet in rows. Early April: the winter corn up green in
// its drills, last year's stubble grey, the plough on the chalk pale.
const CORN = !!MAP.summer && !MAP.dry, SPRING = !MAP.summer && !MAP.dry, CHALK = MAP.id === 'downs';
export const CORN_R = 64;   // (m) how far from the camera the corn stands up in three dimensions (src/corn.js)
export const VILLAGE = new THREE.Vector2(MAP.village.x, MAP.village.z);
export const FARM = new THREE.Vector2(MAP.farm.x, MAP.farm.z);
export const trackX = MAP.trackX;

export const FIELD = { PASTURE: 0, MEADOW: 1, STUBBLE: 2, PLOUGHED: 3, FALLOW: 4, WOOD: 5, VILLAGE: 6 };

const ih = (x) => { x >>>= 0; x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0; x ^= x >>> 16; return x >>> 0; };
const hh = (a, b, s) => ih((Math.imul((a + 65536) >>> 0, 0x8da6b343) ^ ih((Math.imul((b + 65536) >>> 0, 0xd8163841) ^ ((s ^ SEED) >>> 0)) >>> 0)) >>> 0) / 4294967295;
const blockC = (i, j) => [(i + 0.15 + 0.7 * hh(i, j, 1)) * BS, (j + 0.15 + 0.7 * hh(i, j, 2)) * BS];

// the zones laid over the strips, last first: the guns' grass, the village and its closes, the woods
// behind the hostile battery and the camps. kind 0: every strip whose middle is within r; kind 1: a
// rectangle; kind 2: a rectangle with a hedge round it (a close).
const ZMAX = 96;

// ---------- field layout, shared by the ground shader (as a texture of zones) and the placing of things ----------
// sites: other battery positions [{x, z, r}] to be kept as open pasture
export function buildFields(sites = []) {
  const zones = [];
  const circle = (x, z, r, t) => zones.push({ kind: 0, x, z, hx: r + 70, hz: r + 70, r, t });
  const rect = (x, z, hx, hz, t, hedged) => zones.push({ kind: hedged ? 2 : 1, x, z, hx, hz, r: 0, t });
  const rand = mulberry(MAP.seed + 5);
  // woods placed by the map, where the ground puts them (MAP.woodZones: on Verdun, the ravines' sides); first,
  // so that everything after is laid over them
  for (const [x, z, r] of MAP.woodZones || []) circle(x, z, r, FIELD.WOOD);
  // the forts stand in the open, their glacis cleared of trees for their guns' field of fire
  for (const f of MAP.forts || []) circle(f.x, f.z, f.r * 1.9, FIELD.PASTURE);
  // the hostile battery stands in a meadow at the edge of a wood, which runs on behind it; so do the reserve hutments
  circle(HOSTILE.x, HOSTILE.z - 260, 300, FIELD.WOOD); circle(HOSTILE.x, HOSTILE.z, 110, FIELD.MEADOW);
  circle(CAMP.x, CAMP.z - 250, 280, FIELD.WOOD); circle(CAMP.x, CAMP.z, 120, FIELD.MEADOW);
  rect(RAILHEAD.x, RAILHEAD.z, 840, 95, FIELD.PASTURE);
  if (MAP.rear) {
    const Q = MAP.rear;
    circle(Q.camp.x - CX, Q.camp.z + CZ, 220, FIELD.WOOD); circle(Q.camp.x, Q.camp.z, 120, FIELD.MEADOW);
    circle(Q.dump.x, Q.dump.z, 110, FIELD.PASTURE); circle(Q.ads.x, Q.ads.z, 100, FIELD.PASTURE);
    circle(Q.wagons.x + 60, Q.wagons.z, 200, FIELD.PASTURE);
    if (Q.railhead) rect(Q.railhead.x, Q.railhead.z, 840, 95, FIELD.PASTURE);
  }
  // the old battlefield of 1915 behind the guns (the downs: src/oldline.js), never ploughed again for its old wire
  // and shell holes: run to weeds from the old German line's wire to the old French line's (one stretch, so no seams)
  {
    const a = (MAP.oldLines || []).find((l) => l.s > 0), b = (MAP.oldLines || []).find((l) => l.s < 0);
    if (a && b) {
      let lo = Infinity, hi = -Infinity;
      for (let x = -2700; x <= 2700; x += 20) { lo = Math.min(lo, a.z(x) - 45); hi = Math.max(hi, b.z(x) + 45); }
      rect(0, (lo + hi) / 2, 2700, (hi - lo) / 2, FIELD.FALLOW);
    }
  }
  // the batteries stand on grass
  circle(0, 0, 150, FIELD.PASTURE);
  for (const s of sites) circle(s.x, s.z, THREE.MathUtils.clamp(s.r || 0, 80, 120), FIELD.PASTURE);
  // the village, and its ring of small closes, hedged, grazed or orchards
  rect(VILLAGE.x, VILLAGE.y, 270, 80, FIELD.VILLAGE);
  const closes = [];
  const close = (cx, cz, hx, hz) => {
    if (Math.abs(cx - trackX(cz)) < hx + 6 || inWorks(cx, cz)) return;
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
    // (no wood on the river or the canal or their banks: the strip is water meadow there)
    const wet = !!MAP.valley && MAP.valley.inWater(x, z, 25);
    let t = wet ? FIELD.MEADOW : wood ? FIELD.WOOD : MAP.abandoned || r2 < 0.1 + 0.55 * nf ? FIELD.FALLOW : r1 < 0.07 ? FIELD.PASTURE : r1 < 0.3 ? FIELD.MEADOW : r1 < 0.66 ? FIELD.STUBBLE : FIELD.PLOUGHED;
    // the strip's own hashes (its crop and how ripe: see fieldColour), how far to its edge and the block's
    let g = hh(bi * 131 + k2, bj, 12), g2 = hh(bi * 131 + k2, bj, 16), g3 = hh(bi * 131 + k2, bj, 17);
    const across = v - vlo;
    let edge = Math.min(across, vw - across);
    if (split) edge = Math.min(edge, Math.abs(u - us));
    let head = 1e9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j) continue;
      const [ox, oz] = blockC(bi + i, bj + j), nx = ox - cx, nz = oz - cz, nl = Math.hypot(nx, nz);
      head = Math.min(head, ((0.5 * (ox + cx) - x) * nx + (0.5 * (oz + cz) - z) * nz) / nl);
    }
    // the zones
    const sx = cx + dx * (Math.floor(u / 70) + 0.5) * 70 - dz * (vlo + vw / 2), sz = cz + dz * (Math.floor(u / 70) + 0.5) * 70 + dx * (vlo + vw / 2);
    zones.forEach((Z, k) => {
      const ax = Math.abs(x - Z.x), az = Math.abs(z - Z.z);
      if (ax > Z.hx || az > Z.hz) return;
      if (Z.kind > 0 || Math.hypot(sx - Z.x, sz - Z.z) < Z.r) { t = Z.t; g = hh(k, 7, 14); g2 = hh(k, 7, 16); g3 = hh(k, 7, 17); }
      if (Z.kind > 0) { edge = 1e3; head = Z.kind > 1 ? Math.min(Z.hx - ax, Z.hz - az) : 1e3; }
    });
    return { t, block: [bi, bj], g, g2, g3, edge, head };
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
  struct Fld { int t; float g; float g2; float g3; vec2 local; float edge; float head; float track; float close; };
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
    F.t = wood ? 5 : ${MAP.abandoned ? 'true' : 'false'} || r2 < 0.1 + 0.55 * nf ? 4 : r1 < 0.07 ? 0 : r1 < 0.3 ? 1 : r1 < 0.66 ? 2 : 3;
    F.g = hh(cb.x * 131 + k2, cb.y, 12u);
    F.g2 = hh(cb.x * 131 + k2, cb.y, 16u); F.g3 = hh(cb.x * 131 + k2, cb.y, 17u);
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
      if (B.y < 0.5) { if (distance(sp, A.xy) < B.z) { F.t = int(B.x + 0.5); F.g = hh(k, 7, 14u); F.g2 = hh(k, 7, 16u); F.g3 = hh(k, 7, 17u); } }
      else {
        F.t = int(B.x + 0.5); F.g = hh(k, 7, 14u); F.g2 = hh(k, 7, 16u); F.g3 = hh(k, 7, 17u);
        F.local = p - A.xy + A.zw; F.edge = 1e3; F.track = 0.0;
        F.head = B.y > 1.5 ? min(A.z - dz.x, A.w - dz.y) : 1e3;
        F.close = B.y > 1.5 ? 1.0 : 0.0;
      }
    }
    return F;
  }
  float trackX(float z) { return ${trackX.glsl('z')}; }
  float vnoiseG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
  // The village's own ground (src/village.js builds its houses and street): the gardens and closes behind the
  // houses left to rank grass, docks and nettles since the people went; the yards and the ground along the
  // house fronts trodden to bare earth by men, horses and wagons (chalky on the downs, dust in dry country),
  // paths worn between them; brick dust and broken tile thrown out over the ground near the street.
  vec3 villageGround(vec2 p, vec3 col) {
    vec2 q = p - vec2(${VILLAGE.x.toFixed(1)}, ${VILLAGE.y.toFixed(1)});
    float inV = (1.0 - smoothstep(250.0, 290.0, abs(q.x))) * (1.0 - smoothstep(62.0, 80.0, abs(q.y)));
    // the engineers' park beyond the last houses, trodden to mud round its stacks, a track worn to it from the
    // street
    vec2 pq = q - vec2(${(VILLAGE_SPOTS.park.x - VILLAGE.x).toFixed(1)}, ${(VILLAGE_SPOTS.park.z - VILLAGE.y).toFixed(1)});
    vec2 pk = abs(pq) - vec2(${(VILLAGE_SPOTS.park.hx + 3).toFixed(1)}, ${(VILLAGE_SPOTS.park.hz + 3).toFixed(1)});
    float park = 1.0 - smoothstep(-2.0, 5.0, length(max(pk, 0.0)) + min(max(pk.x, pk.y), 0.0) + (vnoiseG(p / 4.0 + 3.3) - 0.5) * 6.0);
    park = max(park, (1.0 - smoothstep(1.4, 2.6, abs(pq.x + 4.0 + 2.0 * sin(pq.y * 0.12)))) * step(pq.y, 0.0) * step(-pq.y, ${(VILLAGE_SPOTS.park.z - VILLAGE.y).toFixed(1)}));
    if (inV <= 0.0 && park <= 0.0) return col;
    float cd = distance(cameraPosition.xz, p), nearK = 1.0 - smoothstep(25.0, 160.0, cd);
    float n1 = vnoiseG(p / 9.0 + 2.3), n2 = vnoiseG(p / 3.1 + 7.7), n3 = vnoiseG(p / 0.7 + 1.1), n4 = vnoiseG(p / 40.0 + 5.5);
    vec3 rank = ${MAP.dry ? 'mix(vec3(0.13, 0.11, 0.06), vec3(0.09, 0.085, 0.045), n2)' : 'mix(vec3(0.05, 0.064, 0.022), vec3(0.088, 0.082, 0.04), n2)'};
    ${MAP.dry ? '' : 'rank = mix(rank, vec3(0.026, 0.042, 0.013), smoothstep(0.56, 0.74, n1) * 0.85);   // (nettle beds, dark)'}
    col = mix(col, rank, inV * 0.85);
    float front = 1.0 - smoothstep(12.0, 30.0, abs(q.y));
    float yard = clamp(front * smoothstep(0.25, 0.6, n1 * 0.7 + n2 * 0.3) + smoothstep(0.55, 0.75, n4) * 0.8, 0.0, 1.0);
    float path = (1.0 - smoothstep(0.018, 0.045, abs(vnoiseG(p / 22.0 + 3.0) - 0.5))) * smoothstep(0.35, 0.6, vnoiseG(p / 50.0 + 9.0));
    float trod = max(clamp(max(yard, path), 0.0, 1.0) * inV, park);
    vec3 earth = ${MAP.dry ? 'vec3(0.21, 0.17, 0.115)' : CHALK ? 'vec3(0.16, 0.148, 0.125)' : 'vec3(0.085, 0.066, 0.046)'} * (0.75 + 0.5 * n3);
    col = mix(col, earth, max(trod * 0.92, park));
    gBump *= 1.0 - 0.8 * park;   // (the field's furrows trodden out)
    float dust = smoothstep(0.58, 0.85, vnoiseG(p / 5.0 + 1.7)) * front * inV;
    col = mix(col, vec3(0.17, 0.085, 0.055) * (0.8 + 0.4 * n3), dust * 0.55);
    gBump += (n3 * 0.05 * trod + n2 * 0.07 * (1.0 - trod) * inV) * nearK;
    gChurn = max(gChurn, max(trod * 0.55, park * (0.5 + 0.3 * smoothstep(0.35, 0.7, n2))));   // (broken and wheel-cut: no sheen)
    gTrod = max(gTrod, trod * 0.85);
    return col;
  }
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
    c = villageGround(p, c);
    // the old track to the village, forward of the road-head (the roads behind are built: src/roads.js)
    float dt = abs(p.x - trackX(p.y));
    float road = (1.0 - smoothstep(1.6, 2.4, dt)) * step(p.y, ${HEAD.z.toFixed(1)}) * step(${VILLAGE.y.toFixed(1)}, p.y);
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
    int crop = -1; bool roots = false, young = false;
    float ripe = F.g3;
    ${CORN ? `// Midsummer: the corn standing, each strip its own crop: wheat turning from green to gold ("the
    // yellow corn fields": Linfoot, 7 July 1916), barley riper and paler, oats still a grey, bluish green
    if (t == 2) {
      crop = F.g2 < 0.58 ? 0 : F.g2 < 0.78 ? 1 : 2;   // (src/corn.js: the same)
      col = crop == 0 ? mix(vec3(0.098, 0.106, 0.034), vec3(0.168, 0.138, 0.048), 0.3 + 0.7 * ripe)
          : crop == 1 ? mix(vec3(0.17, 0.152, 0.07), vec3(0.205, 0.172, 0.082), ripe)
          : mix(vec3(0.07, 0.088, 0.046), vec3(0.1, 0.106, 0.052), ripe);
    }
    // the root crops, beet and mangolds, in rows, the leaves nearly meeting across them by July; the rest
    // of the plough bare, a fallow being worked (shares ASSUMED)
    roots = t == 3 && fg < 0.55;
    if (roots) col = vec3(0.034, 0.058, 0.018);` : ''}
    ${SPRING ? `// early April: the winter corn up a few inches in its drills, a fresh green; last year's stubble
    // bleached and grey, waiting for the plough; ${CHALK ? 'the plough on the chalk pale, a grey-brown with chalk and flints turned up' : 'the plough'}
    young = t == 2 && fg < 0.6;
    if (t == 2) col = young ? vec3(0.056, 0.084, 0.022) : vec3(0.1, 0.09, 0.064);
    ${CHALK ? 'if (t == 3) col = vec3(0.112, 0.092, 0.068);' : ''}` : ''}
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
      // buttercups and daisies, many in the hay meadow, a few in the pasture (in early April, daisies only, few)
      float dn = ${SPRING ? '0.012' : 't == 1 ? 0.07 : 0.02'};
      vec3 fl = hash12(fc + 5.5) < ${SPRING ? '0.0' : '0.6'} ? vec3(0.55, 0.42, 0.02) : vec3(0.6, 0.6, 0.55);
      col = mix(col, fl, (fh < dn ? fdot * fsee : 0.0) + dn * 0.6 * (1.0 - fsee));
    } else if (roots) {
      // beet: rows of broad leaves, half an ell apart, the earth showing between them; seen from further
      // off, a dark green with a little brown in it
      float rw = local.y / 0.5, fwr = fwidth(rw), rc = abs(fract(rw) - 0.5) * 2.0;
      float leaf = 1.0 - smoothstep(0.5, 0.78, rc + (m2 - 0.5) * 0.5 + (m3 - 0.5) * 0.25);
      float seeR = 1.0 - smoothstep(0.2, 0.5, fwr);
      vec3 earth = vec3(0.075, 0.058, 0.04) * (0.85 + 0.3 * m3);
      vec3 leaves = col * (0.75 + 0.5 * m3);
      col = mix(mix(earth, col, 0.8), mix(earth, leaves, leaf), seeR);
      gBump += leaf * (0.06 + 0.03 * m3) * seeR * nearK;
    } else if (t == 3) {
      // the plough: clods, and the furrows in relief
      col *= 0.88 + 0.24 * m3 * nearK + (1.0 - nearK) * 0.12;
      gBump += (m3 * 0.04 + m2 * 0.03) * nearK;
      ${CHALK ? `// (on the chalk: lumps of chalk turned up white, and flints, grey-black; faded to a tint when smaller than a pixel)
      {
        vec2 sc = floor(p / 0.26), so = (vec2(hash12(sc + 2.1), hash12(sc + 6.3)) - 0.5) * 0.12;
        float sh = hash12(sc * 1.3 + 8.8), sr = 0.025 + 0.04 * hash12(sc + 4.4);
        float sdot = 1.0 - smoothstep(sr * 0.65, sr, length(fract(p / 0.26) * 0.26 - 0.13 - so));
        float ssee = 1.0 - smoothstep(0.012, 0.03, fwidth(p.x));
        vec3 stoneCol = hash12(sc + 9.9) < 0.7 ? vec3(0.36, 0.35, 0.32) : vec3(0.03, 0.03, 0.03);
        col = mix(col, stoneCol, sh < 0.28 ? sdot * ssee : 0.0);
        col = mix(col, vec3(0.2, 0.19, 0.17), 0.06 * (1.0 - ssee));
        gBump += sh < 0.28 ? sdot * sr * 0.5 * ssee : 0.0;
      }` : ''}
    } else if (young) {
      // the winter corn: thin green drills six or seven inches apart on the bare earth, merging into a
      // green haze a few yards off
      float rw = local.y / 0.17, fwr = fwidth(rw), rc = abs(fract(rw) - 0.5) * 2.0;
      float blade = 1.0 - smoothstep(0.25, 0.55, rc + (m3 - 0.5) * 0.35);
      float seeR = 1.0 - smoothstep(0.2, 0.5, fwr);
      vec3 earth = ${CHALK ? 'vec3(0.1, 0.086, 0.066)' : 'vec3(0.075, 0.058, 0.04)'} * (0.85 + 0.3 * m2);
      vec3 shoots = col * (0.85 + 0.35 * m3);
      col = mix(mix(earth, col, 0.72), mix(earth, shoots, blade), seeR) * (0.92 + 0.16 * m1);
      gBump += blade * 0.012 * seeR * nearK + m2 * 0.02 * nearK;
    } else if (t == 2) {
      ${CORN ? `// the standing corn: the ears catching the light, darker where it is thicker; patches laid flat by
      // rain or wind, paler; and the gusts running over it, the ears bowing and showing their paler side
      col *= 0.9 + 0.2 * m3 * nearK + 0.12 * (m1 - 0.5) + (1.0 - nearK) * 0.06;
      gBump += m3 * 0.02 * nearK;
      // (near the camera, where the corn stands up in 3D, the ground seen between the stalks is the dark,
      // shaded earth under the crop)
      float under = 1.0 - smoothstep(${(0.55 * CORN_R).toFixed(1)}, ${(0.9 * CORN_R).toFixed(1)}, distance(cameraPosition, vec3(p.x, vWPos.y, p.y)));
      col = mix(col, vec3(0.03, 0.028, 0.014), under * 0.8);
      float lodged = smoothstep(0.78, 0.86, vnoiseG(p / 9.0 + fg * 31.0)) * step(0.6, fg);
      col = mix(col, col * vec3(1.25, 1.2, 1.05), lodged * 0.7);
      {
        vec2 wd = normalize(uWindDir + vec2(1e-4)), wq = vec2(dot(p, wd), dot(p, vec2(-wd.y, wd.x)));
        float run = uGustPhase * 3.6;
        float g1 = vnoiseG(vec2((wq.x - run) / 11.0, wq.y / 30.0)), g2 = vnoiseG(vec2((wq.x - run * 1.2) / 4.0, wq.y / 9.0) + 5.0);
        float gw = (g1 * 0.7 + g2 * 0.3 - 0.5) * clamp(uWindStr, 0.15, 2.2) * (1.0 - smoothstep(350.0, 1100.0, cd));
        col *= 1.0 + gw * 0.42;
        col = mix(col, col * vec3(1.06, 1.08, 1.12), max(gw, 0.0) * 0.6);
      }` : `// stubble: straw catching the light in the rows
      col *= 0.92 + 0.16 * m3 * nearK + (1.0 - nearK) * 0.08;
      gBump += m3 * 0.015 * nearK;`}
    } else if (t == 4) {
      // fallow, run to weeds: poppies in summer; in early April (before the poppies), a few dandelions
      col *= 0.82 + 0.3 * m1 + (m2 - 0.5) * 0.2 * nearK;
      gBump += (m2 * 0.06 + m3 * 0.02) * nearK;
      ${SPRING ? 'col = mix(col, vec3(0.5, 0.36, 0.015), (fh < 0.025 ? fdot * fsee : 0.0) + 0.012 * (1.0 - fsee));' : 'col = mix(col, vec3(0.5, 0.035, 0.02), (fh < 0.09 ? fdot * fsee : 0.0) + 0.05 * (1.0 - fsee));'}
    } else if (t == 5) {
      // under the trees: leaf litter
      col *= 0.8 + 0.35 * m1;
    }
    // furrows and drill rows, faded out before they alias: ploughed up and down the strip
    if ((t == 3 || t == 2) && !roots && !young) {
      float along = local.y;
      float spacing = t == 3 ? 1.3 : 0.55;
      float fw = fwidth(along) / spacing;
      float aa = 1.0 - smoothstep(0.15, 0.7, fw);
      float amp = aa * (t == 3 ? 0.35 : crop >= 0 ? 0.06 : 0.15);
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
      ${CORN ? `// Poppies and cornflowers in the corn ("rich scarlet poppies" and "royal blue" cornflowers: Richards,
      // July 1916), thickest along the edges and in patches in some fields, which from a distance show as a
      // flush of red over the crop
      if (crop >= 0) {
        float patchy = smoothstep(0.55, 0.85, vnoiseG(p / 38.0 + fg * 9.0)) * step(0.35, hash12(vec2(fg * 7.7, 2.2)));
        float edge = 1.0 - smoothstep(0.5, 3.0, F.edge);
        float pd = 0.012 + 0.3 * patchy + 0.12 * edge, cdn = 0.012 + 0.05 * edge;
        col = mix(col, vec3(0.5, 0.03, 0.018), (fh < pd ? fdot * fsee : 0.0) + min(pd, 0.3) * 0.45 * (1.0 - fsee));
        col = mix(col, vec3(0.05, 0.075, 0.3), (fh > 1.0 - cdn ? fdot * fsee : 0.0) + cdn * 0.3 * (1.0 - fsee));
      }` : ''}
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
    col = villageGround(p, col);
    // the old track to the village, forward of the road-head, and the village street (the roads behind are built: src/roads.js)
    float dt = abs(p.x - trackX(p.y));
    float road = (1.0 - smoothstep(1.6, 2.4, dt)) * step(p.y, ${HEAD.z.toFixed(1)}) * step(${VILLAGE.y.toFixed(1)}, p.y);
    float ds = abs(p.y - ${VILLAGE.y.toFixed(1)});
    road = max(road, (1.0 - smoothstep(3.0, 4.0, ds)) * step(${(VILLAGE.x - 380).toFixed(1)}, p.x) * step(p.x, ${(VILLAGE.x + 400).toFixed(1)}));
    // a farm track along the ends of some blocks: bare earth, two wheel ruts, grass down the middle
    {
      float e = F.head, onTrack = F.track * (1.0 - smoothstep(1.7, 2.3, e));
      float rut = 1.0 - smoothstep(0.18, 0.38, abs(e - 0.8));
      vec3 earth = vec3(0.10, 0.085, 0.058) * (0.85 + 0.3 * m3);
      col = mix(col, mix(earth, earth * 0.7, rut), onTrack * (0.35 + 0.65 * smoothstep(0.25, 0.45, e)));
      gBump -= onTrack * rut * 0.07 * nearK;
      gTrod = max(gTrod, onTrack * (0.5 + 0.5 * rut));
    }
    // the roads: two wheel ruts worn into them, and loose stones
    {
      float across = dt;
      float rut = (1.0 - smoothstep(0.22, 0.42, abs(across - 1.1))) * road;
      col = mix(col, col * 0.72, rut * 0.8);
      col *= 1.0 + (m3 - 0.5) * 0.22 * road * nearK;
      gBump += (-rut * 0.06 + m3 * 0.02 * road) * nearK;
      gTrod = max(gTrod, road * (0.6 + 0.4 * rut));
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
    gTrod = max(gTrod, worn * (0.3 + 0.7 * clamp(patchy * 0.45 + path * 0.9, 0.0, 1.0)));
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
  const plant = (t) => { if (MAP.valley && MAP.valley.inWater(t.x, t.z, 8)) return; const ru = ruinAt(t.x, t.z); if (ru > 0 && rand() < ru * 1.1) snags.push({ x: t.x, z: t.z, s: t.s, stump: rand() < 0.25 + ru * 0.3 }); else trees.push(t); };
  const nearOrigin = (x, z) => Math.hypot(x, z - 0) < 170;
  const nearVillage = (x, z) => Math.hypot(x - VILLAGE.x, (z - VILLAGE.y) * 1.3) < 330;
  const nearFarm = (x, z) => Math.hypot(x - FARM.x, z - FARM.y) < 70;
  const onRoad = (x, z) => (Math.abs(x - trackX(z)) < 5 && z < HEAD.z && z > VILLAGE.y) || nearRoad(x, z) < 1.5;
  const nearSite = (x, z) => sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
  const blocked = (x, z) => (!!MAP.valley && MAP.valley.inWater(x, z, 8)) || nearOrigin(x, z) || nearSite(x, z) || nearVillage(x, z) || nearFarm(x, z) || onRoad(x, z) || inWorks(x, z);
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
      if (fields.typeAt(x, z) !== FIELD.WOOD || rand() < 0.12) continue;
      // (a wood in the shelled belt, where the map has them: nothing left but broken, branchless trunks and stumps)
      if (MAP.woodZones && inWorks(x, z) && !nearTrench(x, z, 8) && !onRoad(x, z) && !nearVillage(x, z) && !nearFarm(x, z)) {
        if (rand() < 0.4) snags.push({ x, z, s: 0.7 + rand() * 0.5, stump: rand() < 0.5 });
        continue;
      }
      if (blocked(x, z)) continue;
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
  // Poplars along the roads (the farmland): an avenue along one side of the main road, forward of the road
  // behind; near the line shattered, stripped trunks and stumps, a few still in leaf
  const plan = roadPlan(), mainRoad = plan.find((r) => r.id === 'main');
  const alongRoad = (pts, step, fn) => {
    let s0 = 0, next = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
      while (next < s0 + L) { const d = next - s0; fn(ax + tx * d, az + tz * d, tx, tz); next += step(); }
      s0 += L;
    }
  };
  if (MAP.poplars) alongRoad(mainRoad.pts, () => 13 + rand() * 4, (x0, z0, tx, tz) => {
    const x = x0 + tz * 6.5, z = z0 - tx * 6.5;   // (on the road's left going up; the telegraph line on its right)
    if (z > 2600 || Math.abs(x - trackX(z)) < 8 || inVillageSight(x, z) || nearRoad(x, z) < 0.5) return;
    const w = Math.min(1, shelledBehind(x, z) * 1.4 + 0.15 * (1 - Math.min(1, Math.max(0, (z - zBritish(x) - 900) / 900)))), sz = 0.85 + rand() * 0.3;
    if (rand() < 0.8 * w) snags.push({ x, z, s: sz, stump: rand() < 0.45 });
    else trees.push({ x, z, s: sz, kind: 1 });
  });
  // orchards round the village: fruit trees in rows in the gardens and closes behind the houses
  for (const side of [-1, 1]) for (let x = VILLAGE.x - 230; x <= VILLAGE.x + 240; x += 8 + rand() * 3) for (let r = 0; r < 3; r++) {
    const z = VILLAGE.y + side * ((side < 0 ? 48 : 22) + r * 8 + rand() * 3), tx = x + (rand() - 0.5) * 2;
    if (side > 0 && Math.abs(tx - VILLAGE.x) < 40) continue;   // (the churchyard)
    // (on the near side, not in the way of the observers' view of the village)
    if (Math.abs(tx - trackX(VILLAGE.y)) < 10 || (side > 0 && inVillageSight(tx, z)) || rand() < 0.25) continue;
    // (a fifth of them broken by the shells that fell in the gardens: ASSUMED)
    if (rand() < 0.2) snags.push({ x: tx, z, s: 0.45 + rand() * 0.2, stump: rand() < 0.4 });
    else trees.push({ x: tx, z, s: 0.5 + rand() * 0.25, kind: 0 });
  }
  // Elms along the street where it runs out of the village into the fields ("wide, straight roads bordered
  // with fine elms": MICHELIN), and tall trees standing over the closes behind the houses, so that the village
  // shows from afar as a clump of trees round its church, as the villages of the plateau do (DREAL-COURTILS);
  // a third of them stripped or broken by the shelling (ASSUMED)
  if (!MAP.dry) {
    const tall = (x, z, s) => {
      if (nearVillageSpot(x, z, 5) || Math.abs(x - trackX(z)) < 9 || inVillageSight(x, z) || nearRoad(x, z) < 2) return;
      if (rand() < 0.33) snags.push({ x, z, s, stump: rand() < 0.25 }); else trees.push({ x, z, s, kind: 0 });
    };
    for (const end of [-1, 1]) for (const side of [-1, 1]) for (let k = 0; k < 9; k++) if (rand() > 0.15) tall(VILLAGE.x + end * (268 + k * 13 + rand() * 4), VILLAGE.y + side * (5.8 + rand() * 0.8), 1.15 + rand() * 0.45);
    for (let i = 0; i < 72; i++) {
      const side = rand() < 0.5 ? 1 : -1, x = VILLAGE.x - 330 + rand() * 660, z = VILLAGE.y + side * (side < 0 ? 70 + rand() * 30 : 46 + rand() * 50);
      if (side > 0 && Math.abs(x - VILLAGE.x) < 30) continue;
      tall(x, z, 1.05 + rand() * 0.5);
    }
  }
  // a line of poplars along the lane behind the battery positions, 8 m in front of it (not in dry country;
  // none where a track or road crosses it)
  for (let x = -700; !MAP.dry && x <= 900; x += 15 + rand() * 6) {
    const z = laneZ(x) - 8;
    if (nearRoad(x, z) < 2) continue;
    trees.push({ x, z, s: 0.8 + rand() * 0.4, kind: 1 });
  }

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
  // (shaded smooth and mottled as foliage, near and far: no facets)
  // (and no sheen: a mass of leaves does not glaze as a smooth surface would, pale at a glancing angle)
  const HEDGE_SHADE = { world: true, bump: 0.35, ao: 0.55 };
  const bushMat = dimSheen(foliageShade(swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), hedge), HEDGE_SHADE));
  const bushMatNear = dimSheen(foliageShade(swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), hedge), HEDGE_SHADE));
  const nearGeo = smoothBlob(2, 0.2, 3);
  const farGeo = smoothBlob(1, 0.2, 3);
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
  // (close to, the dark core inside the leaf cards, below: seen only through their gaps, so coarse will do)
  const crownCore = lobed((seed) => smoothBlob(1, 0.16, seed)).scale(0.86, 0.86, 0.86);
  // (further off, lighter: shaded smooth, not in facets, and mottled as foliage is)
  const crownFar = lobed((seed) => smoothBlob(1, 0.2, seed));
  // (and the tiles of them more than 700 m off coarser still: farLod, below)
  const crownFarther = lobed((seed) => smoothBlob(0, 0.2, seed));
  const tree = { stiffness: 0.0016, flutter: 0.012 };
  const crownMat = dimSheen(foliageShade(swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), tree)));
  const crownMatNear = dimSheen(foliageShade(swayInWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), tree)));
  const leafTex = leafTexture();
  const leafMat = dimSheen(swayInWind(new THREE.MeshStandardMaterial({ map: leafTex, color: 0xffffff, roughness: 0.85, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide }), tree));
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 1, 6).translate(0, 0.5, 0);
  const trunkMat = swayInWind(new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 1 }), { stiffness: 0.0016, flutter: 0 });   // bends with its crown
  const isNear = (t) => Math.hypot(t.x, t.z) < 900 || Math.abs(t.x) < 160 || nearDetail(t.x, t.z);   // close to the guns, the line of fire or a target
  const nearT = trees.filter(isNear), farT = trees.filter((t) => !isNear(t));
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  let ti = 0, farCrown = null;
  const crowns = [];
  for (const [list, geo, mat] of [[nearT, crownCore, crownMatNear], [farT, crownFar, crownMat]]) {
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
    if (list === farT) farCrown = im;
    // Close to, the foliage itself: sprays of leaves on cards set all over the crown's masses, cut out of a
    // leaf texture, over a darker core a little smaller than the crown (the shade inside the tree). The
    // cards' normals point out from the crown, so it is lit as one rounded mass, light on the sun's side;
    // through the gaps the core and the sky show. Each card sways with the tree.
    if (list === nearT && list.length) {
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
  let farWhere = null;
  for (const im of [...crowns, trunks]) { im.castShadow = true; const w = addChunked(scene, im); if (im === farCrown) farWhere = w; }
  const farTiles = farWhere ? [...new Set(farWhere.map((w) => w[0]))] : [];
  const farLod = (cam) => { for (const t of farTiles) t.geometry = t.boundingSphere.center.distanceTo(cam) - t.boundingSphere.radius > 700 ? crownFarther : crownFar; };
  // Wherever the camera goes, the trees near it are in leaf as those near the guns are: the leaf cards
  // and the shaded core put on the nearest of the far trees (within about 260 yds), their lighter crowns
  // put out of the way meanwhile, and swapped back as the camera moves on.
  const leafyTrees = (() => {
    if (!farCrown || !farT.length) return null;
    const LEAFY_R = 240, CAP = 1400, N = farT.length;
    const core = new THREE.InstancedMesh(crownCore, crownMatNear, CAP);
    const leaves = new THREE.InstancedMesh(leafCards(), leafMat, CAP);
    leaves.customDepthMaterial = new THREE.MeshDepthMaterial({ map: leafTex, alphaTest: 0.42, depthPacking: THREE.RGBADepthPacking });
    c.setRGB(0, 0, 0); core.setColorAt(0, c); leaves.setColorAt(0, c);
    for (const m of [core, leaves]) { m.count = 0; m.castShadow = true; scene.add(m); }
    const M = new Float32Array(N * 16), C = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { farCrown.getMatrixAt(i, m4); m4.toArray(M, i * 16); farCrown.getColorAt(i, c); c.toArray(C, i * 3); }
    const zero = new THREE.Matrix4().makeScale(0, 0, 0), last = new THREE.Vector2(Infinity, Infinity);
    let shown = new Set();
    return (cam) => {
      if (Math.hypot(cam.x - last.x, cam.z - last.y) < 12) return;
      last.set(cam.x, cam.z);
      const near = [];
      for (let i = 0; i < N; i++) {
        const dx = M[i * 16 + 12] - cam.x, dz = M[i * 16 + 14] - cam.z, d = dx * dx + dz * dz;
        if (d < LEAFY_R * LEAFY_R) near.push([d, i]);
      }
      near.sort((a, b) => a[0] - b[0]);
      if (near.length > CAP) near.length = CAP;
      const next = new Set(near.map((e) => e[1])), dirty = new Set();
      for (const i of shown) if (!next.has(i)) { const [t, j] = farWhere[i]; t.setMatrixAt(j, m4.fromArray(M, i * 16)); dirty.add(t); }
      for (const i of next) if (!shown.has(i)) { const [t, j] = farWhere[i]; t.setMatrixAt(j, zero); dirty.add(t); }
      for (const t of dirty) t.instanceMatrix.needsUpdate = true;
      shown = next;
      near.forEach(([, i], k) => {
        m4.fromArray(M, i * 16); core.setMatrixAt(k, m4); leaves.setMatrixAt(k, m4);
        c.fromArray(C, i * 3).multiplyScalar(1.25); leaves.setColorAt(k, c);
        c.multiplyScalar(0.55 / 1.25); core.setColorAt(k, c);
      });
      core.count = leaves.count = near.length;
      for (const m of [core, leaves]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
    };
  })();

  // --- what the wind is heard in (src/audio.js): the leaves of the trees, hedges and palms, gathered into
  // 16 m squares, each with its weight of foliage, where it stands and how high, and what kind of sound it
  // makes. Kinds: 0 broad leaves; 1 poplar, whose leaves on their flattened stalks flutter and patter in the
  // least breeze; 2 stiff, dry leaves and fronds (the palms), a clatter; 3 the cypress, a low sigh.
  const FOL = 16, fol = new Map();
  const addFol = (x, y, z, w, kind) => {
    const key = Math.floor(x / FOL) * 4096 + Math.floor(z / FOL);
    let c = fol.get(key);
    if (!c) fol.set(key, (c = { x: 0, y: 0, z: 0, w: 0, k: [0, 0, 0, 0] }));
    c.x += x * w; c.y += y * w; c.z += z * w; c.w += w; c.k[kind] += w;
  };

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
    for (const t of palms) addFol(t.x, GH(t.x, t.z) + t.h, t.z, 0.45, 2);
    for (const t of cypresses) addFol(t.x, GH(t.x, t.z) + t.h * 0.6, t.z, 0.035 * t.h, 3);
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
    const spot = (rMin, rMax, m = 300) => { for (;;) { const a = rand() * Math.PI * 2, r = rMin + rand() * (rMax - rMin), x = Math.sin(a) * r, z = -Math.cos(a) * r - 1500; if (!inside(x, z) && !inFarBelt(x, z, m)) return [x, z]; } };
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
    for (let i = crowns2.length - 1; i >= 0; i--) if (inFarBelt(crowns2[i][0], crowns2[i][1]) || (MAP.valley && MAP.valley.inWater(crowns2[i][0], crowns2[i][1], 10))) crowns2.splice(i, 1);   // (the front beyond the map's ends: src/front.js)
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

    // --- the middle distance: from the edge of what is built out to 4 km, seen from inside it (the free
    // camera is kept within it: FLY_BOX in src/main.js). Farms and villages with pitched roofs (flat in dry
    // country), woods, hedgerow trees and lines of poplars, and the roads that join them running in to the
    // edge, so that the country goes on. Counts, sizes and colours ASSUMED; one draw call for each kind.
    const out = (x, z) => Math.hypot(Math.max(X0 - x, 0, x - X1), Math.max(Z0 - z, 0, z - Z1));
    const ring = (a, b) => { for (;;) { const x = X0 - b + rand() * (X1 - X0 + 2 * b), z = Z0 - b + rand() * (Z1 - Z0 + 2 * b), d = out(x, z); if (d >= a && d <= b) return [x, z]; } };
    // (the front goes on beyond the map's ends, src/front.js FAR_M: nothing stands in its belt but the stumps of
    // woods, and villages and farms keep back from it)
    const stumps = [];
    const DRY = MAP.dry, crowns3 = [], poplars = [], houses = [], roads = [], spires = [];
    const settle = [];   // villages and farms, kept apart
    const free = (x, z, r) => !settle.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < r + sr);
    const house = (x, z, a, big = 1) => houses.push([x, z, a, (7 + rand() * 6) * big, (4.5 + rand() * 2.5) * big, (6 + rand() * 4) * big]);
    const village = (cx, cz, n, R) => {
      settle.push([cx, cz, R + 150]);
      const a0 = rand() * Math.PI;   // (the houses along the street and round the church)
      for (let k = 0; k < n; k++) { const t = (rand() - 0.5) * 2 * R, w = (rand() - 0.5) * R * 0.5; house(cx + Math.cos(a0) * t - Math.sin(a0) * w, cz + Math.sin(a0) * t + Math.cos(a0) * w, a0 + (rand() < 0.5 ? 0 : Math.PI / 2) + (rand() - 0.5) * 0.2); }
      for (let k = 0; k < n * 0.8; k++) { const a = rand() * 6.28, r = R * (0.5 + rand() * 0.9); crowns3.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, 4 + rand() * 3]); }
      spires.push([cx, cz]);
    };
    for (let i = 0, tries = 0; i < 11 && tries < 400; tries++) { const [x, z] = ring(400, 3800); if (free(x, z, 500) && !inFarBelt(x, z, 400)) { village(x, z, 14 + Math.floor(rand() * 14), 110 + rand() * 80); i++; } }
    for (let i = 0, tries = 0; i < 55 && tries < 800; tries++) {   // farms: a house, its barns round a yard, trees
      const [x, z] = ring(300, 3800); if (!free(x, z, 120) || inFarBelt(x, z, 200)) continue;
      settle.push([x, z, 60]); const a = rand() * Math.PI;
      house(x, z, a); house(x + Math.cos(a) * 22, z + Math.sin(a) * 22, a + Math.PI / 2, 1.4); if (rand() < 0.7) house(x - Math.sin(a) * 20, z + Math.cos(a) * 20, a, 1.2);
      for (let k = 0; k < 7; k++) { const b = rand() * 6.28, r = 30 + rand() * 30; crowns3.push([x + Math.cos(b) * r, z + Math.sin(b) * r, 4 + rand() * 3]); }
      i++;
    }
    for (let i = 0; i < (MAP.id === 'verdun' ? 150 : 85); i++) {   // woods (the Meuse heights are wooded)
      const [cx, cz] = ring(350, 3800); if (!free(cx, cz, 60)) continue;
      const R = 70 + rand() * 220, n = Math.floor(R * R / 900);
      for (let k = 0; k < n; k++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * R, x = cx + Math.cos(a) * r * 1.3, z = cz + Math.sin(a) * r;
        if (!inFarBelt(x, z)) crowns3.push([x, z, 6 + rand() * 4]); else if (rand() < 0.5) stumps.push([x, z]); }
    }
    for (let i = 0; i < 190; i++) {   // hedgerow trees along the field edges
      const [x0, z0] = ring(300, 3600), a = rand() * Math.PI, n = 6 + Math.floor(rand() * 16), st = 12 + rand() * 10;
      for (let k = 0; k < n; k++) { const x = x0 + Math.cos(a) * k * st, z = z0 + Math.sin(a) * k * st; if (rand() < 0.75) (inFarBelt(x, z) ? rand() < 0.3 && stumps.push([x, z]) : crowns3.push([x, z, 4 + rand() * 3])); }
    }
    // the roads: from each village (and every third farm) in towards the edge of what is built, wandering, and
    // some of them lined with poplars, as the routes nationales were
    const B = [X0 + 40, X1 - 40, Z0 + 40, Z1 - 40];
    for (const [sx, sz, sr] of settle.filter((v, i) => v[2] > 200 || i % 3 === 0)) {
      const tx = THREE.MathUtils.clamp(sx, B[0], B[1]), tz = THREE.MathUtils.clamp(sz, B[2], B[3]);
      const pts = [[sx, sz]]; let x = sx, z = sz, h = Math.atan2(tz - sz, tx - sx);
      for (let k = 0; k < 60 && out(x, z) > 30; k++) {
        const want = Math.atan2(tz - z, tx - x); h += THREE.MathUtils.clamp(want - h + (rand() - 0.5) * 0.5, -0.3, 0.3);
        x += Math.cos(h) * 120; z += Math.sin(h) * 120;
        if (inFarBelt(x, z, 60)) break;   // (the road is lost in the shelled ground)
        pts.push([x, z]);
      }
      if (pts.length < 2) continue;
      const lined = !DRY && sr > 200 && rand() < 0.6;
      roads.push(pts);
      if (lined) for (let k = 0; k + 1 < pts.length; k++) for (let t = 0; t < 1; t += 0.12) for (const sd of [-1, 1]) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
        if (rand() < 0.85) poplars.push([ax + (bx - ax) * t + nx * 6 * sd, az + (bz - az) * t + nz * 6 * sd]);
      }
    }
    // (the farmland: a river in its valley behind the lines, as the Ancre and the Somme, its banks lined with
    // poplars and willows; on the flat map it is drawn flat)
    const river = [];
    if (MAP.flat) {
      for (let x = -12000; x <= 12000; x += 60) river.push([x, 6400 + 500 * Math.sin(x / 1700) + 200 * Math.sin(x / 530)]);
      for (let k = 0; k + 1 < river.length; k++) for (const sd of [-1, 1]) if (rand() < 0.7) {
        const [ax, az] = river[k], [bx, bz] = river[k + 1], t = rand(), L = Math.hypot(bx - ax, bz - az);
        poplars.push([ax + (bx - ax) * t - (bz - az) / L * 14 * sd, az + (bz - az) * t + (bx - ax) / L * 14 * sd]);
      }
    }
    const blob0 = new THREE.IcosahedronGeometry(1, 0); jitter(blob0, 0.15, 5);   // (20 faces: enough at a kilometre and more)
    if (MAP.valley) for (const L of [crowns3, stumps, poplars]) for (let i = L.length - 1; i >= 0; i--) if (MAP.valley.inWater(L[i][0], L[i][1], 10)) L.splice(i, 1);
    const inner = crowns3.filter(([x, z]) => out(x, z) < 1500), outer = crowns3.filter(([x, z]) => out(x, z) >= 1500);
    for (const [list, geo] of [[inner, blob], [outer, blob0]]) place(list, geo, ([x, z, r]) => {
      q.setFromAxisAngle(Y, rand() * 6.28); s.set(r, r * (0.8 + rand() * 0.3), r);
      p.set(x, GH(x, z) + r * 1.2, z);
      if (DRY) c.setHSL(0.16 + rand() * 0.05, 0.2, 0.04 + rand() * 0.02); else c.setHSL(0.22 + rand() * 0.05, 0.35, 0.035 + rand() * 0.02);
    });
    // the stumps of the woods in the belt: bare, splintered trunks, grey with the dust of the shelling
    if (stumps.length) place(stumps, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), ([x, z]) => {
      q.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.3, rand() * 6.28, (rand() - 0.5) * 0.3)); const hgt = rand() < 0.6 ? 1 + rand() * 3 : 4 + rand() * 7; s.set(0.7, hgt, 0.7);
      p.set(x, GH(x, z) - 0.2, z); c.setHSL(0.08, 0.1, 0.06 + rand() * 0.05);
    });
    if (poplars.length) place(poplars, blob0, ([x, z]) => {
      q.identity(); const hgt = 9 + rand() * 5; s.set(1.8, hgt, 1.8);
      p.set(x, GH(x, z) + hgt * 1.05, z); c.setHSL(0.24 + rand() * 0.04, 0.35, 0.03 + rand() * 0.02);
    });
    place(houses, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), ([x, z, a, w, h, d]) => {
      q.setFromAxisAngle(Y, a); s.set(w, h, d); p.set(x, GH(x, z) - 0.3, z);
      if (DRY) c.setHSL(0.1, 0.2, 0.3 + rand() * 0.08); else if (rand() < 0.5) c.setHSL(0.06, 0.3, 0.1 + rand() * 0.05); else c.setHSL(0.1, 0.1, 0.17 + rand() * 0.06);
    });
    if (!DRY) {
      const prism = new THREE.BufferGeometry();   // a pitched roof, ridge along x, 1 × 1 × 1
      prism.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, -0.5, 1, 0, -0.5, 0, 0.5, 0.5, 0, 0.5], 3));
      prism.setIndex([0, 3, 2, 0, 2, 1, 4, 5, 2, 4, 2, 3, 0, 4, 3, 1, 2, 5]);
      prism.computeVertexNormals();
      const roof = prism.toNonIndexed(); roof.computeVertexNormals();
      place(houses, roof, ([x, z, a, w, h, d]) => {
        q.setFromAxisAngle(Y, a); s.set(w * 1.04, 2.5 + d * 0.3, d * 1.1); p.set(x, GH(x, z) - 0.3 + h, z);
        if (rand() < 0.6) c.setHSL(0.03, 0.38, 0.075 + rand() * 0.03); else c.setHSL(0.6, 0.08, 0.06 + rand() * 0.02);
      });
    }
    // the roads, a ribbon on the ground
    {
      const pos = [], idx = [];
      for (const pts of roads) {
        const base = pos.length / 3;
        pts.forEach(([x, z], k) => {
          const [ax, az] = pts[Math.max(0, k - 1)], [bx, bz] = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * 3, nz = (bx - ax) / L * 3;
          pos.push(x + nx, GH(x + nx, z + nz) + 0.4, z + nz, x - nx, GH(x - nx, z - nz) + 0.4, z - nz);
          if (k) idx.push(base + 2 * k - 2, base + 2 * k - 1, base + 2 * k, base + 2 * k - 1, base + 2 * k + 1, base + 2 * k);
        });
      }
      if (MAP.flat) {   // (the river)
        const base = pos.length / 3;
        river.forEach(([x, z], k) => { pos.push(x, 0.15, z - 7, x, 0.15, z + 7); if (k) idx.push(base + 2 * k - 2, base + 2 * k - 1, base + 2 * k, base + 2 * k - 1, base + 2 * k + 1, base + 2 * k); });
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const nRoad = roads.reduce((n, r) => n + (r.length - 1) * 6, 0);
      g.addGroup(0, nRoad, 0); g.addGroup(nRoad, idx.length - nRoad, 1);
      const mk = (col, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra });
      const ribbon = new THREE.Mesh(g, [mk(DRY ? 0x8a7a5e : MAP.summer ? 0x6e6452 : 0x4e463a), mk(0x2c3538, { roughness: 0.35 })]);
      ribbon.renderOrder = -9; scene.add(ribbon);
    }
    // the church towers of the villages (the existing far ones, the same shape)
    place(spires, MAP.dry ? new THREE.CylinderGeometry(0.5, 0.6, 1, 10).translate(0, 0.5, 0) : new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), ([x, z]) => {
      q.identity(); if (MAP.dry) s.set(3, 18 + rand() * 6, 3); else s.set(6, 20 + rand() * 8, 6);
      p.set(x, GH(x, z), z); if (MAP.dry) c.setHSL(0.1, 0.2, 0.32); else c.setHSL(0.1, 0.1, 0.13);
    });

    // --- a landmark on each horizon, to be picked out from the guns (each ASSUMED, generic, not a real place)
    // (of a few hundred places within 5 km, the one seen from most of the guns, the crest and the edge of the map,
    // its top 8 m up; of those the highest)
    const seenFrom = (ox, oz, x, z, y) => { const y0 = GH(ox, oz) + 2; for (let t = 0.03; t < 0.97; t += 0.01) if (GH(ox + (x - ox) * t, oz + (z - oz) * t) > y0 + (y - y0) * t) return false; return true; };
    const seen = (x, z, y) => +seenFrom(0, 0, x, z, y) + +seenFrom(0, -500, x, z, y) + +seenFrom(THREE.MathUtils.clamp(x, -3000, 3000), THREE.MathUtils.clamp(z, -6500, 3400), x, z, y);
    const high = (a, b, side) => { let best = null; for (let k = 0; k < 500; k++) { const [x, z] = ring(a, b); if ((side && !side(x, z)) || Math.hypot(x, z) > 4800) continue; const y = GH(x, z), v = seen(x, z, y + 8) * 1000 + y; if (!best || v > best[3]) best = [x, z, y, v]; } return best; };
    const lm = new THREE.Group(), stone = (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 1, flatShading: true });
    const add = (geo, mat, x, y, z, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(0, ry, rz); lm.add(m); };
    if (MAP.id === 'plain') {
      // a town behind the lines with its basilica: a tall square tower, a dome and a figure on it
      const [tx, tz] = [-1600, 5600];
      const tw = stone(0x3a332c);
      add(new THREE.BoxGeometry(12, 52, 12).translate(0, 26, 0), tw, tx, 0, tz);
      add(new THREE.SphereGeometry(6.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), stone(0x2e3232), tx, 52, tz);
      add(new THREE.CylinderGeometry(0.8, 1.2, 8, 6).translate(0, 4, 0), stone(0x6a5a3a), tx, 58, tz);
      add(new THREE.BoxGeometry(22, 18, 48).translate(0, 9, 30), tw, tx, 0, tz);
      const tg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      for (let k = 0; k < 70; k++) { const a = rand() * 6.28, r = 50 + Math.sqrt(rand()) * 260, x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r * 0.7, w = 8 + rand() * 8, h = 7 + rand() * 6; const m = new THREE.Mesh(tg, stone(rand() < 0.5 ? 0x3a2620 : 0x3c3c3a)); m.scale.set(w, h, 7 + rand() * 5); m.position.set(x, 0, z); m.rotation.y = rand() * 3; lm.add(m); }
    } else if (MAP.id === 'downs') {
      // a windmill where it can be seen from the guns: a tarred tower, its cap and four sails
      const [x, z, y] = high(600, 3200);
      const tar = stone(0x262422);
      add(new THREE.CylinderGeometry(2.6, 4.2, 15, 10).translate(0, 7.5, 0), tar, x, y, z);
      add(new THREE.SphereGeometry(3, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), stone(0x3a3836), x, y + 15, z);
      const ry = Math.atan2(-x, -z);   // (the sails turned into the wind, here towards the guns, so they are seen)
      for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(1.8, 11, 0.4).translate(0, 5.5, 0), stone(0x5a564e), x + Math.sin(ry) * 3.4, y + 14.5, z + Math.cos(ry) * 3.4, ry, k * Math.PI / 2 + 0.4);
    } else if (MAP.id === 'verdun') {
      // another fort of the ring on the heights to the right: a low five-sided mound, its pale concrete front
      const [x, z, y] = high(1200, 3500, (x) => x > 2500);
      add(new THREE.CylinderGeometry(100, 140, 12, 5), stone(0x2f3524), x, y + 3, z, 0.3);   // (the grassed mound)
      add(new THREE.CylinderGeometry(30, 36, 5, 5), stone(0x4a4842), x, y + 10, z, 0.3);      // (the concrete of its barracks)
      for (const dx of [-22, 18]) add(new THREE.SphereGeometry(3.2, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), stone(0x262624), x + dx, y + 9, z + 10);   // (turrets)
    } else if (MAP.id === 'hills') {
      // a white-domed tomb on a hilltop, with a tree by it
      const [x, z, y] = high(1200, 3600);
      const wh = stone(0xa8a090);
      add(new THREE.BoxGeometry(10, 7, 10).translate(0, 3, 0), wh, x, y - 0.3, z);
      add(new THREE.SphereGeometry(5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), wh, x, y + 6.7, z);
    }
    lm.name = 'landmark'; scene.add(lm);
  }

  // --- haystacks: ricks of hay ---
  // A round rick, built up by hand: a tall body widening a little to the eaves (so that the rain drips clear
  // of it), then a pitched top thatched against the rain, with a knob at the peak; never quite true. The
  // thatch is greyer than the hay. In July the new ricks of the hay harvest are a fresh, greenish gold; in
  // April last year's are weathered grey-brown, and many have been cut into through the winter for fodder,
  // a slice taken down from top to bottom with the hay knife, the cut face the browner, close-packed hay
  // inside (colours and proportions ASSUMED).
  // (none in dry country, where the straw is heaped by the threshing floors)
  // (the farm's own ricks are long gone: it stands a few hundred yards behind the front line, src/village.js)
  const rickGeo = (cut) => {
    const prof = [[1.9, -0.2], [2.0, 0.5], [2.12, 1.5], [2.26, 2.5], [2.34, 3.05], [2.6, 3.15], [2.45, 3.35], [1.8, 3.95], [1.0, 4.5], [0.35, 4.92], [0.16, 5.1], [0.0, 5.15]];
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20);
    const P = g.attributes.position, cl = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.045 * Math.sin(a * 3 + y * 1.3) + 0.03 * Math.sin(a * 7 + 1.7);
      x *= k; z *= k; y *= 1 + 0.03 * Math.sin(a * 2);
      const thatch = THREE.MathUtils.smoothstep(y, 3.0, 3.3);
      let v = (1 - thatch * 0.32) * (0.9 + 0.1 * Math.sin(a * 11 + y * 4)), r = v, gg = v * (1 - thatch * 0.06), bb = v * (1 - thatch * 0.1);
      // the cut: everything beyond a vertical plane taken away, the face left a little stepped where the
      // knife went down in stages
      if (cut) {
        const cx = cut - (y > 3.1 ? 0.2 : y > 1.6 ? 0.08 : 0);   // (the top cut back furthest: begun there)
        if (x > cx) { x = cx; const f = (0.8 + 0.2 * Math.sin(z * 5 + y * 3)) * (0.9 + 0.1 * Math.sin(y * 9)); r = 1.75 * f; gg = 1.2 * f; bb = 0.45 * f; }
      }
      P.setXYZ(i, x, y, z);
      cl.set([r, gg, bb], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    g.computeVertexNormals();
    return g;
  };
  const stackMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true, map: rickTexture() });
  // (in April, about two in five cut into: ASSUMED)
  const cutOne = stacks.map(() => !MAP.summer && rand() < 0.4);
  for (const cut of [false, true]) {
    const mine = stacks.filter((_, i) => cutOne[i] === cut);
    if (!mine.length) continue;
    const stackMesh = new THREE.InstancedMesh(rickGeo(cut ? 0.55 : 0), stackMat, mine.length);
    mine.forEach((h, i) => {
      q.setFromAxisAngle(Y, rand() * 6.28);
      s.setScalar(h.s * 0.85);
      p.set(h.x, GH(h.x, h.z), h.z);
      stackMesh.setMatrixAt(i, m4.compose(p, q, s));
      if (MAP.dry) c.setRGB(0.24, 0.2, 0.13);
      else if (MAP.summer) c.setRGB(0.15, 0.135, 0.065).multiplyScalar(0.85 + rand() * 0.3);
      else c.setRGB(0.09, 0.078, 0.058).multiplyScalar(0.85 + rand() * 0.3);
      stackMesh.setColorAt(i, c);
    });
    stackMesh.castShadow = true;
    addChunked(scene, stackMesh);
  }

  // --- buildings: one merged, vertex-coloured mesh ---
  const B = new Batch();
  // (the village itself is built in src/village.js; so is the farm behind our line, with its houses)
  // The telegraph line along the main road: the civil line of before the war, coming up from the rear to the
  // road-head. Far back the poles stand and the wires are up; forward, within reach of the enemy's field guns,
  // it is wrecked by two years of shelling and machine-gun fire (the army's own lines were buried or run on
  // its own poles, and kept clear of roads: NIOTW p. 55). Each pole standing, leaning, snapped with its top
  // lying by it, or a splintered stump; the wires sagging between poles still standing, and where one is
  // down, trailing to the ground and lying in loops along the verge. How many of each, by how near the front
  // the stretch is (src/front.js, shelledBehind), is ASSUMED.
  const wire = [];
  {
    const r = mulberry(1914), POLE = col(0.07, 0.055, 0.04), SPLINT = col(0.15, 0.12, 0.085);
    const poles = [];
    const sites = [];
    alongRoad(mainRoad.pts, () => 55, (x0, z0, tx, tz) => sites.push({ x: x0 - tz * 7, z: z0 + tx * 7, nx: -tz, nz: tx }));
    for (const { x, z, nx, nz } of sites) {
      if (nearRoad(x, z) < 0.5) continue;   // (where another road comes in)
      const back = z - zBritish(x), wreck = Math.min(1, shelledBehind(x, z) * 1.4 + 0.15 * (1 - Math.min(1, Math.max(0, (back - 1000) / 900))));
      const g = GH(x, z), u = r(), pUp = 0.95 - 0.91 * wreck, pLean = pUp + 0.03 + 0.22 * wreck;
      const state = u < pUp ? 'up' : u < pLean ? 'lean' : u < pLean + (1 - pLean) * 0.55 ? 'snapped' : 'stump';
      const lean = state === 'lean' ? 0.18 + r() * 0.45 : (r() - 0.5) * 0.05, dir = r() * Math.PI * 2;
      const h = state === 'snapped' ? 1.2 + r() * 2.6 : state === 'stump' ? 0.3 + r() * 0.7 : 7.5;
      const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(dir) * lean, 0, Math.cos(dir) * lean));
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(tilt);
      const armYaw = Math.atan2(nx, nz);   // (the crossarm across the line)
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
      if (state === 'up' || state === 'lean') B.add(new THREE.BoxGeometry(0.12, 0.12, 1.6).rotateY(armYaw).applyQuaternion(tilt), top.clone().addScaledVector(up, -0.5), 0, POLE);
      poles.push({ x, z, g, nx, nz, wreck, state, top: top.clone().addScaledVector(up, -0.45) });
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
      if (Math.hypot(Bp.x - A.x, Bp.z - A.z) > 80) continue;   // (a gap where a road came in)
      for (const [o, k] of [[-0.65, 0], [-0.35, 1], [0.35, 2], [0.65, 3]]) {
        const aUp = A.state === 'up' || A.state === 'lean', bUp = Bp.state === 'up' || Bp.state === 'lean';
        const ax = A.x + A.nx * o, az = A.z + A.nz * o, bx = Bp.x + Bp.nx * o, bz = Bp.z + Bp.nz * o;
        const a = aUp ? A.top.clone().add(new THREE.Vector3(A.nx * o, 0, A.nz * o)) : new THREE.Vector3(ax, GH(ax, az) + 0.05, az);
        const b = bUp ? Bp.top.clone().add(new THREE.Vector3(Bp.nx * o, 0, Bp.nz * o)) : new THREE.Vector3(bx, GH(bx, bz) + 0.05, bz);
        if (aUp && bUp && r() < 0.6 + 0.4 * (1 - Math.max(A.wreck, Bp.wreck))) {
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
  scene.add(new THREE.LineSegments(wireGeo, dimmed(new THREE.LineBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.55 }))));

  // (a tree's foliage as the square of its size; a poplar's crown is narrow but its leaves are loud; a hedge
  // bush a little. The weights are ASSUMED, for the balance of the sound.)
  for (const t of trees) addFol(t.x, GH(t.x, t.z) + (t.kind === 1 ? 11 : 10) * t.s, t.z, t.s * t.s, MAP.dry ? 2 : t.kind === 1 ? 1 : 0);
  for (const b of bushes) addFol(b.x, GH(b.x, b.z) + 1, b.z, 0.07 * b.s * (1 - 0.7 * (b.dead || 0)), MAP.dry ? 2 : 0);
  for (const c of fol.values()) { c.x /= c.w; c.y /= c.w; c.z /= c.w; }
  // The foliage the wind is heard in round (x, z): the three loudest squares within r (by their weight over
  // the square of their distance), each { x, y, z, w, kind weights }; how much more stands round about
  // within 40 m (wood: 0 in the open, about 1 inside a wood), for the sound of a wood all round you; and how
  // much stands within about 250 m (far: 0 on a bare plain, about 1 among copses and hedgerow trees), for
  // the soft rush of the wind over the country round about. Worked out again only when (x, z) has moved 2 m.
  const near = { x: 1e9, z: 1e9, top: [], wood: 0, far: 0 };
  const foliageNear = (x, z, r = 80) => {
    if (Math.hypot(x - near.x, z - near.z) < 2) return near;
    near.x = x; near.z = z;
    const R = 250, n = Math.ceil(R / FOL), i0 = Math.floor(x / FOL), j0 = Math.floor(z / FOL), all = [];
    near.far = 0;
    for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) {
      const c = fol.get(i * 4096 + j);
      if (!c) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < R) near.far += c.w / (1 + (d / 80) ** 2);
      if (d < r) all.push({ c, d, loud: c.w / (d * d + 36) });
    }
    near.far = Math.min(1.5, near.far / 25);
    all.sort((a, b) => b.loud - a.loud);
    near.top = all.slice(0, 3).map((o) => o.c);
    near.wood = 0;
    for (const o of all.slice(3)) if (o.d < 40) near.wood += o.c.w / (1 + (o.d / 20) ** 2);
    near.wood = Math.min(1.5, near.wood / 6);
    return near;
  };

  return {
    counts: { bushes: bushes.length, trees: trees.length, stacks: stacks.length },
    foliageNear,
    // (each frame: the trees near the camera put in leaf, and the far ones coarser)
    update(cam) { if (leafyTrees) leafyTrees(cam); farLod(cam); },
  };
}

// Split an instanced mesh into map tiles, each with its own bounds, so the tiles out of view are skipped.
const TILE = 1400;
// (returns where each instance went: for instance i, [the tile's mesh, its index there])
function addChunked(scene, im) {
  const tiles = new Map(), where = new Array(im.count);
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
      where[i] = [t, j];
    });
    t.castShadow = im.castShadow; t.receiveShadow = im.receiveShadow;
    if (im.customDepthMaterial) t.customDepthMaterial = im.customDepthMaterial;
    t.computeBoundingSphere();
    scene.add(t);
  }
  return where;
}

// Leaves are not glazed: the sheen of the sky off cards seen edge-on (at the edges of a crown, where their
// normals face away) made pale crescents round the trees. Most of it taken off.
function dimSheen(mat) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, r) => {
    prev.call(mat, shader, r);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectSpecular *= 0.2; reflectedLight.directSpecular *= 0.5;`);
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) : '') + '|dim';
  return mat;
}

// Foliage, not a smooth ball: the crown's surface mottled light and dark in clumps a metre or two across
// (a noise in the crown's own space, different in each tree), and darker underneath and inside, where the
// light does not reach. Added to whatever the material already does (the sway: src/wind.js).
// opts (for the hedges): world, the clumps laid out in the world, not stretched with a long, scaled shape;
// bump (m), the clumps standing out so that the light catches them; ao, the share of the sky's light that
// reaches a surface inside a mass of leaves, which shades itself as a smooth shape does not.
function foliageShade(mat, opts = {}) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, r) => {
    prev.call(mat, shader, r);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFol; varying float vFolY;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFolY = position.y;
        #if defined(USE_INSTANCING) && ${opts.world ? 1 : 0}
          vFol = (instanceMatrix * vec4(position, 1.0)).xyz * 1.6;
        #elif defined(USE_INSTANCING)
          vFol = position * 2.6 + instanceMatrix[3].xyz * 0.37;
        #else
          vFol = position * 2.6;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vFol; varying float vFolY;
        float folH(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float folN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(folH(i), folH(i + vec3(1, 0, 0)), f.x), mix(folH(i + vec3(0, 1, 0)), folH(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(folH(i + vec3(0, 0, 1)), folH(i + vec3(1, 0, 1)), f.x), mix(folH(i + vec3(0, 1, 1)), folH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float n = folN(vFol) * 0.65 + folN(vFol * 2.7 + 3.1) * 0.35;
          diffuseColor.rgb *= 0.62 + 0.8 * smoothstep(0.25, 0.8, n);
          diffuseColor.rgb *= mix(0.55, 1.08, smoothstep(-0.8, 0.6, vFolY));
        }`);
    if (opts.bump) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float hb = (folN(vFol) * 0.65 + folN(vFol * 2.7 + 3.1) * 0.35) * ${opts.bump.toFixed(3)};
          vec2 dH = vec2(dFdx(hb), dFdy(hb));
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2));
        }`);
    if (opts.ao) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= ${opts.ao.toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) : '') + '|foliage' + JSON.stringify(opts);
  return mat;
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

// The rick's texture, wrapped round it (the lathe's v runs from the foot, at the bottom of the canvas, to the
// peak): up the sides, hay raked down so that its strands hang and shed the rain; then the thatch's edge
// at the eaves, ragged; then the thatch, straw combed down the slope in courses, held by ropes running
// round it. Shades of a light grey, coloured by each rick. Seamless round the rick.
function rickTexture() {
  const W = 256, Hh = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d'), r = mulberry(5151);
  const eaveTop = Hh * 0.45, eaveBot = Hh * 0.64;   // (canvas rows: the thatch above, the hay below)
  const stroke = (x0, y0, x1, y1, col, w) => {
    g.strokeStyle = col; g.lineWidth = w;
    for (const dx of [-W, 0, W]) { g.beginPath(); g.moveTo(x0 + dx, y0); g.lineTo(x1 + dx, y1); g.stroke(); }
  };
  // the hay
  g.fillStyle = 'rgb(176,168,150)'; g.fillRect(0, eaveBot - 4, W, Hh - eaveBot + 4);
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = eaveBot + r() * (Hh - eaveBot), L = 6 + r() * 14, a = Math.PI / 2 + (r() - 0.5) * 0.9, k = 120 + r() * 125;
    stroke(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, `rgba(${k | 0},${k * 0.95 | 0},${k * 0.82 | 0},0.7)`, 0.6 + r() * 0.9);
  }
  // the thatch
  g.fillStyle = 'rgb(186,180,166)'; g.fillRect(0, 0, W, eaveTop + 6);
  for (let i = 0; i < 3400; i++) {
    const x = r() * W, y = r() * eaveTop, L = 10 + r() * 22, a = Math.PI / 2 + (r() - 0.5) * 0.16, k = 140 + r() * 110;
    stroke(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, `rgba(${k | 0},${k * 0.97 | 0},${k * 0.88 | 0},0.65)`, 0.5 + r() * 0.8);
  }
  for (let y = 18; y < eaveTop - 10; y += 26 + r() * 10) {   // the courses' lower edges, a little shadow under each
    g.fillStyle = 'rgba(40,36,28,0.22)'; g.fillRect(0, y, W, 3);
  }
  for (let y = 40; y < eaveTop - 20; y += 70 + r() * 20) {   // the ropes
    for (let x = 0; x < W; x += 2) { const yy = y + Math.sin(x / W * Math.PI * 6) * 1.5; g.fillStyle = 'rgba(70,62,48,0.8)'; g.fillRect(x, yy, 2, 2); }
  }
  // the eaves: the thatch's ends, ragged, a shadow under them
  g.fillStyle = 'rgb(150,144,130)'; g.fillRect(0, eaveTop, W, eaveBot - eaveTop);
  for (let i = 0; i < 1400; i++) {
    const x = r() * W, y = eaveTop + r() * (eaveBot - eaveTop) * 0.9, L = 6 + r() * 16, k = 110 + r() * 110;
    stroke(x, y, x + (r() - 0.5) * 3, y + L, `rgba(${k | 0},${k * 0.96 | 0},${k * 0.86 | 0},0.7)`, 0.6 + r() * 0.8);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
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

// Mist in the low ground at dawn (radiation mist): on a still, clear night the ground loses its heat to the
// sky, the air on it cools, slides downhill and pools in the river valley, the ravines and the hollows, and
// there it cools below its dew point and mists over. By dawn the low ground lies under a white sheet, thick
// at the bottom and thinning upwards to a fairly sharp top, the ridges and the guns on the higher ground
// standing out of it; the observers above could not see the fall of shot in it. It thins and lifts as the
// sun climbs and warms the ground, and is gone by the middle of the morning. Wind stirs it thinner; on a
// cloudy night it hardly forms; it is thicker in autumn than in high summer. (docs/verdun-notes.md, "Mist in
// the low ground"; the figures here ASSUMED.)
//
// Drawn as a fog relative to the ground under it, not as sprites: a texture holds, for each 25 m of the
// map, the floor the mist lies on (the height of the stream bed or hollow the ground there drains to) and
// how deep it may lie there (from how deep the valley is); src/sky.js adds its optical depth to the
// weather's layer, in the shader and (the same numbers) in JS for the observers' lines of sight.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H, GRID } from './ground.js';
import { sstep } from './util.js';

const C = 25, X0 = -7000, Z0 = -11000, NX = 561, NZ = 801, N = NX * NZ;
const FLOOR = new Float32Array(N), CAP = new Float32Array(N);

// ---------------- the low ground, baked once ----------------
// The floor: each cell drains to its lowest neighbour (on the ground smoothed over ~75 m, so the small
// bumps of the floors do not trap it) until it reaches a stream bed (25 ha or more drains through it) or a
// hollow with no way out; the floor is that bed's or hollow's height. How deep the mist may lie: half the
// depth of the valley round it (its floor below the valley's rim, below), less 10 m, so the shallow troughs
// and swells of the plateau hold none and the ravines and the valley tens of metres; at most 60 m (ASSUMED).
// The flat map: a sheet 3 m deep everywhere.
(function bake() {
  if (MAP.flat) { CAP.fill(3); return; }
  // heights: the close-in grid where there is one (fast), beyond it the coarse ground (200 m), as drawn
  const CS = 200, CX = Math.ceil((NX - 1) * C / CS) + 1, CZ = Math.ceil((NZ - 1) * C / CS) + 1, coarse = new Float32Array(CX * CZ);
  for (let j = 0; j < CZ; j++) for (let i = 0; i < CX; i++) coarse[j * CX + i] = H(X0 + i * CS, Z0 + j * CS);
  const h = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * C, z = Z0 + j * C;
    if (x > GRID.x0 && x < GRID.x1 && z > GRID.z0 && z < GRID.z1) { h[j * NX + i] = H(x, z); continue; }
    const gx = i * C / CS, gz = j * C / CS, a = Math.min(Math.floor(gx), CX - 2), b = Math.min(Math.floor(gz), CZ - 2), fx = gx - a, fz = gz - b, k = b * CX + a;
    h[j * NX + i] = (coarse[k] * (1 - fx) + coarse[k + 1] * fx) * (1 - fz) + (coarse[k + CX] * (1 - fx) + coarse[k + CX + 1] * fx) * fz;
  }
  const blur = (src, passes) => {
    let a = src.slice(), t = new Float32Array(N);
    for (let p = 0; p < passes; p++) {
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; t[k] = (a[k - (i > 0)] + a[k] + a[k + (i < NX - 1)]) / 3; }
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; a[k] = (t[k - (j > 0) * NX] + t[k] + t[k + (j < NZ - 1) * NX]) / 3; }
    }
    return a;
  };
  // (with the slightest tilt, 2 cm a cell, so that dead-level ground, the batteries' levelled places, drains
  // somewhere instead of standing as a hollow)
  const hs = blur(h, 3);
  for (let k = 0; k < N; k++) hs[k] += 2e-4 * ((k % NX) + 0.7 * Math.floor(k / NX));
  // where each cell drains (−1: nowhere lower, a hollow or the edge), and how much drains through it
  const down = new Int32Array(N).fill(-1), indeg = new Int32Array(N), acc = new Float32Array(N).fill(1);
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const k = j * NX + i;
    let best = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const n = k + dj * NX + di, s = (hs[k] - hs[n]) / (di && dj ? 1.4142 : 1);
      if (s > best) { best = s; down[k] = n; }
    }
    if (down[k] >= 0) indeg[down[k]]++;
  }
  const q = new Int32Array(N);
  let qn = 0;
  for (let k = 0; k < N; k++) if (!indeg[k]) q[qn++] = k;
  for (let qi = 0; qi < qn; qi++) { const k = q[qi], d = down[k]; if (d >= 0) { acc[d] += acc[k]; if (!--indeg[d]) q[qn++] = d; } }
  const BED = 250000 / (C * C);
  FLOOR.fill(NaN);
  for (let k = 0; k < N; k++) {
    let n = 0, c = k;
    while (Number.isNaN(FLOOR[c]) && down[c] >= 0 && acc[c] < BED) { q[n++] = c; c = down[c]; }
    if (Number.isNaN(FLOOR[c])) FLOOR[c] = hs[c];
    while (n) FLOOR[q[--n]] = FLOOR[c];
  }
  // the rim of the valley round each point: looking both ways along each of four lines through it (across
  // and along, and the two diagonals) out to 1.2 km, the lower of the two highest points either way; the
  // rim is the highest of those four (across the valley, its lower side). On a 100 m lattice.
  const S = 4, MX = Math.ceil(NX / S), MZ = Math.ceil(NZ / S), R = 12, m0 = new Float32Array(MX * MZ), rim = new Float32Array(MX * MZ);
  for (let j = 0; j < MZ; j++) for (let i = 0; i < MX; i++) m0[j * MX + i] = hs[Math.min(j * S, NZ - 1) * NX + Math.min(i * S, NX - 1)];
  for (let j = 0; j < MZ; j++) for (let i = 0; i < MX; i++) {
    let best = m0[j * MX + i];
    for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      let a = -1e9, b = -1e9;
      for (let r = 1; r <= R; r++) {
        const ia = i + di * r, ja = j + dj * r, ib = i - di * r, jb = j - dj * r;
        if (ia >= 0 && ia < MX && ja >= 0 && ja < MZ) a = Math.max(a, m0[ja * MX + ia]);
        if (ib >= 0 && ib < MX && jb >= 0 && jb < MZ) b = Math.max(b, m0[jb * MX + ib]);
      }
      best = Math.max(best, Math.min(a, b));
    }
    rim[j * MX + i] = best;
  }
  const F = blur(FLOOR, 2);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, gx = Math.min(i / S, MX - 1.001), gz = Math.min(j / S, MZ - 1.001), a = Math.floor(gx), b = Math.floor(gz), fx = gx - a, fz = gz - b, m = b * MX + a;
    const top = (rim[m] * (1 - fx) + rim[m + 1] * fx) * (1 - fz) + (rim[m + MX] * (1 - fx) + rim[m + MX + 1] * fx) * fz;
    FLOOR[k] = Math.min(F[k], h[k]);
    // (none in the last kilometre of the texture, so nothing is smeared out beyond it)
    const edge = sstep(0, 40, Math.min(i, j, NX - 1 - i, NZ - 1 - j));
    CAP[k] = Math.min(60, Math.max(0, 0.5 * (top - FLOOR[k] - 10))) * edge;
  }
  CAP.set(blur(CAP, 2));
})();

// ---------------- uniforms and shader ----------------
// fxVal: the texture (floor, how deep it may lie); fxValA: where it lies (x0, z0, 1 / width, 1 / depth);
// fxValB: its density at the bottom (per m), how much of its full depth it fills, how far it has lifted off
// the ground, how patchy it is; fxValC: how far its patches have drifted on the wind (x, z), its highest top
const tex = new THREE.DataTexture(new Uint16Array(N * 2), NX, NZ, THREE.RGFormat, THREE.HalfFloatType);
for (let k = 0; k < N; k++) { tex.image.data[2 * k] = THREE.DataUtils.toHalfFloat(FLOOR[k]); tex.image.data[2 * k + 1] = THREE.DataUtils.toHalfFloat(CAP[k]); }
tex.magFilter = tex.minFilter = THREE.LinearFilter;
tex.needsUpdate = true;
export const LOW = { a: new Float32Array([X0 - C / 2, Z0 - C / 2, 1 / (NX * C), 1 / (NZ * C)]), b: new Float32Array(4), c: new Float32Array(4) };
// (fxValC.z: the highest its top can reach anywhere; a line of sight from above that to above it misses it)
LOW.c[2] = -1e4;
for (let k = 0; k < N; k++) if (CAP[k] > 0.1) LOW.c[2] = Math.max(LOW.c[2], FLOOR[k] + CAP[k] * 1.45 + 1);
export const LOW_UNIFORMS = { fxVal: { value: tex }, fxValA: { value: LOW.a }, fxValB: { value: LOW.b }, fxValC: { value: LOW.c } };

// The density with height, u = 0 at the floor, 1 at the top: a step of 35% kept nearly to the top, so the
// top is fairly sharp, and 65% falling off evenly from the bottom (thick below, thinner above); less the
// lift, the bottom clearing as the ground warms (fxValB.z). As a sum of ramps its integral is exact for u
// running linearly along a stretch of the line of sight, and is taken over four stretches between five
// points on it, each point's u from the floor and depth under it (and a mist only a few metres deep thinner).
export const LOW_GLSL = /* glsl */`
  uniform sampler2D fxVal; uniform vec4 fxValA; uniform vec4 fxValB; uniform vec4 fxValC;
  vec2 fxValU(vec3 p) {
    vec2 fd = texture2D(fxVal, (p.xz - fxValA.xy) * fxValA.zw).rg;
    float d = fd.g * fxValB.y;
    return vec2(clamp(1.0 - (fd.r + d - p.y) / max(d, 2.0), -0.5, 3.0), clamp(d / 5.0, 0.0, 1.0));
  }
  float fxValS(float x) { float c = clamp(x, 0.0, 1.0); return 0.5 * c * c + max(x - 1.0, 0.0); }
  float fxValI(float u) { return -(0.042 * fxValS((1.0 - u) / 0.12) + 0.65 * fxValS(1.0 - u) - fxValB.z * 0.5 * fxValS(2.0 * (0.5 - u))); }
  float fxValG(float u) { return 0.35 * clamp((1.0 - u) / 0.12, 0.0, 1.0) + 0.65 * clamp(1.0 - u, 0.0, 1.0) - fxValB.z * clamp(2.0 * (0.5 - u), 0.0, 1.0); }
  float fxValSeg(vec2 a, vec2 b) { return 0.5 * (a.y + b.y) * (abs(b.x - a.x) < 1e-3 ? fxValG(0.5 * (a.x + b.x)) : (fxValI(b.x) - fxValI(a.x)) / (b.x - a.x)); }
  float fxValP(vec2 xz) {
    vec2 q = (xz - fxValC.xy) / 260.0;
    return 1.0 + fxValB.w * (1.8 * smoothstep(0.2, 0.8, 0.6 * fxNoise(q) + 0.4 * fxNoise(q * 2.3 + 7.1)) - 0.9);
  }
  float fxValTau(vec3 w) {
    if (fxValB.x <= 0.0 || min(cameraPosition.y, w.y) > fxValC.z) return 0.0;
    vec3 r = w - cameraPosition;
    vec2 u0 = fxValU(cameraPosition), u1 = fxValU(cameraPosition + r * 0.3), u2 = fxValU(cameraPosition + r * 0.6), u3 = fxValU(cameraPosition + r * 0.85), u4 = fxValU(w);
    float nearT = 0.3 * (fxValSeg(u0, u1) + fxValSeg(u1, u2)), farT = 0.25 * fxValSeg(u2, u3) + 0.15 * fxValSeg(u3, u4);
    return fxValB.x * length(r) * max(0.0, (nearT + farT) * fxValP(cameraPosition.xz + r.xz * mix(0.3, 0.8, farT / max(nearT + farT, 1e-6))));
  }`;

// ---------------- the same in JS ----------------
const sat = (x) => Math.min(1, Math.max(0, x));
const S1 = (x) => { const c = sat(x); return 0.5 * c * c + Math.max(x - 1, 0); };
const I = (u) => -(0.042 * S1((1 - u) / 0.12) + 0.65 * S1(1 - u) - LOW.b[2] * 0.5 * S1(2 * (0.5 - u)));
const G = (u) => 0.35 * sat((1 - u) / 0.12) + 0.65 * sat(1 - u) - LOW.b[2] * sat(2 * (0.5 - u));
const seg = ([a, wa], [b, wb]) => 0.5 * (wa + wb) * (Math.abs(b - a) < 1e-3 ? G(0.5 * (a + b)) : (I(b) - I(a)) / (b - a));
// the floor and depth under (x, z), as the texture gives them
const at = (x, z) => {
  const gx = Math.min(Math.max((x - X0) / C, 0), NX - 1.001), gz = Math.min(Math.max((z - Z0) / C, 0), NZ - 1.001);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * NX + i;
  const L = (A) => (A[k] * (1 - fx) + A[k + 1] * fx) * (1 - fz) + (A[k + NX] * (1 - fx) + A[k + NX + 1] * fx) * fz;
  return [L(FLOOR), L(CAP)];
};
const U = (x, y, z) => { const [f, c] = at(x, z), d = c * LOW.b[1]; return [Math.min(3, Math.max(-0.5, 1 - (f + d - y) / Math.max(d, 2))), sat(d / 5)]; };
// value noise as src/sky.js has it (passed in, to keep the one copy)
let noise = () => 0.5;
export const setLowNoise = (f) => { noise = f; };
const P = (x, z) => {
  const qx = (x - LOW.c[0]) / 260, qz = (z - LOW.c[1]) / 260, n = 0.6 * noise(qx, qz) + 0.4 * noise(qx * 2.3 + 7.1, qz * 2.3 + 7.1);
  return 1 + LOW.b[3] * (1.8 * sstep(0.2, 0.8, n) - 0.9);
};
export function lowMistTau(a, b) {
  if (LOW.b[0] <= 0 || Math.min(a.y, b.y) > LOW.c[2]) return 0;
  const p = (t) => U(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  const u0 = p(0), u1 = p(0.3), u2 = p(0.6), u3 = p(0.85), u4 = p(1);
  const nearT = 0.3 * (seg(u0, u1) + seg(u1, u2)), farT = 0.25 * seg(u2, u3) + 0.15 * seg(u3, u4);
  const t = 0.3 + 0.5 * farT / Math.max(nearT + farT, 1e-6);   // (its patches, where most of it lies along the line)
  return LOW.b[0] * a.distanceTo(b) * Math.max(0, (nearT + farT) * P(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t));
}
// how much of it lies over the point p, straight up (for the sky veiled when you stand in it)
export function lowMistUp(p) {
  if (LOW.b[0] <= 0) return 0;
  const [u, w] = U(p.x, p.y, p.z), d = Math.max(at(p.x, p.z)[1] * LOW.b[1], 2);
  return LOW.b[0] * d * w * (I(3) - I(u)) * P(p.x, p.z);
}

// ---------------- how much of it there is ----------------
// For the sun's height (elev, degrees; az, to tell the morning from the evening), the weather, the wind near
// the ground (m/s), the air's temperature (°F) and the map's month. Returns 0–1, and sets LOW.b.
//   · the night's sky: clear nights make it, cloud stops the ground cooling (overcast a little, rain and
//     snow less); the Mist weather is the morning it lay thickest, and it is slow to clear all day
//   · the season: the long, damp nights of autumn most, high summer least; dry country little
//   · the wind (the reported wind, of which `wind`, near the ground, is 0.4: src/wind.js): still air lets it
//     settle; from about 2 m/s (4–5 mph) it is stirred thinner, by 6½ m/s (15 mph) it is gone
//   · forming from dusk, thickest about sunrise, thinning and lifting as the sun climbs from 5° up, gone with
//     the sun some 26–36° up (later the thicker it was) — about 9 o'clock on a summer morning at Verdun
//   · a warm air, less of it
const NIGHT = { clear: 1, fair: 0.8, overcast: 0.25, rain: 0.3, snow: 0.15, mist: 1.6 };
const SEASON = [0.85, 0.8, 0.7, 0.6, 0.5, 0.45, 0.45, 0.55, 0.8, 1, 1, 0.9];
// (the sun's height at noon on the map's date: in late autumn it never climbs as high as it clears the mist
// at in summer, so there the mist is taken to be gone by the time it is most of the way to noon's height)
const NOON = (() => { const d = MAP.date || { month: 8, day: 1, lat: 50 }, N = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][d.month - 1] + d.day;
  return 90 - d.lat + 23.44 * Math.sin((2 * Math.PI / 365) * (284 + N)); })();
export function lowMistNow({ elev, az, weather, wind, tempF }) {
  const pot = (NIGHT[weather] ?? 0.5) * SEASON[(MAP.date?.month ?? 8) - 1] * (MAP.dry ? 0.35 : 1);
  const still = 1 - sstep(2, 6.5, wind / 0.4);
  const warm = sat((80 - tempF) / 20);
  const morning = az < 180;
  const form = morning ? 1 : sstep(-1, -12, elev);
  let burn = morning ? sstep(5, Math.min(26 + 10 * Math.min(pot, 1), 0.85 * NOON), elev) : elev > -1 ? 1 : 0;
  if (weather === 'mist') burn *= 0.6;
  const s = Math.min(1.3, pot * still * warm * form * (1 + 0.15 * sstep(-3, 1, elev) * (1 - burn)));
  const left = s * (1 - burn);
  LOW.b[0] = left > 0.01 ? 0.03 * Math.pow(left, 1.3) : 0;
  LOW.b[1] = 0.55 + 0.45 * Math.min(s, 1) + 0.45 * burn;
  LOW.b[2] = 0.6 * burn;
  LOW.b[3] = 0.3 + 0.5 * burn + 0.3 * (1 - still);
  return left;
}
// its patches drift on the wind (m/s, x and z), at about the wind's speed near the ground
export function lowMistDrift(wx, wz, dt) { LOW.c[0] += wx * 0.6 * dt; LOW.c[1] += wz * 0.6 * dt; }
export const lowMistAt = at;

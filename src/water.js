// Standing water: the puddles in the mud, the pools in the old shell holes, the water in the holes by the
// plank road and the village pond. Its surface moves:
//   · in the wind, ripples run downwind, a few centimetres long, and the gusts sweep darker patches of them
//     across it (cat's paws), more of them and steeper as the wind gets up;
//   · in rain, every drop that lands sends out a ring, a little train of two or three ripples spreading at
//     about a hand's breadth a second and dying away, with a fleck of splash where it fell;
//   · when a gun fires or a shell bursts near by, the blast reaches the water at the speed of sound and
//     whips it into a shiver of tiny ripples running away from it, and the jolt sets it slopping in longer
//     waves for a few seconds after.
// None of this is a simulation of the water: it is the surface's slope, worked out at each point on the
// screen from the waves that would be there, and the light reflected off it (src/environment.js for the
// ground's puddles; waterMaterial, below, for the rest).
//
// The ripples travel as water waves do: a wave k (2π / its length) runs at √(g/k + σk/ρ), gravity
// holding the longer waves and the water's surface tension the shorter (a capillary wave). Nothing runs
// slower than about 23 cm/s, which a wave about 1.7 cm long does; shorter ones run faster again. (The
// standard result for capillary-gravity waves; see docs/water-notes.md.)
import * as THREE from 'three';
import { FX } from './sky.js';
import { windUniforms } from './wind.js';

const SLOTS = 8;
// the blasts the water is feeling: x, z, when (s, the weather's clock: FX.wx[2]), how strong
// (1: an 18-pounder's muzzle blast 10 m off)
const blasts = Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, -1e9, 0));
export const WATER_UNIFORMS = {
  uWaterBlast: { value: blasts },
  uWaterRain: { value: 0 },   // how hard it is raining on the water (0 to 1)
};
const listener = new THREE.Vector3();

// each frame: how hard it is raining (0 in dry weather and in snow), and where the camera is
export function updateWater(rain, cameraPos) {
  WATER_UNIFORMS.uWaterRain.value = rain;
  listener.copy(cameraPos);
}

// A blast at pos, of strength s. The water has room for eight at once: a new one takes the place of
// whichever is felt least where you are now (the oldest, or the furthest off), and one too far off to
// show in any water near you is not kept at all.
export function waterBlast(pos, s = 1) {
  const t = FX.wx[2];
  const felt = (x, z, t0, k) => {
    const d = Math.hypot(x - listener.x, z - listener.z) + 1;
    const age = t - t0 - d / 343;
    return age > 4 ? 0 : k * Math.min(1, 40 / d) * Math.exp(-Math.max(0, age) * 0.9);
  };
  const mine = felt(pos.x, pos.z, t, s);
  if (mine < 0.03) return;
  let best = 0, least = Infinity;
  for (let i = 0; i < SLOTS; i++) {
    const b = blasts[i], f = b.w > 0 ? felt(b.x, b.y, b.z, b.w) : 0;
    if (f < least) { least = f; best = i; }
  }
  if (least > mine) return;
  blasts[best].set(pos.x, pos.z, t, s);
}

// GLSL. waterSurface(p, fp, t, windDir, windStr): at p (world x, z, metres), at time t (s): the slope of
// the surface (x: dh/dx, y: dh/dz), the splash of drops landing there (z, 0 to 1), and how much rougher it
// looks for ripples too small to draw (w, added to its roughness). fp is how far p moves from one pixel to
// the next across the screen (xy) and up it (zw): a ripple is drawn only where it spans several pixels in
// the direction it runs, so looking low across the water the ripples running away from you go to a sheen
// before the ones running across. Uses fxHash and fxNoise (src/sky.js), which three's common chunk holds.
export const WATER_GLSL = /* glsl */`
  uniform vec4 uWaterBlast[${SLOTS}];
  uniform float uWaterRain;
  // the speed of a water wave of length lam (m): gravity and surface tension (σ/ρ = 7.4e-5 m³/s²)
  float wWaveC(float lam) { float k = 6.2832 / lam; return sqrt(9.81 / k + 7.4e-5 * k); }
  // how much of a wave of length lam running along d can be drawn (none, once it is under about 4 pixels long)
  float wSeen(float lam, vec2 d, vec4 fp) {
    float ph = 6.2832 / lam * max(abs(dot(d, fp.xy)), abs(dot(d, fp.zw)));
    return 1.0 - smoothstep(0.9, 1.6, ph);
  }
  vec4 waterSurface(vec2 p, vec4 fp, float t, vec2 windDir, float windStr) {
    vec2 s = vec2(0.0);
    float splash = 0.0, rough = 0.0;
    // ---- the wind ----
    vec2 wd = normalize(windDir + vec2(1e-5));
    // the gusts' patches, drifting downwind a little slower than the wind on the ground
    float paw = fxNoise((p - wd * t * 1.6) * 0.32 + 7.1) * 0.65 + fxNoise((p - wd * t * 2.1) * 0.9 + 2.3) * 0.35;
    float wa = clamp(windStr, 0.0, 2.5);
    wa *= 0.2 + 0.8 * smoothstep(0.42 - 0.12 * (wa - 1.0), 0.75, paw);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float ang = (fxHash(vec2(fi, 3.3)) - 0.5) * 2.0;   // within about 55° of the wind
      vec2 d = vec2(wd.x * cos(ang) - wd.y * sin(ang), wd.x * sin(ang) + wd.y * cos(ang));
      float lam = 0.02 * pow(1.75, fi);                  // 2 to 33 cm
      float k = 6.2832 / lam, seen = wSeen(lam, d, fp);
      // (each train in short broken patches of a few of its own lengths, coming and going, so no regular
      // pattern shows; the longer waves less steep)
      float br = fxNoise(p / (lam * 3.5) + fi * 4.7 - d * t * 0.9 / (lam * 3.5) * wWaveC(lam));
      float a = 0.04 * wa * (1.0 - 0.1 * fi) * smoothstep(0.25, 0.85, br) * 1.8;
      s += d * (a * seen * cos(k * (dot(p, d) - wWaveC(lam) * t) + fxHash(vec2(fi, 9.1)) * 6.28));
      rough += a * (1.0 - seen) * 1.4;
    }
    // ---- the rain: a ring from each drop ----
    if (uWaterRain > 0.0) {
      float px = sqrt(length(fp.xy) * length(fp.zw));
      float seen = 1.0 - smoothstep(0.005, 0.014, px);
      if (seen > 0.0) {
        for (int k = 0; k < 4; k++) {
          float fk = float(k);
          // (one drop at a time in each 30 cm square, in each of four layers; fewer layers in lighter rain)
          float dens = clamp(uWaterRain * 1.5 - fk * 0.22, 0.0, 1.0);
          if (dens <= 0.0) continue;
          vec2 q = p / 0.3 + vec2(0.37, 0.61) * fk, c = floor(q);
          float tt = t / 0.75 + fxHash(c + 17.0 * fk + 1.3), n = floor(tt), ph = fract(tt);
          if (fxHash(c + vec2(n * 1.37, fk * 5.1)) > dens) continue;
          vec2 o = vec2(fxHash(c + vec2(n, 3.1 + fk)), fxHash(c + vec2(7.7 + fk, n))) * 0.4 + 0.3;
          vec2 v = (q - c - o) * 0.3;
          float d = length(v) + 1e-4;
          float r = 0.006 + 0.085 * ph, g = d - r;
          // (two or three ripples in the ring, the leading one the strongest, dying as they spread)
          float ring = exp(-g * g * 4000.0) * cos(g * 300.0 + 0.6) + 0.45 * exp(-(g + 0.02) * (g + 0.02) * 4000.0) * cos((g + 0.02) * 300.0);
          s += (v / d) * ring * 0.7 * (1.0 - ph) * (1.0 - ph) * seen;
          splash += exp(-d * d * 12000.0) * (1.0 - smoothstep(0.0, 0.07, ph)) * seen;
        }
      }
      rough += uWaterRain * 0.14 * (1.0 - seen);
    }
    // ---- blasts ----
    for (int i = 0; i < ${SLOTS}; i++) {
      vec4 b = uWaterBlast[i];
      if (b.w <= 0.0) continue;
      vec2 dv = p - b.xy;
      float D = length(dv) + 0.01, age = t - b.z - D / 343.0;
      if (age < 0.0 || age > 4.0) continue;
      float A = b.w * min(1.0, 10.0 / D);
      vec2 dir = dv / D;
      // the blast going over: the surface shivered into a confused chop of tiny ripples, carried away from
      // it, dying in a second or so (the slope of a fine noise, drifting at the ripples' speed)
      float a1 = 0.35 * A * smoothstep(0.0, 0.02, age) * exp(-age * 3.2);
      if (a1 > 0.002) {
        vec2 q = (dv - dir * age * 0.25) / 0.025 + fract(b.z * 0.137) * 50.0;
        float n0 = fxNoise(q), seen = 1.0 - smoothstep(0.9, 1.6, 6.2832 / 0.06 * max(length(fp.xy), length(fp.zw)));
        s += vec2(fxNoise(q + vec2(0.5, 0.0)) - n0, fxNoise(q + vec2(0.0, 0.5)) - n0) * 2.0 * a1 * seen;
        rough += a1 * (1.0 - seen) * 0.6;
      }
      // the jolt: the water slopping for a few seconds in longer waves, their crests in rings round the blast
      // as it pushed them up, running on away from it
      float e2 = smoothstep(0.0, 0.2, age) * exp(-age * 1.3);
      for (int j = 0; j < 2; j++) {
        float fj = float(j), lam = 0.07 + 0.12 * fj;
        float pk = smoothstep(0.3, 0.8, fxNoise(dv / (lam * 4.0) + fj * 7.0));
        s += dir * (0.08 * A * e2 * pk * wSeen(lam, dir, fp) * cos(6.2832 / lam * (D - wWaveC(lam) * age) + fj * 2.0));
      }
    }
    return vec4(s, clamp(splash, 0.0, 1.0), min(rough, 0.45));
  }`;

// Make a material standing water: its surface sloped by waterSurface, the splashes on it, and rougher where
// the ripples are too fine to draw. (For flat water facing up: a pool, a puddle, a pond.)
export function waterMaterial(m) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, WATER_UNIFORMS, windUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          vWaterP = (modelMatrix * wp).xyz;
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWaterP;
        uniform vec2 uWindDir; uniform float uWindStr;
        ${WATER_GLSL}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec4 wS = waterSurface(vWaterP.xz, vec4(dFdx(vWaterP.xz), dFdy(vWaterP.xz)), fxWx.z, uWindDir, uWindStr);
        roughnessFactor = min(1.0, roughnessFactor + wS.w);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3), wS.z * 0.8);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize((viewMatrix * vec4(normalize(vec3(-wS.x, 1.0, -wS.y)), 0.0)).xyz);`);
  };
  const key = 'water|' + (prev ? String(prev) : '');
  m.customProgramCacheKey = () => key;
  return m;
}

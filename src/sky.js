// The time of day and the weather: where the sun is, how the light, haze and cloud follow from it, and
// the rain, snow, stars and moon.
//
// The sun is placed for the map's date and latitude (src/maps.js) by the usual solar formulas. Clocks in
// France and Britain were on summer time (an hour ahead of Greenwich) from spring to autumn in these years, so
// clock time is the sun's own (local solar) time plus an hour, less the few minutes the map lies east of
// Greenwich.
//
// Compass, as everywhere here: the guns face east (−z), so north is −x, south +x and west +z.
import * as THREE from 'three';
import { mulberry, sstep } from './util.js';
import { LOW_UNIFORMS, LOW_GLSL, lowMistTau, setLowNoise } from './lowmist.js';

const D2R = Math.PI / 180;

// day of the year (1 January = 1)
const dayOfYear = (month, day) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][month - 1] + day;

// The sun for a clock time (hours) on the map's date: { elev, az } in degrees (az from north, clockwise).
// utc: the clock's hours ahead of Greenwich (1 in France, British Summer Time; 2 in Palestine, Egyptian time).
export function sunAt(clock, { month, day, lat, lon, utc = 1 }) {
  const N = dayOfYear(month, day);
  const decl = 23.44 * Math.sin((360 / 365) * (284 + N) * D2R) * D2R;
  // the equation of time (minutes): the sun runs a little ahead of or behind the clock through the year
  const B = (360 / 365) * (N - 81) * D2R;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const solar = clock - utc + lon / 15 + eot / 60;
  const h = (solar - 12) * 15 * D2R, phi = lat * D2R;
  const sinE = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(h);
  const elev = Math.asin(sinE) / D2R;
  const az = (Math.atan2(-Math.cos(decl) * Math.sin(h), Math.sin(decl) * Math.cos(phi) - Math.cos(decl) * Math.sin(phi) * Math.cos(h)) / D2R + 360) % 360;
  return { elev, az };
}
// a direction in the scene from compass azimuth and elevation (degrees)
export function dirFrom(az, elev, out = new THREE.Vector3()) {
  const a = az * D2R, e = elev * D2R;
  return out.set(-Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
}
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const compass = (az) => POINTS[Math.round(az / 22.5) % 16];
export const clockText = (h) => { const m = Math.round(((h % 24) + 24) % 24 * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// The weather. cover: how much of the sky the cloud covers; sun: how much of the sun's light gets through;
// hemi: the light from the whole sky; fog: haze (FogExp2 density); fogCol: its colour by day; the sky
// shader's turbidity, rayleigh and mie; precip: rain or snow falling; wet / snow: on the ground.
// layer: a second fog, lying in the low ground and thinning upwards (FX, below): k its density at the low
// ground (per metre), hs its scale height (m), patch how much it varies from place to place (0 to 1), scale
// the size of its banks or showers (m), drift how fast they move with the wind (times the wind's speed).
//   · mist: a few tens of metres deep, so it fills the valleys and the low ground and leaves the higher
//     ground standing out of it, in banks drifting slowly on the air
//   · rain and snow: the falling rain or snow itself, as deep as the cloud is high, heavier and lighter
//     showers drifting across the country with the wind
export const WEATHER = {
  clear: { name: 'Clear', note: 'A clear sky and good visibility', cover: 0.08, sun: 1.05, hemi: 0.45, fog: 0.00011, fogCol: [0.66, 0.74, 0.81], turb: 2.0, ray: 1.7, mie: 0.0025 },
  fair: { name: 'Fair', note: 'Some cloud, the sun in and out', cover: 0.42, sun: 1.0, hemi: 0.5, fog: 0.00018, fogCol: [0.68, 0.74, 0.79], turb: 2.4, ray: 2.0, mie: 0.003 },
  overcast: { name: 'Overcast', note: 'No shadows to show up trenches in photographs, and a dull light for observers', cover: 1, sun: 0.16, hemi: 1.0, fog: 0.00042, fogCol: [0.62, 0.64, 0.66], turb: 8, ray: 0.7, mie: 0.008 },
  rain: { name: 'Rain', note: 'Poor visibility, and the ground turning to mud', cover: 1, sun: 0.08, hemi: 0.8, fog: 0.0005, fogCol: [0.5, 0.53, 0.55], turb: 10, ray: 0.5, mie: 0.01, precip: 'rain', wet: 1,
    layer: { k: 0.0011, hs: 600, patch: 0.85, scale: 650, drift: 3 } },
  mist: { name: 'Mist', note: 'The observers could not see their targets, nor the enemy the attack', cover: 0.3, sun: 0.5, hemi: 0.75, fog: 0.0005, fogCol: [0.5, 0.515, 0.525], turb: 6, ray: 1.0, mie: 0.006,
    layer: { k: 0.0055, hs: 24, patch: 0.75, scale: 230, drift: 0.35 } },
  snow: { name: 'Snow', note: 'Snow and sleet showers', cover: 1, sun: 0.12, hemi: 0.95, fog: 0.0005, fogCol: [0.66, 0.68, 0.71], turb: 9, ray: 0.6, mie: 0.009, precip: 'snow', snow: 1,
    layer: { k: 0.002, hs: 600, patch: 0.85, scale: 520, drift: 2.2 } },
};
export const WEATHER_IDS = Object.keys(WEATHER);

// ---------------- lines in the scenery ----------------
// three.js draws lines (LineBasicMaterial) unlit: a line shows its own colour whatever light falls on it.
// The scenery's lines (the strands of wire in the middle distance, telegraph and telephone wires, balloon
// cables) have colours chosen for daylight; dimmed() hands one to env.setSky, which scales it with the light
// on the ground, so at night it is as dark as the things round it instead of glowing.
const UNLIT = new Set();
let unlitK = 1;
export function dimmed(m) {
  m.userData.dayColor = m.color.clone();
  m.color.copy(m.userData.dayColor).multiplyScalar(unlitK);
  UNLIT.add(m);
  return m;
}
export function setUnlitLight(k) {
  unlitK = k;
  for (const m of UNLIT) m.color.copy(m.userData.dayColor).multiplyScalar(k);
}

// ---------------- the mist, and the weather on everything ----------------
// Shader uniforms shared by every material (environment.js puts them in three's own uniforms, so each
// material made from them holds these same arrays, and setting them here sets them everywhere):
//   FX.mist: the weather's layer (above): its density at the low ground, scale height, and how far its banks
//            or showers have drifted (x, z, m)
//   FX.mist2: how patchy it is, 1 / the size of the patches, the height of the low ground it lies on
//   FX.sun: the direction to the sun (or moon), and how brightly it shines through the mist
//   FX.wx: how wet things are, how much snow lies on them, the time (s), how hard it is raining or snowing
//   fxVal…: the mist lying in the low ground at dawn, on top of the weather's (src/lowmist.js)
export const FX = { mist: new Float32Array(4), mist2: new Float32Array(4), sun: new Float32Array(4), wx: new Float32Array(4) };
export const FX_UNIFORMS = { fxMist: { value: FX.mist }, fxMist2: { value: FX.mist2 }, fxSun: { value: FX.sun }, fxWx: { value: FX.wx }, ...LOW_UNIFORMS };

// value noise (also in JS below, to the same numbers, for the observers' lines of sight); guarded, as it is
// in three's common chunk and again with the fog's (a shader may have either)
export const FX_NOISE_GLSL = /* glsl */`
  #ifndef FX_NOISE
  #define FX_NOISE
  float fxHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float fxNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), f.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  #endif`;
// The layer between the eye (cameraPosition) and a point w: its optical depth (the light from w reaching the
// eye is exp(−that)), and its colour. The density falls off exponentially with height above the low ground,
// so along a straight ray its integral is exact; its banks or showers (fxPatch) are taken at three points
// along the ray, each weighed by how much of the layer lies there. And the mist in the low ground with it.
export const FX_MIST_GLSL = /* glsl */`
  uniform vec4 fxMist; uniform vec4 fxMist2; uniform vec4 fxSun;
  ${LOW_GLSL}
  float fxPatch(vec2 xz) {
    vec2 q = (xz - fxMist.zw) * fxMist2.y;
    float n = 0.65 * fxNoise(q) + 0.35 * fxNoise(q * 2.7 + 5.2);
    return 1.0 + fxMist2.x * (1.7 * smoothstep(0.25, 0.75, n) - 0.85);   // (0.15 to 1.85 of the mean, if fully patchy)
  }
  float fxMistTau(vec3 w) {
    float low = fxValTau(w);
    if (fxMist.x <= 0.0) return low;
    vec3 ray = w - cameraPosition;
    float D = length(ray);
    float h0 = max((cameraPosition.y - fxMist2.z) / fxMist.y, -1.5), h1 = max((w.y - fxMist2.z) / fxMist.y, -1.5);
    float dh = h1 - h0, e0 = exp(-h0), e1 = exp(-h1);
    float mean = abs(dh) < 1e-3 ? e0 : (e0 - e1) / dh;
    float a0 = exp(-mix(h0, h1, 0.15)), a1 = exp(-mix(h0, h1, 0.5)), a2 = exp(-mix(h0, h1, 0.9));
    vec2 c = cameraPosition.xz, r = ray.xz;
    float n = (a0 * fxPatch(c + r * 0.15) + a1 * fxPatch(c + r * 0.5) + a2 * fxPatch(c + r * 0.9)) / max(a0 + a1 + a2, 1e-6);
    return low + fxMist.x * D * mean * n;
  }
  // (lit by the sky, and looking towards the sun, by the sun shining through it: the mist glows round it)
  vec3 fxMistCol(vec3 fogCol, vec3 dir) {
    float mu = max(dot(dir, fxSun.xyz), 0.0);
    return fogCol * (1.0 + fxSun.w * (0.5 * pow(mu, 5.0) + 1.6 * pow(mu, 40.0)));
  }
  // The colour col of the point w seen through it: dimmed by it, and the mist's own light added. A thin mist
  // gives back less light than it takes away (only a thick one, light scattered and scattered again in it,
  // shines as brightly as the sky), so its light is taken as for a somewhat thinner layer: the ground under a
  // thin mist is veiled and greyed, not whitened.
  vec3 fxMistOver(vec3 col, vec3 fogCol, vec3 w, float tau) {
    return col * exp(-tau) + fxMistCol(fogCol, normalize(w - cameraPosition)) * (1.0 - exp(-0.5 * tau));
  }`;
// the same in JS
const fract = (x) => x - Math.floor(x);
const fxHash = (x, y) => {
  let a = fract(x * 0.1031), b = fract(y * 0.1031), c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return fract((a + b) * c);
};
const fxNoise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = fxHash(ix, iy), b = fxHash(ix + 1, iy), c = fxHash(ix, iy + 1), d = fxHash(ix + 1, iy + 1);
  const ab = a + (b - a) * fx, cd = c + (d - c) * fx;
  return ab + (cd - ab) * fy;
};
setLowNoise(fxNoise);
export const fxPatch = (x, z) => {
  const qx = (x - FX.mist[2]) * FX.mist2[1], qz = (z - FX.mist[3]) * FX.mist2[1];
  const n = 0.65 * fxNoise(qx, qz) + 0.35 * fxNoise(qx * 2.7 + 5.2, qz * 2.7 + 5.2);
  return 1 + FX.mist2[0] * (1.7 * sstep(0.25, 0.75, n) - 0.85);
};
export function fxMistTau(a, b) {
  const k = FX.mist[0], hs = FX.mist[1], ref = FX.mist2[2], low = lowMistTau(a, b);
  if (k <= 0) return low;
  const D = a.distanceTo(b);
  const h0 = Math.max((a.y - ref) / hs, -1.5), h1 = Math.max((b.y - ref) / hs, -1.5);
  const dh = h1 - h0, e0 = Math.exp(-h0), e1 = Math.exp(-h1);
  const mean = Math.abs(dh) < 1e-3 ? e0 : (e0 - e1) / dh;
  let num = 0, den = 0;
  for (const t of [0.15, 0.5, 0.9]) {
    const w = Math.exp(-(h0 + (h1 - h0) * t));
    num += w * fxPatch(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t); den += w;
  }
  return low + k * D * mean * num / Math.max(den, 1e-6);
}

// ---------------- the light for a sun position and weather ----------------
const sunColAt = (e) => {
  const stops = [[-2, [1.0, 0.36, 0.14]], [2, [1.0, 0.5, 0.25]], [8, [1.0, 0.7, 0.48]], [18, [1.0, 0.88, 0.74]], [35, [1.0, 0.94, 0.86]], [90, [1.0, 0.97, 0.93]]];
  let i = 0;
  while (i < stops.length - 2 && e > stops[i + 1][0]) i++;
  const [e0, c0] = stops[i], [e1, c1] = stops[i + 1], k = sstep(e0, e1, e);
  return new THREE.Color(c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k);
};
export function lightFor(elev, W) {
  const day = sstep(-7, 5, elev);              // twilight to day
  const up = sstep(-1.2, 4, elev);              // the sun itself, clear of the horizon
  const high = 0.6 + 0.4 * sstep(0, 30, elev);
  const sunCol = sunColAt(elev);
  const sunI = 4.33 * high * up * W.sun;
  const hemiI = W.hemi * (0.06 + 0.94 * day);
  // haze: by day its colour, warmed and darkened towards sunrise and sunset, deep blue at night
  const fc = W.fogCol, dusk = 1 - sstep(2, 14, elev);
  const fogCol = new THREE.Color(fc[0], fc[1], fc[2]);
  fogCol.lerp(new THREE.Color(fc[0] * 0.95, fc[1] * 0.78, fc[2] * 0.66), dusk * day * (1 - W.cover * 0.5));
  // The haze is lit by the same light as the ground, so it dims with it. (If it kept more of its daylight
  // colour than the ground does, distant hills, which take on the haze's colour, would stand out pale against
  // a dark foreground at dusk, instead of dark against the afterglow.)
  fogCol.multiplyScalar(0.04 + 0.96 * Math.pow(day, 1.7));
  fogCol.lerp(new THREE.Color(0.016, 0.021, 0.034), Math.pow(1 - day, 3));
  // the eye (and the film) adapting to the dark
  const exposure = 0.58 * (1 + 2.6 * (1 - day)) * (1 + 0.15 * W.cover * day);
  return { day, up, sunCol, sunI, hemiI, fogCol, exposure };
}

// ---------------- stars and the moon ----------------
export function buildNight(scene) {
  const N = 2600, pos = new Float32Array(N * 3), size = new Float32Array(N);
  const rnd = mulberry(1917);
  for (let i = 0; i < N; i++) {
    const u = rnd(), v = rnd();
    const th = u * Math.PI * 2, y = 0.02 + v * 0.98;   // upper hemisphere only
    const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(th) * r, y, Math.sin(th) * r], i * 3);
    size[i] = 0.6 + Math.pow(rnd(), 6) * 2.4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute float aSize; varying float vS; uniform float uPx;
      void main(){ vS = aSize; vec4 mv = modelViewMatrix * vec4(position * 30000.0, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx * 1.6; }`,
    fragmentShader: `uniform float uOpacity; varying float vS;
      void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.97, 0.92) * (0.6 + vS * 0.5), a * uOpacity); }`,
  });
  const stars = new THREE.Points(geo, starMat);
  stars.frustumCulled = false;
  stars.renderOrder = -3;
  scene.add(stars);
  // the moon: a pale disc with a few darker seas, and a soft halo
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const halo = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  halo.addColorStop(0, 'rgba(220,228,240,0.5)'); halo.addColorStop(0.3, 'rgba(200,210,230,0.12)'); halo.addColorStop(1, 'rgba(200,210,230,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#e9ebe6'; g.beginPath(); g.arc(64, 64, 18, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(150,155,160,0.45)';
  for (const [x, y, r] of [[58, 58, 6], [70, 62, 4], [62, 72, 5], [72, 72, 3]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  const moonTex = new THREE.CanvasTexture(c); moonTex.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
  moon.scale.setScalar(2300);
  moon.renderOrder = -2;
  scene.add(moon);
  // where the moon stands (it is not placed for any real night)
  const moonDir = dirFrom(165, 32);
  return {
    stars, moon, moonDir,
    update(camera, night, cover, px) {
      stars.position.copy(camera.position);
      stars.visible = night > 0.01;
      starMat.uniforms.uOpacity.value = night * (1 - cover * 0.95);
      starMat.uniforms.uPx.value = px;
      moon.visible = night > 0.01;
      moon.position.copy(camera.position).addScaledVector(moonDir, 30000);
      moon.material.opacity = night * (1 - cover * 0.85);
    },
  };
}

// ---------------- rain and snow ----------------
// Drops or flakes in a box round the camera. Each is anchored in the world, falling and drifting with the
// wind, and wraps round the box, so moving the camera moves through them. Each is a small square drawn
// facing the eye:
//   · a raindrop as the streak it makes in the eye (its fall over about 1/20 s: some 40 cm), a hair wide,
//     fading along its tail. Bigger drops fall faster (about 6 to 11 m/s); a streak drawn wider than the drop
//     is (a distant one, a pixel wide) is fainter in proportion, so the rain thins into the distance.
//   · a snowflake as a soft round fleck, 1 to 3 cm across (the big, wet flakes of a shower near freezing,
//     several crystals stuck together), falling at about a metre a second and fluttering from side to side as
//     it falls; seen against the bright sky, a flake is the grey of its shaded underside.
// How many of them fall goes with how hard it is raining or snowing where you stand (amount, 0–1).
// The rain or snow further off is the weather's layer (the fog above, FX).
export function buildPrecip(scene) {
  const make = (kind) => {
    const rain = kind === 'rain', N = rain ? 34000 : 30000;
    const box = rain ? new THREE.Vector3(56, 30, 56) : new THREE.Vector3(44, 24, 44);
    const geo = new THREE.InstancedBufferGeometry();
    // the square: x across (−1 to 1), y along (0 to 1: the drop itself, then its streak)
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const seed = new Float32Array(N * 4), rnd = mulberry(rain ? 7 : 11);
    for (let i = 0; i < N * 4; i++) seed[i] = rnd();
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    geo.instanceCount = N;
    const uniforms = {
      uTime: { value: 0 }, uBox: { value: box }, uFall: { value: rain ? 8.5 : 1.0 }, uWind: { value: new THREE.Vector2() },
      uLight: { value: new THREE.Color(1, 1, 1) }, uProj: { value: 1000 }, uAmount: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */`
        attribute vec4 aSeed;
        uniform float uTime, uFall, uProj, uAmount; uniform vec3 uBox; uniform vec2 uWind;
        varying float vA; varying vec2 vC; varying float vUp;
        void main(){
          float r = aSeed.w;
          vC = vec2(position.x, ${rain ? 'position.y' : 'position.y * 2.0 - 1.0'});
          if (fract(r * 17.31) > uAmount) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); vA = 0.0; vUp = 0.0; return; }
          vec3 s = aSeed.xyz * uBox;
          ${rain ? `
          vec3 vel = vec3(uWind.x, -uFall * (0.7 + 0.6 * fract(r * 5.13)), uWind.y);
          vec3 p = mod(s + vel * uTime - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5 + cameraPosition;
          vec3 dir = normalize(vel), toEye = cameraPosition - p;
          float d = length(toEye);
          vec3 side = normalize(cross(dir, toEye / max(d, 1e-3)));
          float w = max(0.0012, 0.75 * d / uProj);
          vec3 q = p - dir * length(vel) * 0.045 * (0.8 + 0.4 * fract(r * 2.9)) * position.y + side * w * position.x;
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
          vA = clamp(0.004 / w, 0.0, 1.0) * (0.45 + 0.55 * fract(r * 3.77));` : `
          vec3 drift = vec3(uWind.x, -uFall * (0.65 + 0.7 * fract(r * 5.13)), uWind.y) * uTime;
          float ph = r * 6.2832, f = 0.45 + 0.9 * fract(r * 7.7);
          drift.x += sin(uTime * f + ph) * 0.4 + sin(uTime * f * 2.3 + ph * 3.0) * 0.1;
          drift.z += cos(uTime * f * 0.83 + ph * 1.7) * 0.4;
          vec3 p = mod(s + drift - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5 + cameraPosition;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          float d = max(-mv.z, 0.05);
          float px = (0.012 + 0.022 * fract(r * 11.3)) * uProj / d, drawn = max(px, 2.2);
          mv.xy += vC * 0.5 * drawn * d / uProj;
          gl_Position = projectionMatrix * mv;
          vA = min(1.0, px / 2.0) * 0.9;
          vUp = normalize(p - cameraPosition).y;`}
          vA *= (1.0 - smoothstep(uBox.x * 0.3, uBox.x * 0.5, length(p.xz - cameraPosition.xz))) * smoothstep(0.35, 1.2, d);
          ${rain ? 'vUp = 0.0;' : ''}
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uLight; varying float vA; varying vec2 vC; varying float vUp;
        void main(){
          ${rain ? `
          float a = (1.0 - vC.x * vC.x) * smoothstep(0.0, 0.12, vC.y) * (1.0 - vC.y) * vA * 0.8;
          vec3 col = uLight;` : `
          float a = smoothstep(1.0, 0.3, dot(vC, vC)) * vA;
          vec3 col = uLight * mix(1.05, 0.3, smoothstep(-0.02, 0.25, vUp));`}
          if (a < 0.002) discard;
          gl_FragColor = vec4(col, a);
        }`,
    });
    const obj = new THREE.Mesh(geo, mat);
    obj.frustumCulled = false;
    obj.visible = false;
    obj.renderOrder = 3;
    scene.add(obj);
    return { obj, uniforms };
  };
  const sets = { rain: make('rain'), snow: make('snow') };
  return {
    sets,
    // proj: pixels per unit at a metre off (the drawing's height / 2 tan(fov / 2))
    update(kind, t, camera, wind, light, proj, amount = 1) {
      for (const [k, s] of Object.entries(sets)) {
        s.obj.visible = k === kind;
        if (k !== kind) continue;
        s.uniforms.uTime.value = t;
        s.uniforms.uWind.value.set(wind.x, wind.z).multiplyScalar(k === 'rain' ? 1.4 : 1.6);
        s.uniforms.uLight.value.copy(light);
        s.uniforms.uProj.value = proj;
        s.uniforms.uAmount.value = amount;
      }
    },
  };
}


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

const D2R = Math.PI / 180;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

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
export const WEATHER = {
  clear: { name: 'Clear', note: 'a clear sky and good visibility', cover: 0.08, sun: 1.05, hemi: 0.45, fog: 0.00016, fogCol: [0.66, 0.74, 0.81], turb: 2.0, ray: 1.7, mie: 0.0025 },
  fair: { name: 'Fair', note: 'fair, with some cloud', cover: 0.42, sun: 1.0, hemi: 0.5, fog: 0.00027, fogCol: [0.68, 0.74, 0.79], turb: 2.4, ray: 2.0, mie: 0.003 },
  overcast: { name: 'Overcast', note: 'grey and overcast: no shadows to show up trenches in photographs, and a dull light for observers', cover: 1, sun: 0.16, hemi: 1.0, fog: 0.00055, fogCol: [0.62, 0.64, 0.66], turb: 8, ray: 0.7, mie: 0.008 },
  rain: { name: 'Rain', note: 'rain: poor visibility, the ground turning to mud', cover: 1, sun: 0.08, hemi: 0.8, fog: 0.0012, fogCol: [0.5, 0.53, 0.55], turb: 10, ray: 0.5, mie: 0.01, precip: 'rain', wet: 1 },
  mist: { name: 'Mist', note: 'morning mist: the observers could not see their targets, nor the enemy the attack', cover: 0.3, sun: 0.5, hemi: 0.75, fog: 0.0026, fogCol: [0.74, 0.76, 0.77], turb: 6, ray: 1.0, mie: 0.006 },
  snow: { name: 'Snow', note: 'snow and sleet showers on a cold spring morning', cover: 1, sun: 0.12, hemi: 0.95, fog: 0.0015, fogCol: [0.66, 0.68, 0.71], turb: 9, ray: 0.6, mie: 0.009, precip: 'snow', snow: 1 },
};
export const WEATHER_IDS = Object.keys(WEATHER);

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
  const rnd = mulberry32(1917);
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
// Drops (short streaks) or flakes in a box round the camera. Each is anchored in the world, falling and
// drifting with the wind, and wraps round the box, so moving the camera moves through them.
export function buildPrecip(scene) {
  const make = (kind) => {
    const rain = kind === 'rain', N = rain ? 14000 : 9000;
    const box = rain ? new THREE.Vector3(70, 36, 70) : new THREE.Vector3(60, 30, 60);
    const verts = rain ? 2 : 1;
    const seed = new Float32Array(N * verts * 3), end = new Float32Array(N * verts);
    const rnd = mulberry32(rain ? 7 : 11);
    for (let i = 0; i < N; i++) {
      const s = [rnd(), rnd(), rnd()];
      for (let k = 0; k < verts; k++) { seed.set(s, (i * verts + k) * 3); end[i * verts + k] = k; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(seed, 3));
    geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const uniforms = {
      uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: box }, uFall: { value: rain ? 8.5 : 1.1 },
      uWind: { value: new THREE.Vector2() }, uLight: { value: new THREE.Color(1, 1, 1) }, uOpacity: { value: 1 }, uPx: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, uniforms,
      vertexShader: `
        attribute float aEnd; uniform float uTime, uFall, uPx; uniform vec3 uCam, uBox; uniform vec2 uWind;
        varying float vA;
        void main(){
          vec3 s = position * uBox;
          vec3 drift = vec3(uWind.x, -uFall, uWind.y) * uTime;
          ${rain ? '' : 'drift.x += sin(uTime * 1.3 + position.z * 40.0) * 0.35; drift.z += cos(uTime * 1.1 + position.x * 40.0) * 0.35;'}
          vec3 p = mod(s + drift - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
          ${rain ? 'p -= normalize(vec3(uWind.x, -uFall, uWind.y)) * aEnd * 0.55;' : ''}
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = -mv.z;
          vA = (1.0 - smoothstep(uBox.x * 0.3, uBox.x * 0.5, length(p.xz - uCam.xz))) * smoothstep(0.3, 1.5, d);
          ${rain ? 'vA *= mix(0.9, 0.25, aEnd);' : 'gl_PointSize = clamp(uPx * 40.0 / d, 1.0, 9.0);'}
        }`,
      fragmentShader: `
        uniform vec3 uLight; uniform float uOpacity; varying float vA;
        void main(){
          ${rain ? 'float a = 0.32;' : 'vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(d)) * 0.85;'}
          gl_FragColor = vec4(uLight, a * vA * uOpacity);
        }`,
    });
    const obj = rain ? new THREE.LineSegments(geo, mat) : new THREE.Points(geo, mat);
    obj.frustumCulled = false;
    obj.visible = false;
    obj.renderOrder = 3;
    scene.add(obj);
    return { obj, uniforms };
  };
  const sets = { rain: make('rain'), snow: make('snow') };
  return {
    sets,
    update(kind, t, camera, wind, light, px) {
      for (const [k, s] of Object.entries(sets)) {
        s.obj.visible = k === kind;
        if (k !== kind) continue;
        s.uniforms.uTime.value = t;
        s.uniforms.uCam.value.copy(camera.position);
        s.uniforms.uWind.value.set(wind.x, wind.z).multiplyScalar(k === 'rain' ? 1.4 : 1.6);
        s.uniforms.uLight.value.copy(light);
        s.uniforms.uPx.value = px;
      }
    },
  };
}

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

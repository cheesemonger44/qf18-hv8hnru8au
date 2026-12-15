// Smoke, flash, dust, spent cases, debris and shells in flight.
import * as THREE from 'three';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { FX_UNIFORMS, FX_NOISE_GLSL, FX_MIST_GLSL } from './sky.js';
import { waterBlast } from './water.js';
import { soilAt } from './soil.js';
import { sstep } from './util.js';

const _v = new THREE.Vector3();

// ---------------- Camera-facing particle system (instanced quads, depth-sorted) ----------------
// Particles live in one flat Float32Array (no objects, so a brigade volley makes no garbage) and are
// put in back-to-front order each frame with a counting sort on distance, which costs O(n).
const F = 23;          // floats per particle (the last: the height of the ground under it, where it was made)
const BINS = 4096;
export class Particles {
  constructor(max, texture, { additive = false, fog, lit = true } = {}) {
    this.max = max;
    this.n = 0;
    this.cursor = 0;
    this.d = new Float32Array(max * F);
    this.bin = new Uint16Array(max);
    this.order = new Uint32Array(max);
    this.counts = new Uint32Array(BINS);
    const quad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = quad.index;
    geo.attributes.position = quad.attributes.position;
    geo.attributes.uv = quad.attributes.uv;
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aData = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iPos', this.aPos);
    geo.setAttribute('iData', this.aData);
    geo.setAttribute('iCol', this.aCol);
    geo.instanceCount = 0;
    this.geo = geo;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      defines: additive ? { ADDITIVE: '' } : {},
      uniforms: {
        ...FX_UNIFORMS,   // (the weather's layer and the mist in the low ground: src/sky.js)
        map: { value: texture },
        fogColor: { value: fog ? fog.color : new THREE.Color() },
        fogDensity: { value: fog ? fog.density : 0 },
        lit: { value: lit ? 1 : 0 },
        sunCol: { value: new THREE.Color(1.0, 0.94, 0.84) },
        ambCol: { value: new THREE.Color(0.52, 0.56, 0.62) },
        sunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() },
        atlas: { value: lit ? 1 : 0 },
      },
      // Each puff is a camera-facing square. iData: size, alpha, rotation, and the ground's height under it
      // with the puff's billow (which of the four in the atlas) packed in the thousands.
      vertexShader: `
        attribute vec3 iPos; attribute vec4 iData; attribute vec3 iCol;
        uniform float atlas;
        varying vec2 vUv; varying vec2 vQuad; varying float vAlpha; varying vec3 vCol; varying float vDepth; varying vec3 vWPos; varying float vGround; varying float vSize;
        void main(){
          vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
          float c = cos(iData.z), s = sin(iData.z);
          vec2 p = position.xy;
          p = vec2(c*p.x - s*p.y, s*p.x + c*p.y);
          mv.xy += p * iData.x;
          gl_Position = projectionMatrix * mv;
          float variant = floor((iData.w + 500.0) / 1000.0);
          vGround = iData.w - variant * 1000.0;
          vUv = atlas > 0.5 ? (uv + vec2(mod(variant, 2.0), floor(variant / 2.0))) * 0.5 : uv;
          vQuad = p; vAlpha = iData.y; vCol = iCol; vDepth = -mv.z; vSize = iData.x;
          vWPos = (inverse(viewMatrix) * mv).xyz;
        }`,
      fragmentShader: `
        uniform sampler2D map; uniform vec3 fogColor; uniform float fogDensity; uniform float lit;
        uniform vec3 sunCol; uniform vec3 ambCol; uniform vec3 sunDir;
        varying vec2 vUv; varying vec2 vQuad; varying float vAlpha; varying vec3 vCol; varying float vDepth; varying vec3 vWPos; varying float vGround; varying float vSize;
        ${FX_NOISE_GLSL}
        ${FX_MIST_GLSL}
        void main(){
          vec4 t = texture2D(map, vUv);
          float a = t.a * vAlpha;
          // soft where it meets the ground (no hard line where the square cuts into it), and thinned as the
          // camera comes into it (no sudden wall of smoke)
          a *= smoothstep(vGround - 0.2, vGround + max(0.6, vSize * 0.28), vWPos.y);
          a *= smoothstep(vSize * 0.15, vSize * 0.7, vDepth);
          if (a < 0.003) discard;
          vec3 col = vCol * t.rgb;
          if (lit > 0.5) {
            // lit as a rounded mass: a normal from where on the square this is, turned to face the camera;
            // the side towards the sun bright, the far side in its own shade, the folds darker, and where
            // the sun is behind it the thin edges glow
            vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
            vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            vec3 fwd = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
            vec2 q = vQuad * 2.0; float r2 = min(1.0, dot(q, q));
            vec3 n = normalize(right * q.x + up * q.y + fwd * sqrt(1.0 - r2) * 0.8);
            float ndl = dot(n, sunDir);
            float dens = t.r;
            vec3 light = ambCol * (0.62 + 0.38 * (n.y * 0.5 + 0.5)) * mix(0.75, 1.05, dens)
              + sunCol * smoothstep(-0.45, 0.85, ndl) * mix(0.55, 1.0, dens) * 0.95;
            float back = pow(max(0.0, dot(normalize(vWPos - cameraPosition), sunDir)), 6.0);
            light += sunCol * back * (1.0 - t.a) * 1.6;
            col = vCol * light;
          }
          float f = 1.0 - exp(-fogDensity * fogDensity * vDepth * vDepth);
          col = mix(col, fogColor, clamp(f, 0.0, 1.0));
          // and the weather's layer, the mist or the rain or snow (src/sky.js), as everything else
          float mt = fxMistTau(vWPos);
          #ifdef ADDITIVE
          a *= exp(-mt);
          #else
          if (mt > 0.0) col = fxMistOver(col, fogColor, vWPos, mt);
          #endif
          gl_FragColor = vec4(col, a);
        }`,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }
  get count() { return this.n; }
  emit(o) {
    let i;
    if (this.n < this.max) i = this.n++;
    else { i = this.cursor; this.cursor = (this.cursor + 1) % this.max; }   // full: reuse the oldest slots
    const d = this.d, b = i * F, p = o.pos, v = o.vel, c = o.color;
    d[b] = p.x; d[b + 1] = p.y; d[b + 2] = p.z;
    d[b + 3] = v ? v.x : 0; d[b + 4] = v ? v.y : 0; d[b + 5] = v ? v.z : 0;
    d[b + 6] = 0; d[b + 7] = o.life ?? 3; d[b + 8] = o.size0 ?? 0.3; d[b + 9] = o.size1 ?? 2;
    d[b + 10] = c ? c.r : 0.8; d[b + 11] = c ? c.g : 0.8; d[b + 12] = c ? c.b : 0.8;
    d[b + 13] = o.alpha ?? 0.8; d[b + 14] = o.drag ?? 1.5; d[b + 15] = o.buoy ?? 0.3;
    d[b + 16] = o.rot ?? Math.random() * 6.28; d[b + 17] = o.rotVel ?? (Math.random() - 0.5) * 0.6;
    d[b + 18] = o.fadeIn ?? 0.05; d[b + 19] = o.wind ?? 1; d[b + 20] = o.grow ?? 0.35; d[b + 21] = o.gravity ?? 0;
    d[b + 22] = o.ground ?? H(p.x, p.z);
  }
  update(dt, camera, wind) {
    const d = this.d;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    let n = this.n;
    // the air (set from main.js): in cold, still air smoke hangs low and lasts; in heat it rises and thins
    const rise = this.rise ?? 1, ageing = dt * (this.ageing ?? 1);
    for (let i = n - 1; i >= 0; i--) {
      const b = i * F;
      d[b + 6] += ageing;
      if (d[b + 6] >= d[b + 7]) {              // dead: move the last one into its place
        n--;
        if (i !== n) d.copyWithin(b, n * F, n * F + F);
        continue;
      }
      const gravity = d[b + 21];
      const k = Math.exp(-d[b + 14] * dt), w = d[b + 19];
      d[b + 3] = (d[b + 3] - wind.x * w) * k + wind.x * w;
      d[b + 5] = (d[b + 5] - wind.z * w) * k + wind.z * w;
      d[b + 4] = d[b + 4] * k + (d[b + 15] * (d[b + 15] > 0 ? rise : 1) - gravity) * dt;
      d[b] += d[b + 3] * dt; d[b + 1] += d[b + 4] * dt; d[b + 2] += d[b + 5] * dt;
      if (gravity > 0) { const g = H(d[b], d[b + 2]) + 0.05; if (d[b + 1] < g) { d[b + 1] = g; d[b + 4] *= -0.1; } }
      d[b + 16] += d[b + 17] * dt;
    }
    this.n = n;
    if (this.cursor >= n) this.cursor = 0;
    // back to front: counting sort on the square root of the distance (fine close by, coarse far off)
    const bin = this.bin, counts = this.counts, order = this.order;
    counts.fill(0);
    for (let i = 0; i < n; i++) {
      const b = i * F, dx = d[b] - cx, dy = d[b + 1] - cy, dz = d[b + 2] - cz;
      const k = Math.min(BINS - 1, Math.floor(Math.sqrt(Math.sqrt(dx * dx + dy * dy + dz * dz)) * 64));
      bin[i] = k; counts[k]++;
    }
    for (let k = BINS - 1, acc = 0; k >= 0; k--) { const c = counts[k]; counts[k] = acc; acc += c; }
    for (let i = 0; i < n; i++) order[counts[bin[i]]++] = i;
    const P = this.aPos.array, D = this.aData.array, C = this.aCol.array;
    for (let j = 0; j < n; j++) {
      const b = order[j] * F;
      const life = d[b + 7], age = d[b + 6], t = age / life;
      const grow = d[b + 20];
      const size = d[b + 8] + (d[b + 9] - d[b + 8]) * (1 - Math.pow(1 - t, 1 / grow));
      const fade = Math.min(1, age / d[b + 18]) * Math.pow(1 - t, 1.6);
      P[j * 3] = d[b]; P[j * 3 + 1] = d[b + 1]; P[j * 3 + 2] = d[b + 2];
      D[j * 4] = size; D[j * 4 + 1] = d[b + 13] * fade; D[j * 4 + 2] = d[b + 16]; D[j * 4 + 3] = d[b + 22] + (order[j] & 3) * 1000;
      C[j * 3] = d[b + 10]; C[j * 3 + 1] = d[b + 11]; C[j * 3 + 2] = d[b + 12];
    }
    this.geo.instanceCount = n;
    for (const a of [this.aPos, this.aData, this.aCol]) {
      a.clearUpdateRanges();
      if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    }
  }
}

// ---------------- Rigid bits that fall and bounce (spent cases, cartridge bags) ----------------
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a1 = new THREE.Vector3(), _a2 = new THREE.Vector3();
export class Bodies {
  constructor(scene, audio) { this.scene = scene; this.list = []; this.audio = audio; }
  add(obj, vel, angVel, { radius = 0.05, restitution = 0.32, lifetime = Infinity, onRest, lieFlat = false, clink = false } = {}) {
    this.scene.add(obj);
    this.list.push({ obj, vel, angVel, radius, restitution, age: 0, lifetime, resting: false, onRest, lieFlat, clink, bounces: 0 });
  }
  remove(obj) {
    const i = this.list.findIndex((b) => b.obj === obj);
    if (i >= 0) this.list.splice(i, 1);
    if (obj.parent) obj.parent.remove(obj);
  }
  get moving() { return this.list.some((b) => !b.resting); }
  update(dt) {
    const q = _q1;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      b.age += dt;
      if (b.age > b.lifetime) { this.scene.remove(b.obj); this.list.splice(i, 1); continue; }
      if (b.resting) continue;
      b.vel.y -= 9.81 * dt;
      b.obj.position.addScaledVector(b.vel, dt);
      const w = b.angVel.length();
      if (w > 1e-4) {
        q.setFromAxisAngle(_v.copy(b.angVel).divideScalar(w), w * dt);
        b.obj.quaternion.premultiply(q);
      }
      const gy = H(b.obj.position.x, b.obj.position.z);
      if (b.obj.position.y < gy + b.radius) {
        b.obj.position.y = gy + b.radius;
        if (b.vel.y < 0) {
          const impact = -b.vel.y;
          b.vel.y = impact * b.restitution;
          b.vel.x *= 0.55; b.vel.z *= 0.55;
          b.angVel.multiplyScalar(0.55);
          b.bounces++;
          if (b.clink && this.audio && impact > 0.8) this.audio.clink(b.obj.position, Math.min(1, impact / 5));
          if (impact < 0.6) b.vel.y = 0;
        }
        // rolling friction on the ground
        b.vel.x *= Math.exp(-3.5 * dt); b.vel.z *= Math.exp(-3.5 * dt);
        if (b.lieFlat) {
          // settle onto its side: bring the long axis (local Z) horizontal
          const axis = _a1.set(0, 0, 1).applyQuaternion(b.obj.quaternion).normalize();
          const flat = _a2.copy(axis); flat.y = 0;
          if (flat.lengthSq() < 1e-6) flat.set(1, 0, 0);
          flat.normalize();
          const target = _q2.setFromUnitVectors(axis, flat).multiply(b.obj.quaternion);
          b.obj.quaternion.slerp(target, Math.min(1, dt * 8));
          // roll around the long axis as it slides
          b.angVel.copy(flat).multiplyScalar(b.vel.length() / b.radius * 0.6);
        }
        if (b.vel.lengthSq() < 0.01 && b.bounces > 0) {
          b.resting = true;
          b.onRest && b.onRest(b);
        }
      }
    }
  }
}

// ---------------- Clods of earth thrown up by H.E., drawn as instances ----------------
const CLOD_EARTH = new THREE.Color(0x5a4632), CLOD_MUD = new THREE.Color(0x33281d), CLOD_CHALK = new THREE.Color(0xbdb6a6);
class Clods {
  constructor(scene, max = 1200) {
    this.max = max;
    this.list = [];
    this.mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), max);
    this.mesh.setColorAt(0, new THREE.Color());
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.s = new THREE.Vector3(); this.q = new THREE.Quaternion();
  }
  // col: earth (the default), wet mud or chalk
  add(pos, vel, angVel, size, life = 14, col = CLOD_EARTH) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ p: pos.clone(), v: vel.clone(), w: angVel.clone(), q: new THREE.Quaternion(), s: size, r: size * 0.7, age: 0, life, rest: false, col });
  }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const c = L[i];
      c.age += dt;
      if (c.age > c.life) { L.splice(i, 1); continue; }
      if (c.rest) continue;
      c.v.y -= 9.81 * dt;
      c.p.addScaledVector(c.v, dt);
      const w = c.w.length();
      if (w > 1e-4) c.q.premultiply(this.q.setFromAxisAngle(_v.copy(c.w).divideScalar(w), w * dt));
      const gy = H(c.p.x, c.p.z);
      if (c.p.y < gy + c.r) {
        c.p.y = gy + c.r;
        if (c.v.y < 0) { const imp = -c.v.y; c.v.y = imp < 0.6 ? 0 : imp * 0.32; c.v.x *= 0.55; c.v.z *= 0.55; c.w.multiplyScalar(0.55); }
        c.v.x *= Math.exp(-3.5 * dt); c.v.z *= Math.exp(-3.5 * dt);
        if (c.v.lengthSq() < 0.01) c.rest = true;
      }
    }
    for (let i = 0; i < L.length; i++) {
      const c = L[i];
      this.mesh.setMatrixAt(i, this.m.compose(c.p, c.q, this.s.setScalar(c.s)));
      this.mesh.setColorAt(i, c.col);
    }
    if (this.mesh.count || L.length) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
    this.mesh.count = L.length;
  }
}

// ---------------- Exterior ballistics ----------------
// Point-mass trajectory with quadratic drag; k is calibrated at start-up so that 16° gives the
// 18-pounder's tabulated maximum of about 6,500 yards.
export const MV = 492; // muzzle velocity, m/s (1,615 ft/s)
export function simulate(elevDeg, k, h0 = 1.1, dt = 0.01, mv = MV) {
  const e = THREE.MathUtils.degToRad(elevDeg);
  let vx = 0, vy = mv * Math.sin(e), vz = mv * Math.cos(e);
  let x = 0, y = h0, z = 0, t = 0, apex = 0;
  while (y > 0 && t < 120) {
    const v = Math.hypot(vy, vz);
    vy += (-k * v * vy - 9.81) * dt;
    vz += (-k * v * vz) * dt;
    y += vy * dt; z += vz * dt; t += dt;
    apex = Math.max(apex, y);
  }
  return { range: z, tof: t, apex };
}
export function calibrateDrag(targetRange = 5966, elev = 16, mv = MV, h0 = 1.1) {
  let lo = 0, hi = 0.001;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (simulate(elev, mid, h0, 0.01, mv).range > targetRange) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

const NEG_Z = new THREE.Vector3(0, 0, -1);
export class Shells {
  // wind: the wind at the heights shells fly (m/s, world), shared with whoever sets it
  constructor(scene, k) { this.scene = scene; this.k = k; this.list = []; this.wind = new THREE.Vector3(); }
  launch(mesh, pos, dir, { burstTime = Infinity, onBurst, onImpact, onDone, speed = MV, k = this.k, law = null }) {
    mesh.position.copy(pos);
    this.scene.add(mesh);
    // (law(v): the drag's change with speed, where it is not the plain square law: the 60-pounder)
    const s = { mesh, pos: pos.clone(), vel: dir.clone().multiplyScalar(speed), t: 0, k, law, burstTime, onBurst, onImpact, onDone, done: false };
    this.list.push(s);
    return s;
  }
  // Where and when a shell in flight will burst (or strike), flying a copy of it through the present wind.
  predict(s) {
    const p = s.pos.clone(), v = s.vel.clone(), w = this.wind, k0 = s.k, h = 0.005;
    let t = s.t;
    while (t < s.burstTime && p.y > H(p.x, p.z) && t < 120) {
      const rx = v.x - w.x, rz = v.z - w.z, sp = Math.hypot(rx, v.y, rz), k = s.law ? k0 * s.law(sp) : k0;
      v.x += -k * sp * rx * h; v.y += (-k * sp * v.y - 9.81) * h; v.z += -k * sp * rz * h;
      p.addScaledVector(v, h);
      t += h;
    }
    return { pos: p.setY(Math.max(H(p.x, p.z), p.y)), vel: v, t, air: t >= s.burstTime };
  }
  update(dt) {
    const g = 9.81;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i], k0 = s.k;
      const steps = Math.max(1, Math.ceil(dt / 0.005));
      const h = dt / steps;
      const w = this.wind;
      for (let n = 0; n < steps && !s.done; n++) {
        const rx = s.vel.x - w.x, rz = s.vel.z - w.z, v = Math.hypot(rx, s.vel.y, rz), k = s.law ? k0 * s.law(v) : k0;   // drag through the moving air
        s.vel.x += -k * v * rx * h;
        s.vel.y += (-k * v * s.vel.y - g) * h;
        s.vel.z += -k * v * rz * h;
        s.pos.addScaledVector(s.vel, h);
        s.t += h;
        if (s.t >= s.burstTime) { s.done = true; s.onBurst && s.onBurst(s.pos.clone(), s.vel.clone()); }
        else if (s.pos.y <= H(s.pos.x, s.pos.z)) { s.pos.y = H(s.pos.x, s.pos.z); s.done = true; s.onImpact && s.onImpact(s.pos.clone(), s.vel.clone()); }
      }
      s.mesh.position.copy(s.pos);
      _v.copy(s.vel).normalize();
      s.mesh.quaternion.setFromUnitVectors(NEG_Z, _v);
      // spin from the rifling (shown much slower than the real ~190 rev/s so the eye can follow it)
      s.spin = (s.spin || 0) + dt * 9;
      s.mesh.quaternion.multiply(_q1.setFromAxisAngle(NEG_Z, s.spin));
      if (s.done) { this.scene.remove(s.mesh); this.list.splice(i, 1); s.onDone && s.onDone(); }
    }
  }
}

// ---------------- Effect recipes ----------------
export function buildEffects(scene, tex, fog, audio) {
  // room for the whole brigade firing at once (sixteen muzzle clouds and bursts, every ball's dust)
  const smoke = new Particles(16000, tex.smoke, { fog });
  const fire = new Particles(1600, tex.flash, { additive: true, fog, lit: false });
  scene.add(smoke.mesh, fire.mesh);
  const bodies = new Bodies(scene, audio);
  const clods = new Clods(scene);

  const flashLight = new THREE.PointLight(0xffb060, 0, 30, 2);
  flashLight.castShadow = false;
  scene.add(flashLight);
  const farLight = new THREE.PointLight(0xffa050, 0, 600, 1.2);
  // the light of the brightest flare in the sky (one light for all of them: lights are costly)
  const flareLight = new THREE.PointLight(0xfff2d8, 0, 0, 2);   // (inverse square: a pool of light under it)
  scene.add(flareLight);
  scene.add(farLight);
  let flashT = 99, farT = 99, farK = 1;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const rndDir = () => new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
  // particles copy what they are given, so one colour can be reused for every emit
  const _col = new THREE.Color();
  const smokeCol = (k) => _col.setRGB(k, k * 0.985, k * 0.96);
  const dustCol = (r, g, b, k = 1) => _col.setRGB(r * k, g * k, b * k);

  const fx = { smoke, fire, bodies, night: 0 };

  // ---- dust (the dry map) ----
  // In dry country the ground is fine, powdery soil, and everything that strikes it throws up dust: a
  // burst raises a column of brown dust, not the black smoke and earth of a burst in France, and it hangs.
  // With little wind it spreads over the target and stays: at Beersheba, an hour into the bombardment,
  // the guns had to stop for most of an hour to let it settle so the observers could see again.
  // Each burst leaves a source of dust where it fell; together they make the pall over the target. Its
  // density at a point (fx.dustAt) is what an observer has to see through. A source spreads and drifts
  // with the wind as it settles (half gone in about two minutes here: much faster than the real thing,
  // so the pause can be seen without waiting most of an hour).
  const DRY = !!MAP.dry, DUST = [0.6, 0.48, 0.32];
  const dustSrc = [];
  const SETTLE = 170;   // seconds for a source to fall to 1/e
  const addDust = (x, z, amt) => { if (DRY) dustSrc.push({ x, z, a: amt, t: 0 }); };
  fx.dustAt = (x, z) => {
    let d = 0;
    for (const c of dustSrc) {
      const r = Math.min(130, 35 + c.t * 0.15), dx = x - c.x, dz = z - c.z;
      d += c.a * Math.exp(-c.t / SETTLE) * (35 / r) ** 2 * Math.exp(-(dx * dx + dz * dz) / (r * r));
    }
    return d;
  };
  const settleDust = (dt, wind) => {
    for (let i = dustSrc.length - 1; i >= 0; i--) {
      const c = dustSrc[i];
      c.t += dt; c.x += wind.x * dt * 0.5; c.z += wind.z * dt * 0.5;
      if (c.t > SETTLE * 4) dustSrc.splice(i, 1);
    }
  };
  // the hanging dust itself: big, faint, slow puffs low over the ground, lasting minutes, drifting on the wind
  const hangDust = (x, z, n, spread, k = 1, op = 1) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      smoke.emit({ pos: _hp.set(px, H(px, pz) + rnd(3, 26) * Math.sqrt(k), pz), vel: _hv.set(Math.cos(a) * rnd(0.4, 1.6), rnd(0.1, 0.6), Math.sin(a) * rnd(0.4, 1.6)),
        life: rnd(150, 300), size0: rnd(14, 24) * k, size1: rnd(55, 95) * k, color: dustCol(DUST[0], DUST[1], DUST[2], rnd(0.82, 1.05)),
        alpha: rnd(0.24, 0.34) * op, drag: 0.6, buoy: 0.02, gravity: 0.02, fadeIn: 3, grow: 0.5, wind: 0.6, rotVel: (Math.random() - 0.5) * 0.1 });
    }
  };

  // k: how much bigger than the field guns' (the heavies' larger charges)
  fx.muzzleBlast = (pos, dir, k = 1) => {
    waterBlast(pos, k * k);   // (the puddles and pools near by shiver: src/water.js)
    flashLight.position.copy(pos).addScaledVector(dir, 0.6);
    flashT = 0;
    // fireball: a few bright puffs pushed down the line of fire
    for (let i = 0; i < 12; i++) {
      const v = dir.clone().multiplyScalar(rnd(4, 26) * k).add(rndDir().multiplyScalar(rnd(1, 5) * k));
      fire.emit({ pos: pos.clone().addScaledVector(dir, rnd(0.1, 0.9)), vel: v, life: rnd(0.05, 0.11) * Math.sqrt(k), size0: rnd(0.3, 0.6) * k, size1: rnd(0.9, 1.8) * k,
        color: _col.setRGB(9, 5.2, 2.2), alpha: 1, drag: 8, buoy: 0, fadeIn: 0.001, grow: 0.3, wind: 0 });
    }
    // side flash (the muzzle "star")
    for (let i = 0; i < 8; i++) {
      const side = rndDir(); side.addScaledVector(dir, -side.dot(dir)).normalize();
      fire.emit({ pos: pos.clone(), vel: side.multiplyScalar(rnd(8, 16)), life: rnd(0.04, 0.08), size0: 0.3, size1: 0.9,
        color: _col.setRGB(8, 4.5, 1.8), alpha: 0.9, drag: 10, buoy: 0, fadeIn: 0.001, wind: 0 });
    }
    // the big cloud of smoke (cordite still gives a greyish-white cloud)
    for (let i = 0; i < Math.round(90 * Math.min(k, 1.6)); i++) {
      const fwd = Math.pow(Math.random(), 0.7);
      const v = dir.clone().multiplyScalar(rnd(2, 40) * fwd * k).add(rndDir().multiplyScalar(rnd(0.5, 7) * k));
      smoke.emit({ pos: pos.clone().addScaledVector(dir, rnd(0, 1.2)), vel: v, life: rnd(5, 11), size0: rnd(0.3, 0.8) * k, size1: rnd(3.2, 6.5) * k,
        color: smokeCol(rnd(0.78, 0.95)), alpha: rnd(0.35, 0.6), drag: rnd(1.6, 3.2), buoy: rnd(0.15, 0.45), fadeIn: 0.03, grow: 0.28 });
    }
    // dust thrown up from the ground under the muzzle
    const g = pos.clone(); g.y = H(g.x, g.z) + 0.1;
    // (in dry country far more of it, browner, and slow to clear: a cloud in front of every gun at every
    // round, which gave the battery's position away to anyone watching)
    // (a heavy gun's blast throws up more of it, further, all round the gun: k is its size)
    const kd = Math.max(1, k), kr = Math.sqrt(kd);
    for (let i = 0; i < Math.round((DRY ? 120 : 46) * kd); i++) {
      const a = Math.random() * Math.PI * 2;
      const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      out.addScaledVector(dir.clone().setY(0).normalize(), (DRY ? 1.6 : 1.2) / kr).normalize();
      smoke.emit({ pos: g.clone().addScaledVector(out, rnd(0.2, 1.5) * kr), vel: out.multiplyScalar(rnd(2, DRY ? 16 : 12) * kr).add(new THREE.Vector3(0, rnd(0.3, DRY ? 3.5 : 2) * kr, 0)),
        life: DRY ? rnd(6, 14) : rnd(2.5, 6) * kr, size0: rnd(0.3, 0.6), size1: (DRY ? rnd(3, 6.5) : rnd(1.6, 3.6)) * kr,
        color: DRY ? dustCol(DUST[0], DUST[1], DUST[2], rnd(0.85, 1.1)) : dustCol(0.62, 0.55, 0.43, rnd(0.85, 1.1)),
        alpha: DRY ? rnd(0.3, 0.55) : rnd(0.25, 0.5), drag: 2.4, buoy: 0.05, fadeIn: 0.05, grow: 0.3 });
    }
    if (DRY) hangDust(g.x + dir.x * 8, g.z + dir.z * 8, 1, 8, 0.3, 0.5);   // (and a little of it hangs round the battery)
    // and what is left of it: a thin pall that hangs for a minute or two and drifts off on the wind, so
    // a battery that keeps firing stands in its own haze
    for (let i = 0; i < 3; i++) {
      smoke.emit({ pos: pos.clone().addScaledVector(dir, rnd(3, 14)).add(new THREE.Vector3(rnd(-3, 3), rnd(0, 2), rnd(-3, 3))),
        vel: dir.clone().multiplyScalar(rnd(0.5, 2)).setY(rnd(0.05, 0.3)), life: rnd(70, 110), size0: rnd(3, 5), size1: rnd(22, 34),
        color: smokeCol(rnd(0.8, 0.9)), alpha: rnd(0.05, 0.08), drag: 0.8, buoy: 0.02, fadeIn: 3, grow: 0.6 });
    }
  };

  fx.breechWisp = (pos, dir) => {
    for (let i = 0; i < 14; i++) {
      smoke.emit({ pos: pos.clone().add(rndDir().multiplyScalar(0.03)), vel: dir.clone().multiplyScalar(rnd(0.3, 1.4)).add(new THREE.Vector3(0, rnd(0.1, 0.5), 0)),
        life: rnd(2, 4), size0: 0.06, size1: rnd(0.4, 0.9), color: smokeCol(rnd(0.72, 0.85)), alpha: rnd(0.25, 0.45), drag: 1.5, buoy: 0.25, fadeIn: 0.1, grow: 0.4 });
    }
  };
  // After the blast: the gas rushes out of the muzzle in a few hundredths of a second (the cloud above), and
  // leaves the bore full of the cordite's hot gases at about the air's pressure. Hot and light, they rise
  // out of the raised muzzle as a thin pale wisp for some seconds; when the breech is opened, air comes in
  // behind and the bore draws like a chimney, the more strongly the steeper it is laid. The wind bends the
  // wisp over. Cordite is "smokeless", so it is faint and nearly white, not a smoulder; and the next round
  // blows out whatever is left of it. (The amounts and times are ASSUMED, from films of guns in action; no
  // source measures them.)
  // gun: anything with .muzzle and .recoil (Object3Ds) and .breechT (0 shut, 1 open); k as muzzleBlast's.
  const trickles = [], _tp = new THREE.Vector3(), _td = new THREE.Vector3(), _tq = new THREE.Quaternion();
  fx.muzzleTrickle = (gun, k = 1) => {
    for (let i = trickles.length - 1; i >= 0; i--) if (trickles[i].gun === gun) trickles.splice(i, 1);
    trickles.push({ gun, k, t: 0, acc: 0, dur: 10 * Math.sqrt(k) });
    if (trickles.length > 48) trickles.shift();
  };
  const flowTrickles = (dt) => {
    for (let i = trickles.length - 1; i >= 0; i--) {
      const c = trickles[i], g = c.gun;
      c.t += dt;
      if (c.t > c.dur || !g.muzzle) { trickles.splice(i, 1); continue; }
      if (c.t < 0.3) continue;                          // (the blast's own cloud first)
      g.muzzle.getWorldPosition(_tp);
      _td.set(0, 0, -1).applyQuaternion(g.recoil.getWorldQuaternion(_tq));
      const steep = Math.max(0, _td.y);                 // sine of the elevation
      const open = Math.min(1, (g.breechT || 0) / 0.6);
      // how much is left (cooling and mixing), and how fast it is drawn out: by its heat alone, rising
      // faster up a steeper bore, and much faster with the breech open
      const left = Math.exp(-(c.t - 0.3) / (2.6 * Math.sqrt(c.k)));
      const flow = 0.35 + 1.1 * steep + 1.6 * open;
      c.acc += dt * 16 * flow * left * Math.sqrt(c.k);
      while (c.acc >= 1) {
        c.acc -= 1;
        const out = 0.15 + 0.5 * open + 0.3 * steep;
        smoke.emit({ pos: _hp.copy(_tp).addScaledVector(_td, rnd(-0.02, 0.06)), vel: _hv.copy(_td).multiplyScalar(out * rnd(0.6, 1.3)).add(_tp.set(rnd(-0.05, 0.05), rnd(0.1, 0.3), rnd(-0.05, 0.05))),
          life: rnd(2.5, 4.5), size0: 0.05 * c.k, size1: rnd(0.4, 0.85) * c.k, color: smokeCol(rnd(0.86, 0.96)),
          alpha: rnd(0.07, 0.14) * Math.min(1, 0.4 + left), drag: 1.2, buoy: 0.35, fadeIn: 0.15, grow: 0.45, wind: 0.9 });
        g.muzzle.getWorldPosition(_tp);
      }
    }
  };
  fx.caseWisp = (pos) => {
    smoke.emit({ pos: pos.clone(), vel: new THREE.Vector3(0, 0.25, 0), life: rnd(1.5, 2.5), size0: 0.04, size1: 0.35,
      color: smokeCol(0.8), alpha: 0.25, drag: 1, buoy: 0.2, fadeIn: 0.1, grow: 0.5 });
  };

  // Shrapnel: the fuze fires the bursting charge in the air and the bullets go on in a cone.
  // size: the puff, by the shell (1 the 18-pr's; the bigger shells' by the cube root of their weight, ASSUMED)
  fx.airburst = (pos, vel, balls = 375, size = 1) => {
    waterBlast(pos, 0.6 * size);
    farLight.position.copy(pos); farT = 0; farK = size;
    const dir = vel.clone().normalize();
    for (let i = 0; i < 6; i++) {
      fire.emit({ pos: pos.clone(), vel: rndDir().multiplyScalar(rnd(2, 8) * size), life: rnd(0.06, 0.12), size0: 2 * size, size1: 7 * size,
        color: _col.setRGB(16, 11, 6), alpha: 1, drag: 6, buoy: 0, fadeIn: 0.001, wind: 0 });
    }
    for (let i = 0; i < 46 * size; i++) {
      smoke.emit({ pos: pos.clone().add(rndDir().multiplyScalar(rnd(0, 2) * size)), vel: dir.clone().multiplyScalar(rnd(4, 30)).add(rndDir().multiplyScalar(rnd(3, 11) * size)),
        life: rnd(8, 15), size0: rnd(1.5, 3) * size, size1: rnd(10, 18) * size, color: smokeCol(rnd(0.9, 1.0)), alpha: rnd(0.55, 0.8), drag: 2.2, buoy: 0.25, fadeIn: 0.02, grow: 0.25 });
    }
    // denser, greyer core where the bursting charge fired
    for (let i = 0; i < 10 * size; i++) {
      smoke.emit({ pos: pos.clone().add(rndDir().multiplyScalar(rnd(0, 1) * size)), vel: dir.clone().multiplyScalar(rnd(2, 10)).add(rndDir().multiplyScalar(rnd(1, 4))),
        life: rnd(6, 10), size0: 1.5 * size, size1: rnd(6, 10) * size, color: smokeCol(rnd(0.55, 0.7)), alpha: 0.7, drag: 2.5, buoy: 0.2, fadeIn: 0.02, grow: 0.25 });
    }
    return strikes(pos, dir, vel.length(), balls);
  };

  // ---- shrapnel bullets ----
  // 375 lead-antimony balls (about ½ in., 41 to the lb) are blown forward out of the shell by the
  // bursting charge, gaining ~75 m/s on the shell's own velocity. Each is flown live, with gravity and
  // air drag, until it strikes the ground or a man (fx.targets.test): the ground pattern that results is
  // about 25–30 yds wide and 250 yds deep, as the period training figures give. Dust kicks up where each
  // ball lands, at the moment it lands. Real balls are far too small and fast to see, so they are not drawn.
  const MAXB = 12000;
  const bP = new Float32Array(MAXB * 3), bV = new Float32Array(MAXB * 3), bT = new Float32Array(MAXB), bId = new Int32Array(MAXB);
  let nB = 0, burstSeq = 0;
  const bursts = new Map();   // id → { n, alive, landed, hits, lx, lz, cx, cy, cz, vmax }
  const _hp = new THREE.Vector3(), _hv = new THREE.Vector3();
  const kick = (x, z, fast) => {
    smoke.emit({ pos: _hp.set(x, H(x, z) + 0.25, z), vel: _hv.set(rnd(-0.4, 0.4), rnd(1.2, fast ? 4 : 2), rnd(-0.4, 0.4)),
      life: DRY ? rnd(6, 11) : rnd(3, 5.5), size0: 0.3, size1: DRY ? rnd(2, fast ? 4 : 2.6) : rnd(1.2, fast ? 2.6 : 1.6),
      color: DRY ? dustCol(DUST[0], DUST[1], DUST[2], rnd(0.85, 1.1)) : dustCol(0.58, 0.50, 0.38, rnd(0.85, 1.1)),
      alpha: rnd(0.45, 0.7), drag: 2.5, buoy: 0, fadeIn: 0.02, grow: 0.3, gravity: DRY ? 0.4 : 1.2 });
    // (each ball's puff is small, but a burst's 375 of them over a couple of hundred yards add up)
    if (DRY && Math.random() < 0.02) { addDust(x, z, 0.05); if (Math.random() < 0.25) hangDust(x, z, 1, 6, 0.5); }   // (about 0.35 a burst in all)
  };
  const CONE = THREE.MathUtils.degToRad(12), CONE_V = 0.5, BALL_K = 0.009, BALL_DV = 75;
  function strikes(origin, dir, speed, count = 375) {
    const id = ++burstSeq;
    const rec = { n: 0, alive: 0, landed: 0, hits: 0, lx: 0, lz: 0, cx: origin.x, cy: origin.y, cz: origin.z, vmax: speed + BALL_DV, t0: 0 };
    bursts.set(id, rec);
    const fwd = dir.clone().normalize();
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x).normalize();
    const up = new THREE.Vector3().crossVectors(side, fwd).normalize();
    const v = new THREE.Vector3();
    for (let i = 0; i < count && nB < MAXB; i++) {
      const a = CONE * Math.pow(Math.random(), 0.75), ph = Math.random() * Math.PI * 2;
      v.copy(fwd).addScaledVector(side, Math.tan(a * Math.cos(ph))).addScaledVector(up, Math.tan(a * Math.sin(ph) * CONE_V))
        .normalize().multiplyScalar(speed + BALL_DV);
      const j = nB++;
      // they leave from the shell's body, not from one point
      bP[j * 3] = origin.x + (Math.random() - 0.5) * 0.08; bP[j * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.08; bP[j * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.08;
      bV[j * 3] = v.x; bV[j * 3 + 1] = v.y; bV[j * 3 + 2] = v.z;
      bT[j] = 0; bId[j] = id;
      rec.n++; rec.alive++;
    }
    // done with: forgotten a while after the last ball is down
    for (const [k, r] of bursts) if (r.alive === 0 && r.n && k < id - 64) bursts.delete(k);
    return id;
  }
  const removeBall = (j) => {
    const last = --nB;
    if (j !== last) {
      bP[j * 3] = bP[last * 3]; bP[j * 3 + 1] = bP[last * 3 + 1]; bP[j * 3 + 2] = bP[last * 3 + 2];
      bV[j * 3] = bV[last * 3]; bV[j * 3 + 1] = bV[last * 3 + 1]; bV[j * 3 + 2] = bV[last * 3 + 2];
      bT[j] = bT[last]; bId[j] = bId[last];
    }
  };
  const flyBalls = (dt) => {
    if (!nB) return;
    const steps = Math.max(1, Math.ceil(dt / 0.01)), h = dt / steps;
    const T = fx.targets;
    for (const r of bursts.values()) if (r.alive) { r.cx = r.cy = r.cz = 0; r.vmax = 0; }
    for (let j = nB - 1; j >= 0; j--) {
      let x = bP[j * 3], y = bP[j * 3 + 1], z = bP[j * 3 + 2], vx = bV[j * 3], vy = bV[j * 3 + 1], vz = bV[j * 3 + 2];
      const rec = bursts.get(bId[j]);
      let gone = false;
      for (let n = 0; n < steps; n++) {
        const sp = Math.sqrt(vx * vx + vy * vy + vz * vz);
        vx -= BALL_K * sp * vx * h; vz -= BALL_K * sp * vz * h;
        vy += (-BALL_K * sp * vy - 9.81) * h;
        const x1 = x + vx * h, y1 = y + vy * h, z1 = z + vz * h;
        if (T && y1 < T.top && T.test(x, y, z, x1, y1, z1, sp)) { if (rec) { rec.hits++; rec.alive--; } gone = true; break; }
        const g1 = H(x1, z1);
        if (y1 <= g1) {
          const g0 = H(x, z), k = Math.max(0, (y - g0)) / Math.max(1e-6, (y - g0) - (y1 - g1));   // where it crossed the ground
          const gx = x + (x1 - x) * k, gz = z + (z1 - z) * k;
          kick(gx, gz, sp > 60);
          if (rec) { rec.alive--; rec.landed++; rec.lx += gx; rec.lz += gz; }
          gone = true; break;
        }
        x = x1; y = y1; z = z1;
        bT[j] += h;
      }
      if (!gone && bT[j] > 8) { if (rec) rec.alive--; gone = true; }
      if (gone) { removeBall(j); continue; }
      bP[j * 3] = x; bP[j * 3 + 1] = y; bP[j * 3 + 2] = z; bV[j * 3] = vx; bV[j * 3 + 1] = vy; bV[j * 3 + 2] = vz;
      if (rec) { rec.cx += x; rec.cy += y; rec.cz += z; rec.vmax = Math.max(rec.vmax, Math.sqrt(vx * vx + vy * vy + vz * vz)); }
    }
    for (const r of bursts.values()) if (r.alive) { r.cx /= r.alive; r.cy /= r.alive; r.cz /= r.alive; }
  };
  fx.balls = (id) => bursts.get(id) || null;
  fx.ballsInFlight = () => nB;


  // Shrapnel graze: the percussion part of the fuze fires the shell on striking the ground; the balls
  // go on forward and slightly upward, and the burst throws up earth with the white smoke.
  fx.grazeBurst = (pos, vel, balls = 300, size = 1) => {
    waterBlast(pos, 0.8 * size);
    const gy = H(pos.x, pos.z), S = soilAt(pos.x, pos.z);
    farLight.position.copy(pos).setY(gy + 2); farT = 0; farK = size;
    const ground = pos.clone().setY(gy + 0.6);
    const dir = vel.clone().setY(0).normalize();
    for (let i = 0; i < 5; i++) {
      fire.emit({ pos: ground.clone(), vel: rndDir().multiplyScalar(rnd(2, 6)), life: rnd(0.05, 0.1), size0: 1.5, size1: 5,
        color: _col.setRGB(16, 11, 6), alpha: 1, drag: 6, buoy: 0, fadeIn: 0.001, wind: 0 });
    }
    for (let i = 0; i < 30; i++) {
      smoke.emit({ pos: ground.clone().add(rndDir().multiplyScalar(rnd(0, 1.5))), vel: dir.clone().multiplyScalar(rnd(3, 18)).add(new THREE.Vector3(rnd(-3, 3), rnd(1, 7), rnd(-3, 3))),
        life: rnd(7, 12), size0: rnd(1, 2), size1: rnd(7, 12), color: smokeCol(rnd(0.82, 0.95)), alpha: rnd(0.5, 0.75), drag: 2.2, buoy: 0.3, fadeIn: 0.02, grow: 0.25 });
    }
    for (let i = 0; i < 16; i++) {
      smoke.emit({ pos: ground.clone(), vel: dir.clone().multiplyScalar(rnd(2, 10)).add(new THREE.Vector3(rnd(-3, 3), rnd(3, 12) * Math.sqrt(size), rnd(-3, 3))),
        life: rnd(3, 6), size0: size, size1: rnd(4, 7) * size, color: dustCol(0.42, 0.35, 0.26, rnd(0.8, 1.1) * (1 - 0.35 * S.mud)),
        alpha: 0.6, drag: 1.6, buoy: -0.5, gravity: 3 + 2 * S.mud, fadeIn: 0.02, grow: 0.3 });
    }
    if (DRY) { addDust(pos.x, pos.z, 0.6); hangDust(pos.x, pos.z, 4, 14, 0.7); }
    // after a graze the shell has slowed and the balls leave a little upward of the ground
    const out = dir.clone().add(new THREE.Vector3(0, Math.tan(THREE.MathUtils.degToRad(4)), 0)).normalize();
    return strikes(ground, out, vel.length() * 0.6, balls);
  };

  // H.E.: a ground burst throwing up a column of earth and black smoke.
  // (far: a burst somewhere else on the front, only seen from afar: no flash of light on the ground round
  // it, no clods; it mustn't take the light from your own battery's bursts)
  // The ground decides much of it (src/soil.js; docs/ground-notes.md): in mud the shell is in the ground
  // before it bursts, and the earth smothers it: a column of heavy black mud and big clods, falling back
  // fast, little dust; where the crater goes down into chalk, grey-white chalk in the column and the clods.
  // size: the burst, by the shell (1 the 18-pr's); fill: 'lyddite' for the fumes' colour.
  fx.groundBurst = (pos, size = 1, far = false, fill = 'amatol') => {
    waterBlast(pos, 1.5 * size * size);
    const gy = H(pos.x, pos.z), S = soilAt(pos.x, pos.z), mud = S.mud;
    const chalky = sstep(S.chalk * 0.7, S.chalk * 1.5, 0.45 * Math.pow(size, 1.6));   // (the crater's depth, about)
    if (!far) { farLight.position.copy(pos).setY(gy + 3); farT = 0; farK = size; }
    // the flash: bigger with the charge (its size by the cube root, as the burst's)
    for (let i = 0; i < 8 * size; i++) {
      fire.emit({ pos: pos.clone().setY(gy + size), vel: rndDir().multiplyScalar(rnd(3, 12) * size).setY(rnd(4, 14) * size), life: rnd(0.08, 0.16), size0: 2 * size, size1: 8 * size,
        color: _col.setRGB(16, 9, 4), alpha: 1, drag: 6, buoy: 0, fadeIn: 0.001, wind: 0 });
    }
    for (let i = 0; i < 70 * size; i++) {
      const up = rnd(6, 34) * Math.sqrt(size) * (1 - 0.2 * mud);
      const a = Math.random() * Math.PI * 2, r = rnd(0, 6) * size * (1 - 0.35 * mud);
      const dark = rnd(0.12, 0.3), k = Math.random();
      // (in dry country a column of brown dust, a little dark smoke in it, slower to fall and longer to clear)
      smoke.emit({ pos: pos.clone().add(new THREE.Vector3(Math.cos(a) * r * 0.3, rnd(0, 2), Math.sin(a) * r * 0.3)),
        vel: new THREE.Vector3(Math.cos(a) * r, up, Math.sin(a) * r), life: DRY ? rnd(10, 20) : rnd(5, 11) * (1 - 0.3 * mud), size0: rnd(1.5, 3), size1: DRY ? rnd(10, 20) : rnd(7, 15),
        color: DRY ? (k < 0.15 ? _col.setRGB(dark * 1.3, dark * 1.2, dark * 1.05) : dustCol(DUST[0], DUST[1], DUST[2], rnd(0.75, 1.05)))
          : k < 0.5 ? _col.setRGB(dark, dark * 0.95, dark * 0.9).multiplyScalar(1 - 0.3 * mud) : k < 0.5 + 0.35 * chalky ? dustCol(0.7, 0.68, 0.63, rnd(0.85, 1.05))
          : dustCol(0.42, 0.35, 0.26, rnd(0.7, 1.1) * (1 - 0.45 * mud)),
        alpha: rnd(0.6, 0.9), drag: 1.4, buoy: DRY ? -0.3 : -0.8, gravity: DRY ? 1.6 : 4 + 3 * mud, fadeIn: 0.02, grow: 0.3 });
    }
    if (DRY) { addDust(pos.x, pos.z, far ? 0.5 : 1); hangDust(pos.x, pos.z, far ? 3 : 8, 30 * size, size); }
    for (let i = 0; i < 30 * (1 - 0.6 * mud); i++) {
      const a = Math.random() * Math.PI * 2;
      smoke.emit({ pos: pos.clone().setY(gy + 0.5), vel: new THREE.Vector3(Math.cos(a) * rnd(10, 30) * size, rnd(0, 3), Math.sin(a) * rnd(10, 30) * size),
        life: DRY ? rnd(10, 18) : rnd(4, 8), size0: 2, size1: DRY ? rnd(12, 20) : rnd(8, 14), color: DRY ? dustCol(DUST[0], DUST[1], DUST[2], rnd(0.85, 1.05)) : _col.setRGB(0.5, 0.44, 0.34).multiplyScalar(1 - 0.55 * mud), alpha: 0.5, drag: 2, buoy: 0.1, fadeIn: 0.05, grow: 0.3 });
    }
    if (far) return;
    // clods (more and bigger out of mud, and some of them chalk)
    const from = pos.clone().setY(gy + 0.5);
    for (let i = 0; i < 24 * size * (1 + 0.8 * mud); i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(4, 18) * (1 - 0.3 * mud);
      clods.add(from, _hv.set(Math.cos(a) * sp, rnd(8, 30), Math.sin(a) * sp), rndDir().multiplyScalar(rnd(2, 8)), rnd(0.08, 0.32) * (1 + 0.35 * mud), 14,
        Math.random() < 0.6 * chalky ? CLOD_CHALK : Math.random() < mud ? CLOD_MUD : CLOD_EARTH);
    }
    fumes.push({ x: pos.x, z: pos.z, t: 0, acc: 0, k: size, lyd: fill === 'lyddite' });
  };
  // What is left after the column has blown away: the burnt explosive's fumes, thin and grey (yellowish from
  // lyddite), hanging low in the crater and drifting off with the wind for half a minute or so. Not a fire:
  // nothing goes on burning; a burst that only half went off smoked longer (not modelled). (ASSUMED: how
  // long and how thick, docs/ground-notes.md.)
  const fumes = [];
  const FUME_T = 30;
  const fumeOn = (dt) => {
    for (let i = fumes.length - 1; i >= 0; i--) {
      const f = fumes[i];
      f.t += dt;
      if (f.t > FUME_T) { fumes.splice(i, 1); continue; }
      f.acc += dt * 2.2 * f.k * Math.exp(-f.t / 9) * sstep(0, 3, f.t);   // (from as the column clears)
      while (f.acc >= 1) {
        f.acc -= 1;
        const a = Math.random() * Math.PI * 2, r = Math.random() * 0.8 * f.k, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, g = rnd(0.3, 0.42);
        smoke.emit({ pos: _hp.set(x, H(x, z) + rnd(-0.2, 0.4), z), vel: _hv.set(rnd(-0.2, 0.2), rnd(0.2, 0.6), rnd(-0.2, 0.2)),
          life: rnd(8, 13), size0: rnd(0.6, 1.2) * f.k, size1: rnd(3.5, 6) * f.k, color: f.lyd ? _col.setRGB(g * 1.08, g * 1.02, g * 0.72) : _col.setRGB(g, g * 0.97, g * 0.93),
          alpha: rnd(0.1, 0.18), drag: 0.8, buoy: 0.1, gravity: 0, fadeIn: 0.6, grow: 0.45, wind: 1 });
      }
    }
  };

  // Gas shell: the small burster down the middle splits the case with a dull pop rather than a crash,
  // throwing up a little earth and a puff of white mist. The liquid filling, spilled and broken into
  // droplets, goes on giving off vapour for a while: a low, pale, faintly yellowish cloud that lies in
  // the hollows, spreads and drifts with the wind for a minute or more. (Phosgene itself is all but
  // colourless; what was seen was the mist of the burst and the vapour condensing in the cold air.)
  const clouds = [];
  // size: the 6-in's shell held about three times the 4.5-in's (by weight, ASSUMED): a bigger puff, and more liquid to evaporate
  fx.gasBurst = (pos, size = 1) => {
    const gy = H(pos.x, pos.z);
    for (let i = 0; i < 2; i++) {
      fire.emit({ pos: pos.clone().setY(gy + 0.5), vel: rndDir().multiplyScalar(rnd(1, 3)).setY(rnd(1, 3)), life: rnd(0.05, 0.09), size0: 0.6, size1: 2.2,
        color: _col.setRGB(10, 7, 4), alpha: 0.8, drag: 6, buoy: 0, fadeIn: 0.001, wind: 0 });
    }
    // the burst: a squat puff of white mist and a little earth
    for (let i = 0; i < 26 * size * size; i++) {
      const a = Math.random() * Math.PI * 2, r = rnd(1, 6) * size;
      smoke.emit({ pos: pos.clone().setY(gy + rnd(0.3, 1.2)), vel: _hv.set(Math.cos(a) * r, rnd(1, 7) * size, Math.sin(a) * r),
        life: rnd(6, 11), size0: rnd(0.8, 1.6) * size, size1: rnd(5, 9) * size, color: _col.setRGB(0.86, 0.87, 0.8).multiplyScalar(rnd(0.92, 1.03)),
        alpha: rnd(0.45, 0.7), drag: 2.2, buoy: -0.1, gravity: 0.5, fadeIn: 0.02, grow: 0.3 });
    }
    for (let i = 0; i < 8; i++) {
      smoke.emit({ pos: pos.clone().setY(gy + 0.4), vel: _hv.set(rnd(-2, 2), rnd(2, 6), rnd(-2, 2)), life: rnd(3, 5), size0: 0.6, size1: rnd(2.5, 4),
        color: dustCol(0.45, 0.38, 0.28, rnd(0.8, 1.1)), alpha: 0.6, drag: 2, buoy: -0.5, gravity: 3, fadeIn: 0.02, grow: 0.3 });
    }
    const from = pos.clone().setY(gy + 0.3);
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(1, 5);
      clods.add(from, _hv.set(Math.cos(a) * sp, rnd(3, 9), Math.sin(a) * sp), rndDir().multiplyScalar(rnd(2, 6)), rnd(0.06, 0.16));
    }
    clouds.push({ x: pos.x, z: pos.z, t: 0, acc: 0, k: size });
  };
  const CLOUD_T = 40;
  const gasClouds = (dt, wind) => {
    for (let i = clouds.length - 1; i >= 0; i--) {
      const c = clouds[i];
      c.t += dt;
      if (c.t > CLOUD_T) { clouds.splice(i, 1); continue; }
      // the source drifts a little with the wind as well (the wetted ground stays, the vapour moves)
      c.x += wind.x * dt * 0.15; c.z += wind.z * dt * 0.15;
      c.acc += dt * 8 * c.k * c.k * Math.exp(-c.t / 14);    // puffs per second, falling off as the liquid evaporates
      while (c.acc >= 1) {
        c.acc -= 1;
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (2 + c.t * 0.4) * c.k;
        const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        const k = rnd(0.9, 1.04);
        smoke.emit({ pos: _hp.set(x, H(x, z) + rnd(0.6, 1.6), z), vel: _hv.set(Math.cos(a) * rnd(0.2, 0.8), 0, Math.sin(a) * rnd(0.2, 0.8)),
          life: rnd(30, 50), size0: rnd(2, 3.5), size1: rnd(11, 19), color: _col.setRGB(0.8 * k, 0.82 * k, 0.69 * k),
          alpha: rnd(0.24, 0.36), drag: 0.5, buoy: 0.04, gravity: 0.12, fadeIn: 2.5, grow: 0.5, wind: 0.85, rotVel: (Math.random() - 0.5) * 0.15 });
      }
    }
  };
  fx.gasClouds = clouds;

  // Flares over the lines at night. Very lights, fired from a pistol, climb to about 250 ft and burn
  // for some seconds as they arc over and fall; the German parachute flares hang and drift down slowly,
  // lighting no man's land for half a minute. Each is a hard white star with a thin trail of smoke, and
  // the brightest one lights the ground under it.
  const flares = [];
  let FLARE_I = 25000;
  fx.setFlareI = (v) => { FLARE_I = v; };   // (for tuning)
  // colour: white (the usual), or 'red' / 'green' for signals (the SOS)
  const FLARE_COL = { white: [13, 15, 16], red: [18, 3.5, 2.5], green: [3.5, 16, 5] };
  fx.flare = (pos, vel, parachute = false, colour = 'white') => {
    flares.push({ p: pos.clone(), v: vel.clone(), t: 0, life: parachute ? 24 + Math.random() * 10 : 8 + Math.random() * 3, chute: parachute, k: 0.8 + Math.random() * 0.4, col: FLARE_COL[colour] || FLARE_COL.white, signal: colour !== 'white' });
  };
  fx.flareCount = () => flares.length;
  const burnFlares = (dt, wind) => {
    let best = null, bestI = 0;
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i];
      f.t += dt;
      if (f.t > f.life) { flares.splice(i, 1); continue; }
      // a parachute opens at the top of the climb and lets it down at a couple of feet a second
      const falling = f.v.y < 0;
      if (f.chute && falling) { f.v.y = Math.max(f.v.y - 9.8 * dt, -0.8); f.v.x += (wind.x - f.v.x) * dt * 0.5; f.v.z += (wind.z - f.v.z) * dt * 0.5; }
      else { const drag = Math.exp(-0.25 * dt); f.v.multiplyScalar(drag); f.v.y -= 9.8 * dt; }
      f.p.addScaledVector(f.v, dt);
      const g = H(f.p.x, f.p.z);
      if (f.p.y < g + 0.5) { flares.splice(i, 1); continue; }
      // burning: bright for most of its life, guttering at the end
      const glow = f.k * Math.min(1, f.t / 0.4) * (1 - Math.pow(Math.max(0, (f.t - f.life * 0.8) / (f.life * 0.2)), 2));
      const sz = f.signal ? 2 : 1;   // (signal lights: bigger and brighter, to be seen from the guns)
      fire.emit({ pos: f.p, vel: _hv.set(0, 0, 0), life: 0.12, size0: 4.5 * glow * sz, size1: 5 * glow * sz, color: _col.setRGB(...f.col), alpha: glow, drag: 0, buoy: 0, fadeIn: 0.001, wind: 0 });
      // and the glare round it in the night air
      fire.emit({ pos: f.p, vel: _hv.set(0, 0, 0), life: 0.12, size0: 34 * glow, size1: 36 * glow, color: f.signal ? _col.setRGB(f.col[0] / 24, f.col[1] / 24, f.col[2] / 24) : _col.setRGB(0.55, 0.62, 0.7), alpha: 0.3 * glow, drag: 0, buoy: 0, fadeIn: 0.001, wind: 0 });
      if (Math.random() < dt * 14) smoke.emit({ pos: f.p, vel: _hv.set(0, 0.3, 0), life: 6, size0: 0.4, size1: 2.5, color: _col.setRGB(0.75, 0.75, 0.72), alpha: 0.18, drag: 1, buoy: 0.1, fadeIn: 0.1, grow: 0.4 });
      if (glow > bestI) { bestI = glow; best = f; }
    }
    if (best) { flareLight.position.copy(best.p); flareLight.intensity = FLARE_I * bestI * (0.15 + 0.85 * fx.night); }
    else flareLight.intensity = 0;
  };

  // Smoke going up from places burning or smouldering along the enemy's lines and in the village: a slow,
  // thick plume from each, leaning over with the wind. (points: Vector3s on the ground; [] for none)
  const plumes = [];
  fx.setPlumes = (points) => {
    plumes.length = 0;
    for (const p of points) plumes.push({ p: p.clone(), t: Math.random() * 3, every: rnd(1.0, 1.6), k: rnd(0.7, 1.25) });
  };
  const risePlumes = (dt) => {
    for (const pl of plumes) {
      pl.t -= dt;
      if (pl.t > 0) continue;
      pl.t = pl.every * rnd(0.7, 1.3);
      const k = pl.k, g = rnd(0.18, 0.28);
      smoke.emit({ pos: _hp.set(pl.p.x + rnd(-2, 2), pl.p.y + rnd(0.5, 2), pl.p.z + rnd(-2, 2)), vel: _hv.set(rnd(-0.3, 0.3), rnd(2, 3.5), rnd(-0.3, 0.3)),
        life: rnd(60, 80), size0: rnd(8, 12) * k, size1: rnd(60, 90) * k, color: _col.setRGB(g, g * 0.96, g * 0.92),
        alpha: rnd(0.45, 0.6), drag: 0.3, buoy: 0.9, fadeIn: 2, grow: 0.5 });
    }
  };

  // rdt: real seconds. A flash is over in a few thousandths of a second, far quicker than it is drawn,
  // so in slow motion flashes and fireballs still fade at no less than half their real-time rate
  // (otherwise a burst slowed twenty times would light the whole field for seconds).
  fx.update = (dt, camera, wind, rdt = dt) => {
    const flashDt = Math.max(dt, rdt * 0.5);
    flyBalls(dt);
    settleDust(dt, wind);
    gasClouds(dt, wind);
    fumeOn(dt);
    risePlumes(dt);
    burnFlares(dt, wind);
    flowTrickles(dt);
    smoke.update(dt, camera, wind);
    fire.update(flashDt, camera, wind);
    bodies.update(dt);
    clods.update(dt);
    flashT += flashDt; farT += flashDt;
    flashLight.intensity = flashT < 0.2 ? 1200 * Math.exp(-flashT * 45) : 0;
    farLight.intensity = farT < 0.3 ? 2e5 * farK * farK * Math.exp(-farT * 25) * (0.15 + 0.25 * fx.night) : 0;   // by night the eye (and the exposure) is far more sensitive
  };
  return fx;
}

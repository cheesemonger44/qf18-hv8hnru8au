// Smoke from the dug-outs' stoves and the braziers in the trenches, at dawn and at dusk, when the men
// cooked and brewed tea and warmed themselves. Smoke drew the enemy's eye, so orders kept it down: "as little
// smoke as possible is made by the cooks' fires", and no cooking in the front line (TRENCH-ORDERS); the
// braziers burned coke or charcoal, which give off little (TRENCH-ORDERS: half a pound of charcoal a man in
// the trenches; a coke brazier, ROYAL-FUSILIERS). So only thin wisps, from the dug-outs behind the line
// and the support and reserve trenches, rising and leaning with the wind. The hours, how many fires and how
// much smoke are ASSUMED.
//
// All of it one draw: each source sends up a dozen puffs in turn, their paths worked out in the shader from
// the time and the wind (src/wind.js), so nothing is done for them on the CPU each frame but a few numbers.
import * as THREE from 'three';
import { windUniforms } from './wind.js';
import { sunAt } from './sky.js';
import { MAP } from './maps.js';

const PUFFS = 12, LIFE = 16;

// sources: [{ x, y, z, k }] (y: where the smoke leaves the pipe or the trench; k: how much, 0–1)
export function buildStoves(scene, sources) {
  if (!sources.length) return { update() {} };
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const n = sources.length * PUFFS, src = new Float32Array(n * 4), seed = new Float32Array(n);
  sources.forEach((s, i) => {
    const r = Math.sin(i * 12.9898 + s.x * 0.0078) * 43758.5453, ph = r - Math.floor(r);
    for (let p = 0; p < PUFFS; p++) {
      const j = i * PUFFS + p;
      src[j * 4] = s.x; src[j * 4 + 1] = s.y; src[j * 4 + 2] = s.z; src[j * 4 + 3] = s.k ?? 1;
      seed[j] = (p + ph) / PUFFS;
    }
  });
  g.setAttribute('aSrc', new THREE.InstancedBufferAttribute(src, 4));
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  g.instanceCount = n;
  const u = {
    uTime: { value: 0 }, uOn: { value: 0 }, uLight: { value: 1 },
    uWindDir: windUniforms.uWindDir, uWindStr: windUniforms.uWindStr,
    ...THREE.UniformsLib.fog,
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: true,
    vertexShader: /* glsl */`
      attribute vec4 aSrc; attribute float aSeed;
      uniform float uTime, uOn; uniform vec2 uWindDir; uniform float uWindStr;
      varying vec2 vUv; varying float vA;
      #include <fog_pars_vertex>
      void main() {
        float age = fract(uTime / ${LIFE.toFixed(1)} + aSeed);
        float h = fract(sin(aSeed * 91.7 + aSrc.x * 0.13) * 4375.85);
        // up from the pipe, slowing as it cools, bent over by the wind, wandering a little
        float rise = 9.0 * (1.0 - pow(1.0 - age, 1.6));
        vec3 p = aSrc.xyz + vec3(0.0, rise, 0.0);
        p.xz += uWindDir * (uWindStr * 0.7 + 0.25) * age * 14.0;
        p.xz += vec2(sin(age * 7.0 + h * 6.0), cos(age * 5.0 + h * 4.0)) * age * 1.2;
        float size = (0.3 + age * 2.6) * (0.8 + 0.4 * h);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        mv.xy += position.xy * size;
        gl_Position = projectionMatrix * mv;
        vUv = uv;
        vA = uOn * aSrc.w * smoothstep(0.0, 0.08, age) * pow(1.0 - age, 1.4) * 0.42;
        vec4 mvPosition = mv;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uLight;
      varying vec2 vUv; varying float vA;
      #include <fog_pars_fragment>
      void main() {
        vec2 d = vUv - 0.5;
        float a = exp(-dot(d, d) * 14.0) * vA;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vec3(0.4, 0.41, 0.44) * uLight, a);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.name = 'stove smoke'; mesh.renderOrder = 2;
  scene.add(mesh);
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return {
    mesh,
    update(dt, tod) {
      u.uTime.value += dt;
      // the morning fires from first light until about breakfast; fewer at dusk
      const dawn = sstep(4.8, 5.8, tod) * (1 - sstep(7.6, 8.8, tod)), dusk = 0.6 * sstep(17.4, 18.2, tod) * (1 - sstep(19.6, 20.6, tod));
      u.uOn.value = Math.max(dawn, dusk);
      const sun = sunAt(tod, MAP.date);
      u.uLight.value = 0.12 + 0.88 * sstep(-4, 15, sun.elev);   // (lit as the land is: dim in the half-light)
      mesh.visible = u.uOn.value > 0.001;
    },
  };
}

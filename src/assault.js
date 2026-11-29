// British infantry going over behind the creeping barrage: two waves in extended order, a few paces
// between men, walking forward and keeping a set distance behind the line of bursts.
// The figures are simple; their legs swing as they walk (in the vertex shader, from each man's own pace).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './ground.js';
import { mulberry } from './environment.js';

// One man, feet at the origin, facing −z (towards the enemy). Legs carry aLeg = ±1 and swing about the hip.
function tommyGeometry() {
  const parts = [];
  // linear colours: khaki serge, 1908 pattern webbing, a steel helmet painted khaki-green, leather, skin
  const khaki = new THREE.Color(0.13, 0.105, 0.055), web = new THREE.Color(0.3, 0.27, 0.17), helmet = new THREE.Color(0.075, 0.075, 0.045);
  const boot = new THREE.Color(0.03, 0.022, 0.015), skin = new THREE.Color(0.32, 0.19, 0.13), wood = new THREE.Color(0.11, 0.06, 0.03), steel = new THREE.Color(0.12, 0.12, 0.12);
  const add = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0, leg = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), l = new Float32Array(n).fill(leg);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('aLeg', new THREE.BufferAttribute(l, 1));
    parts.push(g);
  };
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.15, 0.48, 0.16), khaki, s * 0.1, 0.66, 0, 0, 0, 0, s);         // thighs (and trousers)
    add(new THREE.BoxGeometry(0.12, 0.34, 0.13), khaki, s * 0.1, 0.27, 0, 0, 0, 0, s);         // puttees
    add(new THREE.BoxGeometry(0.12, 0.1, 0.24), boot, s * 0.1, 0.05, -0.04, 0, 0, 0, s);       // boots
  }
  add(new THREE.BoxGeometry(0.42, 0.58, 0.24), khaki, 0, 1.2, 0, 0.12);                         // body, leaning into the walk
  add(new THREE.BoxGeometry(0.44, 0.06, 0.27), web, 0, 0.98, 0);                                 // belt
  add(new THREE.BoxGeometry(0.36, 0.13, 0.08), web, 0, 1.08, -0.15);                             // ammunition pouches
  add(new THREE.BoxGeometry(0.3, 0.3, 0.12), web, 0, 1.22, 0.18, 0.12);                          // haversack on the back
  add(new THREE.BoxGeometry(0.22, 0.2, 0.1), web, 0, 1.25, -0.18, 0.12);                         // small box respirator on the chest
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.5, 0.03), web, s * 0.12, 1.25, 0.02, 0.12);   // braces
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.1, 0.5, 0.11), khaki, s * 0.25, 1.15, -0.12, -0.55, 0, s * 0.12);   // arms forward
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.08, 0.09, 0.09), skin, s * 0.16, 0.98, -0.33);  // hands
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6), skin, 0, 1.53, -0.04);                     // neck
  add(new THREE.SphereGeometry(0.1, 8, 6), skin, 0, 1.62, -0.05);                                // head
  // the steel helmet (Brodie pattern): a shallow bowl with a wide brim
  add(new THREE.SphereGeometry(0.13, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2.4), helmet, 0, 1.67, -0.05, 0.1);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12), helmet, 0, 1.68, -0.05, 0.1);
  // rifle at the port, bayonet fixed, across the body
  add(new THREE.BoxGeometry(0.04, 0.05, 1.15), wood, 0.02, 1.08, -0.38, 0.75, 0.55, 0);
  add(new THREE.BoxGeometry(0.02, 0.02, 0.42), steel, -0.2, 1.53, -0.62, 0.75, 0.55, 0);
  const g = mergeGeometries(parts, false);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// front: { x0, x1 } across the front; startZ(x): where they start (the British front trench)
export function buildAssault(scene, { x0, x1, startZ }) {
  const rand = mulberry(1918);
  const men = [];
  const GAP = 4.5;   // paces between men in extended order
  for (let wave = 0; wave < 2; wave++) {
    for (let x = x0; x <= x1; x += GAP) {
      const mx = x + (rand() - 0.5) * 1.6 + (wave ? GAP / 2 : 0);
      men.push({ wave, x: mx, back: wave * 45 + (rand() - 0.5) * 6, z: 0, y: 0, pace: 0.9 + rand() * 0.25, phase: rand() * 6.28, v: 0, yaw: (rand() - 0.5) * 0.15 });
    }
  }
  const N = men.length;
  const geo = tommyGeometry();
  const walk = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);   // (phase, stride)
  geo.setAttribute('aWalk', walk);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLeg;\nattribute vec2 aWalk;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aLeg != 0.0) {
          float a = sin(aWalk.x + (aLeg > 0.0 ? 0.0 : 3.14159)) * 0.42 * aWalk.y;
          float hip = 0.9, dy = transformed.y - hip, c = cos(a), s = sin(a);
          transformed.yz = vec2(hip + dy * c - transformed.z * s, dy * s + transformed.z * c);
        }`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const pose = (i) => {
    const m = men[i];
    _q.setFromAxisAngle(Y, m.yaw);
    mesh.setMatrixAt(i, _m.compose(_p.set(m.x, m.y, m.z), _q, _s));
    walk.setXY(i, m.phase, Math.min(1, m.v / 0.6));
  };
  const A = {
    mesh, men, total: N,
    // back in the trench, waiting for zero
    reset() {
      for (const m of men) { m.z = startZ(m.x) + 1.5 + m.wave * 8; m.y = H(m.x, m.z) - 1.2; m.v = 0; }
      men.forEach((m, i) => pose(i));
      mesh.instanceMatrix.needsUpdate = true; walk.needsUpdate = true;
      mesh.visible = true;
    },
    hide() { mesh.visible = false; },
    // lineZ(x): the line the leading wave keeps to (its men never go beyond it); go: whether they are
    // advancing yet. dt: simulation seconds. Returns the leading wave's mean z.
    update(dt, lineZ, go) {
      if (!mesh.visible) return 0;
      let sum = 0, n = 0;
      for (let i = 0; i < N; i++) {
        const m = men[i];
        const goal = lineZ(m.x) + m.back;
        const gap = m.z - goal;   // how far he still has to go (towards −z)
        const want = go && gap > 0.5 ? Math.min(1.25, 0.25 + gap * 0.05) * m.pace : 0;
        m.v += (want - m.v) * Math.min(1, dt * 1.5);
        m.z -= m.v * dt;
        const ground = H(m.x, m.z);
        // climbing out of the trench at zero
        m.y = !go && m.v < 0.01 ? Math.min(m.y, ground) : m.y < ground ? Math.min(ground, m.y + dt * 0.8) : ground;
        m.phase += m.v * dt * 4.2;
        if (m.wave === 0) { sum += m.z; n++; }
        pose(i);
      }
      mesh.instanceMatrix.needsUpdate = true; walk.needsUpdate = true;
      return n ? sum / n : 0;
    },
  };
  return A;
}

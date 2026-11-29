// A company of German infantry caught in the open: three platoons moving up the track to their lines in
// column, four abreast, with their officers. Every shrapnel ball is flown through them (effects.js asks
// `test` for each step of each ball near the column), and the blast of H.E. reaches out round its burst.
// A man hit hard enough falls; the rest stay on their feet.
import * as THREE from 'three';
import { H } from './ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLUMN } from './front.js';
import { ENEMY } from './maps.js';
import { trackX } from './landscape.js';
import { mulberry } from './environment.js';

const STAND_R = 0.24, STAND_H = 1.72;          // a standing man, as the balls see him
const KILL_SPEED = 115;                        // m/s: ~60 ft-lb in a 41-to-the-lb ball, the period's figure for disabling a man

// One figure, feet at the origin, facing +z (the way he is marching, towards the British lines).
function soldierGeometry() {
  const parts = [];
  // linear colours: field grey cloth, blackened leather, weathered steel; or, for the Ottoman army (the dry
  // hills map), khaki-drab cloth and the cloth-wrapped kabalak instead of a steel helmet
  const OTT = ENEMY === 'Turkish';
  const coat = OTT ? new THREE.Color(0.12, 0.1, 0.06) : new THREE.Color(0.085, 0.092, 0.072), dark = new THREE.Color(0.022, 0.019, 0.016), skin = new THREE.Color(0.30, 0.18, 0.12);
  const helmet = OTT ? new THREE.Color(0.13, 0.11, 0.07) : new THREE.Color(0.07, 0.075, 0.065), kit = new THREE.Color(0.05, 0.038, 0.025), wood = new THREE.Color(0.075, 0.045, 0.022);
  const add = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.14, 0.5, 0.15), coat, s * 0.1, 0.62, 0);                      // thighs
    add(new THREE.BoxGeometry(0.13, 0.36, 0.14), dark, s * 0.1, 0.2, 0.01);                   // marching boots
    add(new THREE.BoxGeometry(0.1, 0.56, 0.12), coat, s * 0.27, 1.12, 0.01, 0, 0, s * 0.06);  // arms
    add(new THREE.BoxGeometry(0.08, 0.08, 0.09), skin, s * 0.29, 0.8, 0.02);                  // hands
  }
  add(new THREE.BoxGeometry(0.44, 0.3, 0.27), coat, 0, 0.84, 0);                              // skirts of the greatcoat
  add(new THREE.BoxGeometry(0.42, 0.56, 0.25), coat, 0, 1.2, 0);                              // body
  add(new THREE.BoxGeometry(0.45, 0.06, 0.28), kit, 0, 1.0, 0);                               // belt
  add(new THREE.BoxGeometry(0.3, 0.07, 0.07), kit, 0, 1.0, 0.15);                             // ammunition pouches
  add(new THREE.BoxGeometry(0.32, 0.34, 0.14), kit, 0, 1.24, -0.19);                          // pack, with the rolled coat
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 6).rotateZ(Math.PI / 2), helmet, 0, 1.44, -0.19);
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6), skin, 0, 1.52, 0);                      // neck
  add(new THREE.SphereGeometry(0.1, 8, 6), skin, 0, 1.6, 0.01);                               // head
  if (OTT) {
    // the kabalak: a cloth wound round a light frame, like a small, brimless turban
    add(new THREE.CylinderGeometry(0.115, 0.12, 0.12, 10), helmet, 0, 1.67, 0);
    add(new THREE.SphereGeometry(0.115, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0, 1.73, 0);
  } else {
    // steel helmet (Stahlhelm, issued along the Somme front in the summer of 1916): deep crown, flared skirt
    add(new THREE.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0, 1.63, 0);
    add(new THREE.CylinderGeometry(0.15, 0.17, 0.07, 10, 1, true), helmet, 0, 1.6, -0.01);
  }
  // rifle slung on the right shoulder, muzzle up
  add(new THREE.BoxGeometry(0.035, 1.25, 0.05), wood, 0.19, 1.08, -0.1, 0.18, 0, -0.08);
  const g = mergeGeometries(parts, false);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function buildInfantry(scene) {
  const rand = mulberry(1914);
  // the column: three platoons of sixteen ranks of four, a few paces between platoons, an officer at the
  // head of each and the company commander out in front
  const men = [];
  const RANK = 1.2, FILE = 0.75, GAP = 4.5;
  const len = 48 * RANK + 2 * GAP;
  const z0 = COLUMN.z + len / 2;   // the head of the column, towards the British
  const at = (z, off) => ({ x: trackX(z) + off, y: H(trackX(z) + off, z), z });
  for (let p = 0; p < 3; p++) {
    for (let r = 0; r < 16; r++) {
      const z = z0 - (p * 16 + r) * RANK - p * GAP;
      for (let f = 0; f < 4; f++) {
        const q = at(z + (rand() - 0.5) * 0.25, (f - 1.5) * FILE + (rand() - 0.5) * 0.12);
        men.push({ ...q, yaw: (rand() - 0.5) * 0.12 });
      }
    }
    const lead = at(z0 - p * (16 * RANK + GAP) + 2.0, -2.0);
    men.push({ ...lead, yaw: (rand() - 0.5) * 0.2 });
  }
  men.push({ ...at(z0 + 6, 0.4), yaw: 0 });
  const N = men.length;

  const geo = soldierGeometry();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  // state: 0 standing, 3 falling hit, 4 casualty
  const st = new Uint8Array(N), th = new Float32Array(N), th0 = new Float32Array(N), th1 = new Float32Array(N);
  const anim = new Float32Array(N), dur = new Float32Array(N), yaw = new Float32Array(N), yaw0 = new Float32Array(N), yaw1 = new Float32Array(N);
  const shade = new Float32Array(N);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
  const pose = (i) => {
    const m = men[i];
    _e.set(th[i], yaw[i], 0);
    _q.setFromEuler(_e);
    _p.set(m.x, m.y + Math.sin(th[i]) * 0.13, m.z);   // lying, the body rests on its front, not through the ground
    mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
  };
  const tint = (i) => {
    const k = shade[i] * (st[i] >= 3 ? 0.72 : 1);
    mesh.setColorAt(i, _c.setRGB(k, k * (st[i] >= 3 ? 0.93 : 1), k * (st[i] >= 3 ? 0.9 : 1)));
  };
  let casualties = 0, moving = 0;
  const top = Math.max(...men.map((m) => m.y)) + STAND_H;   // nothing flying higher than this can hit anyone
  const inf = { mesh, men, total: N, top, get casualties() { return casualties; }, changed: true, onChange: null };

  inf.reform = () => {
    for (let i = 0; i < N; i++) {
      st[i] = 0; th[i] = 0; anim[i] = 0; dur[i] = 0;
      yaw[i] = men[i].yaw; shade[i] = 0.9 + rand() * 0.18;
      pose(i); tint(i);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    casualties = 0; moving = 0;
    inf.changed = true; inf.onChange && inf.onChange(inf);
  };

  // the area the column covers, for a quick test before looking at any one man
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
  for (const m of men) { bx0 = Math.min(bx0, m.x); bx1 = Math.max(bx1, m.x); bz0 = Math.min(bz0, m.z); bz1 = Math.max(bz1, m.z); }
  const PAD = 0.5;   // a standing man's reach from his feet
  bx0 -= PAD; bx1 += PAD; bz0 -= PAD; bz1 += PAD;
  // men by grid cell of their feet
  const CELL = 2, gw = Math.ceil((bx1 - bx0) / CELL) + 1, gh = Math.ceil((bz1 - bz0) / CELL) + 1;
  const cells = Array.from({ length: gw * gh }, () => []);
  men.forEach((m, i) => cells[Math.floor((m.z - bz0) / CELL) * gw + Math.floor((m.x - bx0) / CELL)].push(i));
  inf.box = { x0: bx0, x1: bx1, z0: bz0, z1: bz1 };

  const hit = (i, dirX, dirZ) => {
    if (st[i] >= 3) return;
    st[i] = 3; anim[i] = 0; dur[i] = 0.35 + rand() * 0.35;
    th0[i] = th[i];
    th1[i] = (Math.PI / 2) * (0.88 + rand() * 0.14);
    // knocked over away from the blow, give or take, and twisted as he goes down
    yaw0[i] = yaw[i];
    // the shortest turn to his new heading
    const away = Math.atan2(dirX, dirZ) + (rand() - 0.5) * 1.6;
    yaw1[i] = yaw[i] + Math.atan2(Math.sin(away - yaw[i]), Math.cos(away - yaw[i]));
    casualties++; moving++;
    inf.changed = true;
    tint(i); mesh.instanceColor.needsUpdate = true;
    inf.onChange && inf.onChange(inf);
  };
  // Does the step of a ball from a to b hit anyone? speed: its speed, m/s. Returns true if the ball stops in a man.
  inf.test = (ax, ay, az, bx, by, bz, speed) => {
    if (Math.min(ay, by) > top) return false;
    if (Math.max(ax, bx) < bx0 || Math.min(ax, bx) > bx1 || Math.max(az, bz) < bz0 || Math.min(az, bz) > bz1) return false;
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
    const cx0 = Math.max(0, Math.floor((Math.min(ax, bx) - PAD - bx0) / CELL)), cx1 = Math.min(gw - 1, Math.floor((Math.max(ax, bx) + PAD - bx0) / CELL));
    const cz0 = Math.max(0, Math.floor((Math.min(az, bz) - PAD - bz0) / CELL)), cz1 = Math.min(gh - 1, Math.floor((Math.max(az, bz) + PAD - bz0) / CELL));
    let best = -1, bestT = 2;
    const circle = (px, pz, r, h, i) => {
      // nearest point of the step's track to (px, pz), on the ground plan, and the ball's height there
      let t = ((px - ax) * dx + (pz - az) * dz) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t - px, qz = az + dz * t - pz;
      if (qx * qx + qz * qz > r * r) return;
      const y = ay + (by - ay) * t - men[i].y;
      if (y < 0 || y > h) return;
      if (t < bestT) { bestT = t; best = i; }
    };
    for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
      for (const i of cells[cz * gw + cx]) {
        if (st[i] === 4 || st[i] === 3) continue;   // the dead are not counted twice
        circle(men[i].x, men[i].z, STAND_R, STAND_H, i);
      }
    }
    if (best < 0) return false;
    if (speed >= KILL_SPEED || Math.random() < speed / KILL_SPEED * 0.35) hit(best, dx, dz);
    return true;
  };

  // H.E.: the blast and the splinters of the shell, which fly out all round. size: 1 for the 18-pdr's
  // shell, more for the howitzer's.
  inf.blast = (p, size = 1) => {
    if (Math.hypot(p.x - COLUMN.x, p.z - COLUMN.z) > 200) return;
    // the 18-pdr's H.E. had a small filling and broke into few large pieces: deadly close to, patchy beyond
    const r0 = 3 * size, r1 = 16 * size;
    for (let i = 0; i < N; i++) {
      if (st[i] >= 3) continue;
      const m = men[i], d = Math.hypot(m.x - p.x, m.z - p.z);
      if (d > r1) continue;
      const k = d < r0 ? 0.85 : 0.85 * Math.pow(1 - (d - r0) / (r1 - r0), 2);
      if (Math.random() < k) hit(i, m.x - p.x, m.z - p.z);
    }
  };

  // dt: simulation seconds. Returns true if anyone moved (the shadow map then needs redrawing).
  inf.update = (dt) => {
    if (!moving) return false;
    let any = false;
    for (let i = 0; i < N; i++) {
      const s = st[i];
      if (s !== 3) continue;
      anim[i] = Math.min(1, anim[i] + dt / dur[i]);
      const k = anim[i];
      const e = k * k;   // slow to start, fast at the end: a hit man drops
      th[i] = th0[i] + (th1[i] - th0[i]) * e;
      yaw[i] = yaw0[i] + (yaw1[i] - yaw0[i]) * Math.min(1, k * 1.6);
      pose(i); any = true;
      if (k >= 1) { st[i] = 4; moving--; }
    }
    if (any) { mesh.instanceMatrix.needsUpdate = true; inf.changed = true; }
    return any;
  };

  inf.reform();
  return inf;
}

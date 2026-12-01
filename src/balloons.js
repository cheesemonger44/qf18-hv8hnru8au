// Kite balloons: observation balloons on a steel cable, flown behind both sides' lines, on the skyline of
// every photograph of the Western Front from 1915.
//
// What they were for. Above all, artillery observation: "the most important activity concerned shell
// spotting", finding the enemy's guns and telling the artillery where they were so that it could
// engage them (Western Front Association, "Observation balloons on the Western Front", 2008). A
// section commander on the Somme spent "14 hours aloft observing for the artillery" (WFA,
// "Balloonatics", 2021). The observers reported by telephone, the line running down the cable. After the
// Somme an artillery officer was posted to each of the R.F.C.'s balloon sections (Maj.-Gen. Birch's
// proposal, November 1916; Wikipedia, "Kite balloon", citing the R.F.C. history); before that the observers
// were R.F.C. officers. docs/ground-notes.md has the notes.
//
// As drawn:
//   · two observers in the basket (the usual crew of two), one at his field glasses and one on the
//     telephone; a parachute pack hung outside the basket for each (the R.F.C.'s observers had static-line
//     parachutes from 1915–16, the "Guardian Angel" among them; WFA 2008)
//   · about 3 miles behind the front line, about 3,000–3,300 ft up (WFA 2008: "3 miles behind the front
//     line trenches", "between 1,000 and 1,500 metres (3,000 and 4,000 feet)")
//   · the cable from a winch on a 3-ton lorry, powered by its petrol engine (WFA 2008); the balloon rides
//     downwind of it, nose into the wind
//   · its type by the date: on the summer map (1 July 1916), the Drachen (Parseval-Sigsfeld) type, a
//     sausage flown steeply nose-up with its steering bag curled round the tail, on both sides: the
//     Caquot, the type that replaced it, was only beginning to reach the R.F.C. (46 built for the British
//     in France between July and November 1916; Wikipedia, "Caquot kite balloon"). On the spring map
//     (April 1917) and in Palestine (October 1917) the British balloons are Caquots: a fatter, streamlined
//     body flown nearly level, with three inflated fins at the tail; the German ones still the Drachen
//     (their copy of the Caquot came later in 1917). Sizes: the Drachen about 65 ft by 27 ft, the Caquot
//     about 92 ft by 32 ft (WFA 2008).
// ASSUMED: where each balloon stands, how many (two each side; WFA has three or four up at once along a
// front), the envelope's colour (WFA: "usually coloured yellow or grey"), how far the cable leans, the
// lorry's shape, the observers' dress (officers' service dress), and the sway.
import * as THREE from 'three';
import { H } from './ground.js';
import { MAP } from './maps.js';
import { zBritish, zGerman } from './front.js';
import { WIND } from './environment.js';
import { Man, KINDS, fieldGlasses } from './crew.js';
import { soldierGeometry, soldierMaterials } from './soldier.js';

const FT = 0.3048, MI = 1609.3;
const Y = new THREE.Vector3(0, 1, 0);

// where each stands: side (B British, G German), x, how far behind its own front line, height
function sites() {
  if (MAP.dry) return [{ side: 'B', x: -600, back: 2.9 * MI, h: 3000 * FT, men: true }];
  return [
    { side: 'B', x: -700, back: 3.0 * MI, h: 3300 * FT, men: true },
    { side: 'B', x: 3900, back: 3.3 * MI, h: 3000 * FT },
    { side: 'G', x: 800, back: 2.9 * MI, h: 2900 * FT },
    { side: 'G', x: -4300, back: 3.1 * MI, h: 3200 * FT },
  ];
}

// (the haze lies thickest near the ground: the line of sight up to a balloon a kilometre up passes through
// much less of it than the same distance along the ground, so a balloon shows on the skyline when the
// ground under it is lost; drawn with about half the fog for its distance, ASSUMED)
const thinFog = (m) => {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  float fogDepthB = vFogDepth * 0.5;
  #ifdef FOG_EXP2
    float fogFactorB = 1.0 - exp(- fogDensity * fogDensity * fogDepthB * fogDepthB);
  #else
    float fogFactorB = smoothstep(fogNear, fogFar, fogDepthB);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactorB);
#endif`); };
  m.customProgramCacheKey = () => 'thinFog';
  return m;
};
const mat = (color, extra = {}) => thinFog(new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...extra }));

// ---- the envelopes (built nose to −z, about the point the rigging hangs from) ----
function drachen(colour) {
  // 65 ft × 27 ft: a cylinder with rounded ends; the steering bag a sausage curled round the lower tail;
  // a tail of small cups on a line, to keep it head to wind
  const g = new THREE.Group(), m = mat(colour, { roughness: 0.75 });
  const L = 65 * FT, R = 13.5 * FT;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(R, L - 2 * R, 10, 20).rotateX(Math.PI / 2), m);
  g.add(body);
  const arc = Math.PI * 1.25;
  const bag = new THREE.Mesh(new THREE.TorusGeometry(R * 1.08, R * 0.36, 10, 24, arc).rotateZ(-Math.PI / 2 - arc / 2), m);
  bag.position.set(0, -R * 0.15, L * 0.36); g.add(bag);
  // side flaps (the "kite" wings that kept it steady across the wind)
  for (const s of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.15, R * 0.7, L * 0.2), m);
    flap.position.set(s * R * 0.98, -R * 0.35, L * 0.18); flap.rotation.z = s * 0.5; g.add(flap);
  }
  const cups = mat(0x3e3c34, { side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 10, 1, true).rotateX(-Math.PI / 2), cups);
    c.position.set(0, -R * 0.6 - i * 0.9, L * 0.5 + 4 + i * 3.4); g.add(c);
  }
  g.userData = { L, R, pitch: 0.52, hang: 26 * FT, belly: -R };   // flown about 30° nose-up
  return g;
}
function caquot(colour) {
  // 92 ft × 32 ft: a streamlined body, fattest a third of the way back, and three inflated fins at the
  // tail, one below and two above, a third of a turn apart
  const g = new THREE.Group(), m = mat(colour, { roughness: 0.75 });
  const L = 92 * FT, R = 16 * FT, pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = t < 0.32 ? Math.sqrt(Math.max(0, 1 - ((0.32 - t) / 0.32) ** 2)) : 1 - 0.72 * Math.pow((t - 0.32) / 0.68, 1.7);
    pts.push(new THREE.Vector2(Math.max(0.01, r * R), -L * 0.4 + t * L));
  }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24).rotateX(Math.PI / 2), m);
  g.add(body);
  for (let k = 0; k < 3; k++) {
    const a = Math.PI + (k * 2 * Math.PI) / 3;          // below, and up either side
    const fin = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m);
    fin.scale.set(R * 0.2, R * 0.75, L * 0.17);
    const rr = R * 0.55;
    fin.position.set(Math.sin(a) * rr, Math.cos(a) * rr, L * 0.47);
    fin.rotation.z = -a;
    g.add(fin);
  }
  g.userData = { L, R, pitch: 0.1, hang: 30 * FT, belly: -R };   // flown nearly level, nose a little up
  return g;
}

// the basket: wicker, about 3 ft by 5 ft and 4 ft deep (WFA 2008)
function basketMesh() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#8a7350'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 4) { x.fillStyle = i % 8 ? '#7a6444' : '#9a8460'; x.fillRect(0, i, 64, 2); }
  for (let i = 0; i < 64; i += 8) { x.fillStyle = 'rgba(40,30,20,0.4)'; x.fillRect(i, 0, 1, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
  const W = 5 * FT, D = 3 * FT, Hh = 4 * FT, wall = 0.04, m = thinFog(new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  const side = (w, d, px, pz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, Hh, d), m); b.position.set(px, Hh / 2, pz); g.add(b); };
  side(W, wall, 0, -D / 2); side(W, wall, 0, D / 2); side(wall, D, -W / 2, 0); side(wall, D, W / 2, 0);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, D), m); floor.position.y = 0.025; g.add(floor);
  // a leather-bound rim, the parachute packs hung outside (one to a man), the telephone and a map board
  const leather = mat(0x3a2616, { roughness: 0.7 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 4), leather); rim.rotation.set(Math.PI / 2, 0, Math.PI / 4); rim.scale.set(W / Math.SQRT2, D / Math.SQRT2, 1); rim.position.y = Hh; g.add(rim);
  // (the packs on the basket's ends, each tied to its man's harness by the static line)
  const pack = mat(0x4e4a3c);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.55, 10), pack); p.position.set(s * (W / 2 + 0.16), Hh - 0.3, 0.05); g.add(p); }
  const tel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.14), mat(0x4a3420, { roughness: 0.8 })); tel.position.set(W * 0.38, Hh - 0.12, -D / 2 + 0.12); g.add(tel);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.4), mat(0xb8b09a)); board.position.set(-W * 0.1, Hh + 0.02, -D / 2 + 0.05); board.rotation.x = -0.4; g.add(board);
  g.userData = { W, D, Hh };
  return g;
}

// the winch lorry: a 3-ton lorry with the drum on its bed (ASSUMED form)
function lorry() {
  const g = new THREE.Group(), body = mat(0x3c3f30), dark = mat(0x161512), steel = mat(0x55524a, { metalness: 0.5, roughness: 0.5 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  box(2.1, 0.25, 6.4, 0, 0.95, 0, dark);              // chassis
  box(2.0, 1.4, 1.5, 0, 1.75, -2.3, body);            // cab and bonnet
  box(2.2, 0.12, 4.2, 0, 1.12, 0.9, body);            // bed
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 16).rotateZ(Math.PI / 2), steel); drum.position.set(0, 1.85, 0.6); g.add(drum);
  box(0.8, 0.8, 0.9, 0.5, 1.6, 2.2, dark);            // the winch's engine
  for (const [x, z] of [[-1, -2.2], [1, -2.2], [-1, 1.8], [1, 1.8]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 14).rotateZ(Math.PI / 2), dark); w.position.set(x, 0.48, z); g.add(w); }
  return g;
}

// a thin line that fades out a little way off (a cable or a rope is lost against the sky well before a
// pixel-wide line would be)
function fadingLine(color, near, far) {
  const m = new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCamD;').replace('#include <project_vertex>', '#include <project_vertex>\nvCamD = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCamD;').replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(${near.toFixed(1)}, ${far.toFixed(1)}, vCamD);`);
  };
  return m;
}

export function buildBalloons(scene) {
  const group = new THREE.Group(); group.name = 'balloons'; scene.add(group);
  const kinds = KINDS(MAP.summer);
  const smats = soldierMaterials();
  const early = MAP.id === 'plain';
  const list = sites().map((s, i) => {
    const front = s.side === 'B' ? zBritish(s.x) : zGerman(s.x);
    const wz = s.side === 'B' ? front + s.back : front - s.back, wx = s.x;
    const winch = new THREE.Vector3(wx, H(wx, wz), wz);
    const truck = lorry(); truck.position.copy(winch); truck.rotation.y = 0.4 + i; group.add(truck);
    const type = s.side === 'G' || early ? 'drachen' : 'caquot';
    const colour = s.side === 'G' ? 0x9c9168 : 0x8e8b7c;
    const env = type === 'drachen' ? drachen(colour) : caquot(colour);
    const rig = new THREE.Group(); rig.add(env); group.add(rig);
    const u = env.userData;
    // the basket hangs below on its rigging; the rigging lines from its corners to the belly
    const basket = basketMesh(); group.add(basket);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(8 * 6), 3)), fadingLine(0x2a2620, 60, 400));
    lines.frustumCulled = false; group.add(lines);
    const cable = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(33 * 3), 3)), fadingLine(0x1e1c18, 80, 500));
    cable.frustumCulled = false; group.add(cable);
    const b = { s, type, winch, rig, env, basket, lines, cable, u, ph: i * 2.3, men: [] };
    // the observers (only in the balloon near the brigade: the others are too far off to make out)
    if (s.men) {
      const k1 = { ...kinds.maj, hat: 'cap', field: false }, k2 = { ...kinds.maj2, hat: 'cap', field: false };
      for (const [j, k] of [k1, k2].entries()) {
        const m = new Man(soldierGeometry(k), smats, 700 + j); m.mesh.castShadow = false;
        group.add(m.mesh); b.men.push(m);
      }
      b.glasses = fieldGlasses(); b.glasses.position.set(0, 0.093, -0.155); b.men[0].b.head.add(b.glasses);
    }
    return b;
  });

  const wHat = new THREE.Vector3(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), e = new THREE.Euler();
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), hook = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  let t = 0;
  // the wind's direction as the balloons follow it: slowly (a balloon on 1,000 m of cable does not swing
  // round with every gust)
  const wSm = new THREE.Vector3().copy(WIND).setY(0);
  if (wSm.lengthSq() < 1e-6) wSm.set(0, 0, -1);
  wSm.normalize();
  const place = (b) => {
    const { s, u } = b;
    // downwind of the winch, the cable leaning about 20° from the upright (ASSUMED), with a slow wander
    wHat.copy(wSm);
    const lean = s.h * 0.36;
    hook.copy(b.winch).addScaledVector(wHat, lean);
    hook.x += 4 * Math.sin(t / 37 + b.ph); hook.z += 4 * Math.sin(t / 43 + b.ph * 1.7); hook.y += s.h + 2 * Math.sin(t / 19 + b.ph);
    // nose into the wind, with a slow swing and pitch
    const yaw = Math.atan2(wHat.x, wHat.z) + 0.07 * Math.sin(t / 23 + b.ph);
    q.setFromAxisAngle(Y, yaw).multiply(qp.setFromAxisAngle(X, u.pitch + 0.025 * Math.sin(t / 9 + b.ph)));
    b.rig.position.copy(hook); b.rig.quaternion.copy(q);
    // the basket hangs straight down below the belly, turning slowly on its ropes
    const bx = hook.x, bz = hook.z, by = hook.y + u.belly - u.hang;
    b.basket.position.set(bx, by, bz); b.basket.rotation.set(0.02 * Math.sin(t / 5 + b.ph), yaw + Math.PI + 0.15 * Math.sin(t / 31 + b.ph), 0.02 * Math.sin(t / 6.3 + b.ph));
    b.basket.updateMatrixWorld(true); b.rig.updateMatrixWorld(true);
    // the rigging: from the basket's corners up to points along the belly
    const bu = b.basket.userData, P = b.lines.geometry.attributes.position;
    const corners = [[-bu.W / 2, -bu.D / 2], [bu.W / 2, -bu.D / 2], [bu.W / 2, bu.D / 2], [-bu.W / 2, bu.D / 2]];
    corners.forEach(([cx, cz], k) => {
      b.basket.localToWorld(tmp.set(cx, bu.Hh + 0.6, cz));
      for (const [j, zz] of [[0, -u.L * 0.15], [1, u.L * 0.1]]) {
        b.rig.localToWorld(tmp2.set(cx * 2.5, u.belly * 0.95, zz));
        const o = (k * 2 + j) * 6; P.setXYZ(o / 3, tmp.x, tmp.y, tmp.z); P.setXYZ(o / 3 + 1, tmp2.x, tmp2.y, tmp2.z);
      }
    });
    P.needsUpdate = true;
    // the cable, sagging a little, from the winch's drum to the rigging
    const C = b.cable.geometry.attributes.position, a = tmp.copy(b.winch).setY(b.winch.y + 2), top = tmp2.set(bx, by + bu.Hh + 0.6, bz);
    for (let i = 0; i <= 32; i++) {
      const f = i / 32, sag = Math.sin(f * Math.PI) * s.h * 0.04;
      C.setXYZ(i, a.x + (top.x - a.x) * f - wHat.x * sag, a.y + (top.y - a.y) * Math.pow(f, 1.08) - sag * 0.3, a.z + (top.z - a.z) * f - wHat.z * sag);
    }
    C.needsUpdate = true;
  };
  // the observers: one at his field glasses, searching the enemy's ground; the other on the telephone,
  // looking where he is told and writing on the map board
  const front = new THREE.Vector3();
  const pose = (b, dt) => {
    const bu = b.basket.userData, floor = b.basket.position.y + 0.05;
    const facing = Math.atan2(-(0 - b.basket.position.x), -((b.s.side === 'B' ? -8000 : 8000) - b.basket.position.z));
    const fq = new THREE.Quaternion().setFromAxisAngle(Y, facing);
    front.set(0, 0, -4000).applyQuaternion(fq).add(b.basket.position); front.y = H(front.x, front.z);
    b.men.forEach((m, j) => {
      m.floor = floor;
      m.root.set((j ? 1 : -1) * bu.W * 0.22, 0, -0.05).applyQuaternion(fq).add(b.basket.position).setY(floor);
      m.yaw = facing; m.lookSet = true; m.lean = 0.12; m.squintBase = 0.3;
      if (!m.cur.root) { m.cur.root = m.root.clone(); m.cur.yaw = facing; }
      if (j === 0) {
        m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.7; m.hand.R.pole = m.hand.L.pole = null;
        m.b.head.localToWorld(m.hand.R.t.set(0.058, 0.082, -0.19)); m.b.head.localToWorld(m.hand.L.t.set(-0.058, 0.082, -0.19));
        const hq = m.b.head.getWorldQuaternion(new THREE.Quaternion()), hx = new THREE.Vector3(1, 0, 0).applyQuaternion(hq), fw = new THREE.Vector3(0, 0.35, -1).applyQuaternion(hq).normalize();
        m.hand.R.dir = fw.clone(); m.hand.R.palm = hx.clone().negate(); m.hand.L.dir = fw.clone(); m.hand.L.palm = hx.clone();
        m.look.copy(front).add(new THREE.Vector3(Math.sin(t * 0.05) * 900, 0, 0).applyQuaternion(fq));
        b.glasses.visible = m.hand.R.w > 0.6;
        m.task = 'searches the enemy’s ground for his guns';
      } else {
        m.hand.L.on = true; m.hand.L.grip = 0.6; m.b.head.localToWorld(m.hand.L.t.set(-0.1, 0.08, 0.0));
        m.hand.R.on = true; m.hand.R.grip = 0.7; m.hand.R.dir = m.hand.R.palm = null;
        const writing = (t % 13) < 5;
        tmp.set(-0.12 + (writing ? Math.sin(t * 7) * 0.02 : 0), bu.Hh + 0.08, -bu.D / 2 + 0.1).applyQuaternion(fq);
        m.hand.R.t.copy(b.basket.position).add(tmp);
        m.look.copy(writing ? m.hand.R.t : front);
        m.task = writing ? 'writes down what is reported' : 'on the telephone to the ground';
      }
      m.update(dt, t);
    });
  };
  list.forEach((b) => { place(b); if (b.men.length) for (let k = 0; k < 40; k++) pose(b, 0.05); });

  return {
    group, list,
    // the camera beside the basket of the balloon near the brigade, over the observers' shoulders
    view() {
      const b = list.find((x) => x.men.length) || list[0], p = b.basket.position;
      const toFront = new THREE.Vector3(0 - p.x, 0, (b.s.side === 'B' ? -8000 : 8000) - p.z).normalize();
      const side = new THREE.Vector3(-toFront.z, 0, toFront.x);
      return [p.clone().addScaledVector(toFront, -4.2).addScaledVector(side, 1.6).setY(p.y + 2.6), p.clone().addScaledVector(toFront, 1.2).setY(p.y + 1.1)];
    },
    // controls: the orbit camera's (a camera beside a basket is carried along with it)
    update(dt, camera, controls) {
      t += dt;
      tmp.copy(WIND).setY(0);
      if (tmp.lengthSq() > 1e-6) wSm.lerp(tmp.normalize(), 1 - Math.exp(-dt / 60)).normalize();
      for (const b of list) {
        const was = b.basket.position.clone();
        place(b);
        if (controls && camera.position.distanceTo(was) < 80) {
          const d = b.basket.position.clone().sub(was);
          camera.position.add(d); controls.target.add(d);
        }
        // (the observers are posed only when the camera is near enough to see them)
        if (b.men.length && camera.position.distanceTo(b.basket.position) < 400) pose(b, dt);
      }
    },
  };
}

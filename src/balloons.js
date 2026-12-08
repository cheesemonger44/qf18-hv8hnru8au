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
import { dimmed } from './sky.js';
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
// The fabric: rubber-proofed cotton, made up in long gores round the body, each of panels sewn end to end;
// the seams taped over, a few patches where it has been mended, weathered unevenly (darker and greyer in
// streaks and blotches, paler where the sun has had it). Drawn on a canvas laid round the body: across it
// (u) round the circumference, down it (v) along the length. The numbers of gores and panels are ASSUMED.
function fabric(colour, gores, panels, seed) {
  const W = 1024, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d');
  let k = seed; const rand = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  const col = new THREE.Color(colour), rgb = (f, a = 1) => `rgba(${Math.min(255, col.r * 255 * f) | 0},${Math.min(255, col.g * 255 * f) | 0},${Math.min(255, col.b * 255 * f) | 0},${a})`;
  g.fillStyle = rgb(1); g.fillRect(0, 0, W, Hh);
  // weathering: soft blotches, and streaks running round the body (down its sides as it flies)
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rgb(0.8 + rand() * 0.4, 0.05 + rand() * 0.08);
    g.beginPath(); g.ellipse(rand() * W, rand() * Hh, 10 + rand() * 60, 6 + rand() * 30, rand() * 3, 0, 6.3); g.fill();
  }
  for (let i = 0; i < 70; i++) {
    const x = rand() * W, y = rand() * Hh;
    g.fillStyle = `rgba(40,38,32,${0.04 + rand() * 0.05})`; g.fillRect(x, y, 30 + rand() * 120, 2 + rand() * 4);
  }
  // each gore a shade different (cut from different bolts)
  for (let i = 0; i < gores; i++) { g.fillStyle = rgb(0.92 + rand() * 0.16, 0.25); g.fillRect((i / gores) * W, 0, W / gores, Hh); }
  // the seams: a dark line with the lighter tape beside it
  for (let i = 0; i <= gores; i++) {
    const x = Math.round((i / gores) * W);
    g.fillStyle = 'rgba(30,28,22,0.35)'; g.fillRect(x - 1, 0, 2, Hh);
    g.fillStyle = rgb(1.18, 0.5); g.fillRect(x + 1, 0, 3, Hh);
  }
  for (let j = 0; j <= panels; j++) {
    const y = Math.round((j / panels) * Hh);
    g.fillStyle = 'rgba(30,28,22,0.1)'; g.fillRect(0, y - 1, W, 1);
  }
  // patches where it has been mended
  for (let i = 0; i < 9; i++) {
    const w = 14 + rand() * 26, h = 10 + rand() * 18, x = rand() * (W - w), y = rand() * (Hh - h);
    g.fillStyle = rgb(0.85 + rand() * 0.3); g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(30,28,22,0.4)'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return thinFog(new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0 }));
}
// a lathe round the z axis (nose to −z), from a profile r(t), t 0 at the nose to 1 at the tail
const body = (L, R, r, z0, seg = 40, around = 32) => {
  const pts = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push(new THREE.Vector2(Math.max(0.01, r(t) * R), z0 + t * L)); }
  return new THREE.LatheGeometry(pts, around).rotateX(Math.PI / 2);
};
// a thin strip of rope or tape (static lines on the envelope itself)
const ropes = (pairs, color = 0x2a2620) => {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pairs.flat(2), 3));
  return new THREE.LineSegments(g, fadingLine(color, 60, 400));
};

function drachen(colour) {
  // 65 ft × 27 ft: a cylinder with rounded ends; the steering bag, a sausage of its own curled round the
  // lower tail, filled by the wind through a scoop; and a tail of small cups on a line, to keep it head to
  // wind. (The type also had small side sails; their shape has not been found, so they are left off.)
  const g = new THREE.Group(), m = fabric(colour, 18, 16, 51);
  const L = 65 * FT, R = 13.5 * FT, cap = R / L;
  const prof = (t) => t < cap ? Math.sqrt(Math.max(0, 1 - ((cap - t) / cap) ** 2)) : t > 1 - cap ? Math.sqrt(Math.max(0, 1 - ((t - 1 + cap) / cap) ** 2)) : 1;
  g.add(new THREE.Mesh(body(L, R, prof, -L / 2, 48, 36), m));
  const arc = Math.PI * 1.25;
  const bagM = fabric(colour, 10, 24, 52);
  const bag = new THREE.Mesh(new THREE.TorusGeometry(R * 1.08, R * 0.34, 14, 40, arc).rotateZ(-Math.PI / 2 - arc / 2), bagM);
  bag.position.set(0, -R * 0.12, L * 0.36); g.add(bag);
  // the scoop at the bag's mouth, and the bag's lacing to the body
  const scoop = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.36, R * 0.2, R * 0.5, 14, 1, true).rotateX(-Math.PI / 2), bagM);
  scoop.position.set(Math.sin(-arc / 2) * R * 1.08 * -1, -R * 0.12 - Math.cos(arc / 2) * R * 1.08, L * 0.36 - R * 0.3); g.add(scoop);
  // the tail: cups on a line from the bag, streaming out downwind (level, as the body is pitched up 30°)
  const cups = mat(0x3e3c34, { side: THREE.DoubleSide }), tail = [], pitch = 0.52;
  let prev = [0, -R * 0.45, L * 0.5 + 1];
  for (let i = 0; i < 5; i++) {
    const d = 6 + i * 4.5, droop = 0.25 * i * i;
    const p = [0, -R * 0.45 + d * Math.sin(pitch) - droop * Math.cos(pitch), L * 0.5 + 1 + d * Math.cos(pitch) + droop * Math.sin(pitch)];
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 12, 1, true).rotateX(-Math.PI / 2 - pitch), cups);
    c.position.set(...p); g.add(c);
    tail.push([prev, p]); prev = p;
  }
  g.add(ropes(tail));
  g.userData = { L, R, pitch: 0.52, hang: 26 * FT, belly: -R, rAt: (z) => R * prof(THREE.MathUtils.clamp((z + L / 2) / L, 0, 1)) };   // flown about 30° nose-up
  return g;
}
function caquot(colour) {
  // 92 ft × 32 ft: a streamlined body, fattest a third of the way back, and three inflated fins at the
  // tail, one below and two above, a third of a turn apart, each a long bag fattest at its after end,
  // braced to the body by lines; a rigging band along each lower flank, where the suspension lines hang
  const g = new THREE.Group(), m = fabric(colour, 24, 22, 61);
  const L = 92 * FT, R = 16 * FT;
  const prof = (t) => t < 0.32 ? Math.sqrt(Math.max(0, 1 - ((0.32 - t) / 0.32) ** 2)) : 1 - 0.72 * Math.pow((t - 0.32) / 0.68, 1.7);
  const z0 = -L * 0.4, rAt = (z) => R * prof(THREE.MathUtils.clamp((z - z0) / L, 0, 1));
  g.add(new THREE.Mesh(body(L, R, prof, z0, 48, 40), m));
  // a dark cap on the tail where the body closes
  const tailCap = new THREE.Mesh(new THREE.SphereGeometry(R * 0.29, 16, 10), mat(0x4a463c)); tailCap.position.z = z0 + L; g.add(tailCap);
  // the fins
  const finM = fabric(colour, 8, 10, 62), fl = L * 0.3, fr = R * 0.62;
  const finProf = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.04)), 0.8) * (t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2)) : 1);
  const brace = [];
  for (let k = 0; k < 3; k++) {
    const a = Math.PI + (k * 2 * Math.PI) / 3;          // below, and up either side
    const zc = z0 + L * 0.68, root = rAt(zc + fl * 0.6);   // (its root sunk into the body all along, where the body narrows to the tail)
    const fin = new THREE.Mesh(body(fl, fr, finProf, -fl / 2, 24, 18), finM);
    fin.scale.set(0.42, 1, 1);                           // (flattened: thinner across than deep)
    const holder = new THREE.Group(); holder.add(fin);
    fin.position.y = root * 0.55 + fr * 0.8;
    holder.rotation.z = -a; holder.position.z = zc + fl * 0.5;
    g.add(holder);
    // bracing lines from the fin's outer edge forward to the body
    holder.updateMatrix();
    for (const [fz, bz] of [[-0.3, -0.75], [0, -0.55], [0.25, -0.3]]) {
      const pf = new THREE.Vector3(0, root * 0.55 + fr * 1.6, fz * fl).applyMatrix4(holder.matrix);
      const zb = zc + fl * 0.5 + bz * fl, rb = rAt(zb);
      const pb = new THREE.Vector3(0, rb * 1.0, zb).applyAxisAngle(new THREE.Vector3(0, 0, 1), -a);
      brace.push([pf.toArray(), pb.toArray()]);
    }
  }
  g.add(ropes(brace));
  // the rigging bands: a raised strip along each lower flank
  for (const sd of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const z = -L * 0.3 + (i / 20) * L * 0.52, r = rAt(z) * 1.012, an = sd * 2.2; pts.push(new THREE.Vector3(Math.sin(an) * r, Math.cos(an) * r, z)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.09, 6), mat(0x5a5546)));
  }
  g.userData = { L, R, pitch: 0.1, hang: 30 * FT, belly: -R, rAt };   // flown nearly level, nose a little up
  return g;
}

// the basket: wicker, about 3 ft by 5 ft and 4 ft deep (WFA 2008)
function basketMesh() {
  const g = new THREE.Group();
  // wicker: upright stakes, and the weavers passing in front of and behind them by turns, row by row
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  let k = 77; const rand = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  x.fillStyle = '#5e4a32'; x.fillRect(0, 0, 128, 128);
  const rows = 32, stakes = 12, rh = 128 / rows, sw = 128 / stakes;
  for (let j = 0; j < rows; j++) for (let i = 0; i < stakes; i++) {
    const front = (i + j) % 2 === 0, l = 0.82 + rand() * 0.3;
    const cx = i * sw, cy = j * rh;
    const g2 = x.createLinearGradient(0, cy, 0, cy + rh);
    const base = [138 * l, 112 * l, 72 * l];
    g2.addColorStop(0, `rgb(${base[0] * 0.85 | 0},${base[1] * 0.85 | 0},${base[2] * 0.85 | 0})`);
    g2.addColorStop(0.45, `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`);
    g2.addColorStop(1, `rgb(${base[0] * 0.78 | 0},${base[1] * 0.78 | 0},${base[2] * 0.78 | 0})`);
    x.fillStyle = g2;
    // a weaver bulges where it passes in front of a stake and dips behind the next
    if (front) x.fillRect(cx - 0.5, cy + 0.3, sw + 1, rh - 0.6); else x.fillRect(cx + 1, cy + 0.8, sw - 2, rh - 1.6);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.colorSpace = THREE.SRGBColorSpace;
  const W = 5 * FT, D = 3 * FT, Hh = 4 * FT, wall = 0.04, m = thinFog(new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  const side = (w, d, px, pz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, Hh, d), m); b.position.set(px, Hh / 2, pz); g.add(b); };
  side(W, wall, 0, -D / 2); side(W, wall, 0, D / 2); side(wall, D, -W / 2, 0); side(wall, D, W / 2, 0);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, D), m); floor.position.y = 0.025; g.add(floor);
  // a leather-bound rim, the parachute packs hung outside (one to a man), the telephone and a map board
  const leather = mat(0x3a2616, { roughness: 0.7 });
  // the rim: a padded roll of leather along each top edge, and the rope toggles at the corners where the
  // rigging is made fast
  for (const [len, px, pz, ry] of [[W, 0, -D / 2, 0], [W, 0, D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, Math.PI / 2]]) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len + 0.07, 8).rotateZ(Math.PI / 2), leather);
    roll.position.set(px, Hh + 0.01, pz); roll.rotation.y = ry; g.add(roll);
  }
  const rope = mat(0x8a7a5a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tg = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 10), rope);
    tg.position.set(sx * W / 2, Hh + 0.06, sz * D / 2); tg.rotation.y = Math.atan2(sz, sx); g.add(tg);
  }
  // (the packs on the basket's ends, each tied to its man's harness by the static line)
  const pack = mat(0x4e4a3c);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.55, 10), pack); p.position.set(s * (W / 2 + 0.16), Hh - 0.3, 0.05); g.add(p); }
  const tel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.14), mat(0x4a3420, { roughness: 0.8 })); tel.position.set(W * 0.38, Hh - 0.12, -D / 2 + 0.12); g.add(tel);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.4), mat(0xb8b09a)); board.position.set(W * 0.12, Hh + 0.02, -D / 2 + 0.05); board.rotation.x = -0.4; g.add(board);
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
  const m = dimmed(new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false }));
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
    // the basket hangs below on its rigging: the suspension lines from the rigging bands (six a side) to a
    // ring above the basket (the crow's foot), and four lines from the ring to its corners; the cable is
    // made fast to a bridle of four lines from the forward belly (ASSUMED counts)
    const basket = basketMesh(); group.add(basket);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(20 * 6), 3)), fadingLine(0x2a2620, 60, 400));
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
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), hook = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), ring = new THREE.Vector3(), bridle = new THREE.Vector3();
  let t = 0;
  // the wind's direction as the balloons follow it: slowly (a balloon on 1,000 m of cable does not swing
  // round with every gust)
  const wSm = new THREE.Vector3().copy(WIND).setY(0);
  if (wSm.lengthSq() < 1e-6) wSm.set(0, 0, -1);
  wSm.normalize();
  // The wind at the balloon's height: its strength (m/s, with the gusts) from the wind of the day
  // (src/wind.js; the full strength aloft, as the shells have it), set by update() each frame.
  let V = 5, gustNow = 0;
  const G = 9.81, dTop = new THREE.Vector3(), pivot = new THREE.Vector3(), bTop = new THREE.Vector3();
  // How far the cable leans from the upright, as the tangent of its angle, for a wind of v m/s: the wind's
  // drag on the envelope against its free lift (both growing with the square of the wind, the lift because
  // a kite balloon flies partly as a kite); about 20° in an ordinary breeze of 11 mph, 50–55° in a strong
  // wind of 30–35 mph, nearly upright in a calm. The Drachen leans and pitches more than the Caquot, which was
  // built to ride steadier in a wind. (The figures are ASSUMED: no source gives the angle against the wind.)
  const leanTan = (v, drachen) => 0.05 + (drachen ? 1.25 : 1) * 0.0142 * v * v / (1 + 0.00586 * v * v);
  const place = (b, dt = 0) => {
    const { s, u } = b, drachen = b.type === 'drachen';
    // the cable's length, paid out for its height in an ordinary breeze; a stronger wind lays the balloon
    // over, further downwind and lower on the same cable, and each gust pushes it over a little more, the
    // balloon following in some seconds
    const Lc = b.Lc || (b.Lc = s.h * Math.sqrt(1 + leanTan(5, drachen) ** 2));
    const want = Math.atan(leanTan(V, drachen));
    // (on a kilometre of cable it moves over slowly: no faster than about 3 m/s, so that a change in the
    // wind takes minutes to lay it over, and a gust of a few seconds only surges it a few yards downwind)
    if (b.lean === undefined) b.lean = want;
    else b.lean += THREE.MathUtils.clamp((want - b.lean) * (1 - Math.exp(-dt / 20)), -3 * dt / Lc, 3 * dt / Lc);
    wHat.copy(wSm);
    const wander = 2 + V * 0.6;                         // (it hunts about more in a stronger wind)
    hook.copy(b.winch).addScaledVector(wHat, Lc * Math.sin(b.lean) + gustNow * (2 + V * 0.5));
    hook.x += wander * Math.sin(t / 37 + b.ph); hook.z += wander * Math.sin(t / 43 + b.ph * 1.7);
    hook.y += Lc * Math.cos(b.lean) + (1 + V * 0.25) * Math.sin(t / 19 + b.ph);
    // nose into the wind, swinging and pitching more as the wind gets up, and kicked by the gusts
    const rough = (drachen ? 2 : 1) * (0.01 + 0.004 * V);
    const yaw = Math.atan2(wHat.x, wHat.z) + (0.04 + rough) * Math.sin(t / (23 - V * 0.6) + b.ph) + rough * 0.6 * Math.sin(t * 0.83 + b.ph * 3);
    const pitch = u.pitch + (drachen ? 0.012 : 0.006) * (V - 5) + rough * Math.sin(t / (9 - V * 0.25) + b.ph) + gustNow * (drachen ? 0.12 : 0.05);
    q.setFromAxisAngle(Y, yaw).multiply(qp.setFromAxisAngle(X, pitch));
    b.rig.position.copy(hook); b.rig.quaternion.copy(q);
    // The basket swings under the envelope as a pendulum on its rigging (about 6 s to a swing): thrown back
    // by the envelope's lurches, jostled by the turbulence of a strong wind, and damped by the air.
    if (!b.hv) { b.hv = new THREE.Vector3(); b.hp = hook.clone(); b.sw = { x: 0, z: 0, vx: 0, vz: 0 }; }
    if (dt > 0) {
      // (the envelope's acceleration, smoothed: read off frame by frame it is too ragged to swing a basket by)
      const vx = (hook.x - b.hp.x) / dt, vz = (hook.z - b.hp.z) / dt, k = 1 - Math.exp(-dt / 0.6);
      b.ax = (b.ax || 0) + ((vx - b.hv.x) / dt - (b.ax || 0)) * k; b.az = (b.az || 0) + ((vz - b.hv.z) / dt - (b.az || 0)) * k;
      const ax = b.ax, az = b.az;
      b.hv.set(vx, 0, vz); b.hp.copy(hook);
      dt = Math.min(dt, 0.05);                         // (and stepped no coarser than this)
      const w0 = Math.sqrt(G / u.hang), sw = b.sw, turb = 0.0004 * V * V * (1 + Math.abs(gustNow) * 3);
      const kick = (x) => THREE.MathUtils.clamp(x, -1, 1);
      for (const [k, kv, a] of [['x', 'vx', ax], ['z', 'vz', az]]) {
        const acc = -w0 * w0 * sw[k] - 2 * 0.12 * w0 * sw[kv] - kick(a) / u.hang + turb * (Math.sin(t * 1.9 + b.ph * (k === 'x' ? 1 : 2.3)) + Math.sin(t * 3.1 + b.ph));
        sw[kv] += acc * dt; sw[k] = THREE.MathUtils.clamp(sw[k] + sw[kv] * dt, -0.14, 0.14);
      }
    }
    const tx = b.sw.x, tz = b.sw.z;
    pivot.set(hook.x, hook.y + u.belly, hook.z);
    dTop.set(Math.sin(tx), -Math.sqrt(Math.max(0, 1 - Math.sin(tx) ** 2 - Math.sin(tz) ** 2)), Math.sin(tz));
    b.basket.position.copy(pivot).addScaledVector(dTop, u.hang);
    b.basket.rotation.order = 'XZY';
    b.basket.rotation.set(-tz, yaw + Math.PI + 0.15 * Math.sin(t / 31 + b.ph), tx);
    b.basket.updateMatrixWorld(true); b.rig.updateMatrixWorld(true);
    // the rigging
    const bu = b.basket.userData, P = b.lines.geometry.attributes.position;
    let n = 0;
    const seg = (p1, p2) => { P.setXYZ(n++, p1.x, p1.y, p1.z); P.setXYZ(n++, p2.x, p2.y, p2.z); };
    b.basket.localToWorld(bTop.set(0, bu.Hh, 0)); ring.copy(bTop).addScaledVector(dTop, -4.5);   // (on the line of the swing)
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = -u.L * 0.28 + (i / 5) * u.L * 0.48, r = u.rAt(z);
      b.rig.localToWorld(tmp.set(Math.sin(sd * 2.2) * r, Math.cos(2.2) * r, z));
      seg(tmp, ring);
    }
    for (const [cx, cz] of [[-bu.W / 2, -bu.D / 2], [bu.W / 2, -bu.D / 2], [bu.W / 2, bu.D / 2], [-bu.W / 2, bu.D / 2]]) {
      b.basket.localToWorld(tmp.set(cx, bu.Hh, cz)); seg(ring, tmp);
    }
    b.rig.localToWorld(bridle.set(0, u.belly - 6, -u.L * 0.2));
    for (const sd of [-1, 1]) for (const z of [-u.L * 0.33, -u.L * 0.12]) {
      const r = u.rAt(z); b.rig.localToWorld(tmp.set(Math.sin(sd * 2.6) * r, Math.cos(2.6) * r, z)); seg(tmp, bridle);
    }
    P.needsUpdate = true;
    // the cable, sagging a little, from the winch's drum to the bridle
    const C = b.cable.geometry.attributes.position, a = tmp.copy(b.winch).setY(b.winch.y + 2), top = tmp2.copy(bridle);
    for (let i = 0; i <= 32; i++) {
      const f = i / 32, sag = Math.sin(f * Math.PI) * Lc * (0.015 + 0.04 * Math.sin(b.lean));
      C.setXYZ(i, a.x + (top.x - a.x) * f - wHat.x * sag, a.y + (top.y - a.y) * Math.pow(f, 1.08) - sag * 0.3, a.z + (top.z - a.z) * f - wHat.z * sag);
    }
    C.needsUpdate = true;
  };
  // the observers: one at his field glasses, searching the enemy's ground; the other on the telephone,
  // looking where he is told and writing on the map board
  // (a man is carried bodily with his basket, feet and hands and all, however far it has moved since he was
  // last posed: otherwise he would walk across the sky to catch it up)
  const carry = (m, d) => {
    if (m.cur.root) m.cur.root.add(d);
    if (m.lastRoot) m.lastRoot.add(d);
    m.sp.x.x += d.x; m.sp.z.x += d.z;
    for (const f of Object.values(m.feet)) { if (f.at) f.at.add(d); f.from.add(d); f.to.add(d); }
    for (const h of Object.values(m.hand)) { if (h.cur) h.cur.add(d); h.prevT.add(d); }
    // (and the body itself, so that what is read off his head this frame, before he is posed, is where his
    // head now is: otherwise his hands chase where it was, and twitch as the basket swings)
    m.mesh.position.add(d); m.mesh.updateMatrixWorld(true);
  };
  const front = new THREE.Vector3(), moved = new THREE.Vector3();
  const pose = (b, dt) => {
    const bu = b.basket.userData, floor = b.basket.position.y + 0.05;
    if (b.posedAt) { moved.subVectors(b.basket.position, b.posedAt); for (const m of b.men) carry(m, moved); }
    (b.posedAt = b.posedAt || new THREE.Vector3()).copy(b.basket.position);
    const facing = Math.atan2(-(0 - b.basket.position.x), -((b.s.side === 'B' ? -8000 : 8000) - b.basket.position.z));
    const fq = new THREE.Quaternion().setFromAxisAngle(Y, facing);
    front.set(0, 0, -4000).applyQuaternion(fq).add(b.basket.position); front.y = H(front.x, front.z);
    b.men.forEach((m, j) => {
      m.floor = floor;
      // (side by side across the basket, in its own frame; each turned to face the enemy's ground)
      b.basket.localToWorld(m.root.set((j ? 1 : -1) * bu.W * 0.22, 0, 0.02)).setY(floor);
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
        b.basket.localToWorld(m.hand.R.t.set(bu.W * 0.12 + (writing ? Math.sin(t * 7) * 0.02 : 0), bu.Hh + 0.06, -bu.D / 2 + 0.1));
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
    // the eye of the observer at the field glasses, in the balloon behind the brigade (into out)
    eye(out) {
      const b = list.find((x) => x.men.length);
      if (!b) return out.copy(list[0].basket.position);
      return b.men[0].b.head.getWorldPosition(out).add(tmp.set(0, 0.07, 0));
    },
    // for the readout: that balloon's basket's height above the ground under it, how far p is from the
    // basket, the cable's lean (degrees) and the wind at its height (mph)
    status(p) {
      const b = list.find((x) => x.men.length) || list[0], bp = b.basket.position;
      return { alt: bp.y - H(bp.x, bp.z), near: p.distanceTo(bp), lean: (b.lean || 0) * 180 / Math.PI, mph: V / 0.447 };
    },
    // how near the camera at p is to any balloon, its basket or its rigging (metres; for the camera's near
    // plane, which must come in close when they do)
    clearance(p) {
      let d = Infinity;
      for (const b of list) {
        if (p.distanceTo(b.rig.position) > 200) continue;
        // from the envelope's surface (its axis, less its radius and the fins), and from the basket and the
        // rigging above it
        b.rig.worldToLocal(tmp.copy(p));
        const zc = THREE.MathUtils.clamp(tmp.z, -b.u.L * 0.5, b.u.L * 0.6);
        d = Math.min(d, Math.max(0, Math.hypot(tmp.x, tmp.y, tmp.z - zc) - b.u.R * 1.7));
        const bp = b.basket.position, dy = THREE.MathUtils.clamp(p.y - bp.y, 0, b.u.hang + 2);
        d = Math.min(d, Math.max(0, Math.hypot(p.x - bp.x, p.y - bp.y - dy, p.z - bp.z) - 1.5));
      }
      return d;
    },
    // wind: the wind of the day (src/wind.js); tween: the camera's flight, if it is flying (a flight to a
    // basket ends where the basket has got to, not where it was when the flight began)
    update(dt, camera, controls, wind, tween) {
      t += dt;
      if (wind) { gustNow = wind.gust || 0; V = wind.mph * 0.447 * Math.max(0, 1 + 0.7 * gustNow); }
      tmp.copy(WIND).setY(0);
      if (tmp.lengthSq() > 1e-6) wSm.lerp(tmp.normalize(), 1 - Math.exp(-dt / 60)).normalize();
      for (const b of list) {
        const was = b.basket.position.clone();
        place(b, dt);
        const d = b.basket.position.clone().sub(was);
        if (controls && camera.position.distanceTo(was) < 80) { camera.position.add(d); controls.target.add(d); }
        if (tween && tween.p1.distanceTo(was) < 80) { tween.p1.add(d); tween.t1.add(d); }
        // (the observers are posed only when the camera is near enough to see them)
        if (b.men.length && camera.position.distanceTo(b.basket.position) < 400) pose(b, dt);
      }
    },
  };
}

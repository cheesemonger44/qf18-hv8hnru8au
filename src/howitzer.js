// QF 4.5-inch Howitzer Mk I on Carriage, Field, 4.5-in. How. Mk I — built from primitives at true scale
// (metres). Same conventions as gun.js: the howitzer points along -Z, +X is the right-hand side seen
// from behind the breech. Sources and estimates: docs/howitzer-45-notes.md.
//
// From the Handbook of the 4.5-inch Q.F. Howitzer (War Office, 1915), its plates (scale drawings of the
// howitzer, the breech mechanism, the carriage and the buffer) and museum photographs:
//   · the howitzer: an A tube in a jacket, with a B hoop ahead of it, 70 in. long and 13.4 calibres of
//     bore. The jacket is prolonged at the rear to take a square block sliding across it in a mortise cut
//     right through; its rear wall is open in a C, so the block's back shows. Slides along its lower
//     sides run on the cradle; a lug under the breech holds the buffer cylinder.
//   · the breech: the block is drawn out to the right by a lever lying along the right of the jacket,
//     pivoted on a vertical pin at its rear; a stud on the lever's cam plate runs in a groove across the
//     top of the block. One pull opens it, one thrust closes it. The striker and its mainspring are in the
//     block; a trigger lever on top of the jacket, with an aluminium handgrip and a lanyard, fires it
//     through a trigger bolt; a safety stop beside it turns between SAFE and FIRE. One extractor, its
//     thumb piece on the right, throws the case out as the block reaches the end of its travel.
//   · the cradle: a hollow U-shaped steel trough under the howitzer, with guides on top for its slides.
//     The buffer cylinder is fixed to the howitzer and recoils with it, over a piston whose rod is held by
//     the cradle's front cap; three running-out springs round the cylinder are pressed up between a
//     compressor head on its front end and the cradle's rear ring.
//   · variable recoil: a cam on the right capsquare moves a bar on the cradle as it elevates; through a
//     crank, a rod along the cradle and a toothed arc it turns the piston rod, closing the ports sooner.
//     40 in. of recoil level, 20 in. at 45°. A degree scale on the front cap shows it.
//   · elevating gear: two toothed arcs pivoted on the trunnions (the sight bracket on the left one),
//     worked by pinions on a cross shaft, a worm and wormwheel and a handwheel on the left; traverse 3°
//     each way, the saddle pivoting at its front on the trail, by a screw across the trail behind the
//     axle and a handwheel on the left by the layer's knee.
//   · separate loading: the shell is rammed first, then a short brass cartridge with a core charge and
//     four increments, so the charge can be chosen to suit the range
//   · one-man laying from the left: No. 7 dial sight on a reciprocating carrier with an elevation drum
//     and a sight clinometer for the angle of sight
//
// Hierarchy (as gun.js): root → jump → body (axle, wheels, box trail) → trav (saddle, shield, gears)
//   → elev (cradle, arcs, sight carrier) → recoil (howitzer, block, buffer cylinder)
import * as THREE from 'three';
import { bakeGun } from './bake.js';
import { mesh, latheZ, cylX, cylZ, taperBox, placeBetween, rivets, buildWheel, buildHandwheel, buildSpring, shieldPanel } from './gun.js';
import { opticMaterials, buildDialSight, buildBore } from './optics.js';

export const AXLE_Y = 0.71;                                   // wheels 4 ft 8 in.
export const TRUNNION = new THREE.Vector3(0, 1.110, 0.0);    // over the axle (Plate III)
export const BY = 0.033;              // bore axis 1.3 in. above the trunnions: 3 ft 9 in. up (handbook)
export const MUZZLE_Z = -1.021;       // 40.2 in. ahead of the trunnions
export const FACE_Z = 0.757;          // rear face of the jacket: the howitzer is 70 in. long
export const CHAMBER_Z = 0.506;       // base of the cartridge case = front face of the breech block
export const SHELL_SEAT_Z = 0.428;    // base of the shell when rammed: driving band in the forcing cone
const BORE_Z = 0.378;                 // start of the rifling (60.11 in. from the block's face to the muzzle)
export const SPADE_Z = 2.37;           // the spade's upright face (Plate III)
const TRAIL_END = 2.37;
export const RECOIL_LEVEL = 1.016, RECOIL_45 = 0.508;   // 40 in. and 20 in.
export const recoilLength = (elevDeg) => RECOIL_LEVEL - (RECOIL_LEVEL - RECOIL_45) * THREE.MathUtils.clamp(elevDeg / 45, 0, 1);
const BLOCK_TRAVEL = 0.222;           // the block's left end clears the loading way
const PIVOT_Z = -0.245;               // the saddle traverses on a pivot at its front, on the trail
// The quick-loading gear (handbook): the hand lever draws the plungers that lock the cradle to the
// elevating arcs, and the howitzer and cradle are brought down to the loading position, horizontal, to
// open the breech and load; the arcs and the sights stay as laid. Coming back, the plungers spring into
// the arcs again. Over breechT 0 → QUICK_LOAD the cradle comes down; from there to 1 the block is drawn.
// (With the trail as Plate III draws it, the block would also clear the trail opened at the elevation
// laid, by about 5 cm at 45°; the loading position is used because the handbook gives it.)
export const QUICK_LOAD = 0.5;
const LOAD_DEG = 0;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------- Ammunition: separate shell and cartridge ----------------
// Shell, 35 lb, 4.5 in.: base at z = 0, nose to -Z. HE (yellow, red ring: filled) with a No. 101 fuze,
// shrapnel with a No. 82 time-and-percussion fuze, or gas: the H.E. shell's case with a liquid filling and
// a small burster down the centre, painted grey with a green band and the red ring, and the same
// percussion fuze. (The paint scheme is approximate: British gas-shell markings changed during the war.)
// Paint (Treatise on Ammunition, 1915): H.E. yellow, a red band round the head (filled) and one round the
// body (H.E. other than lyddite); shrapnel black (lead colour was the 13- and 18-pr's), with the red ring
// and a red nose.
const BODY = { he: 'shellHE', gas: 'shellGas', shrapnel: 'shellBlack' };
export function buildShell(m, kind = 'he') {
  const g = new THREE.Group();
  const bodyMesh = mesh(latheZ([[0.0, 0.0], [0.054, 0.0], [0.0565, -0.006], [0.0568, -0.026], [0.0568, -0.195], [0.0545, -0.236],
    [0.047, -0.276], [0.035, -0.31], [0.0235, -0.336], [0.0, -0.336]], 40), m[BODY[kind]], g);
  mesh(cylZ(0.0586, 0.018, 40), m.copper, g, [0, 0, -0.036]);                     // driving band
  const band = mesh(cylZ(0.0572, 0.014, 40), m.redBand, g, [0, 0, -0.205]);
  const green = mesh(cylZ(0.0571, 0.03, 40), m.greenBand, g, [0, 0, -0.15]);
  const bodyBand = mesh(cylZ(0.0571, 0.014, 40), m.redBand, g, [0, 0, -0.15]);
  const nose = mesh(latheZ([[0.0, -0.316], [0.0325, -0.316], [0.0291, -0.325], [0.0261, -0.332], [0.0, -0.332]], 40), m.redBand, g);
  // fuze: brass, with a graduated setting ring on the time fuze
  mesh(latheZ([[0.0, -0.332], [0.025, -0.332], [0.027, -0.345], [0.025, -0.36], [0.022, -0.36], [0.019, -0.395], [0.011, -0.414], [0.004, -0.42], [0.0, -0.42]], 32),
    m.brass, g);
  const ring = mesh(latheZ([[0.0262, -0.343], [0.0278, -0.35], [0.0262, -0.357]], 32), m.brassDark, g);
  g.userData = { kind, ring };
  g.userData.setKind = (k) => {
    g.userData.kind = k;
    bodyMesh.material = m[BODY[k]] || m.shellBody;
    band.visible = true;
    green.visible = k === 'gas'; bodyBand.visible = k === 'he'; nose.visible = k === 'shrapnel';
    ring.visible = k === 'shrapnel';
  };
  g.userData.setKind(kind);
  return g;
}

// Cartridge: a short brass case, open at the mouth, holding the propellant in five silk bags: an
// irremovable core charge and four increments. Charge N keeps the core and N-1 increments.
export function buildCartridge(m) {
  const g = new THREE.Group();
  const caseMat = m.howCase || m.brass;
  mesh(latheZ([[0.0, 0.0], [0.068, 0.0], [0.068, -0.006], [0.0615, -0.008], [0.0615, -0.012], [0.0605, -0.086], [0.0578, -0.086],
    [0.0578, -0.011], [0.0, -0.011]], 44), caseMat, g);
  mesh(cylZ(0.011, 0.004, 16), m.copper, g, [0, 0, 0.001]);                         // primer
  const bags = [];
  bags.push(mesh(cylZ(0.0545, 0.026, 28), m.cordite, g, [0, 0, -0.025]));          // core charge
  for (let i = 0; i < 4; i++) {
    const b = mesh(cylZ(0.0545, 0.0125, 28), i % 2 ? m.cordite : m.corditeB, g, [0, 0, -0.0445 - i * 0.0135]);
    bags.push(b);
  }
  g.userData = { bags, kind: 'case' };
  return g;
}


// ---------------- The howitzer ----------------

// The breech end's section: a square of half-side h with its corners rounded to r, centred on the bore,
// as a polygon going anticlockwise from the middle of the right side.
function roundedSquare(h, r, n = 9) {
  const c = h - r, pts = [];
  for (const [cx, cy, a0] of [[c, c, 0], [-c, c, Math.PI / 2], [-c, -c, Math.PI], [c, -c, Math.PI * 1.5]]) {
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  }
  return pts;
}
// A convex polygon cut to one side of a horizontal line (keep y >= y0 when up, y <= y0 when not).
function cutAt(pts, y0, up) {
  const inside = ([, y]) => (up ? y >= y0 : y <= y0), out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) { const t = (y0 - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, y0]); }
  }
  return out;
}
const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

// A coil spring of rectangular wire, unit length along +Z (scaled at run time), wound right- or
// left-handed: radially from ri to ro, `t` thick along its axis as a fraction of its length.
function rectSpring(ri, ro, t, turns, hand, mat) {
  const n = Math.round(turns * 28), pos = [], idx = [];
  const faces = [[[ri, 0], [ro, 0]], [[ro, 0], [ro, t]], [[ro, t], [ri, t]], [[ri, t], [ri, 0]]];
  for (let f = 0; f < 4; f++) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const k = i / n, a = hand * k * turns * Math.PI * 2, z0 = k * (1 - t), c = Math.cos(a), s = Math.sin(a);
      for (const [r, dz] of faces[f]) pos.push(r * c, r * s, z0 + dz);
    }
    for (let i = 0; i < n; i++) {
      const a0 = base + i * 2, a1 = a0 + 1, b0 = a0 + 2, b1 = a0 + 3;
      if (hand > 0) idx.push(a0, b1, a1, a0, b0, b1); else idx.push(a0, a1, b1, a0, b1, b0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function buildHowitzer(m, tex) {
  opticMaterials(m);
  // cordite bags: natural silk
  m.cordite = m.cordite || new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.95, map: m.canvas.map });
  m.corditeB = m.corditeB || new THREE.MeshStandardMaterial({ color: 0xbfae84, roughness: 0.95, map: m.canvas.map });
  m.rope = m.rope || new THREE.MeshStandardMaterial({ color: 0xb7ad92, roughness: 1, map: m.canvas.map });
  m.alu = m.alu || new THREE.MeshStandardMaterial({ color: 0xc4c6c2, metalness: 0.8, roughness: 0.38 });
  m.toggle = m.toggle || new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 });

  // Sectioned parts for the cutaway. The section is the bore's horizontal plane, limited to a slab round
  // the howitzer so nothing else in the scene is cut.
  const cutPlanes = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()];
  const cutLocal = [
    new THREE.Plane(V(0, -1, 0), BY),      // keep below the bore axis
    new THREE.Plane(V(1, 0, 0), -0.42),    // only within |x| < 0.42 …
    new THREE.Plane(V(-1, 0, 0), -0.42),
    new THREE.Plane(V(0, 0, 1), -0.95),    // … and ahead of 0.95 m behind the trunnions
  ];
  const clipMats = [];
  const C = (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; c.clipIntersection = true; clipMats.push(c); return c; };
  const barrelMat = C(m.paint), ringMat = C(m.paint), blockSteel = C(m.steel), ringSteel = C(m.steel);
  blockSteel.color.setHex(0x8f8c85);
  ringSteel.color.setHex(0xc4bfb3); ringSteel.roughness = 0.45;
  const faceSteel = C(m.steel); faceSteel.color.setHex(0xe6e0d2); faceSteel.roughness = 0.5;
  const pinMat = C(m.darkSteel);
  const grooveMat = C(m.darkSteel);
  m.howCase = m.howCase || C(m.brass);   // the first howitzer built (the one you drill, if any) owns the sectioned case
  const boreMat = m.boreSteel.clone(); boreMat.clipIntersection = true; boreMat.clipShadows = true; clipMats.push(boreMat);
  boreMat.name = 'bore';   // drawn only near the camera (src/bake.js)
  const crownMat = m.crown.clone(); crownMat.clipIntersection = true; clipMats.push(crownMat);
  const extractorMat = m.steel.clone(); extractorMat.color.setHex(0xe8e2d4);
  // the cradle and the buffer cylinder go transparent in the cutaway, to show what is inside them
  const cradleMat = m.paint.clone(); cradleMat.side = THREE.DoubleSide;
  const bufferMat = m.steel.clone(); bufferMat.color.setHex(0xb4b0a6);

  const gun = {};
  // a round bar from a to b
  const rod = (r, a, b, mat, parent, segs = 12) => {
    const o = mesh(cylZ(r, 1, segs), mat, parent);
    placeBetween(o, a, b); o.scale.z = a.distanceTo(b);
    return o;
  };
  // a bar of rectangular section from a to b
  const bar = (w, h, a, b, mat, parent) => {
    const o = mesh(new THREE.BoxGeometry(w, h, 1), mat, parent);
    placeBetween(o, a, b); o.scale.z = a.distanceTo(b);
    return o;
  };
  const root = new THREE.Group();
  root.name = 'howitzer';
  const jump = new THREE.Group();
  jump.position.set(0, 0, SPADE_Z);
  root.add(jump);
  const body = new THREE.Group();
  body.position.set(0, 0, -SPADE_Z);
  jump.add(body);

  // ---- axle and wheels: 4 ft 8 in. wheels on a 5 ft 3 in. track ----
  // The axle-tree is a cranked forging, the trail's front end within its cranked portion (handbook);
  // the rear elevation, Plate IV, shows the crank dropping about 8 in. between the wheels.
  const DROP_Y = 0.53;
  for (const s of [-1, 1]) {
    mesh(cylX(0.048, 0.60), m.steel, body, [s * 0.66, AXLE_Y, 0]);                 // arm out to the hub
    mesh(new THREE.BoxGeometry(0.33, 0.10, 0.12), m.paint, body, [s * 0.525, AXLE_Y, 0]);   // (clear of the elevating gear at full traverse)
    rod(0.062, V(s * 0.29, DROP_Y - 0.02, 0), V(s * 0.38, AXLE_Y + 0.02, 0), m.paint, body, 16);
  }
  mesh(new THREE.BoxGeometry(0.64, 0.11, 0.14), m.paint, body, [0, DROP_Y, 0]);
  const wheels = [];
  for (const side of [-1, 1]) {
    const w = buildWheel(m);
    w.position.set(side * 0.80, AXLE_Y, 0);
    if (side < 0) w.scale.x = -1;
    body.add(w);
    wheels.push(w);
    mesh(cylX(0.072, 0.06), m.paintB, body, [side * 0.67, AXLE_Y, 0]);
  }

  // ---- box trail (handbook, Plates III and IV): two flanged steel sides joined by transoms, a tie bolt
  // and cover plates, the front end within the cranked portion of the axletree. Its top is about 23 in. up
  // at the axle and runs down at about 14° to the trail end, 7 ft 9 in. behind it; the sides are only 6 to
  // 8 in. deep. They are close together at the front, where the saddle sits on them, and wider apart
  // behind, where the breech comes down between them at high elevation and the open block passes over
  // them. (Heights and length measured off Plate III; the widths, read off the rear elevation, Plate IV,
  // to about an inch, are estimates.) ----
  // [z, top, bottom, inner face of the side]
  const TRAIL = [
    [-0.10, 0.588, 0.478, 0.190], [0.20, 0.588, 0.452, 0.190], [0.43, 0.555, 0.401, 0.200],
    [0.63, 0.525, 0.356, 0.218], [0.83, 0.503, 0.315, 0.236], [1.03, 0.457, 0.277, 0.248],
    [1.22, 0.406, 0.235, 0.255], [1.52, 0.330, 0.170, 0.258], [1.81, 0.243, 0.100, 0.252],
    [2.02, 0.180, 0.056, 0.232], [2.20, 0.140, 0.012, 0.195], [TRAIL_END, 0.115, 0.010, 0.135],
  ];
  const trailAt = (z) => {
    let i = 0;
    while (i < TRAIL.length - 2 && z > TRAIL[i + 1][0]) i++;
    const [z0, t0, b0, x0] = TRAIL[i], [z1, t1, b1, x1] = TRAIL[i + 1];
    const k = THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1);
    return { top: t0 + (t1 - t0) * k, bot: b0 + (b1 - b0) * k, x: x0 + (x1 - x0) * k };
  };
  // a prism lofted along +z through sections of four corners, each [x, y], anticlockwise seen from behind
  const loft = (zs, secOf, mat, parent) => {
    const P = zs.map((z) => secOf(z).map(([x, y]) => [x, y, z])), pos = [];
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < P.length - 1; i++)
      for (let k = 0; k < 4; k++) quad(P[i][k], P[i][(k + 1) % 4], P[i + 1][(k + 1) % 4], P[i + 1][k]);
    const f = P[0], l = P[P.length - 1];
    quad(f[3], f[2], f[1], f[0]); quad(l[0], l[1], l[2], l[3]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return mesh(geo, mat, parent);
  };
  const box2 = (x0, x1, y0, y1) => [[Math.max(x0, x1), y1], [Math.min(x0, x1), y1], [Math.min(x0, x1), y0], [Math.max(x0, x1), y0]];
  const TZ = TRAIL.map((r) => r[0]);
  const WEB = 0.016, FL_W = 0.055, FL_T = 0.01;
  for (const s of [-1, 1]) {
    // the side, its top and bottom flanges turned outwards
    loft(TZ, (z) => { const c = trailAt(z); return box2(s * c.x, s * (c.x + WEB), c.bot, c.top); }, m.paint, body);
    loft(TZ, (z) => { const c = trailAt(z); return box2(s * (c.x + WEB), s * (c.x + WEB + FL_W), c.top - FL_T, c.top); }, m.paintB, body);
    loft(TZ, (z) => { const c = trailAt(z); return box2(s * (c.x + WEB), s * (c.x + WEB + FL_W), c.bot, c.bot + FL_T); }, m.paintB, body);
    const rv = [];
    for (let i = 1; i < 30; i++) {
      const z = TRAIL[0][0] + (TRAIL_END - TRAIL[0][0]) * (i / 30), c = trailAt(z);
      for (const y of [c.top - 0.016, c.bot + 0.016]) rv.push({ p: V(s * (c.x + WEB + 0.001), y, z), n: V(s, 0, 0) });
    }
    rivets(body, m.paintB, rv, 0.007);
    // gunmetal bearing strips on top, the saddle's sliding bed, and the bronze guide clipping its rear shoe
    mesh(new THREE.BoxGeometry(0.05, 0.008, 0.30), m.bronze, body, [s * 0.215, 0.592, 0.05]);
    mesh(new THREE.BoxGeometry(0.07, 0.008, 0.13), m.bronze, body, [s * 0.23, 0.592, 0.205]);
    mesh(new THREE.BoxGeometry(0.012, 0.03, 0.13), m.bronze, body, [s * 0.268, 0.606, 0.205]);
    mesh(new THREE.BoxGeometry(0.02, 0.006, 0.13), m.bronze, body, [s * 0.255, 0.621, 0.205]);
    // the front end bolted within the axletree's crank; horns forward to the crosshead
    mesh(new THREE.BoxGeometry(0.012, 0.12, 0.17), m.paintB, body, [s * (0.190 + WEB + 0.006), 0.53, 0.0]);
    for (const [y, z] of [[0.50, -0.04], [0.56, -0.04], [0.50, 0.04], [0.56, 0.04]])
      mesh(cylX(0.011, 0.012, 8), m.steel, body, [s * (0.190 + WEB + 0.016), y, z]);
    mesh(new THREE.BoxGeometry(0.016, 0.10, 0.20), m.paintB, body, [s * 0.198, 0.535, -0.185]);
  }
  // transom and tie bolt behind the breech's path, the box for the sight carrier with its hinged lid,
  // and the cover plates over the end
  {
    const c = trailAt(1.64);
    mesh(new THREE.BoxGeometry(c.x * 2, 0.09, 0.022), m.paintB, body, [0, (c.top + c.bot) / 2, 1.64], [-0.24, 0, 0]);
    mesh(cylX(0.012, c.x * 2 + 0.07, 10), m.steel, body, [0, c.bot + 0.03, 1.60]);
  }
  loft([1.73, 2.09], (z) => { const c = trailAt(z); return box2(-c.x, c.x, c.bot + 0.02, c.top + 0.03); }, m.paintB, body);
  loft([1.725, 2.095], (z) => { const c = trailAt(z); return box2(-c.x - 0.01, c.x + 0.01, c.top + 0.03, c.top + 0.04); }, m.paint, body);
  mesh(cylX(0.009, 0.3, 8), m.steel, body, [0, trailAt(1.73).top + 0.04, 1.73]);
  mesh(new THREE.BoxGeometry(0.05, 0.012, 0.05), m.steel, body, [0, trailAt(2.09).top + 0.035, 2.10], [-0.3, 0, 0]);
  loft([2.02, TRAIL_END], (z) => { const c = trailAt(z); return box2(-c.x, c.x, c.bot, c.bot + 0.01); }, m.paintB, body);
  loft([2.12, TRAIL_END], (z) => { const c = trailAt(z); return box2(-c.x - WEB, c.x + WEB, c.top - 0.01, c.top); }, m.paintB, body);
  {
    const rv = [];
    for (let i = 0; i <= 6; i++) {
      const z = 2.14 + (TRAIL_END - 2.16) * (i / 6), c = trailAt(z);
      for (const s of [-1, 1]) rv.push({ p: V(s * (c.x - 0.012), c.top + 0.001, z), n: V(0, 1, 0) });
    }
    rivets(body, m.paintB, rv, 0.007);
  }
  // front transom, low, carrying the saddle's pivot and the traversing screw's brackets
  mesh(new THREE.BoxGeometry(0.58, 0.07, 0.08), m.paintB, body, [0, 0.545, PIVOT_Z]);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 16), m.steel, body, [0, 0.605, PIVOT_Z]);
  // the trail end with its eye and lifting handles; the float and spade under it (Plates III and IV:
  // the spade a wedge about 28 in. wide, its upright face behind, some 7 in. into the ground)
  mesh(new THREE.BoxGeometry(0.27, 0.11, 0.05), m.paintB, body, [0, 0.065, TRAIL_END + 0.02]);
  mesh(new THREE.TorusGeometry(0.05, 0.016, 10, 24).rotateX(Math.PI / 2), m.steel, body, [0, 0.075, TRAIL_END + 0.085]);
  for (const s of [-1, 1]) {
    rod(0.013, V(s * 0.09, 0.07, TRAIL_END + 0.04), V(s * 0.11, 0.10, TRAIL_END + 0.19), m.steel, body, 8);
    mesh(new THREE.SphereGeometry(0.016, 8, 6), m.steel, body, [s * 0.11, 0.10, TRAIL_END + 0.19]);
  }
  mesh(new THREE.BoxGeometry(0.70, 0.014, 0.18), m.paintB, body, [0, 0.007, TRAIL_END - 0.085]);
  const spadeShape = new THREE.Shape();
  spadeShape.moveTo(-0.35, 0); spadeShape.lineTo(0.35, 0); spadeShape.lineTo(0.34, -0.12); spadeShape.lineTo(0.30, -0.175);
  spadeShape.lineTo(-0.30, -0.175); spadeShape.lineTo(-0.34, -0.12); spadeShape.closePath();
  mesh(new THREE.ExtrudeGeometry(spadeShape, { depth: 0.02, bevelEnabled: false }), m.paintB, body, [0, 0, TRAIL_END - 0.02]);
  bar(0.60, 0.015, V(0, -0.005, TRAIL_END - 0.17), V(0, -0.165, TRAIL_END - 0.02), m.paintB, body);
  // the folding traversing lever, hinged on the end of the trail and raised (Plate III)
  {
    const h = V(0, trailAt(2.28).top + 0.03, 2.28), dir = V(0, Math.sin(0.52), Math.cos(0.52));
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.012, 0.05, 0.06), m.steel, body, [s * 0.035, h.y - 0.01, h.z]);
    mesh(cylX(0.012, 0.09, 10), m.steel, body, [h.x, h.y, h.z]);
    rod(0.03, h, h.clone().addScaledVector(dir, 0.28), m.steel, body, 12);
    rod(0.022, h.clone().addScaledVector(dir, 0.27), h.clone().addScaledVector(dir, 0.82), m.wheel, body, 10);
  }

  // ---- brake shoes ----
  for (const s of [-1, 1]) {
    const a = 0.75;
    const shoe = mesh(new THREE.BoxGeometry(0.07, 0.04, 0.2), m.leather, body, [s * 0.80, AXLE_Y - Math.cos(a) * 0.735, Math.sin(a) * 0.735]);
    shoe.rotation.x = a;
    mesh(new THREE.BoxGeometry(0.03, 0.03, 0.42), m.steel, body, [s * 0.69, AXLE_Y - 0.36, 0.33], [-0.35, 0, 0]);
  }
  mesh(cylX(0.022, 1.5), m.steel, body, [0, AXLE_Y - Math.cos(0.75) * 0.735 + 0.03, Math.sin(0.75) * 0.735 - 0.06]);

  // ---- traversing gear (H45 text; Plates IV and VII): a nut swivelled to a bracket on the saddle and a
  // screw swivelled to a bracket fixed to the trail, worked by a handwheel on the left side of the
  // carriage. Plate VII (scale 1/8) draws the handwheel about 8 in. across, its centre 14½ in. behind and
  // 16 in. below the trunnions, over its bracket on the trail's side; Plate IV, about 21 in. left of the
  // centre line and outboard of the elevating handwheel. The screw's lead (½ in.), the nut's place and
  // the brackets' shapes are ASSUMED. ----
  const TS_Y = 0.70, TS_Z = 0.37, TW_X = -0.53, TW_R = 0.105, TN_X = -0.27;   // the screw; handwheel; nut
  const TRAV_TURNS = ((TS_Z - PIVOT_Z) * Math.PI) / 180 / 0.0127;            // turns of the handwheel a degree
  mesh(cylX(0.017, 0.325), m.thread, body, [-0.51 + 0.325 / 2, TS_Y, TS_Z]);
  {
    const ta = trailAt(0.40), bx = -(ta.x + 0.022);   // the bracket, bolted to the trail's left side
    mesh(new THREE.BoxGeometry(0.012, 0.11, 0.12), m.paintB, body, [bx - 0.006, ta.top - 0.04, 0.40]);
    for (const dy of [-0.075, -0.005]) for (const dz of [-0.04, 0.04]) mesh(cylX(0.009, 0.02, 6), m.steel, body, [bx - 0.012, ta.top + dy, 0.40 + dz]);
    bar(0.05, 0.035, V(bx - 0.01, ta.top - 0.01, 0.395), V(-0.455, TS_Y - 0.02, TS_Z), m.paintB, body);
    mesh(cylX(0.03, 0.05), m.paintB, body, [-0.48, TS_Y, TS_Z]);              // the screw's bearing on it
  }
  const travWheel = buildHandwheel(m, TW_R);
  travWheel.position.set(TW_X, TS_Y, TS_Z);
  body.add(travWheel);

  // ================= Saddle (traverses 3° each way about its pivot at the front) =================
  const trav = new THREE.Group();
  trav.position.set(0, AXLE_Y, PIVOT_Z);
  body.add(trav);
  const T = (x, y, z) => [x, y - AXLE_Y, z - PIVOT_Z];        // (site coordinates into the saddle's)
  const TV = (x, y, z) => V(x, y - AXLE_Y, z - PIVOT_Z);
  const SX = 0.20;     // inner faces of the side plates (clear of the trail's cheeks at full traverse)
  for (const s of [-1, 1]) {
    const sh = shapeOf([[-0.27, 0.60], [0.22, 0.60], [0.22, 0.80], [0.11, 1.03], [0.07, 1.10], [-0.07, 1.10], [-0.12, 1.02], [-0.27, 0.80]]
      .map(([z, y]) => [z - PIVOT_Z, y - AXLE_Y]));
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false });
    pg.rotateY(-Math.PI / 2);                                  // (shape x → z; depth → -x)
    mesh(pg, m.paint, trav, [s > 0 ? SX + 0.02 : -SX, 0, 0]);
    // trunnion bracket: boss, bearing and capsquare
    mesh(cylX(0.07, 0.03), m.paintB, trav, T(s * (SX + 0.012), TRUNNION.y, TRUNNION.z));
    const cap = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.034, 24, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), m.paintB, trav,
      T(s * (SX + 0.012), TRUNNION.y + 0.004, TRUNNION.z));
    cap.scale.set(1, 1.05, 1);
    for (const dz of [-0.06, 0.06]) mesh(cylZ(0.009, 0.03, 6).rotateX(Math.PI / 2), m.steel, trav, T(s * (SX + 0.012), TRUNNION.y + 0.03, TRUNNION.z + dz));
    // the rear shoe on its guide
    mesh(new THREE.BoxGeometry(0.04, 0.02, 0.07), m.steel, trav, T(s * 0.215, 0.607, 0.205));
    // stiffening flange along the foot, turned in
    mesh(new THREE.BoxGeometry(0.03, 0.015, 0.49), m.paintB, trav, T(s * (SX - 0.015), 0.608, -0.025));
  }
  // front plate joining the sides, on the pivot
  mesh(new THREE.BoxGeometry(SX * 2 + 0.04, 0.10, 0.025), m.paintB, trav, T(0, 0.67, PIVOT_Z - 0.01));
  mesh(cylZ(0.04, 0.05, 20).rotateX(Math.PI / 2), m.paintB, trav, T(0, 0.635, PIVOT_Z));
  // the traversing nut, swivelled on an upright pin to a bracket back from the left side plate's rear
  bar(0.03, 0.03, TV(-SX - 0.01, 0.665, 0.19), TV(TN_X, 0.645, TS_Z), m.paintB, trav);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), m.steel, trav, T(TN_X, 0.66, TS_Z));
  const nut = mesh(new THREE.BoxGeometry(0.07, 0.06, 0.06), m.steel, trav, T(TN_X, TS_Y, TS_Z));

  // ---- shield (handbook text; Plates III and IV; photographs: Auckland War Memorial Museum's gun from the
  // front, a Spanish museum's from front and rear, IWM Q4413 on the Somme in 1916) ----
  // Fixed in front of the axletree on four brackets and held by two stays from sockets on brackets at the
  // front of the trail, so it does not traverse with the saddle. Plate III: it stands upright about 3½ in.
  // in front of the axle from the axletree to about 47 in., then leans back at about 45°; the upper part,
  // hinged to fold at about 56 in., goes on at the same slope to 5 ft 9 in. (Plate IV), 19 in. behind the
  // axle. Plate IV: about 4 ft 7 in. wide, the top dipping 2½ in. in the middle, a framed window in the
  // upper part left of centre; under it a hood, riveted on in front, covers the dial sight's carrier. The
  // opening for the cradle runs from the foot to just above the barrel (Auckland); its outline here, and
  // the hood's width, are fitted to the model's moving parts. Grouped so the cutaway can take it away.
  const shieldAll = new THREE.Group();
  body.add(shieldAll);
  const shield = new THREE.Group();
  shieldAll.add(shield);
  m.plateDS = m.plateDS || Object.assign(m.plate.clone(), { side: THREE.DoubleSide });
  const SW = 0.70, FOOT = 0.83, SZ = -0.088, BEND = 1.19;   // half-width; foot; the upright part's front face; the bend
  const SA = Math.atan2(0.243, 0.24);                        // the lean back, from the upright (about 45°)
  const HINGE_T = 0.342, TOP_U = 0.455, DIP = 0.087, RC = 0.07;   // along the slope: bend to hinge, hinge to top
  const slopeZ = (y) => SZ + (y - BEND) * Math.tan(SA);
  const onSlope = (x, t) => V(x, BEND + t * Math.cos(SA), SZ + t * Math.sin(SA));   // front face, t up the slope
  const N_UP = V(0, 0, -1), N_SLOPE = V(0, Math.sin(SA), -Math.cos(SA)), BACK = V(0, -Math.sin(SA), Math.cos(SA));
  const HP = onSlope(0, HINGE_T);
  const dipAt = (x) => (Math.abs(x + 0.01) < 0.18 ? DIP * 0.5 * (1 + Math.cos(Math.PI * (x + 0.01) / 0.18)) : 0);
  const arcPts = (cx, cy, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  // the upright part, either side of the opening (open at the foot and at the bend), notched for the worm
  const SLOT_LOW = [[-0.245, 1.135], [-0.20, 1.152], [-0.165, 1.172], [-0.15, BEND]];
  shieldPanel(shield, m.plate, [[-SW, FOOT], [-0.425, FOOT], [-0.425, 0.905], [-0.355, 0.905], [-0.355, FOOT],
    [-0.245, FOOT], ...SLOT_LOW, [-SW, BEND]], [], [0, 0, SZ]);
  shieldPanel(shield, m.plate, [[0.245, FOOT], [SW, FOOT], [SW, BEND], ...SLOT_LOW.map(([x, y]) => [-x, y]).reverse()], [], [0, 0, SZ]);
  // the sloping part up to the hinge: the opening arched over the barrel, and on the left, under the hood,
  // the opening for the dial sight and its carrier
  const SLOT_UP = [[-0.15, 0], [-0.135, 0.04], [-0.12, 0.09], [-0.10, 0.125], [-0.08, 0.146], [-0.05, 0.16], [0, 0.166]];
  const SIGHT_X0 = -0.44, SIGHT_X1 = -0.155;
  shieldPanel(shield, m.plate, [[-SW, 0], ...SLOT_UP, ...SLOT_UP.slice(0, -1).reverse().map(([x, t]) => [-x, t]), [SW, 0],
    [SW, HINGE_T], [SIGHT_X1, HINGE_T], [SIGHT_X1, 0.05], [SIGHT_X0, 0.05], [SIGHT_X0, HINGE_T], [-SW, HINGE_T]], [], [0, BEND, SZ], [SA, 0, 0]);
  // the upper part, hinged to fold: rounded corners, the dip in the top, the window
  const upper = new THREE.Group();
  upper.position.copy(HP);
  upper.rotation.x = SA;
  shield.add(upper);
  // The window (wide enough for the layer's helmet). Plate IV draws its upper corners about 1½ in. round;
  // the photographs (AK, ES and FP, at the Firepower museum) show the inner one swept round in a long
  // curve under the dip in the top and the outer one tighter, and the edge framed by an angle on the back.
  // The radii and the frame's depth are ASSUMED from them.
  const WX0 = -0.46, WX1 = -0.13, WTOP = TOP_U - 0.068;
  const WRI = [0.085, 0.12], WRO = [0.035, 0.05], WFR = 0.02;   // corners across and up the slope; the frame
  const ellPts = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
  const winEdge = (d) => [[WX0 - d, 0], ...ellPts(WX0 + WRO[0], WTOP - WRO[1], WRO[0] + d, WRO[1] + d, Math.PI, Math.PI / 2, 8),
    ...ellPts(WX1 - WRI[0], WTOP - WRI[1], WRI[0] + d, WRI[1] + d, Math.PI / 2, 0, 16), [WX1 + d, 0]];   // up, across, down
  const topEdge = [];
  for (let i = 1; i < 28; i++) { const x = SW - RC - (i * 2 * (SW - RC)) / 28; topEdge.push([x, TOP_U - dipAt(x)]); }
  shieldPanel(upper, m.plate, [[-SW, 0], ...winEdge(0), [SW, 0], ...arcPts(SW - RC, TOP_U - RC, RC, 0, Math.PI / 2),
    ...topEdge, ...arcPts(-SW + RC, TOP_U - RC, RC, Math.PI / 2, Math.PI)]);
  // the hood (AK from the front; ES and FP from the front left; Plates III and IV): a cowl of thin plate
  // over the dial sight's carrier, its front turned round into its sides, deepest at the top, where the
  // shield leans away behind it, and narrowing to a rounded foot on the upright part; open at the top, its
  // rim at about 57 in. (Plate III), and riveted to the shield along a flange. ASSUMED: its plan (a
  // superellipse), the curve of its foot, the bead round its rim and the rivets on its face.
  const HX0 = -0.445, HX1 = -0.15, HROOF = 1.425, HY0 = 1.14, HYW = 1.225;   // sides; rim; foot; full width from
  const HCX = (HX0 + HX1) / 2, HW = (HX1 - HX0) / 2, HE = 2 / 2.6;
  const hoodFront = [[SZ - 0.003, 1.14], [-0.12, 1.152], [-0.145, 1.178], [-0.158, 1.215], [-0.16, 1.25],
    [-0.16, 1.395], [-0.155, 1.414], [-0.142, HROOF]];   // (z, y), bottom to top: the front on its centre line
  const frontZ = (y) => {
    let i = 0;
    while (i < hoodFront.length - 2 && y > hoodFront[i + 1][1]) i++;
    const [z0, y0] = hoodFront[i], [z1, y1] = hoodFront[i + 1];
    return z0 + (z1 - z0) * THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1);
  };
  const backZ = (y) => (y <= BEND ? SZ : slopeZ(y));
  const hoodW = (y) => HW * Math.sqrt(Math.max(0, 1 - (1 - THREE.MathUtils.clamp((y - HY0) / (HYW - HY0), 0, 1)) ** 2));
  const hoodAt = (y, u) => {   // u from -1 (its left side, on the shield) through 0 (the front) to 1
    const sn = Math.sin((u * Math.PI) / 2), cs = Math.cos((u * Math.PI) / 2), zb = backZ(y);
    return V(HCX + hoodW(y) * Math.sign(sn) * Math.abs(sn) ** HE, y, zb + (frontZ(y) - zb) * Math.abs(cs) ** HE);
  };
  const hoodYs = [...Array.from({ length: 10 }, (_, i) => HY0 + (HYW - HY0) * (1 - Math.cos((i / 10) * (Math.PI / 2)))),
    ...Array.from({ length: 25 }, (_, i) => HYW + ((HROOF - HYW) * i) / 24)];
  {
    const NU = 28, pos = [], idx = [];
    for (const y of hoodYs) for (let j = 0; j <= NU; j++) pos.push(...hoodAt(y, -1 + (2 * j) / NU).toArray());
    for (let i = 0; i + 1 < hoodYs.length; i++) {
      for (let j = 0; j < NU; j++) {
        const a = i * (NU + 1) + j, c = a + NU + 1;
        idx.push(a, a + 1, c + 1, a, c + 1, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(geo, m.plateDS, shield);
    const rim = Array.from({ length: 29 }, (_, j) => hoodAt(HROOF, -1 + j / 14));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim), 48, 0.005, 6), m.plate, shield);
  }
  // its flange, lying on the shield round its foot and up its sides (not over the opening for the cradle)
  const hoodRv = [];
  {
    const slotX = (y) => {   // the upright part's edge by the opening for the cradle
      if (y <= SLOT_LOW[0][1]) return SLOT_LOW[0][0];
      let i = 0;
      while (i < SLOT_LOW.length - 2 && y > SLOT_LOW[i + 1][1]) i++;
      const [x0, y0] = SLOT_LOW[i], [x1, y1] = SLOT_LOW[i + 1];
      return x0 + (x1 - x0) * THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1);
    };
    const onPlate = ([x, y]) => y > BEND || x < slotX(y);
    const at = ([x, y], dz = 0.0015) => V(x, y, backZ(y) - dz);
    const path = [...[...hoodYs].reverse().map((y) => [HCX - hoodW(y), y]), ...hoodYs.slice(1).map((y) => [HCX + hoodW(y), y])];
    const rows = path.map((pt, k) => {
      const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      return [pt, [pt[0] + nx * 0.022, pt[1] + ny * 0.022], [pt[0] + nx * 0.011, pt[1] + ny * 0.011]];
    });
    const p = [];
    for (let k = 0; k + 1 < rows.length; k++) {
      const [a, b] = rows[k], [c, d] = rows[k + 1];
      if (![a, b, c, d].every(onPlate)) continue;
      p.push(...at(a).toArray(), ...at(b).toArray(), ...at(d).toArray(), ...at(a).toArray(), ...at(d).toArray(), ...at(c).toArray());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.computeVertexNormals();
    mesh(geo, m.plateDS, shield);
    // rivets along it, and two rows on the hood's face where it turns into its sides (AK)
    for (let k = 1, l = 0; k < rows.length; k++) {
      const a = rows[k - 1][2], b = rows[k][2];
      l += Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.05 || !onPlate(rows[k][1])) continue;
      l = 0;
      hoodRv.push({ p: at(b, 0.0005).addScaledVector(b[1] > BEND ? N_SLOPE : N_UP, 0.001), n: b[1] > BEND ? N_SLOPE : N_UP });
    }
    for (const u of [-0.62, 0.62]) {
      for (const y of [1.20, 1.265, 1.33, 1.395]) {
        const c = hoodAt(y, u), d = 0.004;
        const n = hoodAt(y, u + d).sub(hoodAt(y, u - d)).cross(hoodAt(y + d, u).sub(hoodAt(y - d, u))).normalize();
        if (n.dot(c.clone().sub(V(HCX, y, backZ(y)))) < 0) n.negate();
        hoodRv.push({ p: c.addScaledVector(n, 0.001), n });
      }
    }
  }
  const strip = (rows) => {   // quads between successive [left, right] pairs of points
    const p = [];
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = rows[i], [c, d] = rows[i + 1];
      p.push(...a.toArray(), ...b.toArray(), ...d.toArray(), ...a.toArray(), ...d.toArray(), ...c.toArray());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.computeVertexNormals();
    return mesh(geo, m.plateDS, shield);
  };
  upper.add(strip(winEdge(0).map(([x, t]) => [V(x, t, 0.007), V(x, t, 0.007 + WFR)])));   // the window's frame
  // rivets: round the edges, along the hinge, round the window and the hood's flanges
  const rv = [];
  const upright = (x, y) => {   // (none in the openings)
    if ((x > -0.435 && x < -0.345 && y < 0.915) || (Math.abs(x) < 0.255 && y < BEND)) return;
    rv.push({ p: V(x, y, SZ - 0.001), n: N_UP });
  };
  const sloped = (x, t) => {
    if ((x > (t < HINGE_T ? SIGHT_X0 : WX0) - 0.01 && x < (t < HINGE_T ? SIGHT_X1 : WX1) + 0.01 && t > 0.04 && t < HINGE_T + WTOP + 0.005)
      || (Math.abs(x) < 0.16 && t < 0.18)) return;
    rv.push({ p: onSlope(x, t).addScaledVector(N_SLOPE, 0.001), n: N_SLOPE });
  };
  for (const s of [-1, 1]) {
    for (let y = FOOT + 0.025; y < BEND; y += 0.07) upright(s * (SW - 0.015), y);
    for (let t = 0.03; t < HINGE_T + TOP_U - RC; t += 0.07) sloped(s * (SW - 0.015), t);
    for (let x = 0.29; x < SW - 0.03; x += 0.06) { upright(s * x, FOOT + 0.015); sloped(s * x, HINGE_T - 0.015); sloped(s * x, HINGE_T + 0.015); }
  }
  for (let x = -0.10; x < 0.27; x += 0.06) { sloped(x, HINGE_T - 0.015); sloped(x, HINGE_T + 0.015); }
  {   // round the window, through its frame, evenly spaced along its edge
    const e = winEdge(0.018), len = [0];
    for (let i = 1; i < e.length; i++) len.push(len[i - 1] + Math.hypot(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1]));
    for (let l = 0.03, i = 1; l < len[len.length - 1] - 0.02; l += 0.06) {
      while (len[i] < l) i++;
      const f = (l - len[i - 1]) / (len[i] - len[i - 1]);
      const x = e[i - 1][0] + f * (e[i][0] - e[i - 1][0]), t = HINGE_T + e[i - 1][1] + f * (e[i][1] - e[i - 1][1]);
      rv.push({ p: onSlope(x, t).addScaledVector(N_SLOPE, 0.001), n: N_SLOPE });
    }
  }
  rv.push(...hoodRv);
  rivets(shield, m.paintB, rv, 0.008);
  // on the back: the hinges, the sliding bolts that hold the upper part up, the edge angles
  for (const x of [-0.04, 0.27]) {
    mesh(cylX(0.013, 0.10, 12), m.paintB, shield, HP.clone().addScaledVector(BACK, 0.02).setX(x).toArray());
    for (const dt of [-0.045, 0.045]) {
      mesh(new THREE.BoxGeometry(0.09, 0.08, 0.006), m.paintB, shield, onSlope(x, HINGE_T + dt).addScaledVector(BACK, 0.010).toArray(), [SA, 0, 0]);
    }
  }
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.035, 0.17, 0.008), m.paintB, shield, onSlope(s * 0.56, HINGE_T + 0.14).addScaledVector(BACK, 0.011).toArray(), [SA, 0, 0]);
    rod(0.008, onSlope(s * 0.56, HINGE_T - 0.035).addScaledVector(BACK, 0.02), onSlope(s * 0.56, HINGE_T + 0.20).addScaledVector(BACK, 0.02), m.steel, shield);
    mesh(new THREE.BoxGeometry(0.05, 0.04, 0.03), m.paintB, shield, onSlope(s * 0.56, HINGE_T - 0.04).addScaledVector(BACK, 0.022).toArray(), [SA, 0, 0]);
    mesh(new THREE.BoxGeometry(0.025, BEND - FOOT, 0.02), m.paintB, shield, [s * (SW - 0.0125), (FOOT + BEND) / 2, SZ + 0.017]);
    mesh(new THREE.BoxGeometry(0.025, HINGE_T + TOP_U - RC, 0.02), m.paintB, shield,
      onSlope(s * (SW - 0.0125), (HINGE_T + TOP_U - RC) / 2).addScaledVector(BACK, 0.017).toArray(), [SA, 0, 0]);
    // the brackets down to the axletree (the outer two at the pipe boxes)
    for (const x of [0.50, 0.62]) mesh(new THREE.BoxGeometry(0.02, 0.20, 0.032), m.paintB, shield, [s * x, 0.80, SZ + 0.023]);
    // the stays, from sockets on brackets in front of the trail up to eyes on the shield's face
    const foot = V(s * 0.27, 0.655, -0.36), head = V(s * 0.55, 1.215, slopeZ(1.215) - 0.03);
    rod(0.012, foot, head, m.paintB, shield);
    mesh(new THREE.BoxGeometry(0.03, 0.045, 0.034), m.paintB, shield, [s * 0.55, 1.215, slopeZ(1.215) - 0.016]);
    mesh(cylZ(0.021, 0.05, 12).rotateX(Math.PI / 2), m.paintB, shield, [s * 0.27, 0.655, -0.36]);
    mesh(new THREE.BoxGeometry(0.04, 0.035, 0.17), m.paintB, shield, [s * 0.27, 0.63, -0.285]);
  }
  // the spare-parts case in its leather, strapped low on the face, right of the opening (a museum photograph)
  mesh(new THREE.BoxGeometry(0.30, 0.14, 0.11), m.leather, shield, [0.45, 0.79, SZ - 0.062]);
  for (const x of [0.36, 0.54]) mesh(new THREE.BoxGeometry(0.025, 0.16, 0.004), m.leather, shield, [x, 0.87, SZ - 0.003]);

  // ---- elevating gear (left): handwheel → bevel pair → worm and wormwheel → cross shaft with two pinions ----
  // The cross shaft runs under the cradle just clear of it at every elevation; its pinions work two
  // toothed arcs pivoted on the trunnions. The handwheel is on the left, by the layer's right hip.
  const ARC_R = 0.335, PIN_R = 0.035, PSI = THREE.MathUtils.degToRad(22);
  const PIN = V(0, TRUNNION.y - (ARC_R + PIN_R) * Math.cos(PSI), TRUNNION.z - (ARC_R + PIN_R) * Math.sin(PSI));   // site
  const ARC_X = 0.177, WW_X = -0.39;
  mesh(cylX(0.015, 0.225 - WW_X), m.steel, trav, T((0.225 + WW_X) / 2, PIN.y, PIN.z));
  const pinions = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(...T(s * ARC_X, PIN.y, PIN.z));
    trav.add(p);
    mesh(cylX(PIN_R - 0.004, 0.02, 16), m.steel, p);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      mesh(new THREE.BoxGeometry(0.02, 0.012, 0.011), m.steel, p, [0, Math.cos(a) * (PIN_R - 0.002), Math.sin(a) * (PIN_R - 0.002)], [a, 0, 0]);
    }
    pinions.push(p);
    mesh(cylX(0.028, 0.024), m.paintB, trav, T(s * (SX + 0.01), PIN.y, PIN.z));   // bearing in the side plate
  }
  // the wormwheel on the end of the shaft, outside the left side plate, and the worm over it
  const wormWheel = new THREE.Group();
  wormWheel.position.set(...T(WW_X, PIN.y, PIN.z));
  trav.add(wormWheel);
  mesh(cylX(0.05, 0.018, 32), m.brassDark, wormWheel);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    mesh(new THREE.BoxGeometry(0.016, 0.008, 0.007), m.brassDark, wormWheel, [0, Math.cos(a) * 0.051, Math.sin(a) * 0.051], [a, 0, 0]);
  }
  const WORM = V(WW_X, PIN.y + 0.068, PIN.z);
  const BEVEL = V(WW_X, WORM.y, 0.16);
  const WHEEL = V(-0.44, WORM.y, BEVEL.z);
  mesh(cylZ(0.016, 0.08, 16), m.thread, trav, T(WORM.x, WORM.y, WORM.z));
  mesh(new THREE.BoxGeometry(0.045, 0.03, 0.10), m.paintB, trav, T(WORM.x, WORM.y + 0.024, WORM.z));      // its bracket, over it
  bar(0.03, 0.02, TV(WORM.x + 0.02, WORM.y + 0.03, WORM.z - 0.01), TV(-SX - 0.02, WORM.y - 0.02, WORM.z - 0.01), m.paintB, trav);
  rod(0.011, TV(WORM.x, WORM.y, WORM.z + 0.04), TV(BEVEL.x, BEVEL.y, BEVEL.z - 0.02), m.steel, trav);
  mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), m.paintB, trav, T(BEVEL.x, BEVEL.y, BEVEL.z));            // bevel box
  mesh(cylX(0.011, BEVEL.x - WHEEL.x), m.steel, trav, T((BEVEL.x + WHEEL.x) / 2, WHEEL.y, WHEEL.z));
  bar(0.03, 0.02, TV(BEVEL.x + 0.02, BEVEL.y + 0.035, BEVEL.z), TV(-SX - 0.02, 0.90, 0.13), m.paintB, trav);
  const elevWheel = buildHandwheel(m, 0.095);
  elevWheel.position.set(...T(WHEEL.x, WHEEL.y, WHEEL.z));
  trav.add(elevWheel);

  // ================= Elevating mass =================
  const elev = new THREE.Group();
  elev.position.set(...T(TRUNNION.x, TRUNNION.y, TRUNNION.z));
  trav.add(elev);
  // the elevating arcs, pivoted on the trunnions, with the sight carrier on the left one's bearing: they
  // stay at the elevation laid when the cradle is freed from them and brought down to load
  const arcs = new THREE.Group();
  arcs.position.copy(elev.position);
  trav.add(arcs);

  // ---- cradle: a hollow U-shaped trough under the howitzer ----
  const CW = 0.114, CWI = 0.102, CB = -0.196;      // half-widths outside and in; centre of the round bottom
  const CTOP = -0.095;                             // top of the walls: the guides
  const CZ0 = -0.946, CZ1 = 0.60;                  // from behind the front cap to the rear ring
  const uShape = (w, wi, top) => {
    const s = new THREE.Shape();
    s.moveTo(-w, top); s.lineTo(-w, CB); s.absarc(0, CB, w, Math.PI, 0, false); s.lineTo(w, top);
    s.lineTo(wi, top); s.lineTo(wi, CB); s.absarc(0, CB, wi, 0, Math.PI, true); s.lineTo(-wi, top);
    return s;
  };
  mesh(new THREE.ExtrudeGeometry(uShape(CW, CWI, CTOP), { depth: CZ1 - CZ0, bevelEnabled: false, curveSegments: 16 }), cradleMat, elev, [0, 0, CZ0]);
  // bands round it, and rivets along its sides
  for (const z of [-0.80, -0.42, -0.04, 0.32]) {
    mesh(new THREE.ExtrudeGeometry(uShape(CW + 0.007, CW - 0.001, CTOP - 0.01), { depth: 0.04, bevelEnabled: false, curveSegments: 16 }), cradleMat, elev, [0, 0, z]);
  }
  {
    const rc = [];
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) rc.push({ p: V(s * (CW + 0.001), -0.13, CZ0 + 0.06 + i * 0.096), n: V(s, 0, 0) });
    rivets(elev, cradleMat, rc, 0.006);
  }
  // guides on top: a bronze-lined ledge for the howitzer's slides, and a lip hooked over them (stopping
  // short of the breech, which sits down between the walls)
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.029, 0.01, CZ1 - CZ0), m.bronze, elev, [s * 0.0995, CTOP - 0.005, (CZ0 + CZ1) / 2]);
    const HZ1 = 0.40;
    mesh(new THREE.BoxGeometry(0.008, 0.041, HZ1 - CZ0), cradleMat, elev, [s * 0.118, -0.0845, (CZ0 + HZ1) / 2]);
    mesh(new THREE.BoxGeometry(0.022, 0.008, HZ1 - CZ0), cradleMat, elev, [s * 0.111, -0.068, (CZ0 + HZ1) / 2]);
    // inside guides for the compressor head
    mesh(new THREE.BoxGeometry(0.008, 0.02, CZ1 - CZ0 - 0.04), m.steel, elev, [s * (CWI - 0.004), -0.208, (CZ0 + CZ1) / 2]);
  }
  // front cap (detachable), and the rear ring of U section with its gunmetal bush and the howitzer stop
  {
    const cap = new THREE.Shape();
    cap.moveTo(-CW, -0.07); cap.lineTo(-CW, CB); cap.absarc(0, CB, CW, Math.PI, 0, false); cap.lineTo(CW, -0.07); cap.closePath();
    mesh(new THREE.ExtrudeGeometry(cap, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 16 }), cradleMat, elev, [0, 0, CZ0 - 0.05]);
    const ring = new THREE.Shape();
    ring.moveTo(-CW - 0.006, CTOP); ring.lineTo(-CW - 0.006, CB); ring.absarc(0, CB, CW + 0.006, Math.PI, 0, false); ring.lineTo(CW + 0.006, CTOP); ring.closePath();
    const bush = new THREE.Path(); bush.absarc(0, -0.208, 0.052, 0, Math.PI * 2, true); ring.holes.push(bush);
    mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.045, bevelEnabled: false, curveSegments: 16 }), cradleMat, elev, [0, 0, CZ1]);
    mesh(latheZ([[0.045, CZ1 + 0.05], [0.058, CZ1 + 0.05], [0.058, CZ1 - 0.005], [0.045, CZ1 - 0.005]], 28), m.bronze, elev, [0, -0.208, 0]);
    for (let i = 0; i < 6; i++) mesh(latheZ([[0.046, CZ1 + 0.0478 + i * 0.0031 + 0.0028], [0.066, CZ1 + 0.0478 + i * 0.0031 + 0.0028], [0.066, CZ1 + 0.0478 + i * 0.0031], [0.046, CZ1 + 0.0478 + i * 0.0031]], 28), m.leather, elev, [0, -0.208, 0]);
  }
  // brackets with the trunnions, rising from the cradle's sides outside the howitzer
  for (const s of [-1, 1]) {
    const br = shapeOf([[-0.20, -0.20], [0.20, -0.20], [0.20, -0.12], [0.06, -0.03], [0.065, 0.0], [0.045, 0.045], [0.0, 0.065], [-0.045, 0.045], [-0.065, 0.0], [-0.06, -0.03], [-0.20, -0.12]]);
    const bg = new THREE.ExtrudeGeometry(br, { depth: 0.02, bevelEnabled: false });
    bg.rotateY(-Math.PI / 2);
    mesh(bg, m.paint, elev, [s > 0 ? 0.157 : -0.137, 0, 0]);
    mesh(new THREE.BoxGeometry(0.025, 0.10, 0.40), m.paint, elev, [s * 0.1265, -0.15, 0]);   // seat on the cradle wall
    mesh(cylX(0.04, 0.075), m.steel, elev, [s * 0.19, 0, 0]);                             // trunnion
    mesh(cylX(0.05, 0.02), m.paintB, elev, [s * 0.147, 0, 0]);
  }

  // ---- elevating arcs, pivoted on the trunnions (in action locked to the cradle by its spring plungers) ----
  const ARC_A0 = THREE.MathUtils.degToRad(-30), ARC_A1 = THREE.MathUtils.degToRad(32);   // behind / ahead of straight down
  const arcPt = (a, r) => [-r * Math.sin(a), -r * Math.cos(a)];        // (z, y) in the cradle's frame
  const plungers = [];
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push(arcPt(ARC_A0 + (ARC_A1 - ARC_A0) * (i / 24), ARC_R - 0.006));
    for (let i = 24; i >= 0; i--) pts.push(arcPt(ARC_A0 + (ARC_A1 - ARC_A0) * (i / 24), ARC_R - 0.05));
    const ag = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 0.016, bevelEnabled: false });
    ag.rotateY(-Math.PI / 2);
    mesh(ag, m.paintB, arcs, [s * ARC_X + 0.008, 0, 0]);
    for (let i = 0; i <= 34; i++) {
      const a = ARC_A0 + 0.02 + (ARC_A1 - ARC_A0 - 0.04) * (i / 34), [z, y] = arcPt(a, ARC_R);
      mesh(new THREE.BoxGeometry(0.016, 0.011, 0.008), m.steel, arcs, [s * ARC_X, y, z], [-a, 0, 0]);
    }
    // the arm up to the bearing on the trunnion, with a strut to the arc's front end
    mesh(new THREE.BoxGeometry(0.016, ARC_R - 0.09, 0.05), m.paintB, arcs, [s * ARC_X, -(ARC_R - 0.05 + 0.045) / 2, 0]);
    const st = mesh(new THREE.BoxGeometry(0.014, 0.03, 1), m.paintB, arcs);
    { const [z1, y1] = arcPt(ARC_A1 - 0.04, ARC_R - 0.03); const a = V(s * ARC_X, -0.04, -0.03), b = V(s * ARC_X, y1, z1); placeBetween(st, a, b); st.scale.z = a.distanceTo(b); }
    mesh(cylX(0.052, 0.022), m.paintB, arcs, [s * ARC_X, 0, 0]);
    // the locking gear's spring plunger, in a housing on the cradle, shot into a hole in the arc's rear end
    const [pz, py] = arcPt(ARC_A0 + 0.1, ARC_R - 0.028);
    mesh(new THREE.BoxGeometry(ARC_X - 0.092, 0.03, 0.05), m.paintB, elev, [s * (0.08 + ARC_X - 0.012) / 2, py, pz]);
    const pl = new THREE.Group();
    pl.position.set(s * (ARC_X - 0.018), py, pz);
    pl.userData.side = s;
    elev.add(pl);
    mesh(cylX(0.008, 0.03), m.steel, pl);
    plungers.push(pl);
  }
  // the locking gear's hand lever, across the rear of the cradle: raised, it draws the plungers
  const lockLever = new THREE.Group();
  lockLever.position.set(0, -0.325, 0.52);
  elev.add(lockLever);
  mesh(cylX(0.008, 0.25), m.steel, lockLever);
  mesh(new THREE.BoxGeometry(0.02, 0.012, 0.12), m.steel, lockLever, [0.13, 0, 0.04]);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.012, 0.05, 0.03), m.paintB, elev, [s * 0.06, -0.31, 0.52]);

  // ---- variable recoil: cam, bar, crank and rod (the handbook's description and plates) ----
  // A cam groove in a bracket on the right capsquare guides a roller on the top of a bar sliding in
  // guides on the cradle. As the cradle elevates the bar is drawn down; through a crank it turns a rod
  // running along the upper right inside of the cradle, whose toothed arc at the front turns a toothed
  // collar on the piston-rod coupling: the rod and its valves turn, and the ports close sooner.
  const MM = V(0.08, -0.13, 0), BAR = V(0.155, 0, 0.245), ROLL_Y = 0.105, CAM_X = 0.175;
  const CUT_DY = 0.03, CRANK = BAR.x - MM.x, SECTOR = 0.08, COLLAR = 0.032;
  const cutDy = (deg) => -CUT_DY * THREE.MathUtils.clamp(deg / 45, 0, 1);
  const cutBar = new THREE.Group();
  cutBar.position.copy(BAR);
  elev.add(cutBar);
  mesh(new THREE.BoxGeometry(0.014, ROLL_Y - MM.y + 0.01, 0.022), m.steel, cutBar, [0, (ROLL_Y + MM.y) / 2, 0]);
  mesh(cylX(0.005, CAM_X - BAR.x + 0.004), m.steel, cutBar, [(CAM_X - BAR.x) / 2, ROLL_Y, 0]);
  mesh(cylX(0.01, 0.01, 16), m.steel, cutBar, [CAM_X - BAR.x - 0.002, ROLL_Y, 0]);          // roller
  for (const y of [-0.06, 0.04]) mesh(new THREE.BoxGeometry(0.018, 0.025, 0.04), m.paintB, elev, [BAR.x, y, BAR.z]);   // guides
  mesh(new THREE.BoxGeometry(0.02, 0.18, 0.035), m.paintB, elev, [0.147, -0.03, BAR.z - 0.034]);                     // on the bracket
  // the cam: a plate on the capsquare with the groove the roller follows from -5° to 45°
  {
    const groove = [], band = [];
    for (let i = 0; i <= 30; i++) {
      const deg = -6 + (52 * i) / 30, e = THREE.MathUtils.degToRad(deg);
      const p = V(0, ROLL_Y + cutDy(deg), BAR.z).applyAxisAngle(V(1, 0, 0), e);
      groove.push(V(CAM_X - 0.001, p.y, p.z));
      band.push([p.z, p.y]);
    }
    const plate = band.map(([z, y]) => { const r = Math.hypot(z, y); return [z * (r + 0.028) / r, y * (r + 0.028) / r]; })
      .concat(band.slice().reverse().map(([z, y]) => { const r = Math.hypot(z, y); return [z * (r - 0.03) / r, y * (r - 0.03) / r]; }));
    const camGroup = new THREE.Group();
    camGroup.position.set(...T(0, TRUNNION.y, TRUNNION.z));
    trav.add(camGroup);
    const cg = new THREE.ExtrudeGeometry(shapeOf(plate), { depth: 0.008, bevelEnabled: false });
    cg.rotateY(-Math.PI / 2);
    mesh(cg, m.paintB, camGroup, [CAM_X + 0.009, 0, 0]);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(groove), 40, 0.0095, 8, false), m.darkSteel, camGroup);
    // its arm up and over to the capsquare
    mesh(new THREE.BoxGeometry(SX + 0.02 - CAM_X, 0.02, 0.05), m.paintB, camGroup, [(SX + 0.02 + CAM_X) / 2, 0.085, 0.07]);
    const arm = mesh(new THREE.BoxGeometry(0.008, 0.02, 1), m.paintB, camGroup);
    { const a = V(CAM_X + 0.005, 0.085, 0.07), b = V(CAM_X + 0.005, band[15][1] + 0.02, band[15][0]); placeBetween(arm, a, b); arm.scale.z = a.distanceTo(b); }
  }
  // the rod along the cradle with its crank (out through the wall to the bar) and its toothed arc
  const cutRod = new THREE.Group();
  cutRod.position.set(MM.x, MM.y, 0);
  elev.add(cutRod);
  const FRONT_Z = CZ0 - 0.072;                                 // the toothed arc and collar, under the housing
  mesh(cylZ(0.009, BAR.z - FRONT_Z + 0.01, 10), m.steel, cutRod, [0, 0, (BAR.z + FRONT_Z - 0.01) / 2]);
  mesh(new THREE.BoxGeometry(CRANK + 0.012, 0.012, 0.016), m.steel, cutRod, [CRANK / 2, 0, BAR.z]);
  const sectorDir = Math.atan2(-0.208 - MM.y, -MM.x);         // towards the coupling
  {
    const sec = new THREE.Group(); sec.position.z = FRONT_Z; sec.rotation.z = sectorDir; cutRod.add(sec);
    mesh(new THREE.BoxGeometry(SECTOR - 0.006, 0.012, 0.012), m.steel, sec, [(SECTOR - 0.006) / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(SECTOR, SECTOR, 0.012, 20, 1, false, Math.PI / 2 - 0.35, 0.7).rotateX(Math.PI / 2), m.brassDark, sec);
  }

  // ---- internals of the cradle (seen in the cutaway) ----
  const internals = new THREE.Group();
  elev.add(internals);
  const BUF_Y = -0.208;                    // the buffer's axis: 9½ in. below the bore
  const CYL_Z0 = -0.94, CYL_Z1 = 0.70, CYL_R = 0.044, PISTON_Z = 0.625;
  const COMP_Z1 = CYL_Z0 + 0.03;           // rear face of the compressor head
  const RING_Z0 = CZ1;                     // the springs' stop: the rear ring
  // three running-out springs in series, two wound left-handed and one right, with parting plates
  const SPRING_T = 0.012 / ((RING_Z0 - COMP_Z1) / 3);
  const springs = [-1, 1, -1].map((hand) => rectSpring(0.047, 0.081, SPRING_T, 12, hand, m.spring));
  const parting = [0, 1].map(() => mesh(latheZ([[0.047, 0.01], [0.082, 0.01], [0.082, 0.0], [0.047, 0.0]], 32), m.steel, internals));
  for (const sp of springs) { sp.position.set(0, BUF_Y, 0); internals.add(sp); }
  // piston rod, held by the front cap's coupling, and the piston near the rear of the cylinder: both
  // turned by the cut-off gear
  const pistonTurn = new THREE.Group();
  pistonTurn.position.set(0, BUF_Y, 0);
  internals.add(pistonTurn);
  mesh(cylZ(0.016, PISTON_Z - CZ0 + 0.03, 14), m.steel, pistonTurn, [0, 0, (PISTON_Z + CZ0 - 0.03) / 2]);
  mesh(cylZ(CYL_R - 0.003, 0.032, 28), m.steel, pistonTurn, [0, 0, PISTON_Z]);
  for (let i = 0; i < 4; i++) {                                // the ports, and the recoil valve's ring over them
    const a = (i / 4) * Math.PI * 2 + 0.4;
    mesh(cylZ(0.006, 0.034, 10), m.darkSteel, pistonTurn, [Math.cos(a) * 0.028, Math.sin(a) * 0.028, PISTON_Z]);
  }
  mesh(latheZ([[0.02, PISTON_Z - 0.016], [CYL_R - 0.004, PISTON_Z - 0.016], [CYL_R - 0.004, PISTON_Z - 0.026], [0.02, PISTON_Z - 0.026]], 28), m.bronze, pistonTurn);
  internals.visible = false;

  // ---- the front cap's fittings: coupling, nut and pin, the toothed collar, and the degree scale ----
  const coupling = new THREE.Group();
  const CAP_Z = CZ0 - 0.054, HOUSE_Z = CAP_Z - 0.036;           // front of the cap; front of the housing on it
  coupling.position.set(0, BUF_Y, CAP_Z);
  elev.add(coupling);
  mesh(cylZ(0.024, 0.045, 20), m.steel, coupling, [0, 0, -0.022]);
  mesh(cylZ(0.033, 0.024, 6), m.steel, coupling, [0, 0, HOUSE_Z - CAP_Z - 0.013]);        // nut
  mesh(new THREE.BoxGeometry(0.003, 0.052, 0.002), m.darkSteel, coupling, [0, 0, HOUSE_Z - CAP_Z - 0.0255]);  // the line cut in it
  mesh(cylX(0.004, 0.08), m.steel, coupling, [0, 0, HOUSE_Z - CAP_Z - 0.006]);            // pin
  mesh(new THREE.BoxGeometry(0.006, 0.03, 0.003), m.brass, coupling, [0, -0.047, HOUSE_Z - CAP_Z - 0.002]);  // index arrow
  mesh(new THREE.CylinderGeometry(COLLAR, COLLAR, 0.014, 24).rotateX(Math.PI / 2), m.brassDark, coupling, [0, 0, FRONT_Z - CAP_Z]);   // toothed collar
  // degree scale on the housing, 0° to 45°, round the coupling: the arrow follows the elevation
  const coupleAngle = (deg) => Math.asin(-cutDy(deg) / CRANK) * (SECTOR / COLLAR);
  for (let d = 0; d <= 45; d += 5) {
    const a = -Math.PI / 2 + coupleAngle(d), major = d % 15 === 0, r = 0.066 + (major ? 0.007 : 0.004);
    mesh(new THREE.BoxGeometry(0.0025, major ? 0.014 : 0.008, 0.002), m.brass, elev,
      [Math.cos(a) * r, BUF_Y + Math.sin(a) * r, HOUSE_Z - 0.001], [0, 0, a - Math.PI / 2]);
  }
  // the housing over the toothed arc and collar, and the hinged bolt on the right
  mesh(new THREE.BoxGeometry(0.17, 0.19, CAP_Z - HOUSE_Z), cradleMat, elev, [0.015, -0.195, (CAP_Z + HOUSE_Z) / 2]);
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 12), m.steel, elev, [CW - 0.005, -0.25, CAP_Z - 0.01]);
  mesh(new THREE.BoxGeometry(0.012, 0.03, 0.03), m.steel, elev, [CW - 0.012, -0.25, CAP_Z - 0.024]);

  // ---- reciprocating sight carrier (left) with elevation drum, sight clinometer and dial sight ----
  // It hangs on the bracket fixed to the bearing of the left-hand arc. The layer sets the elevation on the
  // drum, which tilts the sight down on its carrier by that amount; he then elevates until the sight is
  // back on the aiming point (and the clinometer bubble central). Plates III and IV stand the dial sight in
  // the window of the shield's upper part, its head about 61 in. up, 5½ in. behind the axle and 11 in. left
  // of the centre line, with the carrier under it behind the hood; the bracket's shape is ASSUMED.
  const SIGHT_AT = V(-0.285, 0.345, 0.15);                                    // the dial sight's base, at 0°
  const CAR = V(SIGHT_AT.x + 0.06, SIGHT_AT.y - 0.14, SIGHT_AT.z + 0.08);     // the carrier's pivot
  {
    const BX = -ARC_X - 0.011;                                                // up from the arc's bearing
    bar(0.012, 0.045, V(BX, 0.035, 0.0), V(BX, CAR.y - 0.015, CAR.z - 0.025), m.paintB, arcs);
    mesh(cylX(0.03, 0.026), m.paintB, arcs, [BX, CAR.y, CAR.z]);
  }
  mesh(cylX(0.022, 0.06), m.steel, arcs, [CAR.x + 0.02, CAR.y, CAR.z]);
  const recip = new THREE.Group();
  recip.position.copy(CAR);
  arcs.add(recip);
  mesh(new THREE.BoxGeometry(0.05, 0.11, 0.10), m.paintB, recip, [-0.02, 0.05, 0]);
  mesh(new THREE.BoxGeometry(0.03, 0.02, 0.2), m.paintB, recip, [-0.02, 0.0, 0.04]);
  const elevDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 48).rotateZ(Math.PI / 2),
    [new THREE.MeshStandardMaterial({ map: degreeScaleTexture(), metalness: 0.7, roughness: 0.35 }), m.brass, m.brass]);
  elevDrum.position.set(-0.075, 0.03, 0.08);
  elevDrum.castShadow = true;
  recip.add(elevDrum);
  mesh(cylX(0.016, 0.03, 20), m.knurl, recip, [-0.11, 0.03, 0.08]);
  const idxS = new THREE.Shape(); idxS.moveTo(-0.007, 0.014); idxS.lineTo(0.007, 0.014); idxS.lineTo(0, 0); idxS.closePath();
  mesh(new THREE.ExtrudeGeometry(idxS, { depth: 0.03, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.015, 0, 0), m.brass, recip, [-0.075, 0.079, 0.08]);
  const clino = new THREE.Group();
  clino.position.set(-0.02, 0.115, 0.05);
  recip.add(clino);
  mesh(new THREE.BoxGeometry(0.035, 0.012, 0.13), m.enamel, clino);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 16).rotateX(Math.PI / 2), m.vial, clino, [0, 0.012, 0]);
  const bubble = mesh(new THREE.SphereGeometry(0.0055, 12, 8), m.bubble, clino, [0, 0.015, 0]);
  bubble.scale.set(1, 0.7, 1.6);
  mesh(new THREE.BoxGeometry(0.04, 0.025, 0.05), m.paintB, recip, [-0.045, 0.075, -0.06]);   // the sight socket's arm
  mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.064, 16), m.paintB, recip, [-0.06, 0.094, -0.08]);
  const sight = buildDialSight(m);
  sight.position.set(-0.06, 0.14, -0.08);
  recip.add(sight);
  gun.sightEye = new THREE.Object3D();
  gun.sightEye.position.set(0, 0.10, -0.065);
  sight.add(gun.sightEye);

  // ================= Recoiling parts =================
  const recoil = new THREE.Group();
  elev.add(recoil);
  const H = 0.127, HR = 0.07, MY = 0.085;       // breech end: half-side and corner radius; mortise half-height
  const MZ0 = CHAMBER_Z, MZ1 = 0.664;           // the mortise, front and back
  const BLOCK_Z1 = 0.661;
  const sq = roundedSquare(H, HR);

  // the barrel: jacket, B hoop and the tapering A tube, plain to the muzzle
  mesh(latheZ([[0.0625, 0.43], [0.1245, 0.43], [0.1245, 0.135], [0.130, 0.130], [0.130, -0.066], [0.127, -0.071], [0.108, -0.071],
    [0.106, -0.09], [0.0805, MUZZLE_Z + 0.006], [0.077, MUZZLE_Z]], 64), barrelMat, recoil, [0, BY, 0]);
  mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10), m.steel, recoil, [0.0, BY + 0.1305, -0.02]);    // B hoop's check screw
  // bore: 32 grooves, twist increasing towards the muzzle (Mk I)
  const bore = buildBore({ ...m, boreSteel: boreMat }, { length: BORE_Z - MUZZLE_Z, radius: 0.05715, depth: 0.0013, grooves: 32, turns: 0.55 });
  bore.position.set(0, BY, BORE_Z);
  recoil.add(bore);
  mesh(latheZ([[0.0625, CHAMBER_Z - 0.095], [0.0586, CHAMBER_Z - 0.108], [0.0575, BORE_Z]], 48), boreMat, recoil, [0, BY, 0], null, { cast: false });  // forcing cone
  mesh(new THREE.CylinderGeometry(0.0625, 0.0625, 0.095, 48, 1, true).rotateX(Math.PI / 2), boreMat, recoil, [0, BY, CHAMBER_Z - 0.0475], null, { cast: false });
  mesh(latheZ([[0.0585, MUZZLE_Z + 0.004], [0.063, MUZZLE_Z], [0.077, MUZZLE_Z]], 64), crownMat, recoil, [0, BY, 0], null, { cast: false });
  gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, BY, FACE_Z - 0.02); recoil.add(gun.boreEye);

  // slides along the lower sides, on the cradle's guides: one pair on the jacket, one under the A tube
  for (const [z0, z1, web] of [[0.135, 0.48, 0.03], [-0.945, -0.574, 0.026]]) {
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.024, 0.02, z1 - z0), m.bronze, recoil, [s * 0.1, BY - 0.118, (z0 + z1) / 2]);
    mesh(new THREE.BoxGeometry(0.176, 0.014, z1 - z0), m.paintB, recoil, [0, BY - 0.115, (z0 + z1) / 2]);
    mesh(new THREE.BoxGeometry(0.09, web, z1 - z0 - 0.02), m.paintB, recoil, [0, BY - 0.108 + web / 2, (z0 + z1) / 2]);
  }
  // the four lubricators on the slides
  for (const [x, z] of [[-0.085, 0.30], [0.085, 0.30], [-0.085, -0.76], [0.085, -0.76]]) {
    mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 10), m.brass, recoil, [x, BY - 0.1, z]);
    mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.005, 10), m.brass, recoil, [x, BY - 0.09, z]);
  }

  // ---- breech end of the jacket: the part ahead of the mortise, the bridges above and below it, and
  // the rear wall, open in a C so that the back of the block shows ----
  {
    const s = shapeOf(sq);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.0695, 0, Math.PI * 2, true); s.holes.push(hole);
    mesh(new THREE.ExtrudeGeometry(s, { depth: MZ0 - 0.43, bevelEnabled: false, curveSegments: 24 }), ringMat, recoil, [0, BY, 0.43]);
  }
  for (const upS of [true, false]) {
    mesh(new THREE.ExtrudeGeometry(shapeOf(cutAt(sq, upS ? MY : -MY, upS)), { depth: MZ1 - MZ0, bevelEnabled: false }), ringMat, recoil, [0, BY, MZ0]);
    mesh(new THREE.PlaneGeometry(2 * (H - 0.012), MZ1 - MZ0), ringSteel, recoil, [0, BY + (upS ? MY - 0.0005 : -MY + 0.0005), (MZ0 + MZ1) / 2], [upS ? Math.PI / 2 : -Math.PI / 2, 0, 0], { cast: false });
  }
  // the rear wall: the C opening is the loading way, round the bore and out to the left side
  const R_O = 0.072, S0 = -0.05, S1 = 0.006;
  // (outline: from the left side just below the slot, anticlockwise round the outside to just above it,
  // in along the slot, clockwise round the opening, and out again)
  const cPath = (outerPts, h) => {
    const c0 = Math.sqrt(R_O * R_O - S0 * S0), c1 = Math.sqrt(R_O * R_O - S1 * S1);
    const a0 = Math.atan2(S0, -c0), a1 = Math.atan2(S1, -c1);
    const pts = [[-h, S0], ...outerPts, [-h, S1], [-c1, S1]];
    for (let i = 1; i < 48; i++) { const a = a1 + (a0 - a1) * (i / 48); pts.push([R_O * Math.cos(a), R_O * Math.sin(a)]); }
    pts.push([-c0, S0]);
    return pts;
  };
  {
    const c = H - HR, n = 9, o = [];
    for (const [cx, cy, a0] of [[-c, -c, Math.PI], [c, -c, Math.PI * 1.5], [c, c, 0], [-c, c, Math.PI / 2]]) {
      for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; o.push([cx + HR * Math.cos(a), cy + HR * Math.sin(a)]); }
    }
    mesh(new THREE.ExtrudeGeometry(shapeOf(cPath(o, H)), { depth: FACE_Z - MZ1, bevelEnabled: false }), ringMat, recoil, [0, BY, MZ1]);
    // its bright front face, which the block bears on
    const h = H - 0.012;
    mesh(new THREE.ShapeGeometry(shapeOf(cPath([[-h, -MY], [h, -MY], [h, MY], [-h, MY]], h))), ringSteel, recoil, [0, BY, MZ1 - 0.0005], null, { cast: false });
  }
  // the bright face round the chamber mouth, with the recess for the cartridge's rim
  {
    const s = shapeOf([[-(H - 0.012), -MY], [H - 0.012, -MY], [H - 0.012, MY], [-(H - 0.012), MY]]);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.069, 0, Math.PI * 2, true); s.holes.push(hole);
    mesh(new THREE.ShapeGeometry(s, 32), ringSteel, recoil, [0, BY, MZ0 + 0.0005], null, { cast: false });
    mesh(new THREE.CylinderGeometry(0.069, 0.069, 0.006, 48, 1, true).rotateX(Math.PI / 2), ringSteel, recoil, [0, BY, MZ0 - 0.003], null, { cast: false });
    mesh(latheZ([[0.0625, MZ0 - 0.006], [0.069, MZ0 - 0.006]], 48), ringSteel, recoil, [0, BY, 0], null, { cast: false });
  }
  // the lug under the rear of the jacket that carries the buffer cylinder, with the cylinder's nut, its
  // retaining plunger, and the filling and emptying plugs in the rear of the buffer
  {
    const yb = BUF_Y - BY;
    const ls = new THREE.Shape();
    ls.moveTo(-0.075, -0.09); ls.lineTo(0.075, -0.09);
    ls.quadraticCurveTo(0.045, -0.15, 0.056, yb + 0.04);
    ls.absarc(0, yb, 0.069, Math.atan2(0.04, 0.056), Math.PI - Math.atan2(0.04, 0.056), true);
    ls.quadraticCurveTo(-0.045, -0.15, -0.075, -0.09);
    mesh(new THREE.ExtrudeGeometry(ls, { depth: FACE_Z - 0.672 - 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 16 }), ringMat, recoil, [0, BY, 0.672 + 0.004]);
    mesh(cylZ(0.056, 0.018, 6), m.steel, recoil, [0, BUF_Y, FACE_Z + 0.009]);                // the cylinder's nut
    mesh(cylZ(0.04, 0.012, 32), bufferMat, recoil, [0, BUF_Y, FACE_Z + 0.024]);             // rear plug
    for (const dy of [0.022, -0.022]) mesh(cylZ(0.008, 0.008, 6), m.brass, recoil, [0, BUF_Y + dy, FACE_Z + 0.033]);
    mesh(cylZ(0.006, 0.014, 10), m.steel, recoil, [0.062, BUF_Y + 0.03, FACE_Z + 0.006]);   // plunger
  }
  // the buffer cylinder, recoiling with the howitzer; the compressor head screwed on its front end
  const bufferCyl = mesh(cylZ(CYL_R, CYL_Z1 - CYL_Z0, 32), bufferMat, recoil, [0, BUF_Y, (CYL_Z0 + CYL_Z1) / 2]);
  const recInternals = new THREE.Group();
  recoil.add(recInternals);
  mesh(latheZ([[0.03, CYL_Z0 + 0.03], [0.083, CYL_Z0 + 0.03], [0.083, CYL_Z0 + 0.005], [0.078, CYL_Z0], [0.03, CYL_Z0]], 40), m.bronze, recInternals, [0, BUF_Y, 0]);
  mesh(cylZ(0.05, 0.04, 24), m.steel, recInternals, [0, BUF_Y, CYL_Z0 + 0.012]);          // stuffing box and gland
  recInternals.visible = false;

  // engraved on the top of the jacket: the weight (cwt-qr-lb), the mark, the maker and year, the number
  // (as on the Royal Artillery Museum's Mk I, R.G.F. 1916, No. 1225)
  {
    const t = tex.stencil([{ text: '7-3-5', size: 24 }, { text: 'Q.F. 4.5 INCH HOWR MARK I.', size: 17 }, { text: 'R.G.F. 1916', size: 20 }, { text: 'No 1225', size: 20 }], 320, 192, null);
    const mat = C(new THREE.MeshStandardMaterial({ map: t, transparent: true, metalness: 0.5, roughness: 0.55, depthWrite: false }));
    mesh(new THREE.PlaneGeometry(0.105, 0.063), mat, recoil, [0, BY + H + 0.0008, 0.462], [-Math.PI / 2, 0, 0], { cast: false });
    // the clinometer plane at the rear, and SAFE and FIRE impressed by the safety stop
    mesh(new THREE.BoxGeometry(0.1, 0.003, 0.045), ringSteel, recoil, [0.01, BY + H + 0.0015, 0.722]);
    const sf = tex.stencil([{ text: 'SAFE      FIRE', size: 30 }], 256, 64, null);
    mesh(new THREE.PlaneGeometry(0.075, 0.019), C(new THREE.MeshStandardMaterial({ map: sf, transparent: true, metalness: 0.5, roughness: 0.55, depthWrite: false })),
      recoil, [0.045, BY + H + 0.0008, 0.562], [-Math.PI / 2, 0, 0], { cast: false });
  }
  // the safety stop: a small turning stop with a pointer, set to FIRE
  mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 16), pinMat, recoil, [0.045, BY + H + 0.006, 0.585]);
  mesh(new THREE.BoxGeometry(0.026, 0.005, 0.006), pinMat, recoil, [0.057, BY + H + 0.014, 0.58], [0, 0.35, 0]);
  // the catch lug on the right of the jacket that the breech lever's catch springs into
  mesh(new THREE.BoxGeometry(0.05, 0.025, 0.03), ringMat, recoil, [0.105, BY + 0.095, 0.37]);

  // ---- the sliding block: square, hollow, drawn out to the right ----
  const block = new THREE.Group();
  recoil.add(block);
  const BX0 = -0.142, BX1 = H;           // closed: its left end stands out of the jacket's left side
  const bw = BX1 - BX0, bcx = (BX0 + BX1) / 2;
  mesh(new THREE.BoxGeometry(bw, MY * 2 - 0.003, BLOCK_Z1 - MZ0 - 0.002), blockSteel, block, [bcx, BY, (MZ0 + BLOCK_Z1) / 2]);
  mesh(new THREE.PlaneGeometry(bw - 0.01, MY * 2 - 0.02), faceSteel, block, [bcx, BY, MZ0 + 0.0011], [0, Math.PI, 0], { cast: false });
  mesh(latheZ([[0.012, MZ0 + 0.0006], [0.012, MZ0 + 0.004]], 20), m.brass, block, [0, BY, 0], null, { cast: false });   // firing hole bush
  // its bright ends, the left one stepped
  mesh(new THREE.BoxGeometry(0.004, MY * 2 - 0.006, BLOCK_Z1 - MZ0 - 0.012), faceSteel, block, [BX0 - 0.001, BY, (MZ0 + BLOCK_Z1) / 2]);
  mesh(new THREE.BoxGeometry(0.006, MY * 2 - 0.03, BLOCK_Z1 - MZ0 - 0.05), faceSteel, block, [BX0 - 0.004, BY, (MZ0 + BLOCK_Z1) / 2 + 0.01]);
  mesh(new THREE.BoxGeometry(0.004, MY * 2 - 0.006, BLOCK_Z1 - MZ0 - 0.012), faceSteel, block, [BX1 + 0.001, BY, (MZ0 + BLOCK_Z1) / 2]);
  // the two projections that throw the extractor, on the front of its left end
  for (const dy of [-0.05, 0.05]) mesh(new THREE.BoxGeometry(0.018, 0.012, 0.008), faceSteel, block, [BX0 + 0.012, BY + dy, MZ0 - 0.002]);
  // its back: the cover plate with its retaining catch, and the end of the striker guide
  mesh(new THREE.BoxGeometry(0.1, 0.034, 0.004), faceSteel, block, [-0.05, BY, BLOCK_Z1 + 0.0005]);
  for (const x of [-0.1, 0.0]) mesh(cylZ(0.017, 0.004, 20), faceSteel, block, [x, BY, BLOCK_Z1 + 0.0005]);
  const catchG = mesh(new THREE.SphereGeometry(0.009, 14, 10), m.steel, block, [-0.07, BY, BLOCK_Z1 + 0.002]);
  catchG.scale.set(1.5, 0.8, 0.18);
  mesh(cylZ(0.011, 0.003, 20), m.steel, block, [0, BY, BLOCK_Z1 + 0.002]);
  mesh(cylZ(0.004, 0.0035, 10), pinMat, block, [0, BY, BLOCK_Z1 + 0.002]);

  // the breech mechanism lever, on its vertical pin at the right rear, lying forward along the right side
  // of the jacket; its cam plate's stud runs in the groove across the top of the block
  const LEVER_PIVOT = V(0.128, BY, 0.62), LEVER_LEN = 0.234, LEVER_MAX = 1.75;
  const STUD = V(-0.042, 0, -0.042);
  const blockS = (u) => THREE.MathUtils.smoothstep(u, 0.12, 0.95);
  {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, st = STUD.clone().applyAxisAngle(V(0, 1, 0), -LEVER_MAX * u).add(LEVER_PIVOT);
      pts.push(V(st.x - BLOCK_TRAVEL * blockS(u), BY + MY - 0.0005, st.z));
    }
    const gr = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.007, 6, false), grooveMat, block, null, null, { cast: false });
    gr.scale.set(1, 1, 1);
  }
  const lever = new THREE.Group();
  lever.position.copy(LEVER_PIVOT);
  recoil.add(lever);
  mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.062, 20), m.steel, lever, [0, 0.12, 0]);           // the pin's boss
  mesh(new THREE.SphereGeometry(0.019, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.steel, lever, [0, 0.151, 0]);
  mesh(taperBox(LEVER_LEN, 0.022, 0.026, 0.03, 0.036), m.steel, lever, [0.004, 0.106, -LEVER_LEN / 2]);
  bar(0.022, 0.007, V(0, MY + 0.002, 0), V(STUD.x, MY + 0.002, STUD.z), pinMat, lever);                  // the cam plate
  mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 16), m.steel, lever, [0.004, 0.137, -LEVER_LEN + 0.006]);   // the upright handle
  mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.025, 16), m.knurl, lever, [0.004, 0.155, -LEVER_LEN + 0.006]);
  mesh(new THREE.SphereGeometry(0.0145, 16, 10), m.steel, lever, [0.004, 0.17, -LEVER_LEN + 0.006]);
  mesh(new THREE.BoxGeometry(0.014, 0.014, 0.03), m.brassDark, lever, [0.004, 0.103, -LEVER_LEN - 0.012]);   // the catch
  mesh(new THREE.BoxGeometry(0.008, 0.02, 0.012), m.steel, lever, [0.004, 0.124, -LEVER_LEN + 0.03]);       // its thumb piece
  mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 12), pinMat, lever, [STUD.x, MY - 0.004, STUD.z]);   // the cam stud
  mesh(new THREE.BoxGeometry(0.03, 0.012, 0.03), ringMat, recoil, [0.13, BY + 0.094, 0.62]);              // lower bearing of the pin

  // the striker, its mainspring and the firing lever, in the block on the bore axis
  mesh(latheZ([[0.009, MZ0 + 0.004], [0.009, BLOCK_Z1 - 0.01]], 16), pinMat, block, [0, BY, 0], null, { cast: false });   // channel
  const striker = new THREE.Group();
  striker.position.set(0, BY, 0);
  block.add(striker);
  mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.009, 16).rotateX(Math.PI / 2), m.steel, striker, [0, 0, MZ0 + 0.06]);   // rebound collar
  mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.056, 12).rotateX(Math.PI / 2), m.steel, striker, [0, 0, MZ0 + 0.032]);    // firing pin
  mesh(new THREE.SphereGeometry(0.0028, 10, 8), m.brass, striker, [0, 0, MZ0 + 0.004]);
  mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.08, 10).rotateX(Math.PI / 2), m.steel, striker, [0, 0, MZ0 + 0.104]);
  const mainspring = buildSpring(0.0062, 0.001, 9, m.spring);
  mainspring.position.set(0, BY, BLOCK_Z1 - 0.012);
  mainspring.rotation.y = Math.PI;
  block.add(mainspring);
  const firingK = new THREE.Group();          // pivoted beside the striker; the trigger bolt trips it
  firingK.position.set(-0.024, BY + 0.004, 0.61);
  block.add(firingK);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 10), pinMat, firingK);
  mesh(new THREE.BoxGeometry(0.008, 0.012, 0.05), m.steel, firingK, [0.006, 0, -0.018], [0, -0.35, 0]);
  mesh(new THREE.BoxGeometry(0.012, 0.01, 0.008), m.steel, firingK, [0.014, 0, -0.04]);

  // one extractor, pivoted on a vertical pin at the right of the chamber mouth: its two arms hold the
  // case's rim, its thumb piece stands out of the right side of the jacket
  const extractor = new THREE.Group();
  extractor.position.set(0.09, BY, MZ0 - 0.005);
  recoil.add(extractor);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 10), extractorMat, extractor);
  mesh(new THREE.BoxGeometry(0.012, 0.11, 0.008), extractorMat, extractor, [-0.004, 0, 0]);
  for (const dy of [-0.042, 0.042]) mesh(new THREE.BoxGeometry(0.036, 0.012, 0.006), extractorMat, extractor, [-0.026, dy, 0.002]);   // arms on the rim
  mesh(new THREE.BoxGeometry(0.055, 0.012, 0.01), extractorMat, extractor, [0.03, -0.056, 0]);   // thumb piece

  // the trigger lever on top of the jacket, pointing forward and to the left at 40° to the axis, with
  // its aluminium handgrip; the trigger bolt through the jacket below it
  const TRIG = V(0, BY + H, 0.625), TRIG_A = THREE.MathUtils.degToRad(40), TRIG_LEN = 0.165;
  const trigEnd = V(-Math.sin(TRIG_A) * TRIG_LEN, 0.012, -Math.cos(TRIG_A) * TRIG_LEN);           // relative to the bolt
  const gripEnd = trigEnd.clone().add(V(-0.032, -0.034, 0.15));
  const trigger = new THREE.Group();
  trigger.position.copy(TRIG);
  recoil.add(trigger);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 16), pinMat, trigger, [0, 0.0, 0]);             // trigger bolt
  mesh(cylZ(0.009, 0.004, 6).rotateX(Math.PI / 2), m.steel, trigger, [0, 0.022, 0]);
  {
    const q = mesh(new THREE.BoxGeometry(0.016, 0.008, 1), m.steel, trigger);
    const a = V(0, 0.012, 0), b = trigEnd.clone(); placeBetween(q, a, b); q.scale.z = a.distanceTo(b) + 0.01;
    const g = mesh(new THREE.CylinderGeometry(0.0105, 0.0115, 1, 14).rotateX(Math.PI / 2), m.alu, trigger);
    placeBetween(g, trigEnd, gripEnd); g.scale.z = trigEnd.distanceTo(gripEnd);
    mesh(new THREE.SphereGeometry(0.012, 12, 8), m.alu, trigger, gripEnd.toArray());
    mesh(new THREE.TorusGeometry(0.008, 0.0022, 6, 14), m.steel, trigger, gripEnd.clone().add(V(-0.004, -0.008, 0.008)).toArray(), [0, Math.PI / 2, 0]);
  }

  // the lanyard, from the handgrip to its toggle, which the layer takes in his right hand to fire. The
  // toggle is in the saddle's frame: it hangs under the grip, and when he pulls it comes forward and to
  // the left, towards him at the sight (`firingLever`, whose knob is where his hand goes: see src/crew.js)
  const firingLever = new THREE.Group();
  trav.add(firingLever);
  mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10).rotateZ(Math.PI / 2), m.toggle, firingLever, [0, 0.165, 0]);
  const cord = mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), m.rope, trav);

  // anchors for the loaded rounds and effects
  const chamber = new THREE.Object3D(); chamber.position.set(0, BY, CHAMBER_Z); recoil.add(chamber);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, BY, MUZZLE_Z - 0.02); recoil.add(muzzle);
  const breechFace = new THREE.Object3D(); breechFace.position.set(0, BY, FACE_Z); recoil.add(breechFace);

  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  gun.cutAnchors = {
    block: anchor(block, 0.07, BY - 0.04, 0.585),
    firingPin: anchor(striker, 0, 0.0, MZ0 + 0.05),
    extractor: anchor(extractor, -0.02, -0.03, 0.0),
    charge: anchor(chamber, 0, -0.02, -0.05),
    cutoff: anchor(cutBar, 0.012, -0.06, 0),
    springs: anchor(internals, 0.085, BUF_Y - 0.03, -0.45),
  };
  gun.anchors = {
    barrel: anchor(recoil, 0, BY + 0.11, -0.62),
    breech: anchor(recoil, -0.06, BY + 0.15, 0.69),
    lever: anchor(lever, 0.004, 0.155, -LEVER_LEN + 0.006),
    cradle: anchor(elev, 0.0, -0.35, -0.55),
    shield: anchor(shield, 0.40, 1.62, 0.30),
    sight: anchor(sight, 0, 0.13, 0),
    carrier: anchor(recip, -0.09, 0.08, 0.08),
    clino: anchor(clino, 0, 0.04, 0),
    elevWheel: anchor(elevWheel, -0.02, 0.1, 0),
    travWheel: anchor(travWheel, -0.035, TW_R, 0),
    arc: anchor(arcs, -ARC_X - 0.01, -ARC_R - 0.02, -0.05),
    ql: anchor(lockLever, 0.13, 0.0, 0.09),
    trail: anchor(body, 0.0, 0.40, 1.45),
    spade: anchor(body, 0, 0.04, 2.30),
    wheel: anchor(wheels[1], 0.1, 0.72, 0),
  };

  Object.assign(gun, {
    root, jump, body, trav, elev, arcs, recoil, shield, lever, block, firingLever, trigger, wheels, recip, sightAim: recip,
    elevWheel, travWheel, pinion: pinions[0], nut, chamber, muzzle, breechFace, internals,
    qeDeg: 20, qeTarget: 20, drumDeg: 20, aosDeg: 0, aosTarget: 0, elevDeg: 20, travDeg: 0, travTarget: 0,
    yardsForQE: (qe) => qe * 150,
    cradleDeg: 20, recoilPos: 0, breechT: 0, jumpAngle: 0, leverPull: 0, strikerT: 0, cutaway: false,
  });

  const cradleParts = [];
  gun.setCutaway = (on) => {
    gun.cutaway = on;
    shieldAll.visible = !on;
    for (const [mt, op] of [[cradleMat, 0.16], [bufferMat, 0.3]]) {
      mt.transparent = on; mt.opacity = on ? op : 1; mt.depthWrite = !on; mt.needsUpdate = true;
    }
    internals.visible = on;
    recInternals.visible = on;
    for (const p of cradleParts) p.castShadow = !on;
    for (const mt of clipMats) { mt.clippingPlanes = on ? cutPlanes : null; mt.needsUpdate = true; }
  };

  // The No. 7 carrier's drum is turned quickly by hand; the howitzer is then elevated to follow it.
  const ELEV_RATE = 4.0, DRUM_RATE = 14, TRAV_RATE = 1.2;
  const step = (v, tgt, rate, dt) => v + THREE.MathUtils.clamp(tgt - v, -rate * dt, rate * dt);
  const X = V(1, 0, 0), Y = V(0, 1, 0);
  const _g = V(), _b = V(), _t = V(), _q = new THREE.Quaternion(), _z = V(0, 0, 1);
  const HANG = V(-0.13, -0.15, -0.07), PULLED = V(-0.20, -0.10, -0.28);   // the toggle, from the grip
  const toSaddle = (p, e) => p.applyAxisAngle(X, e).add(elev.position);
  gun.update = (dt) => {
    const d0 = gun.drumDeg, q0 = gun.qeDeg, a0 = gun.aosDeg, t0 = gun.travDeg;
    gun.drumDeg = step(gun.drumDeg, gun.qeTarget, DRUM_RATE, dt);
    gun.qeDeg = step(gun.qeDeg, gun.drumDeg, ELEV_RATE, dt);
    gun.aosDeg = step(gun.aosDeg, gun.aosTarget, ELEV_RATE, dt);
    gun.travDeg = step(gun.travDeg, gun.travTarget, TRAV_RATE, dt);
    gun.laying = Math.abs(gun.drumDeg - d0) + Math.abs(gun.qeDeg - q0) + Math.abs(gun.aosDeg - a0) + Math.abs(gun.travDeg - t0) > 1e-6
      || Math.abs(gun.qeDeg - gun.qeTarget) > 1e-4;
    gun.elevDeg = THREE.MathUtils.clamp(gun.qeDeg + gun.aosDeg, -5, 45);
    const e = THREE.MathUtils.degToRad(gun.elevDeg);
    // the quick-loading gear: the hand lever raised and the plungers drawn, the cradle and howitzer brought
    // down to the loading position; the arcs (and the sights on them) stay as laid
    const t = gun.breechT;
    const free = THREE.MathUtils.smoothstep(t, 0, 0.1), ql = THREE.MathUtils.smoothstep(t, 0.08, QUICK_LOAD);
    gun.cradleDeg = gun.elevDeg + (LOAD_DEG - gun.elevDeg) * ql;
    const ec = THREE.MathUtils.degToRad(gun.cradleDeg);
    arcs.rotation.x = e;
    elev.rotation.x = ec;
    lockLever.rotation.x = -0.5 * free;
    for (const p of plungers) p.position.x = p.userData.side * (ARC_X - 0.018 - 0.022 * free);
    // the carrier is tilted back by the drum setting, so the sight looks along the line of sight
    // (the angle of sight) once the howitzer has been elevated to the drum's reading
    recip.rotation.x = -THREE.MathUtils.degToRad(gun.drumDeg);
    elevDrum.rotation.x = (gun.drumDeg / 50) * Math.PI * 2;
    bubble.position.z = THREE.MathUtils.clamp((gun.qeDeg - gun.drumDeg) * -0.004, -0.034, 0.034);
    trav.rotation.y = THREE.MathUtils.degToRad(-gun.travDeg);
    for (const p of pinions) p.rotation.x = -e * (ARC_R / PIN_R);
    wormWheel.rotation.x = -e * (ARC_R / PIN_R);
    elevWheel.rotation.x = -e * 40;
    travWheel.rotation.x = gun.travDeg * TRAV_TURNS * Math.PI * 2;
    // the cut-off gear follows the cradle's elevation
    const dy = cutDy(gun.cradleDeg), th = Math.asin(dy / CRANK);
    cutBar.position.y = BAR.y + dy;
    cutRod.rotation.z = th;
    coupling.rotation.z = -th * (SECTOR / COLLAR);
    pistonTurn.rotation.z = coupling.rotation.z;

    recoil.position.z = gun.recoilPos;
    // the running-out springs, between the compressor head (recoiling with the buffer cylinder) and the
    // rear ring, with the parting plates evenly between them
    const zF = COMP_Z1 + gun.recoilPos, PT = 0.01, len = (RING_Z0 - zF - 2 * PT) / 3;
    springs.forEach((sp, i) => { sp.position.z = zF + i * (len + PT); sp.scale.z = Math.max(0.02, len); });
    parting.forEach((p, i) => p.position.set(0, BUF_Y, zF + (i + 1) * len + i * PT));

    // breech: shut until the cradle is down, then open at 1. The lever swings out and back; its cam draws
    // the block across
    const tb = THREE.MathUtils.clamp((t - QUICK_LOAD) / (1 - QUICK_LOAD), 0, 1), u = THREE.MathUtils.smoothstep(tb, 0, 1);
    lever.rotation.y = -LEVER_MAX * u;
    block.position.x = BLOCK_TRAVEL * blockS(u);
    extractor.rotation.y = 0.55 * THREE.MathUtils.smoothstep(tb, 0.86, 0.97);
    striker.position.z = 0.008 - 0.012 * gun.strikerT;   // cocked: tip just inside the face; fired: through it
    mainspring.scale.z = BLOCK_Z1 - 0.012 - (MZ0 + 0.0645 + striker.position.z);   // from the collar to the back of the block
    firingK.rotation.y = -0.4 * gun.leverPull;
    trigger.rotation.y = -0.22 * gun.leverPull;           // a pull on the lanyard swings the grip forward

    // the lanyard: hanging under the grip, or drawn forward by the layer
    const pull = gun.leverPull;
    _g.copy(gripEnd).applyAxisAngle(Y, trigger.rotation.y).add(TRIG); _g.z += gun.recoilPos; toSaddle(_g, ec);
    _b.copy(gripEnd).add(TRIG); toSaddle(_b, ec);
    _t.copy(_g).add(HANG).lerp(_b.add(PULLED), pull);
    firingLever.position.set(_t.x, _t.y - 0.165, _t.z);
    cord.position.copy(_g);
    const dv = _t.sub(_g), L = dv.length();
    cord.quaternion.copy(_q.setFromUnitVectors(_z, dv.normalize()));
    cord.scale.set(1, 1, Math.max(0.01, L));

    if (gun.cutaway) {
      recoil.updateWorldMatrix(true, false);
      cutLocal.forEach((p, i) => cutPlanes[i].copy(p).applyMatrix4(recoil.matrixWorld));
    }
    jump.rotation.x = gun.jumpAngle;
  };
  gun.update(0);
  // (the wheels kept apart, so the tutorial's close-ups can take them away)
  gun.wheelR = 0.71;
  bakeGun(gun, [...springs, nut, mainspring, elevDrum, bubble, shieldAll, internals, recInternals, ...wheels]);
  elev.traverse((o) => { if (o.isMesh && (o.material === cradleMat || o.material === bufferMat)) cradleParts.push(o); });
  return gun;
}

// ---------------- Ammunition laid out beside the howitzer ----------------
export function buildHowAmmoPoint(m, tex) {
  const g = new THREE.Group();
  const tarpGeo = new THREE.PlaneGeometry(1.45, 1.15, 24, 18).rotateX(-Math.PI / 2);
  const p = tarpGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, 0.006 + Math.max(0, Math.sin(x * 9.0) * Math.cos(z * 7.0)) * 0.012 + (Math.abs(x) > 0.65 ? 0.01 : 0));
  }
  tarpGeo.computeVertexNormals();
  const tarp = mesh(tarpGeo, m.canvas, g, [1.95, 0, 1.75], [0, 0.04, 0]);
  tarp.castShadow = false;
  // shell boxes
  const lidTex = tex.stencil([{ text: '4.5 IN HOW', size: 28 }, { text: '2 SHELLS  H.E.', size: 22 }, { text: 'FUZED 101', size: 20 }], 256, 160, '#9a8360');
  const box = mesh(new THREE.BoxGeometry(0.34, 0.2, 0.62), [m.crate, m.crate, new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.9 }), m.crate, m.crate, m.crate], g, [2.95, 0.1, 2.0], [0, 0.3, 0]);
  mesh(new THREE.BoxGeometry(0.34, 0.2, 0.62), m.crateDark, g, [3.0, 0.3, 2.05], [0, 0.22, 0]);
  // cartridge boxes, one open
  const cbox = new THREE.Group();
  cbox.position.set(2.85, 0, 2.75); cbox.rotation.y = -0.25;
  g.add(cbox);
  const W = 0.46, H = 0.16, D = 0.32, th = 0.018;
  mesh(new THREE.BoxGeometry(W, th, D), m.crate, cbox, [0, th / 2, 0]);
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(W, H, th), m.crate, cbox, [0, H / 2, s * (D / 2 - th / 2)]);
    mesh(new THREE.BoxGeometry(th, H, D), m.crate, cbox, [s * (W / 2 - th / 2), H / 2, 0]);
  }
  for (let i = 0; i < 3; i++) {
    const c = buildCartridge(m);
    c.rotation.x = Math.PI / 2;
    c.position.set(-0.14 + i * 0.14, 0.02, 0);
    cbox.add(c);
  }
  // the ready-use row: shells laid side by side, and a cartridge standing behind each
  const slots = [];
  for (let i = 0; i < 8; i++) {
    const x = 1.38 + i * 0.135;
    slots.push({
      shellPos: new THREE.Vector3(x, 0.0585, 1.62 - (i % 2) * 0.03),
      shellQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.04, 0)),
      cartPos: new THREE.Vector3(x, 0.008, 2.06),
      cartQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
      shell: null, cart: null,
    });
  }
  return { group: g, slots };
}

// Elevation drum scale for the sight carrier: degrees, 0–45, figured every 5°.
function degreeScaleTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c9a85a'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#1d1608'; ctx.strokeStyle = '#1d1608';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px Georgia, serif';
  for (let d = 0; d <= 50; d += 0.5) {
    const u = (d / 50) * c.width;
    const major = d % 5 === 0, mid = d % 1 === 0;
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u, major ? 46 : mid ? 30 : 18); ctx.stroke();
    if (major && d < 50) ctx.fillText(String(d) + '°', u, 86);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

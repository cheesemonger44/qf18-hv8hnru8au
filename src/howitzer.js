// QF 4.5-inch Howitzer Mk I on Carriage, Field, 4.5-in. How. Mk I — built from primitives at roughly
// true scale (metres). Same conventions as gun.js: the howitzer points along -Z, +X is the right-hand
// side seen from behind the breech.
//
// What sets it apart from the 18-pounder, and is modelled here:
//   · a short, fat barrel (13.4 calibres) firing at up to 45°, with a horizontal sliding-block breech
//     worked by a lever on the right
//   · trunnions set well back and a box trail open in the middle, so the breech can recoil down between
//     the trail cheeks at high angles
//   · variable recoil: a cut-off gear in the buffer, turned by the elevation, shortens the recoil from
//     40 in. level to 20 in. at 45°
//   · separate loading: the shell is rammed first, then a short brass cartridge with a core charge and
//     four increments, so the charge can be chosen to suit the range
//   · one-man laying from the left: No. 7 dial sight on a reciprocating carrier with an elevation drum
//     and a sight clinometer for the angle of sight
//
// Hierarchy (as gun.js): root → jump → body (axle, wheels, box trail) → trav (saddle, shield, gears)
//   → elev (cradle, sight carrier) → recoil (barrel, breech ring, block)
import * as THREE from 'three';
import { bakeGun } from './bake.js';
import { mesh, latheZ, cylX, cylZ, taperBox, placeBetween, rivets, buildWheel, buildHandwheel, buildSpring, mergeStatic, shieldPanel, quadPlate } from './gun.js';
import { opticMaterials, buildDialSight, buildBore } from './optics.js';

export const AXLE_Y = 0.71;
export const TRUNNION = new THREE.Vector3(0, 1.16, 0.15);   // trunnion height 3 ft 9½ in.
export const BY = 0.17;               // bore axis above the trunnions (the cradle lies under the barrel)
export const MUZZLE_Z = -1.30;
export const CHAMBER_Z = 0.30;        // base of the cartridge case = front face of the breech block
export const SHELL_SEAT_Z = 0.222;    // base of the shell when rammed: driving band in the forcing cone
export const SPADE_Z = 2.95;
export const RECOIL_LEVEL = 1.016, RECOIL_45 = 0.508;   // 40 in. and 20 in.
export const recoilLength = (elevDeg) => RECOIL_LEVEL - (RECOIL_LEVEL - RECOIL_45) * THREE.MathUtils.clamp(elevDeg / 45, 0, 1);
const BLOCK_TRAVEL = 0.20;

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
export function buildHowitzer(m, tex) {
  opticMaterials(m);
  // cordite bags: natural silk
  m.cordite = m.cordite || new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.95, map: m.canvas.map });
  m.corditeB = m.corditeB || new THREE.MeshStandardMaterial({ color: 0xbfae84, roughness: 0.95, map: m.canvas.map });

  // Sectioned parts for the cutaway. The section is the bore's horizontal plane, limited to a slab round
  // the barrel so nothing else in the scene is cut.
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
  const faceSteel = C(m.steel); faceSteel.color.setHex(0xe6e0d2); faceSteel.roughness = 0.5;
  const pinMat = C(m.darkSteel);
  m.howCase = m.howCase || C(m.brass);   // the first howitzer built (the one you drill, if any) owns the sectioned case
  const boreMat = m.boreSteel.clone(); boreMat.clipIntersection = true; boreMat.clipShadows = true; clipMats.push(boreMat);
  boreMat.name = 'bore';   // drawn only near the camera (src/bake.js)
  const crownMat = m.crown.clone(); crownMat.clipIntersection = true; clipMats.push(crownMat);
  const extractorMat = m.steel.clone(); extractorMat.color.setHex(0xe8e2d4);

  const gun = {};
  const root = new THREE.Group();
  root.name = 'howitzer';
  const jump = new THREE.Group();
  jump.position.set(0, 0, SPADE_Z);
  root.add(jump);
  const body = new THREE.Group();
  body.position.set(0, 0, -SPADE_Z);
  jump.add(body);

  // ---- axle and wheels (the 18-pr's wheels, 4 ft 8 in.) ----
  mesh(cylX(0.048, 1.92), m.steel, body, [0, AXLE_Y, 0]);
  mesh(new THREE.BoxGeometry(1.38, 0.13, 0.15), m.paint, body, [0, AXLE_Y, 0]);
  const wheels = [];
  for (const side of [-1, 1]) {
    const w = buildWheel(m);
    w.position.set(side * 0.86, AXLE_Y, 0);
    if (side < 0) w.scale.x = -1;
    body.add(w);
    wheels.push(w);
    mesh(cylX(0.072, 0.06), m.paintB, body, [side * 0.71, AXLE_Y, 0]);
  }

  // ---- box trail: two deep cheeks, open between them near the front so the breech can recoil
  // down between them at high elevation ----
  const cheekPts = [];
  for (const s of [-1, 1]) {
    const a = V(s * 0.275, 0.72, -0.10), b = V(s * 0.125, 0.225, 2.86);
    cheekPts.push([a, b]);
    const L = a.distanceTo(b);
    const ch = mesh(taperBox(L, 0.016, 0.30, 0.016, 0.19), m.paint, body);
    placeBetween(ch, a, b);
    // flanges top and bottom, turned outwards
    for (const sy of [-1, 1]) {
      const fl = mesh(taperBox(L, 0.075, 0.012, 0.06, 0.012), m.paintB, body);
      placeBetween(fl, a.clone().add(V(s * 0.03, sy * 0.145, 0)), b.clone().add(V(s * 0.024, sy * 0.09, 0)));
    }
    // rivets along both flanges
    const rv = [];
    for (let i = 1; i < 24; i++) {
      const t = i / 24;
      const p = a.clone().lerp(b, t);
      const hh = 0.15 + (0.095 - 0.15) * t - 0.018;
      for (const sy of [-1, 1]) rv.push({ p: p.clone().add(V(s * 0.009, sy * hh, 0)), n: V(s, 0, 0) });
    }
    rivets(body, m.paintB, rv, 0.008);
    // axle brackets
    mesh(new THREE.BoxGeometry(0.03, 0.22, 0.26), m.paintB, body, [s * 0.275, AXLE_Y, 0.0]);
  }
  // transoms well behind the breech's path, and a floor plate at the trail end
  const cheekAt = (z) => { const t = (z + 0.10) / 2.96; return { x: 0.275 + (0.125 - 0.275) * t, y: 0.72 + (0.225 - 0.72) * t }; };
  for (const z of [1.85, 2.45]) {
    const c = cheekAt(z);
    mesh(new THREE.BoxGeometry(c.x * 2 - 0.02, 0.15, 0.03), m.paintB, body, [0, c.y - 0.02, z]);
  }
  mesh(new THREE.BoxGeometry(0.24, 0.012, 0.5), m.paintB, body, [0, 0.135, 2.62], [0.165, 0, 0]);
  // front transom ahead of the axle, low, and the bracket carrying the traversing screw
  mesh(new THREE.BoxGeometry(0.52, 0.10, 0.05), m.paintB, body, [0, 0.64, -0.17]);
  // spade, trail eye, handspike
  const spade = new THREE.Group();
  spade.position.set(0, 0.16, 2.86);
  body.add(spade);
  const spadeShape = new THREE.Shape();
  spadeShape.moveTo(-0.26, 0); spadeShape.lineTo(0.26, 0); spadeShape.lineTo(0.24, -0.33);
  spadeShape.lineTo(0.07, -0.46); spadeShape.lineTo(-0.07, -0.46); spadeShape.lineTo(-0.24, -0.33); spadeShape.closePath();
  const sp = mesh(new THREE.ExtrudeGeometry(spadeShape, { depth: 0.02, bevelEnabled: false }), m.paintB, spade);
  sp.rotation.x = -0.42;
  for (const s of [-1, 1]) {
    const gus = mesh(new THREE.BoxGeometry(0.014, 0.18, 0.28), m.paintB, spade, [s * 0.125, -0.03, -0.06]);
    gus.rotation.x = 0.5;
  }
  mesh(new THREE.TorusGeometry(0.065, 0.017, 10, 24).rotateX(Math.PI / 2), m.steel, body, [0, 0.2, 2.97]);
  mesh(new THREE.BoxGeometry(0.07, 0.04, 0.12), m.steel, body, [0, 0.2, 2.88]);
  const hs = mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.3, 12).rotateZ(Math.PI / 2), m.wheel, body, [0, 0.36, 2.35]);
  hs.rotation.y = 0.02;
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.06, 0.05), m.steel, body, [s * 0.17, 0.34, 2.35]);

  // ---- brake shoes ----
  for (const s of [-1, 1]) {
    const a = 0.75;
    const shoe = mesh(new THREE.BoxGeometry(0.07, 0.04, 0.2), m.leather, body, [s * 0.86, AXLE_Y - Math.cos(a) * 0.735, Math.sin(a) * 0.735]);
    shoe.rotation.x = a;
    mesh(new THREE.BoxGeometry(0.03, 0.03, 0.42), m.steel, body, [s * 0.75, AXLE_Y - 0.36, 0.33], [-0.35, 0, 0]);
  }
  mesh(cylX(0.022, 1.6), m.steel, body, [0, AXLE_Y - Math.cos(0.75) * 0.735 + 0.03, Math.sin(0.75) * 0.735 - 0.06]);

  // ---- traversing gear, ahead of the axle and clear of the breech's path ----
  const TS_Y = 0.80, TS_Z = -0.24;
  mesh(cylX(0.017, 0.62), m.thread, body, [-0.06, TS_Y, TS_Z]);
  for (const x of [-0.34, 0.22]) mesh(new THREE.BoxGeometry(0.03, 0.14, 0.05), m.paintB, body, [x, TS_Y - 0.07, TS_Z]);
  const travWheel = buildHandwheel(m, 0.09);
  travWheel.position.set(-0.41, TS_Y, TS_Z);
  body.add(travWheel);

  // ================= Saddle (traverses 3° each way) =================
  const trav = new THREE.Group();
  trav.position.set(0, AXLE_Y, 0);
  body.add(trav);
  const T = (x, y, z) => [x, y - AXLE_Y, z];
  mesh(new THREE.BoxGeometry(0.40, 0.05, 0.42), m.paint, trav, T(0, 0.80, 0.02));
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(-0.26, 0); sh.lineTo(0.30, 0); sh.lineTo(0.27, 0.22); sh.lineTo(0.12, 0.42); sh.lineTo(-0.02, 0.42); sh.lineTo(-0.2, 0.16); sh.closePath();
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false });
    pg.rotateY(-Math.PI / 2);
    mesh(pg, m.paint, trav, [s * 0.165 + 0.011, 0.80 - AXLE_Y, 0.0]);
    mesh(cylX(0.06, 0.05), m.paintB, trav, T(s * 0.175, TRUNNION.y, TRUNNION.z));
    mesh(cylX(0.032, 0.056), m.steel, trav, T(s * 0.182, TRUNNION.y, TRUNNION.z));
  }
  // nut arm forward to the traversing screw
  mesh(new THREE.BoxGeometry(0.07, 0.05, 0.22), m.paintB, trav, T(0, 0.82, -0.14));
  const nut = mesh(new THREE.BoxGeometry(0.08, 0.07, 0.07), m.steel, trav, T(0, TS_Y, TS_Z));

  // ---- shield ----
  // From museum photographs (IWM London, 1914 gun; Auckland War Memorial Museum): a vertical lower part
  // with its side wings angled back, an upper part inclined steeply back, a slot up the middle so the
  // barrel can elevate to 45°, and a window for the dial sight across the fold on the left. Its foot is
  // at the axle: there is no lower shield. Grouped so the cutaway can take it away.
  const shieldAll = new THREE.Group();
  trav.add(shieldAll);
  const shield = new THREE.Group();
  shield.position.set(0, 0.0, -0.42);
  shieldAll.add(shield);
  m.plateDS = m.plateDS || Object.assign(m.plate.clone(), { side: THREE.DoubleSide });
  const HC = 0.42, WING = 0.28, HV = 0.78, HT = 0.36, SLOT = 0.175, SLOT_Y = 0.25;
  const TA = THREE.MathUtils.degToRad(40), WA = THREE.MathUtils.degToRad(18);
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // lower centre panel, with the slot open at the top and the lower half of the sight window
  const WX0 = -0.405, WX1 = -0.255;      // the sight window, notched into both panels across the fold
  shieldPanel(shield, m.plate, [[-HC, 0], [HC, 0], [HC, HV], [SLOT, HV], [SLOT, SLOT_Y], [-SLOT, SLOT_Y], [-SLOT, HV],
    [WX1, HV], [WX1, 0.52], [WX0, 0.52], [WX0, HV], [-HC, HV]]);
  // upper part, inclined back: two pieces either side of the slot; the left one has the upper half of the window
  const top = new THREE.Group(); top.position.set(0, HV, 0); top.rotation.x = TA; shield.add(top);
  shieldPanel(top, m.plate, [[-HC, 0], [WX0, 0], [WX0, 0.24], [WX1, 0.24], [WX1, 0], [-SLOT, 0], [-SLOT, HT], [-HC + 0.05, HT], [-HC, HT - 0.05]]);
  shieldPanel(top, m.plate, [[SLOT, 0], [HC, 0], [HC, HT - 0.05], [HC - 0.05, HT], [SLOT, HT]]);
  // wings angled back from the centre panel, each with its inclined upper piece meeting at a compound angle
  const up = new THREE.Vector3(0, Math.cos(TA) * HT, Math.sin(TA) * HT);
  const rv = [];
  for (const s of [-1, 1]) {
    shieldPanel(shield, m.plate, s < 0 ? rect(-WING, 0, 0, HV) : rect(0, 0, WING, HV), [], [s * HC, 0, 0], [0, -s * WA, 0]);
    const p1 = V(s * HC, HV, 0.0035), p2 = V(s * (HC + WING * Math.cos(WA)), HV, WING * Math.sin(WA) + 0.0035);
    quadPlate(shield, m.plateDS, s < 0 ? [p2, p1, p1.clone().add(up), p2.clone().add(up).add(V(0, -0.05, 0))]
      : [p1, p2, p2.clone().add(up).add(V(0, -0.05, 0)), p1.clone().add(up)]);
    // angle bar along the fold, rivets along the foot and the seams
    for (let i = 0; i <= 8; i++) rv.push({ p: V(s * (0.2 + i * 0.027), 0.02, -0.002), n: V(0, 0, -1) });
    for (let i = 0; i <= 11; i++) rv.push({ p: V(s * (HC - 0.012), 0.03 + i * 0.065, -0.002), n: V(0, 0, -1) });
  }
  // angle bar along the fold, interrupted by the slot and the sight window
  for (const [x0, x1] of [[-HC, WX0], [WX1, -SLOT], [SLOT, HC]]) mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.03), m.paintB, shield, [(x0 + x1) / 2, HV - 0.005, 0.02]);
  mesh(new THREE.BoxGeometry(HC * 2, 0.035, 0.03), m.paintB, shield, [0, 0.02, 0.02]);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, HV - SLOT_Y, 0.03), m.paintB, shield, [s * (SLOT + 0.015), (HV + SLOT_Y) / 2, 0.02]);
  mesh(new THREE.BoxGeometry(SLOT * 2 + 0.06, 0.03, 0.03), m.paintB, shield, [0, SLOT_Y - 0.01, 0.02]);
  rivets(shield, m.paintB, rv, 0.008);
  for (const s of [-1, 1]) {
    const st = mesh(new THREE.BoxGeometry(0.025, 0.025, 0.5), m.paintB, shieldAll);
    placeBetween(st, V(s * 0.5, 0.55, -0.38), V(s * 0.19, 0.12, 0.02));
  }

  // ---- elevating gear (left): arc on the cradle, pinion in the saddle, handwheel ----
  // The arc spans 56° so the pinion can work it from −5° to +45°.
  const PIN_R = 0.048, ARC_R = 0.36, PIN_A = THREE.MathUtils.degToRad(20);
  const pinPos = V(-0.135, TRUNNION.y - (ARC_R + PIN_R * 0.75) * Math.cos(PIN_A), TRUNNION.z + (ARC_R + PIN_R * 0.75) * Math.sin(PIN_A));
  const pinion = new THREE.Group();
  pinion.position.set(pinPos.x, pinPos.y - AXLE_Y, pinPos.z);
  trav.add(pinion);
  mesh(cylX(PIN_R, 0.035, 16), m.steel, pinion);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(new THREE.BoxGeometry(0.03, 0.015, 0.015), m.steel, pinion, [0, Math.cos(a) * PIN_R, Math.sin(a) * PIN_R], [a, 0, 0]);
  }
  mesh(cylX(0.013, 0.36), m.steel, trav, [pinPos.x - 0.18, pinPos.y - AXLE_Y, pinPos.z]);
  mesh(new THREE.BoxGeometry(0.06, 0.09, 0.09), m.paintB, trav, [-0.33, pinPos.y - AXLE_Y, pinPos.z]);
  const elevWheel = buildHandwheel(m, 0.1);
  elevWheel.position.set(-0.44, pinPos.y - AXLE_Y, pinPos.z);
  trav.add(elevWheel);

  // ---- firing lever (left, by the layer's right hand) ----
  const firingLever = new THREE.Group();
  firingLever.position.set(-0.30, 0.86 - AXLE_Y, 0.36);
  trav.add(firingLever);
  mesh(cylX(0.012, 0.05), m.steel, firingLever);
  mesh(new THREE.BoxGeometry(0.016, 0.17, 0.02), m.steel, firingLever, [0, 0.085, 0]);
  mesh(new THREE.SphereGeometry(0.018, 12, 8), m.darkSteel, firingLever, [0, 0.175, 0]);

  // ================= Elevating mass =================
  const elev = new THREE.Group();
  elev.position.set(TRUNNION.x, TRUNNION.y - AXLE_Y, TRUNNION.z);
  trav.add(elev);

  // cradle: a trough under the barrel holding the buffer and recuperator
  const CW = 0.11, CY0 = -0.15, CY1 = 0.05, CZ0 = -1.08, CZ1 = 0.30;
  const cradleMat = m.paint.clone();
  cradleMat.side = THREE.DoubleSide;
  const cs = new THREE.Shape();
  const cr = 0.035;
  cs.moveTo(-CW + cr, CY0); cs.lineTo(CW - cr, CY0); cs.quadraticCurveTo(CW, CY0, CW, CY0 + cr); cs.lineTo(CW, CY1);
  cs.lineTo(-CW, CY1); cs.lineTo(-CW, CY0 + cr); cs.quadraticCurveTo(-CW, CY0, -CW + cr, CY0);
  const cradleGeo = new THREE.ExtrudeGeometry(cs, { depth: CZ1 - CZ0, bevelEnabled: false, curveSegments: 6 });
  mesh(cradleGeo, cradleMat, elev, [0, 0, CZ0]);
  mesh(new THREE.BoxGeometry(CW * 2 + 0.02, CY1 - CY0 + 0.02, 0.04), cradleMat, elev, [0, (CY0 + CY1) / 2, CZ0 - 0.0]);
  mesh(new THREE.BoxGeometry(CW * 2 + 0.02, CY1 - CY0 + 0.02, 0.04), cradleMat, elev, [0, (CY0 + CY1) / 2, CZ1 - 0.02]);
  for (const z of [-0.85, -0.45, -0.05]) mesh(new THREE.BoxGeometry(CW * 2 + 0.014, 0.025, 0.035), m.paintB, elev, [0, CY1 - 0.01, z]);
  // guides along the top, on which the barrel's clips slide
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.02, CZ1 - CZ0 - 0.02), m.steel, elev, [s * 0.075, CY1 + 0.009, (CZ0 + CZ1) / 2]);
  // trunnions and their side plates
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.03, 0.18, 0.34), m.paint, elev, [s * (CW + 0.015), -0.04, 0.0]);
    mesh(cylX(0.036, 0.07), m.steel, elev, [s * (CW + 0.05), 0, 0]);
  }
  // elevating arc with teeth
  const ARC_FROM = THREE.MathUtils.degToRad(11), ARC_TO = THREE.MathUtils.degToRad(69);
  const arcGeo = new THREE.TorusGeometry(ARC_R, 0.019, 8, 56, ARC_TO - ARC_FROM);
  arcGeo.rotateZ(ARC_FROM - Math.PI / 2);
  arcGeo.rotateY(-Math.PI / 2);
  mesh(arcGeo, m.paintB, elev, [-0.135, 0, 0]);
  for (let i = 0; i <= 30; i++) {
    const a = ARC_FROM + (ARC_TO - ARC_FROM) * (i / 30);
    mesh(new THREE.BoxGeometry(0.03, 0.017, 0.012), m.steel, elev,
      [-0.135, -Math.cos(a) * (ARC_R + 0.019), Math.sin(a) * (ARC_R + 0.019)], [Math.PI - a, 0, 0]);
  }
  for (const [a, to] of [[ARC_FROM, V(-0.11, CY0 + 0.01, -0.05)], [ARC_TO, V(-0.11, CY0 + 0.03, 0.27)], [(ARC_FROM + ARC_TO) / 2, V(-0.11, CY0 + 0.01, 0.12)]]) {
    const st = mesh(new THREE.BoxGeometry(0.016, 0.016, 0.3), m.paintB, elev);
    placeBetween(st, V(-0.135, -Math.cos(a) * ARC_R, Math.sin(a) * ARC_R), to);
  }

  // buffer (left) and recuperator (right) inside the cradle, seen in the cutaway
  const internals = new THREE.Group();
  elev.add(internals);
  const BUF = V(-0.048, -0.075, 0), REC = V(0.05, -0.07, 0);
  const CYL_Z0 = -1.04, CYL_Z1 = 0.26, PISTON_Z0 = -0.98;
  const bufferCyl = mesh(cylZ(0.038, CYL_Z1 - CYL_Z0, 24), m.oil, internals, [BUF.x, BUF.y, (CYL_Z0 + CYL_Z1) / 2], null, { cast: false });
  const recMat = m.oil.clone(); recMat.color.setHex(0x8a8a80); recMat.opacity = 0.4;
  const recCyl = mesh(cylZ(0.046, CYL_Z1 - CYL_Z0, 24), recMat, internals, [REC.x, REC.y, (CYL_Z0 + CYL_Z1) / 2], null, { cast: false });
  // cut-off gear: a valve rod along the buffer, turned through gearing by the elevation; the further it
  // turns the sooner the ports close, shortening the recoil
  const cutoffRod = new THREE.Group();
  cutoffRod.position.set(BUF.x, BUF.y + 0.026, 0);
  internals.add(cutoffRod);
  mesh(cylZ(0.006, CYL_Z1 - CYL_Z0 - 0.04, 10), m.brass, cutoffRod, [0, 0, (CYL_Z0 + CYL_Z1) / 2]);
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.018, 0.004, 0.02), m.brass, cutoffRod, [0.006, 0, -0.85 + i * 0.1 + (i * i) * 0.004]);
  const cutoffQuad = mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), m.brass, cutoffRod, [0, 0, CYL_Z1 + 0.02]);
  // Running-out springs in the recuperator: two nested columns round the piston rod, pressed up between
  // the piston (which runs back with the gun) and the rear cover of the cylinder, then pushing the gun
  // back into battery. Turns and wire are sized so the coils just stay clear of each other at the full
  // 40 in. of recoil.
  const recSpringOuter = buildSpring(0.036, 0.005, 17, m.spring);
  const recSpringInner = buildSpring(0.025, 0.004, 20, m.spring);
  recSpringInner.rotation.z = 1.1;
  for (const sp of [recSpringOuter, recSpringInner]) { sp.position.set(REC.x, REC.y, 0); internals.add(sp); }
  internals.visible = false;

  // ---- reciprocating sight carrier (left) with elevation drum, sight clinometer and dial sight ----
  // The layer sets the elevation on the drum, which tilts the sight down on its carrier by that amount;
  // he then elevates until the sight is back on the aiming point (and the clinometer bubble central).
  const CAR = V(-0.30, 0.09, 0.25);
  mesh(new THREE.BoxGeometry(0.19, 0.05, 0.06), m.paintB, elev, [-0.205, 0.06, 0.25]);    // bracket from the cradle
  mesh(cylX(0.022, 0.06), m.steel, elev, [CAR.x + 0.02, CAR.y, CAR.z]);
  const recip = new THREE.Group();
  recip.position.copy(CAR);
  elev.add(recip);
  mesh(new THREE.BoxGeometry(0.05, 0.11, 0.10), m.paintB, recip, [-0.02, 0.05, 0]);
  mesh(new THREE.BoxGeometry(0.03, 0.02, 0.2), m.paintB, recip, [-0.02, 0.0, 0.04]);
  // elevation drum, figured in degrees, with its index and knob
  const elevDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 48).rotateZ(Math.PI / 2),
    [new THREE.MeshStandardMaterial({ map: degreeScaleTexture(), metalness: 0.7, roughness: 0.35 }), m.brass, m.brass]);
  elevDrum.position.set(-0.075, 0.03, 0.08);
  elevDrum.castShadow = true;
  recip.add(elevDrum);
  mesh(cylX(0.016, 0.03, 20), m.knurl, recip, [-0.11, 0.03, 0.08]);
  const idxS = new THREE.Shape(); idxS.moveTo(-0.007, 0.014); idxS.lineTo(0.007, 0.014); idxS.lineTo(0, 0); idxS.closePath();
  mesh(new THREE.ExtrudeGeometry(idxS, { depth: 0.03, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.015, 0, 0), m.brass, recip, [-0.075, 0.079, 0.08]);
  // sight clinometer: a level on a graduated arc, set to the angle of sight
  const clino = new THREE.Group();
  clino.position.set(-0.02, 0.115, 0.05);
  recip.add(clino);
  mesh(new THREE.BoxGeometry(0.035, 0.012, 0.13), m.enamel, clino);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 16).rotateX(Math.PI / 2), m.vial, clino, [0, 0.012, 0]);
  const bubble = mesh(new THREE.SphereGeometry(0.0055, 12, 8), m.bubble, clino, [0, 0.015, 0]);
  bubble.scale.set(1, 0.7, 1.6);
  // the dial sight on its socket
  mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.09, 16), m.paintB, recip, [-0.06, 0.14, -0.05]);
  const sight = buildDialSight(m);
  sight.position.set(-0.06, 0.20, -0.05);
  recip.add(sight);
  gun.sightEye = new THREE.Object3D();
  gun.sightEye.position.set(0, 0.10, -0.065);
  sight.add(gun.sightEye);

  // ================= Recoiling parts =================
  const recoil = new THREE.Group();
  elev.add(recoil);

  // barrel: built-up A tube and jacket, plain and stubby, with a muzzle band
  mesh(latheZ([[0.075, 0.205], [0.118, 0.20], [0.118, -0.05], [0.112, -0.075], [0.104, -0.10], [0.099, -0.55],
    [0.090, -1.10], [0.088, -1.215], [0.0945, -1.23], [0.0945, -1.29], [0.089, -1.30], [0.0592, -1.30]], 64), barrelMat, recoil, [0, BY, 0]);
  const ringBand = (r, len) => new THREE.CylinderGeometry(r, r, len, 48, 1, true).rotateX(Math.PI / 2);
  mesh(ringBand(0.121, 0.035), barrelMat, recoil, [0, BY, -0.05]);
  mesh(ringBand(0.121, 0.03), barrelMat, recoil, [0, BY, 0.17]);
  // bore: 32 grooves, twist increasing towards the muzzle (Mk I)
  const BORE_Z = 0.172;
  const bore = buildBore({ ...m, boreSteel: boreMat }, { length: BORE_Z - MUZZLE_Z, radius: 0.05715, depth: 0.0013, grooves: 32, turns: 0.55 });
  bore.position.set(0, BY, BORE_Z);
  recoil.add(bore);
  mesh(latheZ([[0.0625, 0.205], [0.0625, 0.198], [0.0586, 0.185], [0.0575, BORE_Z]], 48), boreMat, recoil, [0, BY, 0], null, { cast: false });  // chamber & forcing cone
  mesh(new THREE.CylinderGeometry(0.0625, 0.0625, CHAMBER_Z - 0.205, 48, 1, true).rotateX(Math.PI / 2), boreMat, recoil, [0, BY, (CHAMBER_Z + 0.205) / 2], null, { cast: false });
  mesh(latheZ([[0.0585, MUZZLE_Z + 0.004], [0.063, MUZZLE_Z], [0.089, MUZZLE_Z]], 64), crownMat, recoil, [0, BY, 0], null, { cast: false });
  gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, BY, 0.72); recoil.add(gun.boreEye);
  // clips riding on the cradle guides
  for (const z of [-0.62, -0.05]) mesh(new THREE.BoxGeometry(0.2, 0.035, 0.09), m.paintB, recoil, [0, BY - 0.12, z]);
  mesh(new THREE.BoxGeometry(0.17, 0.016, 0.7), m.steel, recoil, [0, BY - 0.112, -0.3]);

  // breech ring: a rectangular housing with a transverse mortise for the block, open on the right
  const RX = 0.155, RY = 0.135, RZ0 = 0.20, MZ0 = 0.30, MZ1 = 0.44, RZ1 = 0.48, MY = 0.104;
  const ringFace = (depth) => {
    const sh = new THREE.Shape();
    sh.moveTo(-RX, -RY); sh.lineTo(RX, -RY); sh.lineTo(RX, RY); sh.lineTo(-RX, RY); sh.closePath();
    const h = new THREE.Path(); h.absarc(0, 0, 0.0625, 0, Math.PI * 2, true); sh.holes.push(h);
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 28 });
  };
  mesh(ringFace(MZ0 - RZ0 - 0.012), ringMat, recoil, [0, BY, RZ0 + 0.006]);          // front wall (around the chamber)
  mesh(ringFace(RZ1 - MZ1 - 0.012), ringMat, recoil, [0, BY, MZ1 + 0.006]);          // rear wall, with the loading opening
  mesh(new THREE.BoxGeometry(RX * 2 + 0.012, RY - MY, MZ1 - MZ0), ringMat, recoil, [0, BY + (RY + MY) / 2, (MZ0 + MZ1) / 2]);   // top
  mesh(new THREE.BoxGeometry(RX * 2 + 0.012, RY - MY, MZ1 - MZ0), ringMat, recoil, [0, BY - (RY + MY) / 2, (MZ0 + MZ1) / 2]);   // bottom
  mesh(new THREE.BoxGeometry(0.03, MY * 2, MZ1 - MZ0), ringMat, recoil, [-RX + 0.009, BY, (MZ0 + MZ1) / 2]);                     // closed left end
  // bright machined faces of the mortise
  {
    // the face the block bears against, with the loading opening through it (in line with the chamber)
    const face = new THREE.Shape();
    face.moveTo(-RX + 0.015, -MY); face.lineTo(RX - 0.015, -MY); face.lineTo(RX - 0.015, MY); face.lineTo(-RX + 0.015, MY); face.closePath();
    const opening = new THREE.Path(); opening.absarc(0, 0, 0.0625, 0, Math.PI * 2, true); face.holes.push(opening);
    mesh(new THREE.ShapeGeometry(face, 32), ringSteel, recoil, [0, BY, MZ1 - 0.001], [0, Math.PI, 0], { cast: false });
  }
  // lug under the ring for the buffer and recuperator rods
  mesh(new THREE.BoxGeometry(0.17, 0.10, 0.10), m.paintB, recoil, [0, BY - RY - 0.04, 0.33]);
  const rods = [];
  for (const [p, r] of [[BUF, 0.014], [REC, 0.016]]) {
    rods.push(mesh(cylZ(r, 0.33 - PISTON_Z0, 14), m.steel, recoil, [p.x, p.y, (0.33 + PISTON_Z0) / 2]));
    const pist = mesh(cylZ(p === BUF ? 0.037 : 0.045, 0.03, 28), m.steel, recoil, [p.x, p.y, PISTON_Z0]);
    pist.visible = false;
    rods.push(pist);
  }
  const pistons = rods.filter((_, i) => i % 2 === 1);
  // nameplate
  const plateTex = tex.stencil([{ text: 'Q.F. 4.5 IN HOW', size: 26 }, { text: 'MK I  1915', size: 22 }], 256, 128, '#8a8a7a');
  mesh(new THREE.PlaneGeometry(0.15, 0.075), C(new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.6, roughness: 0.5 })),
    recoil, [-0.0, BY + RY + 0.0065, 0.37], [-Math.PI / 2, 0, 0]);

  // ---- the sliding block ----
  const block = new THREE.Group();
  recoil.add(block);
  const BX0 = -0.125, BX1 = 0.135;     // closed: spans the mortise; opens BLOCK_TRAVEL to the right
  const bw = BX1 - BX0, bcx = (BX0 + BX1) / 2;
  mesh(new THREE.BoxGeometry(bw, MY * 2 - 0.006, MZ1 - MZ0 - 0.004), blockSteel, block, [bcx, BY, (MZ0 + MZ1) / 2]);
  mesh(new THREE.PlaneGeometry(bw - 0.01, MY * 2 - 0.02), faceSteel, block, [bcx, BY, MZ0 + 0.0001], [0, Math.PI, 0], { cast: false });   // front (obturating) face
  // the right-hand end, outside the ring, is finished with a grip plate
  mesh(new THREE.BoxGeometry(0.012, MY * 2 + 0.01, MZ1 - MZ0 + 0.02), m.steel, block, [BX1 + 0.004, BY, (MZ0 + MZ1) / 2]);
  // firing mechanism in the block on the bore axis: striker, firing pin, mainspring
  mesh(latheZ([[0.009, MZ0 + 0.002], [0.009, MZ1 - 0.01]], 16), pinMat, block, [0, BY, 0], null, { cast: false });   // channel
  const striker = new THREE.Group();
  striker.position.set(0, BY, 0);
  block.add(striker);
  mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.008, 16).rotateX(Math.PI / 2), m.steel, striker, [0, 0, MZ0 + 0.045]);   // collar
  mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.05, 12).rotateX(Math.PI / 2), m.steel, striker, [0, 0, MZ0 + 0.025]);    // firing pin
  mesh(new THREE.SphereGeometry(0.0028, 10, 8), m.brass, striker, [0, 0, MZ0 + 0.0]);
  mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.09, 10).rotateX(Math.PI / 2), m.steel, striker, [0, 0, MZ0 + 0.09]);
  const mainspring = buildSpring(0.006, 0.001, 10, m.spring);
  mainspring.position.set(0, BY, MZ1 - 0.012);
  mainspring.rotation.y = Math.PI;
  block.add(mainspring);
  // the breech lever: pivoted at the right rear of the ring, lying forward along the ring when closed
  const lever = new THREE.Group();
  lever.position.set(RX + 0.03, BY - 0.03, RZ1 - 0.01);
  recoil.add(lever);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 16), m.steel, lever);
  mesh(new THREE.BoxGeometry(0.02, 0.03, 0.36), m.steel, lever, [0.0, 0, -0.17]);
  mesh(cylX(0.016, 0.075, 12), m.wheel, lever, [0.035, 0, -0.33]);
  mesh(new THREE.BoxGeometry(0.06, 0.02, 0.025), m.steel, lever, [-0.025, 0.035, 0]);   // crank to the block
  for (const y of [-0.04, 0.04]) mesh(new THREE.BoxGeometry(0.03, 0.02, 0.05), ringSteel, recoil, [RX + 0.012, BY - 0.03 + y, RZ1 - 0.01]);  // hinge lugs
  // extractors: a pair of levers either side of the chamber mouth, kicked by the block at the end of its
  // travel to throw the case out to the rear
  const extractors = [];
  for (const s of [-1, 1]) {
    const ex = new THREE.Group();
    ex.position.set(s * 0.072, BY - 0.035, MZ0 - 0.005);
    recoil.add(ex);
    mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.024, 10), extractorMat, ex);
    mesh(new THREE.BoxGeometry(0.01, 0.018, 0.05), extractorMat, ex, [0, 0.015, -0.02]);
    mesh(new THREE.BoxGeometry(0.016, 0.03, 0.006), extractorMat, ex, [-s * 0.006, 0.03, 0.0]);   // claw over the case rim
    extractors.push(ex);
  }

  // anchors for the loaded rounds and effects
  const chamber = new THREE.Object3D(); chamber.position.set(0, BY, CHAMBER_Z); recoil.add(chamber);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, BY, MUZZLE_Z - 0.02); recoil.add(muzzle);
  const breechFace = new THREE.Object3D(); breechFace.position.set(0, BY, RZ1); recoil.add(breechFace);

  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  gun.cutAnchors = {
    block: anchor(block, 0.13, BY - 0.04, 0.37),
    firingPin: anchor(striker, 0, 0.0, MZ0 + 0.05),
    extractor: anchor(extractors[0], -0.01, 0.0, 0.0),
    charge: anchor(chamber, 0, -0.02, -0.05),
    cutoff: anchor(cutoffRod, 0, -0.03, -0.45),
    springs: anchor(internals, REC.x + 0.05, REC.y - 0.02, -0.55),
  };
  gun.anchors = {
    barrel: anchor(recoil, 0, BY + 0.12, -0.9),
    breech: anchor(recoil, -0.05, BY + 0.16, 0.36),
    lever: anchor(lever, 0.03, 0.03, -0.33),
    cradle: anchor(elev, 0.0, CY0 - 0.04, -0.75),
    shield: anchor(shield, 0.45, HV + 0.32, 0.25),
    sight: anchor(sight, 0, 0.13, 0),
    carrier: anchor(recip, -0.09, 0.08, 0.08),
    clino: anchor(clino, 0, 0.04, 0),
    elevWheel: anchor(elevWheel, -0.02, 0.11, 0),
    travWheel: anchor(travWheel, -0.02, 0.1, 0),
    arc: anchor(elev, -0.14, -0.38, 0.18),
    trail: anchor(body, 0.0, 0.62, 1.6),
    spade: anchor(body, 0, 0.32, 2.9),
    wheel: anchor(wheels[1], 0.1, 0.72, 0),
  };

  Object.assign(gun, {
    root, jump, body, trav, elev, recoil, shield, lever, block, firingLever, wheels, recip, sightAim: recip,
    elevWheel, travWheel, pinion, nut, chamber, muzzle, breechFace, internals,
    qeDeg: 20, qeTarget: 20, drumDeg: 20, aosDeg: 0, aosTarget: 0, elevDeg: 20, travDeg: 0, travTarget: 0,
    yardsForQE: (qe) => qe * 150,
    recoilPos: 0, breechT: 0, jumpAngle: 0, leverPull: 0, strikerT: 0, cutaway: false,
  });

  const cradleParts = [];

  gun.setCutaway = (on) => {
    gun.cutaway = on;
    shieldAll.visible = !on;
    cradleMat.transparent = on;
    cradleMat.opacity = on ? 0.16 : 1;
    cradleMat.depthWrite = !on;
    cradleMat.needsUpdate = true;
    internals.visible = on;
    pistons.forEach((p) => (p.visible = on));
    for (const p of cradleParts) p.castShadow = !on;
    for (const mt of clipMats) { mt.clippingPlanes = on ? cutPlanes : null; mt.needsUpdate = true; }
  };

  // The No. 7 carrier's drum is turned quickly by hand; the howitzer is then elevated to follow it.
  const ELEV_RATE = 4.0, DRUM_RATE = 14, TRAV_RATE = 1.2;
  const step = (v, tgt, rate, dt) => v + THREE.MathUtils.clamp(tgt - v, -rate * dt, rate * dt);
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
    elev.rotation.x = e;
    // the carrier is tilted back by the drum setting, so the sight looks along the line of sight
    // (the angle of sight) once the howitzer has been elevated to the drum's reading
    recip.rotation.x = -THREE.MathUtils.degToRad(gun.drumDeg);
    elevDrum.rotation.x = (gun.drumDeg / 50) * Math.PI * 2;
    bubble.position.z = THREE.MathUtils.clamp((gun.qeDeg - gun.drumDeg) * -0.004, -0.034, 0.034);
    trav.rotation.y = THREE.MathUtils.degToRad(-gun.travDeg);
    pinion.rotation.x = -e * (ARC_R / PIN_R);
    elevWheel.rotation.x = -e * 30;
    travWheel.rotation.x = THREE.MathUtils.degToRad(gun.travDeg) * 60;
    cutoffRod.rotation.z = e * 1.6;

    recoil.position.z = gun.recoilPos;
    // the springs run from the face of the piston to the rear cover of the recuperator
    const sF = PISTON_Z0 + gun.recoilPos + 0.016, sR = CYL_Z1 - 0.012;
    for (const sp of [recSpringOuter, recSpringInner]) { sp.position.z = sF; sp.scale.z = Math.max(0.05, sR - sF); }

    // breech: 0 = closed, 1 = open. The lever swings out and back and its crank draws the block across
    const t = gun.breechT;
    lever.rotation.y = -1.85 * THREE.MathUtils.smoothstep(t, 0, 1);
    block.position.x = BLOCK_TRAVEL * THREE.MathUtils.smoothstep(t, 0.08, 0.94);
    const kick = THREE.MathUtils.smoothstep(t, 0.86, 0.97);
    extractors.forEach((ex, i) => (ex.rotation.y = (i ? -1 : 1) * 0.5 * kick));
    striker.position.z = 0.008 - 0.012 * gun.strikerT;   // cocked: tip just inside the face; fired: through it
    mainspring.scale.z = 0.05 + 0.012 * gun.strikerT;
    if (gun.cutaway) {
      recoil.updateWorldMatrix(true, false);
      cutLocal.forEach((p, i) => cutPlanes[i].copy(p).applyMatrix4(recoil.matrixWorld));
    }
    firingLever.rotation.x = -gun.leverPull * 0.6;
    jump.rotation.x = gun.jumpAngle;
  };
  gun.update(0);
  // (the wheels kept apart, so the tutorial's close-ups can take them away)
  bakeGun(gun, [bufferCyl, recCyl, recSpringOuter, recSpringInner, nut, mainspring, elevDrum, bubble, cutoffQuad, ...rods, shieldAll, internals, ...wheels]);
  elev.traverse((o) => { if (o.isMesh && o.material === cradleMat) cradleParts.push(o); });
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

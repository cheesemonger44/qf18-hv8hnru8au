// Obusier de 155 C mle 1904 TR (Rimailho): the de Bange 155 C barrel of 1881 on a quick-firing carriage, with a
// hydropneumatic recoil brake and a breech that opened itself. Built from primitives at true scale (metres), the
// conventions of the other heavies (src/heavy/bange155.js): the piece points along −Z, +X is the right seen from
// behind, the ground is y = 0, the axle at z = 0.
//
// Figures from docs/rim155-notes.md (FS-RIM: a period cours d'artillerie quoted by Fortif'Séré; W-RIM):
//   · the barrel 2.4 m (15.5 calibres); with its brake and sleeve 1,175 kg, all of which recoils
//   · the recoil: 1.40 m level, 0.90 m at the greatest elevation, the brake's resistance changing by itself
//     with the angle; 0° to +41°; traversed by sliding along the axle, 100 millièmes in all
//   · the trunnions 1.5 m up; track 1.47 m, axle 1.88 m; 4.75 m from the muzzle to the trail's end
//   · the breech (the cours, and its drawing): a screw with two threaded and two plain sectors, turning in a
//     carrier (the volet) borne on two parallel rods that slide, closed, into the brake's body. On recoil all go
//     back with the barrel; as it runs out a catch (the arrêtoir) holds the rods, the volet slides a little on
//     them, a rack and pinion turn the screw a quarter, and the barrel goes on into battery, leaving the screw
//     behind and a loading tray (planchette) between. The shell is laid on the tray, the cartridge case hooked
//     into a groove on the screw's face; a handwheel driving a rack on the right rod brings the whole forward,
//     the case pushing the shell into the bore, and the last of the rods' travel screws it home.
//   · as the Brussels howitzer and the cours's drawing show: no shield; the brake's cylinder under the barrel in
//     a long cradle with a lug at its front; a great toothed elevating arc on the right, its pinion turned by a
//     bronze handwheel beside the range drum; the compressed-air equilibrator under the cradle; the trail falling
//     straight to a broad spade
// ASSUMED (no drawing to scale found): the wheels (1.5 m), the barrel's outline, the cradle's and the trail's
// sections, where the trunnions stand on the axle (0.18 m behind it), the arc's radius, how far the rods are held
// back (0.88 m, a little under the shortest recoil), the case's length, where the tray goes when it is closed (it
// drops below the breech), and the pointeur's seat on the left (a photograph of 1915–16 shows a man seated there).
import * as THREE from 'three';
import { mesh, latheZ, cylX, cylZ, buildWheel, placeBetween } from '../gun.js';
import { buildBore, opticMaterials } from '../optics.js';
import { camoPaint } from '../textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const R155 = {
  wheelR: 0.75, track: 1.47, axle: 1.88,
  trunY: 1.5, trunZ: 0.18, BY: 0.16,            // (the bore 16 cm above the trunnions: ASSUMED)
  length: 2.4, breechD: 0.75,                   // the breech face 0.75 m behind the trunnions
  bore: 0.0775, screw: 0.14, caseL: 0.17, caseR: 0.081,
  shellSeat: 0.31,                              // the shell's base, from the breech face: the screw and the case
  trailZ: 3.28, elevMax: 41, depMax: 0, trav: 2.8,
  recoilLevel: 1.40, recoilHigh: 0.90, gap: 0.88,
  loadAngle: 0,
};
const B = R155;
B.axleY = B.wheelR;
export const recoilLengthRim = (deg) => B.recoilLevel - (B.recoilLevel - B.recoilHigh) * THREE.MathUtils.clamp(deg / B.elevMax, 0, 1);

// The cartridge case (douille): brass, its charge of Poudre B within, a rim at the base by which it hooks into
// the screw's face. Its size ASSUMED (a charge of about a kilogram fills little of it). Base at z = 0, mouth to −Z.
export function buildCaseRim(m) {
  const g = new THREE.Group(), r = B.caseR, L = B.caseL;
  mesh(latheZ([[0, 0.004], [0.089, 0.004], [0.089, -0.008], [r, -0.012], [r, -L + 0.004], [r - 0.004, -L], [r - 0.008, -L], [r - 0.008, -0.03], [0, -0.03]], 36), m.brass, g);
  mesh(cylZ(0.011, 0.006, 12), m.copper || m.brass, g, [0, 0, 0.005]);   // the primer
  return g;
}

export function buildRim155(m) {
  camoPaint(m);
  const P = m.camo, PB = m.camoB, MW = { ...m, wheel: m.camoWood }, BZ = m.bronze;
  const gun = {};
  const root = new THREE.Group(); root.name = 'rim155';
  const body = new THREE.Group(); root.add(body);
  const A = B.axleY, half = B.track / 2;

  // ---- axle and wheels ----
  mesh(cylX(0.055, B.axle, 18), m.darkSteel, body, [0, A, 0]);
  gun.wheels = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * half, A, 0); body.add(wg); gun.wheels.push(wg);
    const w = buildWheel(MW, B.wheelR); w.scale.set(1.25, 1, 1); wg.add(w);
    mesh(cylX(0.12, 0.2, 18), m.darkSteel, wg);   // nave
    mesh(cylX(0.07, 0.3, 14), m.darkSteel, wg);   // its cap
  }
  gun.wheelR = B.wheelR;

  // ---- the carriage: two side plates up to the trunnion bearings, and the trail falling to its spade ----
  // (in profile, z back and y up; the plates' outline and the trail's section ASSUMED from the photographs)
  const PX = 0.27, PT = 0.02;
  const plate = [[-0.32, 0.6], [-0.32, 1.28], [-0.22, 1.44], [-0.04, 1.58], [0.18, 1.64], [0.36, 1.58], [0.5, 1.42], [0.66, 1.2], [0.9, 1.02], [0.9, 0.58], [0.4, 0.52], [0.12, 0.47], [-0.12, 0.47]];
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(plate.map(([z, y]) => new THREE.Vector2(z, y)));
    mesh(new THREE.ExtrudeGeometry(sh, { depth: PT, bevelEnabled: false }).rotateY(-Math.PI / 2), P, body, [s * PX + (s > 0 ? PT : 0), 0, 0]);
    // the flanges round its edge
    for (let i = 0; i < plate.length; i++) {
      const [z0, y0] = plate[i], [z1, y1] = plate[(i + 1) % plate.length], len = Math.hypot(z1 - z0, y1 - y0);
      const f = mesh(new THREE.BoxGeometry(0.06, 0.012, len), PB, body, [s * (PX + 0.035), (y0 + y1) / 2, (z0 + z1) / 2]);
      f.rotation.x = Math.atan2(y1 - y0, -(z1 - z0)) + Math.PI;
    }
    // the trunnion bearing and its cap
    mesh(cylX(0.1, 0.08, 20), PB, body, [s * (PX + 0.02), B.trunY, B.trunZ]);
    mesh(new THREE.BoxGeometry(0.09, 0.04, 0.24), m.darkSteel, body, [s * (PX + 0.02), B.trunY + 0.1, B.trunZ]);
    // the trail's side, a box beam falling to the spade, open between for the recoiling breech
    const tz0 = 0.85, tz1 = B.trailZ - 0.12, ty0 = 1.0, ty1 = 0.36, d0 = 0.42, d1 = 0.22, x0 = 0.33, x1 = 0.24;
    const len = Math.hypot(tz1 - tz0, ty1 - ty0), ang = Math.atan2(ty0 - ty1, tz1 - tz0);
    const g = new THREE.BoxGeometry(0.11, 1, 1).translate(0, -0.5, 0.5);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const t = pa.getZ(i); pa.setY(i, pa.getY(i) * (d0 + (d1 - d0) * t)); pa.setX(i, pa.getX(i) + s * (x0 + (x1 - x0) * t - 0.03)); pa.setZ(i, t * len); }
    g.computeVertexNormals();
    const beam = mesh(g, P, body, [0, ty0, tz0]); beam.rotation.x = ang;
    // rivets along its top
    for (let k = 0; k < 18; k++) { const t = (k + 0.5) / 18; mesh(new THREE.SphereGeometry(0.01, 6, 3), m.darkSteel, body, [s * (x0 + (x1 - x0) * t + 0.027), ty0 + (ty1 - ty0) * t - 0.05, tz0 + (tz1 - tz0) * t], null, { cast: false }); }
  }
  // transoms: under the cradle in front of the axle, and across the trail behind the reach of the breech
  mesh(new THREE.BoxGeometry(2 * PX, 0.22, 0.1), P, body, [0, 0.7, -0.24]);
  for (const [z, w] of [[2.35, 0.48], [2.85, 0.44]]) { const y = 1.0 + (0.36 - 1.0) * (z - 0.85) / (B.trailZ - 0.97); mesh(new THREE.BoxGeometry(w, 0.16, 0.1), P, body, [0, y - 0.12, z]); }
  // the spade: a broad plate driven into the ground at the trail's end, its float above (as the photograph at
  // Ribécourt shows it); the lunette for the limber; sockets for the handspikes (levier de pointage)
  { const sp = mesh(new THREE.BoxGeometry(0.62, 0.42, 0.04), m.darkSteel, body, [0, 0.06, B.trailZ - 0.05]); sp.rotation.x = 0.35; }
  mesh(new THREE.BoxGeometry(0.58, 0.04, 0.42), m.darkSteel, body, [0, 0.24, B.trailZ - 0.25]);
  mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 20).rotateX(Math.PI / 2), m.darkSteel, body, [0, 0.34, B.trailZ + 0.04]);
  for (const s of [-1, 1]) mesh(cylZ(0.024, 0.45, 8), m.steel, body, [s * 0.24, 0.45, B.trailZ - 0.5], [0.3, 0, 0]);

  // ---- the cradle, on its trunnions; the barrel and the brake recoil in it ----
  const trav = new THREE.Group(); trav.position.set(0, 0, B.trunZ); body.add(trav);
  const elev = new THREE.Group(); elev.position.set(0, B.trunY, 0); trav.add(elev);
  const CX = 0.21, CY0 = -0.33, CY1 = -0.04, CZ0 = -1.55, CZ1 = 0.42;
  let cradleRight;   // (the right side is taken away in the cutaway, with the right half of the barrel and brake)
  for (const s of [-1, 1]) {
    const side = mesh(new THREE.BoxGeometry(0.025, CY1 - CY0, CZ1 - CZ0), P, elev, [s * CX, (CY0 + CY1) / 2, (CZ0 + CZ1) / 2]);
    if (s > 0) cradleRight = side;
    mesh(new THREE.BoxGeometry(0.05, 0.03, CZ1 - CZ0), PB, elev, [s * (CX - 0.01), CY1, (CZ0 + CZ1) / 2]);   // the guide on which the barrel's sleeve slides
    mesh(cylX(0.075, 0.12, 20), PB, elev, [s * (CX + 0.07), 0, 0]);   // the trunnion
  }
  mesh(new THREE.BoxGeometry(2 * CX, 0.025, CZ1 - CZ0), P, elev, [0, CY0, (CZ0 + CZ1) / 2]);
  mesh(new THREE.BoxGeometry(2 * CX + 0.025, CY1 - CY0, 0.04), P, elev, [0, (CY0 + CY1) / 2, CZ0]);
  // the lug at its front, the brake's piston rod made fast in it (the drawing)
  mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), PB, elev, [0, -0.2, CZ0 - 0.07]);
  mesh(cylX(0.035, 0.2, 14), m.darkSteel, elev, [0, -0.2, CZ0 - 0.09]);
  // the piston rod, from the lug back into the recoiling cylinder, and its piston: still inside at the longest
  // recoil (1.40 m), so the cylinder slides back over a rod that does not move (the piston's place ASSUMED)
  const PIS_Z = 0.4;
  mesh(cylZ(0.03, PIS_Z - CZ0, 10), m.steel, elev, [0, B.BY - 0.36, (CZ0 + PIS_Z) / 2]);
  mesh(cylZ(0.085, 0.05, 20), m.steel, elev, [0, B.BY - 0.36, PIS_Z], null, { cast: false });
  // the arrêtoir: a catch on the cradle's rear that holds the breech's rods as the barrel runs out
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, 0.08, 0.1), m.darkSteel, elev, [s * 0.16, B.BY - 0.33, CZ1 + 0.02]);

  // the elevating arc: a great toothed sector on the right of the cradle, centred on the trunnions, its teeth to
  // the rear; the pinion stands on the carriage (ψ = 50° from straight down, towards the rear)
  const ARC = 0.6, AX = 0.35;
  for (let i = 0; i < 26; i++) {
    const phi = THREE.MathUtils.degToRad(40 + i * 3.2), y = -ARC * Math.cos(phi), z = ARC * Math.sin(phi);
    mesh(new THREE.BoxGeometry(0.04, 0.07, 0.05), P, elev, [AX, y, z], [-phi, 0, 0]);
    for (const k of [0, 0.5]) {
      const p2 = phi + THREE.MathUtils.degToRad(k * 3.2), r = ARC + 0.045;
      mesh(new THREE.BoxGeometry(0.03, 0.022, 0.016), m.darkSteel, elev, [AX, -r * Math.cos(p2), r * Math.sin(p2)], [-p2, 0, 0], { cast: false });
    }
  }
  for (const phi of [THREE.MathUtils.degToRad(42), THREE.MathUtils.degToRad(118)]) placeBetween(mesh(new THREE.BoxGeometry(0.035, 0.05, 1), P, elev), V(AX - 0.02, 0, 0), V(AX, -ARC * Math.cos(phi), ARC * Math.sin(phi)));
  elev.children.slice(-2).forEach((o) => { o.scale.z = ARC; });

  // ---- what recoils: the barrel, its sleeve and the brake's cylinder ----
  const recoil = new THREE.Group(); recoil.position.set(0, B.BY, 0); elev.add(recoil);
  const zB = B.breechD, zM = B.breechD - B.length, zc = (d) => zB - d;
  const clip = [], cut = [new THREE.Plane(V(-1, 0, 0), 0)], cutW = [new THREE.Plane()];
  const CR = (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; clip.push(c); return c; };
  const cP = CR(P), cBore = CR(opticMaterials(m).boreSteel); cBore.name = 'bore';
  // the barrel: the de Bange 155 C's, hooped, swelling at the muzzle; within it the screw's seat, the chamber for
  // the case and the shell's base, the forcing cone and the bore
  const prof = [
    [0.19, zB], [0.2, zB - 0.015], [0.2, zc(0.12)], [0.205, zc(0.13)], [0.205, zc(0.2)], [0.2, zc(0.21)], [0.2, zc(0.6)], [0.183, zc(0.64)],
    [0.18, zc(1.05)], [0.163, zc(1.09)], [0.148, zc(2.16)], [0.163, zc(2.2)], [0.163, zc(2.36)], [0.152, zM],
    [B.bore + 0.002, zM], [B.bore + 0.002, zc(0.4)], [0.0795, zc(0.36)], [0.0795, zc(0.32)], [0.084, zc(0.305)], [0.084, zc(B.screw)], [0.091, zc(B.screw)], [0.091, zB], [0.19, zB],
  ];
  mesh(latheZ(prof, 56), cP, recoil).name = 'barrelRim';
  // the screw's seat: threads in two quarters, the other two smooth
  const quarter = (pts, k, mat, parent) => mesh(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, -z)), 6, k * Math.PI / 2, Math.PI / 2).rotateX(-Math.PI / 2), mat, parent, null, null, { cast: false });
  const teeth = (z0, z1, r0, r1, n) => { const out = []; for (let i = 0; i <= n; i++) out.push([i % 2 ? r1 : r0, z0 + (z1 - z0) * i / n]); return out; };
  for (const k of [0, 2]) quarter(teeth(zB - 0.004, zc(B.screw) + 0.004, 0.091, 0.0865, 12), k, cP, recoil);
  {
    const boreLen = B.length - 0.4;
    const bore = buildBore({ ...m, boreSteel: cBore }, { length: boreLen, radius: B.bore, depth: 0.0012, grooves: 48, shade: 0.45, turns: boreLen / 4.5 });
    bore.position.set(0, 0, zM + boreLen); recoil.add(bore);
    // the chamber, the step for the case's mouth and the forcing cone: bare steel, not the barrel's paint
    const e = 0.0015;
    mesh(latheZ([[B.bore + 0.0013, zc(0.4)], [0.0795 - e, zc(0.36)], [0.0795 - e, zc(0.32)], [0.084 - e, zc(0.305)], [0.084 - e, zc(B.screw)]], 48), CR(m.boreSteel), recoil, null, null, { cast: false });
  }
  // the sleeve (manchon): bands round the barrel, webbed down to the brake's cylinder beneath (its form ASSUMED)
  for (const [d, r] of [[0.16, 0.207], [0.55, 0.205], [1.55, 0.17]]) {
    mesh(new THREE.TorusGeometry(r, 0.016, 6, 40), PB, recoil, [0, 0, zc(d)]);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.12, 0.07), PB, recoil, [s * 0.11, -0.23, zc(d)]);
  }
  mesh(cylZ(0.095, 1.85, 24), cP, recoil, [0, -0.36, zc(0.95)]);                   // the brake's cylinder (opened by the cutaway)
  mesh(cylZ(0.1, 0.05, 24), CR(PB), recoil, [0, -0.36, zc(0.04)]);                   // its rear cap
  mesh(new THREE.BoxGeometry(0.42, 0.03, 1.8), PB, recoil, [0, -0.17, zc(1.0)]);    // the sleeve's slides, on the cradle's guides
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, zM); recoil.add(muzzle); gun.muzzle = muzzle;
  gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, 0, zB + 0.35); recoil.add(gun.boreEye);
  // the quadrant's seat on the breech's top
  mesh(new THREE.BoxGeometry(0.09, 0.01, 0.16), m.steel, recoil, [0, 0.205, zc(0.4)]);

  // ---- the breech: the volet and its screw on the two rods (in the cradle's frame: held back as the barrel
  // runs out). Its origin is the breech face, in battery, on the bore's axis. ----
  const bk = new THREE.Group(); elev.add(bk);
  const screw = new THREE.Group(); bk.add(screw);
  mesh(cylZ(0.086, B.screw, 32), m.steel, screw, [0, 0, -B.screw / 2]);
  for (const k of [0, 2]) quarter(teeth(-0.006, -B.screw + 0.006, 0.086, 0.0905, 12), k, m.steel, screw);
  mesh(new THREE.TorusGeometry(0.083, 0.004, 6, 32), m.darkSteel, screw, [0, 0, -B.screw]);   // the groove the case's rim hooks into
  mesh(cylZ(0.012, 0.02, 10), m.steel, screw, [0, 0, -B.screw - 0.004]);                     // the striker's point
  // the volet: a carrier plate behind the screw, the central pivot, the lever and the bevel gears that turn it
  mesh(cylZ(0.19, 0.055, 40), P, bk, [0, 0, 0.03]);
  mesh(cylZ(0.06, 0.06, 20), PB, bk, [0, 0, 0.085]);                                         // the tourillon central
  const lev = mesh(new THREE.BoxGeometry(0.05, 0.22, 0.03), PB, bk, [0.07, 0.07, 0.075]); lev.rotation.z = -0.7;
  mesh(new THREE.SphereGeometry(0.022, 10, 8), m.steel, bk, [0.15, 0.15, 0.08]);
  mesh(new THREE.BoxGeometry(0.07, 0.06, 0.05), m.darkSteel, bk, [-0.1, -0.08, 0.075]);    // the bevel gears' case
  // the traverse: the crossbar under the volet joining the two rods
  mesh(new THREE.BoxGeometry(0.06, 0.2, 0.05), PB, bk, [0, -0.16, 0.03]);
  mesh(new THREE.BoxGeometry(0.38, 0.06, 0.07), PB, bk, [0, -0.26, 0.03]);
  for (const s of [-1, 1]) {
    mesh(cylZ(0.024, 1.3, 12), m.steel, bk, [s * 0.16, -0.26, -0.65]);                         // the rods (tiges)
    mesh(cylZ(0.034, 0.07, 14), PB, bk, [s * 0.16, -0.26, 0.03]);
  }
  for (let k = 0; k < 36; k++) mesh(new THREE.BoxGeometry(0.012, 0.03, 0.014), m.darkSteel, bk, [0.187, -0.26, -0.12 - k * 0.032], null, { cast: false });   // the rack on the right rod
  const lock = new THREE.Object3D(); lock.position.set(0, 0, 0.12); bk.add(lock);           // the firing gear's lanyard eye, at the back
  // the loading tray: a trough on the rods, up in line with the bore when the breech is open, dropped below
  // the barrel's breech end when it is closed (ASSUMED: how it was carried is not described)
  const tray = new THREE.Group(); bk.add(tray);
  {
    const L0 = -0.12, L1 = -B.gap + 0.04, Lm = (L0 + L1) / 2, Ln = L0 - L1;
    mesh(new THREE.BoxGeometry(0.1, 0.012, Ln), m.steel, tray, [0, -0.086, Lm]);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.012, 0.035, Ln), m.steel, tray, [s * 0.058, -0.072, Lm], [0, 0, s * 0.6]);
    for (const z of [L0 + 0.05, L1 + 0.06]) mesh(new THREE.BoxGeometry(0.36, 0.02, 0.04), m.darkSteel, tray, [0, -0.1, z]);
  }

  // the closing handwheel (volant), on the cradle's right rear, its pinion in the rack of the right rod
  const cWheel = new THREE.Group(); cWheel.position.set(CX + 0.08, B.BY - 0.26, CZ1 - 0.02); elev.add(cWheel);
  mesh(new THREE.TorusGeometry(0.12, 0.011, 8, 28).rotateY(Math.PI / 2), BZ, cWheel);
  for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(0.012, 0.24, 0.014), BZ, cWheel, [0, 0, 0], [k * Math.PI / 3, 0, 0]);
  mesh(cylX(0.03, 0.08, 12), m.darkSteel, cWheel, [-0.03, 0, 0]);
  mesh(cylX(0.012, 0.08, 8), m.wheel, cWheel, [0.04, 0.1, 0]);

  // ---- the elevating gear: the pinion in the arc, turned by the bronze handwheel; the range drum beside it ----
  const psi = THREE.MathUtils.degToRad(50), pY = B.trunY - (ARC + 0.075) * Math.cos(psi), pZ = B.trunZ + (ARC + 0.075) * Math.sin(psi);
  mesh(cylX(0.045, 0.06, 16), m.darkSteel, body, [AX, pY, pZ]);
  mesh(new THREE.BoxGeometry(0.06, 0.24, 0.12), P, body, [PX + 0.05, pY - 0.08, pZ]);         // its bracket on the plate
  const eWheel = new THREE.Group(); eWheel.position.set(0.47, pY - 0.12, pZ + 0.2); body.add(eWheel);
  mesh(new THREE.TorusGeometry(0.15, 0.013, 8, 32).rotateY(Math.PI / 2), BZ, eWheel);
  for (let k = 0; k < 2; k++) mesh(new THREE.BoxGeometry(0.014, 0.3, 0.02), BZ, eWheel, [0, 0, 0], [k * Math.PI / 2, 0, 0]);
  mesh(cylX(0.035, 0.06, 12), BZ, eWheel);
  mesh(cylX(0.013, 0.09, 8), m.wheel, eWheel, [0.05, 0.12, 0]);
  mesh(cylX(0.016, 0.2, 8), m.steel, body, [0.38, pY - 0.12, pZ + 0.2]);                     // its shaft
  const drum = new THREE.Group(); drum.position.set(AX + 0.07, pY, pZ); body.add(drum);
  {
    // the range drum: bronze, graduated round its face (in hundreds of metres to 6,300: ASSUMED)
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const x = cv.getContext('2d'); x.fillStyle = '#9a7a44'; x.fillRect(0, 0, 256, 256); x.translate(128, 128);
    x.fillStyle = '#1a140c'; x.font = 'bold 15px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= 63; i++) { const a = -Math.PI * 0.8 + (i / 63) * Math.PI * 1.6; x.save(); x.rotate(a); x.fillRect(-1, -122, 2, i % 5 ? 10 : 18); if (i % 10 === 0) x.fillText(String(i / 10), 0, -92); x.restore(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mesh(cylX(0.1, 0.04, 32), BZ, drum);
    mesh(new THREE.CircleGeometry(0.098, 32).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.45 }), drum, [0.021, 0, 0]);
  }
  mesh(new THREE.BoxGeometry(0.01, 0.06, 0.012), m.darkSteel, body, [AX + 0.1, pY + 0.12, pZ]);   // its index
  gun.elevWheel = eWheel;

  // ---- the equilibrator: a compressed-air cylinder from the carriage up to the cradle's underside ----
  const eqA = new THREE.Object3D(); eqA.position.set(0, 0.62, 0.72); body.add(eqA);
  const eqB = new THREE.Object3D(); eqB.position.set(0, CY0 - 0.02, -0.5); elev.add(eqB);
  const eqBody = mesh(cylZ(0.075, 0.6, 18), PB, body); eqBody.geometry.translate(0, 0, 0.3);
  const eqRod = mesh(cylZ(0.03, 1, 10), m.steel, body);
  mesh(cylX(0.03, 0.18, 10), m.darkSteel, body, [0, 0.62, 0.72]);

  // ---- the sights: independent of the gun (hausse indépendante), on a bracket from the left plate, with the
  // pointeur's seat below them (their form ASSUMED, as the 75's collimator) ----
  const sight = new THREE.Group(); sight.position.set(-0.42, 1.5, 0.72); body.add(sight);
  mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), m.darkSteel, sight, [0.05, -0.3, 0]);
  mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), m.darkSteel, sight, [0.1, -0.5, 0]);
  mesh(new THREE.BoxGeometry(0.09, 0.1, 0.2), BZ, sight, [0, 0.02, -0.02]);
  mesh(cylZ(0.022, 0.08, 12), m.darkSteel, sight, [0, 0.03, 0.11]);
  mesh(cylX(0.04, 0.03, 16), BZ, sight, [-0.06, -0.02, 0]);   // the drum for the angle of sight
  const sightEye = new THREE.Object3D(); sightEye.position.set(0, 0.03, 0.17); sight.add(sightEye);
  const seat = new THREE.Group(); seat.position.set(-0.52, 0.98, 1.06); body.add(seat);
  mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.03, 18), m.darkSteel, seat);
  mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), m.darkSteel, seat, [0.16, -0.08, 0], [0, 0, -0.5]);
  mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), m.darkSteel, body, [-0.48, 0.45, 0.92]);   // the footrest
  mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), m.darkSteel, body, [-0.38, 0.46, 0.92]);

  // ---- anchors ----
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  gun.anchors = {
    breech: anchor(recoil, 0, 0, zB), lock, sightEye, elevWheel: eWheel, closeWheel: cWheel, drum,
    clino: anchor(recoil, 0, 0.21, zc(0.4)), barrel: anchor(recoil, 0, 0.2, zc(1.6)), screw: anchor(bk, 0, 0.2, 0.05),
    volet: anchor(bk, 0.2, 0.05, 0.05), rods: anchor(bk, -0.2, -0.25, -0.55), tray: anchor(tray, 0, -0.08, -0.45),
    brake: anchor(recoil, 0, -0.46, zc(1.3)), cradle: anchor(elev, -CX - 0.02, -0.18, -0.9), arc: anchor(elev, AX + 0.03, -0.2, 0.55),
    equil: anchor(body, 0, 0.8, 0.45), sight: anchor(sight, 0, 0.1, 0), seat: anchor(seat, 0, 0.02, 0),
    trail: anchor(body, -0.3, 0.6, 2.0), spade: anchor(body, 0, 0.2, B.trailZ), wheel: anchor(body, -half - 0.1, A, 0),
    osc: anchor(sight, 0, 0.02, 0.1), step: anchor(seat, 0, 0.02, 0),
  };
  gun.seat = seat;
  gun.borePoint = (dd, out = new THREE.Vector3()) => recoil.localToWorld(out.set(0, 0, zB + dd));
  gun.boreQuat = (out = new THREE.Quaternion()) => recoil.getWorldQuaternion(out);
  // where the breech's screw face is, and its frame (the case hooks there; it carries the round home)
  gun.screwPoint = (dd = 0, out = new THREE.Vector3()) => bk.localToWorld(out.set(0, 0, -B.screw + dd));
  gun.screwQuat = (out = new THREE.Quaternion()) => bk.getWorldQuaternion(out);

  // ---- poses: qeDeg 0° to +41°, travDeg ±2.8°, recoilPos 0–1 of the recoil at this elevation; breechT 0–1, how
  // far back the arrêtoir holds the rods (1: open, 0.88 m behind the breech face). The screw turns its quarter
  // over the first 6 cm that it stands off the breech; the tray comes up as the rods reach the catch. ----
  gun.root = root; gun.body = body; gun.trav = trav; gun.elev = elev; gun.recoil = recoil; gun.bk = bk;
  gun.qeDeg = 0; gun.travDeg = 0; gun.recoilPos = 0; gun.breechT = 0; gun.cutaway = false;
  gun.recoilLen = () => recoilLengthRim(gun.qeDeg);
  const ss = THREE.MathUtils.smoothstep, D2R = Math.PI / 180, PA = new THREE.Vector3(), PBv = new THREE.Vector3();
  gun.update = () => {
    const e = gun.qeDeg * D2R;
    elev.rotation.x = e;
    trav.rotation.y = -gun.travDeg * D2R;
    const r = gun.recoilPos * recoilLengthRim(gun.qeDeg);
    recoil.position.z = r;
    const z = Math.max(r, gun.breechT * B.gap), sep = z - r;
    bk.position.set(0, B.BY, zB + z);
    screw.rotation.z = (Math.PI / 2) * ss(sep, 0.0, 0.06);
    const up = ss(gun.breechT, 0.45, 0.6) * ss(sep, 0.3, 0.6);
    tray.position.y = -0.12 * (1 - up); tray.visible = up > 0.001;
    // the elevating handwheel and the drum turn with the elevation; the equilibrator follows the cradle
    eWheel.rotation.x = gun.qeDeg * 0.9; drum.rotation.x = -gun.qeDeg * 0.12;
    cWheel.rotation.x = -z * 9;
    root.updateMatrixWorld(true);
    body.worldToLocal(eqA.getWorldPosition(PA)); body.worldToLocal(eqB.getWorldPosition(PBv));
    placeBetween(eqBody, PA, PA.clone().add(PBv.clone().sub(PA).normalize())); eqBody.position.copy(PA);
    placeBetween(eqRod, PA, PBv); eqRod.scale.z = PA.distanceTo(PBv);
    if (gun.cutaway) gun.updateCut();
  };
  gun.updateCut = () => { recoil.updateWorldMatrix(true, false); cutW[0].copy(cut[0]).applyMatrix4(recoil.matrixWorld); };
  gun.setCutaway = (on) => {
    gun.cutaway = !!on; cradleRight.visible = !gun.cutaway;
    for (const mt of clip) { mt.clippingPlanes = gun.cutaway ? cutW : null; mt.needsUpdate = true; }
    if (gun.cutaway) gun.updateCut();
  };
  gun.setElev = (deg) => { gun.qeDeg = THREE.MathUtils.clamp(deg, -B.depMax, B.elevMax); gun.update(); };
  gun.setTrav = (deg) => { gun.travDeg = THREE.MathUtils.clamp(deg, -B.trav, B.trav); gun.update(); };
  gun.setRecoil = (k) => { gun.recoilPos = k; gun.update(); };
  gun.setBreech = (k) => { gun.breechT = k; gun.update(); };
  gun.keep = [eWheel, drum, cWheel, eqBody, eqRod, cradleRight, ...gun.wheels];
  gun.update();
  return gun;
}

// Matériel de 75 mm mle 1897: the French field gun, in action as at Verdun in 1916. Built from the figures in
// docs/french-artillery-sources.md (keys in brackets); what no source gave is marked ASSUMED, and the
// dimensions drawn but not found (shield, spade, brake shoes, cradle section) are ASSUMED from photographs.
//
//   · the gun (FS-75; HOA-1920 p. 83): 2.733 m overall; a steel tube, the breech hoop shrunk on and run on
//     to the rear to form the breech recess, a bronze jacket round its middle carrying two pairs of rollers,
//     a muzzle hoop carrying a third pair (KELLY-1920 ch. VI)
//   · the Nordenfelt breech: a cylinder threaded outside, its axis below the bore, turned through 156°
//     (TM9-305 par. 7a) by a handle on top: up and over to the left to open; a hole through it lines up with
//     the chamber when open
//   · the recoil system (secret in 1916): two cylinders bored in the cradle, the upper for the recoil, the
//     lower the recuperator, with a floating diaphragm between the oil and the air at 150 kg/cm² (HOA-1920
//     p. 89; KELLY-1920); the gun rolls back on its jacket rollers along the cradle's lower slides and, as
//     they run off, its muzzle rollers come under the upper slides: a long recoil on short slides
//   · the carriage: wheels 1.334 m, track 1.52 m, trunnions 0.935 m and bore 1.026 m up, 3.42 m from the
//     front of the wheels to the trail end (FS-75; HOA-1920); a rocker on the trunnions carries the sight:
//     the pointeur's angle-of-site handwheel on the left tilts it against the trail, the tireur's range
//     handwheel on the right drives a telescopic screw between rocker and cradle, read on a drum in metres
//   · traverse: the carriage slides along a threaded straight axle and pivots on its spade, one wheel
//     rolling forward and the other back, 3° each way (KELLY-1920; HOA-1920 p. 90)
//   · in action on its abatage: a brake shoe under each wheel, each with a small spade, so the gun stands
//     on three spades and does not move on firing (TM9-305 par. 10a(4); KELLY-1920; ENG-1915 pp. 7–8)
import * as THREE from 'three';
import { mesh, latheZ, cylX, cylZ, taperBox, placeBetween, rivets, shieldPanel, buildWheel, buildHandwheel } from './gun.js';
import { buildBore, opticMaterials } from './optics.js';
import { bakeGun } from './bake.js';
import { frenchPaint } from './textures.js';
import { fromRange } from './units.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const WHEEL_R = 0.667;                  // 1,334 mm wheels (HOA-1920 p. 91)
const TRACK = 1.52;                            // FS-75
export const TRUN_Y = 0.935, TRUN_Z = 0.02;    // trunnions in action (FS-75); a little behind the axle: ASSUMED
export const BY = 1.026 - TRUN_Y;              // bore 1.026 m up (HOA-1920): above the trunnions
export const SPADE_Z = 3.42 - WHEEL_R;         // front of the wheels to the trail end, 3.42 m (FS-75)
const BREECH_Z = 0.766;                        // breech face, in the gun's frame (from the 4.70 m overall, FS-75)
const MUZZLE_Z = BREECH_Z - 2.733;             // 2.733 m overall (FS-75)
const SEAT_Z = 0.5;                             // the layers' seats, behind the axle (ASSUMED)
const BLOCK_L = 0.16;                           // the block's length along the bore (ASSUMED)
const BF = BREECH_Z - BLOCK_L;                  // the block's front face, where the chamber begins
export const CHAMBER_Z = BF - 0.002;            // the case's base when home, against the face of the closed block
const CH_L = 0.375;                             // the chamber, for the 350 mm case and the shell's band (ASSUMED)
export const RECOIL_LENGTH = 1.2;              // "about 1.20 m" (ENG-1915 p. 7; MUSEE-75); 1.14–1.22 m given
const BLOCK_DY = -0.045, BLOCK_R = 0.095;      // the eccentric block: its axis below the bore (ASSUMED sizes)
const OPEN_ANGLE = THREE.MathUtils.degToRad(156);
const CR_Z0 = -1.25, CR_Z1 = 0.45;             // the cradle, front and rear, from the trunnions (ASSUMED)

// the range drum: metres, to 5,500 (HOA-1920 p. 90)
function drumTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#c9a85a'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = x.strokeStyle = '#1d1608'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 30px Georgia, serif';
  for (let r = 0; r <= 5500; r += 50) {
    const u = (r / 6000) * c.width, major = r % 500 === 0;
    x.lineWidth = major ? 4 : 2; x.beginPath(); x.moveTo(u, 0); x.lineTo(u, major ? 46 : r % 100 ? 18 : 28); x.stroke();
    if (major) x.fillText(String(r / 100), u, 84);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function build75(m) {
  opticMaterials(m); frenchPaint(m);
  const P = m.paint75, PB = m.paint75B, PL = m.plate75;
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), clipMats = [];
  const C = (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; clipMats.push(c); return c; };
  const barrelMat = C(P), bronzeMat = barrelMat,   // the bronze jacket was painted over like the rest
   blockMat = C(m.steel), boreMat = m.boreSteel.clone();
  boreMat.name = 'bore'; boreMat.clipShadows = true; clipMats.push(boreMat);
  const cradleMat = PB.clone(), cylMat = m.steel.clone();
  const MW = { ...m, wheel: m.wheel75, bronze: m.steel };   // wheels and handwheels in French paint, steel naves

  const gun = {};
  const root = new THREE.Group(); root.name = 'gun';
  const jump = new THREE.Group(); jump.position.set(0, 0, SPADE_Z); root.add(jump);
  // traverse: everything turns about the spade...
  const trav = new THREE.Group(); jump.add(trav);
  const body = new THREE.Group(); body.position.set(0, 0, -SPADE_Z); trav.add(body);
  // ...while the axle and wheels slide back along the axle the other way, so they keep their place
  const axleG = new THREE.Group(); body.add(axleG);

  // ---- axle, wheels, seats, abatage ----
  mesh(cylX(0.042, 1.81), m.steel, axleG, [0, WHEEL_R, 0]);                       // axle 1.81 m (FS-75)
  for (let i = 0; i < 26; i++) mesh(new THREE.TorusGeometry(0.043, 0.004, 4, 16).rotateY(Math.PI / 2), m.darkSteel, axleG, [-0.33 + i * 0.026, WHEEL_R, 0]);   // the traversing thread
  const wheels = [];
  for (const s of [-1, 1]) {
    const w = buildWheel(MW, WHEEL_R); w.position.set(s * TRACK / 2, WHEEL_R, 0);
    if (s < 0) w.scale.x = -1;
    axleG.add(w); wheels.push(w);
    // axle seat: pointeur left, tireur right (HOA-1920 p. 86)
    // on an arm back from the axle, so the layer sits with the handwheels before his knees and stoops to
    // the sight (place ASSUMED from photographs)
    const seat = new THREE.Group(); seat.position.set(s * 0.5, WHEEL_R - 0.04, SEAT_Z); axleG.add(seat);
    const seatArm = mesh(new THREE.BoxGeometry(0.05, 0.04, 1), PB, axleG); placeBetween(seatArm, V(s * 0.5, WHEEL_R - 0.02, 0.02), V(s * 0.5, WHEEL_R - 0.04, SEAT_Z - 0.02)); seatArm.scale.z = SEAT_Z - 0.04;
    mesh(new THREE.BoxGeometry(0.05, 0.1, 0.05), PB, seat, [0, 0.03, 0]);
    mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.03, 20), m.darkSteel, seat, [0, 0.09, 0.02]);
    // brake shoe under the wheel (abatage), on the ground with its little spade, hung from the axle by an arm
    const shoe = new THREE.Group(); shoe.position.set(s * TRACK / 2, 0, 0); axleG.add(shoe);
    const arc = new THREE.CylinderGeometry(WHEEL_R + 0.03, WHEEL_R + 0.03, 0.11, 24, 1, true, Math.PI * 1.42, Math.PI * 0.24).rotateZ(Math.PI / 2);
    mesh(arc, m.darkSteel, shoe, [0, WHEEL_R, 0]);
    mesh(new THREE.BoxGeometry(0.13, 0.012, 0.42), m.darkSteel, shoe, [0, 0.01, 0.05]);
    mesh(new THREE.BoxGeometry(0.16, 0.14, 0.012), m.darkSteel, shoe, [0, -0.05, 0.25]);           // its spade, in the ground
    const arm = mesh(new THREE.BoxGeometry(0.03, 0.03, 1), PB, axleG);
    placeBetween(arm, V(s * (TRACK / 2 - 0.1), 0.04, 0.22), V(s * (TRACK / 2 - 0.12), WHEEL_R, 0.06)); arm.scale.z = V(0, 0.04, 0.22).distanceTo(V(0, WHEEL_R, 0.06));
  }

  // ---- trail: one box girder from the axle to the spade, low enough behind for the breech to recoil
  // over it up to about 19° (HOA-1920 p. 90) ----
  const trailPts = [[0.05, 0.56, 0.30], [1.2, 0.24, 0.22], [SPADE_Z - 0.05, 0.12, 0.17]];
  for (let i = 0; i < 2; i++) {
    const [z0, y0, w0] = trailPts[i], [z1, y1, w1] = trailPts[i + 1];
    const seg = mesh(taperBox(1, w0, 0.16, w1, 0.12), P, body);
    placeBetween(seg, V(0, y0 - 0.08, z0), V(0, y1 - 0.06, z1)); seg.scale.z = Math.hypot(z1 - z0, y1 - y0);
  }
  mesh(new THREE.BoxGeometry(0.5, 0.3, 0.02), PB, body, [0, -0.05, SPADE_Z + 0.02], [0.35, 0, 0]);   // the spade (ASSUMED size)
  mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), P, body, [0, 0.14, SPADE_Z - 0.05]);
  const handspike = mesh(cylZ(0.018, 0.4), m.steel, body); placeBetween(handspike, V(0, 0.2, SPADE_Z - 0.38), V(0, 0.3, SPADE_Z));
  // the trail head: two cheeks carrying the trunnion bearings
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.016, 0.42, 0.62), P, body, [s * 0.16, 0.75, 0.12]);
    mesh(cylX(0.05, 0.05), PB, body, [s * 0.165, TRUN_Y, TRUN_Z]);
  }

  // ---- shield and apron (shape ASSUMED from photographs; a hinged top shield, up in action) ----
  const shield = new THREE.Group(); shield.position.set(0, 0, -0.2); body.add(shield);
  const win = [[-0.33, 1.0], [-0.175, 1.0], [-0.175, 1.12], [-0.33, 1.12]];   // the sighting window, on the collimator's line (size ASSUMED)
  const slot = [[-0.15, 0.78], [0.15, 0.78], [0.15, 1.24], [-0.15, 1.24]];
  shieldPanel(shield, PL, [[-0.74, 0.46], [0.74, 0.46], [0.74, 1.3], [-0.74, 1.3]], [win, slot]);
  shieldPanel(shield, PL, [[-0.74, 0], [0.74, 0], [0.74, 0.24], [-0.74, 0.24]], [], [0, 1.31, 0.01], [-0.06, 0, 0]);   // top shield
  shieldPanel(shield, PL, [[-0.7, 0.14], [0.7, 0.14], [0.7, 0.45], [-0.7, 0.45]], [], [0, 0, -0.03]);                  // apron
  const rv = [];
  for (let i = 0; i <= 16; i++) rv.push({ p: V(-0.72 + i * 0.09, 0.48, -0.003), n: V(0, 0, -1) }, { p: V(-0.72 + i * 0.09, 1.28, -0.003), n: V(0, 0, -1) });
  rivets(shield, PB, rv, 0.008);
  for (const s of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(0.025, 0.025, 1), PB, shield); placeBetween(st, V(s * 0.55, 0.95, 0.02), V(s * 0.17, 0.8, 0.3)); st.scale.z = 0.45; }

  // ---- the rocker, on the trunnions: it carries the sight and is tilted by the angle of site ----
  const rbar = new THREE.Group(); rbar.position.set(0, TRUN_Y, TRUN_Z); body.add(rbar);
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.014, 0.3, 0.16), PB, rbar, [s * 0.135, -0.12, 0.02]);
    mesh(cylX(0.035, 0.04), m.steel, rbar, [s * 0.135, 0, 0]);
  }
  mesh(new THREE.BoxGeometry(0.28, 0.03, 0.14), PB, rbar, [0, -0.27, 0.06]);
  // the collimator (no telescope), on the left at the trunnions, on its column with the deflection
  // plate and drum, and the angle-of-site level (HOA-1920 p. 93; GONDRY-1918 p. 44)
  const sight = new THREE.Group(); sight.position.set(-0.24, 0.05, 0.05); rbar.add(sight);
  mesh(new THREE.BoxGeometry(0.1, 0.03, 0.05), PB, rbar, [-0.19, 0.0, 0.05]);
  mesh(cylX(0.022, 0.06), m.steel, sight, [0, 0, 0], [0, 0, Math.PI / 2]);                          // column
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 28), m.brass, sight, [0, 0.04, 0]);             // plateau
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 24).rotateZ(Math.PI / 2), m.brass, sight, [-0.05, 0.04, 0]);   // tambour
  mesh(cylZ(0.018, 0.11, 20), m.darkSteel, sight, [0, 0.075, 0]);
  mesh(new THREE.BoxGeometry(0.03, 0.012, 0.05), m.brass, sight, [0.03, 0.05, 0]);                   // level
  gun.sightEye = new THREE.Object3D(); gun.sightEye.position.set(0, 0.075, 0.07); sight.add(gun.sightEye);
  // the pointeur's angle-of-site handwheel and the traversing handwheel, both on the left
  const elevWheel = buildHandwheel(MW, 0.1); elevWheel.position.set(-0.3, 0.72, 0.42); body.add(elevWheel);
  const travWheel = buildHandwheel(MW, 0.09); travWheel.position.set(-0.3, 0.58, 0.3); body.add(travWheel);
  mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), PB, body, [-0.22, 0.72, 0.42]);
  mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), PB, body, [-0.22, 0.58, 0.3]);
  // the tireur's range handwheel and drum, on the right
  const rangeWheel = buildHandwheel(MW, 0.1); rangeWheel.position.set(0.3, 0.74, 0.42); body.add(rangeWheel);
  mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), PB, body, [0.22, 0.74, 0.42]);
  const rangeDrum = new THREE.Mesh(cylX(0.055, 0.05, 48), [new THREE.MeshStandardMaterial({ map: drumTexture(), metalness: 0.6, roughness: 0.4 }), m.brass, m.brass]);
  rangeDrum.position.set(0.25, 0.86, 0.36); body.add(rangeDrum);

  // ---- the cradle, on the trunnions; it carries the recoil system ----
  const elev = new THREE.Group(); elev.position.set(0, TRUN_Y, TRUN_Z); body.add(elev);
  // in battery the gun lies on the cradle's top by its jacket (KELLY-1920 ch. VI): the top at the jacket's
  // underside, stepped down behind the jacket for the locking and breech hoops (CR_ZS)
  const CR_ZS = 0.29, CR_TOP = BY - 0.084;
  const cradleAt = (top, z0, z1) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.11, top); sh.lineTo(0.11, top); sh.lineTo(0.11, -0.25);
    sh.absarc(0, -0.25, 0.11, 0, -Math.PI, true); sh.lineTo(-0.11, top);
    return mesh(new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 16 }), cradleMat, elev, [0, 0, z0]);
  };
  const cradle = cradleAt(CR_TOP, CR_Z0, CR_ZS), cradleRear = cradleAt(BY - 0.116, CR_ZS, CR_Z1);
  mesh(cylZ(0.12, 0.05), PB, elev, [0, -0.25, CR_Z0 - 0.025]);                                       // front cap of the cylinders
  // the lower slides on the cradle's top, for the jacket rollers (just clear of them in battery: they come on
  // to the slides as the gun starts back, KELLY-1920); the upper slides on two cheeks at the front, which
  // the muzzle rollers run under late in the recoil
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.03, 0.02, CR_ZS - CR_Z0), m.steel, elev, [s * 0.095, CR_TOP + 0.01, (CR_Z0 + CR_ZS) / 2]);   // lower slides
    mesh(new THREE.BoxGeometry(0.03, 0.025, 0.5), m.steel, elev, [s * 0.095, BY - 0.007 + 0.0125, CR_Z0 + 0.25]);           // upper slides
    mesh(new THREE.BoxGeometry(0.02, 0.13, 0.5), PB, elev, [s * 0.115, CR_TOP + 0.065, CR_Z0 + 0.25]);
    mesh(cylX(0.04, 0.05), m.steel, elev, [s * 0.13, 0, 0]);                                         // trunnions
  }
  // the telescopic range screw, from the rocker's foot up to the cradle (updated each frame)
  const screw = mesh(cylZ(0.022, 1, 12), m.steel, body);
  const SCREW_BASE = V(0, -0.27, 0.06), SCREW_TOP = V(0, -0.33, 0.3);   // on the rocker's foot; under the cradle
  // the cylinders, seen in the cutaway: recoil (upper) and recuperator (lower), the floating diaphragm
  const internals = new THREE.Group(); internals.visible = false; elev.add(internals);
  mesh(cylZ(0.04, CR_Z1 - CR_Z0 - 0.06, 20), cylMat, internals, [0, -0.15, (CR_Z0 + CR_Z1) / 2]);
  const oil = new THREE.MeshStandardMaterial({ color: 0x6b4a1c, roughness: 0.3, transparent: true, opacity: 0.55 });
  const air = new THREE.MeshStandardMaterial({ color: 0xb9d4e0, roughness: 0.2, transparent: true, opacity: 0.35 });
  const oilCol = mesh(cylZ(0.058, 1, 20), oil, internals), airCol = mesh(cylZ(0.058, 1, 20), air, internals);
  const diaphragm = mesh(cylZ(0.06, 0.04, 24), m.brass, internals);

  // ---- the recoiling parts ----
  const recoil = new THREE.Group(); elev.add(recoil);
  const gunG = new THREE.Group(); gunG.position.set(0, BY, 0); recoil.add(gunG);
  // tube and muzzle hoop, bronze jacket, locking hoop, breech hoop
  mesh(latheZ([[0.0455, BF], [0.06, BF], [0.064, -0.75], [0.058, MUZZLE_Z + 0.13], [0.072, MUZZLE_Z + 0.12], [0.072, MUZZLE_Z], [0.0375, MUZZLE_Z]], 40), barrelMat, gunG);
  mesh(latheZ([[0.06, 0.3], [0.082, 0.3], [0.084, 0.0], [0.08, -0.75], [0.06, -0.75]], 40), bronzeMat, gunG);
  mesh(latheZ([[0.06, 0.42], [0.092, 0.42], [0.092, 0.3], [0.06, 0.3]], 40), barrelMat, gunG);
  mesh(latheZ([[0.06, BREECH_Z], [0.108, BREECH_Z], [0.11, 0.42], [0.06, 0.42]], 40), barrelMat, gunG);
  // the housing of the block, bulging below the hoop: open at the back, where the block's own face is the
  // breech face, a ring of the hoop round it
  mesh(new THREE.CylinderGeometry(BLOCK_R + 0.012, BLOCK_R + 0.012, BLOCK_L, 36, 1, true).rotateX(Math.PI / 2), barrelMat, gunG, [0, BLOCK_DY, BF + BLOCK_L / 2]);
  const capS = new THREE.Shape(); capS.absarc(0, 0, BLOCK_R + 0.012, 0, Math.PI * 2, false);
  const capH = new THREE.Path(); capH.absarc(0, -BLOCK_DY, 0.0455, 0, Math.PI * 2, true); capS.holes.push(capH);   // (the chamber's mouth)
  mesh(new THREE.ShapeGeometry(capS, 36), barrelMat, gunG, [0, BLOCK_DY, BF - 0.001], [0, Math.PI, 0]);
  mesh(new THREE.RingGeometry(BLOCK_R + 0.001, BLOCK_R + 0.012, 36), barrelMat, gunG, [0, BLOCK_DY, BREECH_Z + 0.001]);
  mesh(new THREE.BoxGeometry(0.05, 0.17, 0.12), barrelMat, gunG, [0, -0.185, 0.55]);                         // recoil lug under the breech hoop, down to the piston rod (KELLY-1920)
  for (const [z, r] of [[0.2, 0.084], [-0.4, 0.082], [MUZZLE_Z + 0.06, 0.072]]) for (const s of [-1, 1]) mesh(cylX(0.028, 0.03, 16), m.steel, gunG, [s * (r + 0.015), -0.035, z]);   // the rollers
  mesh(new THREE.BoxGeometry(0.012, 0.03, 0.02), m.steel, gunG, [0, 0.09, 0.25]);                            // front sight on the jacket
  // the chamber: the case's rim, its body and mouth, then the forcing cone into the rifling (facing inwards)
  mesh(latheZ([[0.0375, BF - CH_L], [0.039, BF - CH_L + 0.02], [0.039, BF - 0.335], [0.042, BF - 0.31], [0.042, BF - 0.008], [0.0455, BF - 0.007], [0.0455, BF]], 40), C(m.boreSteel), gunG, null, null, { cast: false });
  const bore = buildBore({ ...m, boreSteel: boreMat }, { length: BF - CH_L - MUZZLE_Z, radius: 0.0375, depth: 0.0011, grooves: 24, turns: 2.23 / (25.6 * 0.075) });
  bore.position.z = BF - CH_L; gunG.add(bore);
  // the piston rod, fixed to the lug, and its piston in the upper cylinder
  const LUG_Z = 0.55, CYL_FRONT = CR_Z0 + 0.04, LOW_REAR = CR_Z1 - 0.04, PISTON_Z = CYL_FRONT + 0.08;
  const rod = mesh(cylZ(0.012, LUG_Z - PISTON_Z, 10), m.steel, recoil, [0, -0.15, (LUG_Z + PISTON_Z) / 2]);   // (drawn out of the cradle's rear in recoil)
  const piston = mesh(cylZ(0.036, 0.05, 20), m.brass, recoil, [0, -0.15, PISTON_Z]); piston.visible = false;
  // the breech block: turned by its handle; the round passes through its hole when open
  const block = new THREE.Group(); block.position.set(0, BLOCK_DY, BF); gunG.add(block);
  const bs = new THREE.Shape(); bs.absarc(0, 0, BLOCK_R, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); const ha = Math.PI / 2 - OPEN_ANGLE;
  hole.absarc(Math.cos(ha) * -BLOCK_DY, Math.sin(ha) * -BLOCK_DY, 0.046, 0, Math.PI * 2, true); bs.holes.push(hole);
  mesh(new THREE.ExtrudeGeometry(bs, { depth: BLOCK_L, bevelEnabled: false, curveSegments: 32 }), blockMat, block);
  const handle = new THREE.Group(); handle.position.z = 0.17; block.add(handle);
  mesh(new THREE.BoxGeometry(0.2, 0.03, 0.02), PB, handle, [0.1, 0, 0]);
  mesh(cylZ(0.016, 0.08, 12), m.darkSteel, handle, [0.2, 0, 0.03]);
  const HANDLE0 = THREE.MathUtils.degToRad(-20);
  // the hammer, on the right of the breech, drawn back and let fly by the lanyard (KELLY-1920)
  const hammer = new THREE.Group(); hammer.position.set(0.1, -0.02, BREECH_Z - 0.02); gunG.add(hammer);
  mesh(new THREE.BoxGeometry(0.02, 0.09, 0.03), m.darkSteel, hammer, [0, 0.04, 0]);
  const chamber = new THREE.Object3D(); chamber.position.set(0, BY, CHAMBER_Z); recoil.add(chamber);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, BY, MUZZLE_Z - 0.02); recoil.add(muzzle);
  const breechFace = new THREE.Object3D(); breechFace.position.set(0, BY, BREECH_Z); recoil.add(breechFace);
  gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, 0, BREECH_Z + 0.07); gunG.add(gun.boreEye);   // (in front of the swung handle)
  gun.boreAim = new THREE.Object3D(); gun.boreAim.position.set(0, 0, MUZZLE_Z); gunG.add(gun.boreAim);   // (on the bore's axis)

  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  gun.anchors = {
    barrel: anchor(gunG, 0, -0.08, -1.4), jacket: anchor(gunG, 0, 0.1, -0.2),
    breech: anchor(gunG, 0.12, 0.1, 0.6), lever: anchor(handle, 0.2, 0.03, 0.03),
    cradle: anchor(elev, 0, -0.3, -0.6), shield: anchor(shield, 0.45, 1.2, -0.02),
    sight: anchor(sight, 0, 0.12, 0), rbar: anchor(rbar, -0.14, -0.2, 0.05),
    rangeDrum: anchor(body, 0.25, 0.94, 0.36), elevWheel: anchor(elevWheel, -0.02, 0.1, 0), travWheel: anchor(travWheel, -0.02, 0.09, 0),
    elevScrew: anchor(body, 0.04, 0.7, 0.3), trail: anchor(body, 0, 0.35, 1.6), spade: anchor(body, 0, 0.2, SPADE_Z),
    wheel: anchor(wheels[1], 0.1, 0.7, 0), abatage: anchor(axleG, TRACK / 2, 0.15, 0.2), seat: anchor(axleG, -0.5, WHEEL_R + 0.1, SEAT_Z),
  };
  gun.cutAnchors = {
    block: anchor(block, 0, 0.1, 0.08), buffer: anchor(elev, 0, -0.15, -0.5),
    recuperator: anchor(elev, 0, -0.3, -0.9), firingPin: anchor(hammer, 0, 0.08, 0),
  };

  Object.assign(gun, {
    root, jump, body, trav, elev, recoil, shield, wheels, rbar, chamber, muzzle, breechFace, cradleMat, internals,
    lever: handle, carrier: block, firingLever: hammer, elevWheel, travWheel, rangeWheel, rangeDrum,
    qeDeg: 3, qeTarget: 3, aosDeg: 0, aosTarget: 0, elevDeg: 3, travDeg: 0, travTarget: 0,
    yardsForQE: (qe) => qe * 700, recoilPos: 0, breechT: 0, jumpAngle: 0, leverPull: 0, strikerT: 0, cutPlane, cutaway: false,
  });
  gun.cradleParts = [cradle, cradleRear];
  gun.setCutaway = (on) => {
    gun.cutaway = on; shield.visible = !on;
    cradleMat.transparent = on; cradleMat.opacity = on ? 0.18 : 1; cradleMat.depthWrite = !on; cradleMat.needsUpdate = true;
    internals.visible = piston.visible = on; cradle.castShadow = cradleRear.castShadow = !on;
    for (const mt of clipMats) { mt.clippingPlanes = on ? [cutPlane] : null; mt.needsUpdate = true; }
  };

  const ELEV_RATE = 2.2, TRAV_RATE = 1.0, D2R = Math.PI / 180;
  const _a = V(), _b = V(), _cp = V(), _cn = V();
  gun.update = (dt) => {
    const step = (k, rate) => { const d = THREE.MathUtils.clamp(gun[k + 'Target'] - gun[k + 'Deg'], -rate * dt, rate * dt); gun[k + 'Deg'] += d; return Math.abs(d) > 1e-5; };
    gun.laying = [step('qe', ELEV_RATE), step('aos', ELEV_RATE), step('trav', TRAV_RATE)].some(Boolean);
    gun.elevDeg = THREE.MathUtils.clamp(gun.qeDeg + gun.aosDeg, -11, 18);
    elev.rotation.x = gun.elevDeg * D2R;
    rbar.rotation.x = gun.aosDeg * D2R;
    // traverse: the trail turns about the spade; the axle slides along itself to keep the wheels in place,
    // one rolling forward and the other back
    const th = -gun.travDeg * D2R;
    trav.rotation.y = th;
    axleG.position.x = SPADE_Z * Math.tan(th);
    wheels[0].rotation.x = -(TRACK / 2) * th / WHEEL_R + (gun.roll ? gun.roll[0] : 0); wheels[1].rotation.x = (TRACK / 2) * th / WHEEL_R + (gun.roll ? gun.roll[1] : 0);
    elevWheel.rotation.x = -gun.aosDeg * D2R * 38; rangeWheel.rotation.x = (gun.elevDeg - gun.aosDeg) * D2R * 38;
    travWheel.rotation.x = gun.travDeg * D2R * 120;
    rangeDrum.rotation.x = (fromRange(gun.yardsForQE(gun.qeDeg)) / 6000) * Math.PI * 2;   // (in metres, whatever the army's unit)
    elev.updateMatrix(); rbar.updateMatrix();
    _a.copy(SCREW_BASE).applyMatrix4(rbar.matrix); _b.copy(SCREW_TOP).applyMatrix4(elev.matrix);
    placeBetween(screw, _a, _b); screw.scale.z = _a.distanceTo(_b);
    // recoil: the gun back on its rollers, drawing the piston back through the upper cylinder; the oil it
    // drives drives the diaphragm forward and compresses the air in front of it
    const r = gun.recoilPos;
    recoil.position.z = r;
    const dz = CR_Z0 + 0.5 - r * 0.3;                       // the diaphragm (its travel ASSUMED)
    diaphragm.position.set(0, -0.25, dz);
    airCol.position.set(0, -0.25, (CYL_FRONT + dz) / 2); airCol.scale.z = dz - CYL_FRONT;
    oilCol.position.set(0, -0.25, (dz + LOW_REAR) / 2); oilCol.scale.z = LOW_REAR - dz;
    // the breech: the handle up and over to the left, the block turning with it through 156°
    const t = THREE.MathUtils.smoothstep(gun.breechT, 0, 1);
    block.rotation.z = OPEN_ANGLE * t; handle.rotation.z = HANDLE0;
    hammer.rotation.x = 0.6 * gun.leverPull * (1 - gun.strikerT);
    if (gun.cutaway) {
      recoil.updateWorldMatrix(true, false);
      _cp.set(0, BY, 0).applyMatrix4(recoil.matrixWorld); _cn.set(0, -1, 0).transformDirection(recoil.matrixWorld);
      cutPlane.setFromNormalAndCoplanarPoint(_cn, _cp);
    }
    jump.rotation.x = gun.jumpAngle;
  };
  gun.update(0);
  gun.wheelR = WHEEL_R; gun.rollOwn = true;
  bakeGun(gun, [screw, rod, piston, diaphragm, oilCol, airCol, internals, rangeDrum, shield, ...wheels]);
  return gun;
}

// A fixed round, 75 × 350 mm rimmed brass case (FS-75; the shells' shapes ASSUMED from photographs): the
// obus à balles mle 1897 with its double-effect fuze 22/31, or the obus explosif mle 1900 with its
// percussion fuze 24/31. Base of the case at z = 0, nose to −z; the shell's base 0.32 m forward.
export function buildRound75(m, kind = 'shrapnel') {
  const g = new THREE.Group(), caseG = new THREE.Group(), shell = new THREE.Group(), fuze = new THREE.Group();
  g.add(caseG, shell); shell.add(fuze);
  mesh(latheZ([[0, 0], [0.045, 0], [0.045, -0.006], [0.0415, -0.008], [0.0415, -0.3], [0.0385, -0.33], [0.0385, -0.35], [0.036, -0.35]], 36), m.brass, caseG);
  mesh(cylZ(0.008, 0.004, 16), m.copper, caseG, [0, 0, 0.001]);
  const body = mesh(latheZ([[0, -0.32], [0.037, -0.32], [0.0375, -0.335], [0.0375, -0.5], [0.033, -0.54], [0.024, -0.565], [0, -0.565]], 36), kind === 'he' ? m.shellHE : m.shellBody, shell);
  mesh(cylZ(0.0386, 0.012, 36), m.copper, shell, [0, 0, -0.345]);   // driving band
  mesh(latheZ([[0, -0.56], [0.024, -0.56], [0.022, -0.585], [0.013, -0.61], [0, -0.615]], 28), m.brass, fuze);
  const ring = mesh(latheZ([[0.0238, -0.566], [0.0252, -0.572], [0.0236, -0.578]], 28), m.brassDark || m.brass, fuze);
  // the obus spécial n° 5 (phosgene): the H.E. shell's body painted green, one white band, the same
  // percussion fuze (docs/fr75-notes.md, "Gas shell"; the band's place ASSUMED)
  const band = mesh(cylZ(0.0378, 0.012, 36), m.whiteBand || m.shellBody, shell, [0, 0, -0.45]);
  g.userData = { caseG, shell, fuze, ring, kind };
  g.userData.setKind = (k) => { g.userData.kind = k; body.material = k === 'he' ? m.shellHE : k === 'gas' ? (m.shellGasFr || m.shellHE) : m.shellBody; band.visible = k === 'gas'; };
  g.userData.setKind(kind);
  return g;
}

// The caisson tipped up on the gun's left as a shield, as the French drill had it (docs/fr75-drill.md, point 4:
// ENG-1915 pp. 9–12; GONDRY-1918 pp. 46, 48; MUSEE-75): unhooked from its limber and turned up on its axle,
// the armoured floor of its body towards the enemy, the doors at its back swung open, its 72 rounds lying flat
// in two compartments, bases to the men behind it; the débouchoir on the partition between them. Its wheels
// as the gun's. The body's size, the rounds' rows and the doors' swing ASSUMED from photographs.
export function buildCaisson75(m) {
  frenchPaint(m);
  const g = new THREE.Group(), P = m.paint75, PL = m.plate75, MW = { ...m, wheel: m.wheel75, bronze: m.steel };
  const W = 1.0, BH = 1.42, D = 0.6, Y0 = 0.06, T = 0.012, inner = new THREE.MeshStandardMaterial({ color: 0x3a3d3c, roughness: 0.9 });
  for (const s of [-1, 1]) { const w = buildWheel(MW, WHEEL_R); w.position.set(s * TRACK / 2, WHEEL_R, 0.05); if (s < 0) w.scale.x = -1; g.add(w); }
  mesh(cylX(0.04, TRACK + 0.08), m.steel, g, [0, WHEEL_R, 0.05]);                                  // the axle
  mesh(new THREE.BoxGeometry(W + 0.08, BH + 0.06, T * 2), PL, g, [0, Y0 + BH / 2, -D / 2]);          // the armoured floor, now its front
  rivets(g, PL, Array.from({ length: 28 }, (_, i) => { const k = i % 14, s = i < 14 ? 1 : -1; return { p: new THREE.Vector3(s * (W / 2 + 0.02), Y0 + 0.06 + k * (BH - 0.12) / 13, -D / 2 - T), n: new THREE.Vector3(0, 0, -1) }; }));
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(T, BH, D), P, g, [s * (W / 2 - T / 2), Y0 + BH / 2, 0]);   // the sides
  for (const y of [Y0 + T / 2, Y0 + BH - T / 2]) mesh(new THREE.BoxGeometry(W, T, D), P, g, [0, y, 0]);          // its ends
  mesh(new THREE.BoxGeometry(W - 2 * T, BH - 2 * T, T), inner, g, [0, Y0 + BH / 2, -D / 2 + T]);                 // inside, dark
  mesh(new THREE.BoxGeometry(0.07, BH - 2 * T, D - T), P, g, [0, Y0 + BH / 2, 0.005]);                           // the partition
  // the rounds, in rows on their shelves, bases out; a few gone from the top rows of the left one
  const shelf = new THREE.BoxGeometry(0.44, 0.008, D - 0.04), rows = 9, cols = 4, pitch = (BH - 0.14) / rows;
  const base = new THREE.CylinderGeometry(0.044, 0.044, 0.05, 14).rotateX(Math.PI / 2), pts = [];
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) {
    const y = Y0 + 0.07 + r * pitch;
    mesh(shelf, inner, g, [s * 0.255, y, 0], null, { cast: false });
    for (let c = 0; c < cols; c++) if (!(s < 0 && r >= rows - 2 && c < 3)) pts.push([s * (0.085 + c * 0.1), y + 0.05, D / 2 - 0.06]);
  }
  const im = new THREE.InstancedMesh(base, m.brass, pts.length), M4 = new THREE.Matrix4();
  pts.forEach((p, i) => im.setMatrixAt(i, M4.makeTranslation(p[0], p[1], p[2])));
  g.add(im);
  // the doors, hinged at the back of the sides and swung out past square to the sides
  for (const s of [-1, 1]) {
    const d = new THREE.Group(); d.position.set(s * W / 2, Y0 + BH / 2, D / 2); d.rotation.y = s * 1.7; g.add(d);
    mesh(new THREE.BoxGeometry(W / 2, BH - 0.02, T), P, d, [-s * W / 4, 0, T / 2]);
    for (const y of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(0.06, 0.03, 0.02), m.darkSteel, d, [0, y, 0.01]);
  }
  // the débouchoir on the partition: its dial and cup on top, its lever (ENG-1915 pp. 10–11)
  const db = new THREE.Group(); db.position.set(0, Y0 + 0.95, D / 2 + 0.07); g.add(db);
  mesh(new THREE.BoxGeometry(0.13, 0.16, 0.12), m.darkSteel, db);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24), m.brass, db, [0, 0.09, 0]);
  mesh(cylZ(0.03, 0.05, 16), m.steel, db, [0, 0.02, 0.08]);
  mesh(new THREE.BoxGeometry(0.02, 0.02, 0.24), m.steel, db, [0.075, 0.05, 0.08], [0.35, 0, 0]);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
  return g;
}

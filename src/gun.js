// QF 18-pounder Mk II on Carriage, Field, Mk I — built from primitives at roughly true scale (metres).
// The gun points along -Z. +X is the right-hand side when standing behind the breech.
//
// Hierarchy
//   root
//    └ jump (pivots about the spade so the wheels can kick up on firing)
//       └ body: axle, wheels, pole trail, spade, traversing screw
//          └ trav (rotates about the axle centre for deflection): saddle, shield, sight, handwheels
//             └ elev (rotates about the trunnions): cradle, with the spring case ABOVE the barrel
//                └ recoil (slides back in guides beneath the cradle): barrel, breech ring, breech
//                  mechanism, and the buffer cylinder hung from a lug on top of the breech ring
//
// Layout follows the Mk I carriage drawing ("Carriage, Field, Q.F. 18 Pr Mark I, sectional elevation
// of hydraulic buffer and spring case") and wartime photographs: the bore is level with the trunnions,
// the rope-wound spring case lies above the barrel and stops well short of the muzzle, and the breech
// overhangs the axle by about 3 ft.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { opticMaterials, buildTelescope, buildDialSight, buildForesight, buildBacksight, buildBore } from './optics.js';
import { bakeGun } from './bake.js';

export const AXLE_Y = 0.71;          // wheel radius 4 ft 8 in / 2
export const TRUNNION = new THREE.Vector3(0, 1.03, 0.05);   // bore 1.03 m up (Mk I carriage rear elevation, 1/12)
export const BY = 0.0;                // bore axis height above the trunnions: level with them
const GZ = 0.15;                      // the barrel group sits this far back in the recoiling parts
const MUZZLE_Z = -1.95;               // in the barrel group's frame (2.46 m barrel, 8 ft 1 in)
export const CHAMBER_Z = 0.36 + GZ;   // base of the cartridge when rammed home (recoil frame)
// Scaled from the ¼-scale buffer-and-spring-case drawing, with its scale set by the breech ring's
// diameter (0.23 m) read from the dimensioned 1/12 rear elevation: the spring case is about 1.4 m long,
// its axis about 0.18 m above the bore (the two drawings give 0.16–0.20), its rear end just ahead of the
// lug on the breech ring; the breech face is 0.67 m behind the trunnions.
const SC_Y = 0.18, SC_R = 0.085;      // spring case: axis above the bore, radius
const SC_Z0 = -0.94, SC_Z1 = 0.47;    // spring case: front cap and rear end (elevating frame)
export const RECOIL_LENGTH = 1.04;    // 41 inches
export const SPADE_Z = 3.12;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function mesh(geo, mat, parent, pos, rot, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  if (parent) parent.add(m);
  return m;
}

// Lathe along the Z axis. pts: [[radius, z], ...] ordered from +Z towards -Z.
export function latheZ(pts, segs = 48) {
  const v = pts.map(([r, z]) => new THREE.Vector2(r, -z));
  const g = new THREE.LatheGeometry(v, segs);
  g.rotateX(-Math.PI / 2);
  return g;
}
// Ring around the X axis (for wheels): rectangle profile r0..r1, half-width hw
export function ringX(r0, r1, hw, segs = 72) {
  const g = new THREE.LatheGeometry([
    new THREE.Vector2(r0, -hw), new THREE.Vector2(r1, -hw), new THREE.Vector2(r1, hw),
    new THREE.Vector2(r0, hw), new THREE.Vector2(r0, -hw)], segs);
  g.rotateZ(Math.PI / 2);
  return g;
}
export function cylX(r, len, segs = 24) { return new THREE.CylinderGeometry(r, r, len, segs).rotateZ(Math.PI / 2); }
export function cylZ(r, len, segs = 24, r2) { return new THREE.CylinderGeometry(r2 ?? r, r, len, segs).rotateX(Math.PI / 2); }

// Box tapered along its length (Z), from (w0,h0) at -len/2 to (w1,h1) at +len/2
export function taperBox(len, w0, h0, w1, h1) {
  const g = new THREE.BoxGeometry(1, 1, len, 1, 1, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / len + 0.5;
    p.setX(i, p.getX(i) * (w0 + (w1 - w0) * t));
    p.setY(i, p.getY(i) * (h0 + (h1 - h0) * t));
  }
  g.computeVertexNormals();
  return g;
}

export function placeBetween(obj, a, b) {
  obj.position.copy(a).add(b).multiplyScalar(0.5);
  obj.lookAt(b.x, b.y, b.z);
  // lookAt points +Z at target from the object's parent frame; we want local +Z along a->b
  const dir = b.clone().sub(a).normalize();
  obj.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
}

export function rivets(parent, mat, pts, r = 0.009) {
  const geo = new THREE.SphereGeometry(r, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, mat, pts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  pts.forEach((p, i) => {
    q.setFromUnitVectors(V(0, 0, 1), p.n || V(0, 0, 1));
    m4.compose(p.p, q, V(1, 1, 1));
    im.setMatrixAt(i, m4);
  });
  im.castShadow = true; im.receiveShadow = true;
  parent.add(im);
  return im;
}

// ---------------- Shield plates ----------------
// A flat steel panel: an outline in the panel's own (x across, y up) plane with optional holes, extruded
// 7 mm towards the rear and placed by a group, which is returned so fittings can go on in panel space.
export function shieldPanel(parent, mat, outline, holes = [], pos = [0, 0, 0], rot = [0, 0, 0]) {
  const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
  const s = new THREE.Shape(v2(outline));
  for (const h of holes) s.holes.push(new THREE.Path(v2(h)));
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(g);
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: false, curveSegments: 8 }), mat, g);
  return g;
}
// A flat plate between four corner points (they must lie in one plane), for panels meeting at compound
// angles; drawn double-sided.
export function quadPlate(parent, mat, pts) {
  const g = new THREE.BufferGeometry();
  const p = pts.flatMap((v) => [v.x, v.y, v.z]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return mesh(g, mat, parent);
}
// Rectangle with a semicircular top, as a list of points (for arched openings).
export function archPoints(halfW, y0, yTop, n = 18) {
  const yc = yTop - halfW, pts = [[-halfW, y0]];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; pts.push([Math.cos(a) * halfW, yc + Math.sin(a) * halfW]); }
  pts.push([halfW, y0]);
  return pts;
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ---------------- Wheel ----------------
export function buildWheel(m, R = 0.71) {
  const w = new THREE.Group();
  mesh(ringX(R - 0.042, R, 0.04, 96), m.tyre, w);                       // steel tyre
  mesh(ringX(R - 0.11, R - 0.042, 0.036, 96), m.wheel, w);              // wooden felloe
  // felloe joints (dowel plates)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    const b = mesh(new THREE.BoxGeometry(0.075, 0.018, 0.03), m.steel, w);
    b.position.set(0, Math.cos(a) * (R - 0.075), Math.sin(a) * (R - 0.075));
    b.rotation.x = a;
  }
  // 12 spokes, slightly dished
  const spokeLen = R - 0.11 - 0.09 + 0.02;
  const spokeGeo = new THREE.CylinderGeometry(0.017, 0.026, spokeLen, 10);
  spokeGeo.scale(0.75, 1, 1);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const s = mesh(spokeGeo, m.wheel, w);
    const mid = 0.09 + spokeLen / 2;
    s.position.set(-0.018, Math.cos(a) * mid, Math.sin(a) * mid);
    s.rotation.set(a, 0, 0.06);
  }
  // nave (hub) and axle cap
  mesh(latheZ([[0.0, 0.16], [0.05, 0.16], [0.07, 0.14], [0.10, 0.11], [0.105, 0.05], [0.112, 0.0], [0.105, -0.05], [0.08, -0.12], [0.0, -0.12]], 32)
    .rotateY(Math.PI / 2), m.bronze, w, [-0.02, 0, 0]);
  mesh(cylX(0.06, 0.05, 24), m.brass, w, [0.17, 0, 0]);
  mesh(cylX(0.035, 0.03, 6), m.steel, w, [0.205, 0, 0]);
  // nave bolts
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(cylX(0.009, 0.03, 6), m.steel, w, [0.1, Math.cos(a) * 0.085, Math.sin(a) * 0.085]);
  }
  return w;
}

// ---------------- Round of fixed ammunition ----------------
// Local frame: base of the cartridge at z = 0, nose pointing to -Z.
export function buildRound(m, kind = 'shrapnel') {
  const g = new THREE.Group();
  const caseG = new THREE.Group();
  g.add(caseG);
  // brass cartridge case with rim and slight taper
  mesh(latheZ([[0.0, 0.0], [0.0505, 0.0], [0.0505, -0.006], [0.0455, -0.008], [0.046, -0.012], [0.0447, -0.25],
    [0.0435, -0.262], [0.0432, -0.29], [0.040, -0.29]], 40), m.brass, caseG);
  mesh(cylZ(0.009, 0.004, 16), m.copper, caseG, [0, 0, 0.001]);     // primer
  const shell = new THREE.Group();
  g.add(shell);
  const body = kind === 'he' ? m.shellHE : m.shellBody;
  const bodyMesh = mesh(latheZ([[0.0, -0.22], [0.0405, -0.22], [0.0415, -0.24], [0.0418, -0.40], [0.0405, -0.43], [0.036, -0.46],
    [0.029, -0.48], [0.0, -0.48]], 36), body, shell);
  mesh(latheZ([[0.0436, -0.375], [0.0436, -0.393], [0.0418, -0.393]], 36), m.copper, shell); // driving band (exposed part)
  mesh(cylZ(0.0437, 0.016, 36), m.copper, shell, [0, 0, -0.384]);
  // the red band round the head: filled (both kinds); round the body: H.E. other than lyddite; and on
  // shrapnel the nose painted red (Treatise on Ammunition, 1915)
  const band = mesh(cylZ(0.0421, 0.012, 36), m.redBand, shell, [0, 0, -0.43]);
  const bodyBand = mesh(cylZ(0.0421, 0.014, 36), m.redBand, shell, [0, 0, -0.335]);
  const nose = mesh(latheZ([[0.0, -0.466], [0.0341, -0.466], [0.0322, -0.473], [0.0299, -0.4795], [0.0, -0.4795]], 36), m.redBand, shell);
  bodyBand.visible = kind === 'he'; nose.visible = kind !== 'he';
  // No. 80 time-and-percussion fuze: brass cone with a setting ring
  const fuze = new THREE.Group();
  shell.add(fuze);
  mesh(latheZ([[0.0, -0.475], [0.029, -0.475], [0.031, -0.49], [0.029, -0.505], [0.026, -0.505], [0.024, -0.535], [0.016, -0.56], [0.006, -0.57], [0.0, -0.57]], 32),
    m.brass, fuze);
  const ring = mesh(latheZ([[0.0305, -0.488], [0.032, -0.494], [0.0305, -0.5]], 32), m.brassDark, fuze);
  g.userData = { caseG, shell, fuze, ring, kind };
  g.userData.setKind = (k) => {
    g.userData.kind = k;
    bodyMesh.material = k === 'he' ? m.shellHE : m.shellBody;
    bodyBand.visible = k === 'he'; nose.visible = k !== 'he';
  };
  return g;
}

// ---------------- The gun ----------------
export function buildGun(m, tex) {
  opticMaterials(m);
  // Materials for parts that are sectioned in the cutaway view (a cut along the bore axis removes the
  // top half of barrel, ring and breech block).
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const clipMats = [];
  const C = (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; clipMats.push(c); return c; };
  const barrelMat = C(m.paint), ringMat = C(m.paint), ringSteel = C(m.steel), blockSteel = C(m.steel);
  const carrierMat = C(m.paintB), pinMat = C(m.darkSteel);
  blockSteel.color.setHex(0x8f8c85);
  // thread ridges in bright machined steel so the engagement reads in the section
  const threadSteel = C(m.steel); threadSteel.color.setHex(0xf0ebe0); threadSteel.roughness = 0.5;
  const extractorMat = m.steel.clone(); extractorMat.color.setHex(0xe8e2d4);
  // the bore and muzzle crown are sectioned too: this gun's own copies, so other guns stay whole
  const boreMat = m.boreSteel.clone(), crownMat = m.crown.clone();
  boreMat.name = 'bore';   // drawn only near the camera (src/bake.js): from further off it can't be seen
  boreMat.clipShadows = crownMat.clipShadows = true;
  clipMats.push(boreMat, crownMat);
  const gun = { };
  const root = new THREE.Group();
  root.name = 'gun';
  const jump = new THREE.Group();
  jump.position.set(0, 0, SPADE_Z);
  root.add(jump);
  const body = new THREE.Group();
  body.position.set(0, 0, -SPADE_Z);
  jump.add(body);

  // ---- axle, wheels ----
  mesh(cylX(0.045, 1.86), m.steel, body, [0, AXLE_Y, 0]);
  mesh(new THREE.BoxGeometry(1.34, 0.12, 0.14), m.paint, body, [0, AXLE_Y, 0]);
  const wheels = [];
  for (const side of [-1, 1]) {
    const w = buildWheel(m);
    w.position.set(side * 0.81, AXLE_Y, 0);
    if (side < 0) w.scale.x = -1;
    body.add(w);
    wheels.push(w);
    // axle-arm collar
    mesh(cylX(0.07, 0.06), m.paintB, body, [side * 0.66, AXLE_Y, 0]);
  }

  // ---- pole trail: a single tapered steel tube fixed to the centre of the axle-tree ----
  // the trail head hangs below the axle-tree; the trail is low enough that the breech, recoiling at the
  // full 16°, only just clears it (the pole trail is what limited the Mk I carriage's elevation)
  const trailA = V(0, 0.50, -0.06), trailB = V(0, 0.19, 3.0);
  const trailLen = trailA.distanceTo(trailB);
  const trail = mesh(new THREE.CylinderGeometry(0.072, 0.105, trailLen, 32, 1).rotateX(Math.PI / 2), m.paint, body);
  placeBetween(trail, trailA, trailB);
  // bands where fittings are clamped on
  for (const t of [0.12, 0.45, 0.78]) {
    const r = 0.105 + (0.072 - 0.105) * t + 0.006;
    const b = mesh(new THREE.CylinderGeometry(r, r, 0.035, 32).rotateX(Math.PI / 2), m.paintB, body);
    placeBetween(b, trailA.clone().lerp(trailB, t - 0.006), trailA.clone().lerp(trailB, t + 0.006));
  }
  // trail head cheeks bracing to the axle
  for (const s of [-1, 1]) {
    const c = mesh(new THREE.BoxGeometry(0.014, 0.26, 0.5), m.paint, body, [s * 0.14, 0.66, 0.12]);
    c.rotation.x = 0.15;
  }
  // spade, trail eye and handspike
  const spade = new THREE.Group();
  spade.position.set(0, 0.17, 3.02);
  body.add(spade);
  const spadeShape = new THREE.Shape();
  spadeShape.moveTo(-0.24, 0); spadeShape.lineTo(0.24, 0); spadeShape.lineTo(0.22, -0.32);
  spadeShape.lineTo(0.06, -0.44); spadeShape.lineTo(-0.06, -0.44); spadeShape.lineTo(-0.22, -0.32); spadeShape.closePath();
  const spadeGeo = new THREE.ExtrudeGeometry(spadeShape, { depth: 0.018, bevelEnabled: false });
  const sp = mesh(spadeGeo, m.paintB, spade);
  sp.rotation.x = -0.42;
  for (const s of [-1, 1]) {
    const gus = mesh(new THREE.BoxGeometry(0.014, 0.18, 0.26), m.paintB, spade, [s * 0.12, -0.03, -0.06]);
    gus.rotation.x = 0.5;
  }
  mesh(new THREE.TorusGeometry(0.06, 0.016, 10, 24).rotateX(Math.PI / 2), m.steel, body, [0, 0.21, 3.12]);
  mesh(new THREE.BoxGeometry(0.06, 0.04, 0.1), m.steel, body, [0, 0.21, 3.04]);
  // handspike stowed across the trail end
  const hs = mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.3, 12).rotateZ(Math.PI / 2), m.wheel, body, [0, 0.29, 2.62]);
  hs.rotation.y = 0.02;
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.06, 0.05), m.steel, body, [s * 0.08, 0.27, 2.62]);
  // tool box on the trail, behind the breech's furthest recoil
  mesh(new THREE.BoxGeometry(0.2, 0.08, 0.36), m.paintB, body, [0, 0.355, 2.38], [0.13, 0, 0]);
  mesh(new THREE.BoxGeometry(0.21, 0.012, 0.37), m.paint, body, [0, 0.40, 2.375], [0.13, 0, 0]);

  // ---- brake: shoes against the tyres, joined by a beam ----
  for (const s of [-1, 1]) {
    const a = 0.75;
    const shoe = mesh(new THREE.BoxGeometry(0.07, 0.04, 0.2), m.leather, body,
      [s * 0.81, AXLE_Y - Math.cos(a) * 0.735, Math.sin(a) * 0.735]);
    shoe.rotation.x = a;
    mesh(new THREE.BoxGeometry(0.03, 0.03, 0.42), m.steel, body, [s * 0.70, AXLE_Y - 0.36, 0.33], [-0.35, 0, 0]);
  }
  mesh(cylX(0.022, 1.5), m.steel, body, [0, AXLE_Y - Math.cos(0.75) * 0.735 + 0.03, Math.sin(0.75) * 0.735 - 0.06]);

  // ---- traversing gear (fixed to the trail) ----
  const travScrewY = 0.72, travScrewZ = 0.56;
  mesh(cylX(0.016, 0.56), m.thread, body, [-0.04, travScrewY, travScrewZ]);
  for (const x of [-0.31, 0.22]) {
    mesh(new THREE.BoxGeometry(0.03, 0.12, 0.05), m.paintB, body, [x, travScrewY - 0.06, travScrewZ]);
  }
  const travWheel = buildHandwheel(m, 0.085);
  travWheel.position.set(-0.36, travScrewY, travScrewZ);
  body.add(travWheel);

  // ================= Upper carriage (traverses) =================
  const trav = new THREE.Group();
  trav.position.set(0, AXLE_Y, 0);
  body.add(trav);
  const T = (x, y, z) => [x, y - AXLE_Y, z];  // helper: world-ish coords → trav local

  // saddle
  mesh(new THREE.BoxGeometry(0.32, 0.05, 0.52), m.paint, trav, T(0, 0.79, 0.06));
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(-0.24, 0); sh.lineTo(0.30, 0); sh.lineTo(0.22, 0.2); sh.lineTo(0.10, 0.30); sh.lineTo(-0.04, 0.30); sh.lineTo(-0.2, 0.13); sh.closePath();
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false });
    pg.rotateY(-Math.PI / 2);
    const p = mesh(pg, m.paint, trav, T(s * 0.13 + (s > 0 ? 0.02 : 0), 0.78, 0.0));
    p.position.z = 0.0;
    p.position.x = s * 0.15 + 0.01;
    // trunnion bearing caps
    mesh(cylX(0.06, 0.05), m.paintB, trav, T(s * 0.165, TRUNNION.y, TRUNNION.z));
    mesh(cylX(0.032, 0.055), m.steel, trav, T(s * 0.17, TRUNNION.y, TRUNNION.z));
  }
  // tail arm reaching back to the traversing nut
  mesh(new THREE.BoxGeometry(0.07, 0.05, 0.36), m.paintB, trav, T(0, 0.75, 0.38));
  const nut = mesh(new THREE.BoxGeometry(0.08, 0.07, 0.07), m.steel, trav, T(0, travScrewY, travScrewZ));

  // ---- shield (Mk I carriage) ----
  // From the Mk I carriage rear elevation (1/12 scale) and wartime and museum photographs: not one flat
  // sheet but a flat centre panel with the side panels angled back and their outer edges turned back
  // further; an arched opening for the spring case and barrel; a window with a shutter for the dial
  // sight; and a separate lower shield hung on hinges below it, reaching almost to the ground.
  // The shield, its struts and the lower shield are grouped so the cutaway can take them away.
  const shieldAll = new THREE.Group();
  trav.add(shieldAll);
  const shield = new THREE.Group();
  shield.position.set(0, 0, -0.34);
  shield.rotation.x = 0.03;
  shieldAll.add(shield);
  const SC_HW = 0.37, SIDE_W = 0.27, S_TOP = 0.76, S_BOT = -0.04, SIDE_ANG = THREE.MathUtils.degToRad(15);
  // centre panel: arched opening for the spring case and barrel, and an aperture for the rocking-bar sights
  shieldPanel(shield, m.plate, rect(-SC_HW, S_BOT, SC_HW, S_TOP), [archPoints(0.155, 0.08, 0.725), rect(-0.355, 0.295, -0.185, 0.44)]);
  const rv = [];
  for (let i = 0; i <= 12; i++) {
    const x = -SC_HW + 0.025 + i * ((SC_HW * 2 - 0.05) / 12);
    rv.push({ p: V(x, S_TOP - 0.018, -0.002), n: V(0, 0, -1) }, { p: V(x, S_BOT + 0.02, -0.002), n: V(0, 0, -1) });
  }
  for (const s of [-1, 1]) {
    // side panel, angled back from the seam
    const outline = s < 0 ? [[-SIDE_W, S_BOT], [0, S_BOT], [0, S_TOP], [-SIDE_W + 0.03, S_TOP], [-SIDE_W, S_TOP - 0.03]]
      : [[0, S_BOT], [SIDE_W, S_BOT], [SIDE_W, S_TOP - 0.03], [SIDE_W - 0.03, S_TOP], [0, S_TOP]];
    const holes = s < 0 ? [rect(-0.18, 0.40, -0.03, 0.55)] : [];          // dial-sight window (left)
    const side = shieldPanel(shield, m.plate, outline, holes, [s * SC_HW, 0, 0], [0, -s * SIDE_ANG, 0]);
    // outer edge turned back towards the wheel
    const edge = s < 0 ? [[-0.07, S_BOT], [0, S_BOT], [0, S_TOP - 0.03], [-0.07, S_TOP - 0.08]] : [[0, S_BOT], [0.07, S_BOT], [0.07, S_TOP - 0.08], [0, S_TOP - 0.03]];
    shieldPanel(side, m.plate, edge, [], [s * SIDE_W, 0, 0], [0, -s * 0.75, 0]);
    // stiffener along the top, rivets along top and bottom
    mesh(new THREE.BoxGeometry(SIDE_W - 0.04, 0.025, 0.025), m.paintB, side, [s * (SIDE_W / 2), S_TOP - 0.02, 0.02]);
    const srv = [];
    for (let i = 0; i <= 6; i++) {
      const x = s * (0.03 + i * (SIDE_W - 0.07) / 6);
      srv.push({ p: V(x, S_TOP - 0.018, -0.002), n: V(0, 0, -1) }, { p: V(x, S_BOT + 0.02, -0.002), n: V(0, 0, -1) });
    }
    rivets(side, m.paintB, srv, 0.008);
    if (s < 0) {
      // the window's shutter, hinged along its top and propped open
      const sh = new THREE.Group(); sh.position.set(-0.105, 0.555, -0.004); sh.rotation.x = 1.9; side.add(sh);
      mesh(new THREE.BoxGeometry(0.16, 0.16, 0.005), m.plate, sh, [0, -0.08, 0]);
      mesh(cylX(0.006, 0.15), m.steel, sh);
    }
    // seam strip over the joint, with its rivets
    mesh(new THREE.BoxGeometry(0.045, S_TOP - S_BOT, 0.008), m.plate, shield, [s * SC_HW, (S_TOP + S_BOT) / 2, -0.005]);
    for (let i = 0; i <= 13; i++) rv.push({ p: V(s * SC_HW, S_BOT + 0.03 + i * ((S_TOP - S_BOT - 0.06) / 13), -0.01), n: V(0, 0, -1) });
  }
  mesh(new THREE.BoxGeometry(SC_HW * 2 - 0.04, 0.025, 0.025), m.paintB, shield, [0, S_TOP - 0.02, 0.02]);
  rivets(shield, m.paintB, rv, 0.008);
  // shield struts back to the saddle
  for (const s of [-1, 1]) {
    const st = mesh(new THREE.BoxGeometry(0.025, 0.025, 0.44), m.paintB, shieldAll);
    placeBetween(st, V(s * 0.5, 0.40, -0.285), V(s * 0.16, 0.10, 0.02));
  }
  // lower shield: a flat plate hung on hinges under the upper shield, to about 4 in. above the ground
  const apron = new THREE.Group();
  apron.position.set(0, S_BOT - 0.012, 0.004);
  shield.add(apron);
  shieldPanel(apron, m.plate, rect(-0.66, -0.56, 0.66, 0));
  for (const x of [-0.5, -0.25, 0.25, 0.5]) mesh(cylX(0.011, 0.07), m.steel, apron, [x, 0.004, -0.004]);
  const arv = [];
  for (let i = 0; i <= 20; i++) arv.push({ p: V(-0.64 + i * 0.064, -0.54, -0.002), n: V(0, 0, -1) });
  for (let i = 0; i <= 7; i++) for (const x of [-0.645, 0.645]) arv.push({ p: V(x, -0.03 - i * 0.07, -0.002), n: V(0, 0, -1) });
  rivets(apron, m.paintB, arv, 0.008);

  // ---- rocking-bar sight (left side): independent line of sight ----
  // The sights ride on a bar pivoted at the front on an extension of the left trunnion. The layer's
  // elevating gear tilts bar and gun together (angle of sight); the range gear on the right tilts only
  // the gun relative to the bar (quadrant elevation for the range), so the sights stay on the target.
  const rbar = new THREE.Group();
  rbar.position.set(-0.24, TRUNNION.y - AXLE_Y, TRUNNION.z);
  trav.add(rbar);
  mesh(cylX(0.03, 0.1, 20), m.steel, rbar, [0.05, 0, 0]);                                    // trunnion extension / pivot
  mesh(new THREE.BoxGeometry(0.026, 0.045, 0.44), m.paintB, rbar, [0, 0, 0.2]);               // the bar
  mesh(new THREE.BoxGeometry(0.03, 0.012, 0.44), m.steel, rbar, [0, 0.028, 0.2]);
  // open sights: foresight at the front of the bar, tangent backsight with a U notch at the rear
  const foresight = buildForesight(m); foresight.position.set(0, 0.034, 0.02); rbar.add(foresight);
  const backsight = buildBacksight(m); backsight.position.set(0, 0.034, 0.39); rbar.add(backsight);
  gun.openEye = new THREE.Object3D(); gun.openEye.position.set(0, 0.0775, 0.80); rbar.add(gun.openEye);
  // telescope for direct laying, on the outboard side of the bar
  mesh(new THREE.BoxGeometry(0.03, 0.014, 0.16), m.paintB, rbar, [-0.04, 0.036, 0.205]);
  const scope = buildTelescope(m); scope.position.set(-0.05, 0.072, 0.20); rbar.add(scope);
  gun.scopeEye = new THREE.Object3D(); gun.scopeEye.position.set(-0.05, 0.072, -0.005); rbar.add(gun.scopeEye);
  // No. 7 dial sight on its carrier, outboard of the bar
  mesh(new THREE.BoxGeometry(0.2, 0.025, 0.04), m.paintB, rbar, [-0.11, -0.02, 0.12]);
  mesh(new THREE.BoxGeometry(0.03, 0.08, 0.04), m.paintB, rbar, [-0.215, 0.015, 0.12]);
  const sight = buildDialSight(m);
  sight.position.set(-0.215, 0.06, 0.12);
  rbar.add(sight);
  gun.sightEye = new THREE.Object3D();
  gun.sightEye.position.set(0, 0.10, -0.065); // just ahead of the objective, so the sight body never blocks the view
  sight.add(gun.sightEye);
  // link rod from the rear of the bar down to the layer's elevating gear (updated each frame)
  const linkRod = mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 8).rotateX(Math.PI / 2), m.steel, trav);
  const linkTop = new THREE.Object3D(); linkTop.position.set(0, -0.03, 0.42); rbar.add(linkTop);
  const linkBase = V(-0.255, 0.80 - AXLE_Y, 0.44);
  mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), m.paintB, trav, [linkBase.x, linkBase.y - 0.02, linkBase.z]);

  // ---- range gear (right side): handwheel and drum graduated in yards ----
  const RANGE_POS = V(0.30, 0.98 - AXLE_Y, 0.33);
  mesh(new THREE.BoxGeometry(0.03, 0.17, 0.06), m.paintB, trav, [RANGE_POS.x - 0.04, RANGE_POS.y - 0.08, RANGE_POS.z]);   // bracket
  const rangeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 48).rotateZ(Math.PI / 2),
    [new THREE.MeshStandardMaterial({ map: rangeScaleTexture(), metalness: 0.7, roughness: 0.35 }), m.brass, m.brass]);
  rangeDrum.position.copy(RANGE_POS);
  rangeDrum.castShadow = true;
  trav.add(rangeDrum);
  // fixed index pointer over the top of the drum
  const idx = new THREE.Shape(); idx.moveTo(-0.008, 0.016); idx.lineTo(0.008, 0.016); idx.lineTo(0, 0); idx.closePath();
  mesh(new THREE.ExtrudeGeometry(idx, { depth: 0.04, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.02, 0, 0), m.brass, trav,
    [RANGE_POS.x, RANGE_POS.y + 0.051, RANGE_POS.z]);
  mesh(new THREE.BoxGeometry(0.04, 0.006, 0.02), m.paintB, trav, [RANGE_POS.x, RANGE_POS.y + 0.07, RANGE_POS.z]);
  const rangeWheel = buildHandwheel(m, 0.075);
  rangeWheel.scale.x = -1;
  rangeWheel.position.set(RANGE_POS.x + 0.08, RANGE_POS.y, RANGE_POS.z);
  trav.add(rangeWheel);
  mesh(cylX(0.012, 0.12), m.steel, trav, [RANGE_POS.x + 0.03, RANGE_POS.y, RANGE_POS.z]);
  // cross-shaft under the cradle carrying the range motion to the elevating gear
  mesh(cylX(0.011, 0.56), m.steel, trav, [0.0, 0.80 - AXLE_Y, 0.30]);
  mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), m.paintB, trav, [0.27, 0.86 - AXLE_Y, 0.31]);

  // ---- elevating gear (left side): a double-ended, telescopic elevating screw between the carriage and
  // the cradle. The layer's handwheel (angle of sight) works it through bevel gearing; the range gear on
  // the right drives the other end. It is re-aimed and re-sized every frame in update().
  const SCREW_BASE = V(-0.14, 0.62 - AXLE_Y, 0.52);         // pivot on the carriage body (trav frame)
  const SCREW_TOP = V(-0.14, -0.13, 0.50);                   // pivot under the cradle (elev frame)
  mesh(new THREE.BoxGeometry(0.09, 0.07, 0.09), m.paintB, trav, [SCREW_BASE.x, SCREW_BASE.y - 0.03, SCREW_BASE.z]);   // gearbox
  mesh(cylX(0.022, 0.1), m.steel, trav, [SCREW_BASE.x, SCREW_BASE.y - 0.01, SCREW_BASE.z]);
  const screwOuter = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 20).translate(0, 0.5, 0).rotateX(Math.PI / 2), m.paintB, trav);
  const screwInner = mesh(new THREE.CylinderGeometry(0.017, 0.017, 1, 16).translate(0, 0.5, 0).rotateX(Math.PI / 2), m.thread, trav);
  mesh(cylX(0.013, 0.26), m.steel, trav, [SCREW_BASE.x - 0.14, SCREW_BASE.y - 0.03, SCREW_BASE.z]);
  const elevWheel = buildHandwheel(m, 0.095);
  elevWheel.position.set(-0.40, SCREW_BASE.y - 0.03, SCREW_BASE.z);
  trav.add(elevWheel);

  // ---- firing lever ----
  const firingLever = new THREE.Group();     // added to the cradle below, on the left of the breech
  mesh(cylX(0.012, 0.05), m.steel, firingLever);
  mesh(new THREE.BoxGeometry(0.016, 0.16, 0.02), m.steel, firingLever, [0, 0.08, 0]);
  mesh(new THREE.SphereGeometry(0.018, 12, 8), m.darkSteel, firingLever, [0, 0.165, 0]);

  // ================= Elevating mass =================
  const elev = new THREE.Group();
  elev.position.set(TRUNNION.x, TRUNNION.y - AXLE_Y, TRUNNION.z);
  trav.add(elev);

  // firing lever, on arms pivoted on the cradle, at the left of the breech
  firingLever.position.set(-0.17, -0.10, 0.60);
  elev.add(firingLever);

  // cradle: a bronze casting round the rear of the barrel, carrying the trunnions. The gun recoils in
  // guides in its lower part; the spring case is fixed into its upper part. It ends ahead of the breech
  // ring, which stands clear behind it in battery, round, with its lug up to the buffer (the breech
  // mechanism drawing's end view; AWM H15448, an 18-pounder in action seen from the left rear).
  const cradleMat = m.paint.clone();
  cradleMat.side = THREE.DoubleSide;
  const CR_Z0 = -0.42, CR_Z1 = 0.37;
  {
    const cs = new THREE.Shape();
    const w = 0.125, y0 = -0.125, y1 = SC_Y - 0.03, r = 0.04;
    cs.moveTo(-w + r, y0); cs.lineTo(w - r, y0); cs.quadraticCurveTo(w, y0, w, y0 + r); cs.lineTo(w, y1);
    cs.lineTo(-w, y1); cs.lineTo(-w, y0 + r); cs.quadraticCurveTo(-w, y0, -w + r, y0);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.102, 0, Math.PI * 2, true); cs.holes.push(hole);
    mesh(new THREE.ExtrudeGeometry(cs, { depth: CR_Z1 - CR_Z0, bevelEnabled: false, curveSegments: 20 }), cradleMat, elev, [0, 0, CR_Z0]);
  }
  // guide rails inside the lower part, in which the jacket's side projections slide
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.02, 0.03, CR_Z1 - CR_Z0), m.steel, elev, [sx * 0.104, -0.012, (CR_Z0 + CR_Z1) / 2]);
  // stiffening ribs and the trunnions
  for (const z of [CR_Z0 + 0.03, -0.1, 0.25, CR_Z1 - 0.03]) mesh(new THREE.BoxGeometry(0.262, 0.03, 0.04), m.paintB, elev, [0, -0.11, z]);
  for (const sx of [-1, 1]) {
    mesh(cylX(0.055, 0.04), m.paintB, elev, [sx * 0.142, 0, 0]);
    mesh(cylX(0.034, 0.08), m.steel, elev, [sx * 0.17, 0, 0]);
  }
  // spring case above the barrel, fixed into the cradle. Its front half is wound with thick rope for
  // protection. The front cap is rounded, with the piston-rod nut at its centre.
  mesh(cylZ(SC_R, SC_Z1 - SC_Z0, 40), cradleMat, elev, [0, SC_Y, (SC_Z0 + SC_Z1) / 2]);
  mesh(latheZ([[SC_R, SC_Z0 + 0.03], [SC_R + 0.005, SC_Z0 + 0.03], [SC_R + 0.005, SC_Z0], [0.083, SC_Z0 - 0.02], [0.068, SC_Z0 - 0.04],
    [0.046, SC_Z0 - 0.056], [0.026, SC_Z0 - 0.062], [0.024, SC_Z0 - 0.07], [0.0, SC_Z0 - 0.07]], 40), cradleMat, elev, [0, SC_Y, 0]);
  mesh(cylZ(0.021, 0.026, 6), m.steel, elev, [0, SC_Y, SC_Z0 - 0.082]);      // piston-rod nut
  mesh(cylZ(0.012, 0.014, 12), m.steel, elev, [0, SC_Y, SC_Z0 - 0.1]);
  m.rope = m.rope || new THREE.MeshStandardMaterial({ color: 0xb7ad92, roughness: 1, map: m.canvas.map });
  const ropeGeo = new THREE.TorusGeometry(SC_R + 0.006, 0.0062, 6, 40);
  for (let i = 0; i < 44; i++) mesh(ropeGeo, m.rope, elev, [0, SC_Y, SC_Z0 + 0.04 + i * 0.0118]);
  for (const z of [SC_Z0 + 0.6, SC_Z0 + 1.05]) mesh(cylZ(SC_R + 0.008, 0.04, 40), m.paintB, elev, [0, SC_Y, z]);   // bands
  mesh(latheZ([[SC_R + 0.01, SC_Z1], [SC_R + 0.01, SC_Z1 - 0.04], [SC_R, SC_Z1 - 0.04]], 40), m.paintB, elev, [0, SC_Y, 0]);
  mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.01, 32).rotateX(Math.PI / 2), m.steel, elev, [0, SC_Y, SC_Z1 + 0.002]);   // gland

  // inside the spring case (seen in the cutaway): the inner spring case telescopes back with the gun,
  // the outer spring bears on its front flange, the inner spring on the buffer cylinder's flange
  const internals = new THREE.Group();
  elev.add(internals);
  const innerCaseMat = m.paint.clone(); innerCaseMat.color.setHex(0x9c9a8c); innerCaseMat.side = THREE.DoubleSide;
  const innerCase = new THREE.Group();
  elev.add(innerCase);
  mesh(new THREE.CylinderGeometry(0.066, 0.066, SC_Z1 - SC_Z0 - 0.16, 32, 1, true).rotateX(Math.PI / 2), innerCaseMat, innerCase, [0, SC_Y, (SC_Z0 + 0.12 + SC_Z1 - 0.04) / 2]);
  mesh(cylZ(0.082, 0.015, 32), m.steel, innerCase, [0, SC_Y, SC_Z0 + 0.12]);                  // front flange
  const springOuter = buildSpring(0.077, 0.008, 26, m.spring);
  const springInner = buildSpring(0.054, 0.007, 30, m.spring);
  springInner.rotation.z = 1.3;
  internals.add(springOuter, springInner);
  for (const s of [springOuter, springInner]) s.position.set(0, SC_Y, 0);
  // the buffer's piston rod is bolted to the front cap; its piston sits at the rear of the cylinder
  const PISTON_Z = 0.50;
  const pistonRod = mesh(cylZ(0.014, PISTON_Z - SC_Z0, 16), m.steel, internals, [0, SC_Y, (PISTON_Z + SC_Z0) / 2]);
  const piston = mesh(cylZ(0.03, 0.03, 24), m.steel, internals, [0, SC_Y, PISTON_Z]);
  internals.visible = false; // only shown when the spring case is cut away

  // elevating screw's upper pivot, on a bracket running back from the cradle's lower left corner (clear
  // of the breech ring as it recoils over it)
  mesh(new THREE.BoxGeometry(0.05, 0.05, 0.06), m.paintB, elev, [SCREW_TOP.x, SCREW_TOP.y + 0.03, SCREW_TOP.z]);
  mesh(new THREE.BoxGeometry(0.04, 0.035, SCREW_TOP.z - CR_Z1 + 0.04), m.paintB, elev, [SCREW_TOP.x, SCREW_TOP.y + 0.035, (SCREW_TOP.z + CR_Z1) / 2 - 0.01]);
  // and the firing lever's arm, back from the cradle's left side to its pivot
  mesh(new THREE.BoxGeometry(0.026, 0.03, 0.62 - CR_Z1), m.paintB, elev, [-0.155, -0.10, (0.62 + CR_Z1) / 2]);

  // ================= Recoiling parts =================
  const recoil = new THREE.Group();
  elev.add(recoil);
  // the barrel and breech, built in their own frame and set back so the breech overhangs the axle
  const gunG = new THREE.Group();
  gunG.position.z = GZ;
  recoil.add(gunG);
  // buffer cylinder: hung from a lug on top of the breech ring, running forward inside the spring case;
  // on firing it telescopes back out of the case with the gun
  const bufferMat = m.steel.clone(); bufferMat.color.setHex(0xb4b0a6);
  const LUG_Z = 0.38 + GZ;              // the lug stands on the ring 0.14 m ahead of the breech face
  const bufferCyl = mesh(cylZ(0.036, LUG_Z + 0.06 - (SC_Z0 + 0.07), 24), bufferMat, recoil, [0, SC_Y, (LUG_Z + 0.06 + SC_Z0 + 0.07) / 2]);
  mesh(cylZ(0.048, 0.016, 24), m.steel, recoil, [0, SC_Y, SC_Z0 + 0.075]);                  // its front flange
  mesh(cylZ(0.041, 0.03, 6), m.steel, recoil, [0, SC_Y, LUG_Z + 0.06]);                     // nut securing the cylinder
  {
    // lug: rising from the top of the ring to an eye round the buffer cylinder (seen in the rear view)
    const ls = new THREE.Shape();
    ls.moveTo(-0.06, 0.09); ls.lineTo(0.06, 0.09);
    ls.quadraticCurveTo(0.028, SC_Y - 0.07, 0.052, SC_Y);
    ls.absarc(0, SC_Y, 0.052, 0, Math.PI, false);
    ls.quadraticCurveTo(-0.028, SC_Y - 0.07, -0.06, 0.09);
    const eye = new THREE.Path(); eye.absarc(0, SC_Y, 0.037, 0, Math.PI * 2, true); ls.holes.push(eye);
    mesh(new THREE.ExtrudeGeometry(ls, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 20 }),
      ringMat, recoil, [0, 0, LUG_Z - 0.03]);
  }

  // barrel: wire-wound A-tube in a jacket, with muzzle swell
  const barrel = mesh(latheZ([
    [0.058, 0.25], [0.093, 0.235], [0.094, -0.38], [0.090, -0.40], [0.074, -0.42], [0.073, -0.48],
    [0.066, -0.95], [0.061, -1.45], [0.059, -1.82], [0.0665, -1.865], [0.0665, -1.925], [0.0625, -1.95], [0.042, -1.95]], 64), barrelMat, gunG, [0, BY, 0]);
  // jacket bands: open rings, so nothing crosses the bore
  const band = (r, len) => new THREE.CylinderGeometry(r, r, len, 48, 1, true).rotateX(Math.PI / 2);
  mesh(band(0.0975, 0.04), barrelMat, gunG, [0, BY, -0.36]);
  mesh(band(0.095, 0.03), barrelMat, gunG, [0, BY, 0.18]);
  // bore with rifling, chamber
  // 18-groove rifling from the forcing cone to the muzzle; smooth chamber behind it
  const bore = buildBore({ ...m, boreSteel: boreMat }, { length: 1.93 + MUZZLE_Z + 1.95 });
  bore.position.set(0, BY, -0.02);
  gunG.add(bore);
  mesh(latheZ([[0.0475, 0.0], [0.0475, -0.004], [0.0432, -0.02]], 48), boreMat, gunG, [0, BY, 0], null, { cast: false });   // forcing cone
  mesh(new THREE.CylinderGeometry(0.0475, 0.0475, 0.36, 48, 1, true).rotateX(Math.PI / 2), boreMat, gunG, [0, BY, 0.18], null, { cast: false });
  // muzzle crown: a bright chamfer where the bore meets the face
  mesh(latheZ([[0.0419, MUZZLE_Z + 0.004], [0.0465, MUZZLE_Z], [0.0625, MUZZLE_Z]], 64), crownMat, gunG, [0, BY, 0], null, { cast: false });
  gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, BY, 0.6); gunG.add(gun.boreEye);
  // longitudinal projections on each side of the jacket: the guides it recoils on in the cradle
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.022, 0.022, 1.0), m.steel, gunG, [sx * 0.093, BY - 0.012, -0.32]);

  // breech ring: round, screwed onto the jacket, its rear edge well rounded (breech drawing, rear view
  // and section), with the threaded seat for the breech screw
  mesh(latheZ([[0.062, 0.50], [0.085, 0.50], [0.100, 0.494], [0.109, 0.482], [0.1135, 0.465], [0.1145, 0.445], [0.1145, 0.27],
    [0.12, 0.252], [0.11, 0.244], [0.094, 0.24]], 72), ringMat, gunG, [0, BY, 0]);
  mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.25, 48, 1, true).rotateX(Math.PI / 2), ringSteel, gunG, [0, BY, 0.375], null, { cast: false });
  // Interrupted screw thread in the ring: three threaded sectors of 60°, with plain sectors between.
  // The block's threads match them when locked; a sixth of a turn lines them up with the plain sectors
  // so the block can swing clear.
  const SECTOR = Math.PI / 3, PITCH = 0.0122;
  const sectorStart = (i) => i * (2 * Math.PI / 3) - SECTOR / 2;
  const ringRidge = new THREE.TorusGeometry(0.0605, 0.0031, 6, 14, SECTOR);
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 10; k++) {
      mesh(ringRidge, threadSteel, gunG, [0, BY, 0.484 - k * PITCH], [0, 0, sectorStart(i)], { cast: false });
    }
  }
  // hinge lugs on the right of the ring
  for (const y of [-0.075, 0.075]) mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 16), ringSteel, gunG, [0.128, BY + y, 0.50]);
  mesh(new THREE.BoxGeometry(0.05, 0.19, 0.055), ringMat, gunG, [0.112, BY, 0.478]);   // hinge boss on the ring
  // nameplate on the breech ring
  const plateTex = tex.stencil([{ text: 'Q.F. 18 PR', size: 30 }, { text: 'MK II  1916', size: 22 }], 256, 128, '#8a8a7a');
  mesh(new THREE.PlaneGeometry(0.075, 0.0375), C(new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.6, roughness: 0.5 })),
    gunG, [-0.0, BY + 0.1155, 0.45], [-Math.PI / 2, 0, 0]);

  // ---- breech mechanism: carrier swinging on a vertical hinge, single-motion screw, lever ----
  const carrier = new THREE.Group();
  carrier.position.set(0.128, BY, 0.50);
  gunG.add(carrier);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 16), m.steel, carrier);             // hinge pin
  // carrier: a round plate holding the screw, with an arm out to the hinge (breech drawing, C)
  mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.03, 48).rotateX(Math.PI / 2), carrierMat, carrier, [-0.128, 0, 0.02]);
  mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), carrierMat, carrier, [-0.05, 0, 0.02]);
  mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), carrierMat, carrier, [-0.012, 0, 0.012]);
  const spin = new THREE.Group();
  spin.position.set(-0.128, 0, 0);
  carrier.add(spin);
  // breech screw: core with three threaded sectors, bored through for the firing pin
  mesh(latheZ([[0.0075, 0.0], [0.0525, 0.0], [0.0525, -0.124], [0.0495, -0.14], [0.0075, -0.14]], 48), blockSteel, spin);
  mesh(latheZ([[0.0075, -0.14], [0.0075, 0.0]], 16), pinMat, spin, null, null, { cast: false });   // firing-pin channel
  const blockRidge = new THREE.TorusGeometry(0.0555, 0.0032, 6, 14, SECTOR);
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 10; k++) mesh(blockRidge, threadSteel, spin, [0, 0, -0.016 - k * PITCH], [0, 0, sectorStart(i)]);
  }
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 40, 1, true).rotateX(Math.PI / 2), blockSteel, spin, [0, 0, 0.012]);  // rear face rim
  mesh(new THREE.CircleGeometry(0.06, 40), blockSteel, spin, [0, 0, 0.022]);
  mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 16, 1, true).rotateX(Math.PI / 2), pinMat, spin, [0, 0, 0.037]);  // striker housing
  mesh(new THREE.CircleGeometry(0.016, 16), pinMat, spin, [0, 0, 0.052]);
  mesh(new THREE.BoxGeometry(0.02, 0.05, 0.02), m.steel, spin, [0, -0.03, 0.035]);
  // the safety catch beside the striker, right of the centre, turned between SAFE and FIRE, the words
  // engraved on the face round it (breech drawing, K)
  {
    const safeTex = tex.stencil([{ text: 'SAFE    FIRE', size: 34 }], 256, 64, null);
    mesh(new THREE.PlaneGeometry(0.06, 0.015), C(new THREE.MeshStandardMaterial({ map: safeTex, transparent: true, metalness: 0.5, roughness: 0.5 })), spin, [0.022, 0.03, 0.0235]);
    mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 16).rotateX(Math.PI / 2), m.steel, spin, [0.03, 0.012, 0.028]);
    mesh(new THREE.BoxGeometry(0.006, 0.022, 0.006), m.steel, spin, [0.03, 0.022, 0.034], [0, 0, -0.5]);
  }
  // firing mechanism: striker with its collar, mainspring behind the collar, firing pin forward of it.
  // Cocked when the breech opens; on firing the spring drives the pin through the face onto the primer.
  const striker = new THREE.Group();
  spin.add(striker);
  mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.008, 16).rotateX(Math.PI / 2), m.steel, striker, [0, 0, -0.025]);  // collar
  mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.105, 12).rotateX(Math.PI / 2), m.steel, striker, [0, 0, -0.0775]); // firing pin
  mesh(new THREE.SphereGeometry(0.0026, 10, 8), m.brass, striker, [0, 0, -0.13]);                                        // pin tip
  mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 10).rotateX(Math.PI / 2), m.steel, striker, [0, 0, 0.0]);       // tail through the housing
  const mainspring = buildSpring(0.0055, 0.0009, 9, m.spring);
  spin.add(mainspring);
  // extractor: a lever in a slot low on the left of the ring, its claw ahead of the cartridge rim
  const extractor = new THREE.Group();
  extractor.position.set(-0.072, BY - 0.012, 0.312);
  gunG.add(extractor);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.026, 10), extractorMat, extractor);                       // pivot pin
  mesh(new THREE.BoxGeometry(0.009, 0.016, 0.044), extractorMat, extractor, [0, 0, 0.022]);
  mesh(new THREE.BoxGeometry(0.026, 0.012, 0.006), extractorMat, extractor, [0.012, 0, 0.041]);              // claw
  // lever, lying forward along the right of the ring when closed
  // breech mechanism lever: pivoted on the carrier below the screw, lying across the lower part of the
  // rear face with its handle on the left (breech drawing, D). Pulling the handle back turns the screw
  // to unlock it, then swings the carrier out to the right on its hinge.
  const lever = new THREE.Group();
  lever.position.set(-0.07, -0.072, 0.046);
  carrier.add(lever);
  mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.045, 16), m.steel, lever);
  // (its handle ends about 0.18 m left of the bore, a little beyond the ring, as the end view shows it)
  mesh(new THREE.BoxGeometry(0.22, 0.026, 0.022), m.steel, lever, [-0.11, 0, 0]);
  mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), m.steel, lever, [-0.21, 0, 0.004]);
  const knob = mesh(new THREE.SphereGeometry(0.026, 20, 14), m.steel, lever, [-0.24, 0, 0.01]);
  knob.scale.set(1, 1, 0.6);
  // the catch on the lever
  mesh(new THREE.BoxGeometry(0.06, 0.01, 0.012), m.brassDark, lever, [-0.16, 0.018, 0]);

  // ---- chambered round (attached when loaded) ----
  const chamber = new THREE.Object3D();
  chamber.position.set(0, BY, CHAMBER_Z - GZ);   // CHAMBER_Z is in the recoil frame; this group is set back by GZ
  gunG.add(chamber);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, BY, MUZZLE_Z - 0.02);
  gunG.add(muzzle);
  const breechFace = new THREE.Object3D();
  breechFace.position.set(0, BY, 0.52);
  gunG.add(breechFace);

  // ---- label anchors ----
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  gun.cutAnchors = {
    threads: anchor(gunG, 0.04, BY - 0.07, 0.43),
    buffer: anchor(recoil, 0.0, SC_Y - 0.02, -0.2),
    firingPin: anchor(spin, 0, 0.02, 0.03),
    extractor: anchor(extractor, -0.01, -0.02, 0.02),
  };
  gun.anchors = {
    barrel: anchor(gunG, 0, BY - 0.1, -1.6),
    breech: anchor(gunG, 0.1, BY + 0.12, 0.45),
    springCase: anchor(elev, 0, SC_Y + 0.11, SC_Z0 + 0.3),
    lever: anchor(lever, -0.23, 0.04, 0),
    cradle: anchor(elev, 0.0, -0.16, CR_Z0 + 0.2),
    shield: anchor(shield, 0.45, 0.9, 0.05),
    sight: anchor(sight, 0, 0.13, 0),
    rbar: anchor(rbar, 0, 0.1, 0.36),
    rangeDrum: anchor(trav, RANGE_POS.x, RANGE_POS.y + 0.09, RANGE_POS.z),
    elevWheel: anchor(elevWheel, -0.02, 0.1, 0),
    travWheel: anchor(travWheel, -0.02, 0.09, 0),
    elevScrew: anchor(trav, SCREW_BASE.x - 0.04, SCREW_BASE.y + 0.1, SCREW_BASE.z),
    trail: anchor(body, 0, 0.42, 1.6),
    spade: anchor(body, 0, 0.32, 3.05),
    wheel: anchor(wheels[1], 0.1, 0.72, 0),
  };

  Object.assign(gun, {
    root, jump, body, trav, elev, recoil, shield, carrier, spin, lever, firingLever, wheels,
    elevWheel, travWheel, nut, rangeDrum, rangeWheel, rbar, chamber, muzzle, breechFace,
    cradleMat, internals, springOuter, springInner, piston, pistonRod, innerCase, bufferCyl,
    // state
    // laying: quadrant elevation for the range (range gear) + angle of sight (layer's handwheel)
    qeDeg: 3, qeTarget: 3, aosDeg: 0, aosTarget: 0, elevDeg: 3, travDeg: 0, travTarget: 0,
    yardsForQE: (qe) => qe * 700,
    recoilPos: 0, breechT: 0, jumpAngle: 0, leverPull: 0, strikerT: 0, cutPlane,
    cutaway: false,
  });

  gun.cradleParts = [];

  gun.setCutaway = (on) => {
    gun.cutaway = on;
    shieldAll.visible = !on;
    for (const [mt, op] of [[cradleMat, 0.16], [innerCaseMat, 0.22], [bufferMat, 0.45]]) {
      mt.transparent = on; mt.opacity = on ? op : 1; mt.depthWrite = !on; mt.needsUpdate = true;
    }
    internals.visible = on;
    for (const p of gun.cradleParts) p.castShadow = !on;
    // section the barrel, ring and breech block along the bore
    for (const mt of clipMats) { mt.clippingPlanes = on ? [cutPlane] : null; mt.needsUpdate = true; }
  };
  const _cp = new THREE.Vector3(), _cn = new THREE.Vector3();
  const _st = new THREE.Vector3(), _sd = new THREE.Vector3(), _sq = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1);

  const ELEV_RATE = 2.2, TRAV_RATE = 1.6; // degrees per second at the handwheels
  gun.update = (dt) => {
    // laying: each handwheel turns at a man's pace
    const dq = THREE.MathUtils.clamp(gun.qeTarget - gun.qeDeg, -ELEV_RATE * dt, ELEV_RATE * dt);
    gun.qeDeg += dq;
    const da = THREE.MathUtils.clamp(gun.aosTarget - gun.aosDeg, -ELEV_RATE * dt, ELEV_RATE * dt);
    gun.aosDeg += da;
    const dtv = THREE.MathUtils.clamp(gun.travTarget - gun.travDeg, -TRAV_RATE * dt, TRAV_RATE * dt);
    gun.travDeg += dtv;
    gun.laying = Math.abs(dq) > 1e-5 || Math.abs(da) > 1e-5 || Math.abs(dtv) > 1e-5;
    gun.elevDeg = THREE.MathUtils.clamp(gun.qeDeg + gun.aosDeg, -5, 16);
    const e = THREE.MathUtils.degToRad(gun.elevDeg);
    elev.rotation.x = e;
    rbar.rotation.x = THREE.MathUtils.degToRad(gun.aosDeg);
    trav.rotation.y = THREE.MathUtils.degToRad(-gun.travDeg);
    // gearing: the layer's handwheel turns with the angle of sight, the range handwheel and drum with
    // the quadrant elevation
    // elevating screw: aim the two telescoping parts between their pivots
    elev.updateMatrix();
    _st.copy(SCREW_TOP).applyMatrix4(elev.matrix);
    _sd.copy(_st).sub(SCREW_BASE);
    const sl = _sd.length();
    _sq.setFromUnitVectors(_z, _sd.normalize());
    screwOuter.position.copy(SCREW_BASE); screwOuter.quaternion.copy(_sq); screwOuter.scale.set(1, 1, 0.12);
    screwInner.position.copy(SCREW_BASE); screwInner.quaternion.copy(_sq); screwInner.scale.set(1, 1, sl);
    elevWheel.rotation.x = -THREE.MathUtils.degToRad(gun.aosDeg) * 38;
    rangeWheel.rotation.x = THREE.MathUtils.degToRad(gun.qeDeg) * 38;
    rangeDrum.rotation.x = (gun.yardsForQE(gun.qeDeg) / 7000) * Math.PI * 2 - Math.PI / 2;
    travWheel.rotation.x = THREE.MathUtils.degToRad(gun.travDeg) * 60;
    // link rod from the bar to the elevating gear
    rbar.updateMatrix();
    const top = linkTop.position.clone().applyMatrix4(rbar.matrix);
    placeBetween(linkRod, linkBase, top);
    linkRod.scale.set(1, 1, linkBase.distanceTo(top));

    // recoil: the buffer cylinder runs back with the gun and the inner spring case follows it half way,
    // both telescoping out of the back of the spring case; the two springs are compressed between them
    recoil.position.z = gun.recoilPos;
    const half = gun.recoilPos * 0.5;
    innerCase.position.z = half;
    const fIn = SC_Z0 + 0.083 + gun.recoilPos, rIn = SC_Z1 - 0.04 + half;       // inner spring: buffer flange → inner case rear
    springInner.position.z = fIn; springInner.scale.z = Math.max(0.05, rIn - fIn);
    const fOut = SC_Z0 + 0.128 + half, rOut = SC_Z1 - 0.01;                     // outer spring: inner case flange → case rear
    springOuter.position.z = fOut; springOuter.scale.z = Math.max(0.05, rOut - fOut);

    // breech: 0 = closed and locked, 1 = fully open
    const t = gun.breechT;
    const a = THREE.MathUtils.smoothstep(t, 0, 0.32);
    const b = THREE.MathUtils.smoothstep(t, 0.26, 1);
    lever.rotation.y = a * 0.9;          // handle drawn back to unlock; it then rides round with the carrier
    spin.rotation.z = a * 1.05;
    spin.position.z = a * 0.012;
    carrier.rotation.y = b * 1.98;
    // extractor kicks as the carrier swings clear, throwing the case out to the rear
    extractor.rotation.y = -0.55 * THREE.MathUtils.smoothstep(t, 0.55, 0.68);
    // striker: 0 = cocked (pin tip recessed), 1 = fired (pin through the face)
    striker.position.z = -0.02 * gun.strikerT;
    mainspring.rotation.y = Math.PI;   // spring runs forward from the block's rear wall to the collar
    mainspring.position.z = 0.0;
    mainspring.scale.z = 0.021 + 0.02 * gun.strikerT;
    if (gun.cutaway) {
      recoil.updateWorldMatrix(true, false);
      _cp.set(0, BY, 0).applyMatrix4(recoil.matrixWorld);
      _cn.set(0, -1, 0).transformDirection(recoil.matrixWorld);
      cutPlane.setFromNormalAndCoplanarPoint(_cn, _cp);
    }

    firingLever.rotation.x = -gun.leverPull * 0.6;
    jump.rotation.x = gun.jumpAngle;
  };
  gun.update(0);
  // Fixed parts merged into one mesh per material on each moving part (src/bake.js): same look, far fewer draws.
  // (the wheels kept apart, so the tutorial's close-ups can take them away)
  bakeGun(gun, [piston, pistonRod, springOuter, springInner, bufferCyl, rangeDrum, nut, linkRod, mainspring, screwOuter, screwInner, shieldAll, internals, ...wheels]);
  elev.traverse((o) => { if (o.isMesh && (o.material === cradleMat || o.material === innerCaseMat)) gun.cradleParts.push(o); });
  return gun;
}

export function buildHandwheel(m, r) {
  const g = new THREE.Group();
  mesh(new THREE.TorusGeometry(r, 0.011, 10, 40).rotateY(Math.PI / 2), m.steel, g);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    mesh(new THREE.BoxGeometry(0.01, r * 2, 0.012), m.steel, g, [0, 0, 0], [a, 0, 0]);
  }
  mesh(cylX(0.022, 0.04, 16), m.steel, g);
  // handle knob
  mesh(cylX(0.012, 0.07, 10), m.wheel, g, [-0.035, r, 0]);
  return g;
}

// Helical spring along +Z with unit length (scaled at runtime).
export function buildSpring(radius, wire, turns, mat) {
  class Helix extends THREE.Curve {
    getPoint(t, target = new THREE.Vector3()) {
      const a = t * turns * Math.PI * 2;
      return target.set(Math.cos(a) * radius, Math.sin(a) * radius, t);
    }
  }
  const geo = new THREE.TubeGeometry(new Helix(), turns * 16, wire, 6, false);
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

// ---------------- Ammunition laid out beside the gun ----------------
export function buildAmmoPoint(m, tex) {
  const g = new THREE.Group();
  // tarpaulin
  const tarpGeo = new THREE.PlaneGeometry(1.35, 1.0, 24, 18).rotateX(-Math.PI / 2);
  const p = tarpGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, 0.006 + Math.max(0, Math.sin(x * 9.0) * Math.cos(z * 7.0)) * 0.012 + (Math.abs(x) > 0.6 ? 0.01 : 0));
  }
  tarpGeo.computeVertexNormals();
  const tarp = mesh(tarpGeo, m.canvas, g, [1.85, 0, 1.55], [0, 0.04, 0]);
  tarp.castShadow = false;

  // open ammunition box (wooden, rope handles) with stencilled lid
  const box = new THREE.Group();
  box.position.set(2.95, 0, 2.98);   // out at the end of the row, clear of No. 5 behind it
  box.rotation.y = -0.18;
  g.add(box);
  const W = 0.62, H = 0.28, D = 0.66, th = 0.02;
  mesh(new THREE.BoxGeometry(W, th, D), m.crate, box, [0, th / 2, 0]);
  mesh(new THREE.BoxGeometry(W, H, th), m.crate, box, [0, H / 2, D / 2 - th / 2]);
  mesh(new THREE.BoxGeometry(W, H, th), m.crate, box, [0, H / 2, -D / 2 + th / 2]);
  mesh(new THREE.BoxGeometry(th, H, D), m.crate, box, [W / 2 - th / 2, H / 2, 0]);
  mesh(new THREE.BoxGeometry(th, H, D), m.crate, box, [-W / 2 + th / 2, H / 2, 0]);
  const lidTex = tex.stencil([{ text: '18 PR  Q.F.', size: 28 }, { text: '4 ROUNDS', size: 22 }, { text: 'SHRAPNEL', size: 22 }], 256, 160, '#9a8360');
  const lid = mesh(new THREE.BoxGeometry(W, th, D), [m.crate, m.crate, new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.9 }), m.crate, m.crate, m.crate], box);
  lid.position.set(0, 0.02, -D / 2 - 0.36);
  lid.rotation.set(-0.05, 0, 0);
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16, Math.PI).rotateY(Math.PI / 2), m.leather, box, [s * (W / 2 + 0.005), H - 0.07, 0]);
  // rounds inside the box (decorative)
  for (let i = 0; i < 4; i++) {
    const r = buildRound(m, i % 2 ? 'shrapnel' : 'shrapnel');
    r.position.set(-0.21 + i * 0.14, 0.07, 0.28);
    box.add(r);
    r.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  // a second, closed box underneath and to the side
  const box2 = mesh(new THREE.BoxGeometry(W, H, D), m.crateDark, g, [2.75, H / 2, 2.2], [0, 0.4, 0]);
  const lid2 = mesh(new THREE.PlaneGeometry(W * 0.9, D * 0.6), new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.9, transparent: true, opacity: 0.9 }), g, [2.75, H + 0.001, 2.2], [-Math.PI / 2, 0, 0.4]);

  // the ready-use row: rounds laid side by side on the tarpaulin, bases to the rear
  const slots = [];
  for (let i = 0; i < 10; i++) {
    const pos = new THREE.Vector3(1.32 + i * 0.112, 0.0512, 1.98 - (i % 2) * 0.03);
    slots.push({ pos, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.04, 0)), round: null });
  }
  return { group: g, slots };
}

export function mergeStatic(root, skip = new Set()) {
  const groups = [];
  root.traverse((o) => { if (o.children.length > 1) groups.push(o); });
  for (const g of groups) {
    const buckets = new Map();
    for (const c of g.children) {
      if (!c.isMesh || c.isInstancedMesh || c.children.length || skip.has(c) || Array.isArray(c.material) || !c.visible) continue;
      const key = c.material.uuid + (c.castShadow ? 's' : 'n') + (c.receiveShadow ? 'r' : 'n');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(c);
    }
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const geos = [];
      let ok = true;
      for (const c of list) {
        c.updateMatrix();
        const geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        geo.applyMatrix4(c.matrix);
        for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
        geo.clearGroups();
        if (!geo.attributes.uv || !geo.attributes.normal) { ok = false; break; }
        geos.push(geo);
      }
      if (!ok) continue;
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const mm = new THREE.Mesh(merged, list[0].material);
      mm.castShadow = list[0].castShadow;
      mm.receiveShadow = list[0].receiveShadow;
      for (const c of list) g.remove(c);
      g.add(mm);
    }
  }
}

// Range drum scale: graduated every 100 yds, figured every 500 in hundreds of yards (0–6,900).
export function rangeScaleTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c9a85a'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#1d1608'; ctx.strokeStyle = '#1d1608';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px Georgia, serif';
  for (let y = 0; y <= 6900; y += 100) {
    const u = (y / 7000) * c.width;
    const major = y % 500 === 0;
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u, major ? 46 : 28); ctx.stroke();
    if (major) ctx.fillText(String(y / 100), u, 84);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Canon de 155 L mle 1877 (de Bange) on its siege-and-fortress carriage (affût de siège et place mle 1877),
// on Bonagente wheel belts (cingoli), as the French heavy batteries fired it at Verdun in 1916. Built from
// primitives at true scale (metres). Same conventions as the British heavies (src/heavy/gun60.js): the gun
// points along −Z, +X is the right seen from behind, the ground is y = 0, the axle at z = 0.
//
// Figures from docs/french-artillery-sources.md, "The 155 L de Bange mle 1877" (FS-155L, W-155L):
//   · the barrel: steel, hooped, 4.2 m, 2,530 kg; 440 mm across the first reinforce, 222 mm least at the
//     chase; chamber 160 mm across and 700 mm long; 48 grooves; a de Bange interrupted screw with its
//     obturator, carried on a hinged bracket; trunnions 180 mm across, 1,370 mm in front of the breech face
//   · the carriage: two tall plate cheeks, built to fire over a 2 m parapet: the trunnions 1.945 m up;
//     track 1.465 m, axle 2.036 m; 6 m from the muzzle to the trail's end, 3.785 m from the front of the
//     wheels to it; −12° to +28°
//   · no recoil mechanism on the carriage: the whole piece runs back on firing, and is run up again and
//     relaid for every round (src/heavies.js); the wooden ramps behind the wheels are in the position
// ASSUMED (no drawing found): the wheels' size (1.6 m), the cheeks' outline, the trail's section, the
// screw's length and the cingoli's plates (twelve a wheel, 0.42 × 0.30 m).
import * as THREE from 'three';
import { mesh, latheZ, cylX, cylZ, buildWheel } from '../gun.js';
import { buildBore, opticMaterials } from '../optics.js';
import { frenchPaint } from '../textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const B155 = {
  wheelR: 0.8, plate: 0.05, track: 1.465, axle: 2.036,
  trunY: 1.945, trunZ: -0.14, breechD: 1.37, length: 4.2,
  bore: 0.0775, chamberR: 0.08, chamberL: 0.7, screw: 0.16,
  trailZ: 3.04, elevMax: 28, depMax: 12, trav: 2,
  loadAngle: 0,                   // (loaded level: ASSUMED)
};
const B = B155;
B.axleY = B.wheelR + B.plate;

// The shell: the obus allongé mle 1890, 43 kg, 10.3 kg of melinite (FS-155L): about four calibres long to
// the fuze (ASSUMED from photographs), its head struck with a radius of two calibres to the fuze's seat, a
// copper band near the base, the percussion fuze mle 1899/15 (a short cone, ASSUMED in its form). Drawn
// like the British shells (src/heavy/gun60.js): the parallel body, then the head from the tangent point.
// Base at z = 0, nose to −Z.
export function buildShell155(m, kind = 'he') {
  const g = new THREE.Group(), r = 0.0765, R = 0.31, rf = 0.028, L = 0.6;
  const head = Math.sqrt(R * R - (R - r + rf) ** 2), shoulder = L - head;
  const pts = [[0, 0], [r - 0.004, 0], [r - 0.001, -0.004], [r, -0.01], [r, -shoulder]];
  for (let i = 1; i <= 14; i++) { const dz = head * i / 14; pts.push([(r - R) + Math.sqrt(R * R - dz * dz), -(shoulder + dz)]); }
  pts.push([0, -L]);
  const body = mesh(latheZ(pts, 40), m.shellHE, g);
  mesh(latheZ([[rf, -L], [rf + 0.001, -L - 0.008], [rf - 0.004, -L - 0.03], [0.012, -L - 0.052], [0, -L - 0.056]], 24), m.brass, g);
  mesh(cylZ(0.0785, 0.03, 40), m.copper, g, [0, 0, -0.05]);
  // the obus spécial n° 5: the body green with one white band (docs/fr75-notes.md, "Gas shell"; the band's place ASSUMED)
  const band = mesh(cylZ(r + 0.0012, 0.03, 40), m.whiteBand || m.shellHE, g, [0, 0, -shoulder * 0.62]);
  g.userData.setKind = (k) => { body.material = k === 'gas' ? (m.shellGasFr || m.shellHE) : m.shellHE; band.visible = k === 'gas'; };
  g.userData.setKind(kind);
  return g;
}
// The charge: Poudre B, 3.2 kg, in a cloth bag 127 mm across and 610 mm long, the regulation bag's size
// (FS-155L, BASART: given for the black-powder bags; the Poudre B bag ASSUMED the same), so that it fills the
// 700-mm chamber from the obturator to the shell's base. Base at z = 0.
export const CHARGE155_L = 0.61;
export function buildCharge155(m) {
  const g = new THREE.Group(), R = 0.0635, L = CHARGE155_L;
  mesh(latheZ([[0, 0.004], [R - 0.01, 0.004], [R, -0.012], [R, -(L - 0.012)], [R - 0.01, -L], [0, -L]], 24), m.cordite || m.canvas, g);
  for (let i = 1; i <= 3; i++) mesh(cylZ(R + 0.001, 0.008, 24), m.seam || m.darkSteel, g, [0, 0, -L * i / 4]);
  mesh(cylZ(0.025, 0.006, 16), m.redBand, g, [0, 0, 0.004]);   // the black-powder primer at its base
  return g;
}

export function buildBange155(m) {
  frenchPaint(m);
  m.cordite = m.cordite || new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.95 });
  const P = m.paint75, PB = m.paint75B, PL = m.plate75, MW = { ...m, wheel: m.wheel75 };
  const gun = {};
  const root = new THREE.Group(); root.name = 'bange155';
  const body = new THREE.Group(); root.add(body);
  const A = B.axleY, half = B.track / 2;

  // ---- axle, wheels and the wheel belts: twelve hinged plates round each tyre ----
  mesh(cylX(0.055, B.axle, 18), m.darkSteel, body, [0, A, 0]);
  gun.wheels = [];
  for (const s of [-1, 1]) {
    // the wheel and its belt turn together (gun.wheels: src/util.js rollWheels)
    const wg = new THREE.Group(); wg.position.set(s * half, A, 0); body.add(wg); gun.wheels.push(wg);
    const w = buildWheel(MW, B.wheelR); w.scale.set(1.6, 1, 1); wg.add(w);
    mesh(cylX(0.13, 0.22, 18), m.darkSteel, wg);   // nave
    mesh(cylX(0.08, 0.34, 14), m.darkSteel, wg);   // its cap and the linch
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, rr = B.wheelR + B.plate / 2;
      mesh(new THREE.BoxGeometry(0.3, B.plate, 0.42), m.darkSteel, wg, [0, Math.cos(a) * rr, Math.sin(a) * rr], [a, 0, 0]);
      mesh(new THREE.BoxGeometry(0.32, 0.03, 0.05), m.steel, wg, [0, Math.cos(a + 0.26) * (rr + 0.005), Math.sin(a + 0.26) * (rr + 0.005)], [a + 0.26, 0, 0]);   // the hinge
    }
  }
  gun.wheelR = B.wheelR + B.plate;

  // ---- the cheeks: two riveted plates, deep at the trunnions, running back as the trail to the ground ----
  // (the photograph in Matériel de l'artillerie, p. 20: the edges flanged with angle-iron and closely
  // riveted; on the cheeks' tops behind the breech, the travelling trunnion beds, two notches into which
  // the barrel was drawn back for the march; the elevating handwheel outside the right cheek; drag chains
  // hanging behind the axle. Proportions from the photograph, ASSUMED to a few centimetres.)
  // In profile (the album photograph): the cheek peaks over the trunnion, its back edge sweeps down in a
  // hollow curve to the trail, a beam of even depth (about 0.42 m) running straight to a rounded end on the
  // ground; under the axle its lower edge bends down to take the axletree.
  const CHEEK = 0.31, CT = 0.022, TOP0 = [0.65, 1.36], TOP1 = [3.0, 0.4], BOT = (z) => (3.0 - z) * 0.41;
  const outline = [[-0.42, 0.55], [-0.42, 1.72], [-0.36, 1.9], [-0.26, 1.99], [-0.14, 2.03], [-0.02, 1.99], [0.06, 1.92],
    [0.14, 1.78], [0.25, 1.62], [0.38, 1.5], [0.52, 1.41], TOP0, TOP1, [3.07, 0.33], [3.1, 0.2], [3.07, 0.08], [3.0, 0.0],
    [0.55, BOT(0.55)], [0.35, 0.8], [0.15, 0.6], [-0.15, 0.52]];
  const cx = outline.reduce((a, q) => a + q[0], 0) / outline.length, cy = outline.reduce((a, q) => a + q[1], 0) / outline.length;
  const slope = Math.atan2(TOP0[1] - TOP1[1], TOP1[0] - TOP0[0]);
  const rivet = new THREE.SphereGeometry(0.011, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2);
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: CT, bevelEnabled: false }).rotateY(-Math.PI / 2);
    mesh(g, PL, body, [s * CHEEK + (s > 0 ? CT : 0), 0, 0]);
    for (let i = 0; i < outline.length; i++) {
      const [z0, y0] = outline[i], [z1, y1] = outline[(i + 1) % outline.length];
      const len = Math.hypot(z1 - z0, y1 - y0), f = mesh(new THREE.BoxGeometry(0.05, 0.012, len), PB, body, [s * (CHEEK + 0.03), (y0 + y1) / 2, (z0 + z1) / 2]);
      f.rotation.x = Math.atan2(y1 - y0, -(z1 - z0)) + Math.PI;
      // a row of rivets 3.5 cm in from the edge, about 9 cm apart, on the outer face
      let nz = -(y1 - y0) / len, ny = (z1 - z0) / len;
      if (nz * (cx - z0) + ny * (cy - y0) < 0) { nz = -nz; ny = -ny; }
      const n = Math.max(1, Math.round(len / 0.09));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, r = mesh(rivet, m.darkSteel, body, [s * (CHEEK + CT + 0.001), y0 + (y1 - y0) * t + ny * 0.035, z0 + (z1 - z0) * t + nz * 0.035]);
        if (s < 0) r.rotation.y = Math.PI;
      }
    }
    mesh(new THREE.BoxGeometry(0.08, 0.05, 0.26), m.darkSteel, body, [s * (CHEEK - 0.03), B.trunY + 0.1, B.trunZ]);
    // the travelling trunnion bed: a cast block on the cheek's top with a half-round seat between two horns
    const tb = new THREE.Shape(); const R = 0.09, W = 0.2;
    // (two seats between three horns, as the photograph shows them)
    tb.moveTo(-W - 0.02, -0.06); tb.lineTo(-W - 0.02, 0.06); tb.lineTo(-W + 0.01, 0.13); tb.absarc(-0.105, 0.13, 0.075, Math.PI, 0, true);
    tb.lineTo(0, 0.14); tb.absarc(0.105, 0.13, 0.075, Math.PI, 0, true); tb.lineTo(W - 0.01, 0.13); tb.lineTo(W + 0.02, 0.06); tb.lineTo(W + 0.02, -0.06); tb.lineTo(-W - 0.02, -0.06);
    const bz = 1.4, by = TOP0[1] - (bz - TOP0[0]) * Math.tan(slope);
    const bed = mesh(new THREE.ExtrudeGeometry(tb, { depth: CT + 0.04, bevelEnabled: false, curveSegments: 8 }).rotateY(-Math.PI / 2), PB, body, [s * CHEEK + (s > 0 ? CT + 0.02 : -0.02), by, bz]);
    bed.rotation.x = slope;
    // the drag chain (chaîne d'enrayage), hooked under the cheek behind the axle, hanging in a loop
    for (let k = 0; k < 18; k++) {
      const t = k / 17, z = 0.6 + 0.8 * t, yl = BOT(0.6) + (BOT(1.4) - BOT(0.6)) * t, y = yl - (yl - 0.07) * Math.sin(Math.PI * t);
      mesh(new THREE.TorusGeometry(0.028, 0.007, 4, 8), m.darkSteel, body, [s * (CHEEK + 0.06), y, z], [k % 2 ? Math.PI / 2 : 0, Math.PI / 2, 0], { cast: false });
    }
  }
  // transoms between the cheeks, the last over the trail's end; the shoe beneath it; the lunette
  for (const [z, y, h] of [[-0.3, 0.72, 0.25], [0.35, 1.0, 0.25], [0.8, 1.05, 0.2], [1.9, 0.63, 0.36], [2.85, 0.24, 0.34]]) mesh(new THREE.BoxGeometry(2 * CHEEK, h, 0.1), P, body, [0, y, z]);
  mesh(new THREE.BoxGeometry(2 * CHEEK + 0.06, 0.05, 0.5), m.darkSteel, body, [0, 0.03, B.trailZ - 0.2]);   // the trail shoe
  mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 20).rotateX(Math.PI / 2), m.darkSteel, body, [0, 0.32, B.trailZ + 0.1]);   // lunette
  for (const s of [-1, 1]) mesh(cylZ(0.025, 0.5, 8), m.steel, body, [s * (CHEEK + 0.07), 0.5, B.trailZ - 0.55], [0.35, 0, 0]);   // handspike sockets

  // ---- elevation: the gun turns on its trunnions ----
  const trav = new THREE.Group(); trav.position.set(0, 0, B.trunZ); body.add(trav);
  const elev = new THREE.Group(); elev.position.set(0, B.trunY, 0); trav.add(elev);
  const recoil = new THREE.Group(); elev.add(recoil);   // (nothing recoils on the carriage: the whole piece runs back)
  const zB = B.breechD, zM = B.breechD - B.length, zc = (d) => zB - d;

  // the cutaway: the barrel's right half away, to show the bore, the chamber and the screw
  const clip = [], cut = [new THREE.Plane(V(-1, 0, 0), 0)], cutW = [new THREE.Plane()];
  const CR = (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; clip.push(c); return c; };
  const cP = CR(P), cBore = CR(opticMaterials(m).boreSteel); cBore.name = 'bore';
  // the breech end: a raised rim round a shallow counterbore, in which the screw's collar sits (the
  // photograph of the 155 breech, Musée de l'Armée; the rim's size ASSUMED from it)
  const RIM = 0.055, CB = 0.17;
  const prof = [
    [CB, zB + RIM], [0.19, zB + RIM + 0.01], [0.213, zB + RIM], [0.222, zB + RIM - 0.02], [0.222, zc(0.09)], [0.22, zc(1.95)], [0.19, zc(1.95)], [0.185, zc(2.1)],
    [0.14, zc(3.2)], [0.111, zc(4.02)], [0.121, zc(4.1)], [0.12, zM + 0.01], [0.112, zM], [B.bore + 0.002, zM],   // (the inside wall clear of the grooves: buildBore)
    [B.bore + 0.002, zc(B.screw + B.chamberL + 0.06)], [B.chamberR, zc(B.screw + B.chamberL)], [B.chamberR, zc(B.screw)], [0.095, zc(B.screw)], [0.095, zB], [CB, zB], [CB, zB + RIM],
  ];
  mesh(latheZ(prof, 56), cP, recoil).name = 'barrel155';
  // the interrupted screw's seat: threads in three sixths of the hole, the other three smooth, so that a
  // sixth of a turn frees the screw (sawtooth lathes in sectors; the screw's own below)
  const sector = (pts, k, mat, parent) => {
    const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, -z)), 6, k * Math.PI / 3, Math.PI / 3);
    return mesh(g.rotateX(-Math.PI / 2), mat, parent, null, null, { cast: false });
  };
  const teeth = (z0, z1, r0, r1, n) => { const out = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; out.push([i % 2 ? r1 : r0, z]); } return out; };
  for (let k = 0; k < 6; k += 2) sector(teeth(zB - 0.004, zc(B.screw) + 0.004, 0.095, 0.0895, 14), k, cP, recoil);
  for (const d of [0.12, 1.95, 2.1]) mesh(new THREE.TorusGeometry(d < 2 ? 0.219 : 0.187, 0.006, 6, 48), PB, recoil, [0, 0, zc(d)]);   // the hoops' edges (rings: the bore stays clear)
  for (const sx of [-1, 1]) mesh(cylX(0.09, CHEEK - 0.19, 24), P, recoil, [sx * (0.2 + (CHEEK - 0.19) / 2), 0, 0]);   // trunnions (stubs, clear of the bore)
  // the handle (anse) over the trunnions, by which the barrel was lifted on and off its carriage: a stirrup
  // of flat bar, flat-topped with rounded shoulders, standing fore-and-aft on a saddle plate riveted round
  // its edge (the album photograph, Matériel de l'artillerie p. 20; its size ASSUMED, about 0.3 × 0.19 m, the bar some 4.5 × 6 cm)
  {
    const RB = 0.228, HW = 0.145, HT = 0.19, T = 0.045, r = 0.085, ri = r - T, st = new THREE.Shape();
    st.moveTo(-HW, 0); st.lineTo(-HW, HT - r); st.absarc(-HW + r, HT - r, r, Math.PI, Math.PI / 2, true);
    st.lineTo(HW - r, HT); st.absarc(HW - r, HT - r, r, Math.PI / 2, 0, true); st.lineTo(HW, 0);
    st.lineTo(HW - T, 0); st.lineTo(HW - T, HT - r); st.absarc(HW - r, HT - r, ri, 0, Math.PI / 2, false);
    st.lineTo(-HW + r, HT - T); st.absarc(-HW + r, HT - r, ri, Math.PI / 2, Math.PI, false); st.lineTo(-HW + T, 0); st.lineTo(-HW, 0);
    const g = new THREE.ExtrudeGeometry(st, { depth: 0.042, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.009, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, -0.021).rotateY(-Math.PI / 2);
    mesh(g, PB, recoil, [0, RB - 0.005, 0]);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.075, 0.03, 0.085), PB, recoil, [0, RB + 0.01, s * (HW - T / 2)]);   // its feet, swelling into the saddle
    // the saddle plate, bent to the barrel, and its rivets
    const sa = 0.42;
    mesh(new THREE.CylinderGeometry(RB, RB, 0.4, 24, 1, true, -sa, 2 * sa).rotateX(-Math.PI / 2), PB, recoil);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, rz = 0.17 * Math.cos(a), ang = 0.34 * Math.sin(a);
      mesh(new THREE.SphereGeometry(0.012, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), m.darkSteel, recoil, [Math.sin(ang) * (RB + 0.002), Math.cos(ang) * (RB + 0.002), rz], [0, 0, -ang]);
    }
  }
  for (const s of [-1, 1]) mesh(cylX(0.125, 0.014, 32), PB, recoil, [s * 0.222, 0, 0]);   // the trunnions' shoulders (rimbases), broad discs where they leave the barrel
  {
    const boreLen = B.length - B.screw - B.chamberL - 0.06;
    const bore = buildBore({ ...m, boreSteel: cBore }, { length: boreLen, radius: B.bore, depth: 0.0012, grooves: 48, shade: 0.45, turns: boreLen / 4.5 });
    bore.position.set(0, 0, zM + boreLen); recoil.add(bore);
    // the chamber and forcing cone: bare steel, not the paint of the barrel's outside
    const e = 0.0015;
    mesh(latheZ([[B.bore + 0.0013, zc(B.screw + B.chamberL + 0.06)], [B.chamberR - e, zc(B.screw + B.chamberL)], [B.chamberR - e, zc(B.screw)]], 48), CR(m.boreSteel), recoil, null, null, { cast: false });
  }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, zM); recoil.add(muzzle); gun.muzzle = muzzle;
  gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, 0, zB + 0.35); recoil.add(gun.boreEye);
  // the sights: the tangent sight (hausse), a brass bar with a cross-head sliding in a socket on the right of
  // the breech (as the photograph shows it); a foresight on a bracket on the right of the reinforce, level
  // with the bar's head (its form ASSUMED)
  const hausse = new THREE.Group(); hausse.position.set(0.245, 0, zB - 0.06); recoil.add(hausse);
  mesh(new THREE.BoxGeometry(0.035, 0.12, 0.045), m.darkSteel, hausse);
  mesh(cylZ(0.012, 0.03, 10), m.brass, hausse, [0.02, 0.03, 0]);   // the clamping screw
  const bar = mesh(new THREE.BoxGeometry(0.014, 0.4, 0.01), m.brass, hausse, [0, 0.12, 0]);
  {
    // its scale, on the face towards the layer: degrees of elevation, each at the height that is the tangent
    // of the angle times the sight's length to the foresight, so the marks open out as they climb (degrees
    // ASSUMED: the regulation graduation has not been found)
    const L = (zB - 0.06) - zc(1.6), cv = document.createElement('canvas'); cv.width = 64; cv.height = 1024;
    const x = cv.getContext('2d'); x.fillStyle = '#b8954a'; x.fillRect(0, 0, 64, 1024);
    x.fillStyle = '#1a140c'; x.font = 'bold 22px serif'; x.textAlign = 'right'; x.textBaseline = 'middle';
    const pxPerM = 1024 / 0.4, y0 = 1024 - 0.015 * pxPerM;
    for (let t = 0; t <= 26; t++) {
      const y = y0 - L * Math.tan(t * Math.PI / 360) * pxPerM; if (y < 30) break;
      const whole = t % 2 === 0; x.fillRect(whole ? 0 : 0, y - 1.5, whole ? 30 : 16, 3);
      if (whole && (t / 2) % 2 === 0) x.fillText(String(t / 2), 62, y);
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mesh(new THREE.PlaneGeometry(0.014, 0.4), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.3, roughness: 0.5 }), bar, [0, 0, 0.0052]);
  }
  mesh(new THREE.BoxGeometry(0.08, 0.016, 0.012), m.brass, bar, [0, 0.2, 0]);
  mesh(new THREE.BoxGeometry(0.04, 0.12, 0.03), m.darkSteel, recoil, [0.24, 0.17, zc(1.6)]);
  mesh(new THREE.BoxGeometry(0.008, 0.06, 0.008), m.brass, recoil, [0.245, 0.26, zc(1.6)]);
  const sightEye = new THREE.Object3D(); sightEye.position.set(0, 0.32, 0.12); hausse.add(sightEye);
  // the quadrant's seat: a flat on the breech's top (the gun was laid for elevation with a quadrant level)
  mesh(new THREE.BoxGeometry(0.09, 0.01, 0.16), m.steel, recoil, [0, 0.222, zc(0.3)]);

  // ---- the breech: the de Bange screw, turned a sixth, drawn back and swung out to the left on its bracket ----
  // As the photograph shows it: the screw, threaded in three sixths, with a collar at its back that the
  // bracket (console) carries, hinged on a pin on the left of the rim; in front, the obturator: the plastic
  // pad between two split brass rings, and the domed mushroom head on its spindle, which the powder gases
  // press back to seal the breech; behind, a loop handle round the vent and a long lever below.
  const hinge = new THREE.Group(); hinge.position.set(-0.2, 0, zB + 0.02); recoil.add(hinge);
  mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 12), m.darkSteel, hinge);   // the hinge pin
  const carrier = new THREE.Group(); hinge.add(carrier);
  mesh(new THREE.BoxGeometry(0.17, 0.11, 0.04), PB, carrier, [0.095, 0, 0.005]);   // the console's arm
  const slide = new THREE.Group(); slide.position.set(0.2, 0, -0.02); carrier.add(slide);
  mesh(latheZ([[0.09, 0.05], [0.145, 0.05], [0.15, 0.044], [0.15, 0.006], [0.145, 0], [0.09, 0]], 40), m.steel, slide);   // the collar
  const screw = new THREE.Group(); slide.add(screw);
  mesh(latheZ([[0.088, 0.002], [0.088, -B.screw]], 32), m.steel, screw);
  for (let k = 0; k < 6; k += 2) sector(teeth(-0.006, -B.screw + 0.006, 0.088, 0.0935, 14), k, m.steel, screw);
  mesh(cylZ(0.078, 0.03, 32), m.darkSteel, screw, [0, 0, -B.screw - 0.015]);   // the pad (it fills the chamber's rear: 160 mm)
  for (const z of [-B.screw - 0.003, -B.screw - 0.027]) mesh(new THREE.TorusGeometry(0.0785, 0.003, 6, 32), m.brass, screw, [0, 0, z]);
  mesh(latheZ([[0, -B.screw - 0.03], [0.078, -B.screw - 0.03], [0.078, -B.screw - 0.04], [0.073, -B.screw - 0.055], [0.058, -B.screw - 0.07], [0.034, -B.screw - 0.08], [0, -B.screw - 0.085]], 32), m.steel, screw);   // the mushroom head
  mesh(latheZ([[0.03, 0.05], [0.03, 0.065], [0.014, 0.085], [0.006, 0.09], [0, 0.09]], 16), m.steel, screw);   // the spindle's end, the vent
  mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 28), m.steel, screw, [0, 0, 0.065]);   // the loop handle
  const handle = new THREE.Group(); handle.position.set(0, -0.06, 0.07); screw.add(handle);
  mesh(new THREE.BoxGeometry(0.03, 0.2, 0.022), m.steel, handle, [0, -0.1, 0]);
  mesh(new THREE.SphereGeometry(0.02, 10, 8), m.steel, handle, [0, -0.205, 0.008]);
  const lock = new THREE.Object3D(); lock.position.set(0, 0, 0.095); screw.add(lock);   // the friction tube's vent, axial

  // ---- the elevating gear: a screw under the breech, turned through bevel gears from a handwheel
  // outside the right cheek (the photograph; the gearing ASSUMED) ----
  const eZ = zB + B.trunZ - 0.1;
  const eScrew = new THREE.Group(); eScrew.position.set(0, 1.02, eZ); body.add(eScrew);
  mesh(cylY(0.035, 1, 12), m.steel, eScrew, [0, 0.5, 0]);
  mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), PB, body, [0, 0.96, eZ]);   // the gear box on its transom
  mesh(cylX(0.022, CHEEK + 0.12, 10), m.steel, body, [(CHEEK + 0.12) / 2, 0.96, eZ]);   // the shaft
  const eWheel = new THREE.Group(); eWheel.position.set(CHEEK + CT + 0.1, 0.96, eZ); body.add(eWheel);
  mesh(new THREE.TorusGeometry(0.17, 0.013, 8, 28).rotateY(Math.PI / 2), m.darkSteel, eWheel);
  for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.012, 0.34, 0.016), m.darkSteel, eWheel, [0, 0, 0], [k * Math.PI / 4, 0, 0]);
  mesh(cylX(0.035, 0.06, 12), m.darkSteel, eWheel);
  mesh(cylX(0.014, 0.1, 8), m.wheel, eWheel, [0.05, 0.14, 0]);   // its handle
  // the pointeur's step: an iron tread bracketed out from the right cheek behind the handwheel, from which
  // he reaches the hausse (ASSUMED: the breech stands 1.95 m up)
  const stepZ = 1.5, stepY = 0.62;
  mesh(new THREE.BoxGeometry(0.26, 0.025, 0.3), m.darkSteel, body, [CHEEK + CT + 0.13, stepY, stepZ]);
  for (const dz of [-0.13, 0.13]) mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), m.darkSteel, body, [CHEEK + CT + 0.2, stepY - 0.09, stepZ + dz], [0, 0, 0.6]);
  gun.elevWheel = eWheel;

  // ---- anchors ----
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  gun.anchors = {
    breech: anchor(recoil, 0, 0, zB), lock, sightEye, clino: anchor(recoil, 0, 0.23, zc(0.3)), elevWheel: eWheel,
    barrel: anchor(recoil, 0, 0.26, zc(2.6)), screw: anchor(screw, 0, 0.1, 0.08), hausse: anchor(hausse, 0, 0.34, 0),
    cheek: anchor(body, -CHEEK - 0.05, 1.5, -0.3), trail: anchor(body, -0.3, 0.6, 2.0),
    wheel: anchor(body, -half - 0.1, A, 0), cingoli: anchor(body, -half - 0.2, 0.1, -0.5), handle: anchor(recoil, 0, 0.52, 0),
    step: anchor(body, CHEEK + CT + 0.14, stepY + 0.013, stepZ), osc: anchor(recoil, 0.25, 0.03, zB - 0.06),
  };
  gun.borePoint = (dd, out = new THREE.Vector3()) => recoil.localToWorld(out.set(0, 0, zB + dd));
  gun.boreQuat = (out = new THREE.Quaternion()) => recoil.getWorldQuaternion(out);

  // ---- poses: qeDeg −12° to +28°, travDeg ±2° (the gun's trunnions slewed on the carriage: ASSUMED for the
  // 4° W-155L gives), breechT 0–1 (0–0.3 the sixth of a turn, 0.25–0.5 drawn back, 0.45–1 swung out) ----
  gun.root = root; gun.body = body; gun.trav = trav; gun.elev = elev; gun.recoil = recoil;
  gun.qeDeg = 0; gun.travDeg = 0; gun.recoilPos = 0; gun.breechT = 0; gun.cutaway = false;
  const ss = THREE.MathUtils.smoothstep, D2R = Math.PI / 180;
  gun.update = () => {
    const e = gun.qeDeg * D2R;
    elev.rotation.x = e;
    trav.rotation.y = -gun.travDeg * D2R;
    // the elevating screw meets the breech's underside
    const top = B.trunY + (-0.2 * Math.cos(e) - (zB - 0.1) * Math.sin(e));
    eScrew.scale.y = Math.max(0.05, top - eScrew.position.y);
    eWheel.rotation.y = gun.qeDeg * 0.6;
    const t = gun.breechT;
    screw.rotation.z = (Math.PI / 3) * ss(t, 0, 0.3);
    slide.position.z = -0.02 + 0.19 * ss(t, 0.25, 0.5);
    hinge.rotation.y = -1.7 * ss(t, 0.45, 1);
    if (gun.cutaway) gun.updateCut();
  };
  gun.updateCut = () => { recoil.updateWorldMatrix(true, false); cutW[0].copy(cut[0]).applyMatrix4(recoil.matrixWorld); };
  gun.setCutaway = (on) => {
    gun.cutaway = !!on;
    for (const mt of clip) { mt.clippingPlanes = gun.cutaway ? cutW : null; mt.needsUpdate = true; }
    if (gun.cutaway) gun.updateCut();
  };
  gun.setElev = (deg) => { gun.qeDeg = THREE.MathUtils.clamp(deg, -B.depMax, B.elevMax); gun.update(); };
  gun.setTrav = (deg) => { gun.travDeg = THREE.MathUtils.clamp(deg, -B.trav, B.trav); gun.update(); };
  gun.setRecoil = (k) => { gun.recoilPos = k; };
  gun.setBreech = (k) => { gun.breechT = k; gun.update(); };
  gun.keep = [eWheel, eScrew, ...gun.wheels];
  gun.update();
  return gun;
}
function cylY(r, len, segs) { return new THREE.CylinderGeometry(r, r, len, segs); }

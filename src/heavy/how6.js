// Ordnance, B.L. 6-inch 26-cwt. Howitzer Mk I on Carriage, Travelling, Mk I: the siege batteries'
// howitzer, built from primitives at true scale (metres). Same conventions as gun.js and howitzer.js: the
// howitzer points along −Z, +X is the right-hand side seen from behind the breech, the ground is y = 0
// with the trail spade buried, and the axle is at z = 0.
//
// Everything here is taken from the War Office "Handbook of the B.L. 6-inch 26-cwt. Mark I Howitzer on
// Mark I Travelling Carriage" (1919, corrected to June 1919): the dimension tables (pp. 23–24), the
// descriptions (Parts I–III) and the scale drawings and photographs (Plates I, VII–XI), read off on a grid
// to about an inch. docs/heavy-artillery-notes.md lists every figure and where it came from, and marks
// what is assumed. In brief:
//   · the howitzer: 87.55 in long, 13.3 calibres of bore, wire-wound; a guide ring near the muzzle and
//     guides along the jacket that slide in the cradle; a breech ring with a lug beneath that carries the
//     buffer and recuperator, which recoil with it; a Welin screw breech swung out on a carrier hinged on
//     the right, worked by one lever on the right
//   · a U-shaped cradle with the trunnions near its middle, projecting well behind the breech to carry the
//     howitzer at full recoil (about 52 in level, cut down to 24 in at 45°)
//   · a saddle pivoted at its front on the trail, its rear end traversing 4° either way
//   · a box trail of two side brackets, open in front of the top plate so the breech can recoil down into
//     it at high elevation, a spade beneath its end and the trail eye
//   · wheels 5 ft high with 6-in tyres, fourteen oak spokes and seven ash felloes; brakes on each wheel
//   · the No. 7 dial sight on a rocking-bar sight on the left, moved with the cradle by a parallel
//     motion; the No. 1 dial sight on a pillar on the right
//   · no shield
//
// Hierarchy: root → body (axle, wheels, trail, brakes) → trav (saddle, gears, sights; pivots at its front
//   on the trail) → elev (cradle; turns on the trunnions) → recoil (howitzer, breech, buffer body)
// The breech carrier turns on its hinge in the recoil group (breechT); gun.setCutaway(on) and
// gun.updateCut() section the howitzer (see "the cutaway" below); gun.boreEye looks down the bore.
import * as THREE from 'three';
import { mesh, latheZ, cylX, cylZ, rivets, buildHandwheel, quadPlate } from '../gun.js';
import { opticMaterials, buildDialSight, buildBore } from '../optics.js';

const IN = 0.0254;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const v = (x, y, z) => V(x * IN, y * IN, z * IN);          // a point given in inches

// Dimensions (inches) from the handbook, see the notes
export const H6 = {
  wheelR: 30, track: 79, tyreW: 6, axleY: 30,
  trunnion: { z: -8, y: 46.7 },        // (z read off Plate VII; the bore axis is 51 in up (p. 23), 4.3 in above them (Plate XV))
  bore: 4.3,                           // bore axis above the trunnions (Plate XV)
  muzzleZ: -61, length: 87.55,
  recoilLevel: 54, recoil45: 24,       // Plates VII and XV: 54 in nominal (56 metal to metal); the text (p. 12) says "approximately 52"
  spadeZ: 131.75, spadeDepth: 13.5, eyeZ: 148,
  loadAngle: 7.5,
};
export const TRUNNION = v(0, H6.trunnion.y, H6.trunnion.z);
export const recoilLength = (deg) => (H6.recoilLevel - (H6.recoilLevel - H6.recoil45) * THREE.MathUtils.clamp(deg / 45, 0, 1)) * IN;

// ---------------- the shell and cartridge (Plates XXXIII and XLVII) ----------------
// Shell, B.L., H.E., 6-inch Howitzer, Light, Mk XVI: 100 lb filled and fuzed, 21.03 in long without the
// fuze, 5.975 in across the body, a 2-calibre-radius head, a copper driving band near the base; fuze
// No. 106 (instantaneous, with its cap) or No. 101. Base at z = 0, nose to −Z.
export function buildShell6(m, kind = 'he') {
  const g = new THREE.Group(), r = 5.975 / 2;
  // Plate XXXIII (1/3, read at about 85 px to the inch): the body parallel from a rounded base edge; the
  // 2-calibre head (radius 11.95 in) tangent to it about 15 in up and running straight to the flat at the
  // fuze hole, 2.45 in across, 21.03 in from the base. (The first model drew the head too short for its
  // radius and filled the gap with a narrow neck under the fuze: corrected.)
  const R = 2 * 5.975, L = 21.03, rf = 1.23;
  const hl = Math.sqrt(R * R - (R - r + rf) ** 2), shoulder = L - hl;
  const pts = [[0, 0], [r - 0.15, 0], [r - 0.04, -0.15], [r, -0.4], [r, -shoulder]];
  for (let i = 1; i <= 14; i++) { const dz = hl * i / 14; pts.push([(r - R) + Math.sqrt(R * R - dz * dz), -(shoulder + dz)]); }
  pts.push([0, -L]);
  const body = mesh(latheZ(pts.map(([a, b]) => [a * IN, b * IN]), 40), m.shellHE, g);
  mesh(cylZ((r + 0.08) * IN, 1.0 * IN, 40), m.copper, g, [0, 0, -1.87 * IN]);           // driving band (1.4 to 2.4 in up)
  // Markings (Treatise on Ammunition, 1915, pp. 236–7): H.E. yellow, a red band on the head when filled,
  // and a red band round the body for H.E. other than lyddite (amatol, trotyl). The chemical shell
  // (Mk VIII) grey, with a coloured band for its filling: which filling the 6-in fired in 1916 is not known,
  // so the band is the same green as the 4.5-in's gas shell here (ASSUMED).
  const hr = (z) => (r - R) + Math.sqrt(R * R - (z - shoulder) ** 2) + 0.01;
  const head = mesh(latheZ([[hr(shoulder + 0.4), -(shoulder + 0.4)], [hr(shoulder + 1.4), -(shoulder + 1.4)]].map(([a, b]) => [a * IN, b * IN]), 40), m.redBand, g);   // filled
  const bodyBand = mesh(cylZ((r + 0.01) * IN, 0.9 * IN, 40), m.redBand, g, [0, 0, -8.5 * IN]);
  const gasBand = mesh(cylZ((r + 0.01) * IN, 1.4 * IN, 40), m.greenBand, g, [0, 0, -8.5 * IN]);
  // fuze: in 1916 the No. 101 percussion fuze (with its gaine below, inside the shell), a short domed
  // brass body on the 2-in fuze-hole gauge; the No. 106 came in in 1917 (research notes)
  mesh(latheZ([[1.2, -L], [1.22, -L - 0.25], [1.2, -L - 1.0], [0.95, -L - 1.55], [0.5, -L - 1.95], [0, -L - 2.0]].map(([a, b]) => [a * IN, b * IN]), 28), m.brass, g);
  g.userData.setKind = (k) => {
    g.userData.kind = k;
    body.material = k === 'gas' ? (m.shellGas || m.shellHE) : m.shellHE;
    bodyBand.visible = k !== 'gas'; gasBand.visible = k === 'gas'; head.visible = true;
  };
  g.userData.setKind(kind);
  return g;
}

// Cartridge, B.L., 6-inch 26-cwt Howitzer: cordite in silk, 11.25 in long and 5.1 in across, a core and
// two sections stitched to it (charges 1, 2 and 3), with the igniter at the base (Plate XLVII).
// The core runs the full length; Nos. 2 and 3 sections, half-rings either side of it, are stitched to it in
// four places and each made in two lengths, 3.5 in at the base and 7 in in front; the bags' ends are turned
// over and sewn. Base at z = 0 (the igniter, red), front to −Z.
export function buildCartridge6(m) {
  const g = new THREE.Group();
  const silk = m.cordite || m.canvas;
  const seam = m.seam || (m.seam = new THREE.MeshStandardMaterial({ color: 0x8a7a58, roughness: 0.95 }));
  mesh(latheZ([[0, 0.1], [2.3, 0.1], [2.55, -0.25], [2.55, -11.0], [2.3, -11.25], [0, -11.25]].map(([r, z]) => [r * IN, z * IN]), 28), silk, g);
  mesh(cylZ(2.57 * IN, 0.12 * IN, 28), seam, g, [0, 0, -3.5 * IN]);                   // where the sections' two lengths meet
  for (const a of [0, Math.PI]) {                                                      // the joins between the sections, either side
    const s = mesh(new THREE.BoxGeometry(0.12 * IN, 0.08 * IN, 10.8 * IN), seam, g, [Math.cos(a) * 2.56 * IN, Math.sin(a) * 0.0, -5.6 * IN]);
    s.rotation.z = a;
  }
  mesh(cylZ(1.15 * IN, 0.2 * IN, 20), m.redBand, g, [0, 0, 0.18 * IN]);               // igniter pad
  return g;
}

// ---------------- the wheel: 1st class "B" No. 12 ----------------
// Double-spoke: fourteen oak spokes, the back row dished and the front straight; seven ash felloes, joined
// by the tongue of every other spoke passing into the joint as a dowel; the spokes' upper ends in steel
// spoke shoes riveted to the felloes; a 6-in steel ring tyre held by fourteen bolts, two a felloe,
// countersunk in the tread and nutted on the bosom; a manganese-bronze nave of two flanges, the back one
// cast with the pipe box, bolted together by fourteen nave bolts that pass between the spokes' feet and
// are nutted front and back alternately; an M.B. bearing screwed on the pipe box for the drag washer, the
// dust cap pinned to it, and a linch pin through the arm (handbook p. 14).
// Sizes, where the handbook gives none, are read off Plates IX–XI (the right wheel nearly square to the
// camera in Plate X), scaled from the 60-in diameter (about 22 px to the inch on a 4× render), and marked:
//   · tyre ⅞ in thick (ASSUMED: "¾–1 in" for a 6-in tyre of the period; it reads a little under an inch),
//     6 in wide (p. 14), its edges rounded off
//   · felloe 4 in deep and 5½ in wide (ASSUMED: tyre and felloe together measure 4¾–5 in at the top,
//     bottom and side of the Plate X wheel); a joint every second spoke
//   · spokes oval, about 3⅓ × 2½ in at the nave and 2¼ × 1⅔ in at the felloe (ASSUMED, measured across
//     the horizontal spokes of Plate X); the back row dished 2 in over its length
//   · nave flanges about 13 in across (Plate X: the front flange, with its bolts on a 10-in circle), the
//     dust cap about 6 in across and 5 in long with a rounded end (ASSUMED from the same photograph)
// (wheel coordinates: x outwards along the axle, the tread's centre plane at x = 0)
export const latheX = (pts, segs = 48) => new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r * IN, x * IN)), segs).rotateZ(-Math.PI / 2);
export function buildWheel6(m) {
  const w = new THREE.Group();
  const R = H6.wheelR, TT = 0.875, TW = H6.tyreW, FD = 4.0, FW = 5.5;
  const rT = R - TT, rF = rT - FD;              // the tyre's inside (the felloes' sole) and the felloes' bosom
  const step = (Math.PI * 2) / 14;
  const at = (r, a, x = 0) => [x * IN, Math.cos(a) * r * IN, Math.sin(a) * r * IN];   // r along angle a
  // (profiles are [radius, x], anticlockwise in the (r, x) plane so the faces look out)
  // tyre: rounded edges on the tread
  mesh(latheX([[rT, -TW / 2], [R - 0.22, -TW / 2], [R - 0.07, -TW / 2 + 0.06], [R, -TW / 2 + 0.22], [R, TW / 2 - 0.22], [R - 0.07, TW / 2 - 0.06], [R - 0.22, TW / 2], [rT, TW / 2], [rT, -TW / 2]], 84), m.tyre, w);
  // felloes: ash, the edges of the bosom chamfered; the seven joints show as dark lines across them
  mesh(latheX([[rF + 0.15, -FW / 2], [rT, -FW / 2], [rT, FW / 2], [rF + 0.15, FW / 2], [rF, FW / 2 - 0.15], [rF, -FW / 2 + 0.15], [rF + 0.15, -FW / 2]], 84), m.wheel, w);
  for (let k = 0; k < 7; k++) {
    const a = 2 * k * step;                       // at a dowelling spoke
    mesh(new THREE.BoxGeometry((FW + 0.03) * IN, (FD - 0.1) * IN, 0.07 * IN), m.darkSteel, w, at(rF + FD / 2 + 0.04, a), [a, 0, 0]);
  }
  // tyre bolts: two a felloe, between the spokes; the heads countersunk flush in the tread, square nuts and
  // washers on the bosom
  for (let j = 0; j < 14; j++) {
    const a = (j + 0.5) * step;
    mesh(new THREE.CylinderGeometry(0.42 * IN, 0.42 * IN, 0.05 * IN, 10), m.darkSteel, w, at(R - 0.015, a), [a, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.75 * IN, 0.75 * IN, 0.12 * IN, 12), m.darkSteel, w, at(rF - 0.06, a), [a, 0, 0]);
    mesh(new THREE.BoxGeometry(1.05 * IN, 0.55 * IN, 1.05 * IN), m.darkSteel, w, at(rF - 0.39, a), [a, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.3 * IN, 0.3 * IN, 0.35 * IN, 8), m.darkSteel, w, at(rF - 0.82, a), [a, 0, 0]);
  }
  // spokes: oak, oval, tapering from the nave to the felloe; the front row straight, the back row's feet
  // set 2 in further in so that it is dished; at the felloe both rows enter one line of mortises.
  // Every spoke's foot lies inside the nave between the flanges.
  const r0 = 3.4, r1 = rF + 0.7;
  const spoke = (len) => new THREE.CylinderGeometry(1.13 * IN, 1.68 * IN, len, 14, 1).scale(0.74, 1, 1);
  const geos = {};
  const shoeRivets = [];
  for (let i = 0; i < 14; i++) {
    const a = i * step, back = i % 2 === 1;
    const xT = back ? -0.45 : 0.45, xF = back ? -2.45 : 0.45;
    const F = V(xF, Math.cos(a) * r0, Math.sin(a) * r0), T = V(xT, Math.cos(a) * r1, Math.sin(a) * r1);
    const Y = T.clone().sub(F), len = Y.length() * IN; Y.normalize();
    const Z = V(0, -Math.sin(a), Math.cos(a)), X = new THREE.Vector3().crossVectors(Y, Z);
    const key = back ? 'b' : 'f';
    const s = mesh(geos[key] || (geos[key] = spoke(len)), m.wheel, w);
    s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    s.position.copy(F).add(T).multiplyScalar(0.5 * IN);
    // the spoke shoe: a steel socket round the spoke's top and a plate on the bosom, riveted through the
    // felloe; at a joint (every second spoke) the plate is longer and spans it, holding the dowel
    const joint = i % 2 === 0;
    mesh(new THREE.BoxGeometry((FW - 0.5) * IN, 0.2 * IN, (joint ? 5.2 : 3.6) * IN), m.darkSteel, w, at(rF - 0.1, a), [a, 0, 0]);
    mesh(new THREE.CylinderGeometry(1.32 * IN, 1.4 * IN, 1.3 * IN, 14).scale(0.78, 1, 1), m.darkSteel, w, at(rF - 0.8, a, xT), [a, 0, 0]);
    for (const dt of joint ? [-1.9, -0.9, 0.9, 1.9] : [-1.1, 1.1]) {
      const b = a + dt / rF;
      for (const sx of [-1, 1]) shoeRivets.push({ p: V(...at(rF + 0.75, b, sx * FW / 2)), n: V(sx, 0, 0) });
    }
  }
  rivets(w, m.darkSteel, shoeRivets, 0.24 * IN);
  // the spokes' feet packed solid between the flanges
  mesh(latheX([[3.1, -3.65], [6.25, -3.65], [6.25, 1.75], [3.1, 1.75], [3.1, -3.65]], 42), m.wheel, w);
  // the nave: back flange and pipe box in one casting (inner end into the dust excluder on the axletree),
  // front flange, the bearing screwed on the pipe box, the drag washer and the dust cap: manganese
  // bronze, but painted over with the rest of the wheel in service (Plates IX–XI show no bright metal)
  const nave = m.paint;
  mesh(latheX([[2.45, -7.4], [3.1, -7.4], [3.35, -7.0], [3.35, -5.35], [6.55, -5.35], [6.8, -5.1], [6.8, -3.95], [6.45, -3.65], [3.15, -3.65], [3.15, 1.75], [3.05, 3.0], [2.45, 3.0], [2.45, -7.4]], 48), nave, w);
  mesh(latheX([[3.05, 1.75], [6.45, 1.75], [6.45, 2.65], [6.1, 2.95], [4.0, 2.95], [3.6, 3.3], [3.05, 3.3], [3.05, 1.75]], 48), nave, w);
  mesh(latheX([[2.95, 3.3], [3.4, 3.3], [3.4, 4.9], [2.95, 4.9], [2.95, 3.3]], 32), nave, w);          // bearing
  mesh(latheX([[2.3, 4.9], [3.7, 4.9], [3.7, 5.3], [2.3, 5.3], [2.3, 4.9]], 32), m.darkSteel, w);          // drag washer
  mesh(latheX([[0, 5.3], [3.05, 5.3], [3.05, 5.85], [2.85, 6.1], [2.75, 8.2], [2.5, 9.3], [2.0, 10.0], [1.2, 10.4], [0, 10.5]], 32), nave, w);   // dust cap
  for (const s of [-1, 1]) mesh(cylX(0.22 * IN, 0.4 * IN, 8), m.darkSteel, w, [5.6 * IN, s * 3.05 * IN, 0]);   // its two pins
  // nave bolts: between the spokes' feet, nutted front and back alternately, round heads the other end
  for (let i = 0; i < 14; i++) {
    const a = (i + 0.5) * step, front = i % 2 === 0;
    mesh(cylX(0.32 * IN, 9.0 * IN, 8), m.darkSteel, w, at(5.0, a, -1.2));
    mesh(cylX(0.62 * IN, 0.55 * IN, 6), m.darkSteel, w, at(5.0, a, front ? 3.22 : -5.62));                   // nut
    mesh(cylX(0.58 * IN, 0.38 * IN, 12), m.darkSteel, w, at(5.0, a, front ? -5.53 : 3.14));                  // head
  }
  // the linch pin through the arm's end, behind the dust cap's pins, its ring hanging below
  mesh(new THREE.CylinderGeometry(0.28 * IN, 0.28 * IN, 7.4 * IN, 8), m.steel, w, [7.0 * IN, -0.3 * IN, 0]);
  mesh(new THREE.CylinderGeometry(0.5 * IN, 0.5 * IN, 0.35 * IN, 10), m.steel, w, [7.0 * IN, 3.55 * IN, 0]);
  mesh(new THREE.TorusGeometry(0.85 * IN, 0.16 * IN, 6, 16).rotateY(Math.PI / 2), m.steel, w, [7.0 * IN, -4.85 * IN, 0]);
  return w;
}

// a plate along a polyline in plan: stations { z, x (centre of the plate), yTop, yBot } in inches; t
// thick (inches), outer side +1 or −1 for which face carries the rivet rows
export function sidePlate(stations, t) {
  const pos = [], idx = [];
  const n = stations.length;
  const pt = (s, dx, y) => [(s.x + dx) * IN, y * IN, s.z * IN];
  // per station: four corners (outer-top, outer-bot, inner-bot, inner-top)
  for (const s of stations) {
    pos.push(...pt(s, t / 2, s.yTop), ...pt(s, t / 2, s.yBot), ...pt(s, -t / 2, s.yBot), ...pt(s, -t / 2, s.yTop));
  }
  for (let i = 0; i < n - 1; i++) {
    const a = i * 4, b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      idx.push(a + k, b + k, b + k2, a + k, b + k2, a + k2);
    }
  }
  idx.push(0, 2, 3, 0, 1, 2);
  const e = (n - 1) * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals();
  // uv from position, for the paint texture
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getZ(i) * 1.3; uv[i * 2 + 1] = (p.getY(i) + p.getX(i)) * 1.3; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// a flat plate through three or more points given in inches (in order round its edge), double-sided
export function plateIn(parent, mat, pts) { return quadPlate(parent, mat, pts.map(([x, y, z]) => v(x, y, z))); }
export const ds = (m, k) => { if (k === 'paint' && m.paintDS) return m.paintDS; const key = k + 'DS'; if (!m[key]) { m[key] = m[k].clone(); m[key].side = THREE.DoubleSide; } return m[key]; };
// a side profile (z, y in inches) extruded across x (inches, centre and thickness)
export function profileX(pts, x, t) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z * IN, y * IN)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t * IN, bevelEnabled: true, bevelThickness: 0.12 * IN, bevelSize: 0.12 * IN, bevelSegments: 1, curveSegments: 10 });
  // shape (z, y) in its xy plane, extruded along +z: turn it so the shape's x is the world z
  // (x ← −depth keeps the winding: a plain swap of axes would mirror it)
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, (x + t / 2) * IN, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  return g;
}

export function buildHow6(m) {
  opticMaterials(m);
  m.cordite = m.cordite || new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.95, map: m.canvas.map });
  const gun = {};
  const root = new THREE.Group(); root.name = 'how6';
  const body = new THREE.Group(); root.add(body);

  // ---------------- axletree and wheels ----------------
  // 1st class "B" No. 306: a forged body in bearings under the front of the trail, cranked up at each end
  // to the arms the wheels run on.
  const A = H6.axleY, half = H6.track / 2;
  mesh(new THREE.BoxGeometry(32 * IN, 3.6 * IN, 4.2 * IN), m.paint, body, [0, 19.8 * IN, 0]);
  for (const s of [-1, 1]) {
    const crank = mesh(new THREE.BoxGeometry(3.2 * IN, 12.5 * IN, 4.0 * IN), m.paint, body, [s * 17.6 * IN, 25 * IN, 0], [0, 0, s * 0.12]);
    crank.castShadow = true;
    mesh(cylX(2.3 * IN, (half - 19) * IN, 20), m.steel, body, [s * (19 + (half - 19) / 2) * IN, A * IN, 0]);   // the arm
    mesh(cylX(3.2 * IN, 3.0 * IN, 20), m.paint, body, [s * 21 * IN, A * IN, 0]);                          // shoulder
    mesh(cylX(3.6 * IN, 1.3 * IN, 24), m.paint, body, [s * (half - 7.95) * IN, A * IN, 0]);              // dust excluder, round the pipe box's inner end
    const w = buildWheel6(m);
    w.position.set(s * half * IN, A * IN, 0);
    if (s < 0) w.scale.x = -1;
    body.add(w); (gun.wheels = gun.wheels || []).push(w);
  }

  // ---------------- the trail ----------------
  // Two nickel-steel side brackets, a transom at the front, top and bottom plates at the rear. In plan the
  // trail is about 32 in wide between the wheels, widens to about 43 in where the top plate begins, and
  // narrows to about 12½ in at the spade; in elevation it falls from 27 in at the front to the eye.
  const S = [
    { z: -22, x: 16, yTop: 27, yBot: 20.5 },
    { z: 4, x: 16, yTop: 27.5, yBot: 20.5 },
    { z: 30, x: 16.2, yTop: 27, yBot: 17.5 },
    { z: 52, x: 19, yTop: 23, yBot: 14.6 },
    { z: 74, x: 21.2, yTop: 18.8, yBot: 11.4 },
    { z: 100, x: 15.4, yTop: 13.7, yBot: 7.6 },
    { z: 122, x: 9.4, yTop: 9.2, yBot: 2.6 },
    { z: 136, x: 6.0, yTop: 6.6, yBot: 0.4 },
  ];
  const trailMat = m.paint;
  for (const s of [-1, 1]) {
    const g = sidePlate(S.map((p) => ({ ...p, x: s * p.x })), 0.55);
    mesh(g, trailMat, body);
    // rivets along the top and bottom flanges (angle irons), on the outer face
    const pts = [];
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], n = Math.max(2, Math.round((b.z - a.z) / 3.2));
      for (let k = 0; k < n; k++) {
        const t = k / n, z = a.z + (b.z - a.z) * t, x = s * (a.x + (b.x - a.x) * t + 0.3);
        const yT = a.yTop + (b.yTop - a.yTop) * t, yB = a.yBot + (b.yBot - a.yBot) * t;
        pts.push({ p: v(x, yT - 0.9, z), n: V(s, 0, 0) }, { p: v(x, yB + 0.9, z), n: V(s, 0, 0) });
      }
    }
    rivets(body, m.paint, pts, 0.3 * IN);
    // the top and bottom flanges: angle irons along each edge, inside
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1];
      for (const [ya, yb, dy] of [[a.yTop, b.yTop, -0.6], [a.yBot, b.yBot, 0.6]]) {
        const p0 = v(s * (a.x - 1.1), ya + dy, a.z), p1 = v(s * (b.x - 1.1), yb + dy, b.z);
        const len = p0.distanceTo(p1);
        const bar = mesh(new THREE.BoxGeometry(2.0 * IN, 0.45 * IN, len), m.paint, body);
        bar.position.copy(p0).add(p1).multiplyScalar(0.5);
        bar.quaternion.setFromUnitVectors(V(0, 0, 1), p1.clone().sub(p0).normalize());
      }
    }
  }
  // the transom at the front, pierced for the saddle's pivot
  mesh(new THREE.BoxGeometry(31.5 * IN, 6.5 * IN, 4 * IN), m.paint, body, [0, 23.8 * IN, -20 * IN]);
  // the top plate, from where the trail is widest back to the end, with two slats across it so the
  // loading numbers do not slip, and the bottom plate under it
  const topAt = (z) => { for (let i = 0; i < S.length - 1; i++) if (z <= S[i + 1].z) { const a = S[i], b = S[i + 1], t = (z - a.z) / (b.z - a.z); return { x: a.x + (b.x - a.x) * t, yTop: a.yTop + (b.yTop - a.yTop) * t, yBot: a.yBot + (b.yBot - a.yBot) * t }; } return S[S.length - 1]; };
  {
    const zs = [74, 86, 100, 112, 122, 130, 136];
    for (const [key, dy] of [['yTop', 0.2], ['yBot', -0.2]]) {
      for (let i = 0; i < zs.length - 1; i++) {
        const a = topAt(zs[i]), b = topAt(zs[i + 1]);
        plateIn(body, ds(m, 'paint'), [[-a.x, a[key] + dy, zs[i]], [a.x, a[key] + dy, zs[i]], [b.x, b[key] + dy, zs[i + 1]], [-b.x, b[key] + dy, zs[i + 1]]]);
      }
    }
    // the curved front edge of the top plate, where the trail is open ahead of it for the recoiling breech
    const a = topAt(74);
    mesh(new THREE.BoxGeometry(2 * a.x * IN, 1.2 * IN, 1.2 * IN), m.paint, body, [0, (a.yTop - 0.4) * IN, 74 * IN]);
    // slats
    for (const z of [88, 110]) {
      const t = topAt(z);
      const sl = mesh(new THREE.BoxGeometry((2 * t.x - 6) * IN, 0.6 * IN, 1.4 * IN), m.darkSteel, body, [0, (t.yTop + 0.5) * IN, z * IN]);
      sl.rotation.x = Math.atan2(4.6, 22) * 0.95;
    }
    // housing clips for the compressor, the cradle clamp's brackets (Plate VIII "A" and "B")
    for (const [z, dx] of [[82, 7], [96, 7], [104, 6]]) for (const s of [-1, 1]) {
      const t = topAt(z);
      mesh(new THREE.BoxGeometry(2.0 * IN, 1.1 * IN, 2.4 * IN), m.darkSteel, body, [s * dx * IN, (t.yTop + 0.7) * IN, z * IN], [Math.atan2(4.6, 22), 0, 0]);
    }
  }
  // the trail eye, with its preserving clip, the lifting handles and the handspike sockets at the end
  const end = topAt(136);
  mesh(new THREE.BoxGeometry(9 * IN, 5.5 * IN, 9 * IN), m.paint, body, [0, 3.6 * IN, 140 * IN]);
  mesh(new THREE.TorusGeometry(2.4 * IN, 0.9 * IN, 10, 24).rotateX(Math.PI / 2), m.darkSteel, body, [0, 3.2 * IN, (H6.eyeZ - 0.5) * IN]);
  for (const s of [-1, 1]) {
    mesh(new THREE.TorusGeometry(2.2 * IN, 0.35 * IN, 8, 16, Math.PI).rotateY(Math.PI / 2), m.darkSteel, body, [s * (end.x + 1.2) * IN, 6.0 * IN, 128 * IN]);
    mesh(cylZ(1.1 * IN, 4.5 * IN, 12), m.darkSteel, body, [s * 3.2 * IN, 6.8 * IN, 135 * IN], [0.2, 0, 0]);   // handspike socket
  }
  // the spade, beneath the trail's end: a wide blade sunk 13½ in into the ground, its wings swept back
  for (const s of [-1, 1]) {
    plateIn(body, ds(m, 'paint'), [[s * 4, 2.6, 120], [s * 24, 2.0, 133], [s * 23, -6, 131], [s * 3, -13.5, 129]]);
    plateIn(body, ds(m, 'darkSteel'), [[s * 4, 2.6, 121.2], [s * 24, 2.0, 134.2], [s * 23, -6, 132.2], [s * 3, -13.5, 130.2]]);
    const rib = mesh(new THREE.BoxGeometry(0.6 * IN, 9 * IN, 7 * IN), m.paint, body, [s * 12 * IN, -1.5 * IN, 131 * IN]);
    rib.rotation.set(0.25, -s * 0.55, 0);
  }

  // ---------------- brakes ----------------
  // Swinging-arm brakes, each side on its own: an arm pivoted on the trail's side bracket carries a cast
  // iron block against the tyre; a screw drawn through a nut by a handwheel pulls it on (Plate XII).
  // (Approximate in detail: placed from Plates VII and VIII.)
  for (const s of [-1, 1]) {
    const pivot = v(s * 17.2, 21.5, -4), shoe = v(s * half, 15.2, -26.0 + 0.5);
    const arm = mesh(new THREE.BoxGeometry(1.6 * IN, 2.2 * IN, pivot.distanceTo(shoe)), m.paint, body);
    arm.position.copy(pivot).add(shoe).multiplyScalar(0.5);
    arm.quaternion.setFromUnitVectors(V(0, 0, 1), shoe.clone().sub(pivot).normalize());
    const blk = mesh(new THREE.BoxGeometry(5.2 * IN, 2.0 * IN, 7 * IN), m.darkSteel, body, [s * half * IN, 15.0 * IN, -26.2 * IN]);
    blk.lookAt(V(s * half * IN, A * IN, 0)); blk.rotateX(Math.PI / 2);
    // the screw and its handwheel ahead of the wheel
    const hw = buildHandwheel(m, 3.4 * IN);
    hw.position.set(s * 25 * IN, 29 * IN, -19 * IN);
    hw.rotation.y = -Math.PI / 2; hw.rotation.x = 0;
    body.add(hw);
    const sc0 = v(s * 25, 29, -17), sc1 = v(s * 24, 21, 2);
    const sc = mesh(cylZ(0.55 * IN, sc0.distanceTo(sc1), 8), m.steel, body);
    sc.position.copy(sc0).add(sc1).multiplyScalar(0.5);
    sc.quaternion.setFromUnitVectors(V(0, 0, 1), sc1.clone().sub(sc0).normalize());
  }

  // ---------------- the saddle (traverses on the trail) ----------------
  const trav = new THREE.Group();
  const pivotZ = -21 * IN;
  trav.position.set(0, 0, pivotZ);
  body.add(trav);
  const travIn = new THREE.Group(); travIn.position.set(0, 0, -pivotZ); trav.add(travIn);
  // two nickel-steel side pieces joined at the front by a curved transom; trunnion bearings with hinged
  // capsquares at their tops; at the rear, clips on the trail's side brackets
  const T = H6.trunnion;
  const sidePts = [[-28, 24.5], [-28, 31], [-22, 39], [-15, 46], [T.z - 3.5, T.y + 4.6], [T.z + 3.5, T.y + 4.6], [0, 46], [12, 41.5], [30, 39.5], [34, 35], [34, 27.8], [10, 27.8], [-8, 27.6]];
  for (const s of [-1, 1]) {
    mesh(profileX(sidePts, s * 11.6, 0.75), m.paint, travIn);
    // capsquare over the trunnion bearing
    mesh(cylX(4.3 * IN, 2.4 * IN, 24), m.paint, travIn, [s * 11.6 * IN, T.y * IN, T.z * IN]);
    mesh(new THREE.BoxGeometry(2.6 * IN, 1.2 * IN, 9.6 * IN), m.paint, travIn, [s * 11.6 * IN, (T.y + 4.1) * IN, T.z * IN]);
    for (const dz of [-3.6, 3.6]) mesh(cylX(0.55 * IN, 3.4 * IN, 6), m.darkSteel, travIn, [s * 11.6 * IN, (T.y + 4.8) * IN, (T.z + dz) * IN]);
    // a stiffening flange round the edge, and rivets
    const rv = [];
    for (let i = 0; i < 14; i++) rv.push({ p: v(s * 12.1, 30 + (i % 7) * 2.2, -20 + Math.floor(i / 7) * 34 + (i % 7) * 2), n: V(s, 0, 0) });
    for (let i = 0; i < 9; i++) rv.push({ p: v(s * 12.1, 30, -6 + i * 4), n: V(s, 0, 0) });
    rivets(travIn, m.paint, rv, 0.3 * IN);
    // the clip at the rear that runs on the trail's clip (the saddle's rear end slides across it)
    mesh(new THREE.BoxGeometry(3.4 * IN, 2.2 * IN, 5 * IN), m.darkSteel, travIn, [s * 12.6 * IN, 27.4 * IN, 31 * IN]);
  }
  // the curved front transom, with the traversing pivot: the side pieces are joined only at their front
  // ends (p. 15), so the space between them behind is open, for the cradle and the recoiling breech to
  // swing down into at high elevation
  mesh(new THREE.CylinderGeometry(12.4 * IN, 12.4 * IN, 7 * IN, 24, 1, true, -Math.PI / 2.3, Math.PI / 1.15).rotateY(Math.PI), m.paintDS || m.paint, travIn, [0, 28 * IN, -16 * IN]);
  mesh(cylZ(2.2 * IN, 3 * IN, 16).rotateX(Math.PI / 2), m.darkSteel, travIn, [0, 27.5 * IN, -21 * IN]);
  // the traversing scale on the trail's left bracket, read by a pointer on the saddle
  mesh(new THREE.BoxGeometry(0.3 * IN, 1.6 * IN, 6 * IN), m.brass, body, [-16.6 * IN, 27.2 * IN, 33 * IN]);

  // ---------------- elevating and traversing gear (on the left) ----------------
  // Elevating: an oblique shaft with a handwheel at its rear end, a worm and wheel and a pinion on the
  // elevating arc; one turn, one degree. Traversing: a screw from a bracket on the trail to a link nut on
  // the elevating gear case; one turn, a quarter of a degree (Plate XXIII; p. 16, p. 23).
  const gearCase = mesh(new THREE.BoxGeometry(5.2 * IN, 10 * IN, 9 * IN), m.paint, travIn, [-15.0 * IN, 38.5 * IN, 22 * IN]);
  gearCase.rotation.x = 0.15;
  mesh(cylX(3.6 * IN, 4.6 * IN, 24), m.paint, travIn, [-15.0 * IN, 41.5 * IN, 17.5 * IN]);          // worm-wheel cover
  {
    const s0 = v(-15.5, 37, 26), s1 = v(-19.5, 35.5, 39);
    const sh = mesh(cylZ(0.8 * IN, s0.distanceTo(s1), 10), m.steel, travIn);
    sh.position.copy(s0).add(s1).multiplyScalar(0.5);
    sh.quaternion.setFromUnitVectors(V(0, 0, 1), s1.clone().sub(s0).normalize());
    const ew = buildHandwheel(m, 4.6 * IN);
    ew.position.copy(s1);
    ew.quaternion.setFromUnitVectors(V(1, 0, 0), s1.clone().sub(s0).normalize());
    travIn.add(ew);
    gun.elevWheel = ew;
  }
  {
    const tw = buildHandwheel(m, 6.0 * IN);
    tw.position.set(-22.5 * IN, 30 * IN, 30.5 * IN);
    body.add(tw);
    gun.travWheel = tw;
    const sc = mesh(cylX(1.0 * IN, 7 * IN, 12), m.steel, body, [-18.5 * IN, 30 * IN, 30.5 * IN]);
    mesh(new THREE.BoxGeometry(3 * IN, 3.4 * IN, 3.4 * IN), m.paint, body, [-16.8 * IN, 29.6 * IN, 30.5 * IN]);
    sc.castShadow = true;
  }

  // ---------------- the cradle (elevates on its trunnions) ----------------
  const elev = new THREE.Group();
  elev.position.set(0, T.y * IN, T.z * IN);
  travIn.add(elev);
  // (the cradle's paint is this build's own, so that the cutaway can make it see-through)
  const cradleMat = m.paint.clone();
  // (cradle coordinates: z from the trunnions, y from the trunnion axis; it runs from 43 in ahead of the
  // trunnions to 62 in behind (Plate XV: 62.7 in from the trunnions to its rear end), its sides from just
  // under the howitzer down about 13 in.) In section it is not a box but a deep U that narrows to a rounded
  // keel, the buffer cylinder high in it and the recuperator's liquid cylinder low (Plate XXI, Fig. 1;
  // the end of the cradle with its cap off); the guideways run along the tops of its sides.
  const cz0 = -43, cz1 = 62, cy0 = -13.2, cw = 7.8;
  const OUT = [[8.3, -1.2], [8.3, -2.4], [7.8, -2.7], [7.8, -6.0], [7.2, -8.0], [6.0, -10.0], [4.5, -11.8], [2.6, -12.9], [0, -13.3]];
  const INN = [[7.0, -1.2], [7.0, -2.6], [7.2, -2.9], [7.2, -6.0], [6.6, -7.9], [5.5, -9.6], [4.1, -11.2], [2.3, -12.3], [0, -12.7]];
  // the buffer's and the recuperator's liquid cylinder's axes, below the trunnions (Plate XV, 1/8.5: the
  // upper bore's centre about 5.4 in down, the lower's about 9.6 in, each about 4 in across)
  const BUF = -5.4, LIQ = -9.6;
  const section = (pts, closed) => {
    const sh = new THREE.Shape();
    const L = pts.map(([x, y]) => [-x, y]), R = [...pts].reverse().map(([x, y]) => [x, y]);
    const outer = [...L, ...R.slice(1)];
    sh.moveTo(outer[0][0] * IN, outer[0][1] * IN);
    for (const [x, y] of outer.slice(1)) sh.lineTo(x * IN, y * IN);
    if (!closed) {
      // then the inside: down the right-hand side from its top to the keel and up the left-hand side,
      // so the outline is one simple U (an earlier order crossed itself and filled the U with triangles)
      const inner = [...INN, ...[...INN].reverse().slice(1).map(([x, y]) => [-x, y])];
      for (const [x, y] of inner) sh.lineTo(x * IN, y * IN);
    }
    sh.closePath();
    return sh;
  };
  const along = (shape, z0, z1, bevel = 0.15) => new THREE.ExtrudeGeometry(shape, { depth: (z1 - z0) * IN, bevelEnabled: bevel > 0, bevelThickness: bevel * IN, bevelSize: bevel * IN, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, z0 * IN);
  // full depth to about 53 in behind the trunnions; there the rear end is cut away on a slant up to the
  // slides at 62.7 in (Plate XV, 1/8.5: the slant about 9½ in long), which keeps the cradle clear of the
  // ground at high elevation
  mesh(along(section(OUT, false), cz0, 53.2), cradleMat, elev);
  {
    const g = new THREE.ExtrudeGeometry(section(OUT, false), { depth: (cz1 - 53.2) * IN, steps: 10, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, 53.2 * IN);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const zIn = pos.getZ(i) / IN, k = Math.min(1, Math.max(0, (zIn - 53.2) / (cz1 - 53.2)));
      const floor = (-13.3 + (13.3 - 2.2) * k) * IN;
      if (pos.getY(i) < floor) pos.setY(i, floor);
    }
    g.computeVertexNormals();
    mesh(g, cradleMat, elev);
  }
  // The guideways: a steel strip along the top of each side, on which the howitzer's guides slide (bright
  // where worn). Behind the breech the cradle runs on as an open trough (no top plate: the howitzer recoils
  // into it), the side plates' tops carrying the strips on as the "cradle slides" on which the loading
  // tray's frame rests, each with a small upturned stop at its end (Plates IX and X), and a lug beneath for
  // the cradle clamp's pins (p. 16). All of it lies clear of the recoiling breech ring (17.4 in across, its
  // axis 4.3 in above the trunnions: 7.05 in from the centre line at the strips' top) and of the hinge lug
  // under the carrier on the ring's right.
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.7 * IN, 0.25 * IN, (cz1 - cz0 - 1) * IN), m.steel, elev, [s * 7.6 * IN, -0.925 * IN, (cz0 + cz1) / 2 * IN]);
    mesh(new THREE.BoxGeometry(0.5 * IN, 0.25 * IN, (cz1 - 34) * IN), cradleMat, elev, [s * 8.2 * IN, -0.925 * IN, (34 + cz1) / 2 * IN]);
    mesh(new THREE.BoxGeometry(0.5 * IN, 0.38 * IN, 1.4 * IN), cradleMat, elev, [s * 8.2 * IN, -0.61 * IN, (cz1 - 0.7) * IN]);   // stop
  }
  mesh(new THREE.BoxGeometry(5 * IN, 1.8 * IN, 6 * IN), cradleMat, elev, [0, -14.0 * IN, 48 * IN]);   // (the clamp lug, 45–51 in behind the trunnions: Plate XV)
  for (const s of [-1, 1]) {
    // a recessed panel along the side and rows of rivets (Plate XI)
    mesh(new THREE.BoxGeometry(0.2 * IN, 3.2 * IN, 30 * IN), cradleMat, elev, [s * 7.92 * IN, -4.3 * IN, -18 * IN]);
    const rv = [];
    for (let z = cz0 + 3; z < cz1 - 1; z += 3.5) rv.push({ p: v(s * 8.33, -2.0, z), n: V(s, 0, 0) }, { p: v(s * 7.4, -7.6, z), n: V(s, -0.3, 0).normalize() });
    rivets(elev, cradleMat, rv, 0.28 * IN);
    // the trunnion and its roller bearing cap
    mesh(cylX(2.6 * IN, 4.0 * IN, 20), cradleMat, elev, [s * (cw + 2.4) * IN, 0, 0]);
    mesh(cylX(3.2 * IN, 0.8 * IN, 20), m.darkSteel, elev, [s * (cw + 4.4) * IN, 0, 0]);
  }
  // the front cap, closing the cradle to the same section (its top kept below the muzzle, which overhangs
  // it): the buffer's piston rod and the recuperator's ram are fixed to it, with a door for charging the
  // recuperator; the gravity tank in front on the left (Plate VIII "E"); a ring beneath for the rear
  // draught link (Plate VII)
  const CAP = [[8.8, -2.2], [8.3, -2.9], ...OUT.slice(3).map(([x, y]) => [x + 0.5, y - 0.4])];
  mesh(along(section(CAP, true), cz0 - 9, cz0 - 0.5, 0.4), cradleMat, elev);   // (its rear face clear of the guide ring at run-out)
  mesh(new THREE.BoxGeometry(6 * IN, 5 * IN, 0.6 * IN), cradleMat, elev, [0, -7.6 * IN, (cz0 - 9.6) * IN]);
  for (const [x, y] of [[-2.4, -5.6], [2.4, -5.6], [-2.4, -9.6], [2.4, -9.6]]) mesh(cylZ(0.5 * IN, 0.5 * IN, 6), m.darkSteel, elev, [x * IN, y * IN, (cz0 - 10) * IN]);
  for (const [x, y, r] of [[0, BUF, 1.6], [0, LIQ, 1.4]]) mesh(cylZ(r * IN, 1.4 * IN, 6), m.darkSteel, elev, [x * IN, y * IN, (cz0 - 9.8) * IN]);   // nuts, piston rod and ram
  mesh(new THREE.TorusGeometry(1.5 * IN, 0.5 * IN, 8, 16).rotateY(Math.PI / 2), m.darkSteel, elev, [0, -15.0 * IN, (cz0 - 5) * IN]);
  mesh(new THREE.BoxGeometry(2.6 * IN, 2.4 * IN, 4 * IN), cradleMat, elev, [0, -13.8 * IN, (cz0 - 5) * IN]);
  mesh(cylZ(3.0 * IN, 7 * IN, 20).rotateX(Math.PI / 2), cradleMat, elev, [-(cw + 3.4) * IN, -4.5 * IN, (cz0 - 3) * IN]);
  mesh(cylZ(0.9 * IN, 3 * IN, 12), cradleMat, elev, [-(cw + 1.4) * IN, -4.5 * IN, (cz0 - 3) * IN]);
  // the piston rod and the ram, fixed to the cap, run back inside the body's buffer and liquid cylinders to
  // the piston (Plate XV "D", about 15 in behind the trunnions) and the ram head ("W", 22–26 in): seen only in
  // front of the body as the howitzer recoils, and in the cutaway. At full recoil (54 in) both are still
  // inside the body.
  mesh(cylZ(0.9 * IN, (15 - cz0) * IN, 14), m.steel, elev, [0, BUF * IN, (cz0 + 15) / 2 * IN]);
  mesh(cylZ(1.68 * IN, 2.2 * IN, 24), m.steel, elev, [0, BUF * IN, 15 * IN], null, { cast: false });             // piston
  mesh(cylZ(1.45 * IN, (22 - cz0) * IN, 16), m.steel, elev, [0, LIQ * IN, (cz0 + 22) / 2 * IN]);
  mesh(cylZ(1.92 * IN, 4 * IN, 24), m.steel, elev, [0, LIQ * IN, 24 * IN], null, { cast: false });                // ram head
  // leather buffer pads at the front of the guideways, against which the howitzer's guides run up
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(1.3 * IN, 1.2 * IN, 0.7 * IN), m.leather, elev, [s * 7.2 * IN, -0.2 * IN, (cz0 - 0.2) * IN]);
  // depression stop: a wood block bolted under the front of the cradle
  mesh(new THREE.BoxGeometry(5 * IN, 4.2 * IN, 6 * IN), m.wheel, elev, [0, (cy0 - 2.0) * IN, (cz0 + 8) * IN]);
  // recoil scale on the left, in degrees of elevation (read by a pointer on the howitzer's guide ring)
  mesh(new THREE.BoxGeometry(0.2 * IN, 1.4 * IN, 28 * IN), m.brass, elev, [-(cw + 0.42) * IN, -2.6 * IN, -20 * IN]);
  // quick-loading gear on the right: the long hand lever along the cradle, its plunger and the cross
  // spindle (under the keel, clear of the recoiling body)
  {
    const p0 = v(cw + 1.2, -5.5, -26), p1 = v(cw + 1.6, -3.5, 40);
    const lever = mesh(new THREE.BoxGeometry(0.7 * IN, 1.5 * IN, p0.distanceTo(p1)), cradleMat, elev);
    lever.position.copy(p0).add(p1).multiplyScalar(0.5);
    lever.quaternion.setFromUnitVectors(V(0, 0, 1), p1.clone().sub(p0).normalize());
    mesh(new THREE.BoxGeometry(1.2 * IN, 3 * IN, 1.4 * IN), cradleMat, elev, [(cw + 2.2) * IN, -4.6 * IN, 43 * IN]);   // handle
    mesh(cylX(1.1 * IN, 3.2 * IN, 10), cradleMat, elev, [(cw + 1.4) * IN, -7 * IN, -24 * IN]);
    mesh(cylX(0.8 * IN, 9.5 * IN, 10), m.steel, elev, [0, -14.4 * IN, -16 * IN]);
    // the cut-off gear's rod and bracket on the right (Plate VIII "D")
    mesh(new THREE.BoxGeometry(0.8 * IN, 0.8 * IN, 30 * IN), m.steel, elev, [(cw + 0.6) * IN, -5.2 * IN, -22 * IN]);
    mesh(new THREE.BoxGeometry(2 * IN, 3 * IN, 4 * IN), cradleMat, elev, [(cw + 1.0) * IN, -5.2 * IN, -8 * IN]);
  }
  // the elevating arc on the left: a toothed quadrant round the trunnion, locked to the cradle by the
  // quick-loading gear's firing plunger, with the link for the sights' parallel motion
  {
    const arc = new THREE.Shape();
    arc.moveTo(0, 0);
    for (let i = 0; i <= 14; i++) { const a = -0.35 + i / 14 * 1.15; arc.lineTo(Math.sin(a) * 15.5 * IN, -Math.cos(a) * 15.5 * IN); }
    arc.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(arc, { depth: 1.0 * IN, bevelEnabled: false });
    g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));   // shape x → world z
    mesh(g, cradleMat, elev, [-(cw + 5.2) * IN, 0, 0]);
    mesh(new THREE.TorusGeometry(15.5 * IN, 0.45 * IN, 4, 30, 1.15).rotateY(Math.PI / 2).rotateX(-Math.PI / 2 + 0.35), m.darkSteel, elev, [-(cw + 4.7) * IN, 0, 0]);
  }

  // ---------------- the howitzer (recoils along the cradle) ----------------
  const recoil = new THREE.Group();
  elev.add(recoil);
  const zM = H6.muzzleZ - T.z, zB = zM + H6.length;      // muzzle and breech face, from the trunnions
  const by = H6.bore;
  const SCREW = 6;                                  // the breech screw's length (inches, ASSUMED from Plates II–IV)
  // the breech's hinge (Plates II and IV, read against the 17.4-in ring and the screw): the carrier's hinge
  // pin stands 9.3 in to the right of the bore's axis and 3.4 in ahead of the breech face
  const HX = 9.3, HZ = -3.4;

  // ---- the cutaway ----
  // gun.setCutaway(on) sections the howitzer along the bore's vertical plane, as the field howitzer's
  // cutaway does (src/howitzer.js): within a slab round the barrel (0 < x < 12 in, from 2 in ahead of the
  // muzzle to 2 in behind the breech face, from 9½ in above the bore down to below the buffer body's keel)
  // its right half is taken away, so nothing else in the scene is cut. That shows the bore and its
  // rifling, the chamber, the breech bush, the breech ring and its lug, and the buffer and recuperator body
  // with its four cylinders (the buffer above, the recuperator's liquid cylinder below, an air cylinder
  // either side; Plate XV), the piston rod and ram inside them. The breech screw, its pad and mushroom
  // head and the carrier's boss and lock are cut by the plane through the screw's own axis, which turns
  // with the carrier, so the screw shows in section shut or open (the carrier's right half, its knuckle
  // and the lever go with the cut, as do the hinge lugs). Flat section faces are drawn on the cut so the
  // steel and bronze read solid round the chamber, bore, vent and lock; the body is left hollow to show
  // its cylinders. The cradle turns see-through.
  // The planes are kept in the recoil group's and the carrier's frames (cutLocalR, cutLocalC) and carried
  // into the world by gun.updateCut(): gun.update() calls it while the cutaway is on; call it every frame
  // if the gun is moved by other means (its root placed, the carriage jumping on firing).
  const cutLocalR = [
    new THREE.Plane(V(-1, 0, 0), 0),                          // x > 0 …
    new THREE.Plane(V(1, 0, 0), -12.0 * IN),                  // … x < 12 in (the ring and its hinge lugs)
    new THREE.Plane(V(0, 1, 0), -(by + 9.5) * IN),            // below 9½ in over the bore
    new THREE.Plane(V(0, -1, 0), -13.5 * IN),                 // above the buffer body's keel
    new THREE.Plane(V(0, 0, -1), (zM - 2) * IN),              // behind the muzzle
    new THREE.Plane(V(0, 0, 1), -(zB + 2) * IN),              // ahead of the breech face
  ];
  const cutLocalC = [                                         // (carrier frame: the screw's axis at x = −HX)
    new THREE.Plane(V(-1, 0, 0), -HX * IN),                   // right of the screw's axis …
    new THREE.Plane(V(1, 0, 0), -3.5 * IN),                   // … to beyond the lever (the whole right half)
  ];
  const cutPlanesR = cutLocalR.map(() => new THREE.Plane()), cutPlanesC = cutLocalC.map(() => new THREE.Plane());
  const clipR = [], clipC = [];
  const sectioned = (list) => (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; c.clipIntersection = true; list.push(c); return c; };
  const CR = sectioned(clipR), CC = sectioned(clipC);
  const cPaint = CR(m.paint), cPaintB = CR(m.paintB), cDark = CR(m.darkSteel), cSteel = CR(m.steel), cBrass = CR(m.brass);
  const cBore = CR(m.boreSteel); cBore.name = 'bore';                       // (drawn only near the camera: src/bake.js)
  const cInside = CR(m.boreSteel);                                          // chamber and breech bush
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc8c1b1, metalness: 0.5, roughness: 0.52, side: THREE.DoubleSide });
  const capPad = new THREE.MeshStandardMaterial({ color: 0x8a7f6a, metalness: 0, roughness: 0.9, side: THREE.DoubleSide });
  // a flat face in the plane x = x0 (inches) from an outline of (z, y) points in inches, and holes
  const capYZ = (outline, mat, parent, x0, holes = []) => {
    const sh = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z * IN, y * IN)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z * IN, y * IN))));
    return mesh(new THREE.ShapeGeometry(sh).rotateY(-Math.PI / 2).translate(x0 * IN, 0, 0), mat, parent, null, null, { cast: false, receive: false });
  };
  const capsR = new THREE.Group(); capsR.visible = false; recoil.add(capsR);
  const internals = new THREE.Group(); internals.visible = false; recoil.add(internals);
  const CUT_X = -0.06;                               // (section faces drawn just inside the kept half, inches)

  // (hollow: the breech opening, about 4.1 in across the largest threads (ASSUMED), the chamber 6.45 in
  // across and 11.53 in long (p. 5), and the bore, lined by the rifled bore below)
  const prof = [   // [radius, distance from the muzzle] (inches), from Plate I
    [4.1, 87.55], [7.6, 87.55], [8.6, 87.0], [8.7, 85.5], [8.7, 80.0], [7.2, 79.6], [7.05, 70], [6.75, 50], [6.35, 30], [6.15, 22.2],
    [6.8, 22.0], [6.8, 10.2], [5.75, 10.0], [5.5, 4], [5.4, 0.6], [5.15, 0], [3.08, 0],
    [3.08, 87.55 - SCREW - 11.53 - 0.6], [3.3, 87.55 - SCREW - 11.53], [3.3, 87.55 - SCREW], [4.1, 87.55 - SCREW + 0.05], [4.1, 87.55],
  ];
  const howitzer = mesh(latheZ(prof.map(([r, d]) => [r * IN, (zM + d) * IN]), 56), cPaint, recoil, [0, by * IN, 0]);
  howitzer.name = 'howitzer';
  // its section: the profile above and below the bore's axis
  capYZ(prof.map(([r, d]) => [zM + d, by + r]), capMat, capsR, CUT_X);
  capYZ(prof.map(([r, d]) => [zM + d, by - r]), capMat, capsR, CUT_X);
  // where the shell leaves the muzzle (for firing)
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, by * IN, zM * IN); recoil.add(muzzle); gun.muzzle = muzzle;
  // the bore: 30 grooves, 0.05 in deep, a uniform twist of one turn in 15 calibres (p. 5); the chamber,
  // coned at its entrance; the breech bush, its threads interrupted (Welin: 8 threaded parts, 4 plain)
  {
    const boreLen = 87.55 - SCREW - 11.53 - 0.6;
    const bore = buildBore({ ...m, boreSteel: cBore }, { length: boreLen * IN, radius: 3.0 * IN, depth: 0.05 * IN, grooves: 30, turns: boreLen / 90 });
    bore.position.set(0, by * IN, (zM + boreLen) * IN);
    recoil.add(bore);
    mesh(latheZ([[3.25, 87.55 - SCREW], [3.25, 87.55 - SCREW - 11.53], [3.02, 87.55 - SCREW - 11.53 - 0.6]].map(([r, d]) => [r * IN, (zM + d) * IN]), 40), cInside, recoil, [0, by * IN, 0], null, { cast: false });
    mesh(latheZ([[4.05, 87.6], [4.05, 87.55 - SCREW]].map(([r, d]) => [r * IN, (zM + d) * IN]), 40), cInside, recoil, [0, by * IN, 0], null, { cast: false });
    for (let i = 0; i < 4; i++) {   // the four plain parts of the bush, between the threaded ones
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      mesh(new THREE.BoxGeometry(0.6 * IN, 0.35 * IN, (SCREW - 0.3) * IN), cDark, recoil, [Math.cos(a) * 3.95 * IN, (by + Math.sin(a) * 3.95) * IN, (zM + 87.55 - SCREW / 2) * IN], [0, 0, a]);
    }
    // the eye for a look down the bore: on its axis 14 in (0.36 m) behind the breech face
    gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, by * IN, (zB + 14) * IN); recoil.add(gun.boreEye);
  }
  // the muzzle face, bright where the paint has worn off
  mesh(new THREE.RingGeometry(3.0 * IN, 5.1 * IN, 40), cSteel, recoil, [0, by * IN, (zM - 0.02) * IN], [0, Math.PI, 0]);
  // the guides along the jacket, which rest and slide on the cradle's guideway strips (their undersides
  // 4.3 + 0.8 in below the bore, their outer edges over the strips), and the gunmetal side cover plates
  // joining the front and rear guides (painted over in service)
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(3.15 * IN, 1.28 * IN, (79.5 - 10.2) * IN), cPaintB, recoil, [s * 6.175 * IN, -0.14 * IN, (zM + (10.2 + 79.5) / 2) * IN]);
    mesh(new THREE.BoxGeometry(0.6 * IN, 3.2 * IN, (79 - 23) * IN), cPaintB, recoil, [s * 6.4 * IN, (by - 2.6) * IN, (zM + 51) * IN]);
    mesh(cylX(0.6 * IN, 0.8 * IN, 8), cBrass, recoil, [s * 6.8 * IN, (by - 1.2) * IN, (zM + 40) * IN]);   // lubricator plug
  }
  // the breech ring's lug beneath, carrying the buffer and recuperator body by two studs
  mesh(new THREE.BoxGeometry(9 * IN, 5 * IN, 7.6 * IN), cPaint, recoil, [0, (by - 9.8) * IN, (zM + 83.6) * IN]);
  capYZ([[zM + 79.8, by - 7.3], [zM + 87.4, by - 7.3], [zM + 87.4, by - 12.3], [zM + 79.8, by - 12.3]], capMat, capsR, CUT_X);
  for (const s of [-1, 1]) mesh(cylZ(1.1 * IN, 1.6 * IN, 12), cDark, recoil, [s * 2.6 * IN, (by - 10.6) * IN, (zM + 87.9) * IN]);
  // the buffer and recuperator body: one steel block bored for the buffer above, the liquid cylinder below
  // and an air cylinder either side, fixed to the breech ring's lug and recoiling with the howitzer inside
  // the cradle (Plate XV "B"); its section follows the cradle's, inside it. Its front end stops short of the
  // cradle's front cap at run-out, the stuffing boxes between.
  const zf = cz0 + 2.9, zr = zM + 87;
  {
    const BODY = [[6.5, -2.9], [6.5, -6.0], [5.9, -7.8], [4.9, -9.4], [3.5, -10.8], [1.9, -11.7], [0, -12.0]];
    const sh = new THREE.Shape();
    const pts = [...BODY.map(([x, y]) => [-x, y]), ...[...BODY].reverse().slice(1)];
    sh.moveTo(pts[0][0] * IN, pts[0][1] * IN); for (const [x, y] of pts.slice(1)) sh.lineTo(x * IN, y * IN); sh.closePath();
    mesh(new THREE.ExtrudeGeometry(sh, { depth: (zr - zf) * IN, bevelEnabled: true, bevelThickness: 0.4 * IN, bevelSize: 0.3 * IN, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, zf * IN), cPaint, recoil);
    // the guides on its sides that slide in the cradle's under guideways
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.5 * IN, 0.9 * IN, (zr - zf) * IN), cPaintB, recoil, [s * 6.75 * IN, -4.2 * IN, (zf + zr) / 2 * IN]);
    // the stuffing boxes at its front end, round the piston rod and the ram
    mesh(cylZ(1.6 * IN, 2.4 * IN, 16), cDark, recoil, [0, BUF * IN, (zf - 1.2) * IN]);
    mesh(cylZ(2.3 * IN, 2.4 * IN, 16), cDark, recoil, [0, LIQ * IN, (zf - 1.2) * IN]);
    // its cylinders, seen in the cutaway: simple bores (ASSUMED sizes, to fit the section: buffer 3½ in,
    // liquid cylinder 4 in, air cylinders 2.7 in)
    const tube = (r, x, y, z0, z1, mat) => mesh(new THREE.CylinderGeometry(r * IN, r * IN, (z1 - z0) * IN, 32, 1, true).rotateX(Math.PI / 2), mat, internals, [x * IN, y * IN, (z0 + z1) / 2 * IN], null, { cast: false });
    const oil = CR(new THREE.MeshStandardMaterial({ color: 0x6b4a1a, metalness: 0.35, roughness: 0.22 }));
    const liquid = CR(new THREE.MeshStandardMaterial({ color: 0x4f4636, metalness: 0.4, roughness: 0.25 }));
    const air = CR(new THREE.MeshStandardMaterial({ color: 0x9c9a92, metalness: 0.6, roughness: 0.35 }));
    tube(1.75, 0, BUF, zf + 0.2, zr - 4, oil);
    tube(2.0, 0, LIQ, zf + 0.2, zr - 2.5, liquid);
    for (const s of [-1, 1]) tube(1.35, s * 4.5, -6.6, zf + 3, zr - 3, air);
    for (const [y, r] of [[BUF, 1.75], [LIQ, 2.0]]) mesh(new THREE.CircleGeometry(r * IN, 32), oil, internals, [0, y * IN, (zr - (y === BUF ? 4 : 2.5)) * IN], [0, Math.PI, 0], { cast: false });   // bores' rear ends
  }
  // recoil indicator on the guide ring, left
  mesh(new THREE.BoxGeometry(1.2 * IN, 1.6 * IN, 2.2 * IN), m.steel, recoil, [-6.9 * IN, (by - 3) * IN, (zM + 16) * IN]);
  // the clinometer plane on the breech ring, right upper side
  mesh(new THREE.BoxGeometry(2.4 * IN, 0.3 * IN, 4 * IN), cSteel, recoil, [4.4 * IN, (by + 7.6) * IN, (zM + 83.5) * IN], [0, 0, -0.52]);
  // axis lines cut on top at breech and muzzle (a fine bright line)
  mesh(new THREE.BoxGeometry(0.08 * IN, 0.05 * IN, 6 * IN), cSteel, recoil, [0, (by + 8.72) * IN, (zM + 83.6) * IN]);

  // ---- the breech: a Welin screw on a bronze carrier hinged on the right, one lever on the right ----
  // Plates II–IV (general arrangement of the breech mechanism, read at about 70 px to the inch against
  // the ring and the screw): the carrier hinge pin H is upright, 9.3 in right of the bore's axis and
  // 3.4 in ahead of the breech face, in a lug above and a lug below on the ring's right side; the
  // carrier's weight rests on a bronze washer J on the lower lug (p. 7). The screw (8 threaded parts and
  // 4 plain, stepped, p. 7) turns on a pintle on the carrier's front. Pulling the lever to the rear turns
  // the screw a twelfth of a turn (unlocked: its threads into the bush's plain parts), then swings screw
  // and carrier out round the hinge to the right into the loading position, where the control arc holds
  // them (pp. 6–7). The stepped screw is short enough to swing straight out of its bush.
  // Open, the carrier stands 135° round (ASSUMED: the handbook gives no angle): the screw then lies out
  // beside the breech, its pad facing rearwards and outwards, its nearest point 11 in from the bore's axis
  // over the 30 in behind the face (so well clear of the 5.975-in shell and of the loading tray's trough
  // and of the tray's bearers, which a swing of less than about 130° would touch).
  const bz = zB;
  const SX = -HX, FZ = -HZ;                         // (carrier frame: the screw's axis; the breech face)
  {
    const z0 = bz - 6.6, z1 = bz - 0.2, dz = z1 - z0, zc = (z0 + z1) / 2;
    // upper lug
    mesh(new THREE.BoxGeometry((HX + 1.6 - 6.2) * IN, 2.8 * IN, dz * IN), cPaint, recoil, [(HX + 1.6 + 6.2) / 2 * IN, (by + 5.5) * IN, zc * IN]);
    // lower lug: a web from the ring and the pin's boss below it, kept above and outside the cradle's
    // side (the strips, slides and stops) so that it can recoil over them
    mesh(new THREE.BoxGeometry((HX + 1.6 - 7.2) * IN, 0.35 * IN, dz * IN), cPaint, recoil, [(HX + 1.6 + 7.2) / 2 * IN, (by - 4.475) * IN, zc * IN]);
    mesh(new THREE.BoxGeometry((HX + 1.6 - 8.6) * IN, 2.3 * IN, dz * IN), cPaint, recoil, [(HX + 1.6 + 8.6) / 2 * IN, (by - 5.45) * IN, zc * IN]);
    mesh(cylY(0.7 * IN, 13.6 * IN, 14), cDark, recoil, [HX * IN, (by + 0.15) * IN, (bz + HZ) * IN]);                 // hinge pin
    for (const y of [7.0, -6.65]) mesh(cylY(0.75 * IN, 0.3 * IN, 14), cDark, recoil, [HX * IN, (by + y) * IN, (bz + HZ) * IN]);
  }
  const carrier = new THREE.Group();
  carrier.position.set(HX * IN, by * IN, (bz + HZ) * IN);   // the hinge
  recoil.add(carrier);
  const capsC = new THREE.Group(); capsC.visible = false; carrier.add(capsC);
  const cB = CC(m.darkSteel), cS = CC(m.steel), cL = CC(m.leather), cBz = CC(m.bronze);
  // the carrier: a bronze casting (steel-grey in Plates IX–XI), a rounded housing over the screw's rear
  // end, swept across to the knuckle round the hinge pin, with the safety shutter, the axial vent's nut
  // and the firing lock at its centre and the crank shaft and lever at its right-hand end
  {
    const sh = new THREE.Shape();
    sh.moveTo(SX, -4.1); sh.lineTo(0.2, -4.1); sh.quadraticCurveTo(1.6, -4.1, 1.6, -2.7); sh.lineTo(1.6, 2.5);
    sh.quadraticCurveTo(1.6, 3.9, 0.2, 3.9); sh.lineTo(SX, 3.9); sh.absarc(SX, -0.1, 4.0, Math.PI / 2, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 3.1, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2, curveSegments: 12 });
    mesh(g.translate(0, 0, FZ + 0.2).scale(IN, IN, IN), cB, carrier);
  }
  mesh(cylY(1.55 * IN, 7.95 * IN, 18), cB, carrier, [0, -0.2 * IN, 0]);                                      // knuckle
  mesh(cylY(1.75 * IN, 0.12 * IN, 18), cBz, carrier, [0, -4.24 * IN, 0]);                                // bearing washer
  mesh(new THREE.BoxGeometry(3.4 * IN, 7.4 * IN, 4.0 * IN), cB, carrier, [-0.6 * IN, -0.15 * IN, (FZ - 1.85) * IN]);   // web to the knuckle
  mesh(latheZ([[0, 4.6], [3.3, 4.6], [3.6, 4.3], [3.6, 3.2], [0, 3.2]].map(([r, z]) => [r * IN, (FZ + z) * IN]), 36), cB, carrier, [SX * IN, 0, 0]);   // boss
  mesh(cylZ(1.6 * IN, 0.9 * IN, 20), cS, carrier, [SX * IN, 0, (FZ + 5.05) * IN]);                           // vent axial nut
  mesh(new THREE.BoxGeometry(2.4 * IN, 3.2 * IN, 2.9 * IN), cB, carrier, [SX * IN, 0.4 * IN, (FZ + 6.95) * IN]);   // lock, in its slide box
  mesh(cylX(1.25 * IN, 1.2 * IN, 16), cB, carrier, [1.0 * IN, -1.0 * IN, (FZ + 1.6) * IN]);                 // crank shaft bearing
  // the breech screw on the pintle, turned a twelfth of a turn to unlock: stepped threads interrupted in
  // four places; the obturator pad and the axial vent's mushroom head in front (pp. 7, 9), which do not turn
  const screw = new THREE.Group();
  screw.position.set(SX * IN, 0, 0);
  carrier.add(screw);
  mesh(cylZ(3.95 * IN, (SCREW - 0.1) * IN, 40), cS, screw, [0, 0, (FZ - SCREW / 2) * IN]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    mesh(new THREE.BoxGeometry(2.2 * IN, 0.5 * IN, (SCREW - 0.6) * IN), cB, screw, [Math.cos(a) * 3.8 * IN, Math.sin(a) * 3.8 * IN, (FZ - SCREW / 2) * IN], [0, 0, a + Math.PI / 2]);
  }
  mesh(cylZ(3.15 * IN, 1.1 * IN, 32), cL, carrier, [SX * IN, 0, (FZ - SCREW - 0.55) * IN]);                        // the pad
  mesh(latheZ([[0, -SCREW - 1.1], [2.6, -SCREW - 1.1], [2.6, -SCREW - 1.55], [2.2, -SCREW - 1.8], [0, -SCREW - 1.85]].map(([r, z]) => [r * IN, (FZ + z) * IN]), 32), cS, carrier, [SX * IN, 0, 0]);   // mushroom head
  // their section (in the carrier: the plane through the screw's axis), the axial vent along the middle
  {
    const z = (d) => FZ + d, vent = (a, b) => [[z(a), -0.2], [z(b), -0.2], [z(b), 0.2], [z(a), 0.2]];
    capYZ([[z(-0.05), -3.95], [z(-SCREW + 0.05), -3.95], [z(-SCREW + 0.05), 3.95], [z(-0.05), 3.95]], capMat, capsC, SX + CUT_X, [vent(-0.3, -SCREW + 0.3)]);
    capYZ([[z(-SCREW - 0.02), -3.15], [z(-SCREW - 1.08), -3.15], [z(-SCREW - 1.08), 3.15], [z(-SCREW - 0.02), 3.15]], capPad, capsC, SX + CUT_X, [vent(-SCREW - 0.2, -SCREW - 0.9)]);
    capYZ([[z(-SCREW - 1.12), -2.6], [z(-SCREW - 1.55), -2.6], [z(-SCREW - 1.8), -2.2], [z(-SCREW - 1.84), 0], [z(-SCREW - 1.8), 2.2], [z(-SCREW - 1.55), 2.6], [z(-SCREW - 1.12), 2.6]], capMat, capsC, SX + CUT_X, [vent(-SCREW - 1.25, -SCREW - 1.65)]);
    // the carrier's section: its body, the boss, the vent axial nut and the lock (bronze and steel)
    const capBz = new THREE.MeshStandardMaterial({ color: 0xb39a6c, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide });
    capYZ([[z(0.05), -4.1], [z(3.45), -4.1], [z(3.45), -3.6], [z(4.3), -3.6], [z(4.6), -3.3], [z(4.6), -1.6], [z(5.5), -1.6], [z(5.5), -1.2], [z(8.4), -1.2], [z(8.4), 2.0], [z(5.5), 2.0], [z(5.5), 1.6], [z(4.6), 1.6], [z(4.6), 3.3], [z(4.3), 3.6], [z(3.45), 3.6], [z(3.45), 3.9], [z(0.05), 3.9]], capBz, capsC, SX + CUT_X, [vent(0.3, 5.3)]);
  }
  // the lever: on the crank shaft at the carrier's right-hand end, beside the hinge; shut, it lies up and
  // forwards along the ring's right side with its grip above the ring (Plate X); pulled to the rear it
  // unlocks the screw, and the carrier then swings round to the right with it
  const lever = new THREE.Group();
  lever.position.set(2.25 * IN, -1.0 * IN, (FZ + 1.6) * IN);
  carrier.add(lever);
  mesh(cylX(1.0 * IN, 1.2 * IN, 16), cB, lever);                                       // its boss on the crank shaft
  const LV = v(0.3, 11.0, -7.6), LD = LV.clone().normalize();
  {
    const bar = mesh(new THREE.BoxGeometry(1.0 * IN, 0.8 * IN, LV.length()), cS, lever);
    bar.position.copy(LV).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(V(0, 0, 1), LD);
    const grip = mesh(cylZ(0.6 * IN, 3.4 * IN, 12), cB, lever);                         // the grip, its catch inside
    grip.position.copy(LV).addScaledVector(LD, -1.7 * IN);
    grip.quaternion.setFromUnitVectors(V(0, 0, 1), LD);
  }
  gun.breechCarrier = carrier; gun.breechScrew = screw; gun.breechLever = lever;

  // ---------------- the sights ----------------
  // On the left, as far back as possible: the rocking-bar sight, moved through the same angle as the
  // howitzer by a parallel motion from the elevating arc, its cross-levelling gear, and the No. 5 carrier
  // with the No. 7 dial sight; the eyepiece 4 ft 9¾ in up (p. 23). On the right, the No. 1 dial sight on a
  // pillar on the saddle. (Plates VII, VIII, XXIII–XXVI.)
  const sightPivot = new THREE.Group();
  sightPivot.position.set(-15.8 * IN, 44 * IN, 31 * IN);
  travIn.add(sightPivot);
  mesh(new THREE.BoxGeometry(2.8 * IN, 9.5 * IN, 3.2 * IN), m.paint, travIn, [-15.8 * IN, 39.4 * IN, 31 * IN]);   // sight bracket on the saddle
  const rocking = new THREE.Group(); sightPivot.add(rocking);
  mesh(new THREE.BoxGeometry(2.4 * IN, 7.4 * IN, 5.4 * IN), m.paint, rocking, [0, 3.4 * IN, 0]);               // the oscillating bracket and range gear
  mesh(cylX(2.9 * IN, 1.2 * IN, 28), m.paint, rocking, [-1.6 * IN, 4.4 * IN, -0.6 * IN]);                     // range drum
  mesh(cylX(2.95 * IN, 0.8 * IN, 28), m.brass, rocking, [-2.4 * IN, 4.4 * IN, -0.6 * IN]);
  mesh(new THREE.BoxGeometry(1.8 * IN, 0.9 * IN, 2 * IN), m.brass, rocking, [0, 7.5 * IN, 1.2 * IN]);         // cross level
  const dial = buildDialSight(m);
  dial.position.set(0, 7.9 * IN, 0.6 * IN);
  rocking.add(dial);
  // the parallel rod from the elevating arc's link to the top of the sight bracket
  {
    const r0 = v(-15.2, 49.5, -6), r1 = v(-15.6, 50.2, 30);
    const rod = mesh(cylZ(0.45 * IN, r0.distanceTo(r1), 8), m.steel, travIn);
    rod.position.copy(r0).add(r1).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(V(0, 0, 1), r1.clone().sub(r0).normalize());
    gun.sightRod = rod;
  }
  // the No. 1 dial sight on its pillar on the right
  mesh(cylY(1.1 * IN, 15 * IN), m.paint, travIn, [17.4 * IN, 45.5 * IN, -2 * IN]);
  mesh(new THREE.BoxGeometry(6.5 * IN, 2 * IN, 3 * IN), m.paint, travIn, [14.2 * IN, 38.5 * IN, -2 * IN]);
  const dial1 = buildDialSight(m);
  dial1.position.set(17.4 * IN, 53.0 * IN, -2 * IN);
  travIn.add(dial1);
  // leather cases for the sights on the saddle
  mesh(new THREE.BoxGeometry(3 * IN, 6 * IN, 7 * IN), m.leather, travIn, [-13.6 * IN, 32 * IN, 8 * IN]);
  mesh(new THREE.BoxGeometry(3 * IN, 6 * IN, 7 * IN), m.leather, travIn, [13.6 * IN, 32 * IN, 8 * IN]);

  // ---------------- stores carried on the trail ----------------
  // a rammer, the piassava brush on its stave, two handspikes and the loading tray (p. 13); placed along
  // the trail's sides. (Their exact lengths and stowage are not in the handbook: ASSUMED.)
  {
    const stave = (len, r, mat, a, b) => { const g = mesh(cylZ(r * IN, len * IN, 8), mat, body); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize()); return g; };
    stave(84, 0.9, m.wheel, v(-20.6, 18.2, 54), v(-8.2, 8.6, 134));                 // rammer stave (elm head, ash stave)
    mesh(cylZ(2.9 * IN, 5 * IN, 18), m.wheel, body, [-20.9 * IN, 18.6 * IN, 51 * IN], [0.13, 0.15, 0]);
    stave(55.5, 0.75, m.wheel, v(20.6, 18.2, 60), v(11.4, 10.4, 113.5));             // end stave, No. 17: 4 ft 7½ in, 1¼ in (p. 60)
    mesh(cylZ(3.2 * IN, 7 * IN, 14), m.canvas, body, [21.2 * IN, 18.8 * IN, 56 * IN], [0.13, -0.15, 0]);   // piassava brush
    stave(60, 1.1, m.wheel, v(-20.2, 15.6, 60), v(-10, 7.2, 122));                  // handspike
    stave(60, 1.1, m.wheel, v(20.2, 15.6, 66), v(10, 7.2, 126));                    // handspike
  }

  // ---------------- points the detachment works at (src/heavy/crew6.js) ----------------
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x * IN, y * IN, z * IN); parent.add(o); return o; };
  gun.anchors = {
    breech: anchor(recoil, 0, by, zB),                         // the centre of the breech face
    lock: anchor(carrier, SX, 0.4, FZ + 8.0),                   // the firing lock, where the lanyard hooks on
    lever: (() => { const o = new THREE.Object3D(); o.position.copy(LV).addScaledVector(LD, -1.7 * IN); lever.add(o); return o; })(),   // the breech lever's grip
    ql: anchor(elev, cw + 2.4, -4.6, 43.5),                     // the quick-loading gear's hand lever
    slideL: anchor(elev, -7.6, -1.6, 50), slideR: anchor(elev, 7.6, -1.6, 50),   // the cradle slides behind the breech
    sightEye: (() => { const o = new THREE.Object3D(); o.position.copy(dial.position).add(new THREE.Vector3(0, 0.086, 0.1)); rocking.add(o); return o; })(),
    clino: anchor(rocking, 0, 7.5, 1.2),                        // the sight clinometer's level (No. 1 lays for elevation)
    elevWheel: gun.elevWheel, travWheel: gun.travWheel,
    // (for the part labels)
    barrel: anchor(recoil, 0, by + 7.5, zM + 40), cradle: anchor(elev, -7.9, -7, -20), frontCap: anchor(elev, 0, -9, cz0 - 9.5),
    body: anchor(recoil, 0, -12, zM + 60), saddle: anchor(travIn, -12.2, 40, 10), dial7: anchor(rocking, 0, 12, 0.6), dial1: anchor(travIn, 17.4, 58, -2),
    trail: anchor(body, -15, 18, 90), spade: anchor(body, -14, 1, 132), wheel: anchor(body, -(half + 4), A, 0), brake: anchor(body, half - 2, 15, -26),
  };
  gun.trailTop = (zIn) => topAt(zIn).yTop;                     // the trail's top plate's height (inches) at zIn
  // a point on the bore's axis d metres behind the breech face (−d: into the chamber), in the world
  gun.borePoint = (d, out = new THREE.Vector3()) => recoil.localToWorld(out.set(0, by * IN, zB * IN + d));
  gun.boreQuat = (out = new THREE.Quaternion()) => recoil.getWorldQuaternion(out);
  gun.dims = { by: by * IN, zB: zB * IN, T: TRUNNION.clone() };

  // ---------------- poses ----------------
  // State, applied by update() (the names bake.js puts a gun through to find its moving parts):
  // qeDeg elevation, travDeg traverse (±4°), recoilPos 0–1 of the recoil, breechT 0–1 of the breech open.
  // The breech opens in two movements of the one lever (pp. 6–7): breechT 0–0.3 the lever comes back and
  // the screw turns its twelfth of a turn on the pintle (unlocked by 0.22); 0.2–1 screw and carrier swing
  // round the hinge to the right, BREECH_OPEN radians at 1. Closing runs the same way back.
  gun.root = root; gun.body = body; gun.trav = trav; gun.elev = elev; gun.recoil = recoil; gun.sight = rocking;
  gun.qeDeg = 0; gun.travDeg = 0; gun.recoilPos = 0; gun.breechT = 0; gun.cutaway = false;
  const BREECH_OPEN = THREE.MathUtils.degToRad(135), LEVER_PULL = 1.2, ss = THREE.MathUtils.smoothstep;
  gun.update = () => {
    const e = THREE.MathUtils.degToRad(gun.qeDeg);
    elev.rotation.x = e;
    // the sights follow the elevating arc through the parallel motion, not the cradle: when the
    // quick-loading gear drops the howitzer to load, "no movement of the sights takes place" (p. 25)
    rocking.rotation.x = THREE.MathUtils.degToRad(gun.arcDeg ?? gun.qeDeg);
    trav.rotation.y = -THREE.MathUtils.degToRad(THREE.MathUtils.clamp(gun.travDeg, -4, 4));
    recoil.position.z = gun.recoilPos * recoilLength(gun.qeDeg);
    const t = gun.breechT;
    lever.rotation.x = LEVER_PULL * ss(t, 0, 0.3);
    screw.rotation.z = (Math.PI / 6) * ss(t, 0, 0.22);
    carrier.rotation.y = BREECH_OPEN * ss(t, 0.2, 1);
    if (gun.cutaway) gun.updateCut();
  };
  // ---------------- the cutaway (see "the cutaway" above) ----------------
  // gun.setCutaway(on): section the howitzer, breech and buffer body, show the section faces and the
  // body's cylinders, and make the cradle see-through. gun.cutaway says whether it is on.
  // gun.updateCut(): carry the section planes to where the recoiling parts and the carrier now are; call
  // it each frame while the cutaway is on (gun.update() does, for changes made through it).
  gun.updateCut = () => {
    recoil.updateWorldMatrix(true, false);
    cutLocalR.forEach((p, i) => cutPlanesR[i].copy(p).applyMatrix4(recoil.matrixWorld));
    carrier.updateWorldMatrix(true, false);
    cutLocalC.forEach((p, i) => cutPlanesC[i].copy(p).applyMatrix4(carrier.matrixWorld));
  };
  gun.setCutaway = (on) => {
    gun.cutaway = !!on;
    capsR.visible = capsC.visible = internals.visible = gun.cutaway;
    cradleMat.transparent = gun.cutaway;
    cradleMat.opacity = gun.cutaway ? 0.16 : 1;
    cradleMat.depthWrite = !gun.cutaway;
    cradleMat.needsUpdate = true;
    // (after baking, the cradle's paint is one merged mesh on the cradle group)
    elev.traverse((o) => { if (o.isMesh && o.material === cradleMat) o.castShadow = !gun.cutaway; });
    for (const mt of clipR) { mt.clippingPlanes = gun.cutaway ? cutPlanesR : null; mt.needsUpdate = true; }
    for (const mt of clipC) { mt.clippingPlanes = gun.cutaway ? cutPlanesC : null; mt.needsUpdate = true; }
    if (gun.cutaway) gun.updateCut();
  };
  gun.setElev = (deg) => { gun.qeDeg = deg; gun.update(); };
  gun.setTrav = (deg) => { gun.travDeg = THREE.MathUtils.clamp(deg, -4, 4); gun.update(); };
  gun.setRecoil = (k) => { gun.recoilPos = k; gun.update(); };
  gun.setBreech = (k) => { gun.breechT = k; gun.update(); };
  gun.keep = [gun.elevWheel, gun.travWheel, ...gun.wheels];     // turned by hand, later; the wheels roll
  gun.wheelR = H6.wheelR * IN;
  gun.update();
  return gun;
}

export function cylY(r, len, segs = 12) { return new THREE.CylinderGeometry(r, r, len, segs); }

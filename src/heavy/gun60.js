// Ordnance, B.L. 60-pr. Mk I on Carriage, Field, B.L. 60-pr. Mk I: the heavy batteries' gun, built from
// primitives at true scale (metres). Same conventions as the 6-in howitzer (src/heavy/how6.js): the gun
// points along −Z, +X is the right-hand side seen from behind the breech, the ground is y = 0 with the
// spade buried, the axle is at z = 0, and the bore's axis is at x = 0.
//
// Every figure is from docs/research-60pdr.md, which gives the source of each. The principal ones:
//   · the War Office *Handbook for the 60-pr. B.L. Gun, Mark I* (1909): Plate I (the gun, dimensioned,
//     1/24), Plate III (the Mk I carriage in elevation and plan, 1/24; read on a 6-in grid from the axle,
//     to about an inch), Plate VII (the sights), the dimension table (p. 14)
//   · the 1921 handbook (Mks I–I** on the Mk I and III carriages): the mechanisms, the wheel, weights
//   · the *Section Gun Drill* (1912, reprinted 1915)
// In brief:
//   · the gun: 168.05 in long, 5-in bore of 32 calibres, wire-wound, a breech ring 15.9 in across with a
//     crosshead on top for the buffer's piston rod and the two running-out rods; a single-motion screw
//     breech, four threaded parts, hinged on the right, opened by one pull of the lever
//   · above it, in the cradle's front and rear collars, its recoil system: the hydraulic buffer in the
//     middle and a spring case either side, three cylinders over the barrel, which is the 60-pounder's look;
//     a long, constant recoil, about 55 in, at every elevation; 21° 30′ elevation, 5° depression
//   · a carriage body, pivoted at its front left of the trail's centre (the gun stands about 2 in left of
//     the carriage), on a saddle that slides along the trail (run back for the march, forward to fire)
//   · a box trail, parallel-sided, about 32 in wide, open over its middle so the breech can recoil down
//     into it, a chequered footboard inside for the loading number, a fixed spade and the trail eye
//   · wheels 5 ft high, fourteen spokes, 6-in tyres (the same pattern as the 6-in howitzer's), track 62 in
//   · the oscillating (rocking-bar) sight at the left rear of the cradle, carrying the No. 7 dial sight;
//     the tangent and fore sights on the right
//   · no shield
//
// Hierarchy: root → body (axle, wheels, trail, saddle, brakes, traversing gear) → trav (the carriage body;
//   pivots at its front on the saddle) → elev (cradle and recoil cylinders; turns on the trunnions) →
//   recoil (gun, crosshead and rods) → carrier (the breech screw)
import * as THREE from 'three';
import { mesh, latheZ, cylX, cylZ, rivets, buildHandwheel } from '../gun.js';
import { opticMaterials, buildDialSight, buildBore } from '../optics.js';
import { buildWheel6, sidePlate, plateIn, ds, profileX, cylY } from './how6.js';

const IN = 0.0254;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const v = (x, y, z) => V(x * IN, y * IN, z * IN);

// Dimensions (inches): research-60pdr.md, "Measured from H60-1909 Plate III"
export const H60 = {
  wheelR: 30, axleY: 30, track: 62,      // track: the table's 5 ft 2 in (the plan measures 58.4: unresolved)
  CX: 2.2,                               // the carriage's centre, right of the gun's axis (plan: 1.5–2.7 in)
  boreY: 52.4,                           // the bore's axis above the ground (table: 4 ft 4.4 in)
  trunnion: { z: -10, y: 53.0 },         // on the cradle's front collar, about 0.6 in above the bore (Plate III)
  muzzleZ: -122.5, length: 168.05,       // run out: muzzle 122.5 in ahead of the axle, breech face 45.5 behind
  recoil: 55,                            // average working recoil (1921: 55 in; 60.775 metal to metal), constant
  elevMax: 21.5, depMax: 5,
  spadeZ: 116.4, spadeDepth: 9.7, eyeZ: 133.5,
  loadAngle: 5,                          // ("4 brings the gun to a convenient position for loading": ASSUMED 5°)
};
export const RECOIL60 = H60.recoil * IN;

// ---------------- the shell and cartridge ----------------
// From H60-1909 Plates XX and XXI (1/3 scale, read at about 83 px to the inch). Common lyddite, Mk II (the Mk III
// the same outside): 60 lb, 19.05 in long to the flat top of the head, 4.97 in across the body and 5.125 over the
// driving band; the head struck with an 11.16-in radius (the plate's figure), tangent to the body 13.47 in up
// from the base and cut flat at the fuze hole's bush, 2.0 in across. Shrapnel Mk I: 15.28 in long, the head of the
// same radius from 10.32 in up, cut flat at 2.6 in across for its time fuze. The driving band 0.6 to 2.1 in up
// from the base on both. The head runs straight to the flat: no neck.
// The fuzes are not drawn on the plates. In 1916 the lyddite shell took a percussion fuze (the No. 100 is named
// in the 1916 reduced-charge table; the No. 101 with a gaine also served): drawn as the 6-in's No. 101, a short
// dome (ASSUMED in its proportions). The shrapnel's time and percussion fuze No. 83: a cone of graduated time
// rings with a rounded cap, its proportions read from the Royal Laboratory's drawing of the No. 83 Mk II
// (ASSUMED within about a tenth of an inch: no dimensioned drawing found). Markings as the 6-in's (yellow H.E.
// with a red head band; shrapnel the lead grey the demonstration's 18-pr shrapnel has: ASSUMED). Base at z = 0,
// nose to −Z.
export function buildShell60(m, kind = 'he') {
  const g = new THREE.Group(), r = 4.97 / 2, R = 11.16;
  // the outline: a rounded base edge, the parallel body, and the head struck with radius R from the tangent
  // point to the flat at radius rf, so that its length is what the plate draws (L)
  const make = (L, rf) => {
    const head = Math.sqrt(R * R - (R - r + rf) ** 2), shoulder = L - head;
    const pts = [[0, 0], [r - 0.12, 0], [r - 0.03, -0.12], [r, -0.3], [r, -shoulder]];
    for (let i = 1; i <= 14; i++) {
      const dz = head * i / 14;
      pts.push([(r - R) + Math.sqrt(R * R - dz * dz), -(shoulder + dz)]);
    }
    pts.push([0, -L]);
    return { geo: latheZ(pts.map(([a, b]) => [a * IN, b * IN]), 40), shoulder };
  };
  const he = new THREE.Group(), sh = new THREE.Group(); g.add(he, sh);
  const H = make(19.05, 1.0);
  const heBody = mesh(H.geo, m.shellHE, he);
  // the red band on the head, filled (just above the tangent point)
  const hb = (z) => (r - R) + Math.sqrt(R * R - (z - H.shoulder) ** 2);
  mesh(latheZ([[hb(H.shoulder + 0.4) + 0.01, -(H.shoulder + 0.4)], [hb(H.shoulder + 1.3) + 0.01, -(H.shoulder + 1.3)]].map(([a, b]) => [a * IN, b * IN]), 40), m.redBand, he);
  mesh(latheZ([[0.98, -19.05], [1.0, -19.25], [0.95, -19.9], [0.7, -20.45], [0.38, -20.75], [0, -20.8]].map(([a, b]) => [a * IN, b * IN]), 24), m.brass, he);
  const S = make(15.28, 1.3);
  // shrapnel: black, a red band round the head (filled) and its nose painted red (Treatise on Ammunition,
  // 1915); the common lyddite shell has the red band only (no band round the body: lyddite)
  mesh(S.geo, m.shellBlack || m.shellBody, sh);
  {
    const sb = (z) => (r - R) + Math.sqrt(R * R - (z - S.shoulder) ** 2);
    mesh(latheZ([[sb(S.shoulder + 0.4) + 0.01, -(S.shoulder + 0.4)], [sb(S.shoulder + 1.3) + 0.01, -(S.shoulder + 1.3)]].map(([a, b]) => [a * IN, b * IN]), 40), m.redBand, sh);
    mesh(latheZ([[sb(14.4) + 0.01, -14.4], [sb(15.0) + 0.01, -15.0], [1.3, -15.28], [0, -15.28]].map(([a, b]) => [a * IN, b * IN]), 40), m.redBand, sh);
  }
  mesh(latheZ([[1.28, -15.28], [1.3, -15.5], [1.24, -16.6], [1.02, -17.6], [0.68, -18.35], [0.4, -18.7], [0, -18.78]].map(([a, b]) => [a * IN, b * IN]), 28), m.brass, sh);
  for (const z of [-16.0, -16.9]) mesh(cylZ(1.25 * IN, 0.06 * IN, 28), m.darkSteel, sh, [0, 0, z * IN]);   // the joins of the time rings
  mesh(cylZ((5.125 / 2) * IN, 1.5 * IN, 40), m.copper, g, [0, 0, -1.35 * IN]);           // driving band
  g.userData.setKind = (k) => { g.userData.kind = k; he.visible = k !== 'shrapnel'; sh.visible = k === 'shrapnel'; heBody.material = k === 'gas' ? (m.shellGas || m.shellHE) : m.shellHE; };
  g.userData.setKind(kind);
  return g;
}
// Cartridge, full charge (H60-1909 p. 24, Plate XVIII): 9 lb 7 oz of cordite M.D. in a silk bag with four
// braid hoops, an igniter at each end, not more than 17 in long and 4.3 in across. The reduced charge
// (4 lb 15 oz 6 dr, a blue band) is not dimensioned: 10 in long, ASSUMED. Base at z = 0.
export function buildCartridge60(m, reduced = false) {
  const g = new THREE.Group();
  const silk = m.cordite || m.canvas;
  const seam = m.seam || (m.seam = new THREE.MeshStandardMaterial({ color: 0x8a7a58, roughness: 0.95 }));
  const L = reduced ? 10 : 16.6, R = 2.1;
  mesh(latheZ([[0, 0.1], [R - 0.25, 0.1], [R, -0.3], [R, -(L - 0.3)], [R - 0.25, -L], [0, -L]].map(([a, b]) => [a * IN, b * IN]), 24), silk, g);
  for (let i = 1; i <= 4; i++) mesh(cylZ((R + 0.03) * IN, 0.25 * IN, 24), seam, g, [0, 0, -(L * i / 5) * IN]);   // braid hoops
  if (reduced) mesh(cylZ((R + 0.04) * IN, 0.8 * IN, 24), m.blueBand || (m.blueBand = new THREE.MeshStandardMaterial({ color: 0x2d4a78, roughness: 0.6 })), g, [0, 0, -(L / 2) * IN]);
  for (const z of [0.18, -(L + 0.08)]) mesh(cylZ(1.0 * IN, 0.2 * IN, 18), m.redBand, g, [0, 0, z * IN]);   // igniters
  return g;
}

export function buildGun60(m) {
  opticMaterials(m);
  m.cordite = m.cordite || new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.95, map: m.canvas.map });
  const gun = {};
  const root = new THREE.Group(); root.name = 'gun60';
  const body = new THREE.Group(); root.add(body);
  const CX = H60.CX, A = H60.axleY, half = H60.track / 2;

  // ---------------- axletree and wheels ----------------
  // 1st class "B" No. 3, tubular, carried in manganese-bronze brackets on the trail's sides, with dust
  // excluders; a draught link at its centre for engine draught (1921 p. 12)
  mesh(cylX(2.4 * IN, (2 * half - 14) * IN, 20), m.steel, body, [CX * IN, A * IN, 0]);
  mesh(new THREE.BoxGeometry(5 * IN, 3 * IN, 4 * IN), m.darkSteel, body, [CX * IN, (A - 3.5) * IN, -2.5 * IN]);   // draught link
  for (const s of [-1, 1]) {
    mesh(cylX(3.5 * IN, 1.3 * IN, 24), m.paint, body, [(CX + s * (half - 7.95)) * IN, A * IN, 0]);   // dust excluder
    const w = buildWheel6(m);
    w.position.set((CX + s * half) * IN, A * IN, 0);
    if (s < 0) w.scale.x = -1;
    body.add(w); (gun.wheels = gun.wheels || []).push(w);
  }

  // ---------------- the trail ----------------
  // A box trail: two parallel side brackets joined by transoms, top and bottom plates, angle-steel stays
  // outside (1921 p. 12). In elevation (Plate III) it falls about 15° from 38½ in up at the front, where it
  // takes the axletree, to the ground some 96 in behind the axle; its sole then runs along the ground to the
  // spade, and the trail eye stands out behind. Its top is open from the saddle back to the gun rest's
  // transom, for the breech recoiling at high elevation, with the footboard inside.
  const S = [
    { z: -14, yTop: 38.7, yBot: 25.5 },
    { z: 10, yTop: 32.2, yBot: 19.5 },
    { z: 40, yTop: 24.1, yBot: 12.0 },
    { z: 96, yTop: 8.9, yBot: 0.2 },
    { z: 117, yTop: 8.6, yBot: 0.2 },
  ];
  const TW = 15.75;                                    // the sides' centre planes from the carriage's centre
  const at = (z) => { for (let i = 0; i < S.length - 1; i++) if (z <= S[i + 1].z) { const a = S[i], b = S[i + 1], t = (z - a.z) / (b.z - a.z); return { yTop: a.yTop + (b.yTop - a.yTop) * t, yBot: a.yBot + (b.yBot - a.yBot) * t }; } return S[S.length - 1]; };
  for (const s of [-1, 1]) {
    mesh(sidePlate(S.map((p) => ({ ...p, x: CX + s * TW })), 0.5), m.paint, body);
    const pts = [];
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], n = Math.max(2, Math.round((b.z - a.z) / 3.0));
      for (let k = 0; k < n; k++) {
        const t = k / n, z = a.z + (b.z - a.z) * t, x = CX + s * (TW + 0.3);
        pts.push({ p: v(x, a.yTop + (b.yTop - a.yTop) * t - 1.0, z), n: V(s, 0, 0) }, { p: v(x, a.yBot + (b.yBot - a.yBot) * t + 1.0, z), n: V(s, 0, 0) });
      }
    }
    rivets(body, m.paint, pts, 0.3 * IN);
    // angle irons along the top and bottom edges, inside
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1];
      for (const [ya, yb, dy] of [[a.yTop, b.yTop, -0.6], [a.yBot, b.yBot, 0.6]]) {
        const p0 = v(CX + s * (TW - 1.1), ya + dy, a.z), p1 = v(CX + s * (TW - 1.1), yb + dy, b.z);
        const bar = mesh(new THREE.BoxGeometry(2.0 * IN, 0.45 * IN, p0.distanceTo(p1)), m.paint, body);
        bar.position.copy(p0).add(p1).multiplyScalar(0.5);
        bar.quaternion.setFromUnitVectors(V(0, 0, 1), p1.clone().sub(p0).normalize());
      }
    }
    // vertical stiffeners on the outer face (Plate III: at the rear sighting step and behind it)
    for (const z of [66, 72]) { const t = at(z); mesh(new THREE.BoxGeometry(0.6 * IN, (t.yTop - t.yBot) * IN, 2.2 * IN), m.paint, body, [(CX + s * (TW + 0.5)) * IN, (t.yTop + t.yBot) / 2 * IN, z * IN]); }
    // the axletree brackets: manganese bronze, round the axletree on the trail's sides
    plateIn(body, ds(m, 'paint'), [[CX + s * (TW + 0.5), 38.5, -14], [CX + s * (TW + 0.5), 38.5, 6], [CX + s * (TW + 0.5), 22, 8], [CX + s * (TW + 0.5), 22, -14]]);
    mesh(cylX(4.2 * IN, 1.6 * IN, 24), m.paint, body, [(CX + s * (TW + 1.0)) * IN, A * IN, 0]);
  }
  // transoms: at the front (pierced for the axletree), under the saddle's rear slide, and at the front of
  // the rear top plate (about 100 in behind the axle, Plate III plan); the end plate over the spade
  for (const z of [-13.7, 29, 100.3, 116.7]) { const t = at(z); mesh(new THREE.BoxGeometry((2 * TW - 0.5) * IN, (t.yTop - t.yBot) * IN, 0.6 * IN), m.paint, body, [CX * IN, (t.yTop + t.yBot) / 2 * IN, z * IN]); }
  // the front top plate (over the axletree) and the rear top plate (over the spade), and the bottom plate
  // from the saddle's rear back to the end
  const sheet = (z0, z1, key, dy) => { const a = at(z0), b = at(z1); plateIn(body, ds(m, 'paint'), [[CX - TW, a[key] + dy, z0], [CX + TW, a[key] + dy, z0], [CX + TW, b[key] + dy, z1], [CX - TW, b[key] + dy, z1]]); };
  sheet(-14, 6, 'yTop', 0.15); sheet(100, 117, 'yTop', 0.15);
  sheet(-14, 29, 'yBot', -0.15); sheet(29, 117, 'yBot', -0.15);
  // the chequered footboard, with its battens, "on which the loading numbers stand" (1921 p. 12): inside
  // the trail behind the saddle (Plate III plan: about 28 to 46 in behind the axle)
  {
    const z0 = 30, z1 = 50, a = at(z0), b = at(z1), y0 = a.yBot + 1.6, y1 = b.yBot + 1.6;
    const chequer = m.chequer || (m.chequer = m.darkSteel.clone());
    plateIn(body, ds(m, 'darkSteel'), [[CX - TW + 0.8, y0, z0], [CX + TW - 0.8, y0, z0], [CX + TW - 0.8, y1, z1], [CX - TW + 0.8, y1, z1]]);
    for (let k = 1; k < 5; k++) { const z = z0 + (z1 - z0) * k / 5, y = y0 + (y1 - y0) * k / 5; mesh(new THREE.BoxGeometry((2 * TW - 2) * IN, 0.6 * IN, 1.2 * IN), chequer, body, [CX * IN, (y + 0.3) * IN, z * IN]); }
    gun.footboardY = (zIn) => (y0 + (y1 - y0) * (zIn - z0) / (z1 - z0)) * IN;
  }
  // the trail eye: a forged lug behind the end plate, rising a little, with its eye (Plate III)
  mesh(new THREE.BoxGeometry(5 * IN, 3 * IN, 17 * IN), m.paint, body, [CX * IN, 6.6 * IN, 125.5 * IN], [-0.05, 0, 0]);
  mesh(new THREE.TorusGeometry(2.1 * IN, 0.95 * IN, 10, 22).rotateX(Math.PI / 2), m.darkSteel, body, [CX * IN, 6.4 * IN, H60.eyeZ * IN]);
  mesh(new THREE.BoxGeometry(3 * IN, 1.4 * IN, 9 * IN), m.paint, body, [CX * IN, 3.4 * IN, 121 * IN], [0.55, 0, 0]);   // the stay beneath
  // lifting handles on the rear top plate, and the handspike sockets through the sides
  for (const s of [-1, 1]) {
    mesh(new THREE.TorusGeometry(2.6 * IN, 0.35 * IN, 8, 16, Math.PI).rotateY(Math.PI / 2), m.darkSteel, body, [(CX + s * 7) * IN, 8.8 * IN, 110 * IN]);
    mesh(cylX(1.0 * IN, 2.0 * IN, 12), m.darkSteel, body, [(CX + s * (TW + 0.9)) * IN, 4.6 * IN, 104 * IN]);
  }
  // the spade: fixed, under the end of the trail, its blade 9.7 in into the ground at 116.4 in (Plate III);
  // its width is not given (24 in, ASSUMED, within the trail)
  plateIn(body, ds(m, 'paint'), [[CX - 13, 0.4, 114.2], [CX + 13, 0.4, 114.2], [CX + 11, -H60.spadeDepth, H60.spadeZ], [CX - 11, -H60.spadeDepth, H60.spadeZ]]);
  plateIn(body, ds(m, 'darkSteel'), [[CX - 13, 0.4, 115.0], [CX + 13, 0.4, 115.0], [CX + 11, -H60.spadeDepth, H60.spadeZ + 0.8], [CX - 11, -H60.spadeDepth, H60.spadeZ + 0.8]]);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.6 * IN, 7 * IN, 4 * IN), m.paint, body, [(CX + s * 8) * IN, -2.5 * IN, 117.5 * IN], [0.2, 0, 0]);
  // the gun rest (F) and the gun clamp (A) are for the march: the rest is taken off to fire (1921 p. 22),
  // which leaves the trail open back to the rear top plate for the breech recoiling at full elevation
  // (about 3 in clear of the bottom plate at 21½°); the clamp's strap lies folded at the side
  mesh(new THREE.BoxGeometry(2.5 * IN, 0.4 * IN, 10 * IN), m.leather, body, [(CX + 10) * IN, 9.1 * IN, 108 * IN]);
  // the sighting steps: the front steps outside the trail's sides ahead of the axletree (D), the rear step
  // on the left at the centre (C), where the layer stands
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(6 * IN, 0.5 * IN, 9 * IN), m.darkSteel, body, [(CX + s * (TW + 4.5)) * IN, 22 * IN, -18 * IN]);
  mesh(new THREE.BoxGeometry(7 * IN, 0.5 * IN, 9 * IN), m.darkSteel, body, [(CX - TW - 4.5) * IN, 12.5 * IN, 59 * IN]);
  for (const dz of [-3.5, 3.5]) mesh(new THREE.BoxGeometry(4.5 * IN, 0.6 * IN, 0.6 * IN), m.darkSteel, body, [(CX - TW - 2.4) * IN, 14.6 * IN, (59 + dz) * IN], [0, 0, -0.5]);

  // ---------------- brakes ----------------
  // A swinging channel-steel arm each side, a cast-iron block on the tyre, a screwed rod and a
  // leather-rimmed handwheel at the front, bearing in the axletree bracket (1921 p. 13; 1909 Plate VI)
  for (const s of [-1, 1]) {
    const x = CX + s * half;
    const pivot = v(CX + s * (TW + 2), 26, -6), shoe = v(x, 12.5, -24.5);
    const arm = mesh(new THREE.BoxGeometry(1.6 * IN, 2.2 * IN, pivot.distanceTo(shoe)), m.paint, body);
    arm.position.copy(pivot).add(shoe).multiplyScalar(0.5);
    arm.quaternion.setFromUnitVectors(V(0, 0, 1), shoe.clone().sub(pivot).normalize());
    const blk = mesh(new THREE.BoxGeometry(5.2 * IN, 2.0 * IN, 7 * IN), m.darkSteel, body, [x * IN, 12.2 * IN, -25.2 * IN]);
    blk.lookAt(V(x * IN, A * IN, 0)); blk.rotateX(Math.PI / 2);
    const hw = buildHandwheel(m, 3.6 * IN);
    hw.position.set((CX + s * (TW + 4)) * IN, 31 * IN, -17 * IN);
    hw.rotation.y = -Math.PI / 2;
    body.add(hw);
    const sc0 = v(CX + s * (TW + 4), 31, -16), sc1 = v(CX + s * (TW + 3), 22, 2);
    const sc = mesh(cylZ(0.55 * IN, sc0.distanceTo(sc1), 8), m.steel, body);
    sc.position.copy(sc0).add(sc1).multiplyScalar(0.5);
    sc.quaternion.setFromUnitVectors(V(0, 0, 1), sc1.clone().sub(sc0).normalize());
  }

  // ---------------- the saddle ----------------
  // Front and rear slides joined by side bars; it clips over the flanged tops of the trail's sides and is
  // locked to them in the firing position by a tapered bolt each side (E); the carriage body is pivoted on
  // its front slide, left of the trail's centre, and traverses on its rear slide (1921 pp. 12–14)
  const sTop = (z) => at(z).yTop;
  for (const s of [-1, 1]) {
    const x = CX + s * TW;
    const p0 = v(x, sTop(-13) + 1.3, -13), p1 = v(x, sTop(30) + 1.3, 30);
    const bar = mesh(new THREE.BoxGeometry(3.2 * IN, 2.6 * IN, p0.distanceTo(p1)), m.paint, body);
    bar.position.copy(p0).add(p1).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(V(0, 0, 1), p1.clone().sub(p0).normalize());
    mesh(cylX(0.9 * IN, 3.0 * IN, 10), m.steel, body, [(x + s * 1.8) * IN, (sTop(-8) + 1.0) * IN, -8 * IN]);   // locking bolt (E)
  }
  const slope = Math.atan2(S[0].yTop - S[2].yTop, S[2].z - S[0].z);
  mesh(new THREE.BoxGeometry((2 * TW + 3) * IN, 2.6 * IN, 7 * IN), m.paint, body, [CX * IN, (sTop(-9) + 1.4) * IN, -9 * IN], [slope, 0, 0]);   // front slide
  mesh(new THREE.BoxGeometry((2 * TW + 3) * IN, 2.6 * IN, 6 * IN), m.paint, body, [CX * IN, (sTop(27) + 1.4) * IN, 27 * IN], [slope, 0, 0]);   // rear slide
  mesh(new THREE.BoxGeometry(0.3 * IN, 1.4 * IN, 7 * IN), m.brass, body, [(CX - 6) * IN, (sTop(27) + 3.0) * IN, 27 * IN], [slope, 0, 0]);   // traversing scale

  // ---------------- the carriage body (traverses on the saddle) ----------------
  const trav = new THREE.Group();
  const pivotZ = -9;
  trav.position.set(0, (sTop(pivotZ) + 2.7) * IN, pivotZ * IN);
  body.add(trav);
  const travIn = new THREE.Group(); travIn.position.set(0, -(sTop(pivotZ) + 2.7) * IN, -pivotZ * IN); trav.add(travIn);
  // two side frames, triangular (1909: "triangular frames"), from the trunnion bearings down to the
  // saddle's slides, joined by transoms; the cradle meets the front transom at full elevation (Plate III)
  const T = H60.trunnion, BW = 13.8;
  const frame = [[-15, 41.6], [-15, 50.5], [-12.8, T.y + 3.6], [-7.2, T.y + 3.6], [-4.8, 54.0], [28.5, 37.0], [28.5, 32.6], [24, 31.6]];
  for (const s of [-1, 1]) {
    mesh(profileX(frame, s * BW, 0.8), m.paint, travIn);
    // the trunnion bearing and its sliding capsquare
    mesh(cylX(3.7 * IN, 2.6 * IN, 24), m.paint, travIn, [s * BW * IN, T.y * IN, T.z * IN]);
    mesh(new THREE.BoxGeometry(2.8 * IN, 1.2 * IN, 8.4 * IN), m.paint, travIn, [s * BW * IN, (T.y + 3.6) * IN, T.z * IN]);
    for (const dz of [-3.2, 3.2]) mesh(cylX(0.5 * IN, 3.4 * IN, 6), m.darkSteel, travIn, [s * BW * IN, (T.y + 4.2) * IN, (T.z + dz) * IN]);
    // rivets round the frame's edge, and the bollard for the drag rope when shifting the gun
    const rv = [];
    for (let i = 0; i < 12; i++) { const t = i / 11; rv.push({ p: v(s * (BW + 0.45), 52.6 - t * 15, -4 + t * 31), n: V(s, 0, 0) }); }
    for (let i = 0; i < 8; i++) rv.push({ p: v(s * (BW + 0.45), 42.5 - i * 1.3, -13.5 + i * 4.6), n: V(s, 0, 0) });
    rivets(travIn, m.paint, rv, 0.3 * IN);
    mesh(cylY(1.1 * IN, 4.5 * IN, 12), m.darkSteel, travIn, [s * (BW + 1.8) * IN, 44 * IN, 8 * IN]);
    mesh(cylY(1.7 * IN, 0.6 * IN, 12), m.darkSteel, travIn, [s * (BW + 1.8) * IN, 46.3 * IN, 8 * IN]);
  }
  mesh(new THREE.BoxGeometry((2 * BW - 0.8) * IN, 6 * IN, 2.4 * IN), m.paint, travIn, [0, 45 * IN, -12.5 * IN]);           // front transom
  mesh(new THREE.BoxGeometry((2 * BW - 0.8) * IN, 4.4 * IN, 2.4 * IN), m.paint, travIn, [0, 34.6 * IN, 26.8 * IN]);         // rear transom
  mesh(cylY(2.4 * IN, 2.2 * IN, 16), m.darkSteel, travIn, [0, 41.4 * IN, -9 * IN]);                                         // the pivot

  // ---------------- elevating and traversing gear (on the left) ----------------
  // Elevating: a bracket on the rear of the left side piece; a handwheel on a short longitudinal spindle,
  // a worm and worm-wheel, and a spur pinion on the elevating arc bolted to the left of the cradle's rear
  // end; a roller lock against running down on recoil. Traversing: a handwheel on a tubular nut in a swivel
  // bearing at the left rear of the saddle, 4° either way (1921 pp. 13–15). Turns of either handwheel per
  // degree: NOT FOUND. Handwheel sizes from Plate III: the traversing wheel about 12.7 in across; the
  // elevating wheel, seen edge-on, 9 in (ASSUMED).
  mesh(new THREE.BoxGeometry(4.4 * IN, 9 * IN, 8 * IN), m.paint, travIn, [-(BW + 2.6) * IN, 39 * IN, 30 * IN]);      // gear case
  mesh(cylX(3.4 * IN, 4.0 * IN, 24), m.paint, travIn, [-(BW + 2.6) * IN, 42 * IN, 30.5 * IN]);                       // worm-wheel cover
  {
    const s0 = v(-(BW + 3.0), 38.0, 33.5), s1 = v(-(BW + 3.0), 37.0, 42.5);
    const sh = mesh(cylZ(0.8 * IN, s0.distanceTo(s1), 10), m.steel, travIn);
    sh.position.copy(s0).add(s1).multiplyScalar(0.5);
    sh.quaternion.setFromUnitVectors(V(0, 0, 1), s1.clone().sub(s0).normalize());
    const ew = buildHandwheel(m, 4.5 * IN);
    ew.position.copy(s1);
    ew.quaternion.setFromUnitVectors(V(1, 0, 0), V(0, 0, 1));
    travIn.add(ew);
    gun.elevWheel = ew;
  }
  {
    const tw = buildHandwheel(m, 6.35 * IN);
    tw.position.set((CX - TW - 6.5) * IN, 29.5 * IN, 37.5 * IN);
    body.add(tw);
    gun.travWheel = tw;
    mesh(cylX(1.1 * IN, 6 * IN, 12), m.steel, body, [(CX - TW - 3.2) * IN, 29.5 * IN, 37.5 * IN]);
    mesh(new THREE.BoxGeometry(3 * IN, 3.6 * IN, 3.6 * IN), m.paint, body, [(CX - TW - 0.9) * IN, 29.2 * IN, 37.5 * IN]);
  }

  // ---------------- the cradle (elevates on the trunnions) ----------------
  const elev = new THREE.Group();
  elev.position.set(0, T.y * IN, T.z * IN);
  travIn.add(elev);
  const cradleMat = m.paint.clone();          // (its own, so the cutaway can make it see-through)
  const by = H60.boreY - T.y;                 // the bore's axis in the cradle's frame (−0.6 in)
  const zc = (zAxle) => zAxle - T.z;          // a station on Plate III (from the axle) in the cradle's frame
  // the recoil cylinders: a spring case either side, 8½ in across, and the hydraulic buffer between and
  // above them, about 5 in across (Plate III plan and elevation: the group 22 in wide, its top 13.8 in
  // above the bore); from the front caps 59.5 in ahead of the axle back to the rear collar
  const SPR = { x: 7.1, y: by + 9.55, r: 4.25 }, BUF = { y: by + 10.4, r: 2.5 };
  const cz0 = zc(-59.5), cz1 = zc(26.4), bz0 = zc(-38.8);
  for (const s of [-1, 1]) {
    mesh(cylZ(SPR.r * IN, (cz1 - cz0) * IN, 28), cradleMat, elev, [s * SPR.x * IN, SPR.y * IN, (cz0 + cz1) / 2 * IN]);
    mesh(latheZ([[0, cz0 - 0.9], [2.6, cz0 - 0.9], [3.4, cz0 - 0.3], [SPR.r + 0.15, cz0 - 0.2], [SPR.r + 0.15, cz0 + 1.3], [0, cz0 + 1.3]].map(([r, z]) => [r * IN, z * IN]), 28), cradleMat, elev, [s * SPR.x * IN, SPR.y * IN, 0]);   // front cap
    mesh(cylZ(0.5 * IN, 1.4 * IN, 8), m.darkSteel, elev, [s * SPR.x * IN, SPR.y * IN, (cz0 - 1.6) * IN]);              // its plug
    mesh(cylZ((SPR.r + 0.2) * IN, 1.2 * IN, 28), cradleMat, elev, [s * SPR.x * IN, SPR.y * IN, zc(-37) * IN]);        // a joint band
  }
  mesh(cylZ(BUF.r * IN, (cz1 - bz0) * IN, 24), cradleMat, elev, [0, BUF.y * IN, (bz0 + cz1) / 2 * IN]);
  mesh(cylZ((BUF.r + 0.35) * IN, 2.2 * IN, 24), m.darkSteel, elev, [0, BUF.y * IN, (bz0 + 1.1) * IN]);                    // front gland
  mesh(cylZ(0.8 * IN, 12.8 * IN, 10), m.steel, elev, [0, BUF.y * IN, (bz0 - 6.4) * IN]);                                   // the rod ahead of it (Plate III plan)
  mesh(cylZ((BUF.r + 0.3) * IN, 1.6 * IN, 24), m.darkSteel, elev, [0, BUF.y * IN, zc(-16) * IN]);                          // valve-key band
  // the front collar (trunnions cast on it) and the rear collar: each a casting round the gun below and
  // the three cylinders above (1921 p. 14); the side pieces joining them along the gun; the semicircular
  // brass cover over the gun between the collars (painted over in service, ASSUMED)
  const collar = (z0, z1) => {
    const sh = new THREE.Shape(), R = 8.9;
    sh.moveTo(-12.4 * IN, (by - 1) * IN); sh.lineTo(-12.4 * IN, (SPR.y + 1.6) * IN); sh.quadraticCurveTo(-12.4 * IN, (by + 14.6) * IN, -6 * IN, (by + 14.6) * IN);
    sh.lineTo(6 * IN, (by + 14.6) * IN); sh.quadraticCurveTo(12.4 * IN, (by + 14.6) * IN, 12.4 * IN, (SPR.y + 1.6) * IN); sh.lineTo(12.4 * IN, (by - 1) * IN);
    sh.absarc(0, by * IN, R * IN, 0, -Math.PI, true);
    const hole = new THREE.Path(); hole.absarc(0, by * IN, 8.1 * IN, 0, Math.PI * 2, false); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: (z1 - z0) * IN, bevelEnabled: true, bevelThickness: 0.2 * IN, bevelSize: 0.2 * IN, bevelSegments: 1, curveSegments: 16 });
    return mesh(g.translate(0, 0, z0 * IN), cradleMat, elev);
  };
  collar(zc(-10.2), zc(-5.6));
  collar(zc(24.0), zc(31.0));
  for (const s of [-1, 1]) {
    mesh(cylX(2.7 * IN, 2.2 * IN, 20), cradleMat, elev, [s * 12.4 * IN, 0, 0]);                                 // trunnion
    mesh(new THREE.BoxGeometry(1.4 * IN, 4.6 * IN, (zc(24) - zc(-5.6)) * IN), cradleMat, elev, [s * 9.6 * IN, by * IN, (zc(-5.6) + zc(24)) / 2 * IN]);   // side piece
    mesh(new THREE.BoxGeometry(2.0 * IN, 1.6 * IN, (zc(31) - zc(-10.2)) * IN), cradleMat, elev, [s * 9.2 * IN, (by - 2.6) * IN, (zc(-10.2) + zc(31)) / 2 * IN]);   // guideway
  }
  mesh(new THREE.CylinderGeometry(8.4 * IN, 8.4 * IN, (zc(24) - zc(-5.6)) * IN, 28, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), m.paintDS || cradleMat, elev, [0, by * IN, (zc(-5.6) + zc(24)) / 2 * IN]);
  // the elevating arc, bolted to the left of the cradle's rear end: a toothed sector about the trunnions,
  // 41 in out, the pinion below it (Plate III; its span ASSUMED to cover 5° depression to 21½° elevation)
  {
    const R = 41, a0 = THREE.MathUtils.degToRad(-14), a1 = THREE.MathUtils.degToRad(14);
    const sh = new THREE.Shape();
    for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20; sh.lineTo(Math.cos(a) * (R + 0.6) * IN, Math.sin(a) * (R + 0.6) * IN); }
    for (let i = 20; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 20; sh.lineTo(Math.cos(a) * (R - 2.2) * IN, Math.sin(a) * (R - 2.2) * IN); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.2 * IN, bevelEnabled: false });
    // shape (x along the radius behind the trunnions, y up) → cradle frame (z behind, y up), at x = −12.8
    g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    mesh(g, cradleMat, elev, [-14.0 * IN, 0, 0]);
    for (let i = 0; i < 26; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / 26; mesh(new THREE.BoxGeometry(1.0 * IN, 0.45 * IN, 1.0 * IN), m.darkSteel, elev, [-13.4 * IN, Math.sin(a) * (R + 0.9) * IN, Math.cos(a) * (R + 0.9) * IN], [-a, 0, 0]); }
    mesh(new THREE.BoxGeometry(1.4 * IN, 5 * IN, 4 * IN), cradleMat, elev, [-12.8 * IN, 0, (R - 4) * IN]);           // its bracket to the collar
  }
  // the front sight bracket: the dial sight's socket at the front of the cradle (left), empty in 1916, the
  // No. 7 dial sight being carried on the oscillating sight (FSM-1916: "Carrier, No. 7 dial sight, No. 3")
  mesh(new THREE.BoxGeometry(2.4 * IN, 4.5 * IN, 3 * IN), cradleMat, elev, [-10.6 * IN, (by + 15.4) * IN, zc(-8) * IN]);
  mesh(cylY(0.9 * IN, 1.8 * IN, 12), m.darkSteel, elev, [-10.6 * IN, (by + 18.4) * IN, zc(-8) * IN]);
  // the fore sight over the right trunnion, and the tangent sight's bracket at the right rear (sight line
  // 5 ft 6.9 in, Plate VII)
  mesh(new THREE.BoxGeometry(1.0 * IN, 13.6 * IN, 1.4 * IN), m.darkSteel, elev, [14.6 * IN, 7.0 * IN, 0]);
  mesh(new THREE.ConeGeometry(0.5 * IN, 1.2 * IN, 6), m.brass, elev, [14.6 * IN, 14.4 * IN, 0]);
  mesh(new THREE.BoxGeometry(1.6 * IN, 6 * IN, 2.4 * IN), cradleMat, elev, [13.4 * IN, (by + 9) * IN, zc(29) * IN]);
  mesh(new THREE.BoxGeometry(0.8 * IN, 4.5 * IN, 0.8 * IN), m.brass, elev, [13.4 * IN, (by + 14) * IN, zc(29) * IN]);

  // ---------------- the gun (recoils along the cradle) ----------------
  const recoil = new THREE.Group();
  elev.add(recoil);
  const zM = zc(H60.muzzleZ), zB = zM + H60.length;          // muzzle and breech face in the cradle's frame
  const SCREW = 5.5;                                          // the breech screw's length (ASSUMED: not given)
  const CH = 21.926;                                          // the chamber's length (both handbooks)

  // ---- the cutaway ----
  // gun.setCutaway(on) sections the gun along the bore's vertical plane within a slab round the barrel
  // (its right half taken away), showing the rifling, the chamber and the screw, and makes the cradle and
  // its cylinders see-through to show the springs and the buffer's piston inside.
  const cutLocalR = [
    new THREE.Plane(V(-1, 0, 0), 0), new THREE.Plane(V(1, 0, 0), -10.0 * IN),
    new THREE.Plane(V(0, 1, 0), -(by + 8.5) * IN), new THREE.Plane(V(0, -1, 0), -(-by + 9) * IN),
    new THREE.Plane(V(0, 0, -1), (zM - 2) * IN), new THREE.Plane(V(0, 0, 1), -(zB + 2) * IN),
  ];
  const cutPlanesR = cutLocalR.map(() => new THREE.Plane());
  const clipR = [];
  const CR = (mat) => { const c = mat.clone(); c.side = THREE.DoubleSide; c.clipShadows = true; c.clipIntersection = true; clipR.push(c); return c; };
  const cPaint = CR(m.paint), cDark = CR(m.darkSteel), cSteel = CR(m.steel);
  const cBore = CR(m.boreSteel); cBore.name = 'bore';
  const cInside = CR(m.boreSteel);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc8c1b1, metalness: 0.5, roughness: 0.52, side: THREE.DoubleSide });
  const capYZ = (outline, mat, parent, x0) => {
    const sh = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z * IN, y * IN)));
    return mesh(new THREE.ShapeGeometry(sh).rotateY(-Math.PI / 2).translate(x0 * IN, 0, 0), mat, parent, null, null, { cast: false, receive: false });
  };
  const capsR = new THREE.Group(); capsR.visible = false; recoil.add(capsR);
  const internals = new THREE.Group(); internals.visible = false; elev.add(internals);

  // the profile: [radius, distance from the muzzle] (H60-1909 Plate I; research-60pdr.md "The gun"); its inside
  // wall just clear of the bottoms of the grooves and of the chamber's lining, or it would hide them
  const L = H60.length, d = (fromBreech) => L - fromBreech;
  const prof = [
    [3.4, L], [7.6, L], [7.95, L - 0.35], [7.95, d(9.1)], [7.375, d(9.1)], [7.375, d(19.4)],
    [5.2, d(121.55)], [4.3, d(121.55)], [3.7, d(158.0)], [3.95, 8.5], [4.2, 5], [4.275, 0.8], [4.1, 0], [2.58, 0],
    [2.58, d(SCREW + CH + 0.8)], [2.73, d(SCREW + CH)], [3.08, d(SCREW)], [3.46, d(SCREW) + 0.05], [3.46, L],
  ];
  const barrel = mesh(latheZ(prof.map(([r, dd]) => [r * IN, (zM + dd) * IN]), 56), cPaint, recoil, [0, by * IN, 0]);
  barrel.name = 'barrel60';
  capYZ(prof.map(([r, dd]) => [zM + dd, by + r]), capMat, capsR, -0.06);
  capYZ(prof.map(([r, dd]) => [zM + dd, by - r]), capMat, capsR, -0.06);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, by * IN, zM * IN); recoil.add(muzzle); gun.muzzle = muzzle;
  {
    // the bore: 24 grooves, 0.05 in deep, one turn in 30 calibres; the chamber, 6 in at its largest
    const boreLen = L - SCREW - CH - 0.8;
    const bore = buildBore({ ...m, boreSteel: cBore }, { length: boreLen * IN, radius: 2.5 * IN, depth: 0.05 * IN, grooves: 24, shade: 0.35, turns: boreLen / 150 });
    bore.position.set(0, by * IN, (zM + boreLen) * IN);
    recoil.add(bore);
    mesh(latheZ([[3.0, d(SCREW)], [2.65, d(SCREW + CH)], [2.52, d(SCREW + CH + 0.8)]].map(([r, dd]) => [r * IN, (zM + dd) * IN]), 40), cInside, recoil, [0, by * IN, 0], null, { cast: false });
    mesh(latheZ([[3.38, L + 0.05], [3.38, d(SCREW)]].map(([r, dd]) => [r * IN, (zM + dd) * IN]), 40), cInside, recoil, [0, by * IN, 0], null, { cast: false });
    gun.boreEye = new THREE.Object3D(); gun.boreEye.position.set(0, by * IN, (zB + 14) * IN); recoil.add(gun.boreEye);
  }
  mesh(new THREE.RingGeometry(2.5 * IN, 4.05 * IN, 40), cSteel, recoil, [0, by * IN, (zM - 0.02) * IN], [0, Math.PI, 0]);   // muzzle face
  // the guide ribs along each side of the jacket, which slide in the collars' guideways (their section is
  // not given: 1.6 × 1.2 in, ASSUMED); the recoil scale on the left one (1921: 45–60 in, brass at 57)
  for (const s of [-1, 1]) {
    const z0 = zB - 112, z1 = zB - 9.5;
    const rib = mesh(new THREE.BoxGeometry(1.6 * IN, 1.2 * IN, (z1 - z0) * IN), cPaint, recoil, [s * 7.9 * IN, (by - 2.6) * IN, (z0 + z1) / 2 * IN]);
    rib.rotation.y = s * Math.atan2(7.375 - 5.6, z1 - z0) * 0.5;
  }
  mesh(new THREE.BoxGeometry(0.2 * IN, 0.4 * IN, 3 * IN), m.brass, recoil, [-8.75 * IN, (by - 2.4) * IN, (zB - 57) * IN]);
  // the crosshead on the breech ring: the lug the buffer's piston rod is nutted to, its arms carrying the two
  // running-out rods (Plate I: the tall block over the rear 3 in; Plate III plan: 17 in across)
  {
    const z0 = zB - 3.2, z1 = zB - 0.2;
    const sh = new THREE.Shape();
    sh.moveTo(-6, by + 6.2); sh.lineTo(-10.2, SPR.y - 2.6); sh.quadraticCurveTo(-11.2, SPR.y + 3.2, -7, SPR.y + 3.3); sh.lineTo(-3, BUF.y + 2.9);
    sh.lineTo(3, BUF.y + 2.9); sh.lineTo(7, SPR.y + 3.3); sh.quadraticCurveTo(11.2, SPR.y + 3.2, 10.2, SPR.y - 2.6); sh.lineTo(6, by + 6.2); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 1, curveSegments: 8 });
    mesh(g.translate(0, 0, z0).scale(IN, IN, IN), cPaint, recoil);
    // the rods, forward through the cylinders to their heads, and their nuts: the running-out rods' heads at
    // the springs' front ends, drawing them back against the cases' rear ends; the buffer's piston at the front
    // of its cylinder, drawn back through the oil. Each stays inside at full recoil (55 in); the heads' sizes
    // ASSUMED
    for (const [x, y, r, zf, rh] of [[-SPR.x, SPR.y, 1.0, cz0 + 1.5, 3.6], [SPR.x, SPR.y, 1.0, cz0 + 1.5, 3.6], [0, BUF.y, 0.85, bz0 + 2.4, BUF.r - 0.3]]) {
      mesh(cylZ(r * IN, (z0 - zf) * IN, 12), m.steel, recoil, [x * IN, y * IN, (z0 + zf) / 2 * IN]);
      mesh(cylZ(rh * IN, 1.2 * IN, 20), m.steel, recoil, [x * IN, y * IN, (zf - 0.6) * IN]);
      mesh(cylZ((r + 0.7) * IN, 1.4 * IN, 6), m.darkSteel, recoil, [x * IN, y * IN, (z1 + 0.7) * IN]);
    }
  }
  // the clinometer plane on the jacket's top at the front of the guides, and the axis lines
  mesh(new THREE.BoxGeometry(2.2 * IN, 0.3 * IN, 4 * IN), cSteel, recoil, [0, (by + 6.0) * IN, (zB - 112) * IN]);
  mesh(new THREE.BoxGeometry(0.08 * IN, 0.05 * IN, 5 * IN), cSteel, recoil, [0, (by + 7.98) * IN, (zB - 5.5) * IN]);

  // ---- the breech: a single-motion screw on a carrier hinged on the right ----
  // A parallel steel screw with four thread portions removed, locked by an eighth of a turn; the carrier
  // hinged by a bolt on the right of the breech ring; one pull of the lever unlocks and swings screw and
  // carrier out to the loading position, one thrust closes and locks (H60-1909 pp. 4–6; 1921 pp. 6–9).
  // The carrier's swing is not given: 105°, ASSUMED (clear of the 5-in shell). The bronze shot guide under
  // the breech rises as it opens. Firing: the friction T tube in the vent, the lanyard from the right
  // (ASSUMED for 1916–17 from the 1915 drill's wording).
  const HX = 6.6, HZ = -1.6;
  mesh(new THREE.BoxGeometry(3.4 * IN, 9.5 * IN, 3.0 * IN), cPaint, recoil, [(HX + 0.6) * IN, by * IN, (zB + HZ) * IN]);   // the hinge lugs
  mesh(cylY(0.7 * IN, 11 * IN, 14), cDark, recoil, [(HX + 1.3) * IN, by * IN, (zB + HZ) * IN]);                           // hinge bolt
  const carrier = new THREE.Group();
  carrier.position.set((HX + 1.3) * IN, by * IN, (zB + HZ) * IN);
  recoil.add(carrier);
  const SX = -(HX + 1.3), FZ = -HZ;
  {
    const sh = new THREE.Shape();
    sh.moveTo(SX, -4.0); sh.lineTo(-0.4, -3.2); sh.quadraticCurveTo(1.4, -3.0, 1.4, -1.4); sh.lineTo(1.4, 1.4);
    sh.quadraticCurveTo(1.4, 3.0, -0.4, 3.2); sh.lineTo(SX, 4.0); sh.absarc(SX, 0, 4.0, Math.PI / 2, Math.PI * 1.5, false);
    mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, FZ + 0.2).scale(IN, IN, IN), m.darkSteel, carrier);
  }
  mesh(cylY(1.4 * IN, 6.5 * IN, 16), m.darkSteel, carrier);                                                   // knuckle
  mesh(cylZ(1.3 * IN, 1.1 * IN, 18), m.steel, carrier, [SX * IN, 0, (FZ + 3.0) * IN]);                        // vent axial and its nut
  mesh(new THREE.BoxGeometry(1.8 * IN, 1.4 * IN, 1.2 * IN), m.brass, carrier, [SX * IN, 1.6 * IN, (FZ + 3.0) * IN]);   // safety shutter
  const screw = new THREE.Group(); screw.position.set(SX * IN, 0, 0); carrier.add(screw);
  mesh(cylZ(3.35 * IN, (SCREW - 0.1) * IN, 36), m.steel, screw, [0, 0, (FZ - SCREW / 2) * IN]);
  for (let i = 0; i < 4; i++) {   // the four plain (threadless) parts
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    mesh(new THREE.BoxGeometry(2.4 * IN, 0.4 * IN, (SCREW - 0.4) * IN), m.darkSteel, screw, [Math.cos(a) * 3.25 * IN, Math.sin(a) * 3.25 * IN, (FZ - SCREW / 2) * IN], [0, 0, a + Math.PI / 2]);
  }
  mesh(cylZ(2.85 * IN, 0.9 * IN, 28), m.leather, carrier, [SX * IN, 0, (FZ - SCREW - 0.45) * IN]);           // the pad
  mesh(latheZ([[0, -SCREW - 0.9], [2.3, -SCREW - 0.9], [2.3, -SCREW - 1.3], [1.9, -SCREW - 1.5], [0, -SCREW - 1.55]].map(([r, z]) => [r * IN, (FZ + z) * IN]), 28), m.steel, carrier, [SX * IN, 0, 0]);   // mushroom head
  const lever = new THREE.Group(); lever.position.set(0.2 * IN, -1.2 * IN, (FZ + 2.0) * IN); carrier.add(lever);
  // (shut, the lever lies along the carrier's face towards the right, its grip just behind the hinge;
  // pulled, it swings back towards No. 2)
  const LV = v(6.2, -1.6, 2.6), LD = LV.clone().normalize();
  {
    const bar = mesh(new THREE.BoxGeometry(0.9 * IN, 0.7 * IN, LV.length()), m.steel, lever);
    bar.position.copy(LV).multiplyScalar(0.5); bar.quaternion.setFromUnitVectors(V(0, 0, 1), LD);
    const grip = mesh(cylZ(0.6 * IN, 3.4 * IN, 12), m.darkSteel, lever);
    grip.position.copy(LV).addScaledVector(LD, -1.7 * IN); grip.quaternion.setFromUnitVectors(V(0, 0, 1), LD);
  }
  // the shot guide, hinged under the breech opening
  const guide = new THREE.Group(); guide.position.set(0, (by - 3.6) * IN, (zB - 0.3) * IN); recoil.add(guide);
  mesh(new THREE.BoxGeometry(3.2 * IN, 0.7 * IN, 3.6 * IN), m.bronze || m.brass, guide, [0, 0, 1.8 * IN]);
  gun.breechCarrier = carrier; gun.breechScrew = screw; gun.breechLever = lever;

  // ---------------- the sights (left) ----------------
  // The oscillating sight at the left rear of the cradle (H60-1909 Plates VII–VIII; the oscillating sight
  // line 6 ft 0.5 in above the ground): a bar on a bracket, tilted on it by its elevation drum to the
  // elevation ordered; the gun is laid when the bar's bubble is level. In 1916 it carried the No. 7 dial
  // sight on the No. 3 carrier, for line. So in the cradle's frame the bar is turned down by the elevation
  // set (gun.sightSet, which defaults to the gun's own elevation, so that it reads level).
  const sightPivot = new THREE.Group();
  sightPivot.position.set(-14.6 * IN, 9.0 * IN, zc(28.5) * IN);
  elev.add(sightPivot);
  mesh(new THREE.BoxGeometry(2.4 * IN, 9.5 * IN, 3.0 * IN), cradleMat, elev, [-13.8 * IN, 4.4 * IN, zc(28.5) * IN]);       // bracket on the rear collar
  const rocking = new THREE.Group(); sightPivot.add(rocking);
  mesh(cylX(2.6 * IN, 1.2 * IN, 28), m.paint, rocking, [-1.0 * IN, 0, 0]);                                                    // the elevation drum
  mesh(cylX(2.65 * IN, 0.7 * IN, 28), m.brass, rocking, [-1.9 * IN, 0, 0]);
  // (the bar runs back from the drum; Plate VII has the telescope's eyepiece about 12 in behind the drum,
  // which the layer reaches from the rear sighting step (C). The No. 7 dial sight on its No. 3 carrier is
  // placed at the bar's rear end likewise: ASSUMED, as no plate of the 1916 fit has been found.)
  mesh(new THREE.BoxGeometry(1.8 * IN, 1.4 * IN, 16 * IN), m.paint, rocking, [0, 3.0 * IN, 3.0 * IN]);                       // the bar
  mesh(new THREE.BoxGeometry(1.6 * IN, 0.8 * IN, 2.4 * IN), m.brass, rocking, [0, 4.1 * IN, 1.5 * IN]);                      // its level
  mesh(new THREE.BoxGeometry(1.4 * IN, 3.2 * IN, 2.0 * IN), m.paint, rocking, [0, 5.0 * IN, 8.5 * IN]);                      // the No. 3 carrier
  const dial = buildDialSight(m);
  dial.position.set(0, 6.4 * IN, 8.5 * IN);
  rocking.add(dial);
  // leather case for the dial sight, on the carriage body
  mesh(new THREE.BoxGeometry(3 * IN, 6 * IN, 7 * IN), m.leather, travIn, [-(BW + 1.6) * IN, 47 * IN, 4 * IN]);

  // ---------------- stores carried on the trail ----------------
  // the rammer, sponge and two handspikes (lengths and stowage ASSUMED)
  {
    const stave = (len, r, mat, a, b) => { const g = mesh(cylZ(r * IN, len * IN, 8), mat, body); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize()); return g; };
    stave(78, 0.9, m.wheel, v(CX + TW + 1.4, 22.5, 42), v(CX + TW + 1.4, 3.5, 112));
    mesh(cylZ(2.4 * IN, 4.5 * IN, 16), m.wheel, body, [(CX + TW + 1.4) * IN, 23.2 * IN, 39.5 * IN], [0.27, 0, 0]);
    stave(60, 1.1, m.wheel, v(CX - TW - 1.4, 20, 66), v(CX - TW - 1.4, 5, 112));
  }

  // ---------------- points the detachment works at ----------------
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x * IN, y * IN, z * IN); parent.add(o); return o; };
  gun.anchors = {
    breech: anchor(recoil, 0, by, zB),
    lock: anchor(carrier, SX, 0, FZ + 3.6),
    lever: (() => { const o = new THREE.Object3D(); o.position.copy(LV).addScaledVector(LD, -1.7 * IN); lever.add(o); return o; })(),
    sightEye: (() => { const o = new THREE.Object3D(); o.position.copy(dial.position).add(new THREE.Vector3(0, 0.086, 0.1)); rocking.add(o); return o; })(),
    clino: anchor(rocking, 0, 4.1, 1.5),
    elevWheel: gun.elevWheel, travWheel: gun.travWheel,
    footboard: anchor(body, CX + 6, 0, 38),
    // (for the part labels)
    barrel: anchor(recoil, 0, by + 6, zM + 50), springs: anchor(elev, -SPR.x - 4.5, SPR.y, zc(-45)), buffer: anchor(elev, 0, BUF.y + 3, zc(-30)),
    cradle: anchor(elev, -12.6, by, zc(-8)), carriage: anchor(travIn, -BW - 0.6, 46, 6), saddle: anchor(body, CX - TW - 2, sTop(10) + 2, 10),
    dial7: anchor(rocking, 0, 12, 8.5), osc: anchor(rocking, -1.4, 0, 0),
    step: anchor(body, CX - TW - 4.5, 12.75, 59),
    trail: anchor(body, CX - TW - 1, 18, 70), spade: anchor(body, CX - 12, 0, 116), eye: anchor(body, CX, 8, H60.eyeZ),
    wheel: anchor(body, CX - half - 4, A, 0), brake: anchor(body, CX + half - 2, 13, -25),
  };
  gun.trailTop = (zIn) => at(zIn).yTop;
  gun.trailBot = (zIn) => at(zIn).yBot;
  gun.borePoint = (dd, out = new THREE.Vector3()) => recoil.localToWorld(out.set(0, by * IN, zB * IN + dd));
  gun.boreQuat = (out = new THREE.Quaternion()) => recoil.getWorldQuaternion(out);
  gun.dims = { by: by * IN, zB: zB * IN, T: V(0, T.y * IN, T.z * IN), CX: CX * IN, TW: TW * IN };

  // ---------------- the springs and buffer, seen in the cutaway ----------------
  // Each spring case holds two banks of four springs, inner and outer (1921 p. 16): drawn as two helices the
  // case's length, compressed as the gun recoils; the buffer's piston on its rod
  const springs = [];
  {
    const steel = new THREE.MeshStandardMaterial({ color: 0x6f6b62, metalness: 0.7, roughness: 0.4 });
    const helix = (r, turns, wire) => {
      const pts = []; for (let i = 0; i <= turns * 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(V(Math.cos(a) * r, Math.sin(a) * r, i / (turns * 16))); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 16, wire, 5, false);
    };
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * SPR.x * IN, SPR.y * IN, (cz0 + 1.5) * IN); internals.add(g);
      const len = (cz1 - cz0 - 3) * IN;
      mesh(helix(3.4 * IN, 40, 0.32 * IN), steel, g, null, null, { cast: false });
      mesh(helix(2.2 * IN, 52, 0.24 * IN), steel, g, null, null, { cast: false });
      g.scale.z = len; g.userData.len = len; g.userData.z0 = g.position.z; springs.push(g);
    }
  }

  // ---------------- poses ----------------
  // qeDeg elevation (−5° to 21½°), travDeg traverse (±4°; ±3° above 16½°), recoilPos 0–1 of the recoil
  // (constant at every elevation), breechT 0–1 of the breech open (0–0.25 the screw's eighth of a turn,
  // 0.2–1 the carrier's swing), sightSet the elevation set on the oscillating sight's drum.
  gun.root = root; gun.body = body; gun.trav = trav; gun.elev = elev; gun.recoil = recoil; gun.sight = rocking;
  gun.qeDeg = 0; gun.travDeg = 0; gun.recoilPos = 0; gun.breechT = 0; gun.cutaway = false;
  const BREECH_OPEN = THREE.MathUtils.degToRad(105), ss = THREE.MathUtils.smoothstep;
  const travLim = () => (gun.qeDeg > 16.5 ? 3 : 4);
  gun.update = () => {
    elev.rotation.x = THREE.MathUtils.degToRad(gun.qeDeg);
    rocking.rotation.x = -THREE.MathUtils.degToRad(gun.sightSet ?? gun.arcDeg ?? gun.qeDeg);
    trav.rotation.y = -THREE.MathUtils.degToRad(THREE.MathUtils.clamp(gun.travDeg, -travLim(), travLim()));
    recoil.position.z = gun.recoilPos * RECOIL60;
    for (const g of springs) { g.position.z = g.userData.z0 + gun.recoilPos * RECOIL60; g.scale.z = g.userData.len - gun.recoilPos * RECOIL60; }   // (pressed back from the front)
    const t = gun.breechT;
    lever.rotation.y = 0.9 * ss(t, 0, 0.25);
    screw.rotation.z = (Math.PI / 4) * ss(t, 0, 0.22);
    carrier.rotation.y = BREECH_OPEN * ss(t, 0.2, 1);
    guide.rotation.x = -0.5 * ss(t, 0.3, 1);
    if (gun.cutaway) gun.updateCut();
  };
  gun.updateCut = () => {
    recoil.updateWorldMatrix(true, false);
    cutLocalR.forEach((p, i) => cutPlanesR[i].copy(p).applyMatrix4(recoil.matrixWorld));
  };
  gun.setCutaway = (on) => {
    gun.cutaway = !!on;
    capsR.visible = internals.visible = gun.cutaway;
    cradleMat.transparent = gun.cutaway; cradleMat.opacity = gun.cutaway ? 0.18 : 1; cradleMat.depthWrite = !gun.cutaway; cradleMat.needsUpdate = true;
    elev.traverse((o) => { if (o.isMesh && o.material === cradleMat) o.castShadow = !gun.cutaway; });
    for (const mt of clipR) { mt.clippingPlanes = gun.cutaway ? cutPlanesR : null; mt.needsUpdate = true; }
    if (gun.cutaway) gun.updateCut();
  };
  gun.setElev = (deg) => { gun.qeDeg = THREE.MathUtils.clamp(deg, -H60.depMax, H60.elevMax); gun.update(); };
  gun.setTrav = (deg) => { gun.travDeg = THREE.MathUtils.clamp(deg, -4, 4); gun.update(); };
  gun.setRecoil = (k) => { gun.recoilPos = k; gun.update(); };
  gun.setBreech = (k) => { gun.breechT = k; gun.update(); };
  gun.keep = [gun.elevWheel, gun.travWheel, ...gun.wheels];
  gun.wheelR = H60.wheelR * IN;
  gun.update();
  return gun;
}

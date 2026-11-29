// The British rear, behind the guns, as the German rear is built downrange (src/targets.js): what kept a
// brigade of field artillery and the infantry in front of it going.
//   · an advanced dressing station about 1½ miles behind the front, where the wounded brought back from
//     the aid posts in the line were dressed before being sent on to the casualty clearing stations
//   · the ammunition dump behind the batteries, at the end of a light railway (60 cm gauge), where the
//     wagons filled up for the guns
//   · the brigade's wagon lines, a mile and a half back: the horses on their lines, the limbers and
//     wagons parked, the drivers' bivouacs, water and forage
//   · a reserve battalion's camp: bell tents in summer, Nissen huts on the spring map
//   · the light railway's yard, where its trains are made up from what the lorries and the standard-gauge
//     railhead (several miles further back, off the map) bring forward: sidings, trains of trucks, a stores
//     shed, a water tower for the engines, and dumps
// All static, merged into one vertex-coloured mesh (as the German works are). Positions: MAP.rear.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { mulberry } from './environment.js';
import { prism } from './landscape.js';
import { profileStrip, coloured, M } from './targets.js';
import { zBritishSupport, OPEN } from './front.js';

const col = (r, g, b) => new THREE.Color(r, g, b);
// (dark, as the German works are: these are lit by a bright sun and read much lighter than the numbers)
const CANVAS = col(0.2, 0.19, 0.15), CANVAS_DK = col(0.14, 0.135, 0.105), TIN = col(0.12, 0.12, 0.115), WOOD = col(0.1, 0.075, 0.05);
const PAINT = col(0.07, 0.085, 0.05), IRON = col(0.045, 0.045, 0.042), BOXES = col(0.12, 0.09, 0.055), TARP = col(0.065, 0.075, 0.048);
const BALLAST = col(0.12, 0.112, 0.1), RAIL = col(0.06, 0.055, 0.05), TRACK = col(0.13, 0.11, 0.08), BAGS = col(0.13, 0.115, 0.085);

// What is named on the map (main.js): where, what, and where to look from. Each is close enough to the
// ground to be found at a glance from the brigade view.
export function rearSites() {
  const Q = MAP.rear;
  if (!Q) return [];
  const R = Q.railhead;
  return [
    ...(OPEN ? [] : [{ id: 'support', name: 'Support trench', sub: 'part of the British front system, 175 yds behind the front line', x: 560, z: zBritishSupport(560), view: [40, 25, 90] }]),   // (an open front has none)
    { id: 'ads', name: 'Advanced dressing station', sub: 'R.A.M.C.: the wounded brought back from the aid posts in the line', x: Q.ads.x, z: Q.ads.z, view: [26, 14, 34] },
    { id: 'dump', name: 'Ammunition dump', sub: 'shells and cartridges for the guns, at the end of the light railway', x: Q.dump.x, z: Q.dump.z, view: [40, 18, 46] },
    { id: 'wagons', name: 'Wagon lines', sub: 'the brigade’s horses, limbers and wagons', x: Q.wagons.x, z: Q.wagons.z, view: [90, 32, 120] },
    { id: 'camp', name: 'Reserve camp', sub: !MAP.summer ? 'a reserve battalion in Nissen huts' : 'a reserve battalion under canvas', x: Q.camp.x, z: Q.camp.z, view: [90, 34, 120] },
    { id: 'railhead', name: 'Light railway yard', sub: 'stores come up by lorry and rail from the railhead, miles back, and go forward from here', x: R.x, z: R.z, view: [110, 40, 150] },
  ].map((s) => ({ ...s, y: H(s.x, s.z) }));
}

// a smooth polyline through the points, every `step` metres
function smoothLine(pts, step = 6) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(2, Math.ceil(curve.getLength() / step));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.z]);
}

export function buildRear(scene) {
  const Q = MAP.rear;
  if (!Q) return null;
  const rand = mulberry(1918);
  const geos = [];
  const add = (geo, c, x, y, z, ry = 0, rx = 0, s) => geos.push(coloured(geo, c, M(x, y, z, ry, rx, s)));
  const vary = (c, k = 0.12) => c.clone().multiplyScalar(1 - k + rand() * k * 2);
  // something standing on the ground at (x, z), turned by ry: parts given in its own frame
  const at = (x, z, ry = 0) => {
    const g = H(x, z), cs = Math.cos(ry), sn = Math.sin(ry);
    return (geo, c, lx, ly, lz, lry = 0, lrx = 0, s) => add(geo, c, x + lx * cs + lz * sn, g + ly, z - lx * sn + lz * cs, ry + lry, lrx, s);
  };

  // ---------------- pieces ----------------
  const wheelGeo = (r) => new THREE.CylinderGeometry(r, r, 0.09, 12).rotateZ(Math.PI / 2);
  // a bell tent: a short wall and a cone, a pole showing at the top
  const bellTent = (x, z) => {
    const p = at(x, z), c = vary(CANVAS, 0.08);
    p(new THREE.CylinderGeometry(2.15, 2.2, 0.55, 12, 1, true), c, 0, 0.27, 0);
    p(new THREE.ConeGeometry(2.17, 2.4, 12), c, 0, 1.75, 0);
    p(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 4), WOOD, 0, 3.05, 0);
  };
  // a marquee: canvas walls under a ridged roof
  const marquee = (x, z, ry, w, d, c = CANVAS) => {
    const p = at(x, z, ry);
    p(new THREE.BoxGeometry(w, 1.9, d), c, 0, 0.95, 0);
    p(prism(w + 0.3, d + 0.4, 1.4), vary(c, 0.05).multiplyScalar(0.92), 0, 1.9, 0);
  };
  // a Nissen hut: a half-cylinder of corrugated iron on a low floor, wooden ends with a door
  const nissen = (x, z, ry) => {
    const p = at(x, z, ry);
    p(new THREE.CylinderGeometry(2.75, 2.75, 8.2, 14, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), vary(TIN, 0.1), 0, 0.15, 0);
    for (const s of [-1, 1]) p(new THREE.BoxGeometry(0.06, 0.1, 0.1), WOOD, s * 4.1, 0.05, 0);   // (sill)
    p(new THREE.BoxGeometry(0.9, 1.9, 0.08), col(0.05, 0.045, 0.04), 4.13, 0.95, 0, Math.PI / 2);
  };
  // a horse, facing +x in its own frame; head up or down (grazing at the hay)
  // coats: bay, chestnut, black, brown, dark bay, and the odd grey
  const HORSE = [col(0.1, 0.045, 0.022), col(0.15, 0.055, 0.02), col(0.022, 0.018, 0.016), col(0.065, 0.038, 0.022), col(0.075, 0.035, 0.02), col(0.3, 0.29, 0.27)];
  const horse = (x, z, ry, down = false, heavy = false) => {
    const p = at(x, z, ry), k = heavy ? 1.1 : 1;
    const c = HORSE[Math.floor(rand() * (rand() < 0.08 ? 6 : 5))].clone().multiplyScalar(0.85 + rand() * 0.3), leg = c.clone().multiplyScalar(0.55);
    // barrel, with the chest and quarters rounded off
    p(new THREE.CapsuleGeometry(0.36 * k, 0.9 * k, 4, 10).rotateZ(Math.PI / 2), c, 0, 1.3 * k, 0, 0, 0, [1, 1, 0.78]);
    p(new THREE.SphereGeometry(0.4 * k, 8, 6), c, -0.55 * k, 1.36 * k, 0, 0, 0, [1, 0.95, 0.85]);   // the quarters
    // the neck sloping up from the withers to the head, or down to the hay
    p(new THREE.BoxGeometry(0.38 * k, 0.85, 0.24 * k).rotateZ(down ? 0.55 : -0.55), c, (down ? 0.86 : 0.78) * k, (down ? 1.05 : 1.72) * k, 0);
    p(new THREE.BoxGeometry(0.58, 0.26, 0.21).rotateZ(down ? -1.25 : -0.45), c, (down ? 1.1 : 1.1) * k, (down ? 0.5 : 2.02) * k, 0);   // head
    for (const s2 of [-1, 1]) p(new THREE.BoxGeometry(0.06, 0.12, 0.04), c, (down ? 1.08 : 0.9) * k, (down ? 0.8 : 2.2) * k, s2 * 0.07);   // ears
    // legs: forearm and cannon, the hind legs set further under
    for (const [lx, lz] of [[0.5, 0.15], [0.5, -0.15], [-0.6, 0.15], [-0.6, -0.15]]) {
      p(new THREE.CylinderGeometry(0.085 * k, 0.06 * k, 0.55 * k, 6), c, lx * k, 0.78 * k, lz);
      p(new THREE.CylinderGeometry(0.05 * k, 0.055 * k, 0.52 * k, 5), leg, lx * k, 0.26 * k, lz);
    }
    p(new THREE.CylinderGeometry(0.08, 0.03, 0.7, 6).rotateZ(-0.25), leg, -0.98 * k, 1.05 * k, 0);   // tail
    if (!down) p(new THREE.BoxGeometry(0.4, 0.1, 0.05).rotateZ(-0.95), leg, 0.68 * k, 1.85 * k, 0);   // mane
  };
  // an 18-pr limber or ammunition wagon: a two-wheeled box with its pole down on the ground
  const limber = (x, z, ry) => {
    const p = at(x, z, ry), c = vary(PAINT, 0.08);
    p(new THREE.BoxGeometry(1.05, 0.72, 1.15), c, 0, 1.12, 0);
    for (const s of [-1, 1]) p(wheelGeo(0.7), IRON, 0, 0.7, s * 0.76, Math.PI / 2);
    p(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5).rotateZ(Math.PI / 2), WOOD, 1.95, 0.5, 0, 0, 0);
  };
  // a G.S. wagon: four wheels, a long body, some with a canvas tilt
  const gsWagon = (x, z, ry, tilt) => {
    const p = at(x, z, ry), c = vary(PAINT, 0.08);
    p(new THREE.BoxGeometry(3.3, 0.6, 1.6), c, 0, 1.25, 0);
    for (const [lx, r] of [[1.15, 0.55], [-1.15, 0.7]]) for (const s of [-1, 1]) p(wheelGeo(r), IRON, lx, r, s * 0.9, Math.PI / 2);
    if (tilt) p(new THREE.CylinderGeometry(0.85, 0.85, 3.1, 10, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), vary(CANVAS_DK, 0.06), 0, 1.55, 0);
    p(new THREE.CylinderGeometry(0.05, 0.05, 3, 5).rotateZ(Math.PI / 2), WOOD, 3.1, 0.6, 0);
  };
  // a stack of shell boxes, the boxes picked out in rows
  const stack = (x, z, ry, w, d, h, tarp = false) => {
    const p = at(x, z, ry);
    if (tarp) { p(new THREE.BoxGeometry(w + 0.3, h + 0.15, d + 0.3), vary(TARP, 0.06), 0, h / 2, 0); return; }
    const rows = Math.max(1, Math.round(h / 0.32));
    for (let r = 0; r < rows; r++) p(new THREE.BoxGeometry(w - r * 0.12, 0.3, d - r * 0.08), vary(BOXES, 0.15), 0, 0.15 + r * 0.32, 0);
  };
  // sandbags laid in a low wall (a traverse between stacks, or a parapet round a dug-out)
  const bagWall = (x, z, ry, len, h = 1.2) => {
    const p = at(x, z, ry);
    p(new THREE.BoxGeometry(len, h, 0.75), vary(BAGS, 0.06), 0, h / 2, 0);
  };
  // a small truck on the light railway
  const truck = (x, z, ry, loaded) => {
    const p = at(x, z, ry);
    p(new THREE.BoxGeometry(2.6, 0.18, 1.1), IRON, 0, 0.42, 0);
    for (const lx of [-0.8, 0.8]) for (const s of [-1, 1]) p(wheelGeo(0.2), IRON, lx, 0.22, s * 0.3, Math.PI / 2);
    if (loaded) p(new THREE.BoxGeometry(2.3, 0.6, 1.0), vary(BOXES, 0.12), 0, 0.82, 0);
  };
  // a railway: ballast and two rails along a polyline
  const railway = (pts, half, ballastW) => {
    geos.push(profileStrip(pts, [[-ballastW, 0.02], [-ballastW + 0.35, 0.16], [ballastW - 0.35, 0.16], [ballastW, 0.02]], BALLAST, rand, 0.08));
    for (const s of [-half, half]) geos.push(profileStrip(pts, [[s - 0.035, 0.2], [s, 0.27], [s + 0.035, 0.2]], RAIL, rand, 0.02));
  };

  // ---------------- the advanced dressing station ----------------
  {
    const x = Q.ads.x, z = Q.ads.z;
    marquee(x, z, 0, 12, 6);                                 // the reception and dressing marquee
    marquee(x + 14, z + 4, 0.1, 8, 5);                       // the evacuation tent
    for (let i = 0; i < 4; i++) bellTent(x - 12 - (i % 2) * 6, z + 2 + Math.floor(i / 2) * 6.5);
    // the red cross flag on its pole
    const p = at(x + 2, z - 5);
    p(new THREE.CylinderGeometry(0.05, 0.06, 6, 5), WOOD, 0, 3, 0);
    p(new THREE.BoxGeometry(1.5, 1.0, 0.02), col(0.5, 0.49, 0.45), 0.78, 5.4, 0);
    p(new THREE.BoxGeometry(0.9, 0.22, 0.03), col(0.5, 0.06, 0.05), 0.78, 5.4, 0);
    p(new THREE.BoxGeometry(0.22, 0.75, 0.03), col(0.5, 0.06, 0.05), 0.78, 5.4, 0);
    // horsed ambulance wagons waiting to take the wounded back
    for (let i = 0; i < 3; i++) gsWagon(x - 4 + i * 6, z - 12, 0.05, true);
    // sandbagged dug-out entrances for when the shelling comes
    bagWall(x + 6, z + 10, 0, 6); bagWall(x - 3, z + 11, 0.1, 5);
  }

  // ---------------- the ammunition dump, behind the guns ----------------
  {
    const D = Q.dump;
    for (let i = 0; i < 12; i++) {
      const cx = D.x - 25 + (i % 4) * 16 + (rand() - 0.5) * 2, cz = D.z - 14 + Math.floor(i / 4) * 13 + (rand() - 0.5) * 2;
      stack(cx, cz, (rand() - 0.5) * 0.1, 5 + rand() * 2, 2.4 + rand() * 0.8, 1.0 + rand() * 0.7, rand() < 0.3);
      if (i % 4 < 3) bagWall(cx + 8, cz, Math.PI / 2, 3.2, 1.3);   // traverses, so one hit does not set off the rest
    }
    // the checker's hut, and the end of the light railway with trucks being unloaded
    marquee(D.x + 36, D.z - 6, 0, 4, 3, CANVAS_DK);
    for (let i = 0; i < 4; i++) truck(D.x - 16 + i * 3.1, D.z + 28, 0.05, i !== 1);
  }

  // ---------------- the light railway, from the railhead to the dump ----------------
  {
    const pts = smoothLine(Q.light, 6);
    railway(pts, 0.3, 0.75);
    // trucks standing on it here and there, and a petrol tractor
    for (const k of [0.35, 0.36, 0.37]) {
      const i = Math.floor(pts.length * k), a = pts[i], b = pts[i + 1];
      truck(a[0], a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), true);
    }
    const i = Math.floor(pts.length * 0.345), a = pts[i], b = pts[i + 1], ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const p = at(a[0], a[1], ry);
    p(new THREE.BoxGeometry(2.6, 1.0, 1.2), col(0.07, 0.08, 0.05), 0, 0.85, 0);
    for (const lx of [-0.8, 0.8]) for (const s of [-1, 1]) p(wheelGeo(0.25), IRON, lx, 0.27, s * 0.3, Math.PI / 2);
  }

  // ---------------- the track up from the wagon lines ----------------
  geos.push(profileStrip(smoothLine(Q.track, 8), [[-2.4, 0.03], [-1.6, 0.06], [1.6, 0.06], [2.4, 0.03]], TRACK, rand, 0.1));

  // ---------------- the wagon lines ----------------
  {
    const W = Q.wagons;
    // a horse line for each battery: a rope between posts, a row of horses on each side, heads to it
    for (let b = 0; b < 4; b++) {
      const lx = W.x - 70 + b * 34, z0 = W.z - 30, len = 36;
      geos.push(profileStrip([[lx, z0], [lx, z0 + len]], [[-0.025, 1.05], [0.025, 1.08]], col(0.07, 0.06, 0.045), rand, 0.02));
      for (const zz of [z0, z0 + len / 2, z0 + len]) add(new THREE.CylinderGeometry(0.06, 0.07, 1.3, 5), WOOD, lx, H(lx, zz) + 0.65, zz);
      for (let i = 0; i < 26; i++) {
        const s = i % 2 ? 1 : -1, zz = z0 + 1 + Math.floor(i / 2) * 2.7 + (rand() - 0.5) * 0.4;
        if (rand() < 0.08) continue;   // out at exercise or at the guns
        horse(lx + s * 1.9, zz, s > 0 ? Math.PI + (rand() - 0.5) * 0.3 : (rand() - 0.5) * 0.3, rand() < 0.45, b === 3);
      }
      // the battery's vehicles parked behind, poles towards the lines
      for (let i = 0; i < 6; i++) (i < 4 ? limber : (x, z, ry) => gsWagon(x, z, ry, i === 5))(lx - 6 + (i % 3) * 6, z0 + len + 10 + Math.floor(i / 3) * 6, -Math.PI / 2);
    }
    // the drivers' bivouacs, water troughs, forage and the farrier's forge
    for (let i = 0; i < 16; i++) {
      const x = W.x - 72 + (i % 8) * 18 + (rand() - 0.5) * 3, z = W.z - 52 + Math.floor(i / 8) * 6;
      const p = at(x, z, (rand() - 0.5) * 0.2);
      p(prism(2.1, 1.9, 1.1), vary(CANVAS_DK, 0.08), 0, 0, 0);
    }
    for (let i = 0; i < 3; i++) { const p = at(W.x - 50 + i * 45, W.z + 52, 0); p(new THREE.BoxGeometry(9, 0.55, 0.9), WOOD, 0, 0.42, 0); p(new THREE.BoxGeometry(8.6, 0.05, 0.7), col(0.08, 0.1, 0.11), 0, 0.68, 0); }
    for (let i = 0; i < 4; i++) {
      const x = W.x + 85 + (i % 2) * 9, z = W.z - 20 + Math.floor(i / 2) * 10;
      add(new THREE.CylinderGeometry(3, 3.2, 2.6, 10), col(0.27, 0.22, 0.12), x, H(x, z) + 1.3, z);
      add(new THREE.ConeGeometry(3.1, 1.6, 10), col(0.24, 0.2, 0.11), x, H(x, z) + 3.4, z);
    }
    marquee(W.x + 80, W.z + 30, 0, 6, 4, CANVAS_DK);   // the forge
  }

  // ---------------- the reserve camp ----------------
  {
    const C = Q.camp;
    if (!MAP.summer) {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) nissen(C.x - 60 + i * 22 + (rand() - 0.5) * 2, C.z - 38 + r * 26, Math.PI / 2 + (rand() - 0.5) * 0.04);
      marquee(C.x + 80, C.z - 10, 0, 14, 6);           // the dining hall
    } else {
      for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) bellTent(C.x - 70 + i * 14 + (r % 2) * 4 + (rand() - 0.5) * 1.5, C.z - 45 + r * 15 + (rand() - 0.5) * 1.5);
      marquee(C.x + 80, C.z - 10, 0, 14, 6);           // the Y.M.C.A. marquee
    }
    marquee(C.x + 80, C.z + 14, 0, 9, 5, CANVAS_DK);  // the cookhouse
    marquee(C.x - 88, C.z + 4, 0, 6, 4, CANVAS_DK);   // the orderly room
  }

  // ---------------- the light railway's yard ----------------
  // (The standard-gauge railhead that feeds it was normally five miles or more behind the front, out of
  // reach of all but the heaviest guns: off this map.)
  {
    const R = Q.railhead;
    const line = (z0, x0, x1) => { const pts = []; for (let x = x0; x <= x1; x += 8) pts.push([x, z0]); return pts; };
    for (const [dz, x0, x1] of [[0, -620, 620], [-7, -320, 280], [-14, -240, 160]]) railway(line(R.z + dz, R.x + x0, R.x + x1), 0.3, 0.75);
    // trains made up on the sidings: a small tank engine and its rake of bogie trucks, loaded with boxes
    const black = col(0.035, 0.035, 0.035);
    for (const [dz, x0, n] of [[-7, R.x - 140, 14], [-14, R.x - 60, 9]]) {
      const z = R.z + dz, p = at(x0, z, 0);
      p(new THREE.CylinderGeometry(0.45, 0.45, 3.2, 12).rotateZ(Math.PI / 2), black, 0, 1.25, 0);
      p(new THREE.CylinderGeometry(0.13, 0.16, 0.7, 8), black, -1.3, 1.95, 0);
      p(new THREE.BoxGeometry(1.5, 1.9, 1.7), black, 2.2, 1.45, 0);
      p(new THREE.BoxGeometry(4.6, 0.3, 1.6), black, 0.6, 0.55, 0);
      for (const lx of [-1.0, 0, 1.0]) for (const sd of [-1, 1]) p(wheelGeo(0.3), IRON, lx, 0.3, sd * 0.3, Math.PI / 2);
      for (let i = 0; i < n; i++) {
        const q = at(x0 + 5.5 + i * 5, z, 0);
        q(new THREE.BoxGeometry(4.4, 0.2, 1.4), IRON, 0, 0.6, 0);
        if (i % 4 !== 3) q(new THREE.BoxGeometry(4.0, 0.7, 1.3), vary(BOXES, 0.12), 0, 1.05, 0);
        for (const lx of [-1.5, -1.1, 1.1, 1.5]) for (const sd of [-1, 1]) q(wheelGeo(0.2), IRON, lx, 0.2, sd * 0.3, Math.PI / 2);
      }
    }
    // lorries come in from the rear with stores and unload by the shed
    for (let i = 0; i < 4; i++) {
      const p = at(R.x - 520 + i * 9, R.z + 48, Math.PI / 2);
      p(new THREE.BoxGeometry(6.2, 0.35, 1.9), IRON, 0, 0.85, 0);
      p(new THREE.BoxGeometry(1.5, 1.6, 1.9), vary(PAINT, 0.06), 2.3, 1.75, 0);
      p(new THREE.CylinderGeometry(1.0, 1.0, 4.2, 10, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), vary(CANVAS_DK, 0.06), -0.8, 1.6, 0, 0, 0, [1, 1.1, 0.95]);
      for (const lx of [-2.0, 2.3]) for (const sd of [-1, 1]) p(wheelGeo(0.5), IRON, lx, 0.5, sd * 0.85, Math.PI / 2);
    }
    // the stores shed, the water tower for the engines, and the dumps: shell boxes in long stacks between traverses
    marquee(R.x - 470, R.z + 24, 0, 40, 10, TIN);   // (corrugated iron)
    {
      const p = at(R.x + 140, R.z + 20, 0);
      for (const [lx, lz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) p(new THREE.BoxGeometry(0.25, 6, 0.25), WOOD, lx, 3, lz);
      p(new THREE.BoxGeometry(3.4, 2.4, 3.4), col(0.12, 0.12, 0.11), 0, 7.2, 0);
    }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) {
      const x = R.x - 420 + i * 40 + (rand() - 0.5) * 4, z = R.z + 16 + r * 14 + (rand() - 0.5) * 2;
      if (Math.abs(x - (R.x + 140)) < 12) continue;   // (the water tower)
      stack(x, z, (rand() - 0.5) * 0.06, 10 + rand() * 8, 3 + rand(), 1.2 + rand() * 0.9, rand() < 0.35);
      if (r < 2 && i < 13) bagWall(x + 20, z, Math.PI / 2, 3.5);
    }
    // the loading platform, where boxes go onto the trucks
    bagWall(R.x - 380, R.z - 4, 0, 30, 1.0);
    for (let i = 0; i < 5; i++) truck(R.x - 395 + i * 3.1, R.z - 0.5, 0, i % 2 === 0);
  }

  const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  return { mesh, sites: rearSites() };
}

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
//     shed, a water tower for the engines, and dumps (not in Palestine, where there is no railway on the map)
//   · in Palestine, the lines of a company of the Egyptian Camel Transport Corps, which carried the army's
//     stores, water and ammunition forward from the railhead (ECTC), the camels "barracked" (couched) in rows, their loads beside them,
//     and a water point where the water came up by pipe and was filled into the tanks (fanatis) the camels
//     carried, two to a camel, of 12½ or 15 gallons (BLUETT: pipe-lines, stand-pipes and cisterns along the
//     railway; the pipeline from the Sweet Water Canal: ECTC). The fanatis' shape, and the layout, ASSUMED.
//   · by each dressing station, a small cemetery of wooden crosses, as grew up beside the dressing stations
//     (Essex Farm, begun by the dressing station there in 1915: WW1B-EF). Its size and layout ASSUMED.
// All static, merged into one vertex-coloured mesh (as the German works are). Positions: MAP.rear.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { NATION } from './nation.js';
import { H } from './ground.js';

import { prism } from './landscape.js';
import { profileStrip, coloured, M } from './targets.js';
import { zBritishSupport, OPEN } from './front.js';
import { roadPlan } from './roadplan.js';
import { mulberry } from './util.js';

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
    ...(OPEN ? [] : [{ id: 'support', name: 'Support trench', sub: `part of the ${NATION.adj} front system, 175 yds behind the front line`, x: 560, z: zBritishSupport(560), view: [40, 25, 90] }]),   // (an open front has none)
    { id: 'ads', name: MAP.names?.ads?.[0] || 'Advanced dressing station', sub: MAP.names?.ads?.[1] || 'R.A.M.C.: the wounded brought back from the aid posts in the line', x: Q.ads.x, z: Q.ads.z, view: [26, 14, 34] },
    { id: 'dump', name: 'Ammunition dump', sub: Q.light ? 'shells and cartridges for the guns, at the end of the light railway' : 'shells and cartridges for the guns, brought up by camel convoy and wagon', x: Q.dump.x, z: Q.dump.z, view: [40, 18, 46] },
    { id: 'wagons', name: 'Wagon lines', sub: 'the brigade’s horses, limbers and wagons', x: Q.wagons.x, z: Q.wagons.z, view: [90, 32, 120] },
    { id: 'camp', name: 'Reserve camp', sub: !MAP.summer ? 'a reserve battalion in Nissen huts' : 'a reserve battalion under canvas', x: Q.camp.x, z: Q.camp.z, view: [90, 34, 120] },
    ...(R ? [{ id: 'railhead', name: MAP.names?.railhead?.[0] || 'Light railway yard', sub: MAP.names?.railhead?.[1] || 'stores come up by lorry and rail from the railhead, miles back, and go forward from here', x: R.x, z: R.z, view: [110, 40, 150] }] : []),
    ...(Q.camels ? [{ id: 'camels', name: 'Camel lines', sub: 'Egyptian Camel Transport Corps: stores, water and ammunition up from the railhead, miles back', x: Q.camels.x, z: Q.camels.z, view: [70, 26, 90] }] : []),
    ...(Q.water ? [{ id: 'water', name: 'Water point', sub: 'water by pipe-line from the rear, filled into the fanatis, the tanks the camels carry', x: Q.water.x, z: Q.water.z, view: [36, 14, 44] }] : []),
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
    // the checker's hut, and the end of the light railway with trucks being unloaded (where there is no
    // railway, wagons standing to be loaded)
    marquee(D.x + 36, D.z - 6, 0, 4, 3, CANVAS_DK);
    if (Q.light) for (let i = 0; i < 4; i++) truck(D.x - 16 + i * 3.1, D.z + 28, 0.05, i !== 1);
    else for (let i = 0; i < 3; i++) gsWagon(D.x - 14 + i * 7, D.z + 30, Math.PI / 2 + (rand() - 0.5) * 0.1, false);
  }

  // ---------------- the light railway, from the railhead to the dump ----------------
  if (Q.light) {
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

  // (the track up from the wagon lines, and the roads: src/roads.js)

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
  // reach of all but the heaviest guns: off this map.) (flip: the yard laid out the other way round, its
  // lorry park at the east end, by the main road)
  if (Q.railhead) {
    const R0 = Q.railhead, fx = R0.flip || 1;
    // (x offsets from the yard's middle mirrored; each thing's own frame turned round with it)
    const R = { x: R0.x, z: R0.z }, X = (dx) => R.x + dx * fx, atY = (x, z, ry = 0) => at(x, z, fx < 0 ? Math.PI - ry : ry);
    const line = (z0, x0, x1) => { const pts = []; for (let x = x0; x <= x1; x += 8) pts.push([x, z0]); return pts; };
    for (const [dz, x0, x1] of [[0, -620, 620], [-7, -320, 280], [-14, -240, 160]]) railway(line(R.z + dz, Math.min(X(x0), X(x1)), Math.max(X(x0), X(x1))), 0.3, 0.75);
    // trains made up on the sidings: a small tank engine and its rake of bogie trucks, loaded with boxes
    const black = col(0.035, 0.035, 0.035);
    for (const [dz, x0, n] of [[-7, X(-140), 14], [-14, X(-60), 9]]) {
      const z = R.z + dz, p = atY(x0, z, 0);
      p(new THREE.CylinderGeometry(0.45, 0.45, 3.2, 12).rotateZ(Math.PI / 2), black, 0, 1.25, 0);
      p(new THREE.CylinderGeometry(0.13, 0.16, 0.7, 8), black, -1.3, 1.95, 0);
      p(new THREE.BoxGeometry(1.5, 1.9, 1.7), black, 2.2, 1.45, 0);
      p(new THREE.BoxGeometry(4.6, 0.3, 1.6), black, 0.6, 0.55, 0);
      for (const lx of [-1.0, 0, 1.0]) for (const sd of [-1, 1]) p(wheelGeo(0.3), IRON, lx, 0.3, sd * 0.3, Math.PI / 2);
      for (let i = 0; i < n; i++) {
        const q = atY(x0 + (5.5 + i * 5) * fx, z, 0);
        q(new THREE.BoxGeometry(4.4, 0.2, 1.4), IRON, 0, 0.6, 0);
        if (i % 4 !== 3) q(new THREE.BoxGeometry(4.0, 0.7, 1.3), vary(BOXES, 0.12), 0, 1.05, 0);
        for (const lx of [-1.5, -1.1, 1.1, 1.5]) for (const sd of [-1, 1]) q(wheelGeo(0.2), IRON, lx, 0.2, sd * 0.3, Math.PI / 2);
      }
    }
    // lorries come in from the rear with stores and unload by the shed
    for (let i = 0; i < 4; i++) {
      const p = atY(X(-520 + i * 9), R.z + 48, Math.PI / 2);
      p(new THREE.BoxGeometry(6.2, 0.35, 1.9), IRON, 0, 0.85, 0);
      p(new THREE.BoxGeometry(1.5, 1.6, 1.9), vary(PAINT, 0.06), 2.3, 1.75, 0);
      p(new THREE.CylinderGeometry(1.0, 1.0, 4.2, 10, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), vary(CANVAS_DK, 0.06), -0.8, 1.6, 0, 0, 0, [1, 1.1, 0.95]);
      for (const lx of [-2.0, 2.3]) for (const sd of [-1, 1]) p(wheelGeo(0.5), IRON, lx, 0.5, sd * 0.85, Math.PI / 2);
    }
    // the stores shed, the water tower for the engines, and the dumps: shell boxes in long stacks between traverses
    marquee(X(-470), R.z + 24, 0, 40, 10, TIN);   // (corrugated iron)
    {
      const p = at(X(140), R.z + 20, 0);
      for (const [lx, lz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) p(new THREE.BoxGeometry(0.25, 6, 0.25), WOOD, lx, 3, lz);
      p(new THREE.BoxGeometry(3.4, 2.4, 3.4), col(0.12, 0.12, 0.11), 0, 7.2, 0);
    }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) {
      const x = X(-420 + i * 40) + (rand() - 0.5) * 4, z = R.z + 16 + r * 14 + (rand() - 0.5) * 2;
      if (Math.abs(x - X(140)) < 12) continue;   // (the water tower)
      stack(x, z, (rand() - 0.5) * 0.06, 10 + rand() * 8, 3 + rand(), 1.2 + rand() * 0.9, rand() < 0.35);
      if (r < 2 && i < 13) bagWall(x + 20 * fx, z, Math.PI / 2, 3.5);
    }
    // the loading platform, where boxes go onto the trucks
    bagWall(X(-380), R.z - 4, 0, 30, 1.0);
    for (let i = 0; i < 5; i++) truck(X(-395 + i * 3.1), R.z - 0.5, 0, i % 2 === 0);
  }

  // ---------------- the cemetery by the dressing station ----------------
  // Rows of graves, each a low mound with a wooden cross at its head (on the dry hills edged with stones),
  // the rows facing east; a few fresh, the earth still bare; a rough fence of posts and wire round it, and a
  // larger cross. On the side of the dressing station away from its road.
  {
    const A = Q.ads, sp = roadPlan().find((r) => r.id === 'ads');
    const [jx, jz] = sp ? sp.pts[0] : [A.x + 50, A.z];
    const ux = (A.x - jx) / Math.hypot(A.x - jx, A.z - jz), uz = (A.z - jz) / Math.hypot(A.x - jx, A.z - jz);
    const cx = A.x + ux * 44, cz = A.z + uz * 44;
    const EARTHC = MAP.dry ? col(0.26, 0.21, 0.15) : col(0.11, 0.085, 0.06), TURF = MAP.dry ? col(0.24, 0.2, 0.14) : MAP.summer ? col(0.075, 0.08, 0.035) : col(0.065, 0.07, 0.04);
    const CROSS = col(0.2, 0.17, 0.12), PALE = col(0.3, 0.28, 0.24);
    const rows = 4 + Math.floor(rand() * 2), per = 9;
    for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
      if (r === rows - 1 && i > 4 + rand() * 3) continue;   // (the last row not yet full)
      const x = cx - 12 + i * 2.6 + (rand() - 0.5) * 0.2, z = cz - 10 + r * 4.4 + (rand() - 0.5) * 0.2, p = at(x, z, Math.PI / 2 + (rand() - 0.5) * 0.04);
      const fresh = r === rows - 1 || rand() < 0.12;
      p(new THREE.BoxGeometry(1.95, 0.22, 0.85), fresh ? EARTHC : TURF.clone().lerp(EARTHC, rand() * 0.4), 0, 0.06, 0);
      if (MAP.dry) for (let k = 0; k < 8; k++) p(new THREE.DodecahedronGeometry(0.09, 0), PALE, -0.9 + (k % 4) * 0.6, 0.12, k < 4 ? -0.45 : 0.45);
      // the cross at the head (west), a little out of true
      const lean = (rand() - 0.5) * 0.08, c = (rand() < 0.3 ? PALE : CROSS).clone().multiplyScalar(0.85 + rand() * 0.3);
      p(new THREE.BoxGeometry(0.07, 1.05, 0.04), c, -1.05, 0.5, 0, 0, lean);
      p(new THREE.BoxGeometry(0.07, 0.04, 0.5), c, -1.05, 0.78, 0, 0, lean);
    }
    // the larger cross, and the fence of posts and wire
    { const p = at(cx - 16, cz + 2, 0); p(new THREE.BoxGeometry(0.15, 2.6, 0.15), CROSS, 0, 1.3, 0); p(new THREE.BoxGeometry(1.1, 0.13, 0.13), CROSS, 0, 1.95, 0); }
    const fence = [[cx - 19, cz - 13], [cx + 13, cz - 13], [cx + 13, cz - 10 + rows * 4.4], [cx - 19, cz - 10 + rows * 4.4], [cx - 19, cz - 13]];
    for (let k = 0; k + 1 < fence.length; k++) {
      const [ax, az] = fence[k], [bx, bz] = fence[k + 1], L = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < L; d += 3) { const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L; add(new THREE.BoxGeometry(0.07, 1.0, 0.07), WOOD, x, H(x, z) + 0.5, z); }
      for (const y of [0.45, 0.85]) geos.push(profileStrip([[ax, az], [bx, bz]], [[-0.01, y], [0.01, y + 0.015]], IRON, rand, 0.02));
    }
  }

  // ---------------- Palestine: the camel lines, and the water point ----------------
  // a camel, facing +x in its own frame: couched (lying, its legs folded under it, as they rest in the
  // lines and are loaded), or standing
  const CAMEL = [col(0.12, 0.075, 0.036), col(0.15, 0.095, 0.045), col(0.09, 0.055, 0.028), col(0.17, 0.11, 0.055)];
  const camel = (x, z, ry, standing = false) => {
    const p = at(x, z, ry), c = CAMEL[Math.floor(rand() * CAMEL.length)].clone().multiplyScalar(0.9 + rand() * 0.2), dk = c.clone().multiplyScalar(0.72);
    const y0 = standing ? 1.0 : 0;
    // a limb or the neck: a tapering round from P to Q, [x, y] in the camel's side view
    const seg = (P, Q, r0, r1, cc = c, z = 0) => {
      const dx = Q[0] - P[0], dy = Q[1] - P[1];
      p(new THREE.CylinderGeometry(r1, r0, Math.hypot(dx, dy), 7).rotateZ(-Math.atan2(dx, dy)), cc, (P[0] + Q[0]) / 2, y0 + (P[1] + Q[1]) / 2, z);
    };
    const blob = (lx, ly, lz, sx, sy, sz, cc = c) => p(new THREE.SphereGeometry(1, 9, 6), cc, lx, ly, lz, 0, 0, [sx, sy, sz]);
    if (standing) {
      // long legs, the thighs thick, the knees knobbed
      for (const lz of [0.24, -0.24]) {
        seg([0.62, 0.0 - 1.0], [0.6, 0.55 - 1.0], 0.06, 0.07, dk, lz); seg([0.6, 0.55 - 1.0], [0.66, 0.15], 0.08, 0.12, c, lz);
        seg([-0.7, 0.0 - 1.0], [-0.78, 0.5 - 1.0], 0.06, 0.07, dk, lz); seg([-0.78, 0.5 - 1.0], [-0.6, 0.2], 0.08, 0.17, c, lz);
      }
    } else {
      // couched: the legs folded under, the forelegs' knees out in front, the hind legs along the flanks
      for (const lz of [0.26, -0.26]) blob(0.95, 0.12, lz, 0.32, 0.12, 0.13, dk);
      for (const lz of [0.46, -0.46]) blob(-0.5, 0.24, lz, 0.6, 0.2, 0.14, c);
      blob(0.05, 0.1, 0, 1.05, 0.12, 0.5, dk);
    }
    blob(0, y0 + 0.62, 0, 1.0, 0.44, 0.46);                 // the body
    blob(-0.12, y0 + 0.98, 0, 0.52, 0.36, 0.34);            // the hump
    blob(0.72, y0 + 0.55, 0, 0.42, 0.36, 0.36);             // the shoulders and chest
    // the neck: forward and down from the shoulders, then up to the head held high
    seg([0.85, 0.82], [1.42, 0.98], 0.2, 0.13);
    blob(1.44, y0 + 1.0, 0, 0.14, 0.14, 0.13);
    seg([1.44, 0.98], [1.58, 1.62], 0.13, 0.1);
    blob(1.74, y0 + 1.66, 0, 0.27, 0.12, 0.11);              // the head, the long muzzle
    blob(1.94, y0 + 1.6, 0, 0.12, 0.08, 0.08, dk);
    for (const lz of [0.07, -0.07]) p(new THREE.ConeGeometry(0.03, 0.09, 4), dk, 1.58, y0 + 1.77, lz);   // the ears
    seg([-0.95, 0.75], [-1.08, 0.3], 0.04, 0.02, dk);       // the tail
    // the pack saddle: a pad over the hump, a wooden frame on it
    blob(-0.12, y0 + 1.1, 0, 0.5, 0.16, 0.44, col(0.16, 0.12, 0.08));
    for (const sx of [-0.45, 0.25]) p(new THREE.BoxGeometry(0.07, 0.42, 0.95), WOOD, sx, y0 + 1.28, 0);
    p(new THREE.BoxGeometry(0.85, 0.06, 0.06), WOOD, -0.1, y0 + 1.46, 0);
  };
  // a fantas (pl. fanatis): the water tank the camels carried, two to a camel, "twelve-and-a-half-or
  // fifteen-gallon" (BLUETT); here a flat tin of 12½ gallons, 26 × 17 × 8 in (the shape ASSUMED)
  const fantas = (x, z, ry, y = 0) => { const p = at(x, z, ry); p(new THREE.BoxGeometry(0.66, 0.43, 0.2), vary(TIN, 0.12), 0, y + 0.215, 0); };
  if (Q.camels) {
    const C = Q.camels;
    // the camels barracked (couched) in four lines, heads to a rope along the ground; each one's load set down beside it:
    // boxes of shells or stores, sacks, or a pair of fanatis
    for (let r = 0; r < 4; r++) {
      const z = C.z - 33 + r * 22;
      geos.push(profileStrip([[C.x - 66, z], [C.x + 66, z]], [[-0.02, 0.05], [0.02, 0.07]], col(0.09, 0.075, 0.05), rand, 0.02));
      for (let i = 0; i < 18; i++) {
        if (rand() < 0.1) continue;   // (out with a convoy)
        const x = C.x - 64 + i * 7.5 + (rand() - 0.5) * 1.2, side = r % 2 ? 1 : -1;
        camel(x, z + side * 2.4, side > 0 ? -Math.PI / 2 : Math.PI / 2, rand() < 0.08);
        const lz = z + side * 5.6, u = rand();
        if (u < 0.4) { fantas(x - 0.35, lz, 0); fantas(x + 0.35, lz, 0); }
        else if (u < 0.75) { stack(x, lz, (rand() - 0.5) * 0.2, 1.1, 0.5, 0.6); }
        else for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(0.22, 0.26, 0.75, 7).rotateZ(Math.PI / 2), vary(CANVAS, 0.1), x - 0.5 + k * 0.5, H(x, lz) + 0.24, lz);
      }
    }
    // the drivers' bivouacs along one side, and the company's stores tent
    for (let i = 0; i < 12; i++) { const p = at(C.x - 60 + i * 11 + (rand() - 0.5) * 2, C.z + 58, (rand() - 0.5) * 0.15); p(prism(2.4, 2.0, 1.1), vary(CANVAS, 0.08), 0, 0, 0); }
    marquee(C.x + 80, C.z - 10, 0, 9, 5, CANVAS_DK);
  }
  if (Q.water) {
    const W = Q.water;
    // the pipe coming up from the rear on low trestles, and the standpipes where it ends
    const pipe = [[W.x + 40, W.z + 420], [W.x + 25, W.z + 200], [W.x + 8, W.z + 40], [W.x, W.z + 8]];
    geos.push(profileStrip(pipe, [[-0.11, 0.25], [0, 0.36], [0.11, 0.25]], IRON, rand, 0.03));
    for (let k = 0; k + 1 < pipe.length; k++) { const [ax, az] = pipe[k], [bx, bz] = pipe[k + 1], L = Math.hypot(bx - ax, bz - az); for (let d = 0; d < L; d += 12) { const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L; add(new THREE.BoxGeometry(0.5, 0.25, 0.1), WOOD, x, H(x, z) + 0.12, z); } }
    for (let i = 0; i < 6; i++) { const x = W.x - 7 + i * 2.8, z = W.z + 6; add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 5), IRON, x, H(x, z) + 0.55, z); add(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 5).rotateX(Math.PI / 2), IRON, x, H(x, z) + 1.05, z - 0.15); }
    // canvas tanks on their frames, holding the water; troughs for the animals
    for (let i = 0; i < 3; i++) {
      const x = W.x - 14 + i * 9, z = W.z - 6, g = H(x, z);
      add(new THREE.CylinderGeometry(2.0, 2.0, 1.1, 16, 1, true), vary(CANVAS, 0.08), x, g + 0.55, z);
      add(new THREE.CircleGeometry(1.95, 16).rotateX(-Math.PI / 2), col(0.05, 0.06, 0.06), x, g + 0.95, z);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(new THREE.BoxGeometry(0.07, 1.2, 0.07), WOOD, x + Math.cos(a) * 2.05, g + 0.6, z + Math.sin(a) * 2.05); }
    }
    for (let i = 0; i < 2; i++) { const p = at(W.x - 10 + i * 22, W.z - 18, 0); p(new THREE.BoxGeometry(9, 0.5, 0.8), vary(TIN, 0.1), 0, 0.3, 0); p(new THREE.BoxGeometry(8.6, 0.04, 0.6), col(0.05, 0.06, 0.06), 0, 0.53, 0); }
    // the fanatis in rows, filled and waiting for the camels, and empties returned
    for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) fantas(W.x - 16 + i * 0.7 + (rand() - 0.5) * 0.05, W.z + 14 + r * 1.2, (rand() - 0.5) * 0.06);
    for (let i = 0; i < 14; i++) fantas(W.x + 12 + (i % 7) * 0.7, W.z + 14 + Math.floor(i / 7) * 0.5, (rand() - 0.5) * 0.4, 0.43 * Math.floor(i / 7));
    for (let i = 0; i < 3; i++) camel(W.x - 26 + i * 3.4, W.z - 2, Math.PI / 2 + (rand() - 0.5) * 0.3, i === 1);
  }

  const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  return { mesh, sites: rearSites() };
}

// The town down the valley behind the guns (MAP.town), after Verdun in the summer of 1916, to be seen from
// the heights a few miles off: from the balloon, the observation posts and the free camera (docs/verdun-notes.md,
// "The town"). Not Verdun itself, but built as it was (MICHELIN-1919, "A Visit to the City of Verdun"):
//   · the upper town on the valley side west of the Meuse: the cathedral on its height, a Romanesque church
//     with two choirs, its two large west towers rebuilt after the fire of 1755; the bishop's palace beside
//     it (Robert de Cotte, 1725–55: a horseshoe court, the straight back front over terraces and a garden);
//     the citadel of Vauban (1670–82) beyond, on St Vanne's hill, its abbey tower and its wireless mast;
//   · the lower town down to the river and across it, close-packed houses of pale stone under low roofs of
//     red tile, the larger buildings under slate; the Meuse through it between quays, three bridges, the
//     Chaussée gate's two round towers on the river (about 1380, "recalls that of the Bastille"; 20 m high,
//     crenellated and machicolated: FRWP-CHAUSSEE), other churches;
//   · the bastioned ramparts round the whole, lined with trees ("Line of trees marking the ramparts": the
//     view from a cathedral tower, MICHELIN-1919), and their gates;
//   · and the shelling: from 21 February 1916 (MICHELIN-1919: the last residents evacuated on the 25th):
//     roofs broken and houses burnt out, worst in the old streets below the cathedral (the ruins in the Rues
//     Mazel, Châtel and St Esprit, photographed in 1916), and fires burning (the guide's cover: "Verdun burning
//     in 1916 during bombardment with incendiary shells"). No smoke from chimneys: no one lives there now.
// The cathedral "did not greatly suffer" until April–May 1917, so it stands whole. Every size and place is
// ASSUMED, at the scale of the real town (the walled town about 1.1 km across); the houses are blocks, to be
// seen from far off only.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { waterMaterial } from './water.js';

// The ground as it is drawn out here: past the close-in grid the ground is buildTerrain's coarse mesh
// (src/ground.js), 200 m cells from (−17000, −18200), each split as H splits them; the town stands on that.
const OUT = { x0: -17000, z0: -18200, s: 200 };
const G = (x, z) => {
  const gx = (x - OUT.x0) / OUT.s, gz = (z - OUT.z0) / OUT.s, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const v = (a, b) => H(OUT.x0 + (i + a) * OUT.s, OUT.z0 + (j + b) * OUT.s);
  return fx + fz <= 1 ? v(0, 0) + (v(1, 0) - v(0, 0)) * fx + (v(0, 1) - v(0, 0)) * fz : v(1, 1) + (v(0, 1) - v(1, 1)) * (1 - fx) + (v(1, 0) - v(1, 1)) * (1 - fz);
};

// triangles with a colour each, turned to face away from a point inside the shape they belong to
function acc() {
  const P = [], C = [], c = new THREE.Color(), e = new THREE.Vector3(), n = new THREE.Vector3();
  const A = {
    tri(p, q, r, hex, o, k = 1) {
      e.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(n.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]));
      if (e.x * (p[0] - o[0]) + e.y * (p[1] - o[1]) + e.z * (p[2] - o[2]) < 0) [q, r] = [r, q];
      P.push(...p, ...q, ...r); c.set(hex).multiplyScalar(k);
      for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b);
    },
    quad(p, q, r, s, hex, o, k) { A.tri(p, q, r, hex, o, k); A.tri(p, r, s, hex, o, k); },
    // a block w × d (local x × z) turned ry about its centre, from y0 to y1; its top in `top` (none: false)
    box(x, z, ry, w, d, y0, y1, hex, top = hex, k = 1) {
      const f = fr(x, z, ry), o = f(0, (y0 + y1) / 2, 0), K = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
      for (let i = 0; i < 4; i++) { const [ax, az] = K[i], [bx, bz] = K[(i + 1) % 4]; A.quad(f(ax, y0, az), f(bx, y0, bz), f(bx, y1, bz), f(ax, y1, az), hex, o, k); }
      if (top !== false) A.quad(...K.map(([a, b]) => f(a, y1, b)), top, f(0, y0 - 1, 0), k);
    },
    // a roof over a w × d block, its ridge along local x, `rise` above the eaves at y; hipped back by `hip`
    // at the ends (w/2: a pyramid), or gabled in the walls' colour; `dark`: one side broken in
    roof(x, z, ry, w, d, y, rise, hex, gable, hip = 0, k = 1, dark = 0) {
      const f = fr(x, z, ry), W = w / 2 + 0.4, D = d / 2 + 0.4, r = Math.max(0, W - hip), Y = y + rise, o = f(0, y + rise * 0.3, 0);
      A.quad(f(-W, y, -D), f(W, y, -D), f(r, Y, 0), f(-r, Y, 0), hex, o, k);
      A.quad(f(-W, y, D), f(W, y, D), f(r, Y, 0), f(-r, Y, 0), dark || hex, o, k);
      if (hip) for (const s of [-1, 1]) A.tri(f(s * W, y, -D), f(s * W, y, D), f(s * r, Y, 0), hex, o, k);
      else for (const s of [-1, 1]) A.tri(f(s * w / 2, y, -d / 2), f(s * w / 2, y, d / 2), f(s * w / 2, Y, 0), gable, o, k);
    },
    // an upright prism of n sides (radius r, r1 at the top), from angle a0 to a1; a cone if h0 is given
    cyl(x, z, r, y0, y1, n, hex, top = hex, r1 = r, a0 = 0, a1 = Math.PI * 2) {
      const o = [x, (y0 + y1) / 2, z], at = (i, rr, y) => { const a = a0 + ((a1 - a0) * i) / n; return [x + rr * Math.cos(a), y, z + rr * Math.sin(a)]; };
      for (let i = 0; i < n; i++) A.quad(at(i, r, y0), at(i + 1, r, y0), at(i + 1, r1, y1), at(i, r1, y1), hex, o);
      if (top !== false) for (let i = 0; i < n; i++) A.tri([x, y1, z], at(i, r1, y1), at(i + 1, r1, y1), top, [x, y1 - 1, z]);
    },
    cone(x, z, r, y0, h, n, hex, a0 = 0, a1 = Math.PI * 2) {
      const at = (i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + r * Math.cos(a), y0, z + r * Math.sin(a)]; };
      for (let i = 0; i < n; i++) A.tri(at(i), at(i + 1), [x, y0 + h, z], hex, [x, y0 + h * 0.2, z]);
    },
    // a length of wall from p to q (x, z), w thick, from the ground (less `sink`) to h above it; its faces
    // on the side n (a unit [x, z]) and the other, and its top, in their colours
    wall(p, q, w, h, n, out, top, inn, sink = 1.5) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 25));
      for (let i = 0; i < m; i++) {
        const a = [p[0] + ((q[0] - p[0]) * i) / m, p[1] + ((q[1] - p[1]) * i) / m], b = [p[0] + ((q[0] - p[0]) * (i + 1)) / m, p[1] + ((q[1] - p[1]) * (i + 1)) / m];
        const ya = G(a[0], a[1]), yb = G(b[0], b[1]), o = [(a[0] + b[0]) / 2, (ya + yb) / 2 + h / 2, (a[1] + b[1]) / 2];
        const s = (pt, side, y) => [pt[0] + n[0] * side * w / 2, y, pt[1] + n[1] * side * w / 2];
        A.quad(s(a, 1, ya - sink), s(b, 1, yb - sink), s(b, 1, yb + h), s(a, 1, ya + h), out, o);
        A.quad(s(a, -1, ya - sink), s(b, -1, yb - sink), s(b, -1, yb + h), s(a, -1, ya + h), inn, o);
        A.quad(s(a, 1, ya + h), s(b, 1, yb + h), s(b, -1, yb + h), s(a, -1, ya + h), top, [o[0], o[1] - h, o[2]]);
      }
    },
    mesh(mat, at) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      if (at) g.translate(-at.x, -at.y, -at.z);   // (to be set at `at`)
      g.computeVertexNormals();
      return new THREE.Mesh(g, mat);
    },
    get tris() { return P.length / 9; },
  };
  return A;
}
const fr = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c]; };

// colours (the stone of the Meuse is a pale limestone; Lorraine roofs are of low-pitched red tile, the larger
// buildings' of slate)
const WALLS = [0xcfc5b0, 0xc4b89f, 0xb9ad96, 0xd8d0be, 0xab9f88, 0xc9bba0];
const TILE = [0x9a5c44, 0x8a5540, 0xa56a4e, 0x7e5443, 0x93604c];
const SLATE = [0x4f555b, 0x5a5f63, 0x464b50];
const STONE = 0xc2b8a2, DARK = 0x2d2925, GRASS = 0x5b6142, PAVE = 0x6d675b;

export function buildTown(group, rand, strip) {
  const RV = MAP.valley, A = acc(), D = acc(), trees = [];
  // places across the valley: u from the valley's middle (west −, east +), z along it
  const X = (u, z) => RV.x(z) + u, rot = (z) => Math.atan((RV.x(z + 1) - RV.x(z - 1)) / 2);
  const P = (u, z) => [X(u, z), z];
  const lvl = -RV.depth + 0.7;   // (the river in the town, above the coarse ground's floor, between its quays)
  const water = (u, m = 0) => Math.abs(u - RV.river) < RV.riverW / 2 + m || Math.abs(u - RV.canal) < RV.canalW / 2 + m;

  // ---- the ramparts: a bastioned trace (Vauban's) round the town, the citadel at its south-west corner ----
  // (in u, z; the citadel closes the ring on the west: CIT)
  const CIT = [[-585, 6090], [-580, 6610], [-735, 6600], [-735, 6090]];
  const RING = [[-735, 6090], [-690, 5650], [300, 5615], [300, 6770], [-430, 6770], [-580, 6610]];
  const OUTLINE = [...RING, [-735, 6600]];
  const inPoly = (poly, u, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ui, zi] = poly[i], [uj, zj] = poly[j]; if ((zi > z) !== (zj > z) && u < ((uj - ui) * (z - zi)) / (zj - zi) + ui) c = !c; } return c; };
  // bastions: at each corner a salient, and along a long front one every 260 m or so (sg: the trace's turn)
  const bastioned = (pts, closed, sg) => {
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], din = norm(sub(p, pts[(i - 1 + n) % n])), dout = norm(sub(q, p));
      if (closed || (i > 0 && i < n - 1)) {
        const nn = norm([sg * (din[1] + dout[1]), -sg * (din[0] + dout[0])]);   // (outward)
        out.push([p[0] - din[0] * 32, p[1] - din[1] * 32], [p[0] + nn[0] * 42, p[1] + nn[1] * 42], [p[0] + dout[0] * 32, p[1] + dout[1] * 32]);
      } else out.push(p);
      if (!closed && i === n - 1) break;
      const nb = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 260) - 1, on = [dout[1] * sg, -dout[0] * sg];
      for (let j = 1; j <= nb; j++) {
        const t = j / (nb + 1), c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], at = (a, b) => [c[0] + dout[0] * a + on[0] * b, c[1] + dout[1] * a + on[1] * b];
        out.push(at(-36, 0), at(-26, 24), at(0, 46), at(26, 24), at(36, 0));
      }
    }
    return out;
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], norm = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  // walls along a trace (in u, z), h high, the rampart behind them w wide; across the water a sluice
  const crossings = [];
  const ramparts = (trace, closed, h, w, sg) => {
    const pts = trace.map(([u, z]) => P(u, z));
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], d = norm(sub(q, p)), n = [d[1] * sg, -d[0] * sg];   // (n: outward)
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 20));
      for (let j = 0; j < m; j++) {
        const a = [p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m], b = [p[0] + (q[0] - p[0]) * (j + 1) / m, p[1] + (q[1] - p[1]) * (j + 1) / m];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], um = mid[0] - RV.x(mid[1]);
        if (water(um, 4)) { crossings.push(mid); continue; }
        const c = [(a[0] + b[0]) / 2 - n[0] * w / 2, (a[1] + b[1]) / 2 - n[1] * w / 2], sh = (pt) => [pt[0] - n[0] * w / 2, pt[1] - n[1] * w / 2];
        A.wall(sh(a), sh(b), w, h, n, 0xa59b86, GRASS, 0x57603f);
        // the ditch before the scarp, and trees along the rampart
        ditch.push([a, b, n]);
        if (rand() < 0.55) trees.push([c[0] - n[0] * (w / 2 - 2), c[1] - n[1] * (w / 2 - 2), G(c[0], c[1]) + h, 0.8 + 0.5 * rand()]);
      }
    }
  };
  const ditch = [];
  const sR = Math.sign(area(OUTLINE)), sC = Math.sign(area(CIT)), ring = bastioned(RING, false, sR), cit = bastioned(CIT, true, sC);
  ramparts(ring, false, 7, 16, sR);
  ramparts(cit, true, 10, 14, sC);
  // the sluices where the ramparts cross the river and the canal, holding the water up in the town
  const zr = [];
  for (const [x, z] of crossings) {
    const u = x - RV.x(z), riv = Math.abs(u - RV.river) < RV.riverW / 2 + 4, off = riv ? RV.river : RV.canal, W = riv ? RV.riverW : RV.canalW;
    if (riv) zr.push(z);
    A.box(X(off, z), z, rot(z), W + 10, 12, -RV.depth - 3, lvl + 2.5, 0xa59b86, 0x8b8474);
  }
  const zN = Math.min(...zr), zS = Math.max(...zr);

  // ---- the river and the canal through the town, between stone quays ----
  const waterMesh = new THREE.Mesh(strip(RV, RV.river, RV.riverW + 2, () => lvl, zN, zS, 15), waterMaterial(new THREE.MeshStandardMaterial({ color: 0x24302d, roughness: 0.15, metalness: 0.1, envMapIntensity: 0.8 })));
  const canalMesh = new THREE.Mesh(strip(RV, RV.canal, RV.canalW + 2, () => lvl, zN, zS, 15), waterMesh.material);
  group.add(waterMesh, canalMesh);
  for (const [off, W] of [[RV.river, RV.riverW], [RV.canal, RV.canalW]]) for (const s of [-1, 1]) {
    for (let z = zN + 6; z < zS - 6; z += 20) {
      const z1 = Math.min(z + 20, zS - 6), u = off + s * W / 2, a = P(u, z), b = P(u, z1), y = (p) => Math.max(G(p[0], p[1]), lvl) + 0.9;
      const at = (p, du, yy) => [p[0] + s * du, yy, p[1]], o = [a[0] + s * 3, lvl - 2, a[1]];
      A.quad(at(a, 0, lvl - 1), at(b, 0, lvl - 1), at(b, 0, y(b)), at(a, 0, y(a)), 0xa89f8b, at(a, 3, y(a) - 1));   // (the quay's face)
      A.quad(at(a, 0, y(a)), at(b, 0, y(b)), at(b, 6, y(b)), at(a, 6, y(a)), 0x8a8375, o);                         // (its top)
      A.quad(at(a, 6, G(a[0], a[1]) - 1), at(b, 6, G(b[0], b[1]) - 1), at(b, 6, y(b)), at(a, 6, y(a)), 0xa89f8b, at(a, 3, y(a) - 1));
      if (off === RV.river && rand() < 0.5) trees.push([a[0] + s * 9, a[1] + rand() * 10, G(a[0] + s * 9, a[1]), 0.8 + 0.4 * rand()]);
    }
  }
  // the bridges: St Croix's below the cathedral, the Chaussée bridge to the gate, the Minimes' (MICHELIN-1919)
  const BRIDGES = [5905, 6150, 6455];
  for (const z of BRIDGES) for (const [off, W, piers] of [[RV.river, RV.riverW, 2], [RV.canal, RV.canalW, 0]]) {
    const x = X(off, z), ry = rot(z), L = W + 16;
    A.box(x, z, ry, L, 9, lvl + 1.2, lvl + 2.6, 0xa9a08e, 0x7f786b);
    for (let i = 1; i <= piers; i++) A.box(X(off - W / 2 + (W * i) / (piers + 1), z), z, ry, 4, 12, lvl - 2, lvl + 1.3, 0x9d9482);
    for (const s of [-4.2, 4.2]) D.box(X(off, z + s), z + s, ry, L, 0.6, lvl + 2.6, lvl + 3.6, 0xa9a08e);
  }

  // ---- the cathedral, on its terrace above the lower town, its great choir (east) to the river ----
  // (the plan: MICHELIN-1919, two transepts and two choirs, the two large towers by the old west choir;
  // 94 m long, the nave 12.4 m wide and vaulted at 18.5 m: ENWP-CATHEDRAL; the towers' height and caps ASSUMED)
  const cu = -565, cz = 5892, cx = X(cu, cz), cr = rot(cz), cy = G(cx, cz) + 1;
  const cat = (lx, lz) => { const f = fr(cx, cz, cr)(lx, 0, lz); return [f[0], f[2]]; };
  const SL = 0x4a5056;
  A.box(cx, cz, cr, 100, 42, G(...cat(48, 0)) - 2, cy, 0xa79d88, 0x6d675b);   // (the terrace it stands on)
  const part = (lx, lz, w, d, h, rise, along = true, cap = SL, hip = 0) => {
    const [x, z] = cat(lx, lz); A.box(x, z, cr, w, d, cy, cy + h, STONE, false);
    if (along) A.roof(x, z, cr, w, d, cy + h, rise, cap, STONE, hip); else A.roof(x, z, cr + Math.PI / 2, d, w, cy + h, rise, cap, STONE, hip);
  };
  part(-5, 0, 46, 13, 20, 8);                                       // the nave
  for (const s of [-1, 1]) part(-5, s * 10, 46, 7, 11, 2.5);        // its aisles
  part(-34, 0, 10, 36, 20, 8, false);                               // the west transept
  part(-45, 0, 12, 13, 19, 7);                                      // the old west choir, square
  part(24, 0, 10, 36, 20, 8, false);                                // the east transept
  part(33, 0, 8, 13, 19, 7);                                        // the great choir
  { const [x, z] = cat(37, 0); A.cyl(x, z, 6.5, cy, cy + 19, 5, STONE, false, 6.5, -cr - Math.PI / 2, -cr + Math.PI / 2); A.cone(x, z, 6.9, cy + 19, 6, 5, SL, -cr - Math.PI / 2, -cr + Math.PI / 2); }
  for (const s of [-1, 1]) {   // the two west towers, with their belfries' louvred openings
    const [x, z] = cat(-45, s * 11.5); A.box(x, z, cr, 9.5, 9.5, cy, cy + 52, STONE, false); A.roof(x, z, cr, 10, 10, cy + 52, 5, SL, STONE, 5);
    const f = fr(x, z, cr);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const k of [-1.9, 1.9]) {
      const p = (a, y) => f(nx * 4.8 + nz * (k + a), y, nz * 4.8 - nx * (k + a));
      A.quad(p(-0.8, cy + 41), p(0.8, cy + 41), p(0.8, cy + 49), p(-0.8, cy + 49), 0x26282a, f(0, cy + 45, 0));
    }
  }
  // ---- the bishop's palace beside it, the court open to the west, terraces stepping down to the east ----
  const pu = -590, pz = 6000, px = X(pu, pz), pr = rot(pz), py = G(px, pz) + 1, pal = (lx, lz) => { const f = fr(px, pz, pr)(lx, 0, lz); return [f[0], f[2]]; };
  A.box(px, pz, pr, 74, 72, G(...pal(40, 0)) - 2, py, 0xa79d88, 0x6d675b);
  { const [x, z] = pal(12, 0); A.box(x, z, pr, 12, 64, py, py + 13, 0xd2c9b6, false); A.roof(x, z, pr + Math.PI / 2, 64, 12, py + 13, 5, SL, 0xd2c9b6, 5); }
  for (const s of [-1, 1]) {
    const [x, z] = pal(-9, s * 26); A.box(x, z, pr, 30, 12, py, py + 13, 0xd2c9b6, false);
    A.roof(x, z, pr, 30, 12, py + 13, 5, SL, 0xd2c9b6, 5, 1, s > 0 ? DARK : 0);   // (shelled in 1916: FRWP-PALAIS)
  }
  for (const [lx, dy] of [[32, 4], [52, 9]]) { const [x, z] = pal(lx, 0); A.box(x, z, pr, 3, 76, G(x, z) - 1.5, py - dy, 0xb4aa94, GRASS); }
  for (let i = 0; i < 14; i++) { const [x, z] = pal(38 + rand() * 12, -30 + rand() * 60); trees.push([x, z, py - 6, 0.6 + 0.3 * rand()]); }

  // ---- the citadel: its barracks (some burnt out in 1916: "The Citadel buildings after the bombardments
  // of 1916", MICHELIN-1919), St Vanne's square abbey tower and its wireless mast ----
  for (const [u, z, L, gutted] of [[-640, 6200, 90, false], [-690, 6330, 80, true], [-640, 6470, 100, false], [-700, 6500, 60, false]]) {
    const x = X(u, z), y = G(x, z);
    A.box(x, z, rot(z) + Math.PI / 2, L, 13, y - 3, y + (gutted ? 8 : 10), 0xc8bfa9, gutted ? DARK : false);
    if (!gutted) A.roof(x, z, rot(z) + Math.PI / 2, L, 13, y + 10, 5, SL, 0xc8bfa9, 4);
  }
  { const x = X(-615, 6330), z = 6330, y = G(x, z); A.box(x, z, rot(z), 9, 9, y - 3, y + 30, 0xbcb29c, false); A.roof(x, z, rot(z), 9, 9, y + 30, 4, SL, 0xbcb29c, 4.5); D.box(x + 14, z + 8, 0, 0.7, 0.7, y, y + 60, 0x3a3a38); }

  // ---- the Chaussée gate on the river: two round towers, crenellated, the portico between ----
  { const u = RV.river - RV.riverW / 2 - 12, z = 6150, ry = rot(z);
    for (const s of [-1, 1]) {
      const x = X(u, z + s * 8), zz = z + s * 8;
      A.cyl(x, zz, 5.2, lvl - 2, lvl + 17, 12, 0xbdb39c, false); A.cyl(x, zz, 5.9, lvl + 16.5, lvl + 20, 12, 0xb3a991, 0x8a8375, 6.1);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; D.box(x + Math.cos(a) * 5.6, zz + Math.sin(a) * 5.6, -a, 0.8, 1.4, lvl + 20, lvl + 21.4, 0xb3a991); }
    }
    A.box(X(u, z), z, ry, 10, 8, lvl - 1, lvl + 13, 0xc4b9a2, false); A.roof(X(u, z), z, ry, 10, 8, lvl + 13, 3, SL, 0xc4b9a2);
  }
  // ---- the other churches (their places ASSUMED): St Sauveur by the Minimes bridge, St Victor by its gate,
  // the College's Jesuit church ----
  for (const [u, z, spire] of [[60, 6425, 14], [185, 6690, 12], [-330, 5990, 0]]) {
    const x = X(u, z), ry = rot(z), y = G(x, z);
    A.box(x, z, ry, 15, 40, y - 1, y + 15, 0xc6bca6, false); A.roof(x, z, ry + Math.PI / 2, 40, 15, y + 15, 6, SL, 0xc6bca6);
    const tz = z - 22; A.box(X(u, tz), tz, ry, 7, 7, y - 1, y + 27, 0xc6bca6, false);
    if (spire) A.cone(X(u, tz), tz, 4.6, y + 27, spire, 8, SL, Math.PI / 8, Math.PI / 8 + Math.PI * 2); else A.roof(X(u, tz), tz, ry, 7, 7, y + 27, 3, SL, 0xc6bca6, 3.5);
  }
  // ---- the gates in the ramparts: towards the Faubourg Pavé (east), St Victor's and the Porte de France (south) ----
  for (const [u, z] of [[300, 6150], [185, 6770], [-300, 6770]]) { const x = X(u, z), ry = rot(z), y = G(x, z); A.box(x, z, ry, 18, 14, y - 1, y + 11, 0xb9af99, false); A.roof(x, z, ry, 18, 14, y + 11, 4, SL, 0xb9af99, 5); }

  // ---- the houses: blocks of them between the streets, on the floor and climbing the valley side ----
  const keep = (u, z, outside) => {
    if (outside) return Math.abs(u - RV.rail) > 12;
    if (!inPoly(OUTLINE, u, z) || inPoly(CIT, u, z) || Math.abs(u - RV.river) < RV.riverW / 2 + 10 || Math.abs(u - RV.canal) < RV.canalW / 2 + 8) return false;
    if ((Math.abs(u - cu) < 58 && Math.abs(z - cz) < 28) || (Math.abs(u - pu) < 64 && Math.abs(z - pz) < 42)) return false;   // the cathedral, the palace and its terraces
    if (Math.abs(z - 6150) < 7 && u > -480) return false;                             // the Rue Chaussée, on to the east gate
    if (Math.hypot(u + 380, z - 6060) < 26 || Math.hypot(u + 75, z - 5905) < 28) return false;   // the Place d'Armes, the Place Chevert
    if ([[60, 6425], [185, 6690], [-330, 5990], [-200, 6150]].some(([a, b]) => Math.abs(u - a) < 16 && Math.abs(z - b) < 32)) return false;
    const pts = [...ring, ...cit];   // (back from the ramparts)
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (segDist(u, z, a, b) < 26) return false; }
    return true;
  };
  // how hard each place has been shelled: everywhere some, most in the old streets below the cathedral
  const hurt = (u, z) => 0.12 + 0.32 * Math.exp(-(((u + 340) / 160) ** 2 + ((z - 5990) / 190) ** 2));
  const burning = [];
  let B = { u: 0, z: 0, t: 0 };   // (the block being built: its middle and how far it is turned)
  const house = (u0, z0, along, w, d, h, big, outside) => {
    const c = Math.cos(B.t), sn = Math.sin(B.t), du = u0 - B.u, dz = z0 - B.z, u = B.u + du * c + dz * sn, z = B.z - du * sn + dz * c;
    if (!keep(u, z, outside)) return;
    const x = X(u, z), ry = rot(z) + B.t + (along ? 0 : Math.PI / 2), f = fr(x, z, ry);
    const ys = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = f(a * w / 2, 0, b * d / 2); return G(p[0], p[2]); });
    const y0 = Math.min(...ys) - 0.6, y1 = G(x, z) + h, wall = WALLS[Math.floor(rand() * WALLS.length)], k = 0.86 + 0.18 * rand();
    const slate = big || rand() < 0.22, roofC = slate ? SLATE[Math.floor(rand() * 3)] : TILE[Math.floor(rand() * TILE.length)];
    const r = rand(), s = hurt(u, z);
    if (r < 0.1 * s) { A.box(x, z, ry, w * 0.9, d * 0.8, y0, G(x, z) + 1.5 + 2 * rand(), 0x8f897d, 0x8f897d, k); return; }   // (a heap of rubble)
    if (r < 0.4 * s) {   // (burnt out: the walls standing, the roof and floors gone)
      A.box(x, z, ry, w, d, y0, y1 - h * 0.25 * rand(), wall, DARK, k * 0.8);
      if (burning.length < 3 && s > 0.3 && rand() < 0.3) burning.push(new THREE.Vector3(x, y1 - 4, z));
      return;
    }
    A.box(x, z, ry, w, d, y0, y1, wall, false, k);
    const rise = (d / 2) * (slate ? 0.85 : 0.45);
    A.roof(x, z, ry, w, d, y1, rise, roofC, wall, big ? Math.min(w, d) / 2 : 0, k, r < s ? DARK : 0);   // (s: roofs broken in)
    if (rand() < 0.75) { const p = f((rand() - 0.5) * (w - 2), 0, 0); D.box(p[0], p[2], ry, 0.9, 0.9, y1 + rise - 1, y1 + rise + 1.6, 0x8a7565); }
  };
  // the blocks: 30–70 m across between streets 5–10 m wide, each turned a little off the next, so the streets
  // wander; houses 5½–9½ m wide round their edges, two to four storeys, outbuildings in the courts behind
  for (let z = 5640 + rand() * 10; z < 6760;) {
    const bz = 32 + rand() * 38;
    for (let u = -700 + rand() * 20; u < 295;) {
      const bu = 30 + rand() * 40, u1 = Math.min(u + bu, 295), z1 = z + bz, up = u < -470, H0 = up ? 9 : 8, Hr = up ? 6 : 5;
      B = { u: (u + u1) / 2, z: (z + z1) / 2, t: (rand() - 0.5) * 0.22 };
      const dN = 9 + rand() * 4, dS = 9 + rand() * 4;
      for (const [zz, dz, dd] of [[z, 1, dN], [z1, -1, dS]]) {
        if (rand() < 0.07 && u1 - u > 30) { house((u + u1) / 2, zz + dz * 7, true, u1 - u - 4, 14, 13 + rand() * 3, true); continue; }
        for (let a = u; a < u1 - 4;) { const fw = 5.5 + rand() * 4, sb = (rand() - 0.5) * 1.2; house(a + fw / 2, zz + dz * (dd / 2 + sb), true, fw - 0.2, dd, H0 + rand() * Hr, false); a += fw; }
      }
      for (const [uu, du] of [[u, 1], [u1, -1]]) {
        const dd = 9 + rand() * 4;
        for (let b = z + dN; b < z1 - dS - 4;) { const fw = 5.5 + rand() * 4; house(uu + du * dd / 2, b + fw / 2, false, fw - 0.2, dd, H0 + rand() * Hr, false); b += fw; }
      }
      for (let i = 0, n = Math.floor((u1 - u - 26) * (z1 - z - 26) / 300); i < n; i++) {
        house(u + 14 + rand() * (u1 - u - 28), z + 14 + rand() * (z1 - z - 28), rand() < 0.5, 5 + rand() * 5, 6 + rand() * 4, 4 + rand() * 4, false);
      }
      u = u1 + 5 + rand() * 5;
    }
    z += bz + 5 + rand() * 5;
  }
  B = { u: 0, z: 0, t: 0 };
  // and the faubourg outside the east gate, along the road up to the heights (ASSUMED)
  for (let i = 0; i < 60; i++) { const z = 6150 + (rand() < 0.5 ? -1 : 1) * (10 + rand() * 12), u = 360 + rand() * 240; house(u, z, false, 6 + rand() * 3, 10, 6 + rand() * 4, false, true); }

  // ---- the ground inside the walls: streets, courts and gardens; and the ditch outside ----
  const S = acc();
  for (let z = 5560; z < 6820; z += 20) for (let u = -790; u < 340; u += 20) {
    const uc = u + 10, zc = z + 10;
    if (!inPoly(OUTLINE, uc, zc) || water(uc, 2)) continue;
    const q = [[u, z], [u + 20, z], [u + 20, z + 20], [u, z + 20]].map(([a, b]) => { const x = X(a, b); return [x, G(x, b) + 0.35, b]; });
    S.quad(...q, inPoly(CIT, uc, zc) ? 0x5f6448 : PAVE, [q[0][0], q[0][1] - 5, q[0][2]], 0.9 + 0.2 * rand());
  }
  for (const [a, b, n] of ditch) {
    const q = [a, b, [b[0] + n[0] * 22, b[1] + n[1] * 22], [a[0] + n[0] * 22, a[1] + n[1] * 22]].map(([x, z]) => [x, G(x, z) + 0.35, z]);
    S.quad(...q, 0x45492f, [q[0][0], q[0][1] - 5, q[0][2]]);
  }

  // ---- the meshes: the town in one; its small things (chimneys, parapets, merlons, the mast) only near ----
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 });
  const town = A.mesh(mat); town.castShadow = town.receiveShadow = true; town.name = 'town';
  const ground = S.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  ground.receiveShadow = true;
  const c = new THREE.Vector3(X(-200, 6200), G(X(-200, 6200), 6200), 6200), lod = new THREE.LOD();
  lod.position.copy(c); lod.addLevel(D.mesh(mat, c), 0); lod.addLevel(new THREE.Object3D(), 2500);
  group.add(town, ground, lod);
  // trees: round crowns on short trunks, in one instanced mesh
  const crown = new THREE.IcosahedronGeometry(4, 0).scale(1, 1.1, 1).translate(0, 7, 0), trunk = new THREE.CylinderGeometry(0.3, 0.4, 4, 5).translate(0, 2, 0);
  const tg = new THREE.BufferGeometry(), cg = crown.toNonIndexed(), kg = trunk.toNonIndexed(), col = [];
  for (const [g, hex] of [[cg, 0x3f4f2c], [kg, 0x4a4236]]) { const cc = new THREE.Color(hex); for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b); }
  tg.setAttribute('position', new THREE.Float32BufferAttribute([...cg.attributes.position.array, ...kg.attributes.position.array], 3));
  tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.computeVertexNormals();
  const im = new THREE.InstancedMesh(tg, mat, trees.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  trees.forEach(([x, z, y, s], i) => im.setMatrixAt(i, M.compose(V.set(x, y - 0.3, z), Q, Sc.set(s, s * (0.9 + 0.3 * rand()), s))));
  im.castShadow = true; group.add(im);
  return { plumes: burning, tris: A.tris + D.tris + S.tris };
}
const segDist = (u, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(u - a[0] - t * dx, z - a[1] - t * dz);
};

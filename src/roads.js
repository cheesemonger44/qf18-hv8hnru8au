// The roads behind the British line, built as solid things on the ground rather than painted on it: each
// road a cambered carriageway with its shoulders, ditches and banks (src/roadplan.js has where each runs).
// Sources and what is ASSUMED: docs/roads-and-supply-notes.md. In short:
//   · the main road: a pre-war road, its crown paved with setts, earth shoulders, ditches either side
//     (SHOE-2023: culverts and ditches as part of a road; roads needing "sand and cobblestone")
//   · the lateral road and the lanes: metalled with broken stone, two wheel ruts worn in
//   · the army's made roads (spurs to the yard, the camp, the dressing station, the dump): rubble and
//     gravel on the earth, and on the chalk downs chalk, as gravel ran short (SHOE-2023, p. 98)
//   · earth tracks: the wagons' tracks to each battery, two ruts with the grass worn off between them
//   · road metal in heaps beside the roads for the repairs that never stopped (UOL-9: the Labour Corps
//     "always repairing shell holes in the roads")
//   · the crossroads the enemy knows: holes filled with rubble, craters on the verges, a wrecked wagon in
//     the ditch (SHOE-2023: crossroads shelled by both sides)
//   · screens of hessian on poles where a road the traffic uses is in the enemy's view, at a few places only
//     (AWM-E01889; Britannica 1922: screens "restricted to a few favourable places")
//   · on the downs in April 1917, a plank road where the main road's last stretch was broken up (planks
//     laid across longitudinal sleepers, half-round edging: BEAN-1917; plank roads at Vimy, SHOE-2023), and
//     duckboard tracks from the lateral road to the communication trenches
//   · direction boards at the junctions (AWM C155056, a board with place names and arrows; wording ASSUMED)
//   · the old road to the village: cut by the trenches, lost in no man's land
//   · on the dry hills, made tracks of beaten earth, stones thrown to the sides
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { zBritish, zGerman, zSupport, zBritishSupport, zBritishReserve, OPEN, inWorks, shelledBehind, oldRoadCrossings, nearTrench } from './front.js';
import { roadPlan, COUNTRY, JUNCTION, HALF, laneZ, rearRoadZ, nearRoad, roadsAt } from './roadplan.js';

const rng = (seed) => { let k = seed; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; };
const col = (r, g, b) => new THREE.Color(r, g, b);

// colours by country (dark: they are lit by a bright sun, as the rest of the ground's things are)
const PAL = {
  summer: { pave: col(0.23, 0.225, 0.205), metal: col(0.235, 0.215, 0.175), made: col(0.25, 0.225, 0.18), earth: col(0.2, 0.17, 0.12), verge: col(0.16, 0.165, 0.095), ditch: col(0.11, 0.1, 0.07), dust: col(0.34, 0.31, 0.25) },
  wet: { pave: col(0.19, 0.185, 0.175), metal: col(0.21, 0.195, 0.17), made: col(0.36, 0.35, 0.32), earth: col(0.13, 0.105, 0.075), verge: col(0.125, 0.135, 0.075), ditch: col(0.07, 0.065, 0.055), dust: col(0.2, 0.18, 0.15) },
  dry: { pave: col(0.33, 0.29, 0.22), metal: col(0.36, 0.31, 0.23), made: col(0.36, 0.31, 0.23), earth: col(0.31, 0.255, 0.18), verge: col(0.27, 0.225, 0.16), ditch: col(0.28, 0.24, 0.18), dust: col(0.38, 0.33, 0.25) },
}[COUNTRY];

// ---------------- textures (grey, the colour comes from the vertices) ----------------
function canvasTex(size, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size, rng(size * 7 + draw.length));
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// setts: small square-ish stones in courses across the road, the joints filled with dirt (the tile is 1.2 m)
const settTex = () => canvasTex(512, (g, S, r) => {
  g.fillStyle = '#7a756c'; g.fillRect(0, 0, S, S);
  const rows = 9, h = S / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * 40; const off = j * h;
    while (x < S) {
      const w = h * (1.05 + r() * 0.5), v = 190 + Math.floor(r() * 55);
      g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
      g.beginPath(); g.roundRect(x + 3, off + 3, w - 6, h - 6, 8); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 6, off + 5, w - 14, 4);
      x += w;
    }
  }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(60,50,40,${r() * 0.18})`; g.fillRect(r() * S, r() * S, 2 + r() * 6, 2 + r() * 6); }
});
// broken stone, rolled in and worn: a grey grit with stones showing (the tile is 2 m)
const metalTex = () => canvasTex(512, (g, S, r) => {
  g.fillStyle = '#c4beb2'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) {
    const v = 120 + Math.floor(r() * 120), s = 1 + r() * r() * 9;
    g.fillStyle = `rgba(${v},${v - 3},${v - 10},${0.5 + r() * 0.5})`; g.fillRect(r() * S, r() * S, s, s * (0.6 + r() * 0.6));
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,60,50,${0.08 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 50, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
});
// earth: clods, footmarks and hoofmarks, a few stones (the tile is 2 m)
const earthTex = () => canvasTex(512, (g, S, r) => {
  g.fillStyle = '#b8b0a2'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const v = 140 + Math.floor(r() * 90); g.fillStyle = `rgba(${v},${v - 6},${v - 16},0.35)`; g.beginPath(); g.ellipse(r() * S, r() * S, 6 + r() * 30, 4 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(70,58,45,0.3)'; g.beginPath(); g.arc(r() * S, r() * S, 4 + r() * 5, 0, 7); g.fill(); }
  for (let i = 0; i < 700; i++) { const v = 150 + Math.floor(r() * 100); g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 3); }
});

// a plank's face: grain along its length, a knot or two, mud trodden onto it (the box's faces each get the
// whole canvas: along the plank on the long faces)
const plankTex = () => canvasTex(256, (g, S, r) => {
  g.fillStyle = '#bdb4a4'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const y = r() * S, v = 120 + Math.floor(r() * 90); g.strokeStyle = `rgba(${v},${v - 10},${v - 25},0.5)`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x / 30 + i) * 2); g.stroke(); }
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(60,40,25,0.6)'; g.beginPath(); g.ellipse(r() * S, r() * S, 4 + r() * 4, 2 + r() * 2, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(55,45,32,${0.25 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 40, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
}, false);

// ---------------- a ribbon along a road ----------------
// smooth and resample a polyline every `step` metres: [{x, z, tx, tz, s}]
function resample(pts, step = 2) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const L = curve.getLength(), n = Math.max(2, Math.ceil(L / step));
  return curve.getSpacedPoints(n).map((p, i, a) => {
    const q = a[Math.max(0, i - 1)], w = a[Math.min(a.length - 1, i + 1)];
    let tx = w.x - q.x, tz = w.z - q.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return { x: p.x, z: p.z, tx, tz, s: (i / n) * L };
  });
}
const RANK = { main: 5, route: 4, lane: 3, made: 2, track: 1, old: 0 };
// the half-width of each kind's carriageway (the travelled part) and the height of its shoulders
const CARRIAGE = { main: 3.4, route: 2.6, lane: 1.8, made: 2.0, track: 1.4, old: 1.2 };
const SHOULDER = { main: 0.24, route: 0.2, lane: 0.16, made: 0.1, track: 0.04, old: 0.02 };

// profiles: [offset across, height above the ground, part]; parts: 'P' paved, 'M' metalled, 'R' made
// (rubble or chalk), 'E' earth, 'V' verge and bank, 'D' ditch
function profile(kind) {
  const mirror = (half) => [...half.map(([o, h, p]) => [-o, h, p]).reverse(), ...half.slice(1)];
  if (COUNTRY === 'dry' && kind !== 'track' && kind !== 'old') {
    // a made track of beaten earth, wide, worn into two lanes of ruts, the stones thrown to the sides
    const w = { main: 3.6, route: 3.2, lane: 2.6, made: 2.4 }[kind];
    return mirror([[0, 0.07, 'E'], [0.5, 0.08, 'E'], [1.1, 0.03, 'E'], [1.4, 0.06, 'E'], [w * 0.75, 0.06, 'E'], [w, 0.0, 'V']]);
  }
  switch (kind) {
    case 'main': return mirror([[0, 0.4, 'P'], [0.8, 0.385, 'P'], [1.6, 0.34, 'P'], [1.7, 0.32, 'E'], [2.6, 0.27, 'E'], [3.4, 0.24, 'V'], [3.8, 0.04, 'D'], [4.2, 0.03, 'D'], [4.6, 0.2, 'V'], [5.0, 0.0, 'V']]);
    case 'route': return mirror([[0, 0.32, 'M'], [0.7, 0.31, 'M'], [1.0, 0.285, 'M'], [1.15, 0.28, 'M'], [1.35, 0.3, 'M'], [2.2, 0.27, 'M'], [2.6, 0.25, 'E'], [3.3, 0.2, 'V'], [3.7, 0.03, 'D'], [4.1, 0.03, 'D'], [4.5, 0.17, 'V'], [4.9, 0.0, 'V']]);
    case 'lane': return mirror([[0, 0.24, 'M'], [0.55, 0.23, 'M'], [0.85, 0.205, 'M'], [1.0, 0.2, 'M'], [1.15, 0.22, 'M'], [1.8, 0.19, 'E'], [2.35, 0.16, 'V'], [2.7, 0.03, 'D'], [3.0, 0.14, 'V'], [3.4, 0.0, 'V']]);
    case 'made': return mirror([[0, 0.2, 'R'], [0.6, 0.19, 'R'], [0.9, 0.16, 'R'], [1.05, 0.16, 'R'], [1.25, 0.18, 'R'], [2.0, 0.12, 'R'], [2.4, 0.08, 'E'], [3.0, 0.0, 'V']]);
    case 'track': return mirror([[0, 0.06, 'E'], [0.45, 0.055, 'E'], [0.7, 0.015, 'E'], [1.0, 0.015, 'E'], [1.25, 0.06, 'E'], [1.6, 0.035, 'E'], [2.1, 0.02, 'V'], [2.6, 0.0, 'V']]);
    case 'old': return mirror([[0, 0.03, 'V'], [0.6, 0.03, 'E'], [0.85, 0.01, 'E'], [1.1, 0.01, 'E'], [1.4, 0.025, 'E'], [1.9, 0.015, 'V'], [2.4, 0.0, 'V']]);
  }
}
const MAT_OF = { P: 'sett', M: 'metal', R: 'metal', E: 'earth', V: 'earth', D: 'earth' };

export function buildRoads(scene) {
  const rand = rng(1917);
  const group = new THREE.Group(); group.name = 'roads';
  const plan = roadPlan();
  if (!plan.length) return { group, craterSpots: [], plan, screens: { metres: 0, runs: [] } };
  const lift = MAP.flat ? 0.004 : 0.012;
  // (geometry is merged in tiles 500 m square, by material, so what is off the screen is not drawn)
  const TILE = 500, tileKey = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
  const parts = new Map();   // 'material|tile' → [geometry]
  const putPart = (m, x, z, g) => { const k = m + '|' + tileKey(x, z); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(g); };
  const craterSpots = [];
  const bridges = oldRoadCrossings();
  // Shell holes in the roads near the line: the lateral road, the old road, the main road forward of the
  // lane. (On the lateral road one every 15 m or so.) The enemy shelled the roads he knew by day and night, and the nearer the line the worse (SHOE-2023;
  // IWM Q 1086, the shelled road to Bapaume through Pozières, Sept 1916). Where a hole is, the road is cut
  // through to the crater beneath; round it the spoil lies on what is left of the road. How many: up to
  // one every 25 m by the front line (ASSUMED), fewer further back.
  const holes = new Map();   // road id → [{ x, z, r }]
  {
    const hr = rng(1916);
    for (const road of plan) {
      if (!['route', 'main', 'old', 'lane'].includes(road.kind)) continue;
      const s = resample(road.pts, 8), list = [];
      for (const p of s) {
        if (road.id === 'main' && p.z > laneZ(p.x) - 20) continue;
        // (the lateral road, a road the enemy knew and could see, shelled hardest of all: ASSUMED)
        // (the old road, unused for two years, no more than the ground round it; none where a trench crosses)
        if (road.kind === 'old' && (nearTrench(p.x, p.z, 10) || bridges.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < 12))) continue;
        const sb = shelledBehind(p.x, p.z), w = (road.kind === 'route' ? Math.max(0.8, sb) * (OPEN ? 0.4 : 1) : road.kind === 'old' ? sb * 0.3 : sb) + (Math.hypot(p.x - JUNCTION.x, p.z - JUNCTION.z) < 90 ? 0.5 : 0);
        if (hr() > 0.85 * w) continue;
        const off = (hr() - 0.5) * 2 * CARRIAGE[road.kind], x = p.x - p.tz * off, z = p.z + p.tx * off;
        const r = 1.2 + Math.pow(hr(), 1.6) * 2.4;   // (field guns' to 5.9-in. howitzers')
        list.push({ x, z, r });
        craterSpots.push({ x, z, r: r * 1.05, age: hr() * 0.45 });
      }
      holes.set(road.id, list);
    }
  }
  const j = JUNCTION;
  // on the downs, the main road's last stretch is a plank road (below), not the paved road
  const plankFrom = COUNTRY === 'wet' ? -600 : null;

  // (close round a hole in any road: earth over the surface)
  const hs2 = (x, z) => { for (const hs of holes.values()) for (const h of hs) if (Math.abs(x - h.x) < h.r * 2 && Math.abs(z - h.z) < h.r * 2 && Math.hypot(x - h.x, z - h.z) < h.r * 1.9) return true; return false; };
  // ---- each road's ribbon: one strip per material, sharing their edges ----
  for (const road of plan) {
    let samples = resample(road.pts, road.kind === 'track' || road.kind === 'old' ? 2 : road.kind === 'made' ? 2.5 : 3.5);
    if (road.id === 'main' && plankFrom !== null) samples = samples.filter((p) => p.z > plankFrom - 3);
    const prof = profile(road.kind), myRank = RANK[road.kind], carr = CARRIAGE[road.kind];
    // gaps: the old road, where the trenches cut it and in no man's land
    const skip = (p) => {
      if (road.kind !== 'old') return false;
      if (OPEN) return inWorks(p.x, p.z);
      const zb = zBritish(p.x), zg = zGerman(p.x);
      if (p.z < zb + 10 && p.z > zg - 10) return true;   // (no man's land: grown over, shelled to nothing)
      // (the front lines cut it, their parapets across it; our support and reserve lines are bridged, so it
      // stops only at the trench's edge, under the bridge's ends)
      if ([zb, zg, zSupport(p.x)].some((t) => Math.abs(p.z - t) < 7)) return true;
      return bridges.some((c) => Math.abs(p.z - c.zf(p.x)) < 1.7) || (!bridges.some((c) => c.id === 'support') && Math.abs(p.z - zBritishSupport(p.x)) < 7) || (!bridges.some((c) => c.id === 'reserve') && Math.abs(p.z - zBritishReserve(p.x)) < 7);
    };
    // runs of samples not skipped
    const runs = []; let cur = [];
    for (const p of samples) { if (skip(p)) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); }
    if (cur.length > 1) runs.push(cur);
    for (const whole of runs) for (let c0 = 0; c0 < whole.length - 1; c0 += 140) {
      const run = whole.slice(c0, Math.min(whole.length, c0 + 141));   // (in pieces of 140 samples, for the tiles)
      // split the profile into its materials' spans: each segment between two profile points takes the
      // material of its outer point; a span's last point is the next span's first, so the strips meet
      const segM = []; for (let i = 0; i + 1 < prof.length; i++) segM.push(MAT_OF[prof[Math.abs(prof[i][0]) > Math.abs(prof[i + 1][0]) ? i : i + 1][2]]);
      const spans = []; let a = 0;
      for (let i = 1; i <= segM.length; i++) if (i === segM.length || segM[i] !== segM[a]) { spans.push({ m: segM[a], a, b: i }); a = i; }
      // the ruts: the low points within the carriageway
      const rutK = prof.map(([o, h, part], k) => {
        if (part === 'D' || Math.abs(o) >= carr || k === 0 || k === prof.length - 1) return false;
        const p0 = prof[k - 1][1], p1 = prof[k + 1][1];
        return h <= p0 + 1e-6 && h <= p1 + 1e-6 && (h < p0 - 0.005 || h < p1 - 0.005);
      });
      // (a span's last point is the next span's first, so the strips meet)
      for (const sp of spans) {
        const nP = sp.b - sp.a + 1, pos = [], uv = [], cl = [], idx = [];
        const tile = sp.m === 'sett' ? 1.2 : 2.0;
        for (let i = 0; i < run.length; i++) {
          const p = run[i], nx = -p.tz, nz = p.tx;
          for (let k = sp.a; k <= sp.b; k++) {
            const [off, h0, part] = prof[k];
            const x = p.x + nx * off, z = p.z + nz * off;
            let h = h0 * (0.9 + rand() * 0.2);
            // where roads cross: the lesser goes under the greater's carriageway; the greater's ditches are
            // filled where the lesser crosses them (a culvert)
            for (const o of roadsAt(x, z)) {
              if (o.id === road.id) continue;
              const oRank = RANK[o.kind], oC = CARRIAGE[o.kind];
              if (oRank > myRank || (oRank === myRank && o.id < road.id)) {
                if (o.d < oC + 0.4) h = Math.min(h, -0.08);
                else if (o.d < HALF[o.kind]) h = Math.min(h, SHOULDER[o.kind] * 0.8);
              } else if (o.d < CARRIAGE[o.kind] + 0.5 && Math.abs(off) > carr) h = Math.max(h, SHOULDER[road.kind]);
            }
            pos.push(x, H(x, z) + h + lift, z);
            uv.push(off / tile, p.s / tile);
            const c = PAL[{ P: 'pave', M: road.kind === 'made' ? 'made' : 'metal', R: 'made', E: road.kind === 'track' || road.kind === 'old' ? 'earth' : 'earth', V: 'verge', D: 'ditch' }[part]];
            // ruts darker, the crown a little lighter, the whole mottled along its length
            const rut = rutK[k] ? 0.78 : 1;
            let k2 = rut * (0.88 + 0.24 * rand()) * (0.92 + 0.08 * Math.sin(p.s / 23 + road.id.length));
            // near the line: mud and earth thrown over the road, in patches (more the nearer the line)
            let cc = c;
            if (holes.get(road.id) && holes.get(road.id).length) {
              const sb = road.kind === 'route' ? Math.max(0.8, shelledBehind(x, z)) * (OPEN ? 0.4 : 1) : shelledBehind(x, z);
              const patch = Math.max(0, Math.sin(p.s / 7.3 + off * 0.9 + road.id.length) * Math.sin(p.s / 3.1 - off * 1.7) - 0.15) * 1.6;
              const m = Math.min(1, patch * sb * 1.5 + sb * 0.25 + (hs2(x, z) ? 0.9 : 0));
              cc = c.clone().lerp(PAL.earth, m * 0.9); k2 *= 1 - m * 0.3;
            }
            cl.push(cc.r * k2, cc.g * k2, cc.b * k2);
          }
          if (i < run.length - 1) {
            const r0 = i * nP, r1 = (i + 1) * nP, hs = holes.get(road.id);
            for (let k = 0; k < nP - 1; k++) {
              // (not where a shell hole has blown the road away)
              if (hs && hs.length) {
                const o = (prof[sp.a + k][0] + prof[sp.a + k + 1][0]) / 2, q = run[i], q2 = run[i + 1];
                const cx = (q.x + q2.x) / 2 - q.tz * o, cz = (q.z + q2.z) / 2 + q.tx * o;
                if (hs.some((h) => Math.hypot(cx - h.x, cz - h.z) < h.r * 0.92)) continue;
              }
              idx.push(r0 + k, r0 + k + 1, r1 + k, r0 + k + 1, r1 + k + 1, r1 + k);
            }
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
        g.setIndex(idx); g.computeVertexNormals();
        const mid = run[Math.floor(run.length / 2)];
        putPart(sp.m, mid.x, mid.z, g);
      }
    }
  }
  const texs = { sett: settTex(), metal: metalTex(), earth: earthTex() };
  const roadMats = {};
  for (const k of Object.keys(texs)) roadMats[k] = new THREE.MeshStandardMaterial({ map: texs[k], vertexColors: true, roughness: 0.97, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  for (const [key, list] of parts) {
    const k = key.split('|')[0], g = mergeGeometries(list, false); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, roadMats[k]); mesh.receiveShadow = true; mesh.name = 'road-' + key;
    mesh.matrixAutoUpdate = false; group.add(mesh);
  }

  // ---------------- the things on and beside the roads, merged ----------------
  const geos = [];
  const add = (geo, c, x, y, z, ry = 0, rx = 0, rz = 0, s) => {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), s ? new THREE.Vector3(...s) : new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), k = 0.85 + rand() * 0.3;
    for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const P0 = g.attributes.position; geos.push({ g, key: tileKey(P0.getX(0), P0.getZ(0)) });
  };
  const STONE = COUNTRY === 'wet' ? col(0.13, 0.125, 0.115) : COUNTRY === 'dry' ? col(0.2, 0.175, 0.14) : col(0.16, 0.15, 0.135), CHALK = col(0.3, 0.295, 0.27), WOOD = col(0.08, 0.06, 0.04), IRON = col(0.045, 0.045, 0.042);
  const HESSIAN = col(0.052, 0.043, 0.027), PAINT = col(0.05, 0.06, 0.035), TIMBER = col(0.09, 0.068, 0.045);
  const byId = Object.fromEntries(plan.map((r) => [r.id, r]));
  const roadAt = (id, frac) => { const s = resample(byId[id].pts, 2); return s[Math.min(s.length - 1, Math.max(0, Math.round(frac * (s.length - 1))))]; };

  // ---- heaps of road metal beside the metalled roads, for the repairs (every 120 m or so, ASSUMED) ----
  const stoneLump = new THREE.DodecahedronGeometry(0.12, 0);
  const heap = (x, z, len) => {
    const g = H(x, z);
    add(new THREE.CylinderGeometry(0.35, len * 0.5, 0.55, 9, 1).scale(1, 1, 0.55), COUNTRY === 'wet' && rand() < 0.4 ? CHALK : STONE, x, g + 0.27, z, rand() * 3);
    for (let i = 0; i < 10; i++) add(stoneLump, STONE, x + (rand() - 0.5) * len * 0.9, g + 0.05 + rand() * 0.3, z + (rand() - 0.5) * 0.6, rand() * 3, rand() * 3);
  };
  for (const road of plan) {
    if (!['main', 'route', 'lane'].includes(road.kind) || COUNTRY === 'dry') continue;
    const s = resample(road.pts, 6);
    for (let i = 10; i < s.length - 10; i += 18 + Math.floor(rand() * 8)) {
      const p = s[i], side = rand() < 0.5 ? 1 : -1, off = side * (CARRIAGE[road.kind] + 0.6);
      if (road.id === 'main' && plankFrom !== null && p.z < plankFrom) continue;
      const x = p.x - p.tz * off, z = p.z + p.tx * off;
      if (roadsAt(x, z).some((o) => o.id !== road.id && o.d < HALF[o.kind] + 2)) continue;
      heap(x, z, 1.6 + rand() * 1.2);
    }
  }
  // on the dry hills: the stones thrown off the tracks, in rough lines along their sides
  if (COUNTRY === 'dry') for (const road of plan) {
    if (road.kind === 'track' || road.kind === 'old') continue;
    const s = resample(road.pts, 1.5), w = { main: 3.6, route: 3.2, lane: 2.6, made: 2.4 }[road.kind];
    for (let i = 0; i < s.length; i++) for (const side of [-1, 1]) {
      if (rand() < 0.45) continue;
      const p = s[i], off = side * (w + 0.1 + rand() * 0.6), x = p.x - p.tz * off, z = p.z + p.tx * off;
      if (nearRoad(x, z) < -w) continue;
      const r = 0.08 + rand() * 0.16;
      add(stoneLump, STONE, x, H(x, z) + r * 0.4, z, rand() * 3, rand() * 3, 0, [r / 0.12, r / 0.15, r / 0.12]);
    }
  }

  // ---- the crossroads the enemy knows: filled holes, craters on the verges, a wrecked wagon ----
  {
    // holes in the road filled with rubble and earth, lumpy and darker than the road
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2, d = 4 + rand() * 40;
      const along = rand() < 0.5;
      const x = j.x + (along ? (rand() - 0.5) * 80 : (rand() - 0.5) * 3), z = along ? MAP.roadZ(j.x + (x - j.x)) + (rand() - 0.5) * 3 : j.z + d * 0.9;
      const g = H(x, z) + (along ? 0.27 : 0.35), r = 1.0 + rand() * 0.9;
      const mound = new THREE.CylinderGeometry(r, r * 1.08, 0.08, 24, 1);
      { const P = mound.attributes.position; for (let v = 0; v < P.count; v++) { const th = Math.atan2(P.getZ(v), P.getX(v)), k = 0.85 + 0.1 * Math.sin(th * 2 + i) + 0.06 * Math.sin(th * 5 + i * 2); P.setX(v, P.getX(v) * k); P.setZ(v, P.getZ(v) * k); } }
      add(mound, (COUNTRY === 'dry' ? PAL.dust : PAL.earth.clone().lerp(STONE, 0.3)).clone().multiplyScalar(0.7), x, g, z, a);
      for (let k = 0; k < 26; k++) { const rr = r * Math.sqrt(rand()) * 0.85, aa = rand() * 7; add(stoneLump, rand() < 0.25 ? col(0.09, 0.045, 0.03) : STONE.clone().multiplyScalar(0.8), x + Math.cos(aa) * rr, g + 0.03, z + Math.sin(aa) * rr, rand() * 3, rand() * 3, 0, [0.5 + rand() * 0.5, 0.4, 0.5 + rand() * 0.5]); }
    }
    // craters off the road, either side of the junction (fresh and old)
    for (let i = 0; i < 12; i++) {
      const side = rand() < 0.5 ? -1 : 1, x = j.x + (rand() - 0.5) * 120, z = MAP.roadZ(x) + side * (7 + rand() * 25);
      if (nearRoad(x, z) < 2) continue;
      craterSpots.push({ x, z, r: 1.4 + rand() * 1.8, age: rand() * 0.6 });
    }
    // a G.S. wagon, hit and pushed into the ditch, on its side, a wheel off
    {
      const p = roadAt('route', (j.x - 60 - (-3350)) / 6700), off = 4.0;
      const x = p.x - p.tz * off, z = p.z + p.tx * off, g = H(x, z), ry = -Math.atan2(p.tz, p.tx);
      add(new THREE.BoxGeometry(3.3, 0.6, 1.6), PAINT, x, g + 0.85, z, ry, 0, 1.2);
      for (const [lx, r] of [[1.15, 0.55], [-1.15, 0.7]]) add(new THREE.CylinderGeometry(r, r, 0.09, 12).rotateZ(Math.PI / 2), IRON, x + Math.cos(ry) * lx, g + 1.5, z - Math.sin(ry) * lx, ry + Math.PI / 2, 0, 1.2);
      add(new THREE.CylinderGeometry(0.55, 0.55, 0.09, 12), IRON, x + 2.6, g + 0.05, z + 1.2, rand());
      add(new THREE.CylinderGeometry(0.05, 0.05, 3, 5).rotateZ(Math.PI / 2), WOOD, x - 1.2, g + 0.1, z + 2.2, 0.8);
    }
  }

  // ---- round each hole in a road: earth and broken road thrown out over the surface ----
  for (const [id, hs] of holes) for (const h of hs) {
    const rr = rng(Math.floor(h.x * 13 + h.z * 7));
    // the spoil: low heaps of earth and broken road round the lip, thrown furthest one way
    for (let k = 0; k < 5; k++) {
      const a = rr() * Math.PI * 2, d = h.r * (1.05 + rr() * 0.4), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d, rs = h.r * (0.45 + rr() * 0.35);
      const mound = new THREE.SphereGeometry(rs, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.5, 0.38, 1);
      add(mound, PAL.earth.clone().multiplyScalar(0.3 + rr() * 0.15), x, H(x, z) + 0.1, z, a);
    }
    for (let k = 0; k < 14; k++) {
      const a = rr() * Math.PI * 2, d = h.r * (1.0 + rr() * 0.9), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
      const top = (roadsAt(x, z).find((o) => o.id === id) || { d: 99 }).d < CARRIAGE[plan.find((r) => r.id === id).kind] ? 0.3 : 0.15;
      add(stoneLump, rr() < 0.5 ? STONE.clone().multiplyScalar(0.8) : PAL.earth.clone().multiplyScalar(0.6), x, H(x, z) + top, z, rr() * 3, rr() * 3, 0, [1 + rr() * 1.5, 0.5 + rr() * 0.5, 1 + rr() * 1.5]);
    }
  }

  // ---- the old road's bridges over our support and reserve trenches (src/front.js, oldRoadCrossings) ----
  // A trench bridge for the guns going forward: two sills bedded either side of the trench, three baulks
  // spanning it, planks laid across them, a wheel guard along each side, the ends banked up with sandbags.
  // Its make is ASSUMED, after the plank roads of the time (BEAN-1917) and the trench bridges of the
  // engineers' manuals; that there were such bridges, NIOTW p. 67.
  for (const c of bridges) {
    const x = c.x, z = c.z, dzdx = (c.zf(x + 1) - c.zf(x - 1)) / 2, along = Math.atan2(dzdx, 1);   // (the trench's line)
    const ca = Math.cos(along), sa = Math.sin(along);
    // the road's way over: across the trench (u across the road, v along it, towards the enemy −v)
    const P = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca];
    const gy = Math.max(H(...P(0, -2.2)), H(...P(0, 2.2)), H(x, z)), top = gy + 0.32;
    const TIM = col(0.075, 0.058, 0.04), PLK = col(0.085, 0.068, 0.048);
    for (const v of [-1.75, 1.75]) { const [px, pz] = P(0, v); add(new THREE.BoxGeometry(3.6, 0.25, 0.3), TIM, px, gy + 0.08, pz, -along); }
    for (const u of [-1.0, 0, 1.0]) { const [px, pz] = P(u, 0); add(new THREE.BoxGeometry(0.25, 0.25, 4.0), TIM, px, top - 0.17, pz, -along); }
    for (let v = -1.9; v <= 1.9; v += 0.27) { const [px, pz] = P((rand() - 0.5) * 0.06, v); add(new THREE.BoxGeometry(3.05, 0.05, 0.25), PLK, px, top - 0.02, pz, -along + (rand() - 0.5) * 0.02); }
    for (const u of [-1.4, 1.4]) { const [px, pz] = P(u, 0); add(new THREE.BoxGeometry(0.15, 0.15, 4.0), TIM, px, top + 0.06, pz, -along); }
    // the ends banked up to it with sandbags and earth, so the wheels can climb on
    for (const sd of [-1, 1]) {
      const [px, pz] = P(0, sd * 2.6);
      add(new THREE.BoxGeometry(3.0, 0.3, 1.2), PAL.earth.clone().multiplyScalar(0.45), px, H(px, pz) + 0.12, pz, -along, sd * 0.12);
    }
  }

  // ---- the plank road (the downs): planks across longitudinal sleepers, half-round edging ----
  let planks = null;
  if (plankFrom !== null) {
    const s = resample(byId.main.pts, 0.05).filter((p) => p.z <= plankFrom + 1);
    // the old road under it, broken up: a wide band of mud and rubble
    {
      const pos = [], cl = [], idx = [], nP = 5;
      const offs = [[-4.6, 0.0], [-2.2, 0.12], [0, 0.16], [2.2, 0.12], [4.6, 0.0]];
      s.forEach((p, i) => {
        if (i % 40) return;
        for (const [o, h] of offs) { const x = p.x - p.tz * o, z = p.z + p.tx * o; pos.push(x, H(x, z) + h * (0.7 + rand() * 0.6) + lift, z); const k = 0.5 + rand() * 0.3; cl.push(PAL.earth.r * k, PAL.earth.g * k, PAL.earth.b * k); }
      });
      const n = pos.length / 3 / nP;
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < nP - 1; k++) { const a = i * nP + k, b = a + nP; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).map((_, k) => (k % 2 ? Math.floor(k / 2 / nP) * 2 : (k / 2 % nP)) / 2), 2));
      const m = new THREE.Mesh(g, roadMats.earth); m.receiveShadow = true; m.name = 'old road under the planks'; group.add(m);
      // water standing in the holes either side of the planks
      const water = new THREE.MeshStandardMaterial({ color: 0x0c0e0f, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      for (let n = 0; n < 40; n++) {
        const p = s[Math.floor(rand() * s.length)], o = (rand() < 0.5 ? -1 : 1) * (1.9 + rand() * 2.2), x = p.x - p.tz * o, z = p.z + p.tx * o;
        const w = new THREE.Mesh(new THREE.CircleGeometry(0.35 + rand() * 0.75, 14).rotateX(-Math.PI / 2).scale(1, 1, 0.5 + rand() * 0.6), water);
        w.position.set(x, H(x, z) + 0.12 + lift, z); w.rotation.y = rand() * 3; w.receiveShadow = true; group.add(w);
      }
    }
    // the planks: 10 ft long, 9–12 in wide, 2–2½ in thick (BEAN-1917), laid close; some missing, some sprung
    const list = [];
    let along = 0, i = 0;
    while (i < s.length) {
      const w = (9 + rand() * 3) * 0.0254, p = s[i];
      if (rand() > 0.015) list.push({ p, w, t: (2 + rand() * 0.5) * 0.0254, tilt: rand() < 0.04 ? (rand() - 0.5) * 0.2 : (rand() - 0.5) * 0.02, yaw: (rand() - 0.5) * 0.04, shift: (rand() - 0.5) * 0.15 });
      along += w + 0.015 + rand() * 0.025;
      i = Math.round(along / 0.05);
    }
    const plankGeo = new THREE.BoxGeometry(3.05, 1, 1);
    planks = new THREE.InstancedMesh(plankGeo, new THREE.MeshStandardMaterial({ map: plankTex(), color: 0xffffff, roughness: 0.92, metalness: 0 }), list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const deckY = 0.24;
    list.forEach((k, n) => {
      const { p } = k, x = p.x - p.tz * k.shift, z = p.z + p.tx * k.shift;
      // (each plank lies on its sleepers, following the fall of the ground across the road)
      const hP = H(x + p.tz * 1.525, z - p.tx * 1.525), hM = H(x - p.tz * 1.525, z + p.tx * 1.525);
      e.set(k.tilt, -Math.atan2(p.tz, p.tx) + Math.PI / 2 + k.yaw, Math.atan2(hP - hM, 3.05), 'YXZ');
      m4.compose(v.set(x, (hP + hM) / 2 + deckY + lift, z), q.setFromEuler(e), sc.set(1, k.t, k.w));
      planks.setMatrixAt(n, m4);
      // (new beech pale; older planks weathered grey-brown; many plastered with mud)
      const c = 0.035 + rand() * 0.07, mud = rand() < 0.4 ? 0.6 : 1;
      planks.setColorAt(n, new THREE.Color(c * 1.3 * mud, c * 1.02 * mud, c * 0.68 * mud));
    });
    planks.castShadow = planks.receiveShadow = true;
    group.add(planks);
    // the longitudinal sleepers under the planks (seen at the ends), and the half-round edging along each side
    for (const o of [-1.4, -0.7, 0, 0.7, 1.4]) {
      const pts = s.filter((_, i2) => i2 % 60 === 0).map((p) => { const x = p.x - p.tz * o, z = p.z + p.tx * o; return new THREE.Vector3(x, H(x, z) + deckY - 0.1 + lift, z); });
      geos.push({ g: colourTube(pts, 0.09, 4, TIMBER), key: 'tube' });
    }
    for (const o of [-1.42, 1.42]) {
      const pts = s.filter((_, i2) => i2 % 60 === 0).map((p) => { const x = p.x - p.tz * o, z = p.z + p.tx * o; return new THREE.Vector3(x, H(x, z) + deckY + 0.06 + lift, z); });
      geos.push({ g: colourTube(pts, 0.076, 6, col(0.06, 0.047, 0.032)), key: 'tube' });
    }
  }

  // (no duckboard tracks: the communication trenches now run back to the lateral road itself, src/front.js)

  // ---- screens of hessian on poles, where a road the traffic uses is in the enemy's view ----
  const screens = buildScreens(plan, rand, add, geos, HESSIAN, WOOD);

  // ---- direction boards at the junctions (AWM C155056: names and arrows painted on planks) ----
  const boards = new THREE.Group(); boards.name = 'road boards'; group.add(boards);
  const board = (x, z, faceYaw, lines) => {
    const g = H(x, z);
    add(new THREE.BoxGeometry(0.1, 2.6, 0.1), WOOD, x, g + 1.3, z, faceYaw);
    lines.forEach(([text, dir], i) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96;
      const k = c.getContext('2d');
      k.fillStyle = '#d8d0bc'; k.fillRect(0, 0, 512, 96);
      for (let n = 0; n < 60; n++) { k.fillStyle = `rgba(110,90,60,${Math.random() * 0.12})`; k.fillRect(0, Math.random() * 96, 512, 1 + Math.random() * 2); }
      k.fillStyle = '#16120c'; k.font = 'bold 58px Georgia, serif'; k.textBaseline = 'middle';
      k.textAlign = 'center'; k.fillText(text, 256 + (dir > 0 ? -34 : 34), 52);
      // the arrow, painted at the end it points to
      k.lineWidth = 9; k.strokeStyle = '#16120c'; k.beginPath();
      const ax = dir > 0 ? 470 : 42, s2 = dir > 0 ? -1 : 1;
      k.moveTo(ax + s2 * 52, 48); k.lineTo(ax, 48); k.moveTo(ax + s2 * 22, 28); k.lineTo(ax, 48); k.lineTo(ax + s2 * 22, 68); k.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.03), [WOODMAT, WOODMAT, WOODMAT, WOODMAT, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), WOODMAT]);
      m.position.set(x + Math.sin(faceYaw) * 0.07 + Math.cos(faceYaw) * 0.55 * dir, g + 2.3 - i * 0.3, z + Math.cos(faceYaw) * 0.07 - Math.sin(faceYaw) * 0.55 * dir);
      m.rotation.y = faceYaw; m.rotation.z = (Math.random() - 0.5) * 0.04; m.castShadow = true;
      boards.add(m);
    });
  };
  // (each board faces the traffic coming up the main road from the rear: +z, so it is read facing −z)
  const onMain = (z) => { const s = resample(byId.main.pts, 2); let best = s[0]; for (const p of s) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p; return best; };
  {
    const signs = [
      [3430, [['LIGHT RLY', 1]]],
      [2570, [['CAMP', -1]]],
      [rearRoadZ(-1130) + 12, [['WAGON LINES', 1]]],
      [1070, [['A.D.S.', -1]]],
      [1020, [['DUMP', 1]]],
    ];
    for (const [z, lines] of signs) { const p = onMain(z); const side = lines[0][1]; board(p.x + side * 5.7, p.z + 1.5, 0, lines); }
  }

  const thingMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const byTile = new Map();
  for (const { g, key } of geos) { if (!byTile.has(key)) byTile.set(key, []); byTile.get(key).push(g); }
  for (const [key, list] of byTile) {
    const merged = mergeGeometries(list, false); merged.computeBoundingSphere();
    const things = new THREE.Mesh(merged, thingMat);
    things.castShadow = things.receiveShadow = true; things.matrixAutoUpdate = false; things.name = 'road things ' + key;
    group.add(things);
  }
  scene.add(group);
  return { group, craterSpots, plan, screens };
}
const WOODMAT = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: 0.95 });

// a tube along points, coloured (for sleepers and edging)
function colourTube(pts, r, seg, c) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(2, pts.length * 2), r, seg, false).toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

// ---------------- screens ----------------
// Where the enemy can see a road: from his observers along his support line (a house, a tree, a mound:
// eye 6 m up, ASSUMED) and from the church tower in the village, out to 2,200 m (ASSUMED: beyond that, on
// a hazy day, a wagon on a road is hard to make out from the ground). A road point is seen if the line from
// some observer to a point 2.5 m above it (a loaded wagon) clears the ground all the way.
// Screened, where seen, at a few places only: the main road forward of the lane, the lateral road for
// 250 m either side of the crossroads, and the lane where each battery's track turns off it.
function buildScreens(plan, rand, add, geos, HESSIAN, WOOD) {
  const obs = [];
  for (let x = -2400; x <= 2400; x += 400) obs.push({ x, z: zSupport(x), y: H(x, zSupport(x)) + 6 });
  obs.push({ x: MAP.village.x, z: MAP.village.z, y: H(MAP.village.x, MAP.village.z) + 18 });
  const seen = (x, z) => {
    const ty = H(x, z) + 2.5;
    for (const o of obs) {
      const d = Math.hypot(x - o.x, z - o.z);
      if (d > 2200) continue;
      let clear = true;
      const n = Math.ceil(d / 25);
      for (let i = 1; i < n; i++) { const t = i / n, px = o.x + (x - o.x) * t, pz = o.z + (z - o.z) * t; if (H(px, pz) > o.y + (ty - o.y) * t - 0.3) { clear = false; break; } }
      if (clear) return true;
    }
    return false;
  };
  const byId = Object.fromEntries(plan.map((r) => [r.id, r]));
  const turnOffs = plan.filter((r) => r.id.startsWith('bt-') && !r.id.includes('siege') && !r.id.includes('heavy')).map((r) => r.pts[r.pts.length - 1][0]);
  const want = [
    { id: 'main', sides: [-1, 1], ok: (p) => p.z < laneZ(p.x) - 6 },
    { id: 'route', sides: [-1], ok: (p) => Math.abs(p.x - JUNCTION.x) < 250 && Math.abs(p.x - JUNCTION.x) > 7 },
    { id: 'lane', sides: [-1], ok: (p) => turnOffs.some((tx) => Math.abs(p.x - tx) < 60 && Math.abs(p.x - tx) > 4) },
  ];
  let total = 0; const runs = [];
  for (const w of want) {
    const road = byId[w.id]; if (!road) continue;
    const s = resample(road.pts, 3);
    for (const side of w.sides) {
      let run = [];
      const flush = () => { if (run.length > 3) { hang(run, side); total += run.length * 3; const m = run[Math.floor(run.length / 2)]; runs.push({ id: w.id, x: m.x, z: m.z, len: run.length * 3 }); } run = []; };
      for (const p of s) { if (w.ok(p) && seen(p.x, p.z)) run.push(p); else flush(); }
      flush();
    }
    function hang(run, side) {
      const off = side * (HALF[road.kind] + 0.5);
      const top = [], bot = [];
      run.forEach((p, i) => {
        const x = p.x - p.tz * off, z = p.z + p.tx * off, g = H(x, z);
        // poles every 3 m; hessian from 0.3 m to 2.7 m, sagging between them, torn away here and there
        add(new THREE.CylinderGeometry(0.04, 0.05, 3.0, 5), WOOD, x, g + 1.5, z, 0, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.06);
        top.push([x, z, g + 2.75 - (i % 2 ? 0.05 : 0)]); bot.push([x, z, g + 0.3]);
      });
      // the cloth: a strip between the poles, each bay its own, some gone
      for (let i = 0; i + 1 < top.length; i++) {
        if (rand() < 0.07) continue;
        const [x0, z0, t0] = top[i], [x1, z1, t1] = top[i + 1], b0 = bot[i][2], b1 = bot[i + 1][2];
        const torn = rand() < 0.15 ? 0.5 + rand() * 0.8 : 0;
        const pos = [], idx = [];
        for (let k = 0; k <= 4; k++) {
          const t = k / 4, sag = Math.sin(Math.PI * t) * 0.12, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
          const bulge = Math.sin(Math.PI * t) * 0.08 * side;
          pos.push(x + bulge * 0, t0 + (t1 - t0) * t - sag, z + bulge, x, b0 + (b1 - b0) * t + (k > 1 && k < 4 ? torn : 0), z + bulge);
          if (k < 4) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        // (weathered unevenly: each bay its own shade, a few patched with a newer piece)
        add(g, HESSIAN.clone().multiplyScalar(rand() < 0.12 ? 1.5 : 0.75 + rand() * 0.45), 0, 0, 0);
      }
    }
  }
  return { metres: total, runs };
}

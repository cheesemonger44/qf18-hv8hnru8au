// Barbed wire, built strand by strand on its pickets, in the patterns of the period, and in the state a
// belt was in after months in the line: whole in places, cut by shellfire in others, patched at night.
// Sources (docs/wire-and-ruin-notes.md):
//   · British: Notes for Infantry Officers on Trench Warfare (General Staff, 1916; NIOTW): the near edge
//     of the entanglement about 20 yds from the trench, at least 10 yds broad, 2 ft 6 in high enough
//     (p. 32); a second belt beyond, its outer edge 40 or 50 yds out, "sometimes" (p. 32); fences of long
//     posts with short pickets for the aprons, iron screw pickets "now issued" (p. 32; figs. 23–25: posts
//     5 ft 10½ in, short pickets 2 ft 8 in); knife-rests "handy for blocking gaps" (fig. 33), the small one
//     2 ft 6 in high and 6 ft long (fig. 36); concertinas (fig. 38), "gooseberries" (fig. 35); the wire
//     inspected every night, a permanent wiring party in each company for its repair (p. 33).
//   · German: from 1915 two belts about 30 yds wide and 15 yds apart, 3–5 ft high, double and triple
//     thickness wire (Wynne, 1976, via Wikipedia, Capture of Contalmaison).
// The strands are drawn by distance: within about 50 m as wire with its barbs; out to 800 m as lines on
// real pickets; beyond that as the grey haze a belt is from far off (the old texture), so that strands
// far thinner than a pixel do not shimmer. Each belt is built in 300 m chunks as the camera comes near, its
// close-up wire in 30 m tiles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './ground.js';
import { strip, wireTexture } from './trenches.js';
import { dimmed } from './sky.js';

const IN = 0.0254, FT = 0.3048;
const TILE = 30, NEAR = 50, MID = 800, DROP = 900;
// a hash of integers to [0, 1)
const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647 + 1013904223) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return ((h >>> 0) % 1000003) / 1000003; };

// Belt spec: { zf, off, depth, x0, x1, style: 'british' | 'german' | 'thin', height, seed, gaps: [x…] }
//   off: the belt's centre line, from the trench (negative: towards −z); its rows run from off − depth/2 to off + depth/2
export function buildWire(scene, specs) {
  const group = new THREE.Group(); group.name = 'wire';
  scene.add(group);
  // The wire's finish (Masefield, The Old Front Line, 1917): "The wire used in front of our lines was generally
  // galvanized, and remained grey after months of exposure. The enemy wire, not being galvanized, rusted to a
  // black colour, and shows up black at a great distance." So ours a dull zinc grey, theirs black with rust;
  // new wire of either brighter. (Dark values: the sky lights the wire strongly.) Each strand a shade apart.
  const FINISH = {
    british: { old: new THREE.Color(0.11, 0.112, 0.11), fresh: new THREE.Color(0.2, 0.205, 0.2) },
    german: { old: new THREE.Color(0.02, 0.018, 0.016), fresh: new THREE.Color(0.06, 0.06, 0.058) },
    thin: { old: new THREE.Color(0.05, 0.04, 0.032), fresh: new THREE.Color(0.1, 0.1, 0.095) },
  };
  const strandCol = (B, s) => { const f = FINISH[B.style] || FINISH.british, c = (s.fresh ? f.fresh : f.old).clone(), k = 0.8 + 0.4 * ((s.pts.length * 7 + Math.floor(s.pts[0].x * 13)) % 10) / 10; return c.multiplyScalar(k); };
  const WOOD = new THREE.Color(0.04, 0.03, 0.02), IRON = new THREE.Color(0.016, 0.011, 0.008);   // (dark: the sky lights their sides strongly)
  const lineMat = dimmed(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }));   // (lit as the ground is: src/sky.js)
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  const wireMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.5 });
  // the haze, for far off
  const hazeOf = (color) => new THREE.MeshStandardMaterial({ map: wireTexture(), color, roughness: 0.7, metalness: 0.4, side: THREE.DoubleSide,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const HAZE = { british: hazeOf(0xd8d8d4), german: hazeOf(0x2a2826), thin: hazeOf(0x8a8278) };

  // The belts in chunks of 300 m, each with its haze (one draw call), and in tiles of 30 m within a chunk:
  // a chunk near the camera has all its tiles built and its haze hidden.
  const tiles = [], chunks = [];
  for (const [bi, b] of specs.entries()) {
    const B = prepare(b, bi);
    for (let cx0 = b.x0; cx0 < b.x1; cx0 += TILE * 10) {
      const cx1 = Math.min(b.x1, cx0 + TILE * 10), mx = (cx0 + cx1) / 2;
      const ch = { c: new THREE.Vector3(mx, H(mx, b.zf(mx) + b.off), b.zf(mx) + b.off), half: (cx1 - cx0) / 2, tiles: [] };
      // the haze: a low tent over the belt and a fence of it down the middle
      const pts = []; for (let xx = cx0; xx <= cx1 + 0.01; xx += 6) pts.push([Math.min(xx, cx1), b.zf(Math.min(xx, cx1)) + b.off]);
      const d = b.depth / 2, h = b.height || 0.9;
      const geos = [[[-d, 0.05], [-d * 0.35, h * 0.85], [0, h]], [[0, h], [d * 0.35, h * 0.85], [d, 0.05]], [[0, 0.02], [0, h * 0.95]]].map((prof) => strip(pts, prof, { uLen: 4 }));
      ch.haze = new THREE.Mesh(mergeGeometries(geos, false), HAZE[b.style] || HAZE.british);
      ch.haze.matrixAutoUpdate = false; ch.haze.receiveShadow = true;
      group.add(ch.haze);
      for (let x = cx0; x < cx1; x += TILE) {
        const t = { B, x0: x, x1: Math.min(cx1, x + TILE), obj: null, near: null, chunk: ch };
        const tx = (t.x0 + t.x1) / 2;
        t.c = new THREE.Vector3(tx, H(tx, b.zf(tx) + b.off), b.zf(tx) + b.off);
        ch.tiles.push(t); tiles.push(t);
      }
      chunks.push(ch);
    }
  }

  // ---------------- the layout of a belt: pickets and strands, a function of position only ----------------
  function prepare(b, bi) {
    const seed = (b.seed || 1) * 7919 + bi * 131;
    const style = b.style;
    // rows of pickets across the belt (offsets from its centre line) and the spacing along it
    let rows, every, postH, kinds;
    if (style === 'british') {
      // fences 2 to 3 yds apart, staggered, with apron pickets 1.6 m out beyond the outer fences (NIOTW figs. 25–27)
      const nF = Math.max(2, Math.round((b.depth - 3.2) / 2.6) + 1);
      const fences = []; for (let r = 0; r < nF; r++) fences.push(-((nF - 1) * 2.6) / 2 + r * 2.6);
      rows = [fences[0] - 1.6, ...fences, fences[nF - 1] + 1.6];
      kinds = rows.map((_, r) => (r === 0 || r === rows.length - 1 ? 'anchor' : 'long'));
      every = 3.0; postH = b.height || 0.95;
    } else if (style === 'german') {
      const n = Math.max(3, Math.round(b.depth / 2.4) + 1);
      rows = []; for (let r = 0; r < n; r++) rows.push(-b.depth / 2 + (r / (n - 1)) * b.depth);
      kinds = rows.map(() => 'long');
      every = 2.7; postH = b.height || 1.2;
    } else {
      rows = [-b.depth / 2, b.depth / 2]; kinds = ['long', 'long']; every = 3.6; postH = b.height || 0.8;
    }
    // the state of each stretch along the belt: 'ok', 'cut' (by shellfire), 'patched', and the patrol gaps
    const P = b.state || { cut: 0.3, patched: 0.15 };
    const stretchAt = (x) => {
      // (a lane left right through the belt, opposite a machine gun: lanes [{ x, w }])
      for (const l of b.lanes || []) if (Math.abs(x - l.x) < l.w / 2) return 'lane';
      for (const g of b.gaps || []) if (Math.abs(x - g) < 9) return 'gap';
      const k = Math.floor((x - b.x0) / 22), r = hash(seed, k, 7);
      return r < P.cut ? 'cut' : r < P.cut + P.patched ? 'patched' : 'ok';
    };
    // picket i in row r: where it stands, what it is, what has happened to it
    const post = (i, r) => {
      const stag = r % 2 ? every * 0.5 : 0;
      const x = b.x0 + i * every + stag + (hash(seed, i, r * 3 + 1) - 0.5) * 0.7;
      const z = b.zf(x) + b.off + rows[r] * (b.side || 1) + (hash(seed, i, r * 3 + 2) - 0.5) * 0.5;
      const st = stretchAt(x), h = hash(seed, i, r * 3 + 3);
      let cond = 'ok';
      if (st === 'lane') cond = 'gone';
      else if (st === 'cut') cond = h < 0.16 ? 'gone' : h < 0.38 ? 'down' : h < 0.66 ? 'lean' : 'ok';
      else if (st === 'gap') {
        // a lane through the wire for patrols, slanting so it cannot be seen straight through (NIOTW fig. 33)
        const lane = (b.gaps || []).find((g) => Math.abs(x - g) < 9);
        const across = (rows[r] - rows[0]) / (rows[rows.length - 1] - rows[0] || 1);
        if (Math.abs(x - (lane + (across - 0.5) * 8)) < 1.8) cond = 'gone';
      } else if (h < 0.06) cond = 'lean';
      const iron = hash(seed, i, r * 3 + 4) < (style === 'german' ? 0.8 : 0.6);
      const fresh = st === 'patched' && hash(seed, i, r * 3 + 5) < 0.6;
      const tall = kinds[r] === 'long' ? postH * (0.92 + 0.16 * hash(seed, i, r * 3 + 6)) : 0.28;
      const g = H(x, z);
      // its lean (radians) and the way it leans
      const la = cond === 'lean' ? 0.25 + 0.4 * hash(seed, i, r * 3 + 7) : cond === 'down' ? 1.45 : 0.04 * (hash(seed, i, r * 3 + 8) - 0.5);
      const ld = hash(seed, i, r * 3 + 9) * Math.PI * 2;
      const top = new THREE.Vector3(x + Math.sin(la) * Math.cos(ld) * tall, g + Math.cos(la) * tall + (cond === 'down' ? 0.05 : 0), z + Math.sin(la) * Math.sin(ld) * tall);
      return { x, z, g, cond, iron, fresh, tall, la, ld, top, st, kind: kinds[r] };
    };
    // a point a fraction up a picket (along its lean)
    const up = (p, f) => new THREE.Vector3(p.x + (p.top.x - p.x) * f, p.g + (p.top.y - p.g) * f, p.z + (p.top.z - p.z) * f);
    return { b, seed, style, rows, every, kinds, post, up, stretchAt, i0: 0, iOf: (x) => Math.floor((x - b.x0) / every) };
  }

  // ---------------- one tile's things ----------------
  // strands: [{ pts: [Vector3…], fresh }]; solids: geometries (pickets, knife-rests, coils)
  function layout(t) {
    const { B } = t, { b, rows, post, up } = B;
    const strands = [], solids = [];
    const rnd = (k) => hash(B.seed, Math.floor(t.x0), k);
    let rk = 0; const R = () => hash(B.seed + 17, Math.floor(t.x0 * 10), rk++);
    const i0 = B.iOf(t.x0), i1 = B.iOf(t.x1);
    // a strand from a to b: taut (a little sag), slack (lying on the ground between), or broken (two ends
    // fallen and curled on the ground)
    const taut = (a, c, sag = 0.03) => { const pts = []; for (let k = 0; k <= 6; k++) { const f = k / 6, p = a.clone().lerp(c, f); p.y -= Math.sin(Math.PI * f) * sag; pts.push(p); } return pts; };
    const onGround = (p, lift = 0.04) => p.setY(H(p.x, p.z) + lift);
    const slack = (a, c) => {
      const pts = [a.clone()], n = 8, side = (R() - 0.5) * 1.2;
      for (let k = 1; k < n; k++) {
        const f = k / n, p = a.clone().lerp(c, f);
        p.x += Math.sin(f * Math.PI) * side + (R() - 0.5) * 0.25; p.z += (R() - 0.5) * 0.4;
        const lie = Math.sin(Math.PI * f);
        p.y = p.y * (1 - lie) + (H(p.x, p.z) + 0.05 + R() * 0.12) * lie;
        pts.push(p);
      }
      pts.push(c.clone());
      return pts;
    };
    const broken = (a, c) => {
      // each end falls and curls on the ground some way towards the other
      for (const [p, q] of [[a, c], [c, a]]) {
        const pts = [p.clone()], L = p.distanceTo(q) * (0.25 + R() * 0.3), dir = q.clone().sub(p).setY(0).normalize();
        let cur = p.clone(); const n = 6;
        for (let k = 1; k <= n; k++) {
          cur = cur.clone().addScaledVector(dir, L / n); cur.x += (R() - 0.5) * 0.3; cur.z += (R() - 0.5) * 0.3;
          const f = k / n; cur.y = p.y * (1 - f) + (H(cur.x, cur.z) + 0.04 + R() * 0.1) * f;
          pts.push(cur);
        }
        // a curl at the end
        const c0 = cur.clone(), rr = 0.15 + R() * 0.2;
        for (let k = 1; k <= 6; k++) { const a2 = k / 6 * Math.PI * 2; pts.push(onGround(new THREE.Vector3(c0.x + Math.cos(a2) * rr - rr, 0, c0.z + Math.sin(a2) * rr), 0.05 + R() * 0.06)); }
        strands.push({ pts, fresh: false });
      }
    };
    // a wire between two pickets at fractions fa, fb up them, by their state and the stretch's
    const span = (pa, pb, fa, fb) => {
      if (pa.cond === 'gone' && pb.cond === 'gone') return;
      const a = up(pa, fa), c = up(pb, fb), fresh = pa.fresh && pb.fresh;
      if (pa.cond === 'gone' || pb.cond === 'gone') {
        // one end's picket is gone: the wire lies trailing from the other
        const keep = pa.cond === 'gone' ? c : a, lost = (pa.cond === 'gone' ? a : c).clone();
        onGround(lost, 0.05); strands.push({ pts: slack(keep, lost), fresh }); return;
      }
      const cut = pa.st === 'cut' || pb.st === 'cut';
      if (cut && R() < 0.35) { broken(a, c); return; }
      if (pa.cond === 'down' || pb.cond === 'down' || (cut && R() < 0.3)) { strands.push({ pts: slack(a, c), fresh }); return; }
      strands.push({ pts: taut(a, c, 0.02 + R() * 0.04 + (cut ? 0.1 : 0)), fresh });
    };

    // pickets and their wires
    const nr = rows.length;
    for (let i = i0 - 1; i <= i1; i++) {
      for (let r = 0; r < nr; r++) {
        const p = post(i, r);
        if (p.x < t.x0 || p.x >= t.x1) continue;
        // the picket
        if (p.cond !== 'gone') solids.push(picket(p));
        else if (p.st !== 'lane' && R() < 0.4) solids.push(stump(p));
        // its wires to the next picket along the row, and across to the next row
        const q = post(i + 1, r);
        if (B.style === 'british') {
          if (p.kind === 'long') for (const f of [0.1, 0.3, 0.5, 0.72, 0.95]) span(p, q, f, f);
          else span(p, q, 0.8, 0.8);   // (along the aprons' foot)
          if (r + 1 < nr) {
            const n1 = post(r % 2 ? i + 1 : i, r + 1), n0 = post(r % 2 ? i : i - 1, r + 1);
            if (p.kind === 'anchor' || n1.kind === 'anchor') {
              // the apron: wires from the fence's posts down to the short pickets, and along it
              const fa = (k) => (p.kind === 'anchor' ? 0.8 : k), fb = (k) => (n1.kind === 'anchor' ? 0.8 : k);
              for (const k of [0.95, 0.6, 0.3]) span(p, n1, fa(k), fb(k));
              span(p, n0, fa(0.95), n0.kind === 'anchor' ? 0.8 : 0.95);
            } else { span(p, n1, 0.95, 0.08); span(p, n1, 0.08, 0.95); span(p, n1, 0.15, 0.15); span(p, n0, 0.9, 0.1); }
          }
        } else if (B.style === 'german') {
          for (const f of [0.15, 0.45, 0.75, 0.95]) span(p, q, f, f);
          if (r + 1 < nr) {
            for (const j of r % 2 ? [i, i + 1] : [i - 1, i]) {
              const n1 = post(j, r + 1);
              span(p, n1, 0.95, 0.95); span(p, n1, 0.95, 0.2); span(p, n1, 0.2, 0.95);
            }
          }
        } else {
          for (const f of [0.2, 0.6, 0.95]) span(p, q, f, f);
          if (r + 1 < nr) { const n1 = post(i, r + 1); span(p, n1, 0.9, 0.15); span(p, n1, 0.15, 0.9); }
        }
      }
    }
    // loose wire thrown over the top: the German belts double and triple (Wynne); ours here and there
    // (NIOTW fig. 26, "trip, fence and loose wire")
    for (let k = 0; k < (B.style === 'german' ? 6 : B.style === 'british' ? 2 : 0); k++) {
      const x = t.x0 + R() * (t.x1 - t.x0), z = b.zf(x) + b.off + (R() - 0.5) * b.depth * (b.side || 1);
      strands.push({ pts: coil(x, z, 1.8 + R() * 2, 0.35 + R() * 0.3, (b.height || 0.9) * (0.6 + R() * 0.4), R), fresh: false });
    }
    // the patched stretches: a knife-rest dropped into the worst gap, a concertina run out along the front,
    // and a few gooseberries thrown out (NIOTW figs. 35, 36, 38)
    const front = (x) => b.zf(x) + b.off + (rows[0] - 1.0) * (b.side || 1);
    for (let x = t.x0 + 4; x < t.x1; x += 11) {
      const st = B.stretchAt(x);
      if (st === 'patched') {
        if (R() < 0.6) knifeRest(x + (R() - 0.5) * 4, b.zf(x) + b.off + (R() - 0.5) * b.depth * 0.6 * (b.side || 1), R() * 0.5 - 0.25 + Math.atan2(b.zf(x + 1) - b.zf(x), 1), R() < 0.5, true);
        if (R() < 0.5) strands.push({ pts: concertina(x, front(x), 9.1, R), fresh: true });
        if (R() < 0.5) gooseberry(x + (R() - 0.5) * 8, front(x) - (b.side || 1) * (R() * 3), R);
      } else if (st === 'gap' && Math.abs(x - (b.gaps || []).find((g) => Math.abs(x - g) < 9)) < 6) {
        // a knife-rest lying ready beside the lane, to close it (NIOTW fig. 33)
        knifeRest(x + 3, b.zf(x) + b.off + (b.side || 1) * (rows[0] - 0.5), 0.1, false, false);
      } else if (st === 'cut' && R() < 0.35) {
        // shellfire has thrown a tangle of wire and a picket or two into a heap
        strands.push({ pts: coil(x + (R() - 0.5) * 6, b.zf(x) + b.off + (R() - 0.5) * b.depth * (b.side || 1), 2.5, 0.5, 0.25, R, true), fresh: false });
      }
    }
    return { strands, solids };

    function knifeRest(x, z, yaw, small, fresh) {
      // two X-frames joined by a bar, wired over: the small one 6 ft long and 2 ft 6 in high (NIOTW fig. 36)
      const L = small ? 6 * FT : 10 * FT, Hh = 2.5 * FT * (small ? 1 : 1.3), g = H(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
      const P = (u, v, h) => new THREE.Vector3(x + u * c - v * s, g + h, z + u * s + v * c);
      const legs = [];
      for (const u of [-L / 2, L / 2]) for (const sgn of [-1, 1]) legs.push([P(u, -sgn * Hh * 0.6, 0), P(u, sgn * Hh * 0.45, Hh * 1.05)]);
      for (const [a, c2] of legs) solids.push(bar(a, c2, 0.035, WOOD));
      solids.push(bar(P(-L / 2 - 0.1, 0, Hh * 0.55), P(L / 2 + 0.1, 0, Hh * 0.55), 0.04, WOOD));
      // the wire round it: strands from leg to leg, and round the ends
      const ends = legs.map(([a, c2]) => [a, a.clone().lerp(c2, 0.5), c2]);
      for (let k = 0; k < 3; k++) for (const [ai, bi] of [[0, 2], [1, 3], [0, 3], [1, 2]]) strands.push({ pts: taut(ends[ai][k], ends[bi][k], 0.03), fresh });
      for (const e of [0, 2]) for (let k = 0; k < 3; k++) strands.push({ pts: taut(ends[e][k], ends[e + 1][2 - k], 0.02), fresh });
    }
    function gooseberry(x, z, R2) {
      // a ball of barbed wire on hoops, thrown out over the parapet (NIOTW fig. 35; its size ASSUMED, about 2 ft)
      const r = 0.3 + R2() * 0.1, g = H(x, z) + r * 0.9;
      for (let k = 0; k < 4; k++) {
        const pts = [], ax = k * Math.PI / 4;
        for (let j = 0; j <= 16; j++) { const a = j / 16 * Math.PI * 2; pts.push(new THREE.Vector3(x + Math.cos(a) * r * Math.cos(ax), g + Math.sin(a) * r, z + Math.cos(a) * r * Math.sin(ax))); }
        strands.push({ pts, fresh: true });
      }
    }
  }
  // a concertina: a coil of barbed wire run out along the ground, about 10 yds of it (Adams 1917, via
  // Wikipedia; its diameter, about 2 ft 6 in, ASSUMED)
  function concertina(x, z, len, R2) {
    const pts = [], r = 0.38, turns = 22;
    for (let k = 0; k <= turns * 14; k++) {
      const f = k / (turns * 14), a = f * turns * Math.PI * 2, xx = x - len / 2 + f * len;
      pts.push(new THREE.Vector3(xx + Math.sin(a) * 0.05, H(xx, z) + r + Math.sin(a) * r * 0.95 + (R2() - 0.5) * 0.03, z + Math.cos(a) * r));
    }
    return pts;
  }
  // a loose coil or heap of wire
  function coil(x, z, len, r, h, R2, heap = false) {
    const pts = [], n = 40;
    for (let k = 0; k <= n; k++) {
      const f = k / n, a = f * Math.PI * 2 * (3 + R2() * 0.2), xx = x - len / 2 + f * len, zz = z + Math.cos(a) * r + (R2() - 0.5) * 0.2;
      pts.push(new THREE.Vector3(xx + (R2() - 0.5) * 0.2, H(xx, zz) + (heap ? 0.1 : h) + Math.sin(a) * r * (heap ? 0.4 : 0.8), zz));
    }
    return pts;
  }
  // a picket: an angle-iron screw picket or a wooden stake, standing, leaning or lying (posts 5 ft 10½ in
  // with about 4 ft 3 in above the ground, short pickets 2 ft 8 in: NIOTW fig. 24)
  function picket(p) {
    const base = new THREE.Vector3(p.x, p.g - 0.25, p.z), top = p.top.clone();
    if (p.cond === 'down') { base.set(p.x, p.g + 0.05, p.z); top.y = Math.max(top.y, H(top.x, top.z) + 0.05); }
    if (p.iron) {
      // an angle-iron: two flanges
      const dir = top.clone().sub(base).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      if (side.lengthSq() < 0.1) side.set(1, 0, 0);
      const fwd = new THREE.Vector3().crossVectors(dir, side).normalize();
      const g1 = bar(base.clone().addScaledVector(side, 0.012), top.clone().addScaledVector(side, 0.012), 0.022, IRON, 0.006, side);
      const g2 = bar(base.clone().addScaledVector(fwd, 0.012), top.clone().addScaledVector(fwd, 0.012), 0.022, IRON, 0.006, fwd);
      return mergeGeometries([g1, g2], false);
    }
    return bar(base, top, 0.055, WOOD);
  }
  function stump(p) { return bar(new THREE.Vector3(p.x, p.g - 0.1, p.z), new THREE.Vector3(p.x + 0.02, p.g + 0.15 + 0.2 * hash(p.x | 0, p.z | 0), p.z), 0.05, p.iron ? IRON : WOOD); }
  // a square bar from a to b (w wide, d deep), coloured
  function bar(a, b2, w, c, d = w, face = null) {
    const L = a.distanceTo(b2), g = new THREE.BoxGeometry(face ? w : w, L, d).toNonIndexed();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b2.clone().sub(a).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b2, 0.5), q, new THREE.Vector3(1, 1, 1)));
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3), k = 0.85 + 0.3 * hash((a.x * 10) | 0, (a.z * 10) | 0);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }

  // ---------------- building a tile at each level ----------------
  function buildMid(ch) {
    // (a chunk's tiles together: one set of lines and one mesh of pickets)
    const strands = [], solids = [];
    for (const t of ch.tiles) { const L = t.cache || (t.cache = layout(t)); strands.push(...L.strands); solids.push(...L.solids); }
    const obj = new THREE.Group();
    // the strands as lines
    const pos = [], col = [];
    for (const s of strands) {
      const c = strandCol(ch.tiles[0].B, s);
      for (let k = 0; k + 1 < s.pts.length; k++) { const a = s.pts[k], b2 = s.pts[k + 1]; pos.push(a.x, a.y, a.z, b2.x, b2.y, b2.z); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const lines = new THREE.LineSegments(lg, lineMat); lines.matrixAutoUpdate = false;
    obj.add(lines);
    if (solids.length) {
      const m = new THREE.Mesh(mergeGeometries(solids, false), solidMat);
      m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false;
      obj.add(m);
    }
    return obj;
  }
  // close to: each strand as twisted wire (two strands of about 2½ mm, drawn a little thicker so that it
  // can be seen: about 9 mm across, ASSUMED) with its barbs every 5 in or so
  function buildNear(t) {
    const { strands } = t.cache || (t.cache = layout(t));
    const pos = [], col = [], r = 0.005;
    const tmp = new THREE.Vector3(), nA = new THREE.Vector3(), nB = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const pushTri = (a, b2, c, cc) => { pos.push(a.x, a.y, a.z, b2.x, b2.y, b2.z, c.x, c.y, c.z); for (let k = 0; k < 3; k++) col.push(cc.r, cc.g, cc.b); };
    // (their wire "some sixteen barbs to the foot", Masefield: drawn every 2½ in., ours every 5 in.)
    const barbStep = t.B.style === 'german' ? 0.065 : 0.12;
    for (const s of strands) {
      const c = strandCol(t.B, s);
      let barbAt = 0.06, along = 0;
      for (let k = 0; k + 1 < s.pts.length; k++) {
        const a = s.pts[k], b2 = s.pts[k + 1], d = tmp.subVectors(b2, a), L = d.length();
        if (L < 1e-4) continue;
        d.normalize();
        nA.crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
        nB.crossVectors(d, nA).normalize();
        // a triangular prism along the segment
        const ring = (p) => [0, 1, 2].map((j) => { const an = j / 3 * Math.PI * 2; return p.clone().addScaledVector(nA, Math.cos(an) * r).addScaledVector(nB, Math.sin(an) * r); });
        const ra = ring(a), rb = ring(b2);
        for (let j = 0; j < 3; j++) { const j2 = (j + 1) % 3; pushTri(ra[j], rb[j], rb[j2], c); pushTri(ra[j], rb[j2], ra[j2], c); }
        // the barbs: four points sticking out, a tiny cross
        while (barbAt < along + L) {
          const p = a.clone().addScaledVector(d, barbAt - along), q1 = nA.clone().multiplyScalar(0.02), q2 = nB.clone().multiplyScalar(0.02);
          const tw = d.clone().multiplyScalar(0.004);
          pushTri(p.clone().add(q1), p.clone().sub(q1), p.clone().add(tw), c);
          pushTri(p.clone().add(q2), p.clone().sub(q2), p.clone().sub(tw), c);
          barbAt += barbStep + ((k * 7 + barbAt * 31) % 1) * 0.02;
        }
        along += L;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wireMat);
    m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
    // (both faces: the barbs are flat)
    m.material.side = THREE.DoubleSide;
    return m;
  }

  // ---------------- each frame (every few): bring the tiles near the camera up to their level ----------------
  let frame = 0, built = 0;
  const update = (cam) => {
    if (frame++ % 6) return;
    let budget = 5;   // (tiles built in one frame at most, so that walking along a belt never stalls)
    // a chunk is near when the camera is within MID of any part of it
    for (const ch of chunks) { const d = ch.c.distanceTo(cam); ch.near = d - ch.half < MID; ch.far = d - ch.half > DROP; }
    let chunkBudget = 2;
    for (const ch of chunks.filter((c) => c.near && !c.obj).sort((a, b2) => a.c.distanceTo(cam) - b2.c.distanceTo(cam))) {
      if (chunkBudget-- <= 0) break;
      ch.obj = buildMid(ch); group.add(ch.obj); built++;
    }
    for (const ch of chunks) {
      if (ch.far && ch.obj) { group.remove(ch.obj); ch.obj.traverse((o) => o.geometry && o.geometry.dispose()); ch.obj = null; for (const t of ch.tiles) t.cache = null; }
      ch.haze.visible = !ch.obj;
    }
    // close to: each tile's wire as wire
    const sorted = tiles.filter((t) => t.chunk.obj || t.near).map((t) => [t.c.distanceTo(cam), t]).sort((a, b2) => a[0] - b2[0]);
    for (const [d, t] of sorted) {
      const wantNear = d < NEAR + TILE * 0.7;
      if (wantNear && t.chunk.obj && !t.near && budget > 0) { t.near = buildNear(t); group.add(t.near); budget--; }
      if (!wantNear && t.near && d > NEAR + TILE) { group.remove(t.near); t.near.geometry.dispose(); t.near = null; }
    }
  };
  return { group, update, tiles, chunks, stats: () => ({ chunks: chunks.length, mid: chunks.filter((c) => c.obj).length, near: tiles.filter((t) => t.near).length, built }) };
}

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
// How it is drawn: a strand of wire is far finer than a pixel beyond a few metres (two twisted wires, about
// 5 mm across). Each strand, picket and barb is drawn at least a pixel wide and made fainter in proportion
// (the share of the pixel it would cover), so that a belt builds up, strand over strand, into the brownish
// haze it was from far off instead of a solid stripe of one-pixel black lines, and nothing thin shimmers.
// Within about 20 m the strands are wire with their barbs; out to 800 m lines on real pickets; beyond, a
// faint band (the old texture) that fades in as the lines fade out, so that nothing pops in. Each belt is
// built in 300 m chunks as the camera comes near, its close-up wire in 30 m tiles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './ground.js';
import { strip, wireTexture } from './trenches.js';
import { dimmed } from './sky.js';

const IN = 0.0254, FT = 0.3048;
const TILE = 30, NEAR = 45, MID = 800, DROP = 900;
// the distances (m) over which the close-up wire gives way to lines, the lines and pickets fade out, and the
// far band fades in; the last two as seen by the naked eye (de: the distance over the lens's magnification,
// so that through field glasses the wire stays wire as far again)
const XNEAR = [12, 20], XFAR = [560, 790], XHAZE = [260, 620];
const DE = 'd / (projectionMatrix[1][1] * 0.3839)';   // (tan 21°: half the 42° lens of the orbit camera)
// the render target's height in pixels, for the size of a pixel at a distance, and the camera looking (both
// set as each is drawn)
const U = { uH: { value: 1000 } }, VIEW = { pos: null, cam: null };
const track = (o) => { o.onBeforeRender = (r, s, c) => { const t = r.getRenderTarget(); U.uH.value = t ? t.height : r.domElement.height; if (c.position === VIEW.pos) VIEW.cam = c; }; return o; };
const sm = ([a, b], d = 'd') => `smoothstep(${a.toFixed(1)}, ${b.toFixed(1)}, ${d})`;
// A material made "fine": vCov, about the share of a pixel covered (lifted a little, to the power ¾, as the
// eye sees it), multiplies its alpha. Meshes carry ctr (a point on the axis of the strand or picket each
// vertex belongs to, and its radius) and are widened about it to a pixel, gain times as dense as drawn;
// lines (width: GLSL, the wire's apparent width in m, of px, a pixel's size there) are a pixel wide
// already. fade: GLSL, of the distance d (or de, above).
function fine(mat, { width = null, gain = '1.0', fade = '1.0' } = {}) {
  mat.transparent = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uH = U.uH;
    const px = 'd * 2.0 / (projectionMatrix[1][1] * uH)', de = `float de = ${DE};`;
    sh.vertexShader = `uniform float uH; varying float vCov;${width ? '' : ' attribute vec4 ctr;'}\n` + sh.vertexShader.replace('#include <begin_vertex>', width
      ? `vec3 transformed = vec3(position); { float d = length((modelViewMatrix * vec4(position, 1.0)).xyz), px = ${px}; ${de} vCov = pow(min(1.0, (${width}) / px), 0.75) * ${fade}; }`
      : `vec3 transformed = vec3(position); { float d = length((modelViewMatrix * vec4(ctr.xyz, 1.0)).xyz), s = max(1.0, ${px} / (2.0 * ctr.w)); ${de} transformed = ctr.xyz + (position - ctr.xyz) * s; vCov = pow(min(1.0, (${gain}) / s), 0.75) * ${fade}; }`);
    sh.fragmentShader = 'varying float vCov;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a *= vCov;');
  };
  mat.customProgramCacheKey = () => `wire|${width}|${gain}|${fade}`;
  return mat;
}
// a hash of integers to [0, 1)
const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647 + 1013904223) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return ((h >>> 0) % 1000003) / 1000003; };

// Belt spec: { zf, off, depth, x0, x1, style: 'british' | 'german' | 'thin', height, seed, gaps: [x…] }
//   off: the belt's centre line, from the trench (negative: towards −z); its rows run from off − depth/2 to off + depth/2
export function buildWire(scene, specs) {
  const group = new THREE.Group(); group.name = 'wire';
  scene.add(group);
  // The wire's finish (Masefield, The Old Front Line, 1917): "The wire used in front of our lines was generally
  // galvanized, and remained grey after months of exposure. The enemy wire, not being galvanized, rusted to a
  // black colour, and shows up black at a great distance." So ours a dull zinc grey; theirs rusted, a dark
  // red-brown close to (the colour of rusted iron: ASSUMED), its belts dark as a mass far off; new wire of
  // either brighter. Each strand a shade apart.
  const FINISH = {
    british: { old: new THREE.Color(0.16, 0.162, 0.158), fresh: new THREE.Color(0.26, 0.265, 0.26) },
    german: { old: new THREE.Color(0.08, 0.06, 0.048), fresh: new THREE.Color(0.15, 0.14, 0.13) },
    thin: { old: new THREE.Color(0.11, 0.085, 0.065), fresh: new THREE.Color(0.17, 0.165, 0.16) },
  };
  const strandCol = (B, s) => { const f = FINISH[B.style] || FINISH.british, c = (s.fresh ? f.fresh : f.old).clone(), k = 0.8 + 0.4 * ((s.pts.length * 7 + Math.floor(s.pts[0].x * 13)) % 10) / 10; return c.multiplyScalar(k); };
  // weathered timber, and rusted iron pickets (ASSUMED shades)
  const WOOD = new THREE.Color(0.075, 0.06, 0.045), IRON = new THREE.Color(0.07, 0.042, 0.028);
  // the lines: close to, a 5 mm strand with its barbs (9 mm, ASSUMED); farther off, a belt holds many more
  // strands than are drawn ("double and triple thickness": Wynne), so as they merge each line stands for
  // more, up to 3 cm where a pixel is 22 cm across, about 220 m off (ASSUMED, matched by eye; field glasses
  // see finer). Unlit, so dimmed as the ground is at night (src/sky.js); not writing depth, so that strand
  // over strand they add up.
  const WIDTH = 'mix(0.009, 0.03, smoothstep(0.015, 0.22, px))';
  const lineMat = dimmed(fine(new THREE.LineBasicMaterial({ vertexColors: true, depthWrite: false }), { width: WIDTH, fade: `${sm(XNEAR)} * (1.0 - ${sm(XFAR, 'de')})` }));
  const solidMat = fine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }), { fade: `(1.0 - ${sm(XFAR, 'de')})` });
  const wireMat = fine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.15, side: THREE.DoubleSide, forceSinglePass: true }), { gain: '1.8', fade: `(1.0 - ${sm(XNEAR)})` });
  // the band, for far off: fading in as the lines fade out
  const hazeOf = (color, opacity) => {
    const m = new THREE.MeshStandardMaterial({ map: wireTexture(), color, opacity, roughness: 1, metalness: 0, side: THREE.DoubleSide, forceSinglePass: true,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying float vD;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vD = -mvPosition.z / (projectionMatrix[1][1] * 0.3839);');
      sh.fragmentShader = 'varying float vD;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n  gl_FragColor.a *= ${sm(XHAZE, 'vD')};`);
    };
    m.customProgramCacheKey = () => 'wirehaze';
    return m;
  };
  const HAZE = { british: hazeOf(0xb8b8b2, 0.35), german: hazeOf(0x5a4232, 0.45), thin: hazeOf(0x847a6e, 0.3) };

  // The belts in chunks of 300 m, each with its band (one draw call), and in tiles of 30 m within a chunk:
  // a chunk near the camera has all its tiles built.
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
      ch.haze = track(new THREE.Mesh(mergeGeometries(geos, false), HAZE[b.style] || HAZE.british));
      ch.haze.matrixAutoUpdate = false; ch.haze.receiveShadow = true; ch.haze.renderOrder = -1;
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
    // the bursts that cut a stretch: one or two in each, somewhere across the belt; how far a point (x, the
    // offset across the belt) is from the nearest, as a share of its reach (3 to 6 m: ASSUMED)
    const burst = (x, across) => {
      const k = Math.floor((x - b.x0) / 22);
      let best = 9;
      for (let j = 0; j < (hash(seed, k, 14) < 0.5 ? 1 : 2); j++) {
        const bx = b.x0 + (k + 0.15 + 0.7 * hash(seed, k, 11 + j * 4)) * 22, bz = (hash(seed, k, 12 + j * 4) - 0.5) * b.depth, rr = 3 + 3 * hash(seed, k, 13 + j * 4);
        best = Math.min(best, Math.hypot(x - bx, across - bz) / rr);
      }
      return best;
    };
    // picket i in row r: where it stands, what it is, what has happened to it
    const post = (i, r) => {
      const stag = r % 2 ? every * 0.5 : 0;
      const x = b.x0 + i * every + stag + (hash(seed, i, r * 3 + 1) - 0.5) * 0.7;
      const z = b.zf(x) + b.off + rows[r] * (b.side || 1) + (hash(seed, i, r * 3 + 2) - 0.5) * 0.5;
      const st = stretchAt(x), h = hash(seed, i, r * 3 + 3);
      let cond = 'ok';
      if (st === 'lane') cond = 'gone';
      else if (st === 'cut') {
        // the shells' work: round each burst a hole torn through the belt, pickets gone or flat, more leaning
        // round it; elsewhere in the stretch, some leaning or down (ASSUMED sizes and shares)
        const bd = burst(x, rows[r]);
        cond = bd < 0.55 ? (h < 0.7 ? 'gone' : 'down') : bd < 1 ? (h < 0.35 ? 'down' : h < 0.8 ? 'lean' : 'ok') : h < 0.06 ? 'gone' : h < 0.16 ? 'down' : h < 0.4 ? 'lean' : 'ok';
      }
      else if (st === 'gap') {
        // a lane through the wire for patrols, slanting so it cannot be seen straight through (NIOTW fig. 33)
        const lane = (b.gaps || []).find((g) => Math.abs(x - g) < 9);
        const across = (rows[r] - rows[0]) / (rows[rows.length - 1] - rows[0] || 1);
        if (Math.abs(x - (lane + (across - 0.5) * 8)) < 1.8) cond = 'gone';
      } else if (h < 0.06) cond = 'lean';
      // theirs on iron supports "either crossed like the letter X, or upright ... shaped at one end like
      // corkscrews" (Masefield): three in four upright screw pickets, the rest crossed (ASSUMED shares)
      const iron = hash(seed, i, r * 3 + 4) < (style === 'german' ? 0.75 : 0.6), cross = style === 'german' && !iron;
      const fresh = st === 'patched' && hash(seed, i, r * 3 + 5) < 0.6;
      const tall = kinds[r] === 'long' ? postH * (0.92 + 0.16 * hash(seed, i, r * 3 + 6)) : 0.28;
      const g = H(x, z);
      // its lean (radians) and the way it leans
      const la = cond === 'lean' ? 0.25 + 0.4 * hash(seed, i, r * 3 + 7) : cond === 'down' ? 1.45 : 0.04 * (hash(seed, i, r * 3 + 8) - 0.5);
      const ld = hash(seed, i, r * 3 + 9) * Math.PI * 2;
      const top = new THREE.Vector3(x + Math.sin(la) * Math.cos(ld) * tall, g + Math.cos(la) * tall + (cond === 'down' ? 0.05 : 0), z + Math.sin(la) * Math.sin(ld) * tall);
      return { x, z, g, cond, iron, cross, fresh, tall, la, ld, top, st, kind: kinds[r], along: Math.atan2(b.zf(x + 1) - b.zf(x), 1) };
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
    // (never quite straight: a little kinked where it was strained and knocked, ASSUMED)
    const taut = (a, c, sag = 0.03) => { const pts = []; for (let k = 0; k <= 6; k++) { const f = k / 6, p = a.clone().lerp(c, f), w = k % 6 ? 1 : 0; p.y -= Math.sin(Math.PI * f) * sag + w * R() * 0.025; p.x += w * (R() - 0.5) * 0.04; p.z += w * (R() - 0.5) * 0.04; pts.push(p); } return pts; };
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
      strands.push({ pts: taut(a, c, 0.02 + R() * R() * 0.12 + (cut ? 0.08 + R() * 0.15 : 0)), fresh });
    };

    // pickets and their wires
    const nr = rows.length;
    for (let i = i0 - 1; i <= i1; i++) {
      for (let r = 0; r < nr; r++) {
        const p = post(i, r);
        if (p.x < t.x0 || p.x >= t.x1) continue;
        // the picket
        if (p.cond !== 'gone') solids.push(picket(p, B));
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
          for (const f of [0.12, 0.3, 0.48, 0.66, 0.82, 0.96]) span(p, q, f, f);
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
    for (let k = 0; k < (B.style === 'german' ? 14 : B.style === 'british' ? 3 : 0); k++) {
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
  // a loose coil or heap of wire: loops of every size, thrown on anyhow
  function coil(x, z, len, r, h, R2, heap = false) {
    const pts = [], n = 56;
    let a = R2() * 6.3, rr = r, yy = 0;
    for (let k = 0; k <= n; k++) {
      const f = k / n, xx = x - len / 2 + f * len + (R2() - 0.5) * 0.3;
      a += 0.55 + R2() * 0.6; rr = Math.min(r * 1.5, Math.max(r * 0.4, rr + (R2() - 0.5) * r * 0.5)); yy += (R2() - 0.5) * 0.08;
      const zz = z + Math.cos(a) * rr + (R2() - 0.5) * 0.15;
      pts.push(new THREE.Vector3(xx, Math.max(H(xx, zz) + 0.04, H(xx, zz) + (heap ? 0.12 : h) + yy + Math.sin(a) * rr * (heap ? 0.45 : 0.8)), zz));
    }
    return pts;
  }
  // a picket: an angle-iron screw picket or a wooden stake, standing, leaning or lying (posts 5 ft 10½ in
  // with about 4 ft 3 in above the ground, short pickets 2 ft 8 in: NIOTW fig. 24)
  function picket(p, B) {
    const base = new THREE.Vector3(p.x, p.g - 0.25, p.z), top = p.top.clone();
    if (p.cond === 'down') { base.set(p.x, p.g + 0.05, p.z); top.y = Math.max(top.y, H(top.x, top.z) + 0.05); }
    if (p.cross) {
      // two stakes crossed like an X, set along the row (their size ASSUMED)
      const al = new THREE.Vector3(Math.cos(p.along), 0, Math.sin(p.along)).multiplyScalar(0.35);
      return mergeGeometries([bar(base.clone().add(al), top.clone().sub(al), 0.04, WOOD), bar(base.clone().sub(al), top.clone().add(al), 0.04, WOOD)], false);
    }
    if (p.iron && p.kind === 'long' && B.style === 'german') return bar(base, top, 0.02, IRON);   // (a round iron screw picket)
    if (p.iron) {
      // an angle-iron: two flanges
      const dir = top.clone().sub(base).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      if (side.lengthSq() < 0.1) side.set(1, 0, 0);
      const fwd = new THREE.Vector3().crossVectors(dir, side).normalize();
      const g1 = bar(base.clone().addScaledVector(side, 0.012), top.clone().addScaledVector(side, 0.012), 0.022, IRON, 0.006);
      const g2 = bar(base.clone().addScaledVector(fwd, 0.012), top.clone().addScaledVector(fwd, 0.012), 0.022, IRON, 0.006);
      return mergeGeometries([g1, g2], false);
    }
    return bar(base, top, 0.055, WOOD);
  }
  function stump(p) { return bar(new THREE.Vector3(p.x, p.g - 0.1, p.z), new THREE.Vector3(p.x + 0.02, p.g + 0.15 + 0.2 * hash(p.x | 0, p.z | 0), p.z), 0.05, p.iron ? IRON : WOOD); }
  // a square bar from a to b (w wide, d deep), coloured; each corner's point on the axis, for widening
  function bar(a, b2, w, c, d = w) {
    const L = a.distanceTo(b2), dir = b2.clone().sub(a).normalize(), g = new THREE.BoxGeometry(w, L, d).toNonIndexed();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b2, 0.5), q, new THREE.Vector3(1, 1, 1)));
    g.deleteAttribute('uv');
    const P = g.attributes.position, n = P.count, col = new Float32Array(n * 3), ctr = new Float32Array(n * 4), k = 0.85 + 0.3 * hash((a.x * 10) | 0, (a.z * 10) | 0), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
      v.fromBufferAttribute(P, i); const t = Math.min(L, Math.max(0, v.sub(a).dot(dir)));
      ctr[i * 4] = a.x + dir.x * t; ctr[i * 4 + 1] = a.y + dir.y * t; ctr[i * 4 + 2] = a.z + dir.z * t; ctr[i * 4 + 3] = Math.max(w, d) / 2;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('ctr', new THREE.BufferAttribute(ctr, 4));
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
    const lines = track(new THREE.LineSegments(lg, lineMat)); lines.matrixAutoUpdate = false;
    obj.add(lines);
    if (solids.length) {
      const m = track(new THREE.Mesh(mergeGeometries(solids, false), solidMat));
      m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false;
      obj.add(m);
    }
    return obj;
  }
  // close to: each strand as twisted wire, two wires of about 2½ mm, "as thick as ... two twisted rope yarns"
  // (Masefield), drawn 5 mm across, with its barbs, each point about ½ in long (ASSUMED)
  function buildNear(t) {
    const { strands } = t.cache || (t.cache = layout(t));
    const pos = [], col = [], ctr = [], r = 0.0025, rb0 = 0.013;
    const tmp = new THREE.Vector3(), nA = new THREE.Vector3(), nB = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
    // a triangle, coloured, its corners widened about the axis point o (radius w)
    const pushTri = (a, b2, c, cc, oa, ob, oc, w) => {
      pos.push(a.x, a.y, a.z, b2.x, b2.y, b2.z, c.x, c.y, c.z);
      for (const o of [oa, ob, oc]) { col.push(cc.r, cc.g, cc.b); ctr.push(o.x, o.y, o.z, w); }
    };
    // (their wire "some sixteen barbs to the foot", Masefield: drawn every 3 in., ours every 5 in.)
    const barbStep = t.B.style === 'german' ? 0.08 : 0.12;
    for (const s of strands) {
      const c = strandCol(t.B, s);
      let barbAt = 0.06, along = 0;
      for (let k = 0; k + 1 < s.pts.length; k++) {
        const a = s.pts[k], b2 = s.pts[k + 1], d = tmp.subVectors(b2, a), L = d.length();
        if (L < 1e-4) continue;
        d.normalize();
        nA.crossVectors(d, Math.abs(d.y) > 0.9 ? X : up).normalize();
        nB.crossVectors(d, nA).normalize();
        // a triangular prism along the segment (wound to face outward)
        const ring = (p) => [0, 1, 2].map((j) => { const an = j / 3 * Math.PI * 2; return p.clone().addScaledVector(nA, Math.cos(an) * r).addScaledVector(nB, Math.sin(an) * r); });
        const ra = ring(a), rb = ring(b2);
        for (let j = 0; j < 3; j++) { const j2 = (j + 1) % 3; pushTri(ra[j], rb[j2], rb[j], c, a, b2, b2, r); pushTri(ra[j], ra[j2], rb[j2], c, a, a, b2, r); }
        // the barbs: points sticking out, one flat triangle each, turned a quarter each time (the material shows
        // both faces)
        while (barbAt < along + L) {
          const p = a.clone().addScaledVector(d, barbAt - along), n = (barbAt / barbStep) & 1, q1 = (n ? nA : nB).clone().multiplyScalar(rb0), q2 = (n ? nB : nA).clone().multiplyScalar(rb0 * 0.8);
          pushTri(p.clone().add(q1), p.clone().sub(q1), p.clone().add(q2).addScaledVector(d, 0.004), c, p, p, p, rb0);
          barbAt += barbStep + ((k * 7 + barbAt * 31) % 1) * 0.02;
        }
        along += L;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('ctr', new THREE.Float32BufferAttribute(ctr, 4));
    g.computeVertexNormals();
    // (casting no shadow: a strand's would be lost in the shadow map's texels and only flicker)
    const m = track(new THREE.Mesh(g, wireMat));
    m.receiveShadow = true; m.matrixAutoUpdate = false;
    return m;
  }

  // ---------------- each frame (every few): bring the tiles near the camera up to their level ----------------
  let frame = 0, built = 0;
  const frustum = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
  const update = (cam) => {
    if (frame++ % 6) return;
    // a chunk is near when the camera is within MID of any part of it; those within 250 m are built at once
    // (the camera has come straight to them), the rest two at a time, nearest first, fading in from far off
    // (through field glasses, those in view count as nearer by the magnification)
    VIEW.pos = cam;
    let k = 1;
    const C = VIEW.cam && VIEW.cam.position === cam ? VIEW.cam : null;
    if (C && C.fov < 40) { k = Math.tan(C.fov * Math.PI / 360) / 0.3839; frustum.setFromProjectionMatrix(_m.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); }
    for (const ch of chunks) {
      ch.d = ch.c.distanceTo(cam) - ch.half;
      if (k < 1 && frustum.intersectsSphere(_s.set(ch.c, ch.half + 30))) ch.d *= k;
      ch.near = ch.d < MID; ch.far = ch.d > DROP;
      ch.haze.visible = ch.d > XHAZE[0] - 60;   // (nearer, it would be drawn wholly clear, at a cost)
    }
    let chunkBudget = 2;
    for (const ch of chunks.filter((c) => c.near && !c.obj).sort((a, b2) => a.d - b2.d)) {
      if (ch.d > 250 && chunkBudget-- <= 0) break;
      ch.obj = buildMid(ch); group.add(ch.obj); built++;
    }
    for (const ch of chunks) if (ch.far && ch.obj) { group.remove(ch.obj); ch.obj.traverse((o) => o.geometry && o.geometry.dispose()); ch.obj = null; for (const t of ch.tiles) t.cache = null; }
    // close to: each tile's wire as wire, built well before it is near enough to show (XNEAR)
    let budget = 6;
    const sorted = tiles.filter((t) => t.chunk.obj || t.near).map((t) => [t.c.distanceTo(cam), t]).sort((a, b2) => a[0] - b2[0]);
    for (const [d, t] of sorted) {
      const wantNear = d < NEAR;
      if (wantNear && t.chunk.obj && !t.near && (budget-- > 0 || d < 35)) { t.near = buildNear(t); group.add(t.near); }
      if (!wantNear && t.near && d > NEAR + 15) { group.remove(t.near); t.near.geometry.dispose(); t.near = null; }
    }
  };
  return { group, update, tiles, chunks, stats: () => ({ chunks: chunks.length, mid: chunks.filter((c) => c.obj).length, near: tiles.filter((t) => t.near).length, built }) };
}

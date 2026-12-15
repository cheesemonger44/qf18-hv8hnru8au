// Where the front lines run (shared by the landscape, the ground shader and the targets), for the map
// in use (src/maps.js). −z is towards the enemy. On the open farmland the British front line is about
// 1,600 yds ahead of A Battery, no man's land about 250 yds wide, and the German support line 200 yds
// behind their front line: typical of the middle years of the war, when field batteries stood 1,500–2,500 yds
// behind the infantry.
import { MAP } from './maps.js';
import { nearRoad, HEAD } from './roadplan.js';
export const zBritish = MAP.zBritish;
export const zGerman = MAP.zGerman;
export const zSupport = MAP.zSupport;
export const zSecond = MAP.zSecond;
export const SECOND_X0 = -1800, SECOND_X1 = 1800;
// a reserve battalion's hutments at the edge of a wood, and a light railway's railhead with its dumps
export const CAMP = MAP.camp, RAILHEAD = MAP.railhead, RAIL_HALF = 600;
export const FRONT_X0 = -3000, FRONT_X1 = 3000;
// the shelled belt either side of no man's land
export const [SHELLED_Z0, SHELLED_Z1] = MAP.shelled;
const LIME = MAP.soil === 'limestone';   // the Meuse heights: limestone under a thin, stony soil (docs/verdun-notes.md)
// a German field battery dug in at the edge of a wood, well behind their lines
export const HOSTILE = MAP.hostile;
// a company of German infantry caught in the open on the track up to their lines, behind the support
// trench (the track's line is trackX in landscape.js)
export const COLUMN = { x: MAP.trackX(MAP.columnZ), z: MAP.columnZ };

// the British rear (src/rear.js)
export const REAR = MAP.rear;
// the British support trench, about 175 yds behind their front line
export const zBritishSupport = (x) => zBritish(x) + 160;
// the British reserve line, "from 400 to 600 yards in rear of the front line" (Notes for Infantry Officers
// on Trench Warfare, 1916, p. 20): 500 yds on the farmland; on the downs 460 yds, on the valley's far slope (MAP.reserveBack)
export const RESERVE_BACK = MAP.reserveBack || 460;
export const zBritishReserve = MAP.reserveZ || ((x) => zBritish(x) + RESERVE_BACK);   // (Verdun: on the ravine's far side)
// (the British communication trenches run back past the reserve line to where they begin, by a road or at the
// end of a track worn to them: MAP.heads, src/roadplan.js TRENCH_HEADS)
// Where the old road to the village crosses our support and reserve lines: bridged, so that the guns could
// go forward over them ("Bridges will have to be made over our trenches at certain points to provide for
// the advance of the artillery": NIOTW p. 67). The front lines on both sides simply cut it, their parapets
// across it a barricade ("barricading a road": NIOTW p. 28).
export function oldRoadCrossings() {
  if (OPEN || !MAP.trackX) return [];
  const out = [];
  for (const [id, zf] of [['support', zBritishSupport], ['reserve', zBritishReserve]]) {
    let z = zf(MAP.trackX(zf(0)));
    for (let k = 0; k < 8; k++) z = zf(MAP.trackX(z));
    const x = MAP.trackX(z);
    if (z < HEAD.z - 8) out.push({ id, x, z, zf });   // (only where the old road runs: forward of the road-head)
  }
  return out;
}

// ---------- an open front (the Palestine map, after Beersheba in 1917) ----------
// No continuous lines. The Ottoman defences are redoubts, each a closed work dug round a low rise, its
// front face to the British and its sides bent back to a rear trench, a mile and more apart with open
// ground between, covered by fire. The British hold no trench line facing them, only outposts on the
// lower slopes, a section or a platoon each in a short trench with a little wire, a few hundred yards
// apart. Each redoubt (MAP.open.redoubts): xc its middle, w and backW the half-widths of its front and
// rear faces, depth from front to rear, dz how far its front stands forward (+) of the zGerman line,
// bow how far its front face bulges forward in the middle. The one the brigade's targets are in has
// its front face on zGerman and its rear on zSupport.
export const OPEN = MAP.open || null;
export const REDOUBTS = (OPEN ? OPEN.redoubts : []).map((r) => {
  const zf = (x) => zGerman(x) + (r.dz || 0) + (r.bow || 0) * Math.max(0, 1 - ((x - r.xc) / r.w) ** 2);
  const zr = r.onSupport ? zSupport : (x) => zGerman(r.xc) + (r.dz || 0) - r.depth + 6 * Math.sin(x / 47 + r.xc);
  return { ...r, zf, zr, x0: r.xc - r.w, x1: r.xc + r.w, b0: r.xc - r.backW, b1: r.xc + r.backW, zc: zGerman(r.xc) + (r.dz || 0) - r.depth / 2 };
});
// the British outposts: x of each, along zBritish
export const OUTPOSTS = OPEN ? (() => { const xs = []; for (let x = OPEN.outposts.first; x > FRONT_X0 + 100; x -= OPEN.outposts.every) xs.unshift(x); for (let x = OPEN.outposts.first + OPEN.outposts.every; x < FRONT_X1 - 100; x += OPEN.outposts.every) xs.push(x); return xs; })() : [];
// how much a point is in the shelled ground round the works: 1 in and near a redoubt, falling to 0 some
// way out. On an open front the guns shelled the works, not the empty ground between them. (1 everywhere
// on a continuous front.)
const MASK_OUT = 260;
export function worksMask(x, z) {
  if (!OPEN) return 1;
  let m = 0;
  for (const r of REDOUBTS) {
    const dx = Math.max(0, Math.abs(x - r.xc) - r.w), dz = Math.max(0, Math.abs(z - r.zc) - r.depth / 2 - 30);
    const t = Math.min(1, Math.hypot(dx, dz) / MASK_OUT);
    m = Math.max(m, 1 - t * t * (3 - 2 * t));
  }
  return m;
}
export const WORKS_MASK_GLSL = OPEN ? `
  float worksMask(vec2 p) {
    float m = 0.0;
    ${REDOUBTS.map((r) => `{ vec2 d = max(abs(p - vec2(${r.xc.toFixed(1)}, ${r.zc.toFixed(1)})) - vec2(${r.w.toFixed(1)}, ${(r.depth / 2 + 30).toFixed(1)}), 0.0); m = max(m, 1.0 - smoothstep(0.0, ${MASK_OUT.toFixed(1)}, length(d))); }`).join('\n    ')}
    return m;
  }` : 'float worksMask(vec2 p) { return 1.0; }';
// a polyline's nearest distance to a point
const nearLine = (pts, x, z) => {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
export function inRear(x, z) {
  const Q = REAR;
  if (!Q || z < Math.min(Q.dump.z, Q.ads.z) - 200) return false;
  if (Math.hypot(x - Q.dump.x, z - Q.dump.z) < 70) return true;
  if (Math.hypot(x - Q.ads.x, z - Q.ads.z) < 70) return true;   // (and its cemetery: src/rear.js)
  if (Math.abs(x - Q.wagons.x) < 150 && Math.abs(z - Q.wagons.z) < 95) return true;
  if (Math.abs(x - Q.camp.x) < 130 && Math.abs(z - Q.camp.z) < 95) return true;
  if (Q.railhead && Math.abs(x - Q.railhead.x) < 660 && Math.abs(z - Q.railhead.z) < 60) return true;
  if (Q.camels && Math.abs(x - Q.camels.x) < 90 && Math.abs(z - Q.camels.z) < 60) return true;
  if (Q.water && Math.hypot(x - Q.water.x, z - Q.water.z) < 45) return true;
  return (Q.light && nearLine(Q.light, x, z) < 5) || nearRoad(x, z) < 1.5;
}

// Beyond the shelled belt the ground is wrecked for a long way back on both sides: the crops long gone
// to rank grass and weeds, old shell holes everywhere, the hedges broken and the trees stripped. It fades
// out over RUIN_BACK metres behind the belt on the enemy's side and RUIN_NEAR on ours (short of the guns).
// ruinAt: 1 in the belt, falling to 0 at the edge of that zone.
export const RUIN_BACK = 700, RUIN_NEAR = OPEN ? 520 : 1150;
// How heavily the ground behind the British line has been shelled, 1 at the front line falling to nothing
// about 1,000 yds back, short of the guns (the shape ASSUMED: the enemy's field guns reached all of it, but
// fired most at what was nearest and best seen; on an open front far less)
export function shelledBehind(x, z) {
  const back = z - zBritish(x);
  if (back < 0) return 1;
  const k = smooth(0, 1, 1 - back / 950);
  return (OPEN ? 0.35 : 1) * Math.pow(k, 1.3);
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// The front beyond the map's edge (MAP.farFront): past the ends of the trenches that are built (FRONT_X0, FRONT_X1)
// the belt and its lines go on to the horizon, wandering: moved in z by FAR_M(x), nothing inside the ends and
// growing beyond them, in a long swing (a, m) and a shorter one (b), and bending away forward or back on each
// side (t: left, right). ASSUMED, a front of the kind, not a real one.
const FF = MAP.farFront;
export const FAR_M = FF ? (x) => { const ax = Math.abs(x), u = Math.max(0, ax - FRONT_X1), sd = x < 0 ? 0 : 1, ph = sd ? 2.1 : 0.7, ps = sd ? 4.4 : 1.3;
  return FF.t[sd] * u * u / (u + 3000) + FF.a * (Math.sin(u / 2100 + ph) - Math.sin(ph)) * smooth(0, 1500, u) + FF.b * (Math.sin(u / 730 + ps) - Math.sin(ps)) * smooth(0, 800, u) + 0.5 * FF.b * (Math.sin(u / 260 + ph * 3) - Math.sin(ph * 3)) * smooth(0, 500, u); } : () => 0;
const FAR_M_GLSL = FF ? `float farM(float x) { float ax = abs(x), u = max(0.0, ax - ${FRONT_X1.toFixed(1)}); bool r = x >= 0.0; float t = r ? ${FF.t[1].toFixed(3)} : ${FF.t[0].toFixed(3)}, ph = r ? 2.1 : 0.7, ps = r ? 4.4 : 1.3;
  return t * u * u / (u + 3000.0) + ${FF.a.toFixed(1)} * (sin(u / 2100.0 + ph) - sin(ph)) * smoothstep(0.0, 1500.0, u) + ${FF.b.toFixed(1)} * (sin(u / 730.0 + ps) - sin(ps)) * smoothstep(0.0, 800.0, u) + ${(FF.b * 0.5).toFixed(1)} * (sin(u / 260.0 + ph * 3.0) - sin(ph * 3.0)) * smoothstep(0.0, 500.0, u); }` : 'float farM(float x) { return 0.0; }';
// in the belt beyond the map's ends, with a margin (m): no villages, farms or woods there (src/landscape.js, far country)
export const inFarBelt = (x, z, m = 0) => !!FF && Math.abs(x) > FRONT_X1 - 100 && (() => { const ze = z - FAR_M(x) + EDGE(x, z); return ze > SHELLED_Z0 - RUIN_BACK * 0.5 - m && ze < SHELLED_Z1 + RUIN_NEAR * 0.5 + m; })();
// Where the map is shelled all over (MAP.harassed), the belt's edges are not straight but ragged, reaching
// further back here and less there: its z moved by EDGE(x, z), by as much as 300 m either way, in sweeps half a kilometre and more
// across and smaller bays and tongues (the same sum as the ground shader's); and the belt's own churned ground (beltAt) frays out further still, in tongues and patches with
// islands of less-broken ground inside it (BAND: EDGE and ±75 m more at 15–50 m)
const fr = (v) => v - Math.floor(v);
const h12 = (x, y) => { let a = fr(x * 0.1031), b = fr(y * 0.1031), c = fr(x * 0.1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = h12(i, j) + (h12(i + 1, j) - h12(i, j)) * u, b = h12(i, j + 1) + (h12(i + 1, j + 1) - h12(i, j + 1)) * u; return a + (b - a) * v; };
// the area the map of light shelling covers (src/harass.js): x0, x1, z0, z1
export const HARASS_BOX = [-3400, 3400, -7000, 3700];
// how hard the whole map is shelled (MAP.harassed: true or 1 at Verdun, less on a quieter front), and so how far
// the belt's edges wander (EK)
export const HK = MAP.harassed === true ? 1 : MAP.harassed || 0;
const EK = HK ? Math.min(1, 0.35 + HK) : 0;
export const EDGE = HK ? (x, z) => EK * ((vn(x / 650 + 7, z / 650 + 7) - 0.5) * 520 + (vn(x / 210 + 3, z / 210 + 1) - 0.5) * 200 + (vn(x / 90, z / 90) - 0.5) * 60) : () => 0;
const EDGE_GLSL = HK ? `${EK.toFixed(3)} * ((vnS(p / 650.0 + 7.0) - 0.5) * 520.0 + (vnS(p / 210.0 + vec2(3.0, 1.0)) - 0.5) * 200.0 + (vnS(p / 90.0) - 0.5) * 60.0)` : '0.0';
const BAND = MAP.harassed ? (x, z) => EDGE(x, z) + (vn(x / 48 + 2.3, z / 48 + 5.1) - 0.5) * 110 + (vn(x / 17 + 8.7, z / 17 + 1.9) - 0.5) * 40 : () => 0;
const BAND_GLSL = MAP.harassed ? '(vnS(p / 48.0 + vec2(2.3, 5.1)) - 0.5) * 110.0 + (vnS(p / 17.0 + vec2(8.7, 1.9)) - 0.5) * 40.0' : '0.0';
// the belt itself, 0 to 1 (as the ground shader's `band`, before the works mask and the front's ends)
export function beltAt(x, z, edge = MAP.harassed ? 90 : 40) {
  z += BAND(x, z) - FAR_M(x);
  return smooth(SHELLED_Z0 - edge, SHELLED_Z0, z) * (1 - smooth(SHELLED_Z1, SHELLED_Z1 + edge, z));
}
export function ruinAt(x, z) {
  z += EDGE(x, z) - FAR_M(x);
  const along = smooth(SHELLED_Z0 - RUIN_BACK, SHELLED_Z0 - 40, z) * (1 - smooth(SHELLED_Z1 + 40, SHELLED_Z1 + RUIN_NEAR, z));
  return along * (FF ? 1 : smooth(FRONT_X0 - 60, FRONT_X0, x) * (1 - smooth(FRONT_X1, FRONT_X1 + 60, x))) * worksMask(x, z);
}
// near a trench line (the front lines and supports on both sides): keep craters and stumps off them
export const nearTrench = (x, z, m = 7) => [zBritish(x), zBritish(x) + 160, zGerman(x), zSupport(x), ...(OPEN ? [] : [zBritishReserve(x)])].some((t) => Math.abs(z - t) < m);

// no hedges or trees: the shelled belt, the hostile battery's position and round the infantry column
export function inWorks(x, z) {
  if (inRear(x, z)) return true;
  const ze = z + EDGE(x, z) - FAR_M(x);
  if (ze > SHELLED_Z0 - 15 && ze < SHELLED_Z1 + 15 && (FF || (x > FRONT_X0 - 50 && x < FRONT_X1 + 50)) && worksMask(x, z) > 0.15) return true;
  if (OPEN && OUTPOSTS.some((ox) => Math.abs(x - ox) < 45 && Math.abs(z - zBritish(ox)) < 30)) return true;
  if (Math.hypot(x - HOSTILE.x, (z - HOSTILE.z) * 1.4) < 60) return true;
  if (Math.hypot(x - COLUMN.x, (z - COLUMN.z) / 1.8) < 60) return true;
  if (x > SECOND_X0 - 30 && x < SECOND_X1 + 30 && Math.abs(z - zSecond(x) - 8) < 45) return true;
  if (Math.hypot(x - CAMP.x, z - CAMP.z) < 100) return true;
  if (Math.abs(x - RAILHEAD.x) < RAIL_HALF + 40 && Math.abs(z - RAILHEAD.z) < 50) return true;
  return false;
}

// GLSL: the shelled belt, cratered and churned. Expects world position p (xz).
export const SHELLED_GLSL = /* glsl */`
  // the ground's small relief (metres), added to by each kind of surface; the lighting is tilted to it
  float gBump = 0.0;
  // standing water (0 to 1): smooth and glossy, set by the shell holes that hold it (the ground's roughness)
  float gWater = 0.0;
  // how churned the ground is (0 to 1): broken earth gives back almost none of the sky's sheen
  float gChurn = 0.0;
  // how trodden it is (0 to 1): by feet, wheels and hooves (the weather makes mud of it, and slush of the snow)
  float gTrod = 0.0;
  float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnS(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
  ${WORKS_MASK_GLSL}
  ${FAR_M_GLSL}
  // a line drawn on the ground d metres off, w wide, seen at foot metres a pixel: drawn no thinner than a pixel
  // and fainter as it is widened, so that far off it neither breaks up nor shimmers
  float lineK(float d, float w, float foot) { float hw = max(w * 0.5, foot * 0.75); return (w * 0.5 / hw) * (1.0 - smoothstep(hw - foot * 0.5, hw + foot * 0.5, d)); }
  vec3 shelling(vec2 p, vec3 col) {
    float fm = farM(p.x);   // (the front beyond the map's ends, wandering: FAR_M)
    float py = p.y - fm + ${EDGE_GLSL};   // (the belt's ragged edges: EDGE)
    float xin = ${FF ? '1.0' : `smoothstep(${(FRONT_X0 - 60).toFixed(1)}, ${FRONT_X0.toFixed(1)}, p.x) * (1.0 - smoothstep(${FRONT_X1.toFixed(1)}, ${(FRONT_X1 + 60).toFixed(1)}, p.x))`};
    xin *= worksMask(p);   // (on an open front, only round the works)
    // the wrecked ground behind the belt on both sides (ruinAt in front.js): crops gone to rank grass,
    // weeds and thistles, the old field pattern all but lost, and old shell holes scattered over it
    float outer = smoothstep(${(SHELLED_Z0 - RUIN_BACK).toFixed(1)}, ${(SHELLED_Z0 - 40).toFixed(1)}, py) * (1.0 - smoothstep(${(SHELLED_Z1 + 40).toFixed(1)}, ${(SHELLED_Z1 + RUIN_NEAR).toFixed(1)}, py)) * xin;
    // the forts (MAP.forts): the lost one churned all over like the belt, the held one less
    float fortK = ${(MAP.forts || []).length ? (MAP.forts || []).map((f) => `${f.held === 'german' ? '1.0' : '0.55'} * (1.0 - smoothstep(${(f.r * 1.15).toFixed(1)}, ${(f.r * 1.75).toFixed(1)}, length(p - vec2(${f.x.toFixed(1)}, ${f.z.toFixed(1)}))))`).reduce((a, b) => `max(${a}, ${b})`) : '0.0'};
    outer = max(outer, fortK);
    ${MAP.harassed ? `// the rest of the map shelled too, lightly, more round what the guns aimed at (src/harass.js), in patches
    { vec2 hu = (p - vec2(${HARASS_BOX[0].toFixed(1)}, ${HARASS_BOX[2].toFixed(1)})) / vec2(${(HARASS_BOX[1] - HARASS_BOX[0]).toFixed(1)}, ${(HARASS_BOX[3] - HARASS_BOX[2]).toFixed(1)});
      float hin = step(0.0, hu.x) * step(hu.x, 1.0) * step(0.0, hu.y) * step(hu.y, 1.0);   // (not smeared out beyond the map it covers)
      outer = max(outer, hin * texture(harassMap, hu).r * (0.5 + vnS(p / 170.0 + 2.7))); }` : ''}
    if (outer <= 0.0) return col;
    float w1 = hash12(floor(p / 5.0)), w2 = hash12(floor(p / 1.7) + 9.0);
    vec3 rank = ${MAP.dry ? 'mix(vec3(0.10, 0.085, 0.05), vec3(0.15, 0.125, 0.075), w1 * 0.7 + w2 * 0.3)' : 'mix(vec3(0.060, 0.064, 0.028), vec3(0.098, 0.084, 0.046), w1 * 0.7 + w2 * 0.3)'};
    col = mix(col, rank, outer * 0.82);
    // patches of earth turned up by shells and not yet grown over, more of them towards the line
    {
      float tp = smoothstep(0.6, 0.85, 0.6 * vnS(p / 7.0 + 4.3) + 0.4 * vnS(p / 2.3 + 1.1));
      vec3 turned = ${MAP.dry ? 'vec3(0.15, 0.125, 0.085)' : 'vec3(0.085, 0.066, 0.044)'} * (0.85 + 0.3 * vnS(p / 0.8));
      col = mix(col, turned, tp * outer * outer * 0.8);
    }
    float pb = py + ${BAND_GLSL};   // (the belt frayed at its edges: BAND)
    float BW = ${MAP.harassed ? '90.0' : '40.0'};   // (frayed, the edge fades over a wider strip, in patches)
    float band = smoothstep(${SHELLED_Z0.toFixed(1)} - BW, ${SHELLED_Z0.toFixed(1)}, pb) * (1.0 - smoothstep(${SHELLED_Z1.toFixed(1)}, ${SHELLED_Z1.toFixed(1)} + BW, pb));
    band = max(band, fortK);
    band *= xin;
    gChurn = max(band, outer * 0.6);
    // (the fields' own relief, furrows and tussocks, is gone where the ground is churned)
    gBump *= 1.0 - max(band, outer * 0.8);
    // no man's land is the worst of it
    float zb = ${zBritish.glsl('p.x')} + fm;
    float zg = ${zGerman.glsl('p.x')} + fm;
    float nml = smoothstep(zg - 30.0, zg + 10.0, p.y) * (1.0 - smoothstep(zb - 10.0, zb + 30.0, p.y));
    float density = max(mix(0.3, 0.75, nml) * band, 0.2 * outer);
    // churned earth: blotchy, with chalk showing through in places
    float n1 = hash12(floor(p / 3.0)), n2 = hash12(floor(p / 1.3) + 5.0);
    vec3 mud = ${MAP.dry ? 'mix(vec3(0.12, 0.10, 0.07), vec3(0.17, 0.145, 0.10), n1 * 0.7 + n2 * 0.3)' : LIME ? 'mix(vec3(0.088, 0.078, 0.062), vec3(0.13, 0.118, 0.096), n1 * 0.7 + n2 * 0.3)' : 'mix(vec3(0.074, 0.054, 0.034), vec3(0.112, 0.088, 0.058), n1 * 0.7 + n2 * 0.3)'};
    col = mix(col, mud, band * mix(0.55, 0.92, nml));
    ${MAP.dry ? '' : `// Chalk country: the shelling has thrown up the chalk from under the topsoil, in pale blotches and streaks
    // over the brown, thickest where the ground is worst; and wetter, darker stretches where water lies
    {
      // (on the limestone of the Meuse heights, more of it and paler: rubble of white stone in grey clay)
      float ch = smoothstep(${LIME ? '0.52, 0.78' : '0.58, 0.82'}, 0.65 * vnS(p / 13.0 + 3.7) + 0.35 * vnS(p / 3.1 + 8.2));
      col = mix(col, ${LIME ? 'vec3(0.36, 0.335, 0.28)' : 'vec3(0.31, 0.29, 0.235)'} * (0.85 + 0.3 * vnS(p / 1.3)), ch * band * mix(0.4, 0.78, nml));
      float damp = smoothstep(0.55, 0.8, vnS(p / 40.0 + 1.9));
      col *= 1.0 - damp * band * 0.25;
    }`}
    // close to, clods and lumps of earth: the churned ground is never smooth (faded out before it can shimmer)
    {
      float cdist = distance(cameraPosition.xz, p), near = 1.0 - smoothstep(25.0, 160.0, cdist);
      float k1 = vnS(p / 0.3 + 5.5), k2 = vnS(p / 0.9 + 2.3), k3 = vnS(p / 2.6 + 7.1);
      col *= 1.0 + ((k1 - 0.5) * 0.4 + (k2 - 0.5) * 0.3) * near * band;
      gBump += (k1 * 0.08 + k2 * 0.14 + k3 * 0.22) * near * band;
    }
    // overlapping craters at three sizes, ragged at the edges; faded out where a pixel covers several,
    // so the far-off belt reads as a churned tone instead of shimmering
    vec2 fw = fwidth(p);
    float foot = max(fw.x, fw.y);
    for (int s = 0; s < 3; s++) {
      float cell = s == 0 ? 12.0 : s == 1 ? 6.5 : 3.4;
      float vis = 1.0 - smoothstep(cell * 0.08, cell * 0.3, foot);
      if (vis <= 0.0) continue;
      vec2 g = floor(p / cell);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 c = g + vec2(float(i), float(j));
        float h = hash12(c * 1.37 + float(s) * 17.0);
        if (h > density * (s == 0 ? 0.7 : 1.0)) continue;
        vec2 ctr = (c + vec2(hash12(c + 3.1 + float(s)), hash12(c + 7.7 + float(s)))) * cell;
        float r = cell * (0.28 + 0.4 * hash12(c + 11.3));
        vec2 dv = p - ctr;
        float ang = atan(dv.y, dv.x);
        float rag = 1.0 + 0.09 * sin(ang * 3.0 + h * 40.0) + 0.05 * sin(ang * 7.0 + h * 90.0);
        float d = length(dv) / (r * rag);
        if (d > 2.0) continue;
        // of every age: last night's raw and pale with spoil, months-old ones softened and grown over
        float age = hash12(c + 13.7);
        float pit = (1.0 - smoothstep(0.0, 1.0, d)) * (1.0 - 0.35 * age);   // soft: a hollow, not a hole
        // the spoil thrown out unevenly, in lobes (more one way than another), thickest at the lip and
        // broken into clods and patches further out, so that neighbouring craters' spoil runs together
        // rather than ringing each one
        float lobe = vnS(normalize(dv) * 1.7 + h * 31.0);
        float reach = min(1.15 + 0.85 * lobe, 0.85 * cell / r);   // (no further than the next cell: it is not looked at beyond)
        float rim = smoothstep(0.72, 0.98, d) * (1.0 - smoothstep(1.0, reach, d));
        float broken = smoothstep(0.3, 0.7, 0.55 * vnS(p / 0.9 + h * 9.0) + 0.6 * lobe);
        float spoil = rim * broken * (1.0 - 0.8 * age);
        // some hold water: a flat, still pool in the bottom, grey-brown with the sky in it (the gloss is
        // gWater, which takes the roughness off the ground there); the rest a dark, damp hollow
        float wet = ${MAP.dry ? '0.0' : 'step(0.86, hash12(c + 2.2))'};
        float pool = wet * smoothstep(0.5, 0.4, d * (1.0 + 0.08 * sin(ang * 5.0 + h * 30.0)));
        col = mix(col, vec3(0.034, 0.028, 0.022), pit * pit * 0.6 * vis);
        // (in chalk country the water is milky with chalk; elsewhere brown)
        col = mix(col, ${MAP.dry ? 'vec3(0.03, 0.028, 0.022)' : 'vec3(0.075, 0.074, 0.066)'}, pool * vis);
        gWater = max(gWater, pool * vis);
        // spoil round the lip: in chalk country chalk among the turned earth; an old crater's grown over
        col = mix(col, mix(${MAP.dry ? 'vec3(0.15, 0.14, 0.115), vec3(0.11, 0.095, 0.07)' : LIME ? 'vec3(0.36, 0.35, 0.31), vec3(0.12, 0.108, 0.088)' : 'vec3(0.26, 0.25, 0.22), vec3(0.085, 0.066, 0.045)'}, vnS(p / 0.6 + h * 5.0)) * (0.8 + 0.4 * hash12(c + 5.3)), spoil * ${MAP.dry ? '0.38' : '0.5'} * vis);
        ${MAP.dry ? '' : 'col = mix(col, vec3(0.062, 0.066, 0.03), smoothstep(0.0, 1.0, d) * (1.0 - smoothstep(1.0, 1.4, d)) * age * age * 0.5 * vis);'}
        // (a hollow and its lip, a level pool in it; the lip broken up, not a smooth swell)
        float lump = 0.6 + 0.8 * vnS(p / 0.8 + h * 13.0);
        rim *= 0.4 + 0.6 * broken;
        gBump += (-pit * pit * 0.28 * (1.0 - pool) + rim * 0.14 * lump) * cell * 0.12 * vis;   // (a hollow, its lip, and a level pool in it)
      }
    }
    ${FF ? `// Beyond the ends of the trenches that are built, the lines go on drawn on the ground: seen only from a
    // distance (the free camera stops at the map's edge), as the lines look from a height, a dark trench in its
    // fire bays between two pale banks of spoil, the wire a rusty haze in front, and communication trenches
    // wandering back from them every few hundred metres. Faded in where the built trenches end. ASSUMED.
    {
      float far = smoothstep(${(FRONT_X1 - 10).toFixed(1)}, ${(FRONT_X1 + 40).toFixed(1)}, abs(p.x));
      if (far > 0.0) {
        vec3 spoil = ${MAP.dry ? 'vec3(0.19, 0.16, 0.12)' : LIME ? 'vec3(0.34, 0.325, 0.28)' : MAP.id === 'downs' ? 'vec3(0.33, 0.31, 0.26)' : 'vec3(0.14, 0.11, 0.075)'};
        vec3 dark = vec3(0.025, 0.022, 0.018);
        // (fire bays and traverses: the trench stepped out and back, the bays of uneven length)
        float bx = p.x / 11.0 + 2.0 * vnS(vec2(p.x / 60.0, 1.7));
        float bay = 1.4 * (smoothstep(0.35, 0.5, fract(bx)) - smoothstep(0.85, 1.0, fract(bx)) - 0.5) * 2.0;
        float zs = ${zBritish.glsl('p.x')} + 160.0 + fm, zgs = ${zSupport.glsl('p.x')} + fm;
        // (at Verdun the front lines held from shell holes joined by scraps of trench)
        float scrap = ${MAP.holedFront ? 'step(0.38, vnS(vec2(p.x / 34.0, 3.3)))' : '1.0'};
        // (crossing the Meuse: no trench in the river or the canal or along their banks, and on the wet floor of
        // the valley only posts, short pieces with long gaps between)
        float wetK = 1.0;
        ${MAP.valley ? (() => { const V = MAP.valley; return `{ float vu = p.x - ${V.x.glsl('p.y')};
          float dw = min(abs(vu - ${V.riverGlsl('p.y')}) - ${(V.riverW / 2).toFixed(1)}, abs(vu - ${V.canal.toFixed(1)}) - ${(V.canalW / 2).toFixed(1)});
          float flo = 1.0 - smoothstep(${(V.floor / 2).toFixed(1)}, ${(V.floor / 2 + 80).toFixed(1)}, abs(vu));
          wetK = smoothstep(20.0, 45.0, dw) * mix(1.0, step(0.7, vnS(vec2(p.x / 12.0, 7.7))), flo); }`; })() : ''}
        far *= wetK;
        float lines[4] = float[4](zb, zg, zs, zgs);
        for (int k = 0; k < 4; k++) {
          float wob = 40.0 * (vnS(vec2(p.x / 380.0, float(k) * 5.0)) - 0.5) * smoothstep(${FRONT_X1.toFixed(1)}, ${(FRONT_X1 + 400).toFixed(1)}, abs(p.x));   // (each line its own way)
          float d = abs(p.y - lines[k] - wob - bay * (k < 2 ? 1.0 : 0.7));
          float on = (k < 2 ? scrap : 1.0) * far;
          float sp = (0.55 + 0.45 * vnS(vec2(p.x / 9.0, float(k))));   // (the spoil heaped unevenly)
          col = mix(col, spoil * (0.85 + 0.3 * vnS(p / 3.0)), lineK(max(d - 1.4, 0.0), 3.5, foot) * on * 0.55 * sp);
          col = mix(col, dark, lineK(d, 2.0, foot) * on * 0.9);
        }
        // the wire, in front of each front line
        for (int k = 0; k < 2; k++) {
          float wz = k == 0 ? zb - 22.0 : zg + 26.0;
          float wire = lineK(abs(p.y - wz), 12.0, foot) * (0.6 + 0.4 * vnS(p / 4.0 + float(k) * 7.0));
          col = mix(col, vec3(0.06, 0.04, 0.03), wire * 0.45 * far);
        }
        // communication trenches back from each front line, one every 380 m or so, wandering
        for (int k = 0; k < 2; k++) {
          float c = floor(p.x / 380.0 + float(k) * 0.5), h = hash12(vec2(c, 3.0 + float(k)));
          float back = k == 0 ? p.y - zb : zg - p.y;   // (back from the front line, on each side)
          if (back < 0.0 || back > 500.0 + 300.0 * h) continue;
          float cx = (c + 0.3 + 0.4 * h - float(k) * 0.5) * 380.0 + 40.0 * sin(p.y / 70.0 + h * 20.0) + 15.0 * sin(p.y / 23.0 + h * 9.0);
          float d = abs(p.x - cx);
          float fade = smoothstep(0.0, 60.0, back) * (1.0 - smoothstep(350.0, 500.0 + 300.0 * h, back));   // (lost among the shell holes at its ends)
          col = mix(col, spoil, lineK(max(d - 1.2, 0.0), 2.2, foot) * far * 0.3 * fade);
          col = mix(col, dark, lineK(d, 1.6, foot) * far * 0.8 * fade);
        }
      }
    }` : ''}
    return col;
  }
`;

// The German machine guns along their front line, one about every 280 yds (ASSUMED), the concrete post among
// them (MAP.mgX); and their wire's saw-tooth: the belts' line runs out from the trench by 1 in 8 either side
// of each gun, to salients half-way between, so that the wire never parallels the trench (the "front of
// the entanglement swept by the fire from the machine guns", "flanquement": Wire Entanglements, Addenda
// no. 1; NIOTW p. 19: machine guns to sweep the front of the line, "from a flank across the front covered").
// The pitch and the slope are ASSUMED.
export const MG_PITCH = 260;
export const GERMAN_MG = (() => { if (OPEN || MAP.mgX === undefined) return []; const out = []; for (let x = MAP.mgX - Math.floor((MAP.mgX - FRONT_X0) / MG_PITCH) * MG_PITCH; x < FRONT_X1; x += MG_PITCH) if (x > FRONT_X0 + 30) out.push(x); return out; })();
export const zGermanWire = (x) => {
  let d = Infinity; for (const g of GERMAN_MG) d = Math.min(d, Math.abs(x - g));
  return zGerman(x) + (d === Infinity ? 0 : Math.min(d, MG_PITCH / 2) * 0.125);
}; 
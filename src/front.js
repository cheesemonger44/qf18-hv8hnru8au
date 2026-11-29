// Where the front lines run (shared by the landscape, the ground shader and the targets), for the map
// in use (src/maps.js). −z is towards the enemy. On the open farmland the British front line is about
// 1,600 yds ahead of A Battery, no man's land about 250 yds wide, and the German support line 200 yds
// behind their front line: typical of the middle years of the war, when field batteries stood 1,500–2,500 yds
// behind the infantry.
import { MAP } from './maps.js';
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
// a German field battery dug in at the edge of a wood, well behind their lines
export const HOSTILE = MAP.hostile;
// a company of German infantry caught in the open on the track up to their lines, behind the support
// trench (the track's line is trackX in landscape.js)
export const COLUMN = { x: MAP.trackX(MAP.columnZ), z: MAP.columnZ };

// the British rear (src/rear.js)
export const REAR = MAP.rear;
// the British support trench, about 175 yds behind their front line
export const zBritishSupport = (x) => zBritish(x) + 160;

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
function inRear(x, z) {
  const Q = REAR;
  if (!Q || z < Math.min(Q.dump.z, Q.ads.z) - 200) return false;
  if (Math.hypot(x - Q.dump.x, z - Q.dump.z) < 70) return true;
  if (Math.hypot(x - Q.ads.x, z - Q.ads.z) < 55) return true;
  if (Math.abs(x - Q.wagons.x) < 150 && Math.abs(z - Q.wagons.z) < 95) return true;
  if (Math.abs(x - Q.camp.x) < 130 && Math.abs(z - Q.camp.z) < 95) return true;
  if (Math.abs(x - Q.railhead.x) < 660 && Math.abs(z - Q.railhead.z) < 60) return true;
  return nearLine(Q.light, x, z) < 5 || nearLine(Q.track, x, z) < 6;
}

// Beyond the shelled belt the ground is wrecked for a long way back on both sides: the crops long gone
// to rank grass and weeds, old shell holes everywhere, the hedges broken and the trees stripped. It fades
// out over RUIN_BACK metres behind the belt on the enemy's side and RUIN_NEAR on ours (short of the guns).
// ruinAt: 1 in the belt, falling to 0 at the edge of that zone.
export const RUIN_BACK = 700, RUIN_NEAR = 520;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function ruinAt(x, z) {
  const along = smooth(SHELLED_Z0 - RUIN_BACK, SHELLED_Z0 - 40, z) * (1 - smooth(SHELLED_Z1 + 40, SHELLED_Z1 + RUIN_NEAR, z));
  return along * smooth(FRONT_X0 - 60, FRONT_X0, x) * (1 - smooth(FRONT_X1, FRONT_X1 + 60, x)) * worksMask(x, z);
}
// near a trench line (the front lines and supports on both sides): keep craters and stumps off them
export const nearTrench = (x, z, m = 7) => [zBritish(x), zBritish(x) + 160, zGerman(x), zSupport(x)].some((t) => Math.abs(z - t) < m);

// no hedges or trees: the shelled belt, the hostile battery's position and round the infantry column
export function inWorks(x, z) {
  if (inRear(x, z)) return true;
  if (z > SHELLED_Z0 - 15 && z < SHELLED_Z1 + 15 && x > FRONT_X0 - 50 && x < FRONT_X1 + 50 && worksMask(x, z) > 0.15) return true;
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
  float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  ${WORKS_MASK_GLSL}
  vec3 shelling(vec2 p, vec3 col) {
    float xin = smoothstep(${(FRONT_X0 - 60).toFixed(1)}, ${FRONT_X0.toFixed(1)}, p.x) * (1.0 - smoothstep(${FRONT_X1.toFixed(1)}, ${(FRONT_X1 + 60).toFixed(1)}, p.x));
    xin *= worksMask(p);   // (on an open front, only round the works)
    // the wrecked ground behind the belt on both sides (ruinAt in front.js): crops gone to rank grass,
    // weeds and thistles, the old field pattern all but lost, and old shell holes scattered over it
    float outer = smoothstep(${(SHELLED_Z0 - RUIN_BACK).toFixed(1)}, ${(SHELLED_Z0 - 40).toFixed(1)}, p.y) * (1.0 - smoothstep(${(SHELLED_Z1 + 40).toFixed(1)}, ${(SHELLED_Z1 + RUIN_NEAR).toFixed(1)}, p.y)) * xin;
    if (outer <= 0.0) return col;
    float w1 = hash12(floor(p / 5.0)), w2 = hash12(floor(p / 1.7) + 9.0);
    vec3 rank = ${MAP.dry ? 'mix(vec3(0.10, 0.085, 0.05), vec3(0.15, 0.125, 0.075), w1 * 0.7 + w2 * 0.3)' : 'mix(vec3(0.060, 0.064, 0.028), vec3(0.098, 0.084, 0.046), w1 * 0.7 + w2 * 0.3)'};
    col = mix(col, rank, outer * 0.82);
    float band = smoothstep(${(SHELLED_Z0 - 40).toFixed(1)}, ${SHELLED_Z0.toFixed(1)}, p.y) * (1.0 - smoothstep(${SHELLED_Z1.toFixed(1)}, ${(SHELLED_Z1 + 40).toFixed(1)}, p.y));
    band *= xin;
    // (the fields' own relief, furrows and tussocks, is gone where the ground is churned)
    gBump *= 1.0 - max(band, outer * 0.8);
    // no man's land is the worst of it
    float zb = ${zBritish.glsl('p.x')};
    float zg = ${zGerman.glsl('p.x')};
    float nml = smoothstep(zg - 30.0, zg + 10.0, p.y) * (1.0 - smoothstep(zb - 10.0, zb + 30.0, p.y));
    float density = max(mix(0.3, 0.75, nml) * band, 0.09 * outer);
    // churned earth: blotchy, with chalk showing through in places
    float n1 = hash12(floor(p / 3.0)), n2 = hash12(floor(p / 1.3) + 5.0);
    vec3 mud = ${MAP.dry ? 'mix(vec3(0.12, 0.10, 0.07), vec3(0.17, 0.145, 0.10), n1 * 0.7 + n2 * 0.3)' : 'mix(vec3(0.070, 0.056, 0.040), vec3(0.105, 0.092, 0.070), n1 * 0.7 + n2 * 0.3)'};
    col = mix(col, mud, band * mix(0.55, 0.92, nml));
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
        float rag = 1.0 + 0.05 * sin(ang * 3.0 + h * 40.0) + 0.03 * sin(ang * 7.0 + h * 90.0);   // only a little out of round
        float d = length(dv) / (r * rag);
        if (d > 1.5) continue;
        float pit = 1.0 - smoothstep(0.0, 1.0, d);   // soft: a hollow, not a hole
        float rim = smoothstep(0.75, 1.0, d) * (1.0 - smoothstep(1.0, 1.5, d));
        vec3 floorCol = mix(vec3(0.034, 0.028, 0.022), vec3(0.06, 0.058, 0.05), step(0.82, hash12(c + 2.2)));  // some hold water
        col = mix(col, floorCol, pit * pit * 0.6 * vis);
        col = mix(col, vec3(0.15, 0.14, 0.115), rim * 0.32 * vis);   // spoil and chalk round the lip
        gBump += (-pit * pit * 0.5 + rim * 0.18) * cell * 0.12 * vis;   // (a hollow, and its lip)
      }
    }
    return col;
  }
`;

// Observation posts. A battery could not see what it was shooting at: its fire was watched and
// corrected from an observation post (OP) wherever there was a view of the enemy, often well forward of
// the guns, joined to the battery's command post by telephone. Each map lists its OPs (src/maps.js); here
// they are placed on the ground, built, and wired back to the batteries they observe for.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { dimmed } from './sky.js';
import { H } from './ground.js';
import { sandbagTexture, spoilTexture } from './trenches.js';
import { nearRoad, sunkenAt, COUNTRY } from './roadplan.js';
import { inRear } from './front.js';
import { onEmplacement } from './emplacements.js';
import { footpaths } from './footpaths.js';
import { nearOldLine } from './oldline.js';

export { OPS, commandPost, BRIGADE_HQ, opFace } from './opsites.js';
import { OPS, commandPost, BRIGADE_HQ, opFace } from './opsites.js';

// Can the observer at `eye` see the point p? The ground between must not rise above the line of sight.
// Returns '' if seen, or why not.
// fog(a, b): the optical depth of the haze and the weather between two points, as they are drawn
// (env.opticalDepth, environment.js); a point is lost once less than 5% of its light gets through (as
// meteorologists measure visibility). So in mist the low ground is lost and the high ground can stand
// clear of it, and in rain or snow it comes and goes with the showers.
// haze (0–1): the heat haze (environment.js). Through it a burst far off may or may not be made out: at
// its worst, some are lost from about 1,200 yds, half at 1,600 and all beyond 2,000.
export function sightLine(eye, p, fog = null, haze = 0) {
  const d = Math.hypot(p.x - eye.x, p.z - eye.z);
  if (fog && fog(eye, p) > 3) return 'mist';
  if (haze > 0) {
    const lim = 9000 + (1800 - 9000) * haze;
    if (d > lim || (d > lim * 0.6 && Math.random() < (d - lim * 0.6) / (lim * 0.4))) return 'haze';
  }
  const n = Math.max(8, Math.ceil(d / 12));
  for (let i = 1; i < n - 1; i++) {
    const t = i / n, x = eye.x + (p.x - eye.x) * t, z = eye.z + (p.z - eye.z) * t;
    if (Math.hypot(x - eye.x, z - eye.z) < 6) continue;   // the post's own parapet
    if (H(x, z) > eye.y + (p.y - eye.y) * t - 0.3) return 'ground';
  }
  return '';
}

// ---------------- the posts themselves ----------------
const col = (r, g, b) => new THREE.Color(r, g, b);
const BAGS = col(0.09, 0.072, 0.045), EARTH = col(0.13, 0.105, 0.075), TIMBER = col(0.1, 0.075, 0.05), DARK = col(0.012, 0.011, 0.01);
const METAL = col(0.07, 0.075, 0.06), SCRIM = col(0.06, 0.075, 0.04), BARK = col(0.07, 0.06, 0.05), WOOD = col(0.16, 0.12, 0.08);
// each part is drawn in one of a few materials, by its colour: sandbags and earth are textured (their
// texture coordinates taken from where they stand, once placed), timber and the rest plain
const KIND = new Map([[BAGS, 'bags'], [EARTH, 'earth']]);
const piece = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...s)));
  const kind = KIND.get(c) || 'plain';
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  // (the textured parts are tinted only a little: the texture carries their colour)
  for (let i = 0; i < n; i++) { const k = 0.9 + ((i * 7919) % 13) / 60; const cc = kind === 'plain' ? c : { r: 1, g: 1, b: 1 }; a[i * 3] = cc.r * k; a[i * 3 + 1] = cc.g * k; a[i * 3 + 2] = cc.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.userData.kind = kind;
  return g;
};
// texture coordinates from the world position (in metres): sides by their face, tops from above
function worldUV(g, ground) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) - ground, z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    if (ny > 0.6) { uv[i * 2] = x / 2.4; uv[i * 2 + 1] = z / 2.4; } else { uv[i * 2] = (nx > Math.abs(n.getZ(i)) ? z : x) / 1.8; uv[i * 2 + 1] = y; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
const bag = new THREE.BoxGeometry(0.62, 0.2, 0.34);

// A post built up of sandbags under a roof of timber and earth, with a slit to look through and a
// battery commander's telescope (the "scissors" periscope) in it. Front towards −z.
function pitPost(o) {
  const parts = [], wall = Math.max(0.9, o.eyeH - 0.35), roof = o.eyeH + 0.32;
  // a sandbag wall, battered a little, its top course uneven
  const course = (x0, x1, z0, z1, h) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
    parts.push(piece(new THREE.BoxGeometry(len + 0.3, h, 0.7), BAGS, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, 0, ry, 0));
    parts.push(piece(new THREE.BoxGeometry(len + 0.2, 0.2, 0.55), BAGS, (x0 + x1) / 2, h + 0.08, (z0 + z1) / 2, 0, ry, 0.015));
  };
  course(-1.6, 1.6, -1.2, -1.2, wall);           // front
  course(-1.6, -1.6, -1.2, 1.3, wall + 0.1);     // sides
  course(1.6, 1.6, -1.2, 1.3, wall + 0.1);
  course(-1.6, -0.5, 1.3, 1.3, wall);           // back, with the way in
  // posts, roof timbers, earth and a scrim of netting and grass over all
  for (const [x, z] of [[-1.45, -1.05], [1.45, -1.05], [-1.45, 1.15], [1.45, 1.15]]) parts.push(piece(new THREE.BoxGeometry(0.12, roof, 0.12), TIMBER, x, roof / 2, z));
  for (let i = 0; i < 6; i++) parts.push(piece(new THREE.BoxGeometry(3.5, 0.13, 0.16), TIMBER, 0, roof + 0.06, -1.15 + i * 0.47));
  parts.push(piece(new THREE.BoxGeometry(3.7, 0.3, 2.9), EARTH, 0, roof + 0.28, 0.05));
  parts.push(piece(new THREE.BoxGeometry(4.6, 0.05, 3.8), SCRIM, 0, roof + 0.45, 0.05, 0.04, 0, -0.03));
  // the dark inside: a trodden floor, and the shadow under the roof seen through the slit
  parts.push(piece(new THREE.BoxGeometry(2.9, 0.04, 2.3), col(0.05, 0.04, 0.03), 0, 0.02, 0.05));
  parts.push(piece(new THREE.BoxGeometry(3.3, 0.06, 2.6), DARK, 0, roof - 0.04, 0.05));
  // the battery commander's telescope, its two arms raised in a V, looking out of the slit
  const ty = o.eyeH - 0.05;
  // (beside the observer with the field glasses, so it is not in his way)
  parts.push(piece(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), METAL, 0.95, ty - 0.35, -0.7));
  for (const s of [-1, 1]) parts.push(piece(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), METAL, 0.95 + s * 0.14, ty, -0.78, 0, 0, s * 0.5));
  return parts;
}
// In the front line: only a periscope over the parapet, and a few sandbags round it.
function trenchPost(o) {
  const parts = [];
  parts.push(piece(new THREE.BoxGeometry(0.09, 0.9, 0.1), METAL, 0, o.eyeH - 0.5, 0.25));
  parts.push(piece(new THREE.BoxGeometry(0.1, 0.14, 0.12), METAL, 0, o.eyeH - 0.02, 0.23, -0.3));
  for (let i = 0; i < 6; i++) parts.push(piece(bag, BAGS, -0.9 + (i % 3) * 0.62 + (i > 2 ? 0.3 : 0), 0.85 + (i > 2 ? 0.19 : 0), -0.3, 0, (i % 2) * 0.1));
  return parts;
}
// A tree stripped by shell fire, with a platform near the top and a ladder up to it.
function treePost(o) {
  const parts = [], top = o.eyeH - 1.6;
  parts.push(piece(new THREE.CylinderGeometry(0.17, 0.42, o.eyeH + 3.5, 9), BARK, 0, (o.eyeH + 3.5) / 2, 0.6));
  for (const [y, a, l] of [[6, 0.8, 3], [9.5, -1.1, 2.4], [12, 2.2, 2], [top + 2.2, -2.6, 1.6], [7.5, 2.9, 1.4]]) {
    parts.push(piece(new THREE.CylinderGeometry(0.06, 0.12, l, 6), BARK, Math.cos(a) * l * 0.4, y + l * 0.3, 0.6 + Math.sin(a) * l * 0.4, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9));
  }
  parts.push(piece(new THREE.BoxGeometry(1.7, 0.08, 1.4), WOOD, 0, top, 0));
  for (const [x, z, w, d] of [[0, -0.68, 1.7, 0.05], [-0.83, 0, 0.05, 1.4], [0.83, 0, 0.05, 1.4]]) parts.push(piece(new THREE.BoxGeometry(w, 0.05, d), WOOD, x, top + 0.9, z));
  for (const [x, z] of [[-0.8, -0.66], [0.8, -0.66], [-0.8, 0.66], [0.8, 0.66]]) parts.push(piece(new THREE.BoxGeometry(0.05, 0.9, 0.05), WOOD, x, top + 0.45, z));
  // the ladder, leaning on the trunk from behind
  const lean = Math.atan2(1.2, top);
  for (const s of [-1, 1]) parts.push(piece(new THREE.BoxGeometry(0.06, top / Math.cos(lean), 0.06), WOOD, s * 0.22, top / 2, 1.0 + 0.6, lean));
  for (let y = 0.3; y < top; y += 0.32) parts.push(piece(new THREE.BoxGeometry(0.44, 0.04, 0.04), WOOD, 0, y, 1.6 - (y / top) * 1.2));
  // sandbags round the platform's edge, for what little cover they gave
  for (let i = 0; i < 3; i++) parts.push(piece(bag, BAGS, -0.6 + i * 0.6, top + 0.14, -0.55));
  return parts;
}
// a battery's command post: a small sandbagged dug-out with an earth roof
function cpPost() {
  const parts = [];
  parts.push(piece(new THREE.BoxGeometry(3.2, 1.1, 2.4), BAGS, 0, 0.55, 0));
  // roof: timbers, then earth heaped over them, and the turf put back on top
  parts.push(piece(new THREE.BoxGeometry(3.5, 0.14, 2.7), TIMBER, 0, 1.17, 0));
  parts.push(piece(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), EARTH, 0, 1.2, 0, 0, 0, 0, [2.05, 0.55, 1.6]));
  // the doorway: a dark opening framed in timber, a step down
  parts.push(piece(new THREE.BoxGeometry(0.8, 0.9, 0.05), DARK, 0.9, 0.45, 1.21));
  for (const x of [0.45, 1.35]) parts.push(piece(new THREE.BoxGeometry(0.1, 1.0, 0.1), TIMBER, x, 0.5, 1.24));
  parts.push(piece(new THREE.BoxGeometry(1.05, 0.1, 0.12), TIMBER, 0.9, 1.0, 1.24));
  return parts;
}

// brigade headquarters: a deeper, larger dug-out under sandbags and earth, its way in at the back; outside
// it a trestle table with the map, and the exchange where the lines from the batteries come in
export const HQ_LOCAL = { table: [0.95, 2.75], col: [0.95, 2.05], exch: [-1.75, 2.05], sig: [-1.75, 2.6] };
function hqPost() {
  const parts = [];
  parts.push(piece(new THREE.BoxGeometry(4.4, 1.25, 3.0), BAGS, 0, 0.62, 0));
  parts.push(piece(new THREE.BoxGeometry(4.9, 0.4, 3.5), EARTH, 0, 1.42, 0));
  parts.push(piece(new THREE.BoxGeometry(5.6, 0.05, 4.2), SCRIM, 0, 1.64, 0, 0.03, 0, -0.02));
  // the way in at the back: a timber frame over steps going down into the dark
  parts.push(piece(new THREE.BoxGeometry(0.95, 1.05, 0.05), DARK, -0.6, 0.52, 1.52));
  for (const x of [-1.1, -0.1]) parts.push(piece(new THREE.BoxGeometry(0.12, 1.2, 0.12), TIMBER, x, 0.6, 1.55));
  parts.push(piece(new THREE.BoxGeometry(1.25, 0.14, 0.16), TIMBER, -0.6, 1.2, 1.55));
  for (const x of [-1.25, 0.05]) for (let c = 0; c < 4; c++) parts.push(piece(bag, BAGS, x, 0.1 + c * 0.19, 1.85, 0, Math.PI / 2 + (c % 2) * 0.08));
  // the map table: trestles, a board, and the map pinned on it
  const [tx, tz] = HQ_LOCAL.table;
  for (const s of [-1, 1]) for (const r of [-1, 1]) parts.push(piece(new THREE.BoxGeometry(0.05, 0.8, 0.05), WOOD, tx + s * 0.52, 0.38, tz + r * 0.3, r * 0.12));
  parts.push(piece(new THREE.BoxGeometry(1.25, 0.035, 0.85), WOOD, tx, 0.78, tz));
  parts.push(piece(new THREE.BoxGeometry(1.0, 0.006, 0.7), col(0.62, 0.6, 0.5), tx, 0.8, tz, 0, 0.05));
  parts.push(piece(new THREE.BoxGeometry(0.3, 0.008, 0.22), col(0.5, 0.48, 0.4), tx - 0.4, 0.806, tz + 0.2, 0, -0.3));   // a range table
  // the exchange: a small switchboard on an ammunition box
  const [ex, ez] = HQ_LOCAL.exch;
  parts.push(piece(new THREE.BoxGeometry(0.6, 0.32, 0.36), WOOD, ex, 0.16, ez));
  parts.push(piece(new THREE.BoxGeometry(0.46, 0.36, 0.22), col(0.2, 0.14, 0.08), ex, 0.5, ez - 0.04));
  parts.push(piece(new THREE.BoxGeometry(0.38, 0.26, 0.01), col(0.05, 0.045, 0.04), ex, 0.52, ez + 0.075));
  return parts;
}

// the buried cable's route and its test points (the downs), once built: for the fire plan's map (src/fireplan.js)
export const CABLE = { route: [], tps: [] };

export function buildOPs(scene) {
  const geos = [];
  const place = (parts, x, z, yaw = 0) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, H(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1));
    for (const p of parts) { const kind = p.userData.kind; geos.push(p.applyMatrix4(m)); p.userData.kind = kind; p.userData.ground = H(x, z); }
  };
  for (const o of OPS) {
    // a post on high ground faces the stretch of the German line in front of the brigade
    const face = opFace(o);
    if (o.kind === 'crest' || o.kind === 'summit') place(pitPost(o), o.x, o.z, face);
    else if (o.kind === 'trench') place(trenchPost(o), o.x, o.z);
    else if (o.kind === 'tree') place(treePost(o), o.x, o.z);
  }
  const served = new Set(OPS.flatMap((o) => o.serves));
  for (const b of served) { const c = commandPost(b); place(cpPost(), c.x, c.z); }
  if (served.size) place(hqPost(), BRIGADE_HQ.x, BRIGADE_HQ.z);

  let seed = 4417;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const boards = [];   // (the buried cable's marker boards, each with its own lettering)

  // ---------------- the footpaths up to the posts (laid out in src/footpaths.js) ----------------
  // trodden through the grass to the earth: a strip over the ground, its edges fading into the grass
  const ribbons = [];
  const strip = (run, w, c, a) => {
    const pos = [], cl = [], idx = [], X = [-w, -w * 0.35, w * 0.35, w], A = [0, a, a, 0];
    run.forEach(([x, z], i) => {
      const [px, pz] = run[Math.max(0, i - 1)], [qx, qz] = run[Math.min(run.length - 1, i + 1)];
      let tx = qx - px, tz = qz - pz; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
      // (worn bare in patches, grassed over between them, wider where it was wet and men walked round)
      const patch = 0.62 + 0.38 * Math.sin(i * 0.37 + x * 0.01) * Math.sin(i * 0.13 + z * 0.01);
      const k = 0.8 + rand() * 0.35, wk = 0.7 + rand() * 0.45 + 0.25 * patch;
      X.forEach((o, j) => {
        const xx = x - tz * o * wk, zz = z + tx * o * wk;
        pos.push(xx, H(xx, zz) + 0.05, zz);
        cl.push(c.r * k, c.g * k, c.b * k, A[j] * patch * (0.8 + rand() * 0.2));
      });
      // (wound so that each face looks up)
      if (i < run.length - 1) for (let j = 0; j < 3; j++) { const a0 = i * 4 + j, b0 = a0 + 4; idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4));
    g.setIndex(idx); g.computeVertexNormals();
    ribbons.push(g.toNonIndexed());
  };
  const ribbon = (pts, keep, w, c, a) => {
    let run = [];
    const flush = () => { if (run.length > 1) strip(run, w, c, a); run = []; };
    pts.forEach((p, i) => { if (keep[i] && !onEmplacement(p[0], p[1])) run.push(p); else flush(); });
    flush();
  };
  const TROD = COUNTRY === 'dry' ? [col(0.24, 0.2, 0.15), 0.5] : COUNTRY === 'summer' ? [col(0.16, 0.12, 0.07), 0.9] : [col(0.19, 0.175, 0.15), 0.8];   // (dust in summer, chalky mud in spring)
  const PATHS = footpaths();
  for (const fp of PATHS) ribbon(fp.pts, fp.keep, 0.45, ...TROD);

  // ---------------- the telephone lines ----------------
  // Laid over the ground from each OP back to the command posts it reports to, beside the footpath where
  // there is one; from brigade headquarters' exchange to each battery's command post. A line cut by shell
  // fire was the observer's constant trouble; lines were buried, laddered (doubled) or run along trenches
  // where they could be. Where a line crosses a road it is carried over on a pole either side, high
  // enough for a loaded wagon (about 15 ft: ASSUMED), not left on the road to be cut by the wheels.
  const pts = [], poles = [];
  const string = (P) => {
    const on = P.map(([x, z]) => nearRoad(x, z) < 1.2);
    let prev = null;
    const to = (p) => { if (prev) pts.push(...prev, ...p); prev = p; };
    for (let i = 0; i < P.length;) {
      if (!on[i]) { to([P[i][0], H(P[i][0], P[i][1]) + 0.1, P[i][1]]); i++; continue; }
      let j = i; while (j < P.length && on[j]) j++;
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, j)], ya = H(a[0], a[1]) + 4.6, yb = H(b[0], b[1]) + 4.6;
      poles.push(a, b);
      to([a[0], ya, a[1]]);
      for (let k = 1; k < 8; k++) { const t = k / 8; to([a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t - 0.3 * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t]); }
      to([b[0], yb, b[1]]);
      i = j;
    }
  };
  // a line wandering over the ground from A to B
  const wander = (ax, az, bx, bz, sd) => {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 6), nx = -(bz - az) / d, nz = (bx - ax) / d, P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.sin(t * Math.PI) * (4 * Math.sin(t * 9 + sd) + 2 * Math.sin(t * 23 + sd * 2));
      P.push([ax + (bx - ax) * t + nx * w, az + (bz - az) * t + nz * w]);
    }
    return P;
  };
  for (const o of OPS) for (const b of o.serves) {
    const fp = PATHS.find((q) => q.op === o.id && q.battery === b), c = commandPost(b);
    if (!fp) { string(wander(o.x, o.z, c.x, c.z, b.charCodeAt(0) * 0.37 + o.x * 0.001)); continue; }
    // beside the path, a pace or so to its right (going up)
    string(fp.pts.map(([x, z], i) => {
      const [px, pz] = fp.pts[Math.max(0, i - 1)], [qx, qz] = fp.pts[Math.min(fp.pts.length - 1, i + 1)], L = Math.hypot(qx - px, qz - pz) || 1;
      const o2 = 1.3 + 0.3 * Math.sin(i * 0.7);
      return [x + (qz - pz) / L * o2, z - (qx - px) / L * o2];
    }));
  }

  // ---------------- the buried cable (the downs) ----------------
  // By 1917 the main lines forward were buried: in 1915 two or three feet down, from 1916 six feet, deep
  // enough to be proof against a 5.9-in. shell (GWF-CABLE). In chalk the trench, filled in again, shows as
  // a white scar across the grass. Here one route: from brigade headquarters forward past the batteries'
  // command posts to the crest, with test points (pits where the cable comes up to be tested and teed in)
  // at the corners and every 400 yds or so, and a marker post every 100 yds. Its route, the marker boards'
  // lettering and the test pits' make are ASSUMED. The batteries are wired to the nearest test point.
  const tps = [];
  if (COUNTRY === 'wet' && served.size) {
    const cps = [...served].map(commandPost), mx = cps.reduce((s, c) => s + c.x, 0) / cps.length, mz = cps.reduce((s, c) => s + c.z, 0) / cps.length;
    const crestOP = OPS.find((o) => o.kind === 'crest') || OPS.filter((o) => o.kind === 'summit').sort((p, q) => Math.abs(p.x) - Math.abs(q.x))[0];
    const corners = [[BRIGADE_HQ.x + 6, BRIGADE_HQ.z - 14], [mx - 40, mz + 45], [mx + 30, mz - 60]];
    if (crestOP) corners.push([crestOP.x + 8, crestOP.z + 30]);
    const route = [], keep = [];
    for (let k = 0; k + 1 < corners.length; k++) {
      const [ax, az] = corners[k], [bx, bz] = corners[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4);
      for (let i = k ? 1 : 0; i <= n; i++) {
        const t = i / n, x = ax + (bx - ax) * t + (rand() - 0.5) * 0.4, z = az + (bz - az) * t + (rand() - 0.5) * 0.4;
        route.push([x, z]); keep.push(!(nearRoad(x, z) < 1.5 || (sunkenAt(x, z) || { d: 99 }).d < 19));
      }
    }
    ribbon(route, keep, 0.75, col(0.2, 0.185, 0.155), 0.5);
    CABLE.route = corners.slice();
    // marker posts every 100 yds, test points at the corners and every fourth post
    let along = 0, next = 0, num = 0;
    const isCorner = (x, z) => corners.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 2);
    for (let i = 0; i < route.length; i++) {
      if (i) along += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
      const [x, z] = route[i];
      if (!keep[i]) continue;
      if (isCorner(x, z) || (along >= next && num % 4 === 3)) { tps.push([x, z]); if (!isCorner(x, z)) { next += 91.44; num++; } continue; }
      if (along < next) continue;
      next += 91.44; num++;
      const ox = x + 1.6, oz = z;   // (beside the scar, not on it)
      geos.push(piece(new THREE.BoxGeometry(0.08, 1.15, 0.08), WOOD, ox, H(ox, oz) + 0.55, oz, 0, rand() * 0.3, (rand() - 0.5) * 0.06));
      boards.push({ text: `B ${num}`, x: ox, y: H(ox, oz) + 1.0, z: oz + 0.045 });
    }
    // the test points: a small pit walled with sandbags, a plank lid over it, a board on a stake
    for (const [x, z] of tps) {
      const g = H(x, z);
      for (const [dx, dz, w, d] of [[0, -0.75, 1.7, 0.36], [0, 0.75, 1.7, 0.36], [-0.75, 0, 0.36, 1.1], [0.75, 0, 0.36, 1.1]]) geos.push(piece(new THREE.BoxGeometry(w, 0.4, d), BAGS, x + dx, g + 0.2, z + dz, 0, (rand() - 0.5) * 0.06));
      geos.push(piece(new THREE.BoxGeometry(1.25, 0.05, 1.2), TIMBER, x + 0.05, g + 0.42, z, (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.2));
      geos.push(piece(new THREE.BoxGeometry(0.08, 1.2, 0.08), WOOD, x + 1.3, g + 0.6, z - 0.9));
      boards.push({ text: 'T.P.', x: x + 1.3, y: g + 1.05, z: z - 0.855 });
      for (const g2 of geos.slice(-6)) g2.userData.ground = g;
    }
  }
  CABLE.tps = tps.slice();
  // brigade headquarters to each command post: on the downs from the nearest test point, elsewhere over the ground
  if (served.size) {
    const e = new THREE.Vector3(HQ_LOCAL.exch[0], 0, HQ_LOCAL.exch[1]).add(BRIGADE_HQ);
    for (const b of served) {
      const c = commandPost(b);
      const t = tps.length ? tps.reduce((p, q) => (Math.hypot(q[0] - c.x, q[1] - c.z) < Math.hypot(p[0] - c.x, p[1] - c.z) ? q : p)) : [e.x, e.z];
      string(wander(t[0], t[1], c.x, c.z, b.charCodeAt(0) * 1.3));
    }
  }
  // the poles carrying the lines over the roads: a light pole, a short arm with the insulator
  for (const [x, z] of poles) {
    const g = H(x, z), lean = (rand() - 0.5) * 0.05;
    geos.push(piece(new THREE.CylinderGeometry(0.05, 0.07, 5.0, 6), WOOD, x, g + 2.5, z, lean, 0, lean));
    geos.push(piece(new THREE.BoxGeometry(0.5, 0.06, 0.06), WOOD, x, g + 4.62, z, 0, rand() * 3));
  }

  // ---------------- the air line back to the division ----------------
  // From brigade headquarters back to the divisional artillery the line went on poles: out of the enemy's
  // view, where it was quicker to put up and to mend than a line laid over the ground. Light poles about
  // 18 ft high every 50 yds or so, an arm with four wires (heights, spacing and route ASSUMED).
  const wires = [];
  if (served.size) {
    const x0 = BRIGADE_HQ.x, z0 = BRIGADE_HQ.z + 20, len = Math.min(2600, 3450 - z0), sway = rand() < 0.5 ? -1 : 1;
    const route = [];
    for (let d = 0; d <= len; d += 46) {
      const t = d / len;
      let x = x0 + sway * (180 * t + 70 * Math.sin(t * 5.3)), z = z0 + d;
      const bad = () => nearRoad(x, z) < 2.5 || inRear(x, z) || nearOldLine(x, z) < 9;
      for (let k = 0; k < 6 && bad(); k++) z += 5;   // (not on a road, nor in a camp, nor in the old trench)
      if (bad()) continue;
      route.push([x, z]);
    }
    const tops = [];
    route.forEach(([x, z], i) => {
      const [px, pz] = route[Math.max(0, i - 1)], [qx, qz] = route[Math.min(route.length - 1, i + 1)], yaw = Math.atan2(qx - px, qz - pz);
      const g = H(x, z), lean = (rand() - 0.5) * 0.04;
      geos.push(piece(new THREE.CylinderGeometry(0.07, 0.1, 5.6, 7), WOOD, x, g + 2.8, z, lean, 0, lean));
      geos.push(piece(new THREE.BoxGeometry(1.3, 0.09, 0.09), WOOD, x, g + 5.25, z, 0, yaw));
      const cs = Math.cos(yaw), sn = Math.sin(yaw), row = [];
      for (const u of [-0.55, -0.2, 0.2, 0.55]) {
        const ix = x + u * cs, iz = z - u * sn;
        geos.push(piece(new THREE.CylinderGeometry(0.03, 0.035, 0.1, 6), col(0.5, 0.48, 0.44), ix, g + 5.35, iz));
        row.push([ix, g + 5.4, iz]);
      }
      tops.push(row);
    });
    for (let i = 0; i + 1 < tops.length; i++) for (let w = 0; w < 4; w++) {
      const [ax, ay, az] = tops[i][w], [bx, by, bz] = tops[i + 1][w];
      if (Math.hypot(bx - ax, bz - az) > 80) continue;
      let prev = [ax, ay, az];
      for (let k = 1; k <= 8; k++) { const t = k / 8, p = [ax + (bx - ax) * t, ay + (by - ay) * t - 0.45 * Math.sin(t * Math.PI), az + (bz - az) * t]; wires.push(...prev, ...p); prev = p; }
    }
    // and in from the HQ's exchange to the first pole
    if (tops.length) { const [fx, fy, fz] = tops[0][1]; const e = BRIGADE_HQ; wires.push(e.x - 1.75, e.y + 1.2, e.z + 2.05, fx, fy, fz); }
  }

  const group = new THREE.Group();
  if (geos.length) {
    // one mesh for each kind of material: sandbags and earth textured, the rest plain
    const mats = {
      bags: new THREE.MeshStandardMaterial({ map: sandbagTexture(21), color: 0xc0b8a8, vertexColors: true, roughness: 1 }),
      earth: new THREE.MeshStandardMaterial({ map: spoilTexture(22, true), color: 0xb8b0a0, vertexColors: true, roughness: 1 }),
      plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    };
    for (const kind of Object.keys(mats)) {
      const list = geos.filter((g) => (g.userData.kind || 'plain') === kind);
      if (!list.length) continue;
      if (kind !== 'plain') for (const g of list) worldUV(g, g.userData.ground ?? 0);
      for (const g of list) if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      const g = mergeGeometries(list, false);
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mats[kind]);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  if (ribbons.length) {
    const g = mergeGeometries(ribbons, false); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.receiveShadow = true; mesh.renderOrder = -5; mesh.name = 'footpaths';
    group.add(mesh);
  }
  // the marker boards: white-painted, lettered in black
  for (const bd of boards) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const k = c.getContext('2d'); k.fillStyle = '#d8d3c4'; k.fillRect(0, 0, 128, 64);
    k.fillStyle = '#16130e'; k.font = 'bold 34px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(bd.text, 64, 34, 118);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
    m.position.set(bd.x, bd.y, bd.z); m.castShadow = true;
    group.add(m);
  }
  const fade = (mat, near, far) => {
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCamD;').replace('#include <project_vertex>', '#include <project_vertex>\nvCamD = -mvPosition.z;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCamD;').replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(${near.toFixed(1)}, ${far.toFixed(1)}, vCamD);`);
    };
    mat.customProgramCacheKey = () => `fade${near}-${far}`;
    return mat;
  };
  if (pts.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    // (a cable is a few millimetres thick: drawn a pixel wide it would show as a black line kilometres off,
    // so it fades out from about 40 m, as the real thing is lost against the grass)
    group.add(new THREE.LineSegments(g, fade(dimmed(new THREE.LineBasicMaterial({ color: 0x1e1b15, transparent: true, depthWrite: false })), 35, 110)));
  }
  if (wires.length) {
    // (the air line's wires against the sky: lost from a hundred yards or so)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
    group.add(new THREE.LineSegments(g, fade(dimmed(new THREE.LineBasicMaterial({ color: 0x24221e, transparent: true, depthWrite: false })), 50, 170)));
  }
  group.traverse((c) => { c.matrixAutoUpdate = false; c.updateMatrix(); });
  scene.add(group);
  return group;
}

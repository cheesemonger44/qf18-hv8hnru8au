// Observation posts. A battery could not see what it was shooting at: its fire was watched and
// corrected from an observation post (OP) wherever there was a view of the enemy, often well forward of
// the guns, joined to the battery's command post by telephone. Each map lists its OPs (src/maps.js); here
// they are placed on the ground, built, and wired back to the batteries they observe for.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './maps.js';
import { H, crest } from './ground.js';
import { zBritish, zGerman } from './front.js';
import { BATTERIES, BATTERY_IDS } from './positions.js';
import { sandbagTexture, spoilTexture } from './trenches.js';

// the highest ground within r of (x, z)
function summit(x, z, r) {
  let best = { x, z, h: -Infinity };
  for (let dz = -r; dz <= r; dz += 5) for (let dx = -r; dx <= r; dx += 5) {
    if (dx * dx + dz * dz > r * r) continue;
    const h = H(x + dx, z + dz);
    if (h > best.h) best = { x: x + dx, z: z + dz, h };
  }
  return best;
}

// Where each OP stands, and the observer's eye.
export const OPS = (MAP.ops || []).map((o) => {
  let x = o.x, z = o.z;
  if (o.kind === 'crest') z = o.z ?? crest(o.x, -250, -1000).z;   // (or where the map puts it: on a convex slope, forward of the crest)
  else if (o.kind === 'summit') ({ x, z } = summit(o.x, o.z, o.r || 80));
  else if (o.kind === 'trench') z = zBritish(o.x) - 0.9;   // on the fire step, against the parapet
  const y = H(x, z);
  const serves = o.serves === 'all' ? BATTERY_IDS.slice() : o.serves;
  return { ...o, x, z, y, serves, eyeH: o.eye, pos: new THREE.Vector3(x, y, z), eye: new THREE.Vector3(x, y + o.eye, z), log: [] };
});

// Each battery's command post, where the telephones from its OPs come in: a sandbagged dug-out to the
// right of the guns.
export const commandPost = (b) => { const B = BATTERIES[b], x = B.x + 26, z = B.z + 16; return new THREE.Vector3(x, H(x, z), z); };

// Brigade headquarters: where the lieutenant-colonel commanding the brigade worked, in a dug-out some way
// behind the batteries, wired to each battery's command post (and through them to the posts) and back to
// the divisional artillery. Behind the middle of the gun line unless the map says otherwise.
export const BRIGADE_HQ = (() => {
  const h = MAP.hq || { x: 110, z: 660 };
  return new THREE.Vector3(h.x, H(h.x, h.z), h.z);
})();
// which way a post faces: towards the stretch of the German line in front of the brigade
export const opFace = (o) => { const fx = THREE.MathUtils.clamp(o.x, -400, 400); return Math.atan2(-(fx - o.x), -(zGerman(fx) - o.z)); };

// Can the observer at `eye` see the point p? The ground between must not rise above the line of sight.
// Returns '' if seen, or why not.
// haze (0–1): the heat haze (environment.js). Through it a burst far off may or may not be made out: at
// its worst, some are lost from about 1,200 yds, half at 1,600 and all beyond 2,000.
export function sightLine(eye, p, fogDensity = 0, haze = 0) {
  const d = Math.hypot(p.x - eye.x, p.z - eye.z);
  if (fogDensity > 0 && d * fogDensity > 1.75) return 'mist';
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
  // The telephone lines, laid over the ground from each OP back to the command posts it reports to.
  // A line cut by shell fire was the observer's constant trouble; lines were buried, laddered (doubled)
  // or run along trenches where they could be.
  const pts = [];
  const lay = (ax, az, bx, bz, seed) => {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 6);
    const nx = -(bz - az) / d, nz = (bx - ax) / d;
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.sin(t * Math.PI) * (4 * Math.sin(t * 9 + seed) + 2 * Math.sin(t * 23 + seed * 2));
      const x = ax + (bx - ax) * t + nx * w, z = az + (bz - az) * t + nz * w;
      const p = [x, H(x, z) + 0.12, z];
      if (prev) pts.push(...prev, ...p);
      prev = p;
    }
  };
  for (const o of OPS) for (const b of o.serves) { const c = commandPost(b); lay(o.x, o.z, c.x, c.z, b.charCodeAt(0) * 0.37 + o.x * 0.001); }
  // from brigade headquarters' exchange to each battery's command post
  if (served.size) {
    const e = new THREE.Vector3(HQ_LOCAL.exch[0], 0, HQ_LOCAL.exch[1]).add(BRIGADE_HQ);
    for (const b of served) { const c = commandPost(b); lay(e.x, e.z, c.x, c.z, b.charCodeAt(0) * 1.3); }
  }
  if (pts.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    // (a cable is a few millimetres thick: drawn a pixel wide it would show as a black line kilometres off,
    // so it fades out from about 40 m, as the real thing is lost against the grass)
    const mat = new THREE.LineBasicMaterial({ color: 0x1e1b15, transparent: true, depthWrite: false });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCamD;').replace('#include <project_vertex>', '#include <project_vertex>\nvCamD = -mvPosition.z;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCamD;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(35.0, 110.0, vCamD);');
    };
    const lines = new THREE.LineSegments(g, mat);
    group.add(lines);
  }
  group.traverse((c) => { c.matrixAutoUpdate = false; c.updateMatrix(); });
  scene.add(group);
  return group;
}

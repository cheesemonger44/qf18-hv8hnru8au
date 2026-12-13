// A gunner of the Royal Field Artillery, built in code: a skeleton of 21 bones and a body skinned to it,
// dressed in the uniform of 1916–17, with a face that can blink, squint, grimace and open its mouth.
//
// The body is modelled in its rest pose standing upright, arms hanging, facing −z (as the guns do), feet
// at y = 0, in metres. Every vertex is weighted to one or more bones, blended across the joints so that
// knees, elbows, hips and shoulders bend smoothly rather than folding like a jointed doll. The face is a
// shaped ellipsoid (brow, eye sockets, cheekbones, nose, lips, chin) with eyes and eyelids; expressions
// are blend shapes (morph targets) on top of the skinning.
//
// Dress (variants): the 1902-pattern service-dress tunic (stand-and-fall collar and its grenade badges, five
// brass buttons, pleated breast pockets and skirt pockets with buttoned flaps, the rifle patches doubled over
// the front of the shoulders, shoulder straps and their brass titles), or the plainer 1914 pattern (no pleats,
// no rifle patches), with a leather belt; or, for the men doing the heavy work in summer, the grey-back
// flannel shirt tucked into the breeches, sleeves rolled up, braces crossed behind. The Royal Field Artillery
// were mounted troops: riding breeches, flared over the thigh, doubled inside the knee and laced below it,
// with puttees wound from the knee down and tied at the ankle (infantry wound them from the ankle up and
// tied them at the knee); laced ankle boots; the steel helmet (Brodie pattern) or, for the No. 1 (a
// sergeant, with three chevrons and the brass gun above them on his sleeve, and spurs), the soft trench cap.
// On the left forearm, good-conduct chevrons (point up) and, from July 1916, brass wound stripes; round the
// left shoulder, the gunner's white lanyard, its end in the breast pocket. The officer: an open collar over
// shirt and tie, a Sam Browne belt, breeches, field boots and spurs. Equipment: the leather bandolier, the
// water bottle, and the satchel or haversack of the gas helmet or respirator. Straps, pockets and belts are
// laid on the body's surface (the torso's section, the shoulders and collar), so they lie on the cloth and
// bend with it. The cloth is faded where the sun catches it, and the boots, puttees and kneeling knee carry
// the ground of the map. Sources and estimates: docs/uniform-notes.md.
//
// On a French map (NATION.id === 'french') the same man is dressed as a French field gunner of summer 1916
// (docs/uniform-notes-french.md): horizon blue, the vareuse of 1915 with its collar patches and no breast
// pockets, or the linen bourgeron in the heat; the culotte and puttees wound from the ankle; brown
// ("fauve") leather; the Adrian helmet with the artillery's badge; the M2 gas mask in its tin. The chef de
// pièce (a maréchal des logis) has his rank on his cuffs and leather leggings; service and wound
// chevrons go on the upper arms; officers have gold galons on the cuff.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { NATION } from './nation.js';
import { mulberry, sstep } from './util.js';

// (the last six are helpers at the shoulders, elbows and knees, each turned half as far as the limb below
// it: the skin about the joint follows them, so it keeps its volume as the joint bends, instead of
// collapsing as it does when it is blended between two bones turned far apart)
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head',
  'clavR', 'armR', 'foreR', 'handR', 'fingR', 'clavL', 'armL', 'foreL', 'handL', 'fingL',
  'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL',
  'shR', 'elbR', 'kneeR', 'shL', 'elbL', 'kneeL'];
// each helper, and the bone whose turn it shares
export const HELPERS = { shR: 'armR', elbR: 'foreR', kneeR: 'shinR', shL: 'armL', elbL: 'foreL', kneeL: 'shinL' };
const b = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const BONE = b;
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', clavR: 'chest', armR: 'clavR', foreR: 'armR', handR: 'foreR', fingR: 'handR',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', fingL: 'handL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', thighL: 'hips', shinL: 'thighL', footL: 'shinL',
  shR: 'clavR', elbR: 'armR', kneeR: 'thighR', shL: 'clavL', elbL: 'armL', kneeL: 'thighL' };
// joint positions at rest (body space)
const J = {
  hips: [0, 0.95, 0], spine: [0, 1.06, 0], chest: [0, 1.24, 0], neck: [0, 1.45, -0.005], head: [0, 1.54, -0.005],
  clavR: [0.03, 1.40, 0], armR: [0.185, 1.415, 0.005], foreR: [0.205, 1.125, 0.01], handR: [0.215, 0.87, 0], fingR: [0.215, 0.775, -0.005],
  thighR: [0.09, 0.92, 0], shinR: [0.095, 0.495, 0.0], footR: [0.1, 0.08, 0.01],
};
J.shR = J.armR; J.elbR = J.foreR; J.kneeR = J.shinR;
for (const k of Object.keys(J)) if (k.endsWith('R')) { const [x, y, z] = J[k]; J[k.slice(0, -1) + 'L'] = [-x, y, z]; }
export const JOINT = Object.fromEntries(Object.entries(J).map(([k, v]) => [k, new THREE.Vector3(...v)]));
export const LEN = {
  upperArm: JOINT.armR.distanceTo(JOINT.foreR), foreArm: JOINT.foreR.distanceTo(JOINT.handR),
  thigh: JOINT.thighR.distanceTo(JOINT.shinR), shin: JOINT.shinR.distanceTo(JOINT.footR),
};

// a fresh skeleton (bones at their rest positions, parented)
export function makeSkeleton() {
  const bones = BONES.map((n) => { const bn = new THREE.Bone(); bn.name = n; return bn; });
  for (const n of BONES) {
    const bn = bones[b[n]], p = JOINT[n];
    if (PARENT[n]) { const q = JOINT[PARENT[n]]; bn.position.set(p.x - q.x, p.y - q.y, p.z - q.z); bones[b[PARENT[n]]].add(bn); }
    else bn.position.copy(p);
  }
  return new THREE.Skeleton(bones);
}

// ---------------- geometry building ----------------
const MORPHS = ['blink', 'mouth', 'squint', 'grimace'];
export const MORPH = Object.fromEntries(MORPHS.map((n, i) => [n, i]));
// the materials, by index: serge cloth; skin; leather (and horn); brass; the painted steel of the helmet;
// webbing and canvas
const MATS_N = ['serge', 'skin', 'leather', 'brass', 'steel', 'canvas'];
const MAT = Object.fromEntries(MATS_N.map((n, i) => [n, i]));
class Mesher {
  constructor() { this.pos = []; this.col = []; this.uv = []; this.si = []; this.sw = []; this.idx = MATS_N.map(() => []); this.morph = MORPHS.map(() => []); }
  get n() { return this.pos.length / 3; }
  // a triangle facing the given way (n: roughly its outward normal), whichever order its corners come in
  triOut(mat, a, c, d, n) {
    const P = this.pos, e = (i, k) => P[i * 3 + k];
    const ux = e(c, 0) - e(a, 0), uy = e(c, 1) - e(a, 1), uz = e(c, 2) - e(a, 2), vx = e(d, 0) - e(a, 0), vy = e(d, 1) - e(a, 1), vz = e(d, 2) - e(a, 2);
    const dot = (uy * vz - uz * vy) * n.x + (uz * vx - ux * vz) * n.y + (ux * vy - uy * vx) * n.z;
    if (dot < 0) this.tri(mat, a, d, c); else this.tri(mat, a, c, d);
  }
  // w: [[bone, weight], …]; mat: see MAT
  vert(p, c, w, u = 0, v = 0, morph = null) {
    this.pos.push(p.x, p.y, p.z); this.col.push(c.r, c.g, c.b); this.uv.push(u, v);
    const ws = w.slice().sort((a1, a2) => a2[1] - a1[1]).slice(0, 4);
    const tot = ws.reduce((a, x) => a + x[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(ws[i] ? ws[i][0] : 0); this.sw.push(ws[i] ? ws[i][1] / tot : 0); }
    for (let m = 0; m < MORPHS.length; m++) { const d = morph && morph[m]; this.morph[m].push(d ? d.x : 0, d ? d.y : 0, d ? d.z : 0); }
    return this.n - 1;
  }
  tri(mat, a, c, d) { this.idx[mat].push(a, c, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    const all = [];
    this.idx.forEach((list, m) => { g.addGroup(all.length, list.length, m); all.push(...list); });
    g.setIndex(all);
    g.computeVertexNormals();
    occlude(g);
    g.morphAttributes.position = this.morph.map((a) => new THREE.Float32BufferAttribute(a, 3));
    g.morphTargetsRelative = true;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, bb) => new THREE.Color(r, g, bb);

// Ambient occlusion, baked into the vertex colours in the rest pose: the body is stood in for by capsules
// (torso, head, neck, upper and lower arms and legs), and each vertex is darkened by how much of the sky
// above its surface they hide (the classic sphere-occlusion estimate, r² / d² · cos). A vertex is not
// darkened by the capsule it lies on. So the armpits, the inside of the arms and thighs, under the collar
// and the chin are a little darker, as they are in life.
const PROXIES = (() => {
  const L = [[V(0, 0.88, 0.0), V(0, 1.36, 0.0), 0.15], [V(0, 1.622, -0.012), V(0, 1.622, -0.012), 0.098], [V(0, 1.44, 0), V(0, 1.56, 0), 0.056]];
  for (const s of [1, -1]) {
    L.push([V(s * 0.19, 1.4, 0), V(s * 0.205, 1.13, 0.01), 0.052], [V(s * 0.205, 1.13, 0.01), V(s * 0.215, 0.9, 0), 0.042]);
    L.push([V(s * 0.093, 0.9, 0), V(s * 0.097, 0.52, 0), 0.08], [V(s * 0.097, 0.5, 0), V(s * 0.1, 0.13, 0.005), 0.05]);
  }
  return L;
})();
function occlude(g) {
  const P = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color;
  const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
    let occ = 0;
    for (const [a, b, r] of PROXIES) {
      ab.subVectors(b, a);
      const t = ab.lengthSq() > 0 ? THREE.MathUtils.clamp(v.subVectors(p, a).dot(ab) / ab.lengthSq(), 0, 1) : 0;
      c.copy(a).addScaledVector(ab, t);
      v.subVectors(c, p);
      const d = v.length();
      if (d < r * 1.25) continue;   // on (or inside) this part
      occ += (r * r) / (d * d) * Math.max(0, n.dot(v) / d);
    }
    const k = THREE.MathUtils.clamp(Math.exp(-occ * 1.3), 0.42, 1);
    Cc.setXYZ(i, Cc.getX(i) * k, Cc.getY(i) * k, Cc.getZ(i) * k);
  }
}
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));

// A tube through a chain of rings: { c: centre, rx, rz, w: weights, col: Color or (theta, ring, point) => Color,
// n: the squareness of the section (2 an ellipse, more a rounded rectangle), disp: (theta, ring, point) => a
// factor on the radius there (pockets, belts and windings standing proud) }. Texture coordinates are in
// metres, round and along, so cloth and skin textures keep one scale everywhere.
function tube(M, rings, { segs = 14, mat = 0, cap0 = false, cap1 = false, fwdHint = null } = {}) {
  const F = new THREE.Vector3(0, 0, -1), Y = new THREE.Vector3(0, 1, 0);
  const ringIdx = [];
  let vacc = 0;
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i], a = rings[Math.max(0, i - 1)].c, c2 = rings[Math.min(rings.length - 1, i + 1)].c;
    const t = c2.clone().sub(a).normalize();
    const ref = fwdHint || (Math.abs(t.dot(F)) < 0.9 ? F : Y);
    const side = new THREE.Vector3().crossVectors(t, ref).normalize();
    const fwd = new THREE.Vector3().crossVectors(side, t).normalize();
    if (i > 0) vacc += r.c.distanceTo(rings[i - 1].c);
    const row = [], ex = 2 / (r.n || 2), perim = Math.PI * (r.rx + r.rz);
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      const cx = Math.sign(cs) * Math.pow(Math.abs(cs), ex), sz = Math.sign(sn) * Math.pow(Math.abs(sn), ex);
      let p = r.c.clone().addScaledVector(side, cx * r.rx).addScaledVector(fwd, sz * r.rz);
      if (r.disp) { const k = r.disp(th, i, p); p = r.c.clone().addScaledVector(side, cx * r.rx * k).addScaledVector(fwd, sz * r.rz * k); }
      const col = typeof r.col === 'function' ? r.col(th, i, p) : r.col;
      row.push(M.vert(p, col, typeof r.w === 'function' ? r.w(th, i, p) : r.w, (s / segs) * perim, vacc));
    }
    ringIdx.push(row);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < segs; s++) {
    const a = ringIdx[i][s], c = ringIdx[i][s + 1], d = ringIdx[i + 1][s], e = ringIdx[i + 1][s + 1];
    M.tri(mat, a, d, c); M.tri(mat, c, d, e);
  }
  // an end closed flat: its own copies of the ring's corners, so the sides keep their shading to the edge
  const cap = (i, flip) => {
    const r = rings[i], col = typeof r.col === 'function' ? r.col(0, i, r.c) : r.col;
    const wAt = (p) => (typeof r.w === 'function' ? r.w(0, i, p) : r.w);
    const ctr = M.vert(r.c, col, wAt(r.c), 0.5, 0);
    const own = ringIdx[i].map((k) => { const q = V(M.pos[k * 3], M.pos[k * 3 + 1], M.pos[k * 3 + 2]); return M.vert(q, C(M.col[k * 3], M.col[k * 3 + 1], M.col[k * 3 + 2]), wAt(q), M.uv[k * 2], M.uv[k * 2 + 1]); });
    for (let s = 0; s < segs; s++) { if (flip) M.tri(mat, ctr, own[s + 1], own[s]); else M.tri(mat, ctr, own[s], own[s + 1]); }
  };
  if (cap0) cap(0, false);
  if (cap1) cap(rings.length - 1, true);
}
// more rings between the given ones (every `step` metres), so that folds and windings have room to show;
// centres, radii and bone weights are blended between the neighbours
function densify(rings, step) {
  const out = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], c = rings[i + 1], n = Math.max(1, Math.round(a.c.distanceTo(c.c) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, w = {};
      for (const [bn, wt] of a.w) w[bn] = (w[bn] || 0) + wt * (1 - t);
      for (const [bn, wt] of c.w) w[bn] = (w[bn] || 0) + wt * t;
      out.push({ ...a, c: a.c.clone().lerp(c.c, t), rx: a.rx + (c.rx - a.rx) * t, rz: a.rz + (c.rz - a.rz) * t, w: Object.entries(w).map(([bn, wt]) => [+bn, wt]) });
    }
  }
  out.push(rings[rings.length - 1]);
  return out;
}
// creases in cloth: a few soft ridges round a joint, strongest on the side the limb bends towards
const folds = (y0, y1, side, amp, seed) => (th, i, p) => {
  const band = sstep(y0, (y0 + y1) / 2, p.y) * (1 - sstep((y0 + y1) / 2, y1, p.y));
  const facing = 0.5 + 0.5 * Math.cos(th - side);
  return 1 + amp * band * (0.4 + 0.6 * facing) * Math.sin(th * 3 + p.y * 140 + seed) * Math.sin(p.y * 95 + th + seed * 2);
};
// an ellipsoid (or part of one) on a bone, with an optional shaping function and morphs
function blob(M, ctr, rx, ry, rz, { w, col, mat = 0, segU = 16, segV = 10, v0 = 0, v1 = 1, shape = null, morph = null }) {
  const rows = [];
  for (let j = 0; j <= segV; j++) {
    const v = v0 + (v1 - v0) * (j / segV), ph = v * Math.PI;
    const row = [];
    for (let i = 0; i <= segU; i++) {
      const th = (i / segU) * Math.PI * 2;
      let p = V(Math.sin(ph) * Math.sin(th) * rx, Math.cos(ph) * ry, -Math.sin(ph) * Math.cos(th) * rz);
      if (shape) p = shape(p);
      const wp = p.clone().add(ctr);
      row.push(M.vert(wp, typeof col === 'function' ? col(p) : col, typeof w === 'function' ? w(wp) : w, (i / segU) * Math.PI * (rx + rz), v * Math.PI * ry, morph ? morph(p) : null));
    }
    rows.push(row);
  }
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
    const a = rows[j][i], c = rows[j][i + 1], d = rows[j + 1][i], e = rows[j + 1][i + 1];
    M.tri(mat, a, c, d); M.tri(mat, c, e, d);
  }
}
// a box, flat-shaded (each face its own corners); q: its orientation (box axes x, y, z → world)
const box = (M, ctr, sx, sy, sz, col, w, mat = MAT.leather, q = null) => {
  const h = [sx / 2, sy / 2, sz / 2];
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, idx = [];
    const nn = [0, 0, 0]; nn[ax] = sg;
    const n = V(...nn); if (q) n.applyQuaternion(q);
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = [0, 0, 0]; p[ax] = sg * h[ax]; p[u] = a * h[u]; p[v] = c * h[v];
      const pp = V(...p); if (q) pp.applyQuaternion(q);
      idx.push(M.vert(pp.add(ctr), col, w, (a + 1) * h[u], (c + 1) * h[v]));
    }
    M.triOut(mat, idx[0], idx[1], idx[2], n); M.triOut(mat, idx[0], idx[2], idx[3], n);
  }
};
// a button or stud: a low dome at p facing n
const stud = (M, p, n, r, h, col, w, mat = MAT.brass) => {
  const nn = n.clone().normalize();
  tube(M, [0, 0.55, 1].map((t) => ({ c: p.clone().addScaledVector(nn, h * Math.sin(t * Math.PI / 2) - 0.002), rx: r * Math.cos(t * Math.PI / 2 * 0.85), rz: r * Math.cos(t * Math.PI / 2 * 0.85), w, col })),
    { segs: 7, mat, cap1: true });
};
// a strap lying on the body: path [{ p, n }] (n the body's outward normal there); a flat band `width`
// across and `thick` deep. col: a colour, or (distance along) => colour. w: (point) => bone weights.
function ribbon(M, path, { width, thick = 0.003, col, w, mat = MAT.leather, closed = false }) {
  const rows = [], N = path.length, P = closed ? path.concat([path[0]]) : path;
  let acc = 0;
  P.forEach((q, i) => {
    const a = P[i === 0 ? (closed ? N - 1 : 0) : i - 1].p, c = P[i === P.length - 1 ? (closed ? 1 : i) : i + 1].p;
    const t = c.clone().sub(a).normalize();
    const bn = t.clone().cross(q.n).normalize(), n = bn.clone().cross(t).normalize();
    if (i) acc += q.p.distanceTo(P[i - 1].p);
    const ww = w(q.p), cc = typeof col === 'function' ? col(acc) : col;
    const L = q.p.clone().addScaledVector(bn, width / 2), R = q.p.clone().addScaledVector(bn, -width / 2);
    rows.push({ n, bn, v: [M.vert(L, cc, ww, 0, acc), M.vert(L.clone().addScaledVector(n, thick), cc, ww, thick, acc), M.vert(R.clone().addScaledVector(n, thick), cc, ww, thick + width, acc), M.vert(R, cc, ww, 2 * thick + width, acc)] });
  });
  for (let i = 0; i < rows.length - 1; i++) {
    const A = rows[i], B = rows[i + 1];
    [A.bn, A.n, A.bn.clone().negate()].forEach((nrm, k) => { M.triOut(mat, A.v[k], A.v[k + 1], B.v[k + 1], nrm); M.triOut(mat, A.v[k], B.v[k + 1], B.v[k], nrm); });
  }
  return rows;
}
// the frame of a strap at a point along it (for things hung on it): [position, quaternion (x across, y along, z out)]
const frameAt = (path, i) => {
  const q = path[i], a = path[Math.max(0, i - 1)].p, c = path[Math.min(path.length - 1, i + 1)].p;
  const t = c.clone().sub(a).normalize(), bn = t.clone().cross(q.n).normalize(), n = bn.clone().cross(t);
  return [q.p.clone(), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(bn, t, n))];
};

// ---------------- the man ----------------
// opts: { dress: 'tunic' | 'shirt', hat: 'helmet' | 'cap', chevrons, moustache, skin: 0…1, build: 0…1, hair,
//   stubble, tilt and roll (how he wears his helmet), gas: 'hip' | 'chest', officer, bandolier, bottle,
//   mounted (default true: breeches and mounted puttees; false: trousers and infantry puttees), simplified
//   (the 1914 pattern tunic), lanyard, gc (good-conduct chevrons), wound (wound stripes), spurs,
//   kneel: 'L' | 'R' (the knee he kneels on, muddied) }
export function soldierGeometry(opts = {}) {
  const M = new Mesher();
  const FR = NATION.id === 'french';
  const dress = opts.dress || 'tunic', shirt = dress === 'shirt', officer = !!opts.officer;
  const st = opts.skin ?? 0.5;
  // weathered: men who had lived outdoors for months, browner than pink, and darker still in the sun of Palestine
  const skin = C(0.3 + st * 0.09, 0.185 + st * 0.05, 0.11 + st * 0.03).multiplyScalar(MAP.dry ? 0.82 : 1);
  // linear colours: khaki serge (the officer's of a finer cloth, a shade greener); the grey-back flannel
  // shirt; brown leather darkened with dubbin; brass; webbing and canvas
  // (in dry, hot country, the dry hills map: khaki drill, much paler than serge, and its shirt for the grey-back)
  const DRILL = !!MAP.dry;
  const khaki = DRILL ? C(0.27, 0.21, 0.12) : officer ? C(0.14, 0.115, 0.062) : C(0.15, 0.115, 0.058), khakiDk = khaki.clone().multiplyScalar(0.72), khakiTrous = DRILL ? C(0.25, 0.195, 0.11) : C(0.14, 0.11, 0.06);
  let flannel = DRILL ? C(0.28, 0.225, 0.135) : C(0.15, 0.14, 0.108), braceC = C(0.3, 0.26, 0.17), leather = C(0.1, 0.05, 0.022), bootC = C(0.05, 0.03, 0.018), soleC = C(0.022, 0.015, 0.01);
  const brass = C(0.62, 0.43, 0.15), puttee = C(0.13, 0.1, 0.055), putteeLine = C(0.085, 0.065, 0.035), horn = C(0.17, 0.13, 0.085);
  const canvas = C(0.17, 0.14, 0.085), canvasDk = C(0.12, 0.1, 0.06), offShirt = C(0.3, 0.25, 0.15), tieC = C(0.075, 0.06, 0.03), brown = C(0.15, 0.065, 0.026);
  const hair = C(0.03, 0.021, 0.014).lerp(C(0.17, 0.1, 0.045), Math.pow(opts.hair ?? 0.5, 1.6)), lips = skin.clone().multiply(C(0.86, 0.6, 0.58));
  // breeches and mounted puttees for the men (the officer has his own breeches and boots); the 1902 or the
  // 1914 pattern tunic; worsted chevrons; the white cotton lanyard (soiled); spur steel
  let MOUNTED = !officer && opts.mounted !== false, OLD = !opts.simplified;
  let lace = C(0.4, 0.36, 0.26);
  const lanyardC = C(0.5, 0.48, 0.41), steelC = C(0.3, 0.3, 0.31);
  // French: horizon-blue cloth (the officer's a finer cloth, a shade bluer), the gunners' culotte and
  // puttees of the same; the linen bourgeron, unbleached; brown ("fauve") leather; the regulation shirt;
  // buttons of dull metal; gold for rank (docs/uniform-notes-french.md: the shades are ASSUMED, matched by eye
  // to surviving cloth, which has faded)
  const BOURG = FR && dress === 'bourgeron';
  const gold = C(0.5, 0.33, 0.07), goldLace = C(0.62, 0.45, 0.13), scarlet = C(0.42, 0.03, 0.02);
  if (FR) {
    const hb = officer ? C(0.17, 0.225, 0.3) : C(0.19, 0.23, 0.28);
    khaki.copy(BOURG ? C(0.38, 0.345, 0.26) : hb); khakiDk.copy(khaki).multiplyScalar(0.72); khakiTrous.copy(C(0.18, 0.22, 0.27));
    flannel.copy(C(0.36, 0.37, 0.36)); leather.copy(C(0.2, 0.1, 0.04)); puttee.copy(C(0.17, 0.205, 0.25)); putteeLine.copy(puttee).multiplyScalar(0.62);
    brass.copy(C(0.3, 0.3, 0.29)); offShirt.copy(C(0.3, 0.33, 0.37)); tieC.copy(C(0.25, 0.33, 0.45)); braceC.copy(C(0.32, 0.3, 0.25));
    lace = C(0.12, 0.15, 0.22);   // dark-blue wool: the men's service chevrons
    MOUNTED = false;               // the gunners on foot: culotte and puttees (the chef de pièce: leather leggings)
  }
  const girth = 1 + ((opts.build ?? 0.5) - 0.5) * 0.12;
  const W1 = (bn) => [[b[bn], 1]];
  const W2 = (a, c, k) => [[b[a], 1 - k], [b[c], k]];
  const top = shirt ? flannel : khaki;
  // The top of the shoulder follows the collarbone (which lifts as the arm goes up), blending into the
  // chest towards the neck and into the arm at the shoulder's point. base: the weights it would otherwise
  // have (the chest's, or the torso's at that height).
  const shoulderW = (p, base) => {
    const ax = Math.abs(p.x), R = p.x > 0 ? 'R' : 'L';
    const c = sstep(0.07, 0.15, ax) * sstep(1.3, 1.4, p.y) * (1 - sstep(1.47, 1.52, p.y)) * 0.75;
    const a = sstep(0.15, 0.235, ax) * sstep(1.33, 1.42, p.y) * 0.55;
    if (c <= 0 && a <= 0) return base;
    const keep = Math.max(0, 1 - c - a);
    const out = base.map(([bn, wt]) => [bn, wt * keep]);
    if (c > 0) out.push([b['clav' + R], c]);
    if (a > 0) out.push([b['sh' + R], a]);
    return out;
  };
  // The skirt of the tunic (and the seat of the trousers) is drawn up by the thigh in front of it as he
  // kneels or steps up, rather than the thigh passing through it: its lower part follows each thigh part way.
  const skirtW = (p, base) => {
    const k = sstep(0.97, 0.8, p.y) * sstep(0.015, 0.06, Math.abs(p.x)) * (p.z < 0 ? 0.6 : 0.3);
    if (k <= 0) return base;
    return [...base.map(([bn, wt]) => [bn, wt * (1 - k)]), [b[p.x > 0 ? 'thighR' : 'thighL'], k]];
  };

  // ---- the torso, and its surface (for laying pockets, belts and straps on it) ----
  // rows: [height, half-breadth, half-depth, bone, bone, blend]. The shirt is tucked into the trousers.
  const TR = shirt
    ? [[1.0, 0.145, 0.098, 'hips', 'spine', 0.3], [1.06, 0.15, 0.103, 'hips', 'spine', 0.5], [1.11, 0.163, 0.112, 'spine', 'chest', 0.2],
      [1.2, 0.166, 0.116, 'spine', 'chest', 0.6], [1.3, 0.175, 0.12, 'chest', 'chest', 0], [1.38, 0.172, 0.112, 'chest', 'chest', 0], [1.43, 0.13, 0.09, 'chest', 'neck', 0.15], [1.475, 0.078, 0.066, 'chest', 'neck', 0.5]]
    : [[0.8, 0.186, 0.138, 'hips', 'hips', 0], [0.88, 0.178, 0.125, 'hips', 'hips', 0], [0.97, 0.162, 0.112, 'hips', 'spine', 0.2], [1.04, 0.158, 0.108, 'hips', 'spine', 0.55],
      [1.12, 0.162, 0.112, 'spine', 'chest', 0.2], [1.22, 0.172, 0.12, 'spine', 'chest', 0.65], [1.31, 0.18, 0.125, 'chest', 'chest', 0], [1.38, 0.176, 0.116, 'chest', 'chest', 0], [1.43, 0.135, 0.094, 'chest', 'neck', 0.15], [1.47, 0.082, 0.07, 'chest', 'neck', 0.5]];
  // the section is squarer across the chest and shoulders than at the waist; the back flatter than an ellipse
  const nOf = (y) => (y > 1.4 ? 2.1 : y > 1.15 ? 2.7 : y > 0.95 ? 2.4 : 2.2);
  const czOf = (y) => (y > 1.2 ? -0.008 : 0);
  const rowsAt = (y) => {
    let i = 0;
    while (i < TR.length - 2 && y > TR[i + 1][0]) i++;
    const a = TR[i], c = TR[i + 1];
    return [a, c, THREE.MathUtils.clamp((y - a[0]) / (c[0] - a[0]), 0, 1)];
  };
  // phi: round the body from the front (0) by the right side (π/2) to the back (π)
  const ringP = (row, phi) => {
    const ex = 2 / nOf(row[0]), s = Math.sin(phi), c = Math.cos(phi);
    return V(Math.sign(s) * Math.pow(Math.abs(s), ex) * row[1] * girth, row[0], czOf(row[0]) - Math.sign(c) * Math.pow(Math.abs(c), ex) * row[2] * girth);
  };
  const onTorso = (phi, y) => { const [a, c, t] = rowsAt(y); return ringP(a, phi).lerp(ringP(c, phi), t).setY(y); };
  const torsoN = (phi, y) => {
    const e = 0.01, dp = onTorso(phi + e, y).sub(onTorso(phi - e, y)), dy = onTorso(phi, y + e).sub(onTorso(phi, y - e));
    return dy.cross(dp).normalize();
  };
  const phiOfX = (x, y, back) => {
    const [a, c, t] = rowsAt(y), row = t < 0.5 ? a : c, n = nOf(row[0]);
    const s = Math.asin(Math.pow(THREE.MathUtils.clamp(Math.abs(x) / (row[1] * girth), 0, 0.999), n / 2)) * Math.sign(x);
    return back ? Math.sign(x) * Math.PI - s : s;
  };
  const surf = (x, y, back = false) => { const ph = phiOfX(x, y, back); return { p: onTorso(ph, y), n: torsoN(ph, y) }; };
  const torsoW = (y) => {
    const [a, c, t] = rowsAt(y), w = {};
    for (const [bn, wt] of W2(a[3], a[4], a[5])) w[bn] = (w[bn] || 0) + wt * (1 - t);
    for (const [bn, wt] of W2(c[3], c[4], c[5])) w[bn] = (w[bn] || 0) + wt * t;
    return Object.entries(w).map(([bn, wt]) => [+bn, wt]);
  };
  // the shoulders: an ellipsoid over the top of each arm, sloping down and out; the collar; the trousers'
  // waist under a tucked-in shirt. Straps are laid over these (pushed out across `axis`, the long one).
  const SH = [1, -1].map((s) => ({ s, c: V(s * 0.158, 1.4, 0.004), r: V(0.082 * girth, 0.052, 0.064 * girth), q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * 0.3), axis: 'x' }));
  const hulls = [...SH, { c: V(0, 1.47, -0.006), r: V(0.084, 0.05, 0.078), q: new THREE.Quaternion(), axis: 'y' }];
  if (shirt) hulls.push({ c: V(0, 0.96, 0), r: V(0.168, 0.15, 0.118), q: new THREE.Quaternion(), axis: 'y' });
  const inside = (h, p) => { const l = p.clone().sub(h.c).applyQuaternion(h.q.clone().invert()); return Math.hypot(l.x / h.r.x, l.y / h.r.y, l.z / h.r.z) < 1; };
  const pushOut = (s) => {
    for (const h of hulls) {
      const l = s.p.clone().sub(h.c).applyQuaternion(h.q.clone().invert());
      const k = Math.hypot(l.x / h.r.x, l.y / h.r.y, l.z / h.r.z);
      if (k >= 1) continue;
      const d = l.clone(); d[h.axis] = 0;
      if (d.lengthSq() < 1e-8) d.copy(l);
      d.normalize();
      // l + t·d on the surface
      const A = (d.x / h.r.x) ** 2 + (d.y / h.r.y) ** 2 + (d.z / h.r.z) ** 2, B = 2 * (l.x * d.x / h.r.x ** 2 + l.y * d.y / h.r.y ** 2 + l.z * d.z / h.r.z ** 2), Cc = k * k - 1;
      const t = (-B + Math.sqrt(B * B - 4 * A * Cc)) / (2 * A);
      l.addScaledVector(d, t);
      s = { p: l.clone().applyQuaternion(h.q).add(h.c), n: V(l.x / h.r.x ** 2, l.y / h.r.y ** 2, l.z / h.r.z ** 2).applyQuaternion(h.q).normalize() };
    }
    return s;
  };
  // the nearest point on the clothed body
  const snap = (p) => {
    let s = { p: p.clone(), n: V(0, 0, -1) };
    if (!hulls.some((h) => inside(h, p)) && p.y >= TR[0][0] && p.y <= TR[TR.length - 1][0]) {
      const [a, c, t] = rowsAt(p.y);
      const proj = (row) => {
        const n = nOf(row[0]), u = p.x / (row[1] * girth), v = (p.z - czOf(row[0])) / (row[2] * girth);
        const k = Math.pow(Math.abs(u) ** n + Math.abs(v) ** n, 1 / n) || 1;
        return Math.atan2(Math.sign(u) * Math.abs(u / k) ** (n / 2), -Math.sign(v) * Math.abs(v / k) ** (n / 2));
      };
      const pa = proj(a);
      let d = proj(c) - pa;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      const phi = pa + d * t;
      s = { p: onTorso(phi, p.y), n: torsoN(phi, p.y) };
    }
    return pushOut(s);
  };
  // bone weights for a point on the clothed body
  const bodyW = (p) => {
    const ax = Math.abs(p.x), R = p.x > 0 ? 'R' : 'L';
    if (p.y > 1.455 && ax < 0.09) return W2('chest', 'neck', 0.35);
    const base = p.y < TR[0][0] ? W1('hips') : torsoW(Math.min(p.y, TR[TR.length - 1][0]));
    return skirtW(p, shoulderW(p, base));
  };
  // the course of a strap: control points (a Vector3 to be laid on the body, or { p, n } held where it is),
  // smoothed, and laid `off` proud of the clothing
  const course = (ctrl, off, closed = false) => {
    const pts = ctrl.map((c) => (c.isVector3 ? c : c.p)), N = pts.length;
    const curve = new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
    const n = Math.max(8, Math.round(curve.getLength() / 0.018)), out = [];
    for (let i = 0; i <= (closed ? n - 1 : n); i++) {
      const t = i / n, f = t * (closed ? N : N - 1), j = Math.floor(f) % N, j2 = (j + 1) % N, k = f - Math.floor(f);
      const held = (c) => (c.isVector3 ? 0 : 1), fw = held(ctrl[j]) * (1 - k) + held(ctrl[Math.min(j2, N - 1)]) * k;
      const p = curve.getPoint(t);
      let s = fw < 1 ? snap(p) : { p, n: V(0, 0, -1) };
      if (fw > 0) {
        const hn = (ctrl[j].n || ctrl[Math.min(j2, N - 1)].n || V(0, 0, -1)).clone();
        s = { p: s.p.lerp(p, fw), n: s.n.lerp(hn, fw).normalize() };
      }
      out.push({ p: s.p.addScaledVector(s.n, off), n: s.n });
    }
    return out;
  };
  // a piece of cloth on the torso (a pocket, its flap, a lapel): P(u, v) → [x, y] over u, v in 0…1,
  // standing `off` proud of the tunic, its edges turned down to it
  const patch = (P, { off, col, mat = MAT.serge, nu = 6, nv = 4, back = false, edge = null, push = false }) => {
    const top = [], base = [], at = [], ctr = V(0, 0, 0);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [x, y] = P(i / nu, j / nv), s = push ? pushOut(surf(x, y, back)) : surf(x, y, back), w = skirtW(s.p, shoulderW(s.p, torsoW(y))), c = typeof col === 'function' ? col(i / nu, j / nv) : col;
      const pt = s.p.clone().addScaledVector(s.n, off);
      top.push(M.vert(pt, c, w, x, y));
      at.push({ n: s.n, p: pt, base: s.p.clone().addScaledVector(s.n, off * 0.15), c: edge || c, w, x, y }); ctr.add(pt);
    }
    ctr.divideScalar(at.length);
    const id = (i, j) => j * (nu + 1) + i;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const n = at[id(i, j)].n;
      M.triOut(mat, top[id(i, j)], top[id(i + 1, j)], top[id(i + 1, j + 1)], n); M.triOut(mat, top[id(i, j)], top[id(i + 1, j + 1)], top[id(i, j + 1)], n);
    }
    const rim = [];
    for (let i = 0; i < nu; i++) rim.push(id(i, 0));
    for (let j = 0; j < nv; j++) rim.push(id(nu, j));
    for (let i = nu; i > 0; i--) rim.push(id(i, nv));
    for (let j = nv; j > 0; j--) rim.push(id(0, j));
    for (const k of rim) { const q = at[k]; base[k] = M.vert(q.base, q.c, q.w, q.x, q.y + off); }
    rim.forEach((a, k) => {
      const c = rim[(k + 1) % rim.length], out = at[a].p.clone().add(at[c].p).multiplyScalar(0.5).sub(ctr);
      M.triOut(mat, top[a], top[c], base[c], out); M.triOut(mat, top[a], base[c], base[a], out);
    });
  };

  const torsoCol = (th, i, p) => {
    const front = p.z < -0.04, ax = Math.abs(p.x), y = p.y;
    if (shirt) {
      // the front opening down to the chest, its placket a darker double thickness
      if (front && y > 1.28 && ax < 0.016) return flannel.clone().multiplyScalar(ax < 0.003 ? 0.6 : 0.88);
      return flannel;
    }
    if (officer && front && y > 1.27) {
      // the open collar: the shirt and tie in the V between the lapels
      const xe = (y - 1.27) * 0.45;
      if (ax < 0.008 + (y - 1.27) * 0.03 && y < 1.425) return tieC;
      if (ax < xe) return offShirt;
    }
    if (front && ax < 0.004) return khakiDk;   // the front opening
    if (y < 0.812) return khaki.clone().multiplyScalar(0.8);   // the hem, turned up
    return khaki;
  };
  // the cloth gathers a little under the belt (and the shirt bags over the waistband)
  const gather = (y0, y1, amp, seed) => (th, i, p) => 1 + amp * sstep(y0, (y0 + y1) / 2, p.y) * (1 - sstep((y0 + y1) / 2, y1, p.y)) * Math.sin(th * 9 + seed) * (0.6 + 0.4 * Math.sin(th * 4 + seed * 2));
  const torsoDisp = shirt ? gather(1.04, 1.22, 0.035, 1.3) : gather(0.95, 1.12, 0.022, 0.4);
  const torsoRings = TR.map(([y, rx, rz, a, c, k]) => ({ c: V(0, y, czOf(y)), rx: rx * girth, rz: rz * girth, w: W2(a, c, k), col: torsoCol, n: nOf(y), disp: torsoDisp }));
  tube(M, densify(torsoRings, 0.03).map((r) => { const base = r.w; return { ...r, w: (th, i, p) => skirtW(p, shoulderW(p, base)) }; }), { segs: 30, cap0: !shirt });
  // the shoulders
  for (const h of SH) {
    blob(M, h.c, h.r.x, h.r.y, h.r.z, { w: (wp) => {
      const ax = Math.abs(wp.x), R = h.s > 0 ? 'R' : 'L', a = 0.1 + 0.75 * sstep(0.12, 0.24, ax), c = (1 - a) * (0.35 + 0.5 * sstep(0.05, 0.14, ax));
      return [[b['sh' + R], a], [b['clav' + R], c], [b.chest, 1 - a - c]];
    },
      col: top, segU: 22, segV: 11, shape: (p) => p.applyQuaternion(h.q) });
  }
  // the neck
  tube(M, [{ c: V(0, 1.43, -0.004), rx: 0.073, rz: 0.066, w: W2('chest', 'neck', 0.4), col: skin }, { c: V(0, 1.5, -0.002), rx: 0.066, rz: 0.062, w: W1('neck'), col: skin },
    { c: V(0, 1.575, 0.008), rx: 0.06, rz: 0.058, w: W2('neck', 'head', 0.8), col: skin }], { segs: 14, mat: MAT.skin });

  if (!shirt) {
    // ---- the service dress tunic (1902 pattern) ----
    // collar: the stand, and its fall turned down over it, hooked at the throat (the officer's open, over
    // his shirt collar and tie)
    if (officer) {
      tube(M, [{ c: V(0, 1.43, -0.002), rx: 0.092, rz: 0.086, w: W2('chest', 'neck', 0.4), col: (th, i, p) => (p.z < -0.05 ? offShirt : khaki) },
        { c: V(0, 1.475, -0.005), rx: 0.072, rz: 0.068, w: W2('chest', 'neck', 0.7), col: (th, i, p) => (p.z < -0.05 ? offShirt : khakiDk) }], { segs: 20 });
      blob(M, V(0, 1.427, -0.099), 0.011, 0.012, 0.007, { w: W2('chest', 'neck', 0.3), col: tieC, segU: 8, segV: 5 });   // the knot of the tie
      // lapels either side of the V
      for (const s of [-1, 1]) {
        patch((u, v) => { const y = 1.27 + v * 0.155; return [s * ((y - 1.27) * 0.45 + u * (0.012 + v * 0.045)), y]; },
          { off: 0.004, col: (u) => (u < 0.2 ? khakiDk : khaki), nu: 3, nv: 6 });
        // (French: the artillery's scarlet patches on the collar)
        if (FR) patch((u, v) => { const y = 1.37 + v * 0.045; return [s * ((y - 1.27) * 0.45 + 0.008 + u * 0.03), y]; }, { off: 0.0065, col: scarlet, nu: 2, nv: 2 });
      }
    } else {
      tube(M, [{ c: V(0, 1.425, -0.006), rx: 0.074, rz: 0.07, w: W2('chest', 'neck', 0.5), col: khakiDk }, { c: V(0, 1.494, -0.006), rx: 0.066, rz: 0.063, w: W1('neck'), col: khakiDk }], { segs: 16 });
      tube(M, [{ c: V(0, 1.457, -0.006), rx: 0.081, rz: 0.077, w: W2('chest', 'neck', 0.55), col: (th, i, p) => (p.z < -0.07 && Math.abs(p.x) < 0.01 ? khakiDk.clone().multiplyScalar(0.6) : khaki) },
        { c: V(0, 1.498, -0.006), rx: 0.069, rz: 0.066, w: W2('chest', 'neck', 0.8), col: (th, i, p) => (p.z < -0.06 && Math.abs(p.x) < 0.008 ? khakiDk : khaki) }], { segs: 20 });
      // collar badges: the Royal Artillery's grenade, in brass: the bomb, and its flames above
      // (French: the collar patch of the vareuse, horizon blue, with the regiment's number in scarlet; the
      // bourgeron has none)
      if (FR && !BOURG) for (const s of [-1, 1]) {
        const n = V(s * 0.6, 0.1, -0.8).normalize(), up = V(0, 1, 0).addScaledVector(n, -n.y).normalize(), w = W2('chest', 'neck', 0.6);
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(n).normalize(), up, n));
        const c0 = V(s * 0.05, 1.472, -0.068).addScaledVector(n, 0.0015);
        box(M, c0, 0.034, 0.03, 0.002, khaki.clone().multiplyScalar(1.08), w, MAT.serge, q);
        box(M, c0.clone().addScaledVector(n, 0.0014), 0.011, 0.015, 0.0012, scarlet, w, MAT.serge, q);
      }
      if (!FR) for (const s of [-1, 1]) {
        const n = V(s * 0.6, 0.1, -0.8).normalize(), up = V(0, 1, 0).addScaledVector(n, -n.y).normalize(), w = W2('chest', 'neck', 0.6);
        const c0 = V(s * 0.052, 1.474, -0.068).addScaledVector(n, 0.0015).addScaledVector(up, -0.004);
        blob(M, c0, 0.0052, 0.0052, 0.0045, { w, col: brass, mat: MAT.brass, segU: 10, segV: 6 });
        tube(M, [[0.003, 0.0048], [0.0065, 0.0042], [0.0095, 0.0022], [0.0115, 0.0006]].map(([d, r]) => ({ c: c0.clone().addScaledVector(up, d), rx: r, rz: r * 0.55, w, col: brass })), { segs: 7, mat: MAT.brass, cap1: true });
      }
    }
    // brass buttons down the front (four below the officer's V)
    for (const y of officer ? [1.095, 1.15, 1.205, 1.262] : [1.1, 1.18, 1.26, 1.34, 1.415]) {
      const s = surf(0, y);
      stud(M, s.p.addScaledVector(s.n, 0.002), s.n, 0.0105, 0.0045, brass, torsoW(y));
    }
    // pockets: on the breast, box-pleated, with pointed flaps; on the skirt, larger, the flaps plain
    for (const s of [-1, 1]) {
      const x = (v) => s * v;
      if (FR && !officer) {
        // the vareuse of 1915: its pockets inside, a flap without a button over each at the hip (the
        // bourgeron: plain); a cloth shoulder strap
        if (!BOURG) patch((u, v) => { const y0 = 0.958 - 0.008 * (1 - Math.abs(2 * u - 1)); return [x(0.052 + u * 0.101), y0 + v * (0.994 - y0)]; }, { off: 0.0045, col: khaki, edge: khakiDk, nu: 6, nv: 2 });
        const sh = course([V(x(0.085), 1.44, 0.004), V(x(0.14), 1.43, 0.004), V(x(0.205), 1.405, 0.004)], 0.001);
        if (!BOURG) ribbon(M, sh, { width: 0.04, thick: 0.004, col: khaki, w: bodyW, mat: MAT.serge });
        continue;
      }
      patch((u, v) => [x(0.046 + u * 0.082), 1.218 + v * 0.1], { off: 0.004, col: (u) => (OLD && Math.abs(u - 0.5) > 0.06 && Math.abs(u - 0.5) < 0.1 ? khakiDk : khaki), edge: khakiDk, nu: 8, nv: 3 });
      // the rifle patches (1902 pattern): the cloth doubled over the front of the shoulder, stitched round
      if (OLD && !officer) {
        const hb = (y) => { const [a, c, t] = rowsAt(y); return (a[1] + (c[1] - a[1]) * t) * girth; };
        patch((u, v) => { const y = 1.352 + v * 0.072 + (1 - u) * 0.01 * (1 - v); return [x(Math.min(0.074 + u * 0.105, 0.9 * hb(y))), y]; },
          { off: 0.0028, col: (u, v) => khaki.clone().multiplyScalar(u < 0.12 || u > 0.9 || v < 0.2 ? 0.9 : 1.04), edge: khakiDk, nu: 7, nv: 4, push: true });
      }
      patch((u, v) => { const y0 = 1.3 - 0.012 * (1 - Math.abs(2 * u - 1)); return [x(0.043 + u * 0.088), y0 + v * (1.346 - y0)]; }, { off: 0.0075, col: khaki, edge: khakiDk, nu: 8, nv: 2 });
      let f = surf(x(0.087), 1.296);
      stud(M, f.p.addScaledVector(f.n, 0.0075), f.n, 0.0085, 0.004, brass, torsoW(1.296));
      patch((u, v) => [x(0.055 + u * 0.095), 0.852 + v * 0.12], { off: 0.004, col: khaki, nu: 6, nv: 3 });
      patch((u, v) => { const y0 = 0.958 - 0.008 * (1 - Math.abs(2 * u - 1)); return [x(0.052 + u * 0.101), y0 + v * (0.994 - y0)]; }, { off: 0.0075, col: khaki, edge: khakiDk, nu: 6, nv: 2 });
      f = surf(x(0.1025), 0.955);
      stud(M, f.p.addScaledVector(f.n, 0.0075), f.n, 0.0085, 0.004, brass, skirtW(f.p, torsoW(0.955)));
      // shoulder straps, buttoned by the collar, with the brass title "R.F.A." across the end
      const sh = course([V(x(0.085), 1.44, 0.004), V(x(0.14), 1.43, 0.004), V(x(0.205), 1.405, 0.004)], 0.001);
      ribbon(M, sh, { width: 0.042, thick: 0.004, col: khaki, w: bodyW, mat: MAT.serge });
      const [bp, bq] = frameAt(sh, 2), bn = V(0, 0, 1).applyQuaternion(bq);
      stud(M, bp.addScaledVector(bn, 0.004), bn, 0.0075, 0.0035, brass, bodyW(bp));
      const [tp, tq] = frameAt(sh, sh.length - 4), tn = V(0, 0, 1).applyQuaternion(tq);
      if (!FR) box(M, tp.addScaledVector(tn, 0.006), 0.034, 0.008, 0.003, brass, bodyW(tp), MAT.brass, tq);
    }
    if (!officer) {
      // the leather waist belt and its buckle
      const belt = course(Array.from({ length: 18 }, (_, i) => onTorso((i / 18) * Math.PI * 2, 1.04).multiplyScalar(1.02).setY(1.04)), 0.0015, true);
      ribbon(M, belt, { width: 0.048, thick: 0.004, col: leather, w: bodyW, closed: true });
      const f = surf(0, 1.04), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), f.n), c = f.p.addScaledVector(f.n, 0.008), bw = torsoW(1.04);
      for (const [dx, dy, sx, sy] of [[0, 0.021, 0.056, 0.007], [0, -0.021, 0.056, 0.007], [0.025, 0, 0.007, 0.042], [-0.025, 0, 0.007, 0.042], [0, 0, 0.004, 0.036]])
        box(M, c.clone().add(V(dx, dy, 0).applyQuaternion(q)), sx, sy, 0.005, brass, bw, MAT.brass, q);
    }
  } else {
    // ---- shirt sleeves: the grey-back flannel shirt tucked into the trousers, and braces ----
    tube(M, [[0.82, 0.166, 0.094, 'hips', 'hips', 0], [0.88, 0.172, 0.114, 'hips', 'hips', 0], [0.95, 0.166, 0.117, 'hips', 'hips', 0], [1.02, 0.161, 0.111, 'hips', 'spine', 0.3], [1.07, 0.158, 0.108, 'hips', 'spine', 0.5]]
      .map(([y, rx, rz, a, c, k]) => { const base = W2(a, c, k); return { c: V(0, y, 0), rx: rx * girth, rz: rz * girth, w: (th, i, p) => skirtW(p, base), col: y > 1.05 ? khakiTrous.clone().multiplyScalar(0.85) : khakiTrous, n: 2.3 }; }), { segs: 30, cap0: true });
    // the neckband, open at the throat, and horn buttons down the placket
    tube(M, [{ c: V(0, 1.43, -0.005), rx: 0.072, rz: 0.068, w: W2('chest', 'neck', 0.45), col: flannel }, { c: V(0, 1.468, -0.005), rx: 0.068, rz: 0.064, w: W2('chest', 'neck', 0.7), col: (th, i, p) => (p.z < -0.05 && Math.abs(p.x) < 0.012 ? flannel.clone().multiplyScalar(0.5) : flannel.clone().multiplyScalar(0.92)) }], { segs: 16 });
    for (const y of [1.31, 1.36, 1.41]) { const s = surf(0.006, y); stud(M, s.p.addScaledVector(s.n, 0.001), s.n, 0.0055, 0.0025, horn, torsoW(y), MAT.leather); }
    // braces: over each shoulder, crossed behind, buttoned to the waistband with leather ends
    for (const s of [-1, 1]) {
      const x = (v) => s * v;
      const br = course([V(x(0.085), 1.085, -0.2), V(x(0.09), 1.22, -0.2), V(x(0.1), 1.34, -0.2), V(x(0.12), 1.425, -0.03), V(x(0.115), 1.425, 0.035),
        V(x(0.07), 1.33, 0.2), V(0, 1.22, 0.2), V(x(-0.07), 1.12, 0.2), V(x(-0.08), 1.085, 0.2)], 0.0015 + (s > 0 ? 0.0025 : 0));
      ribbon(M, br, { width: 0.028, thick: 0.0025, col: braceC, w: bodyW, mat: MAT.canvas });
      for (const i of [0, br.length - 1]) {
        const [p, q] = frameAt(br, i), n = V(0, 0, 1).applyQuaternion(q), t = V(0, 1, 0).applyQuaternion(q);
        box(M, p.addScaledVector(n, 0.003).addScaledVector(t, i ? 0.012 : -0.012), 0.02, 0.04, 0.003, leather, bodyW(p), MAT.leather, q);
      }
    }
  }

  // ---- arms ----
  for (const s of [1, -1]) {
    const R = s > 0 ? 'R' : 'L', arm = 'arm' + R, fore = 'fore' + R, hand = 'hand' + R, fing = 'fing' + R;
    const x = (v) => s * v;
    const sleeve = (y) => (th, i, p) => {
      // the officer's rank on his cuffs: rows of braid
      // (a field officer, major and above, wears a third row)
      // (French: the galons, gold for the artillery, one ring of the sleeve each above the cuff: 2 a
      // lieutenant, 3 a capitaine, 4 a chef d'escadron, shown at most 3; the rings blend into one band)
      if (officer && FR) { if (y > 0.925 && y < 0.931 + (Math.min(3, opts.galons || 2) - 1) * 0.015) return gold; }
      else if (officer && ((y > 0.928 && y < 0.935) || (y > 0.942 && y < 0.949) || (opts.field && y > 0.956 && y < 0.963))) return C(0.24, 0.19, 0.1);
      return y < 0.92 && !shirt ? khakiDk : top;
    };
    const rings = [
      { c: V(x(0.192), 1.395, 0.005), rx: 0.05, rz: 0.056, w: [[b['sh' + R], 0.85], [b['clav' + R], 0.15]], col: sleeve(1.395) },
      { c: V(x(0.194), 1.35, 0.006), rx: 0.057, rz: 0.058, w: [[b['sh' + R], 0.55], [b[arm], 0.45]], col: sleeve(1.35) },
      { c: V(x(0.197), 1.25, 0.008), rx: 0.052, rz: 0.054, w: W1(arm), col: sleeve(1.25) },
    ];
    if (shirt) {
      // sleeves rolled up above the elbow, the forearms bare
      tube(M, rings.concat([
        { c: V(x(0.199), 1.205, 0.009), rx: 0.054, rz: 0.056, w: W2(arm, fore, 0.08), col: flannel },
        { c: V(x(0.2), 1.194, 0.009), rx: 0.061, rz: 0.063, w: W2(arm, fore, 0.12), col: flannel.clone().multiplyScalar(0.92) },
        { c: V(x(0.2), 1.174, 0.009), rx: 0.061, rz: 0.063, w: W2(arm, fore, 0.2), col: flannel.clone().multiplyScalar(0.92) },
        { c: V(x(0.201), 1.164, 0.009), rx: 0.05, rz: 0.052, w: W2(arm, fore, 0.25), col: flannel.clone().multiplyScalar(0.7) },
      ]), { segs: 20, cap0: true, cap1: true });
      tube(M, [
        { c: V(x(0.201), 1.172, 0.009), rx: 0.044, rz: 0.046, w: W2(arm, 'elb' + R, 0.55), col: skin },
        { c: V(x(0.205), 1.12, 0.01), rx: 0.042, rz: 0.045, w: W1('elb' + R), col: skin },
        { c: V(x(0.208), 1.05, 0.008), rx: 0.041, rz: 0.043, w: W2('elb' + R, fore, 0.75), col: skin },
        { c: V(x(0.212), 0.96, 0.004), rx: 0.034, rz: 0.035, w: W1(fore), col: skin },
        { c: V(x(0.215), 0.88, 0.0), rx: 0.027, rz: 0.03, w: W2(fore, hand, 0.35), col: skin },
      ], { segs: 12, mat: MAT.skin });
    } else {
      rings.push({ c: V(x(0.201), 1.18, 0.01), rx: 0.051, rz: 0.053, w: W2(arm, 'elb' + R, 0.45), col: sleeve(1.18) });
      rings.push({ c: V(x(0.203), 1.13, 0.01), rx: 0.05, rz: 0.052, w: W1('elb' + R), col: sleeve(1.13) });
      rings.push({ c: V(x(0.207), 1.06, 0.008), rx: 0.047, rz: 0.049, w: W2('elb' + R, fore, 0.7), col: sleeve(1.06) });
      rings.push({ c: V(x(0.212), 0.96, 0.004), rx: 0.042, rz: 0.043, w: W1(fore), col: sleeve(0.96) });
      rings.push({ c: V(x(0.213), 0.945, 0.003), rx: 0.0415, rz: 0.0425, w: W1(fore), col: sleeve(0.945) });
      rings.push({ c: V(x(0.214), 0.93, 0.002), rx: 0.041, rz: 0.042, w: W2(fore, hand, 0.1), col: sleeve(0.93) });
      rings.push({ c: V(x(0.214), 0.9, 0.002), rx: 0.04, rz: 0.04, w: W2(fore, hand, 0.15), col: khakiDk });
      rings.push({ c: V(x(0.214), 0.895, 0.002), rx: 0.028, rz: 0.03, w: W2(fore, hand, 0.3), col: khakiDk });
      const elbow = folds(1.03, 1.22, Math.PI / 2, 0.07, s * 3.1);
      tube(M, densify(rings.slice(0, -2), 0.02).map((r) => ({ ...r, disp: elbow })).concat(rings.slice(-2)), { segs: 20, cap0: true });
      tube(M, [{ c: V(x(0.214), 0.9, 0.002), rx: 0.028, rz: 0.03, w: W2(fore, hand, 0.3), col: skin }, { c: V(x(0.215), 0.875, 0), rx: 0.027, rz: 0.03, w: W2(fore, hand, 0.4), col: skin }], { segs: 10, mat: MAT.skin });
    }
    // the hand: the palm on the hand bone, four fingers on the finger bone (so they close together round a
    // grip), and a thumb. The palm's breadth runs front to back, as a hand hangs.
    const hx = x(0.215);
    tube(M, [
      { c: V(hx, 0.878, 0), rx: 0.025, rz: 0.03, w: W2(fore, hand, 0.45), col: skin },
      { c: V(hx, 0.85, -0.002), rx: 0.017, rz: 0.04, w: W1(hand), col: skin, n: 2.6 },
      { c: V(hx, 0.81, -0.003), rx: 0.016, rz: 0.044, w: W1(hand), col: skin, n: 2.8 },
      { c: V(hx, 0.783, -0.004), rx: 0.014, rz: 0.043, w: W2(hand, fing, 0.3), col: skin, n: 2.8 },
    ], { segs: 12, mat: MAT.skin, fwdHint: new THREE.Vector3(0, 0, -1) });
    // fingers: index at the front, little finger at the back
    [[-0.029, 0.072, 0.0085], [-0.0095, 0.08, 0.009], [0.0095, 0.075, 0.0085], [0.027, 0.06, 0.0075]].forEach(([dz, len, r]) => {
      const y0 = 0.79, ring = (t, rr, w) => ({ c: V(hx + x(0.001) * t * 4, y0 - len * t, -0.004 + dz), rx: rr, rz: rr * 1.05, w, col: skin });
      tube(M, [ring(0, r, W2(hand, fing, 0.5)), ring(0.3, r * 0.98, W1(fing)), ring(0.65, r * 0.92, W1(fing)), ring(1, r * 0.8, W1(fing))], { segs: 7, mat: MAT.skin, cap1: true });
    });
    // the thumb, from the front of the palm, angled forward and in
    tube(M, [
      { c: V(x(0.207), 0.855, -0.022), rx: 0.013, rz: 0.012, w: W1(hand), col: skin },
      { c: V(x(0.2), 0.825, -0.038), rx: 0.011, rz: 0.011, w: W1(hand), col: skin },
      { c: V(x(0.197), 0.798, -0.046), rx: 0.0095, rz: 0.0095, w: W1(hand), col: skin },
      { c: V(x(0.197), 0.78, -0.049), rx: 0.0078, rz: 0.0078, w: W1(hand), col: skin },
    ], { segs: 7, mat: MAT.skin, cap1: true });
  }

  // ---- on the sleeves: chevrons, badges, wound stripes ----
  if (!shirt && !officer) {
    // a point on the tunic's sleeve, `off` proud of it: s the side, y the height, a round from the outside of
    // the arm (0) towards the front (π/2); its outward normal; and the bone weights there (as the sleeve's rings)
    const SLV = [[1.395, 0.192, 0.005, 0.05, 0.056], [1.35, 0.194, 0.006, 0.057, 0.058], [1.25, 0.197, 0.008, 0.052, 0.054], [1.18, 0.201, 0.01, 0.051, 0.053],
      [1.13, 0.203, 0.01, 0.05, 0.052], [1.06, 0.207, 0.008, 0.047, 0.049], [0.96, 0.212, 0.004, 0.042, 0.043], [0.93, 0.214, 0.002, 0.041, 0.042]];
    const SLW = (R) => [[['sh' + R, 0.85], ['clav' + R, 0.15]], [['sh' + R, 0.55], ['arm' + R, 0.45]], [['arm' + R, 1]], [['arm' + R, 0.55], ['elb' + R, 0.45]],
      [['elb' + R, 1]], [['elb' + R, 0.3], ['fore' + R, 0.7]], [['fore' + R, 1]], [['fore' + R, 1]]];
    const seg = (y) => { let i = 0; while (i < SLV.length - 2 && y < SLV[i + 1][0]) i++; return [i, THREE.MathUtils.clamp((SLV[i][0] - y) / (SLV[i][0] - SLV[i + 1][0]), 0, 1)]; };
    const sleeveAt = (s, y, a, off) => {
      const [i, t] = seg(y), A = SLV[i], B = SLV[i + 1], L = (k) => A[k] + (B[k] - A[k]) * t;
      const n = V(s * Math.cos(a) / L(3), 0, -Math.sin(a) / L(4)).normalize();
      return { p: V(s * (L(1) + Math.cos(a) * L(3)), y, L(2) - Math.sin(a) * L(4)).addScaledVector(n, off), n };
    };
    const sleeveW = (s, y) => {
      const [i, t] = seg(y), T = SLW(s > 0 ? 'R' : 'L'), w = {};
      for (const [bn, wt] of T[i]) w[b[bn]] = (w[b[bn]] || 0) + wt * (1 - t);
      for (const [bn, wt] of T[i + 1]) w[b[bn]] = (w[b[bn]] || 0) + wt * t;
      return Object.entries(w).map(([bn, wt]) => [+bn, wt]);
    };
    // a chevron of worsted lace round the outside of the sleeve: point down (rank) or up (good conduct)
    const chevron = (s, apexY, rise, spread, pointUp, width) => {
      const path = [];
      for (let k = 0; k <= 16; k++) { const t = -1 + k / 8; path.push(sleeveAt(s, apexY + (pointUp ? -1 : 1) * rise * Math.sqrt(t * t + 0.003), spread * t, 0.0022)); }
      ribbon(M, path, { width, thick: 0.0016, col: lace, w: (q) => sleeveW(s, q.y), mat: MAT.serge });
    };
    if (FR) {
      // the maréchal des logis: a gold galon slanting up across the outside of each forearm, from the
      // back to the front (ASSUMED as to place and slant: docs/uniform-notes-french.md)
      if (opts.chevrons) for (const s of [-1, 1]) {
        const path = [];
        for (let k = 0; k <= 12; k++) { const t = k / 12; path.push(sleeveAt(s, 0.975 + 0.04 * t, -0.9 + 2.2 * t, 0.002)); }
        ribbon(M, path, { width: 0.01, thick: 0.0016, col: goldLace, w: (q) => sleeveW(s, q.y), mat: MAT.serge });
      }
      // service chevrons (chevrons de présence) high on the left arm, wound chevrons on the right, each an
      // upturned V (1916); a man's in dark-blue wool, the NCO's in gold
      const cc = opts.chevrons ? goldLace : lace;
      const vee = (s, n) => { for (let k = 0; k < n; k++) {
        const path = [];
        for (let j = 0; j <= 16; j++) { const t = -1 + j / 8; path.push(sleeveAt(s, 1.285 + k * 0.012 - 0.022 * Math.sqrt(t * t + 0.003), 0.75 * t, 0.0022)); }
        ribbon(M, path, { width: 0.006, thick: 0.0016, col: cc, w: (q) => sleeveW(s, q.y), mat: MAT.serge });
      } };
      if (!BOURG) { vee(-1, opts.gc || 0); vee(1, opts.wound || 0); }
    }
    if (opts.chevrons && !FR) {
      // the sergeant's three chevrons, half way up the right arm, and the Royal Artillery's brass gun above them
      for (let k = 0; k < 3; k++) chevron(1, 1.19 + k * 0.0145, 0.042, 0.85, false, 0.0095);
      // (the gun side on, its muzzle to the front: the barrel over the wheel, the trail sloping down behind)
      const g = sleeveAt(1, 1.29, 0, 0.0025), up = V(0, 1, 0), fwd = up.clone().cross(g.n).normalize(), mk = (a) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fwd, up, g.n)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a));
      const gw = sleeveW(1, 1.29);
      box(M, g.p.clone().addScaledVector(fwd, 0.008).addScaledVector(up, 0.007).addScaledVector(g.n, 0.0025), 0.046, 0.0065, 0.003, brass, gw, MAT.brass, mk(0.06));   // the barrel
      stud(M, g.p.clone().addScaledVector(up, -0.002), g.n, 0.012, 0.003, brass, gw);   // the wheel
      box(M, g.p.clone().addScaledVector(fwd, -0.021).addScaledVector(up, -0.004).addScaledVector(g.n, 0.001), 0.026, 0.005, 0.0025, brass, gw, MAT.brass, mk(0.38));   // the trail
    }
    // on the left forearm: good-conduct chevrons, point up; below them the wound stripes, brass, upright
    for (let k = 0; k < (FR ? 0 : opts.gc || 0); k++) chevron(-1, 1.05 + k * 0.012, 0.03, 0.8, true, 0.0075);
    const wounds = MAP.id === 'plain' || FR ? 0 : (opts.wound || 0);   // (first worn in July 1916, after the summer map's day)
    for (let k = 0; k < wounds; k++) {
      const g = sleeveAt(-1, 0.968, 0.3 + k * 0.13, 0.0015), up = V(0, 1, 0), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(g.n).normalize(), up, g.n));
      box(M, g.p, 0.0035, 0.05, 0.0015, brass, sleeveW(-1, 0.968), MAT.brass, q);
    }
  }

  // ---- legs ----
  const brownBoot = brown;
  for (const s of [1, -1]) {
    const R = s > 0 ? 'R' : 'L', thigh = 'thigh' + R, shin = 'shin' + R, foot = 'foot' + R;
    const x = (v) => s * v;
    // The men's riding breeches (the R.F.A. were mounted troops) flare out over the thigh below the tunic's
    // skirt, are doubled inside the knee where it grips the saddle, and are laced tight below it, under the
    // puttees; trousers (for anyone not mounted) are cut full in the thigh and gathered into the puttees.
    // The officer's breeches flare further and are laced tight below the knee, into his boots.
    const legRings = officer ? [
      { c: V(x(0.088), 0.97, 0.0), rx: 0.092, rz: 0.1, w: W1('hips') },
      { c: V(x(0.094), 0.9, 0.0), rx: 0.093, rz: 0.097, w: W2('hips', thigh, 0.6) },
      { c: V(x(0.103), 0.79, -0.002), rx: 0.1, rz: 0.094, w: W1(thigh) },
      { c: V(x(0.106), 0.69, -0.004), rx: 0.097, rz: 0.086, w: W1(thigh) },
      { c: V(x(0.1), 0.59, -0.006), rx: 0.07, rz: 0.07, w: W2(thigh, 'knee' + R, 0.3) },
      { c: V(x(0.097), 0.52, -0.008), rx: 0.057, rz: 0.061, w: W1('knee' + R) },
      { c: V(x(0.097), 0.46, -0.004), rx: 0.056, rz: 0.06, w: W2('knee' + R, shin, 0.7) },
      { c: V(x(0.097), 0.44, -0.002), rx: 0.054, rz: 0.058, w: W1(shin) },
    ] : MOUNTED ? [
      { c: V(x(0.088), 0.97, 0.0), rx: 0.092, rz: 0.1, w: W1('hips') },
      { c: V(x(0.092), 0.9, 0.0), rx: 0.09, rz: 0.095, w: W2('hips', thigh, 0.6) },
      { c: V(x(0.096), 0.8, -0.002), rx: 0.085, rz: 0.089, w: W1(thigh) },
      { c: V(x(0.108), 0.72, -0.004), rx: 0.096, rz: 0.087, w: W1(thigh) },
      { c: V(x(0.106), 0.645, -0.005), rx: 0.085, rz: 0.079, w: W1(thigh) },
      { c: V(x(0.098), 0.57, -0.006), rx: 0.065, rz: 0.067, w: W2(thigh, 'knee' + R, 0.35) },
      { c: V(x(0.097), 0.5, -0.008), rx: 0.058, rz: 0.062, w: W1('knee' + R) },
      { c: V(x(0.097), 0.455, -0.004), rx: 0.057, rz: 0.06, w: W2('knee' + R, shin, 0.75) },
      { c: V(x(0.097), 0.437, -0.002), rx: 0.0555, rz: 0.058, w: W1(shin) },
    ] : [
      { c: V(x(0.088), 0.97, 0.0), rx: 0.092, rz: 0.1, w: W1('hips') },
      { c: V(x(0.092), 0.9, 0.0), rx: 0.09, rz: 0.095, w: W2('hips', thigh, 0.6) },
      { c: V(x(0.095), 0.8, -0.002), rx: 0.084, rz: 0.088, w: W1(thigh) },
      { c: V(x(0.097), 0.68, -0.004), rx: 0.075, rz: 0.078, w: W1(thigh) },
      { c: V(x(0.097), 0.57, -0.006), rx: 0.064, rz: 0.066, w: W2(thigh, 'knee' + R, 0.35) },
      { c: V(x(0.097), 0.5, -0.008), rx: 0.06, rz: 0.064, w: W1('knee' + R) },
      { c: V(x(0.097), 0.455, -0.004), rx: 0.066, rz: 0.067, w: W2('knee' + R, shin, 0.75) },
      { c: V(x(0.097), 0.437, -0.002), rx: 0.062, rz: 0.064, w: W1(shin) },
      { c: V(x(0.097), 0.43, -0.002), rx: 0.056, rz: 0.058, w: W1(shin) },
    ];
    // (the breeches' strapping: the cloth doubled inside the knee, from the calf to above the knee)
    const strapping = (th, i, p) => (MOUNTED && p.y > 0.45 && p.y < 0.64 && s * Math.cos(th) < -0.35 ? khakiTrous.clone().multiplyScalar(s * Math.cos(th) < -0.42 ? 0.86 : 0.72) : khakiTrous);
    tube(M, legRings.map((r) => ({ ...r, col: strapping })).flatMap((r, i, a) => (i < a.length - 2 ? densify([r, a[i + 1]], 0.025).slice(0, -1) : [r])).map((r) => {
      const knee = folds(0.44, 0.62, -Math.PI / 2, 0.06, s * 1.7), hip = folds(0.82, 0.98, Math.PI / 2, 0.04, s * 0.6);
      return { ...r, disp: (th, i, p) => knee(th, i, p) * hip(th, i, p) };
    }), { segs: 16 });
    // puttees: a long cloth strip wound spirally between the knee and the ankle. Wound from the ankle up
    // (infantry), each turn overlaps the one below and its lower edge stands proud; wound from the knee down
    // (mounted troops), each turn overlaps the one above and its upper edge stands proud, the crease under it
    // in shadow.
    const turn = (th, p) => ((p.y * 30 + th / (Math.PI * 2) * s) % 1 + 1) % 1;
    const wind = MOUNTED ? (th, i, p) => puttee.clone().lerp(putteeLine, 1 - sstep(0, 0.22, turn(th, p)))
      : (th, i, p) => { const k = turn(th, p); return puttee.clone().lerp(putteeLine, sstep(0.75, 1, k)); };
    const windDisp = MOUNTED ? (th, i, p) => 1 + 0.06 * turn(th, p) ** 2 : (th, i, p) => 1 + 0.06 * (1 - turn(th, p)) * (1 - turn(th, p));
    const prof = [[0.44, 0.057, 0.059, -0.002], [0.36, 0.054, 0.058, 0.004], [0.26, 0.046, 0.049, 0.006], [0.17, 0.04, 0.042, 0.006], [0.12, 0.039, 0.042, 0.008]];
    const pr = [];
    for (let y = 0.44; y >= 0.119; y -= 0.012) {
      let j = 0; while (j < prof.length - 2 && y < prof[j + 1][0]) j++;
      const [y0, a0, b0, z0] = prof[j], [y1, a1, b1, z1] = prof[j + 1], t = (y0 - y) / (y0 - y1);
      pr.push({ c: V(x(0.097 + 0.003 * t), y, z0 + (z1 - z0) * t), rx: a0 + (a1 - a0) * t, rz: b0 + (b1 - b0) * t, w: y < 0.14 ? W2(shin, foot, 0.25) : W1(shin), col: wind, disp: windDisp });
    }
    if (officer || (FR && opts.leggings)) {
      // an officer's brown leather field boots, to just below the knee, with a strap and buckle at the top
      // (French: the chef de pièce's leather leggings, jambières, over his boots, in the same place)
      const brown = officer ? brownBoot : leather.clone().multiplyScalar(1.15);
      tube(M, [{ ...pr[0], c: pr[0].c.clone().setY(0.47), rx: pr[0].rx * 1.06, rz: pr[0].rz * 1.06 }].concat(pr).map((r) => ({ ...r, rx: r.rx * 1.04, rz: r.rz * 1.04, col: (th, i, q) => (q.y > 0.44 ? brown.clone().multiplyScalar(0.85) : brown), disp: null })), { segs: 18, mat: MAT.leather });
      stud(M, V(x(0.097 + 0.062), 0.455, -0.004), V(s, 0, 0), 0.007, 0.003, brass, W1(shin));
    } else {
      tube(M, pr, { segs: 18 });
      if (MOUNTED) {
        // the tape at the ankle, wound round twice over the last turn and tied on the outside
        tube(M, [0.136, 0.143, 0.15].map((y, i) => ({ c: V(x(0.1), y, 0.0072), rx: 0.0418 + (i === 1 ? 0.0012 : 0), rz: 0.0448 + (i === 1 ? 0.0012 : 0), w: W2(shin, foot, 0.25), col: putteeLine })), { segs: 18 });
        box(M, V(x(0.1 + 0.043), 0.143, 0.004), 0.006, 0.012, 0.01, putteeLine, W2(shin, foot, 0.25), MAT.serge);
      } else {
        // the tape at the top, wound round twice and tied
        tube(M, [0.418, 0.426, 0.434].map((y, i) => ({ c: V(x(0.097), y, -0.002), rx: 0.0605 + (i === 1 ? 0.0012 : 0), rz: 0.0625 + (i === 1 ? 0.0012 : 0), w: W1(shin), col: putteeLine })), { segs: 18 });
      }
    }
    // the ankle boot: laced up the front, a toecap, a stout sole and heel
    const up = officer ? brown : bootC;
    tube(M, [
      { c: V(x(0.1), 0.135, 0.008), rx: 0.043, rz: 0.046, w: W2(shin, foot, 0.4), col: up },
      { c: V(x(0.1), 0.1, 0.01), rx: 0.046, rz: 0.054, w: W2(shin, foot, 0.7), col: up },
      { c: V(x(0.1), 0.072, 0.012), rx: 0.048, rz: 0.057, w: W1(foot), col: up },
    ], { segs: 14, mat: MAT.leather });
    const bootCol = (th, i, p) => {
      const lx = p.x - x(0.101);
      if (p.z < -0.106 && p.z > -0.114) return up.clone().multiplyScalar(0.55);                       // the toecap's seam
      if (p.z < -0.11) return up.clone().multiplyScalar(1.25);                                          // the toecap, polished
      if (p.y > 0.058 && p.z > -0.095 && p.z < 0.0 && Math.abs(lx) < 0.017)                           // the laces over the tongue
        return ((-p.z * 110) % 1) < 0.35 ? C(0.02, 0.014, 0.01) : up.clone().multiplyScalar(0.8);
      return up;
    };
    tube(M, densify([
      { c: V(x(0.1), 0.045, 0.06), rx: 0.04, rz: 0.035, w: W1(foot) },
      { c: V(x(0.1), 0.05, 0.02), rx: 0.047, rz: 0.05, w: W1(foot) },
      { c: V(x(0.101), 0.045, -0.05), rx: 0.05, rz: 0.042, w: W1(foot) },
      { c: V(x(0.102), 0.04, -0.12), rx: 0.045, rz: 0.034, w: W1(foot) },
      { c: V(x(0.102), 0.035, -0.165), rx: 0.03, rz: 0.024, w: W1(foot) },
    ], 0.012).map((r) => ({ ...r, col: bootCol })), { segs: 14, mat: MAT.leather, cap0: true, cap1: true, fwdHint: new THREE.Vector3(0, 1, 0) });
    // the sole, a little wider than the upper and shaped to the foot, and the heel
    tube(M, [[0.082, 0.03], [0.07, 0.04], [0.03, 0.044], [-0.03, 0.05], [-0.09, 0.052], [-0.14, 0.044], [-0.168, 0.033], [-0.182, 0.018]]
      .map(([z, hw]) => ({ c: V(x(0.101), 0.012, z), rx: hw, rz: 0.011, n: 5, w: W1(foot), col: soleC })), { segs: 16, mat: MAT.leather, cap0: true, cap1: true, fwdHint: new THREE.Vector3(0, 1, 0) });
    tube(M, [[0.08, 0.03], [0.07, 0.037], [0.03, 0.04], [0.018, 0.04]]
      .map(([z, hw]) => ({ c: V(x(0.1), 0.026, z), rx: hw, rz: 0.012, n: 5, w: W1(foot), col: soleC })), { segs: 14, mat: MAT.leather, cap0: true, cap1: true, fwdHint: new THREE.Vector3(0, 1, 0) });
    // the laces, crossing the tongue up the instep
    for (let k = 0; k < 5; k++) {
      const z = -0.088 + k * 0.019, y = 0.0805 + k * 0.0035;
      box(M, V(x(0.101), y + 0.002, z), 0.03, 0.004, 0.005, C(0.02, 0.014, 0.01), W1(foot), MAT.leather, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.22));
    }
    if (opts.spurs) {
      // spurs: a steel band round the heel, a short neck behind and its rowel
      tube(M, Array.from({ length: 9 }, (_, k) => { const a = -Math.PI / 2 + (k / 8) * Math.PI; return { c: V(x(0.1) + Math.sin(a) * 0.05, 0.05, 0.022 + Math.cos(a) * 0.049), rx: 0.0022, rz: 0.004, w: W1(foot), col: steelC }; }), { segs: 6, mat: MAT.brass });
      tube(M, [{ c: V(x(0.1), 0.05, 0.068), rx: 0.0028, rz: 0.0028, w: W1(foot), col: steelC }, { c: V(x(0.1), 0.044, 0.094), rx: 0.0024, rz: 0.0024, w: W1(foot), col: steelC }], { segs: 6, mat: MAT.brass, cap1: true });
      blob(M, V(x(0.1), 0.043, 0.098), 0.0018, 0.009, 0.009, { w: W1(foot), col: steelC, mat: MAT.brass, segU: 10, segV: 6 });
    }
  }

  // ---- belts and straps ----
  if (officer) {
    // the Sam Browne belt: a brown leather belt, and its brace over the right shoulder
    const belt = course(Array.from({ length: 18 }, (_, i) => onTorso((i / 18) * Math.PI * 2, 1.04).multiplyScalar(1.02).setY(1.04)), 0.0015, true);
    ribbon(M, belt, { width: 0.055, thick: 0.0045, col: brown, w: bodyW, closed: true });
    const brace = course([V(-0.1, 1.07, -0.2), V(-0.03, 1.17, -0.2), V(0.06, 1.3, -0.2), V(0.12, 1.43, -0.02), V(0.115, 1.43, 0.04), V(0.05, 1.3, 0.2), V(-0.04, 1.17, 0.2), V(-0.1, 1.07, 0.2)], 0.006);
    ribbon(M, brace, { width: 0.03, thick: 0.004, col: brown, w: bodyW });
    const f = surf(0, 1.04), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), f.n), c = f.p.addScaledVector(f.n, 0.009), bw = torsoW(1.04);
    for (const [dx, dy, sx, sy] of [[0, 0.024, 0.05, 0.006], [0, -0.024, 0.05, 0.006], [0.022, 0, 0.006, 0.05], [-0.022, 0, 0.006, 0.05], [0, 0, 0.004, 0.044]])
      box(M, c.clone().add(V(dx, dy, 0).applyQuaternion(q)), sx, sy, 0.005, brass, bw, MAT.brass, q);
  }
  if (opts.bandolier && FR && !shirt && !officer) {
    // French: two cartridge pouches on the belt, either side of the buckle, for the gunner's carbine
    // (the number and pattern ASSUMED: docs/uniform-notes-french.md)
    for (const sx of [-1, 1]) {
      const f = surf(sx * 0.085, 1.03), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), f.n), w = torsoW(1.03);
      box(M, f.p.clone().addScaledVector(f.n, 0.022), 0.085, 0.06, 0.036, leather.clone().multiplyScalar(1.1), w, MAT.leather, q);
      box(M, f.p.clone().addScaledVector(f.n, 0.041).add(V(0, 0.014, 0)), 0.088, 0.036, 0.004, leather.clone().multiplyScalar(0.85), w, MAT.leather, q);
    }
  }
  if (opts.bandolier && !FR) {
    // the 1903 pattern leather bandolier, over the left shoulder: four pouches in front, one behind, each
    // holding two chargers of five rounds
    const band = course([V(0.15, 1.0, -0.2), V(0.06, 1.12, -0.2), V(-0.04, 1.24, -0.2), V(-0.1, 1.34, -0.2), V(-0.125, 1.43, -0.02), V(-0.12, 1.43, 0.045),
      V(-0.06, 1.3, 0.2), V(0.06, 1.15, 0.2), V(0.16, 1.02, 0.2), V(0.2, 0.98, 0)], 0.003, true);
    ribbon(M, band, { width: 0.045, thick: 0.005, col: leather, w: bodyW, closed: true });
    const front = band.map((q, i) => i).filter((i) => band[i].p.z < -0.05 && band[i].p.y > 1.04 && band[i].p.y < 1.3);
    const backI = band.findIndex((q) => q.p.z > 0.05 && q.p.y < 1.2 && q.p.y > 1.12);
    const picks = [0, 1, 2, 3].map((k) => front[Math.round((k + 0.5) / 4 * (front.length - 1))]).concat(backI >= 0 ? [backI] : []);
    for (const i of picks) {
      const [p, q] = frameAt(band, i), n = V(0, 0, 1).applyQuaternion(q), t = V(0, 1, 0).applyQuaternion(q), w = bodyW(p);
      box(M, p.clone().addScaledVector(n, 0.02), 0.058, 0.062, 0.03, leather.clone().multiplyScalar(1.1), w, MAT.leather, q);
      box(M, p.clone().addScaledVector(n, 0.036).addScaledVector(t, 0.016), 0.06, 0.036, 0.004, leather.clone().multiplyScalar(0.85), w, MAT.leather, q);
      stud(M, p.clone().addScaledVector(n, 0.037).addScaledVector(t, 0.0), n, 0.0045, 0.003, brass, w);
    }
  }
  if (opts.bottle) {
    // the water bottle in its felt cover, in a leather carrier on the right hip, slung from the left shoulder
    const s = snap(V(0.13, 0.94, 0.2)), n = V(s.n.x, 0, s.n.z).normalize(), c = s.p.addScaledVector(n, 0.036);
    const a = Math.atan2(n.x, n.z), qy = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), side = V(1, 0, 0).applyQuaternion(qy);
    // (French: the bidon, covered in horizon-blue cloth, on its own strap)
    blob(M, c, 0.072, 0.095, 0.03, { w: W1('hips'), col: FR ? C(0.17, 0.205, 0.25) : C(0.15, 0.135, 0.1), segU: 16, segV: 10, shape: (p) => p.applyQuaternion(qy) });
    tube(M, [{ c: c.clone().add(V(0, 0.09, 0)), rx: 0.012, rz: 0.012, w: W1('hips'), col: C(0.2, 0.15, 0.09) }, { c: c.clone().add(V(0, 0.118, 0)), rx: 0.011, rz: 0.011, w: W1('hips'), col: C(0.2, 0.15, 0.09) }], { segs: 8, mat: MAT.leather, cap1: true });
    if (!FR) for (const dy of [-0.03, 0.035]) tube(M, [-0.007, 0.007].map((e) => ({ c: c.clone().add(V(0, dy + e, 0)), rx: 0.0745 * Math.sqrt(1 - (dy / 0.095) ** 2) + 0.002, rz: 0.032 * Math.sqrt(1 - (dy / 0.095) ** 2) + 0.002, w: W1('hips'), col: leather })), { segs: 18, mat: MAT.leather, fwdHint: n });
    const e1 = c.clone().add(V(0, 0.07, 0)).addScaledVector(side, 0.05), e2 = c.clone().add(V(0, 0.07, 0)).addScaledVector(side, -0.05);
    const [fr, bk] = e1.z < e2.z ? [e1, e2] : [e2, e1];
    const sling = course([{ p: fr, n }, V(0.12, 1.08, -0.2), V(0.02, 1.2, -0.2), V(-0.08, 1.33, -0.2), V(-0.12, 1.43, -0.02), V(-0.115, 1.43, 0.04), V(-0.06, 1.3, 0.2), V(0.06, 1.12, 0.2), { p: bk, n }], 0.004 + (opts.bandolier ? 0.006 : 0));
    ribbon(M, sling, { width: 0.02, thick: 0.003, col: leather, w: bodyW });
  }

  if (opts.lanyard && !shirt && !officer && !FR) {
    // the gunner's white lanyard: a loop round the left shoulder under the shoulder strap, its end down the
    // chest and into the left breast pocket (where a clasp knife hung on it)
    const ly = course([V(-0.16, 1.33, 0.11), V(-0.175, 1.4, 0.06), V(-0.15, 1.438, 0.0), V(-0.152, 1.405, -0.085), V(-0.13, 1.365, -0.118), V(-0.108, 1.338, -0.124), V(-0.094, 1.33, -0.126)], 0.0018);
    ribbon(M, ly, { width: 0.0055, thick: 0.0035, col: lanyardC, w: bodyW, mat: MAT.canvas });
  }

  // ---- protection against gas ----
  // 1917: the small box respirator's haversack worn on the chest at the "alert", its sling round the neck.
  // 1916: the PH helmet in its satchel on the left hip, slung from the right shoulder.
  if (FR && opts.gas) {
    // 1916, French: the M2 mask in its tin, a squat cylinder carried on the left hip from a strap over the
    // right shoulder (its size ASSUMED: docs/uniform-notes-french.md)
    const bx = -0.19 * girth - 0.045, tin = C(0.14, 0.16, 0.18);
    tube(M, [0.86, 0.865, 0.875, 0.98, 0.99, 0.995].map((y, i) => { const e = i === 0 || i === 5 ? 0.01 : i === 1 || i === 4 ? 0.002 : 0; return { c: V(bx, y, -0.03), rx: 0.05 - e, rz: 0.05 - e,
      w: (th, j, q) => skirtW(q, [[b.hips, 1]]), col: i >= 4 ? tin.clone().multiplyScalar(1.25) : tin }; }), { segs: 16, mat: MAT.steel, cap0: true, cap1: true });
    const strap = course([{ p: V(bx + 0.02, 0.995, -0.08), n: V(-1, 0, 0) }, V(-0.15, 1.1, -0.2), V(-0.05, 1.2, -0.2), V(0.06, 1.31, -0.2), V(0.12, 1.43, -0.02), V(0.115, 1.43, 0.04),
      V(0.06, 1.31, 0.2), V(-0.06, 1.18, 0.2), V(-0.15, 1.07, 0.2), { p: V(bx + 0.02, 0.995, 0.02), n: V(-1, 0, 0) }], 0.003 + (officer ? 0.006 : 0));
    ribbon(M, strap, { width: 0.022, thick: 0.003, col: canvas, w: bodyW, mat: MAT.canvas });
  } else if (opts.gas === 'chest') {
    const zf = -0.125 * girth - 0.045;
    const byHeight = (q) => (q.y > 1.2 ? [[b.chest, 1]] : [[b.spine, 0.6], [b.chest, 0.4]]);
    tube(M, [1.14, 1.15, 1.17, 1.28, 1.3, 1.31].map((y, i) => { const e = i === 0 || i === 5 ? 0.012 : i === 1 || i === 4 ? 0.004 : 0; return { c: V(0, y, zf + e * 0.6), rx: 0.105 - e, rz: 0.045 - e, n: 4,
      w: byHeight(V(0, y, 0)), col: (th, j, q) => (y > 1.27 && q.z < zf - 0.02 ? canvasDk : canvas) }; }), { segs: 20, mat: MAT.canvas, cap0: true, cap1: true });
    for (const sx of [-1, 1]) stud(M, V(sx * 0.06, 1.285, zf - 0.046), V(0, 0, -1), 0.005, 0.003, brass, byHeight(V(0, 1.28, 0)));
    for (const sx of [-1, 1]) {
      const sl = course([{ p: V(sx * 0.08, 1.31, zf + 0.01), n: V(0, 0.4, -1).normalize() }, V(sx * 0.078, 1.38, -0.2), V(sx * 0.072, 1.455, -0.06), V(sx * 0.07, 1.475, 0.0), V(sx * 0.045, 1.475, 0.06), V(0, 1.47, 0.08)], 0.004);
      ribbon(M, sl, { width: 0.022, thick: 0.003, col: canvas, w: bodyW, mat: MAT.canvas });
    }
  } else if (opts.gas === 'hip') {
    const bx = -0.19 * girth - 0.02;
    tube(M, [0.86, 0.87, 0.885, 0.99, 1.003, 1.012].map((y, i) => { const e = i === 0 || i === 5 ? 0.008 : i === 1 || i === 4 ? 0.003 : 0; return { c: V(bx - (i === 5 ? 0.003 : 0), y, -0.035), rx: 0.032 - e, rz: 0.085 - e, n: 4,
      w: (th, j, q) => skirtW(q, [[b.hips, 1]]), col: (th, j, q) => (y > 0.98 && q.x < bx - 0.02 ? canvasDk : canvas) }; }), { segs: 16, mat: MAT.canvas, cap0: true, cap1: true });
    const strap = course([{ p: V(bx, 1.012, -0.105), n: V(-1, 0, 0) }, V(-0.15, 1.1, -0.2), V(-0.05, 1.2, -0.2), V(0.06, 1.31, -0.2), V(0.12, 1.43, -0.02), V(0.115, 1.43, 0.04),
      V(0.06, 1.31, 0.2), V(-0.06, 1.18, 0.2), V(-0.15, 1.07, 0.2), { p: V(bx, 1.012, 0.035), n: V(-1, 0, 0) }], 0.003 + (officer ? 0.006 : 0));
    ribbon(M, strap, { width: 0.028, thick: 0.003, col: canvas, w: bodyW, mat: MAT.canvas });
  }

  // ---- the head ----
  const headAt = head(M, { skin, lips, hair, opts });
  // ---- headgear ----
  const helmetCol = C(0.085, 0.085, 0.052);
  const helmetColFR = C(0.13, 0.155, 0.185);   // the Adrian's grey-blue (ASSUMED shade)
  const hc = V(0, 1.682, -0.008);
  if ((opts.hat || 'helmet') === 'helmet' && MAP.dry && !FR) {
    // in hot country, the Wolseley-pattern sun helmet: a cork shell covered in khaki drill, sewn in six panels
    // (IWM), a tall domed crown, longer front to back than across; the brim in one with it, sloping down all round,
    // narrow over the ears, longer in front and longest behind to shade the neck, its edge bound; lined green
    // under the brim (as one earlier helmet in the AWM is: ASSUMED for 1917); a puggaree, a long strip of khaki
    // cloth folded and wound round the foot of the crown (IWM; collectors' descriptions). Sources:
    // docs/battlefield-notes.md (HELMET). Proportions from photographs: ASSUMED.
    const drill = C(0.3, 0.245, 0.155), pug = C(0.26, 0.205, 0.125), bind = C(0.27, 0.22, 0.14), lining = C(0.06, 0.085, 0.05);
    // (it sat deep and firm on the head, so it tipped only half as far as a steel helmet would: ASSUMED)
    const segs = 40, rows = [], eul = new THREE.Euler((opts.tilt || 0) * 0.5, 0, (opts.roll || 0) * 0.5);
    const LONG = 1.08;   // (the crown's length to its breadth)
    // set low on the head: the crown's foot about the brow, the brim's edge at the eyes in front and the nape behind
    const hs = hc.clone().add(V(0, -0.018, 0));
    // rows from the top down: [r, y]; r is across (×LONG front to back). A tall dome whose sides slope out all
    // the way down, so that crown, puggaree and brim make one bell, not a hat with a flat brim
    const crown = [[0.0, 0.168], [0.03, 0.165], [0.055, 0.157], [0.075, 0.144], [0.09, 0.127], [0.1, 0.107], [0.107, 0.087], [0.111, 0.069]];
    // the puggaree: its folds wound round the sloping foot of the crown, each standing a little proud
    const folds = [];
    for (let k = 0; k < 8; k++) { const y = 0.065 - k * 0.0085; folds.push([0.1145 + ((0.065 - y) / 0.06) * 0.0075 + (k % 2 ? 0 : 0.0026), y]); }
    // the brim: t from the crown's foot (0) to the edge (1); how far it reaches out and falls, by where round.
    // Steep where it leaves the crown, easing towards the edge; narrow over the ears, longer and steeper in
    // front, longest and lowest behind, over the neck
    const R0 = 0.1225, brimT = [0.2, 0.4, 0.6, 0.8, 1.0];
    const reach = (front, back) => 0.022 + 0.016 * front + 0.036 * back, drop = (front, back) => 0.03 + 0.008 * front + 0.055 * back;
    const fall = (t) => t * (1.4 - 0.4 * t);
    const ring = (fn, col) => {
      const row = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2, cz = Math.cos(th), front = Math.max(0, -cz), back = Math.max(0, cz);   // (the face is towards −z)
        const [r, y, rz] = fn(th, front, back);
        const hp = V(Math.sin(th) * r, y, cz * rz).applyEuler(eul).add(hs);
        row.push(M.vert(hp, typeof col === 'function' ? col(th) : col, W1('head'), (i / segs) * 1.05, r + Math.max(0, y) * 2));
      }
      rows.push(row);
    };
    // (the six panels: their seams a shade darker)
    const seam = (th) => (Math.abs(Math.sin(th * 3)) < 0.08 ? drill.clone().multiplyScalar(0.82) : drill);
    for (const [r, y] of crown) ring(() => [r, y, r * LONG], r > 0 ? seam : drill);
    folds.forEach(([r, y], k) => ring(() => [r, y, r * LONG], pug.clone().multiplyScalar(k % 2 ? 0.88 : 1.04)));
    ring(() => [R0, 0.002, R0 * LONG], drill);
    for (const t of brimT) ring((th, f, b) => { const e = reach(f, b) * t; return [R0 + e, 0.002 - drop(f, b) * fall(t), R0 * LONG + e]; }, t < 1 ? drill : bind);
    // the bound edge turned under, then the green lining back in to the head
    ring((th, f, b) => { const e = reach(f, b) - 0.002; return [R0 + e, -drop(f, b) - 0.005, R0 * LONG + e]; }, bind);
    ring((th, f, b) => { const e = reach(f, b) * 0.5; return [R0 - 0.003 + e, -drop(f, b) * fall(0.5) - 0.004, (R0 - 0.003) * LONG + e]; }, lining);
    ring(() => [0.108, 0.012, 0.108 * LONG], lining);
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < segs; i++) { M.tri(MAT.canvas, rows[j][i], rows[j + 1][i], rows[j][i + 1]); M.tri(MAT.canvas, rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]); }
    // chin strap, as with the steel helmet
    tube(M, [[-1, 0.35, -0.25], [-1, -0.1, -0.35], [-0.8, -0.55, -0.5], [-0.45, -0.85, -0.62], [0, -1, -0.66], [0.45, -0.85, -0.62], [0.8, -0.55, -0.5], [1, -0.1, -0.35], [1, 0.35, -0.25]]
      .map((d) => { const q = headAt(V(...d)), o = q.clone().sub(HEAD_C).normalize(); return { c: q.addScaledVector(o, 0.003), rx: 0.0022, rz: 0.0065, w: W1('head'), col: leather }; }), { segs: 6, mat: MAT.leather });
  } else if (FR) {
    // The Adrian helmet (French, 1915): a tall skull, a crest along the top from front to back, and a brim
    // pressed in one piece with a peak in front and a longer one sloping down behind, narrow at the sides,
    // a rolled band where it meets the skull; on the front, the artillery's badge (a flaming bomb over two
    // crossed cannons) stamped in steel and painted with it; the matt grey-blue paint ordered in 1916.
    // Its shape and sizes are taken from photographs (ASSUMED: docs/uniform-notes-french.md).
    const K = 1.17, eul = new THREE.Euler(opts.tilt || 0, 0, opts.roll || 0), W = W1('head');
    const at = (th, R, ext, y) => V(Math.sin(th) * (R + ext), y, Math.cos(th) * (R * K + ext)).applyEuler(eul).add(hc);
    const segs = 40, rows = [];
    const ext = (th) => { const d = -Math.cos(th); return 0.012 + 0.046 * Math.max(0, d) ** 1.6 + 0.05 * Math.max(0, -d) ** 1.4; };
    const tipY = (th) => { const d = -Math.cos(th); return -0.012 - 0.014 * Math.max(0, d) - 0.03 * Math.max(0, -d) ** 1.3; };
    // [R, extension (0…1 of the brim's), y (or null: the brim's tip height), shade]
    const prof = [[0, 0, 0.112, 1], [0.035, 0, 0.109, 1], [0.06, 0, 0.098, 1], [0.08, 0, 0.08, 1], [0.093, 0, 0.055, 1], [0.1, 0, 0.028, 1], [0.103, 0, 0.004, 1],
      [0.107, 0, 0.0, 1.25], [0.107, 0, -0.009, 1.15], [0.104, 0.35, -0.011, 1], [0.104, 1, null, 1], [0.104, 1.04, 'r', 1.3], [0.104, 0.96, 'u', 0.5], [0.104, 0.3, -0.016, 0.45], [0.1, 0, -0.012, 0.4]];
    prof.forEach(([R, e, y, sh]) => {
      const row = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2, t = tipY(th);
        const yy = y === null ? t : y === 'r' ? t - 0.002 : y === 'u' ? t - 0.005 : y < -0.01 && e > 0 && e < 1 ? -0.011 + (t + 0.011) * e * 0.6 + (y + 0.011) : y;
        row.push(M.vert(at(th, R, ext(th) * e, yy), helmetColFR.clone().multiplyScalar(sh), W, (i / segs) * 1.05, R + Math.max(0, yy) * 2));
      }
      rows.push(row);
    });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < segs; i++) { M.tri(MAT.steel, rows[j][i], rows[j + 1][i], rows[j][i + 1]); M.tri(MAT.steel, rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]); }
    // the crest, following the curve of the skull, with its ventilation slot a darker line along the top
    const crown = V(0, 0.113, 0).applyEuler(eul).add(hc), qE = new THREE.Quaternion().setFromEuler(eul);
    blob(M, crown, 0.0075, 0.024, 0.098, { w: W, col: helmetColFR.clone().multiplyScalar(1.12), mat: MAT.steel, segU: 10, segV: 16,
      shape: (p) => { p.y -= p.z * p.z * 3.4; return p.applyQuaternion(qE); } });
    // the badge
    {
      const n = V(0, 0.32, -1).normalize().applyEuler(eul), up = V(0, 1, -0.32).normalize().applyEuler(eul), xr = up.clone().cross(n).normalize();
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xr, up, n));
      const c0 = V(0, 0.045, -0.0956 * K - 0.0015).applyEuler(eul).add(hc), bc = helmetColFR.clone().multiplyScalar(1.08);
      for (const a of [-0.62, 0.62]) box(M, c0.clone().addScaledVector(up, -0.006), 0.046, 0.0045, 0.003, bc, W, MAT.steel, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a)));
      blob(M, c0.clone().addScaledVector(n, 0.003), 0.0075, 0.0075, 0.0045, { w: W, col: bc, mat: MAT.steel, segU: 10, segV: 6 });
      tube(M, [[0.006, 0.005], [0.011, 0.004], [0.016, 0.0022], [0.02, 0.0006]].map(([d, r]) => ({ c: c0.clone().addScaledVector(n, 0.003).addScaledVector(up, d), rx: r, rz: r * 0.6, w: W, col: bc })), { segs: 7, mat: MAT.steel, cap1: true });
    }
    // the liner's dark band underneath, from the rim in to the head
    {
      const s2 = 22, inner = [], outer = [], low = [];
      for (let i = 0; i <= s2; i++) {
        const th = (i / s2) * Math.PI * 2;
        inner.push(M.vert(V(Math.sin(th) * 0.068, 0.012, Math.cos(th) * 0.082 - 0.003).applyEuler(eul).add(hc), C(0.035, 0.03, 0.022), W));
        outer.push(M.vert(at(th, 0.1, 0, -0.011), C(0.04, 0.035, 0.025), W));
        low.push(M.vert(V(Math.sin(th) * 0.07, -0.012, Math.cos(th) * 0.082 - 0.003).applyEuler(eul).add(hc), C(0.03, 0.026, 0.02), W));
      }
      for (let i = 0; i < s2; i++) for (const [A, B2] of [[inner, outer], [inner, low]]) {
        M.tri(MAT.steel, A[i], B2[i], A[i + 1]); M.tri(MAT.steel, A[i + 1], B2[i], B2[i + 1]);
        M.tri(MAT.steel, A[i], A[i + 1], B2[i]); M.tri(MAT.steel, A[i + 1], B2[i + 1], B2[i]);
      }
    }
    // the chin strap, brown leather
    tube(M, [[-1, 0.35, -0.25], [-1, -0.1, -0.35], [-0.8, -0.55, -0.5], [-0.45, -0.85, -0.62], [0, -1, -0.66], [0.45, -0.85, -0.62], [0.8, -0.55, -0.5], [1, -0.1, -0.35], [1, 0.35, -0.25]]
      .map((d) => { const q = headAt(V(...d)), o = q.clone().sub(HEAD_C).normalize(); return { c: q.addScaledVector(o, 0.003), rx: 0.0022, rz: 0.0065, w: W, col: leather }; }), { segs: 6, mat: MAT.leather });
  } else if ((opts.hat || 'helmet') === 'helmet') {
    // the steel helmet (Brodie pattern): a shallow bowl with a wide brim, its rim rolled; painted a matt
    // khaki-green, often with sand in the paint to kill the shine
    const prof = [[0.0, 0.092], [0.05, 0.09], [0.083, 0.079], [0.104, 0.058], [0.113, 0.035], [0.117, 0.02], [0.148, 0.007], [0.16, 0.0], [0.161, -0.008], [0.148, -0.001], [0.114, 0.012], [0.108, 0.03]];
    const segs = 36, rows = [], eul = new THREE.Euler(opts.tilt || 0, 0, opts.roll || 0);
    prof.forEach(([r, y], j) => {
      const row = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const hp = V(Math.sin(th) * r, y, Math.cos(th) * r * 1.08).applyEuler(eul).add(hc);
        // the rolled rim: worn, a shade lighter; the underside, out of the light, darker
        const edge = j >= 7 && j <= 9;
        row.push(M.vert(hp, edge ? helmetCol.clone().multiplyScalar(1.3) : j > 9 ? helmetCol.clone().multiplyScalar(0.45) : helmetCol, W1('head'), (i / segs) * 1.05, r + Math.max(0, y) * 2));
      }
      rows.push(row);
    });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < segs; i++) { M.tri(MAT.steel, rows[j][i], rows[j + 1][i], rows[j][i + 1]); M.tri(MAT.steel, rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]); }
    // the rivet that holds the liner, on the crown
    stud(M, V(0, 0.093, 0).applyEuler(eul).add(hc), V(0, 1, 0).applyEuler(eul), 0.007, 0.004, helmetCol, W1('head'), MAT.steel);
    // the underside: the liner's dark band, from the rim in to the head, so there is no seeing through
    {
      const segs2 = 22, inner = [], outer = [];
      for (let i = 0; i <= segs2; i++) {
        const th = (i / segs2) * Math.PI * 2;
        const q0 = V(Math.sin(th) * 0.066, 0.016, Math.cos(th) * 0.08 - 0.003).applyEuler(eul).add(hc);
        const q1 = V(Math.sin(th) * 0.118, 0.008, Math.cos(th) * 0.118 * 1.08).applyEuler(eul).add(hc);
        inner.push(M.vert(q0, C(0.035, 0.03, 0.022), W1('head'))); outer.push(M.vert(q1, C(0.04, 0.035, 0.025), W1('head')));
      }
      for (let i = 0; i < segs2; i++) {
        M.tri(MAT.steel, inner[i], outer[i], inner[i + 1]); M.tri(MAT.steel, inner[i + 1], outer[i], outer[i + 1]);
        M.tri(MAT.steel, inner[i], inner[i + 1], outer[i]); M.tri(MAT.steel, inner[i + 1], outer[i + 1], outer[i]);
      }
      // the liner's band round the head, down inside the brim (so no daylight shows between them)
      const low = [];
      for (let i = 0; i <= segs2; i++) {
        const th = (i / segs2) * Math.PI * 2;
        low.push(M.vert(V(Math.sin(th) * 0.068, -0.01, Math.cos(th) * 0.08 - 0.003).applyEuler(eul).add(hc), C(0.03, 0.026, 0.02), W1('head')));
      }
      for (let i = 0; i < segs2; i++) {
        M.tri(MAT.steel, inner[i], low[i], inner[i + 1]); M.tri(MAT.steel, inner[i + 1], low[i], low[i + 1]);
        M.tri(MAT.steel, inner[i], inner[i + 1], low[i]); M.tri(MAT.steel, inner[i + 1], low[i + 1], low[i]);
      }
    }
    // chin strap: a flat leather strap down in front of the ears and under the chin, lying on the face
    tube(M, [[-1, 0.35, -0.25], [-1, -0.1, -0.35], [-0.8, -0.55, -0.5], [-0.45, -0.85, -0.62], [0, -1, -0.66], [0.45, -0.85, -0.62], [0.8, -0.55, -0.5], [1, -0.1, -0.35], [1, 0.35, -0.25]]
      .map((d) => { const q = headAt(V(...d)), o = q.clone().sub(HEAD_C).normalize(); return { c: q.addScaledVector(o, 0.003), rx: 0.0022, rz: 0.0065, w: W1('head'), col: leather }; }), { segs: 6, mat: MAT.leather });
  } else {
    // A peaked cap, fitted to the head: its band sits round the head just above the brows in front and a
    // little higher behind. The officer's is the stiffened service dress cap: a flat crown standing out
    // over the band, its edge piped; a peak of brown leather sloping down; a brown leather chin strap
    // across the front of the band, buttoned at each side; and the Royal Artillery's badge (a gun on its
    // wheel, the crown above, the scroll beneath) in bronze. The sergeant's is the soft trench cap: its
    // crown sagging over the band at the sides and back, its peak of stitched cloth, its badge in brass.
    const soft = !officer, W = W1('head'), N = 32;
    const CZ = HEAD_C.z;
    // the head's surface at height y, round from the front (θ = 0) by his right
    const dirAt = (th, ph) => V(Math.sin(th) * Math.cos(ph), Math.sin(ph), -Math.cos(th) * Math.cos(ph));
    const onHead = (th, y) => {
      let lo = -1.2, hi = 1.5;
      for (let i = 0; i < 24; i++) { const ph = (lo + hi) / 2; if (headAt(dirAt(th, ph)).y > y) hi = ph; else lo = ph; }
      return headAt(dirAt(th, lo));
    };
    const radial = (p) => V(p.x, 0, p.z - CZ).normalize();
    const out = (p, d) => p.clone().addScaledVector(radial(p), d);
    // a surface through rows of points (each row round the cap, or across the peak), facing `facing(p)`
    const loft = (rows, col, mat, facing) => {
      const ids = rows.map((row, j) => row.map((p, i) => M.vert(p, typeof col === 'function' ? col(i, j, p) : col, W, i * 0.01, j * 0.01)));
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - 1; i++) {
        const n = facing(rows[j][i], i, j);
        M.triOut(mat, ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], n); M.triOut(mat, ids[j][i], ids[j + 1][i + 1], ids[j + 1][i], n);
      }
    };
    const TH = Array.from({ length: N + 1 }, (_, i) => (i / N) * Math.PI * 2);
    const yBand = (th) => 1.677 + 0.012 * (1 - Math.cos(th)) / 2;   // the band's lower edge: higher behind
    const BAND = 0.041;
    const band0 = TH.map((th) => out(onHead(th, yBand(th)), 0.004));
    const band1 = band0.map((p, i) => out(p, 0.003).setY(p.y + BAND));
    // a point on the band's outer face: round from the front by θ, f of the way up it
    const bandAt = (th, f) => { const p0 = out(onHead(th, yBand(th)), 0.004); return p0.clone().lerp(out(p0, 0.003).setY(p0.y + BAND), f); };
    // the crown's edge: an oval standing out beyond the band (at the soft cap, sagging at the sides and back)
    const CX = soft ? 0.104 : 0.106, CZR = soft ? 0.118 : 0.123;
    const edgeY = (th) => yBand(0) + BAND + (soft ? 0.02 - 0.012 * Math.sin(th) ** 2 - 0.007 * Math.max(0, -Math.cos(th)) : 0.026 + 0.004 * Math.max(0, Math.cos(th)));
    const edge = TH.map((th) => V(CX * Math.sin(th), edgeY(th), CZ - 0.006 - CZR * Math.cos(th)));
    const mid = band1.map((p, i) => p.clone().lerp(edge[i], 0.3).setY(p.y + (edge[i].y - p.y) * 0.7));
    const pipe = edge.map((p) => p.clone().sub(V(0, p.y, CZ - 0.006)).multiplyScalar(soft ? 0.985 : 1.012).add(V(0, p.y + (soft ? 0.006 : 0.003), CZ - 0.006)));
    const topR = edge.map((p) => p.clone().sub(V(0, p.y, CZ - 0.006)).multiplyScalar(soft ? 0.88 : 0.94).add(V(0, p.y + (soft ? 0.012 : 0.006), CZ - 0.006)));
    const topI = edge.map((p) => p.clone().sub(V(0, p.y, CZ - 0.006)).multiplyScalar(0.55).add(V(0, edgeY(0) + (soft ? 0.012 : 0.008), CZ - 0.006)));
    const ctr = V(0, edgeY(0) + (soft ? 0.014 : 0.009), CZ - 0.006);
    const side = (p) => radial(p), upish = (p) => radial(p).multiplyScalar(0.4).add(V(0, 1, 0)).normalize(), up = () => V(0, 1, 0);
    // the band; the sweatband inside its lower edge, down to the head
    loft([band0, band1], khakiDk, MAT.serge, side);
    loft([TH.map((th) => onHead(th, yBand(th))), band0], C(0.06, 0.04, 0.025), MAT.leather, (p) => V(0, -1, 0));
    // the crown, its piped edge, and its top
    const crownCol = (i, j, p) => khaki.clone().multiplyScalar(soft ? 0.96 + 0.06 * Math.sin(i * 1.7 + j) : 1);
    // (the side of the crown faces down and out, shaded by itself: a lighter cloth there keeps it from going black)
    loft([band1, mid, edge], (i, j, p) => crownCol(i, j, p).multiplyScalar(j === 0 ? 1.35 : 1.2), MAT.serge, side);
    loft([edge, pipe, topR], (i, j) => (j === 1 && !soft ? khakiDk : khaki), MAT.serge, upish);
    loft([topR, topI, TH.map(() => ctr)], crownCol, MAT.serge, up);
    // the peak: a crescent from the front of the band, sloping down, curved across; leather on top (the
    // officer's polished brown), darker underneath, with an edge between
    {
      const NU = 16, NV = 4, span = 1.2, slope = soft ? 0.42 : 0.62;
      const top = [], under = [];
      for (let j = 0; j <= NV; j++) {
        const rT = [], rU = [];
        for (let i = 0; i <= NU; i++) {
          const u = (i / NU) * 2 - 1, th = u * span;
          const root = out(onHead(th, yBand(th) + 0.001), 0.0045);
          const w = (soft ? 0.05 : 0.056) * Math.pow(Math.max(0, 1 - u * u), 0.55), v = j / NV, r = radial(root);
          const p = root.clone().addScaledVector(r, w * v * Math.cos(slope)).add(V(0, -w * v * Math.sin(slope) + 0.004 * v * (1 - v), 0));
          rT.push(p); rU.push(p.clone().add(V(0, -0.0028, 0)).addScaledVector(r, -0.001 * v));
        }
        top.push(rT); under.push(rU);
      }
      const peakTop = officer ? brown.clone().multiplyScalar(0.45) : khakiDk;
      const stitch = (i, j) => (soft && j % 2 === 1 ? peakTop.clone().multiplyScalar(0.8) : peakTop);   // (rows of stitching on the cloth peak)
      loft(top, stitch, soft ? MAT.serge : MAT.leather, () => V(0, 1, 0));
      loft(under, officer ? C(0.05, 0.06, 0.035) : C(0.05, 0.04, 0.025), MAT.leather, () => V(0, -1, 0));
      loft([top[NV], under[NV]], peakTop.clone().multiplyScalar(0.7), MAT.leather, (p) => radial(p));
    }
    // the chin strap across the front of the band, buttoned at each side
    {
      const path = [];
      for (let k = 0; k <= 20; k++) { const th = -1.45 + (k / 20) * 2.9, p = out(bandAt(th, 0.15), 0.0012); path.push({ p, n: radial(p) }); }
      ribbon(M, path, { width: 0.0105, thick: 0.002, col: officer ? brown : leather, w: () => W, mat: MAT.leather });
      for (const e of [path[0], path[path.length - 1]]) stud(M, e.p.clone().addScaledVector(e.n, 0.0015), e.n, 0.0042, 0.0028, officer ? C(0.3, 0.19, 0.08) : brass, W);
    }
    // the badge: the gun on its wheel, the crown above, the scroll beneath
    {
      const metal = officer ? C(0.3, 0.19, 0.08) : brass;
      const front = out(bandAt(0, 0.7), 0.0016), n = V(0, 0, -1);
      const at = (x, y, z = 0) => front.clone().add(V(x, y, 0)).addScaledVector(n, z);
      tube(M, [[-0.017, 0.0015, 0.0019], [-0.004, 0.0025, 0.0024], [0.012, 0.003, 0.0028], [0.015, 0.003, 0.0028]].map(([x, y, r]) => ({ c: at(x, y, 0.0012), rx: r, rz: r, w: W, col: metal })), { segs: 8, mat: MAT.brass, cap0: true, cap1: true });
      blob(M, at(0.004, -0.0035, 0.0006), 0.0068, 0.0068, 0.0016, { w: W, col: metal, mat: MAT.brass, segU: 14, segV: 6 });
      blob(M, at(0, 0.0135, 0.0005), 0.0068, 0.0055, 0.002, { w: W, col: metal, mat: MAT.brass, segU: 12, segV: 6, shape: (p) => { if (p.y < 0) p.y *= 0.4; return p; } });
      stud(M, at(0, 0.0195, 0.001), n, 0.0018, 0.0015, metal, W);
      tube(M, [-0.018, -0.009, 0, 0.009, 0.018].map((x) => ({ c: at(x, -0.0125 + 0.0025 * (x / 0.018) ** 2, 0.0004), rx: 0.0028, rz: 0.0009, w: W, col: metal })), { segs: 6, mat: MAT.brass });
    }
  }
  const g = M.geometry();
  weather(g, M, opts, officer);
  return g;
}

// ---- wear ----
// The cloth is faded where the sun and the weather have caught it, across the shoulders and the tops of the
// arms and thighs; the boots and puttees carry the ground of the map, thickest at the boots and splashed up
// the puttees; and the knee a man kneels on (and less so the other) is caked with it. ASSUMED throughout:
// the amounts, and the ground's colour (the summer map's dry dust, the spring map's chalky mud, the hills'
// pale dust).
const hash3 = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, c, t) => a + (c - a) * t;
  const h = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
function weather(g, M, opts, officer) {
  const matOf = new Int8Array(M.n).fill(-1);
  M.idx.forEach((list, m) => { for (const i of list) matOf[i] = m; });
  const P = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color;
  const ground = MAP.dry ? C(0.2, 0.16, 0.105) : MAP.id === 'downs' ? C(0.125, 0.115, 0.095) : C(0.11, 0.085, 0.055);
  const wet = MAP.id === 'downs' ? 0.7 : 0.5;   // (the spring map's mud is thicker than the summer's dust)
  const seed = (opts.skin ?? 0.5) * 31.7 + (opts.build ?? 0.5) * 17.3 + (opts.hair ?? 0.5) * 7.1;
  const kneeZ = -0.072, knees = [1, -1].map((s) => ({ x: s * 0.097, k: opts.kneel === (s > 0 ? 'R' : 'L') ? 0.85 : 0.3 }));
  const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), grey = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const m = matOf[i];
    if (m < 0 || m === MAT.skin || m === MAT.brass) continue;
    p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); c.fromBufferAttribute(Cc, i);
    if (m === MAT.serge || m === MAT.canvas) {
      // faded: lighter and greyer where it faces the sky, more on the shoulders than lower down
      const f = Math.max(0, n.y) * (0.5 + 0.5 * sstep(0.8, 1.42, p.y)) * (0.75 + 0.5 * vnoise(p.x * 18 + seed, p.y * 18, p.z * 18)) * (officer ? 0.5 : 1);
      const l = (c.r + c.g + c.b) / 3;
      c.multiplyScalar(1 + 0.22 * f).lerp(grey.setRGB(l, l, l).multiplyScalar(1 + 0.22 * f), 0.25 * f);
    }
    if (p.y < 0.62) {
      // the ground: up from the soles, in splashes
      const splash = vnoise(p.x * 55 + seed, p.y * 55, p.z * 55) * 0.65 + vnoise(p.x * 140, p.y * 140 + seed, p.z * 140) * 0.35;
      let k = sstep(0.42, 0.02, p.y) ** 1.6 * sstep(0.42, 0.68, splash + 0.1 * sstep(0.06, 0.0, p.y));
      if (m === MAT.leather) k *= 0.55 + 0.45 * sstep(0.05, 0.015, p.y);   // (on the boots, caked along the welt, patchy above)
      // and the knees, on the front
      for (const kn of knees) {
        const d = Math.hypot(p.x - kn.x, p.y - 0.49, (p.z - kneeZ) * 0.7);
        k = Math.max(k, kn.k * Math.exp(-(d * d) / (2 * 0.028 * 0.028)) * sstep(0.25, 0.6, splash) * sstep(0.1, -0.5, n.z));
      }
      if (officer) k *= 0.4;   // (his boots cleaned by his servant)
      c.lerp(ground, Math.min(0.7, k * wet));
    }
    Cc.setXYZ(i, c.r, c.g, c.b);
  }
  Cc.needsUpdate = true;
}

// The head: an ellipsoid modelled into a skull and face (front −z), with eyes, lids, brows and ears.
// The mesh is finer over the face than over the crown and the back (which the helmet hides), so that the
// nose, lips and eyes have room for their shape. Morphs: blink (lids down), mouth (jaw dropped, mouth
// open), squint (brows down, cheeks and lower lids up), grimace (mouth drawn back).
const HEAD_C = V(0, 1.622, -0.012);   // (a centimetre lower than first built: the neck read too long)
const HR = { x: 0.08, y: 0.108, z: 0.097 };
const smax = (a, c, k) => (a + c + Math.sqrt((a - c) * (a - c) + k * k)) / 2;
const smin = (a, c, k) => (a + c - Math.sqrt((a - c) * (a - c) + k * k)) / 2;
// the eyeballs (relative to the head's centre; x for the right eye, mirrored for the left)
const EYE = { x: 0.032, y: 0.0115, z: -0.0727, r: 0.0108 };
// the top of the neck, where it meets the head (relative to the head's centre)
const NECK = { z: 0.02, rx: 0.06, rz: 0.058 };
const MOUSTACHE = { on: false };   // set while the head of a man with a moustache is built
// the opening between the lids, round the centre of the eye: an almond, its outer corner a little higher.
// dx outward from the eye's centre. The upper lid's edge, the lower's, and 0…1 inside.
const lidUp = (dx) => { const u = dx / 0.0128; return Math.abs(u) >= 1 ? 0 : 0.0049 * Math.pow(1 - u * u, 0.75) + 0.0008 * u; };
const lidLo = (dx) => { const u = dx / 0.0128; return Math.abs(u) >= 1 ? 0 : -0.0036 * Math.pow(1 - u * u, 0.9) + 0.0008 * u; };
const almond = (dx, dy) => (Math.abs(dx) >= 0.0128 ? 0 : sstep(lidLo(dx) - 0.0007, lidLo(dx) + 0.0007, dy) * (1 - sstep(lidUp(dx) - 0.0007, lidUp(dx) + 0.0007, dy)));
// where the hair begins, by the angle round the head from the front (short back and sides: well up at
// the temples, a short sideburn in front of the ear, down to the nape behind)
const HAIRLINE = [[0, 0.074], [0.7, 0.064], [1.12, 0.046], [1.24, 0.036], [1.38, -0.004], [1.54, -0.004], [1.72, 0.028], [2.05, 0.018], [2.6, -0.024], [3.15, -0.036]];
function hairline(az) {
  const a = Math.abs(az);
  for (let i = 0; i < HAIRLINE.length - 1; i++) {
    const [a0, h0] = HAIRLINE[i], [a1, h1] = HAIRLINE[i + 1];
    if (a <= a1) return h0 + (h1 - h0) * sstep(a0, a1, a);
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}
const hairAt = (p) => { const az = Math.atan2(p.x, -p.z), soft = 0.004 + 0.014 * sstep(1.9, 2.8, Math.abs(az)); return sstep(-soft, soft, p.y - hairline(az)); };
// a full moustache over the upper lip, its ends drooping (0…1)
const moustache = (nx, y) => {
  const u = nx / 0.029, top = -0.0372 - 0.006 * u * u, bot = -0.0492 - 0.007 * Math.pow(u, 2.5);
  return u >= 1.15 ? 0 : (1 - sstep(top - 0.0012, top + 0.0012, y)) * sstep(bot - 0.0012, bot + 0.0012, y) * (1 - sstep(0.85, 1.12, u));
};
// how much of the face's modelling applies here: 1 on the face, 0 at the sides and back
const faceness = (p) => {
  const h = Math.hypot(p.x / HR.x, p.z / HR.z);
  return h < 1e-4 ? 0 : sstep(0.35, 0.85, -(p.z / HR.z) / h);
};

// p: a point on the ellipsoid, relative to the head's centre → that point of the head
function headShape(p0) {
  const p = p0.clone(), y = p0.y, nx = Math.abs(p0.x), front = faceness(p0), g = gauss, hyp = Math.hypot;
  // the skull fuller behind, the forehead sloping back to the crown
  if (p.z > 0) p.z *= 1.06;
  p.z += 0.008 * sstep(0.035, 0.1, y) * front;
  // the lower face narrower than the skull; temples a little hollow; cheekbones wide
  p.x *= 1 - 0.13 * sstep(-0.015, -0.085, y) * (0.3 + 0.7 * front);
  p.x *= 1 - 0.05 * g(y - 0.035, 0.02) * g(p.z + 0.055, 0.025);
  p.x *= 1 + 0.045 * g(y + 0.005, 0.016) * g(p.z + 0.045, 0.022);
  // the underside: the line of the jaw, from under the chin back to the neck
  // (only at the front and under the chin: behind, the skull curves in to the neck instead)
  const hz = Math.hypot(p0.x / HR.x, p0.z / HR.z), back = hz < 1e-4 ? 1 : sstep(-0.15, 0.55, (p0.z / HR.z) / hz);
  const jaw = -0.103 + Math.min(0.085, Math.max(0, p.z + 0.06)) * 0.62;
  p.y += (smax(p.y, jaw, 0.012) - p.y) * (1 - back);
  // the nape: below the ears the back and sides of the skull narrow smoothly to the neck
  const kN = sstep(0.008, -0.045, y) * back;
  if (kN > 0) {
    const dx = p.x, dz = p.z - NECK.z, e = Math.hypot(dx / NECK.rx, dz / NECK.rz) || 1, f = 1.004 - 0.1 * sstep(-0.047, -0.064, y);
    p.x += (dx / e * f - p.x) * kN;
    p.z += (NECK.z + dz / e * f - p.z) * kN;
  }
  // the face, standing forward of the ellipsoid (D, in metres)
  let D = 0;
  D += 0.006 * g(y - 0.03, 0.008) * g(nx - 0.026, 0.03);                 // brow ridge
  D += 0.003 * g(y - 0.026, 0.006) * g(nx, 0.008);                       // between the brows
  D -= 0.006 * g(hyp((nx - 0.032) / 1.3, y - 0.008), 0.013);             // the hollow of the eye socket
  D += 0.006 * g(hyp(nx - 0.048, y + 0.014), 0.015);                     // cheekbones
  D += 0.004 * g(hyp(nx - 0.03, y + 0.035), 0.016);                      // cheeks
  // the nose: a narrow bridge from between the eyes, rising to a rounded tip, the wings of the nostrils
  const tip = -0.026, t = THREE.MathUtils.clamp((0.016 - y) / (0.016 - tip), 0, 1);
  let P = (0.0055 + 0.0125 * t) * sstep(0.028, 0.012, y) * (1 - sstep(tip - 0.001, tip - 0.019, y));
  P += 0.003 * g(y - tip, 0.0055);
  const wN = 0.006 + 0.0055 * sstep(0.008, tip, y);
  D += P * Math.exp(-((nx / wN) ** 2) * 1.7);
  D += 0.005 * g(hyp((nx - 0.011) / 1.1, y - tip + 0.006), 0.0048);      // the wings
  // round the mouth: the muzzle, the groove above the lip, the lips and the line between them
  D += 0.007 * g(hyp(nx / 1.5, y + 0.054), 0.021);
  D += 0.0012 * g(y + 0.042, 0.005) * g(nx - 0.0045, 0.0018);
  D += 0.0028 * g(y + 0.0505, 0.0033) * g(nx, 0.016) * (1 - 0.3 * g(nx, 0.003));
  D += 0.0034 * g(y + 0.062, 0.0042) * g(nx, 0.014);
  D -= 0.0024 * g(y + 0.0565, 0.0013) * g(nx, 0.02);
  D -= 0.0028 * g(y + 0.073, 0.0045) * g(nx, 0.018);                     // under the lower lip
  D += 0.008 * g(hyp(nx / 1.45, y + 0.088), 0.013);                      // the chin
  // the lower face carried forward (the jaw and teeth), so the profile is upright, not an egg's
  D += 0.026 * sstep(-0.02, -0.088, y) * Math.max(0, 1 - (nx / 0.075) ** 2);
  p.z -= D * front;
  // the eyes: the lids lie over the eyeball (it shows through them), and part in an almond to show it
  {
    const s = Math.sign(p0.x) || 1, dx = p0.x - s * EYE.x, dy = y - EYE.y, r2 = dx * dx + dy * dy, R = EYE.r + 0.0016;
    if (r2 < 0.02 * 0.02 && p0.z < -0.04) {
      const lidZ = r2 < R * R ? EYE.z - Math.sqrt(R * R - r2) : EYE.z;
      const ballZ = EYE.z - Math.sqrt(Math.max(0, EYE.r * EYE.r - r2));
      const z1 = smin(p.z, lidZ, 0.002);
      p.z = z1 + (ballZ + 0.0008 - z1) * almond(dx * s, dy);
    }
  }
  // hair stands a little proud of the scalp, and a moustache of the lip
  if (MOUSTACHE.on) p.z -= 0.0018 * moustache(nx, y) * front;
  const h = hairAt(p0);
  if (h > 0) p.multiplyScalar(1 + 0.012 * h);
  return p;
}

function head(M, { skin, lips, hair, opts }) {
  const ctr = HEAD_C, W = [[b.head, 1]];
  MOUSTACHE.on = !!opts.moustache;
  const front = (p) => faceness(p);
  const helmet = (opts.hat || 'helmet') === 'helmet' || NATION.id === 'french';
  // the point of the face in front of (x, y), relative to the centre, and the face's normal there
  const ell = (x, y) => V(x, y, -HR.z * Math.sqrt(Math.max(0, 1 - (x / HR.x) ** 2 - (y / HR.y) ** 2)));
  const onFace = (x, y) => headShape(ell(x, y));
  const faceN = (x, y) => { const e = 0.002, a = onFace(x + e, y).sub(onFace(x - e, y)), c = onFace(x, y + e).sub(onFace(x, y - e)); return c.cross(a).normalize(); };

  const colour = (p) => {
    const f = front(p), nx = Math.abs(p.x), y = p.y;
    // weather-beaten: cheeks, nose and ears ruddier than the rest; darker under the eyes and in the sockets
    const flush = gauss(Math.hypot(nx - 0.045, y + 0.018), 0.018) * f + gauss(Math.hypot(nx, y + 0.024), 0.011) * f * 0.9;
    let c = skin.clone().lerp(C(skin.r * 1.06, skin.g * 0.66, skin.b * 0.64), Math.min(1, flush) * 0.5);
    c.multiplyScalar(1 - 0.16 * gauss(Math.hypot((nx - 0.032) / 1.3, y - 0.006), 0.011) * f);
    // the eyes: lashes along the upper lid, its crease, the lower lid's rim
    if (f > 0.5) {
      const s = Math.sign(p.x) || 1, dx = (p.x - s * EYE.x) * s, dy = y - EYE.y;
      if (Math.abs(dx) < 0.014) {
        const up = lidUp(dx), lo = lidLo(dx), along = 1 - sstep(0.009, 0.0135, Math.abs(dx));
        c.lerp(C(0.02, 0.015, 0.011), 0.85 * along * gauss(dy - up - 0.0004, 0.0009));
        c.multiplyScalar(1 - 0.22 * along * gauss(dy - up - 0.0045, 0.0018));
        c.lerp(C(skin.r * 0.9, skin.g * 0.6, skin.b * 0.6), 0.5 * along * gauss(dy - lo + 0.0006, 0.0009));
      }
    }
    // light thrown up from the chest and cheeks into the shade under the nose and on the upper lip
    if (f > 0.5) c.multiplyScalar(1 + 0.35 * gauss(Math.hypot(nx / 1.6, y + 0.036), 0.007) + 0.15 * gauss(Math.hypot(nx / 1.5, y + 0.044), 0.008));
    // the nostrils, under the tip
    if (f > 0.5) c.multiplyScalar(1 - 0.22 * gauss(Math.hypot((nx - 0.0065) / 1.4, y + 0.0345), 0.0022));
    // lips: the upper with its bow, the lower fuller
    const bow = -0.047 - 0.0016 * Math.cos(Math.min(1, nx / 0.008) * Math.PI);
    const lipW = 0.021;
    const inLips = y < bow && y > -0.0675 + 0.004 * (nx / lipW) ** 2 && nx < lipW;
    if (f > 0.5) {
      const k = inLips ? 1 - sstep(lipW * 0.75, lipW, nx) : 0;
      c.lerp(lips, k * 0.85);
    }
    // a day's stubble on the jaw, chin and upper lip
    if (opts.stubble) c.lerp(C(skin.r * 0.7, skin.g * 0.7, skin.b * 0.78), (0.1 * sstep(-0.043, -0.05, y) + 0.12 * sstep(-0.06, -0.075, y)) * sstep(0.05, 0.4, f + 0.25) * (inLips ? 0 : 1));
    // the moustache
    if (opts.moustache && f > 0.5) c.lerp(hair, 0.9 * moustache(nx, y));
    // hair: thick on top, clipped close at the back and sides (the skin shows through)
    const h = hairAt(p);
    if (h > 0) c.lerp(hair, h * (y > 0.04 ? 0.97 : 0.86));
    // the brim of the helmet shades the brow and eyes
    if (helmet) c.multiplyScalar(1 - 0.1 * sstep(-0.03, 0.03, y) * sstep(0.0, 0.5, f));
    return c;
  };
  const morph = (p) => {
    const f = sstep(0.2, 0.7, -p.z / HR.z), nx = Math.abs(p.x);
    // mouth: the jaw drops below the mouth line
    const jaw = sstep(-0.054, -0.064, p.y) * sstep(0.0, 0.5, f + 0.3);
    const mouth = V(0, -0.013 * jaw, 0.004 * jaw);
    // squint: brows down, cheeks up
    const brow = gauss(p.y - 0.03, 0.011) * f * sstep(0.004, 0.02, nx);
    const cheek = gauss(Math.hypot(nx - 0.042, p.y + 0.012), 0.012) * f;
    const squint = V(-Math.sign(p.x) * 0.002 * brow, -0.004 * brow + 0.0035 * cheek, -0.001 * cheek);
    // grimace: the corners of the mouth drawn back and out
    const corner = gauss(Math.hypot(nx - 0.024, p.y + 0.0565), 0.009) * f;
    const grimace = V(Math.sign(p.x) * 0.005 * corner, 0.0025 * corner, 0.005 * corner);
    return [null, mouth, squint, grimace];
  };
  // the head: rows from crown to chin and columns round it, both closer together over the face
  {
    const segU = 72, segV = 62, rows = [], vc = 0.525;
    const warpU = (s) => s - 0.66 * Math.sin(2 * Math.PI * s) / (2 * Math.PI);
    const warpV = (v) => v - 0.7 / (2 * Math.PI) * (Math.sin(2 * Math.PI * (v - vc)) + Math.sin(2 * Math.PI * vc));
    for (let j = 0; j <= segV; j++) {
      const ph = warpV(j / segV) * Math.PI, row = [];
      for (let i = 0; i <= segU; i++) {
        const th = warpU(i / segU) * Math.PI * 2;
        const p0 = V(Math.sin(ph) * Math.sin(th) * HR.x, Math.cos(ph) * HR.y, -Math.sin(ph) * Math.cos(th) * HR.z);
        const p = headShape(p0);
        row.push(M.vert(p.clone().add(ctr), colour(p), W, (th / (2 * Math.PI)) * Math.PI * (HR.x + HR.z), (ph / Math.PI) * Math.PI * HR.y, morph(p)));
      }
      rows.push(row);
    }
    for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
      const a = rows[j][i], c = rows[j][i + 1], d = rows[j + 1][i], e = rows[j + 1][i + 1];
      M.tri(MAT.skin, a, c, d); M.tri(MAT.skin, c, e, d);
    }
  }
  const at = (d) => { const p = d.clone().normalize(); return headShape(p.divideScalar(Math.hypot(p.x / HR.x, p.y / HR.y, p.z / HR.z))).add(ctr); };

  // the mouth: dark, opening as the jaw drops (a thin line when closed), the upper teeth behind the lip
  const mc = onFace(0, -0.0565).add(ctr);
  blob(M, mc.clone().add(V(0, 0, 0.0012)), 0.0175, 0.0013, 0.004, { w: W, col: C(0.05, 0.012, 0.01), mat: MAT.skin, segU: 12, segV: 4,
    morph: (p) => [null, V(0, p.y * 4 - 0.0062, 0.0012), null, V(p.x * 0.3, 0.001, 0)] });
  blob(M, mc.clone().add(V(0, 0.0022, 0.0045)), 0.0135, 0.0032, 0.004, { w: W, col: C(0.42, 0.39, 0.32), mat: MAT.skin, segU: 12, segV: 5 });

  // eyes: the eyeball sunk in its socket, the iris (blue-grey or brown) and pupil, and the lids
  const brownEyed = (opts.hair ?? 0.5) < 0.45;
  const irisC = brownEyed ? C(0.07, 0.04, 0.02) : C(0.1, 0.13, 0.15);
  for (const s of [-1, 1]) {
    const re = EYE.r, ec = V(s * EYE.x, EYE.y, EYE.z).add(ctr);
    blob(M, ec, re, re, re, { w: W, col: C(0.58, 0.54, 0.48), mat: MAT.skin, segU: 24, segV: 14 });
    // the iris and pupil: a cap on the front of the eyeball
    const X = V(1, 0, 0);
    blob(M, ec, re * 1.012, re * 1.012, re * 1.012, { w: W, mat: MAT.skin, segU: 20, segV: 5, v0: 0, v1: 0.165,
      shape: (p) => p.applyAxisAngle(X, -Math.PI / 2),
      col: (p) => { const a = Math.acos(THREE.MathUtils.clamp(-p.z / (re * 1.012), -1, 1)); return a < 0.19 ? C(0.008, 0.007, 0.006) : a > 0.44 ? irisC.clone().multiplyScalar(0.45) : irisC; } });
    // the upper lid, closing over the eye to blink: open, it lies under the skin of the lid, only its
    // lashed edge showing at the top of the opening
    const rl = re + 0.0009, edge = Math.acos(lidUp(0) / rl);
    blob(M, ec, rl, rl, rl, { w: W, mat: MAT.skin, segU: 24, segV: 9, v0: 0.0, v1: edge / Math.PI,
      morph: (p) => [p.clone().applyAxisAngle(X, -1.25).sub(p), null, p.clone().applyAxisAngle(X, -0.42).sub(p), null],
      col: (p) => (Math.acos(THREE.MathUtils.clamp(p.y / rl, -1, 1)) > edge - 0.12 ? C(0.018, 0.013, 0.01) : skin.clone().multiply(C(0.58, 0.52, 0.52))),
      shape: (p) => { if (p.z > 0) p.z *= 0.3; return p; } });
  }

  // eyebrows: a strip of hair lying on the brow ridge, thick at the inner end, drawn down by a squint
  for (const s of [-1, 1]) {
    const N = 9, rowsB = [];
    for (let k = 0; k <= N; k++) {
      const u = k / N, x = s * (0.013 + u * 0.037), y = 0.027 + 0.0055 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - 0.004 * u;
      const c = onFace(x, y), n = faceN(x, y), up = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
      const wd = 0.0042 * (1 - 0.55 * u) + 0.0012;
      const sq = V(-s * 0.002, -0.0045 - (u < 0.4 ? 0.0015 : 0), 0.001);
      rowsB.push([-1, 0, 1].map((e) => M.vert(c.clone().addScaledVector(up, e * wd).addScaledVector(n, e === 0 ? 0.0016 : 0.0004).add(ctr), e === 0 ? hair.clone() : hair.clone().lerp(skin, 0.55), W, u, e, [null, null, sq, null])));
    }
    for (let k = 0; k < N; k++) for (let e = 0; e < 2; e++) {
      const n = faceN(s * 0.03, 0.03);
      M.triOut(MAT.skin, rowsB[k][e], rowsB[k + 1][e], rowsB[k + 1][e + 1], n); M.triOut(MAT.skin, rowsB[k][e], rowsB[k + 1][e + 1], rowsB[k][e + 1], n);
    }
  }

  // ears: the shell standing out from the head, set back and tipped back a little, its rim (the helix)
  // rolled over, the hollow of the bowl darker, the tragus in front of it and the lobe below
  for (const s of [-1, 1]) {
    const ear = skin.clone().lerp(C(skin.r * 1.06, skin.g * 0.7, skin.b * 0.68), 0.4);
    const base = at(V(s, 0.0, 0.14));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, s * 0.38, 0, 'YXZ'));
    // ear space: u forward (−z), v up, w out from the head
    const E = (u, v, w) => V(s * w, v, -u).applyQuaternion(q).add(base);
    blob(M, E(0.001, 0.0, 0.002), 0.0045, 0.028, 0.017, { w: W, mat: MAT.skin, segU: 14, segV: 10,
      col: (p) => (Math.hypot(p.y / 0.028 + 0.15, p.z / 0.017) < 0.55 ? ear.clone().multiplyScalar(0.55) : ear),
      shape: (p) => { const r = Math.hypot(p.y / 0.028, p.z / 0.017); p.x += s * 0.002 * r * r; return p.applyQuaternion(q); } });
    const helix = [];
    for (let k = 0; k <= 12; k++) {
      const a = (0.42 + k / 12 * 1.0) * Math.PI;
      helix.push({ c: E(Math.cos(a) * 0.0155, Math.sin(a) * 0.027, 0.0045 + 0.002 * Math.sin(k / 12 * Math.PI)), rx: 0.0034, rz: 0.0034, w: W, col: ear });
    }
    tube(M, helix, { segs: 8, mat: MAT.skin, cap0: true, cap1: true });
    blob(M, E(0.001, -0.0215, 0.0028), 0.0032, 0.0072, 0.0062, { w: W, col: ear, mat: MAT.skin, segU: 10, segV: 6, shape: (p) => p.applyQuaternion(q) });
    blob(M, E(-0.0125, -0.004, 0.002), 0.003, 0.0045, 0.0035, { w: W, col: ear, mat: MAT.skin, segU: 8, segV: 5, shape: (p) => p.applyQuaternion(q) });
  }
  return at;
}

// ---------------- materials ----------------
// Serge: a twill weave (diagonal ribs a few millimetres apart) with an uneven, slightly felted look, as a
// colour texture and as surface relief (normal map); a soft sheen, as wool has at a grazing light. Skin:
// fine pores and a little unevenness. Leather with a fine grain and a little polish; brass; the helmet's
// matt paint, gritty with sand; webbing and canvas.
function canvasTex(size, fn, normal = false, strength = 2) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size), h = new Float32Array(size * size);
  const rnd = mulberry(size * 7 + (normal ? 1 : 0));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = fn(x, y, rnd);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    if (normal) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength, l = Math.hypot(nx, ny, 1);
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    } else { const v = THREE.MathUtils.clamp(h[y * size + x], 0, 1) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; }
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (!normal) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function smoothNoise(size, cells, seed) {
  const r = mulberry(seed), grid = Array.from({ length: cells * cells }, () => r());
  return (x, y) => {
    const fx = (x / size) * cells, fy = (y / size) * cells, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    const g = (a, b) => grid[((b % cells + cells) % cells) * cells + ((a % cells + cells) % cells)];
    const s = (t) => t * t * (3 - 2 * t);
    return g(i, j) + (g(i + 1, j) - g(i, j)) * s(u) + (g(i, j + 1) - g(i, j)) * s(v) + (g(i, j) - g(i + 1, j) - g(i, j + 1) + g(i + 1, j + 1)) * s(u) * s(v);
  };
}
let MATS = null;
export function soldierMaterials() {
  if (MATS) return MATS;
  const N = 256;
  const felt = smoothNoise(N, 16, 3), felt2 = smoothNoise(N, 64, 5);
  // the weave: ribs running diagonally, every 6 texels (about 2½ mm at this scale)
  const weave = (x, y, r) => 0.5 + 0.5 * Math.sin(((x + y) / 6) * Math.PI * 2) * 0.6 + (felt2(x, y) - 0.5) * 0.5 + (r() - 0.5) * 0.25;
  const clothMap = canvasTex(N, (x, y, r) => 0.84 + weave(x, y, r) * 0.1 + (felt(x, y) - 0.5) * 0.12);
  const clothNrm = canvasTex(N, (x, y, r) => weave(x, y, r) * 0.6 + felt(x, y) * 0.4, true, 1.6);
  const pores = smoothNoise(N, 96, 9), blotch = smoothNoise(N, 10, 11);
  const skinMap = canvasTex(N, (x, y, r) => 0.9 + (blotch(x, y) - 0.5) * 0.12 + (r() - 0.5) * 0.04);
  const skinNrm = canvasTex(N, (x, y, r) => pores(x, y) * 0.7 + r() * 0.3, true, 0.8);
  for (const t of [clothMap, clothNrm]) t.repeat.set(9, 9);          // a tile every 11 cm
  for (const t of [skinMap, skinNrm]) t.repeat.set(26, 26);
  // webbing and canvas: the same weave, coarser and plainer
  const canvasMap = clothMap.clone(), canvasNrm = clothNrm.clone();
  for (const t of [canvasMap, canvasNrm]) { t.needsUpdate = true; t.repeat.set(5, 5); }
  // leather: a fine, uneven grain
  const leatherNrm = skinNrm.clone(); leatherNrm.needsUpdate = true; leatherNrm.repeat.set(22, 22);
  // the helmet's paint, with sand or sawdust mixed in
  const grit = smoothNoise(N, 128, 13);
  const gritNrm = canvasTex(N, (x, y, r) => grit(x, y) * 0.6 + r() * 0.4, true, 1.4);
  gritNrm.repeat.set(14, 4);
  MATS = [
    new THREE.MeshPhysicalMaterial({ vertexColors: true, map: clothMap, normalMap: clothNrm, normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.94, metalness: 0, sheen: 0.55, sheenRoughness: 0.75, sheenColor: NATION.id === 'french' ? new THREE.Color(0.45, 0.5, 0.56) : new THREE.Color(0.55, 0.5, 0.4) }),   // serge
    new THREE.MeshPhysicalMaterial({ vertexColors: true, map: skinMap, normalMap: skinNrm, normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.52, metalness: 0, sheen: 0.3, sheenRoughness: 0.45, sheenColor: new THREE.Color(0.7, 0.35, 0.28) }),    // skin
    new THREE.MeshPhysicalMaterial({ vertexColors: true, normalMap: leatherNrm, normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.6, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.55 }),                                               // leather
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.9 }),                                     // brass
    new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: gritNrm, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.8, metalness: 0.1 }),   // painted steel
    new THREE.MeshPhysicalMaterial({ vertexColors: true, map: canvasMap, normalMap: canvasNrm, normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.93, metalness: 0, sheen: 0.2, sheenRoughness: 0.8, sheenColor: new THREE.Color(0.5, 0.47, 0.4) }),       // webbing, canvas
  ];
  return MATS;
}

// Drawing sixteen guns without sixteen times the cost, and without changing how any of them look.
//
// bakeGun() merges each gun's fixed parts into one mesh per material on the part they ride on (the
// cradle, the barrel, the breech block…). Geometry and materials are exactly the originals: only the
// number of draw calls changes. Every build of a piece is identical, so the guns of one type can then
// be drawn together as instances (Instancer), each instance following its own gun's moving parts.
// Racks do the same for things laid out by every gun: rounds on the tarpaulins, spent cases, earthworks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grime } from './grime.js';

const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);

// A copy of a geometry in another space, indexed, with position / normal / uv only.
function prep(geo, matrix) {
  const pos = geo.attributes.position;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pos.clone());
  if (geo.attributes.normal) g.setAttribute('normal', geo.attributes.normal.clone());
  g.setAttribute('uv', geo.attributes.uv ? geo.attributes.uv.clone() : new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
  if (geo.index) g.setIndex(geo.index.clone());
  else { const idx = new Uint32Array(pos.count); for (let i = 0; i < idx.length; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  if (!g.attributes.normal) g.computeVertexNormals();
  g.applyMatrix4(matrix);
  if (matrix.determinant() < 0) {          // mirrored parts (the left wheel): keep the faces facing out
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
  }
  return g;
}
const keyOf = (o) => `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}|${o.renderOrder}`;

// Put a gun through its motions and note every part whose transform changes.
const TEST_STATES = [
  { qeDeg: 7, qeTarget: 7, drumDeg: 3, aosDeg: 1.5, aosTarget: 1.5, travDeg: 2, travTarget: 2, recoilPos: 0.4, breechT: 0.6, strikerT: 0.7, leverPull: 0.6, jumpAngle: 0.01 },
  { qeDeg: 12, qeTarget: 12, drumDeg: 9, aosDeg: -1, aosTarget: -1, travDeg: -3, travTarget: -3, recoilPos: 0.9, breechT: 0.95, strikerT: 1, leverPull: 1, jumpAngle: 0.02 },
  { breechT: 0.2, strikerT: 0.3, leverPull: 0.2, recoilPos: 0.1 },
  { breechT: 0.75, recoilPos: 0.6 },
];
function movingParts(gun) {
  const snap = new Map();
  gun.root.traverse((o) => snap.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
  const keys = [...new Set(TEST_STATES.flatMap(Object.keys))];
  const save = Object.fromEntries(keys.map((k) => [k, gun[k]]));
  const moving = new Set();
  for (const st of TEST_STATES) {
    Object.assign(gun, save, st);
    gun.update(0);
    gun.root.traverse((o) => {
      const s = snap.get(o);
      if (s && (!o.position.equals(s[0]) || !o.quaternion.equals(s[1]) || !o.scale.equals(s[2]))) moving.add(o);
    });
  }
  Object.assign(gun, save);
  gun.update(0);
  return moving;
}

// Merge every fixed mesh into its nearest moving (or show/hide-able) ancestor, one mesh per material.
// keep: nodes that must stay separate (their visibility or scale is changed at run time).
// Afterwards gun.drawn lists every mesh the gun draws, in a fixed order shared by all builds of it.
export function bakeGun(gun, keep = []) {
  const root = gun.root;
  const moving = movingParts(gun);
  const anchors = new Set([root, ...moving, ...keep]);
  root.traverse((o) => {
    if (!o.visible) anchors.add(o);                                   // may be shown later (the cutaway)
    if (o.isMesh && (o.children.length || Array.isArray(o.material) || o.isSkinnedMesh)) anchors.add(o);
  });
  root.updateMatrixWorld(true);
  const anchorOf = (o) => { let a = o.parent; while (!anchors.has(a)) a = a.parent; return a; };
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !anchors.has(o)) meshes.push(o); });
  const buckets = new Map();
  for (const mesh of meshes) {
    const a = anchorOf(mesh);
    _inv.copy(a.matrixWorld).invert();
    if (!buckets.has(a)) buckets.set(a, new Map());
    const bk = buckets.get(a), key = keyOf(mesh);
    if (!bk.has(key)) bk.set(key, { proto: mesh, geos: [] });
    const list = bk.get(key).geos;
    _m.multiplyMatrices(_inv, mesh.matrixWorld);
    if (mesh.isInstancedMesh) {
      const base = _m.clone();
      for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, _mi); list.push(prep(mesh.geometry, base.clone().multiply(_mi))); }
    } else list.push(prep(mesh.geometry, _m));
    mesh.parent.remove(mesh);
  }
  for (const [a, bk] of buckets) {
    const baked = [];
    for (const { proto, geos } of bk.values()) {
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!merged) continue;
      const mm = new THREE.Mesh(merged, proto.material);
      mm.castShadow = proto.castShadow; mm.receiveShadow = proto.receiveShadow; mm.renderOrder = proto.renderOrder;
      mm.name = 'baked';
      a.add(mm);
      baked.push(mm);
    }
    grime(gun, a, baked);   // (soot at the muzzle, mud on the wheels: src/grime.js)
  }
  gun.drawn = [];
  root.traverse((o) => { if (o.isMesh) gun.drawn.push(o); });
  return gun;
}

// A whole static object (an ammunition point, a round) as a list of parts in its own space.
export function bakeObject(obj) {
  obj.updateMatrixWorld(true);
  _inv.copy(obj.matrixWorld).invert();
  const buckets = new Map();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    _m.multiplyMatrices(_inv, o.matrixWorld);
    const add = (material, geo) => {
      const key = `${material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
      if (!buckets.has(key)) buckets.set(key, { material, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
      buckets.get(key).geos.push(geo);
    };
    if (Array.isArray(o.material)) {
      // a box with a stencilled lid: one part per material group
      const g = prep(o.geometry, _m);
      for (const grp of o.geometry.groups) {
        const sub = g.clone();
        sub.setIndex(new THREE.BufferAttribute(g.index.array.slice(grp.start, grp.start + grp.count), 1));
        add(mats[grp.materialIndex], sub);
      }
    } else if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _mi); add(o.material, prep(o.geometry, _m.clone().multiply(_mi))); }
    } else add(o.material, prep(o.geometry, _m));
  });
  return [...buckets.values()].map((b) => ({ ...b, geometry: b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false) }));
}

const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const BORE_LOD = 30;   // metres

// The guns of one type drawn together. Each member keeps its own (hidden) meshes and moving parts;
// the instances copy those parts' world matrices whenever the gun has moved. A member can be switched
// back to its own meshes (the gun in cutaway, whose materials are sectioned).
export class Instancer {
  constructor(scene, template, members) {
    this.members = members;
    this.own = members.map(() => false);
    this.parts = template.drawn.map((mesh) => {
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, members.length);
      im.castShadow = mesh.castShadow; im.receiveShadow = mesh.receiveShadow; im.renderOrder = mesh.renderOrder;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // a mirrored part keeps its winding the way three.js expects for a mirrored object
      mesh.updateWorldMatrix(true, false);
      im.userData.mirror = mesh.matrixWorld.determinant() < 0;
      if (im.userData.mirror) { im.matrix.copy(MIRROR); im.matrixAutoUpdate = false; }
      scene.add(im);
      return im;
    });
    // every member shares the template's geometry, and its own meshes are only drawn when asked for
    for (const g of members) {
      if (g.drawn.length !== template.drawn.length) throw new Error('gun builds differ');
      g.drawn.forEach((mesh, i) => {
        const t = template.drawn[i].geometry;
        if (mesh.geometry !== t && mesh.geometry.attributes.position.count === t.attributes.position.count) { mesh.geometry.dispose(); mesh.geometry = t; }
        mesh.layers.set(1);
      });
    }
    this.dirty = members.map(() => true);
    // the rifled bore is only drawn for a gun near the camera: from further off you can't see into it
    this.lod = template.drawn.map((mesh) => (mesh.material.name === 'bore' ? BORE_LOD * BORE_LOD : 0));
    this.near = members.map(() => true);
  }
  setOwn(k, on) {
    this.own[k] = on;
    for (const mesh of this.members[k].drawn) mesh.layers.set(on ? 0 : 1);
    this.dirty[k] = true;
  }
  // call after world matrices are up to date
  update(cam) {
    let any = false;
    const put = (im, j, mesh) => im.setMatrixAt(j, im.userData.mirror ? _m.multiplyMatrices(MIRROR, mesh.matrixWorld) : mesh.matrixWorld);
    for (let k = 0; k < this.members.length; k++) {
      const e = this.members[k].root.matrixWorld.elements;
      const near = (e[12] - cam.x) ** 2 + (e[13] - cam.y) ** 2 + (e[14] - cam.z) ** 2 < BORE_LOD * BORE_LOD;
      if (near !== this.near[k]) { this.near[k] = near; this.dirty[k] = true; }
      if (!this.dirty[k]) continue;
      this.dirty[k] = false; any = true;
      const drawn = this.members[k].drawn;
      for (let i = 0; i < this.parts.length; i++) {
        if (this.lod[i]) continue;
        if (this.own[k] || !shown(drawn[i])) this.parts[i].setMatrixAt(k, ZERO); else put(this.parts[i], k, drawn[i]);
      }
    }
    if (!any) return;
    // (the bores of the guns near the camera only, packed at the front: the rest not drawn at all)
    for (let i = 0; i < this.parts.length; i++) {
      const im = this.parts[i];
      if (this.lod[i]) { let n = 0; this.members.forEach((g, k) => { if (!this.own[k] && this.near[k] && shown(g.drawn[i])) put(im, n++, g.drawn[i]); }); im.count = n; }
      im.instanceMatrix.needsUpdate = true;
    }
  }
}

// Many copies of one static object, each placed by a world matrix (or hidden).
export class Rack {
  constructor(scene, parts, capacity) {
    this.capacity = capacity;
    this.meshes = parts.map((p) => {
      const im = new THREE.InstancedMesh(p.geometry, p.material, capacity);
      im.castShadow = p.cast; im.receiveShadow = p.receive;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < capacity; i++) im.setMatrixAt(i, ZERO);
      scene.add(im);
      return im;
    });
    this.used = 0;
    this.top = 0;                     // instances above this have never been used, so aren't drawn
    for (const im of this.meshes) im.count = 0;
    this.changed = false;
  }
  set(i, matrix) {
    for (const im of this.meshes) im.setMatrixAt(i, matrix || ZERO);
    if (matrix && i >= this.top) this.top = i + 1;
    this.changed = true;
  }
  // a ring of slots, for things that pile up (spent cases): the oldest is reused
  push(matrix) { const i = this.used % this.capacity; this.used++; this.set(i, matrix); return i; }
  flush() {
    if (!this.changed) return;
    this.changed = false;
    for (const im of this.meshes) { im.count = this.top; im.instanceMatrix.needsUpdate = true; }
  }
}

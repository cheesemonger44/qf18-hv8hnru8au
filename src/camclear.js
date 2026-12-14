// How close the camera is to a gun's surfaces: each mesh under the gun's root is sampled once, evenly by area,
// about every 3 cm, and the nearest sample found each frame (meshes whose bounding sphere is further than the
// best so far are skipped). main.js uses it to bring the near plane in, so a sight or a lever the camera is
// beside isn't cut away, and to stop the camera passing into the gun.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

const SPACING = 0.03, MAXPTS = 20000;
const cache = new WeakMap();
const v = new THREE.Vector3(), c = new THREE.Vector3(), lp = new THREE.Vector3(), inv = new THREE.Matrix4();

function sample(root) {
  const list = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
    const s = new MeshSurfaceSampler(o).build();
    const area = s.distribution ? s.distribution[s.distribution.length - 1] : 0;
    if (!area) return;
    const n = THREE.MathUtils.clamp(Math.round(area / (SPACING * SPACING)), 4, MAXPTS);
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { s.sample(v); pts.set([v.x, v.y, v.z], i * 3); }
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    list.push({ o, pts, n });
  });
  return list;
}

// the distance from p (world) to the nearest surface of the gun under root, up to max
export function clearance(root, p, max = 2) {
  if (!root) return max;
  let list = cache.get(root);
  if (!list) { list = sample(root); cache.set(root, list); }
  let best = max;
  for (const e of list) {
    const o = e.o;
    if (!o.visible || !o.parent) continue;
    const bs = o.geometry.boundingSphere, sc = o.matrixWorld.getMaxScaleOnAxis();
    c.copy(bs.center).applyMatrix4(o.matrixWorld);
    if (c.distanceTo(p) - bs.radius * sc > best) continue;
    // in the mesh's own frame (scaled meshes: the distance taken back to the world's after)
    inv.copy(o.matrixWorld).invert(); lp.copy(p).applyMatrix4(inv);
    let b2 = Infinity; const P = e.pts;
    for (let i = 0; i < P.length; i += 3) {
      const dx = P[i] - lp.x, dy = P[i + 1] - lp.y, dz = P[i + 2] - lp.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < b2) b2 = d2;
    }
    const d = Math.sqrt(b2) * sc;
    if (d < best) best = d;
  }
  return best;
}

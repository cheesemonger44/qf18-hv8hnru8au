// Soot and mud on the guns. Each round's blast blackens the muzzle and the last half-metre of the barrel
// behind it, a gun in action for days going dull black there through its paint; and the wheels of a gun
// brought up across the fields carry dried mud caked on their tyres and felloes. (So in the photographs of
// guns in action; how far back the soot reaches, and the mud, ASSUMED: docs/ground-notes.md, "The guns'
// own wear".) Worked out for each pixel from where it lies on the part (the baked geometry is in the part's
// own space, src/bake.js), with the muzzle's place or the wheel's radius carried on every vertex; drawn with
// copies of the materials so nothing else is touched, the copies following their originals into the cutaway.
import * as THREE from 'three';

const COPIES = new Map(), _v = new THREE.Vector3();

function grimed(mat) {
  let c = COPIES.get(mat);
  if (c) return c;
  c = mat.clone();
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  c.onBeforeCompile = (sh, r) => {
    prev.call(c, sh, r);
    // aGrime: xyz the muzzle and w ±1 (soot; the way the bore points along z), or x the wheel's radius and w 2 (mud)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aGrime; varying vec4 vGrime; varying vec3 vPart;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrime = aGrime; vPart = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGrime; varying vec3 vPart;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float gSoot = 0.0, gMud = 0.0;
        if (abs(vGrime.w) < 1.5) {
          float d = (vGrime.z - vPart.z) * vGrime.w;
          gSoot = (1.0 - smoothstep(0.0, 0.55, d)) * step(-0.03, d) * step(length(vPart.xy - vGrime.xy), 0.4);
        } else if (vGrime.w > 1.5) gMud = smoothstep(0.6, 0.95, length(vPart.yz) / vGrime.x) * (0.6 + 0.4 * sin(atan(vPart.y, vPart.z) * 7.0 + sin(atan(vPart.y, vPart.z) * 3.0) * 2.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.045, 0.04), gSoot * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.24, 0.16), gMud * 0.85);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, max(gSoot, gMud));');
  };
  c.customProgramCacheKey = () => key.call(mat) + '|grime';
  c.userData.grimeOf = mat;
  COPIES.set(mat, c);
  return c;
}

// meshes: the baked meshes on `part`, their geometry in its space: soot on the barrel and whatever recoils
// with it, mud on a wheel (its radius: the furthest of all its meshes' points from the axle)
export function grime(gun, part, meshes) {
  const wheel = gun.wheels && gun.wheels.includes(part);
  let onBarrel = false;
  for (let o = part; o && !wheel; o = o.parent) if (o === gun.recoil) { onBarrel = true; break; }
  if (!wheel && !(onBarrel && gun.muzzle)) return;
  let v;
  if (wheel) {
    let R = 0;
    for (const mesh of meshes) { const p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) R = Math.max(R, Math.hypot(p.getY(i), p.getZ(i))); }
    v = [R, 0, 0, 2];
  } else { const m = part.worldToLocal(gun.muzzle.getWorldPosition(_v)); v = [m.x, m.y, m.z, m.z < 0 ? -1 : 1]; }
  for (const mesh of meshes) {
    const n = mesh.geometry.attributes.position.count, g = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) g.set(v, i * 4);
    mesh.geometry.setAttribute('aGrime', new THREE.BufferAttribute(g, 4));
    const orig = mesh.material, c = grimed(orig);
    mesh.material = c;
    mesh.onBeforeRender = () => { if (c.clippingPlanes !== orig.clippingPlanes) { c.clippingPlanes = orig.clippingPlanes; c.needsUpdate = true; } };
  }
}

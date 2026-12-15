// The empties at each gun, growing as it fires: the fired cases thrown on a heap to be collected for return,
// and beside it what the rounds came up in, thrown down as each was taken out.
//   · The quick-firing guns leave a brass case for every round: the 18-pr's and the 4.5-in's, the 75's (its
//     350 mm case), the Rimailho's short case taken off the breech screw (src/heavy/drillrim.js). Heaps of
//     fired cases lie by the guns in the photographs of 1916 (AWM, empty cases beside an 18-pr at Pozières;
//     IWM, 18-pr cases from the bombardment of Fricourt; the heaps of 75 cases at Verdun); docs/ground-notes.md.
//     The B.L. heavies (6-in, 60-pr, de Bange) fire bag charges and leave none: only their emptied
//     cartridge boxes and powder cases.
//   · The packing: the 18-pr's and the 4.5-in's rounds in cane baskets, one to a round (src/batterystore.js),
//     and some in wooden boxes of four (the box at the ammunition point, src/gun.js); the 75's in wooden boxes
//     (ASSUMED: the French packing of 1916 has not been found); the Rimailho's shells in wicker baskets for two
//     (as the long 155's, FS-155L), its cases in boxes (ASSUMED).
// Where the heaps lie, how big each starts (a position some days in action, cleared at night now and then)
// and how big it may grow are ASSUMED. Each heap grows by what each round leaves (fired(id)).
import * as THREE from 'three';
import { H } from './ground.js';
import { lcg } from './util.js';
import { caneTexture } from './batterystore.js';

// per type: the case [radius, length] (none for a bag charge); its heap (u right, w back, from the gun); the
// packing: kind, [u, w], rounds to one; the heaps' size at the start and at most
const KIND = {
  qf18: { cs: [0.043, 0.295], heap: [-2.9, 2.6], packs: [['basket', [3.7, 4.3], 1, [0.57, 0.062]], ['box', [3.4, 5.6], 8, [0.62, 0.28, 0.66]]] },
  how45: { cs: [0.064, 0.1], heap: [-2.9, 2.6], packs: [['basket', [3.7, 4.3], 1, [0.5, 0.075]], ['box', [3.4, 5.6], 8, [0.6, 0.3, 0.62]]] },
  fr75: { cs: [0.0415, 0.35], heap: [-2.9, 2.6], packs: [['box', [3.6, 4.6], 3, [0.56, 0.24, 0.42]]] },
  rim155: { cs: [0.081, 0.17], heap: [-3.1, 2.0], packs: [['basket2', [3.1, 4.3], 2, [0.68, 0.2, 0.4]], ['box', [-2.7, 4.2], 4, [0.46, 0.3, 0.38]]] },
  how6: { packs: [['box', [-2.8, 4.0], 2, [0.56, 0.3, 0.42]]] },
  gun60: { packs: [['box', [3.0, 4.1], 6, [0.5, 0.3, 0.38]]] },
  bange155: { packs: [['box', [3.0, 4.0], 4, [0.5, 0.3, 0.4]]] },
};
const CAP = { case: 260, basket: 150, basket2: 70, box: 20 }, START = { case: 40, basket: 24, basket2: 10, box: 3 };

export function buildEmpties(parent, { brigade, heavies }) {
  const rand = lcg(1918), byId = new Map(), lists = { case: [], basket: [], basket2: [], box: [] };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  // the slots of a heap, filled in order: each lands on the heap as it stands, which spreads and rises as it
  // grows (a cone of loose things, its slope ASSUMED)
  const heap = (kind, at, n, size, spread, rise) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const R = spread[0] + spread[1] * Math.sqrt(i), a = rand() * 6.28, d = R * Math.sqrt(rand()), [x, z] = at(Math.cos(a) * d, Math.sin(a) * d * 0.8);
      const top = rise * Math.sqrt(i) * Math.max(0, 1 - (d / R) ** 2), y = H(x, z) + top;
      if (kind === 'case') {
        const [r, len] = size;
        q.setFromEuler(e.set(Math.PI / 2 + (rand() - 0.5) * (0.3 + top), rand() * 6.28, 0, 'YXZ'));   // (lying, the higher the more askew)
        out.push({ m: m4.compose(v.set(x, y + r * 0.95, z), q, sc.set(r, len, r)).clone(), c: 0.4 + rand() * 0.55 });
      } else if (kind === 'basket') {
        const [len, r] = size, flat = rand() < 0.3 ? 0.55 : 1;   // (some trodden flat)
        q.setFromEuler(e.set((rand() - 0.5) * 0.4, rand() * 6.28, (rand() - 0.5) * 0.5, 'YXZ'));
        out.push({ m: m4.compose(v.set(x, y + r * flat, z), q, sc.set(r, r * flat, len)).clone(), c: 0.7 + rand() * 0.45 });
      } else {
        const [w, h, dd] = size, side = rand() < 0.25;   // (a box on its side now and then; the others thrown down open)
        q.setFromEuler(e.set(side ? Math.PI / 2 : (rand() - 0.5) * 0.12, rand() * 6.28, (rand() - 0.5) * 0.12, 'YXZ'));
        out.push({ m: m4.compose(v.set(x, y + (side ? dd : h) / 2, z), q, sc.set(w, h, dd)).clone(), c: 0.6 + rand() * 0.5 });
      }
    }
    return out;
  };
  const addGun = (id, type, x0, z0, yaw) => {
    const K = KIND[type]; if (!K) return;
    const c = Math.cos(yaw), s = Math.sin(yaw), frame = (u0, w0) => (du, dw) => { const u = u0 + du, w = w0 + dw; return [x0 + u * c + w * s, z0 - u * s + w * c]; };
    const g = { n: 0, parts: [] };
    if (K.cs) g.parts.push({ list: 'case', per: 1, slots: heap('case', frame(...K.heap), CAP.case, K.cs, [0.3, 0.05], 0.028) });
    for (const [kind, at, per, size] of K.packs) {
      const big = kind === 'box';
      g.parts.push({ list: kind, per, slots: heap(kind, frame(...at), CAP[kind], size, big ? [0.45, 0.16] : [0.35, 0.075], big ? 0.06 : 0.03) });
    }
    for (const p of g.parts) { p.start = lists[p.list].length; lists[p.list].push(...p.slots); p.shown = START[p.list]; }
    byId.set(id, g);
  };
  for (const p of brigade ? brigade.pieces : []) addGun(p.id, p.type, p.x, p.z, 0);
  for (const p of heavies ? heavies.pieces : []) addGun(p.id, p.type, p.x, p.z, p.yaw);

  // the meshes: a case (a brass tube closed at the base: open-ended cylinder, base disc), a basket (a tapering
  // tube of cane, open at both ends), a basket for two (a wicker case), a box without its lid
  const brass = new THREE.MeshStandardMaterial({ color: 0x86662e, metalness: 0.75, roughness: 0.5 });
  const caseGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false).translate(0, 0.5, 0);
  const cane = caneTexture();
  const caneMat = new THREE.MeshStandardMaterial({ map: cane, roughness: 0.95, side: THREE.DoubleSide });
  const basketGeo = new THREE.CylinderGeometry(1, 0.5, 1, 8, 1, true).rotateX(Math.PI / 2);
  const wicker2 = new THREE.BoxGeometry(1, 1, 1);
  const boxGeo = (() => { const b = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); const P = b.attributes.position, keep = [];   // (the top face left off)
    for (let i = 0; i < P.count; i += 6) if (!(P.getY(i) > 0.49 && P.getY(i + 1) > 0.49 && P.getY(i + 2) > 0.49)) keep.push(i);
    const pick = (a, n) => new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from(a.array.slice(i * n, (i + 6) * n))), n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pick(P, 3)); g.setAttribute('normal', pick(b.attributes.normal, 3)); return g; })();
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3824, roughness: 1, side: THREE.DoubleSide });
  const meshes = {}, col = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const mk = (key, geo, mat, tint) => {
    const list = lists[key]; if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((sl, i) => { im.setMatrixAt(i, ZERO); im.setColorAt(i, tint(sl.c)); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false;   // (spread over the whole position)
    parent.add(im); meshes[key] = im;
  };
  // (fired brass dulls and darkens; the oldest at the bottom of the heap most)
  mk('case', caseGeo, brass, (k) => col.setRGB(k, k * 0.9, k * 0.74));
  mk('basket', basketGeo, caneMat, (k) => col.setRGB(k, k * 0.97, k * 0.92));
  mk('basket2', wicker2, caneMat, (k) => col.setRGB(k, k * 0.97, k * 0.92));
  mk('box', boxGeo, wood, (k) => col.setRGB(k, k * 0.96, k * 0.9));
  const show = (g) => {
    for (const p of g.parts) {
      const want = Math.min(CAP[p.list], START[p.list] + Math.floor(g.n / p.per)), im = meshes[p.list];
      for (let i = p.drawn || 0; i < want; i++) im.setMatrixAt(p.start + i, p.slots[i].m);
      if (want !== p.drawn) { p.drawn = want; im.instanceMatrix.needsUpdate = true; }
    }
  };
  for (const g of byId.values()) show(g);
  return {
    // a round fired: its case on the heap (or its cartridge's share of a box), its basket or its share of a box
    fired(id) { const g = byId.get(id); if (g) { g.n++; show(g); } },
    count: (id) => { const g = byId.get(id); return g ? Object.fromEntries(g.parts.map((p) => [p.list, p.drawn])) : null; },
  };
}

// Each field battery's ammunition, brought up at night from the wagon lines and dumped beside the track a
// little behind the guns: rounds in their cane shell baskets, stacked on bearers off the wet ground, in
// three piles under tarpaulins (the nearest half uncovered, being drawn from); and beside them the empties
// collected for salvage, a heap of fired cases and a heap of empty baskets.
//
// The basket (Everyday Lives in War, "Artillery shell baskets" and M. Crabb, "Dryad and the MERL artillery
// shell basket", 2017; docs/ground-notes.md): one round to a basket; a tapering tube of cane, open at both
// ends, woven on a mould to fit the round tight; the round put in at the wide end, so its cartridge base
// shows there, and its fuze at the narrow; most with a leather cuff round the wide end. Dryad's minutes give
// 22½ in long; the MERL example is 12 cm across the wide end and 6 cm the narrow. The 4.5-in howitzer's
// baskets ("howitzer" baskets are in the 1915 price list) are not described: drawn in proportion to its
// round, ASSUMED.
// How much: no figure has been found for the rounds kept at a battery position. Here, about a day's firing
// in an ordinary day of a long battle: some 110 rounds a gun (the 25th Division's 18-pounders averaged about
// that from July to November 1916), some 420 for the battery (ASSUMED). In the bombardment before the Somme
// some divisions fired 400–500 rounds a gun a day. The piles, the bearers and the tarpaulins are ASSUMED.
// The empties: heaps of fired 18-pounder cases, and their boxes, are in the photographs of 1916 (IWM, a dump
// of cases from the bombardment of Fricourt; AWM, empty cases beside a gun at Pozières); where they were
// heaped at a position is ASSUMED.
import * as THREE from 'three';
import { H } from './ground.js';
import { BATTERIES } from './positions.js';

const IN = 0.0254;
function caneTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b39462'; g.fillRect(0, 0, 64, 256);
  // the weave: rows of cane round the basket, the stakes along it showing through
  for (let y = 0; y < 256; y += 4) { g.fillStyle = `rgba(80,58,30,${0.25 + 0.15 * ((y / 4) % 2)})`; g.fillRect(0, y, 64, 1.4); }
  for (let x = 0; x < 64; x += 8) { g.fillStyle = 'rgba(70,50,25,0.35)'; g.fillRect(x, 0, 1.5, 256); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '60,45,25' : '210,190,150'},${0.12 + Math.random() * 0.15})`; g.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 5, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function canvasTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6248'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,36,26' : '140,130,100'},${0.08 + Math.random() * 0.12})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,32,20,0.2)'; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, 10 + Math.random() * 25, 6 + Math.random() * 15, Math.random() * 3, 0, 6.3); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(3, 3);
  return t;
}

export function buildBatteryStores(scene, layout) {
  const rand = (() => { let k = 4242; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; })();
  const cane = caneTexture(), tarpTex = canvasTexture();
  const mCane = new THREE.MeshStandardMaterial({ map: cane, roughness: 0.95, side: THREE.DoubleSide });
  const mLeather = new THREE.MeshStandardMaterial({ color: 0x3a2516, roughness: 0.8 });
  const mBrass = new THREE.MeshStandardMaterial({ color: 0xa8843c, roughness: 0.4, metalness: 0.8 });
  const mPrimer = new THREE.MeshStandardMaterial({ color: 0x2a221a, roughness: 0.6, metalness: 0.5 });
  const mFuze = new THREE.MeshStandardMaterial({ color: 0x8a7444, roughness: 0.45, metalness: 0.7 });
  const mWood = new THREE.MeshStandardMaterial({ color: 0x5a4532, roughness: 1 });
  const mTarp = new THREE.MeshStandardMaterial({ map: tarpTex, roughness: 0.95, side: THREE.DoubleSide });
  // a basket, lying along z with its wide end at +z (unit length and wide-end radius; scaled per kind): the
  // cane tube, the leather cuff, and in it the round: the brass base of the cartridge (and its primer) just
  // inside the wide end, the fuze's nose just inside the narrow
  const basketGeo = new THREE.CylinderGeometry(1, 0.5, 1, 10, 1, true).rotateX(Math.PI / 2);
  const cuffGeo = new THREE.CylinderGeometry(1.04, 1.04, 0.1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.45);
  const baseGeo = new THREE.CircleGeometry(0.8, 10).translate(0, 0, 0.485);
  const primerGeo = new THREE.CircleGeometry(0.16, 8).translate(0, 0, 0.488);
  const fuzeGeo = new THREE.SphereGeometry(0.42, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, -0.47);
  const per = 520, n = Object.keys(BATTERIES).length * per;
  const mk = (geo, mat, cast = true) => { const im = new THREE.InstancedMesh(geo, mat, n); im.count = 0; im.castShadow = cast; im.receiveShadow = true; scene.add(im); return im; };
  const baskets = mk(basketGeo, mCane), cuffs = mk(cuffGeo, mLeather), bases = mk(baseGeo, mBrass, false), primers = mk(primerGeo, mPrimer, false), fuzes = mk(fuzeGeo, mFuze, false);
  // the fired cases (brass tubes, a closed base) and their heap
  const cases = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), mBrass, Object.keys(BATTERIES).length * 320);
  cases.count = 0; cases.castShadow = true; cases.receiveShadow = true; scene.add(cases);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const basket = (x, y, z, yaw, len, rad, pitch = 0, roll = 0, loaded = true) => {
    q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ')); m4.compose(p.set(x, y, z), q, sc.set(rad, rad, len));
    baskets.setMatrixAt(baskets.count++, m4); cuffs.setMatrixAt(cuffs.count++, m4);
    if (loaded) { bases.setMatrixAt(bases.count++, m4); primers.setMatrixAt(primers.count++, m4); fuzes.setMatrixAt(fuzes.count++, m4); }
  };
  const group = new THREE.Group();
  for (const [b, bat] of Object.entries(BATTERIES)) {
    const s = layout.centres[b];
    const how = bat.type === 'how45';
    // a basket's length and its wide end's radius: 22½ in and 12 cm across (the 4.5-in's ASSUMED)
    const len = how ? 26 * IN : 22.5 * IN, rad = how ? 0.072 : 0.06;
    // beside the wagons' track, about 30 m behind the guns (the track as the ground's shader draws it, src/landscape.js)
    const along = 30, tx = s.x + 9 * Math.sin(along / 55 + s.x * 0.01) + along * 0.08 * Math.sin(s.x * 0.37);
    const baseX = tx + 5.5, baseZ = s.z + along, yaw = 0.08 * (rand() - 0.5);
    // three piles in a row beside the track, a few yards apart (the first half uncovered, in use)
    const L = 2.3, d = rad * 2 * 1.02, cols = Math.floor(L / d), LAYERS = 4;
    for (let pile = 0; pile < 3; pile++) {
      const cx = baseX + (pile - 1) * (L + 2.6) * Math.cos(yaw), cz = baseZ - (pile - 1) * (L + 2.6) * Math.sin(yaw);
      const gy = H(cx, cz);
      const rot = (lx, lz) => [cx + lx * Math.cos(yaw) + lz * Math.sin(yaw), cz - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
      // bearers: two baulks of timber under each row of the pile
      for (const lz of [-len * 0.85, -len * 0.2, len * 0.2, len * 0.85]) {
        const [bx, bz] = rot(0, lz);
        const g = new THREE.Mesh(new THREE.BoxGeometry(L + 0.3, 0.1, 0.12), mWood);
        g.position.set(bx, gy + 0.05, bz); g.rotation.y = yaw; g.castShadow = g.receiveShadow = true; group.add(g);
      }
      // two rows, back to back, the rounds' bases out on either side, each layer in the hollows of the one below
      for (const side of [1, -1]) for (let layer = 0; layer < LAYERS; layer++) {
        const k = cols - layer;
        for (let i = 0; i < k; i++) {
          const lx = (i - (k - 1) / 2) * d, ly = 0.1 + rad * 0.85 + layer * rad * 1.65;
          const [bx, bz] = rot(lx, side * len * 0.52);
          basket(bx, gy + ly, bz, yaw + (side > 0 ? 0 : Math.PI), len, rad, 0, rand() * 6.28);
        }
      }
      // the tarpaulin: over the pile, its edges on the ground; on the pile in use, half drawn back in folds
      const open = pile === 0;
      const W = L + 0.9, D = 2 * len + 0.8, NX = 32, NZ = 14;
      const geo = new THREE.PlaneGeometry(W, D, NX, NZ).rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const pileH = (lx) => {
        let nl = 0;
        for (let layer = 0; layer < LAYERS; layer++) if (Math.abs(lx) <= ((cols - layer - 1) / 2) * d + rad * 1.3) nl = layer + 1;
        return nl ? 0.1 + rad * 0.85 + rad * 1.15 + (nl - 1) * rad * 1.65 + 0.03 : 0;
      };
      for (let i = 0; i < pos.count; i++) {
        let lx = pos.getX(i);
        const lz = pos.getZ(i), lim = open ? 0 : -W, fold = lx < lim;   // (the others fully covered)
        if (fold) lx = lim + (lim - lx) * 0.25;
        // (canvas over the steps: it bridges them; rounded over the top and falling away at the front and back)
        const ph = Math.max(pileH(lx - 0.16), pileH(lx), pileH(lx + 0.16));
        const u = Math.abs(lz) / len, inside = u < 1.02;
        let h = inside ? ph * (1 - 0.06 * u * u) + 0.04 : Math.max(0.03, ph * 0.9 * (1 - (Math.abs(lz) - len) / 0.35));
        if (fold) h += 0.05 + 0.06 * Math.abs(Math.sin(pos.getX(i) * 6));
        h += 0.02 * Math.sin(lx * 3.1 + lz * 2.3);
        const [wx, wz] = rot(lx, lz);
        pos.setXYZ(i, wx, Math.max(H(wx, wz) + 0.02, gy + h), wz);
      }
      geo.computeVertexNormals();
      const tarp = new THREE.Mesh(geo, mTarp);
      tarp.castShadow = tarp.receiveShadow = true;
      group.add(tarp);
    }
    // a few rounds drawn and lying ready by the pile in use
    {
      const ox = baseX - (L + 2.6) * Math.cos(yaw) - L / 2 - 0.9, oz = baseZ + (L + 2.6) * Math.sin(yaw);
      for (let i = 0; i < 5; i++) { const x = ox - rand() * 1.2, z = oz + (rand() - 0.5) * 1.6; basket(x, H(x, z) + rad * 0.9, z, yaw + (rand() - 0.5) * 0.3, len, rad, 0, rand() * 6.28); }
    }
    // the empties, for salvage, beyond the piles: a heap of fired cases, and a heap of empty baskets
    {
      const hx = baseX + 2 * (L + 2.6) * Math.cos(yaw) + 1.0, hz = baseZ - 0.3;
      const cr = how ? 0.064 : 0.045, cl = how ? 0.09 : 0.3;
      for (let i = 0; i < 300; i++) {
        const a = rand() * 6.28, dd = Math.pow(rand(), 0.6) * 1.3, x = hx + Math.cos(a) * dd, z = hz + Math.sin(a) * dd * 0.8;
        const y = H(x, z) + cr + Math.max(0, 1.3 - dd) * 0.38 * (0.6 + 0.4 * rand());
        q.setFromEuler(e.set(Math.PI / 2 + (rand() - 0.5) * 0.9, rand() * 6.28, (rand() - 0.5) * 0.6, 'YXZ'));
        m4.compose(p.set(x, y, z), q, sc.set(cr, cl, cr));
        cases.setMatrixAt(cases.count++, m4);
      }
      const ex = hx + 3.2, ez = hz + 0.6;
      for (let i = 0; i < 45; i++) {
        const a = rand() * 6.28, dd = Math.pow(rand(), 0.6) * 1.1, x = ex + Math.cos(a) * dd, z = ez + Math.sin(a) * dd;
        const y = H(x, z) + rad + Math.max(0, 1.1 - dd) * 0.35 * rand();
        basket(x, y, z, rand() * 6.28, len, rad, (rand() - 0.5) * 0.5, rand() * 6.28, false);
      }
    }
  }
  for (const im of [baskets, cuffs, bases, primers, fuzes, cases]) im.instanceMatrix.needsUpdate = true;
  scene.add(group);
  return group;
}

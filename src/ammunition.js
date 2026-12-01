// The ammunition, cut in half: a trestle table by the gun with the rounds laid on it, sectioned down the
// axis, every part named; and the guided tours that use it (the fuze and its timing; the howitzer's charge).
//
// Each part is drawn from its outline (radius r against height y up the axis, the shell's base at y = 0),
// turned through half a revolution for the back half, with the cut face drawn flat across the axis. The
// shapes follow the drawings of the period closely enough to show how each worked; the exact contours are
// a reconstruction.
//   18-pr shrapnel (Mk I): a thin steel case; at the base a black-powder burster under a steel disc; 375
//     lead-antimony bullets of 41 to the pound set in resin round a central tube; the No. 80 time-and-
//     percussion fuze. The fuze fires the burster down the tube; the disc drives the bullets out of the
//     nose like a shotgun's charge, the case itself staying whole.
//   18-pr H.E.: a thicker case filled with amatol, an exploder (the gaine) under a percussion fuze.
//   4.5-in howitzer: H.E. (35 lb), shrapnel and gas shell, the gas shell's liquid round a small burster.
//   Cartridges: the 18-pr's fixed round, cordite sticks in a long brass case; the howitzer's short case
//     with the core charge and four increments in silk bags.
import * as THREE from 'three';
import { buildRound } from './gun.js';

const D = (r, y) => new THREE.Vector2(r, y);

// the time ring's scale: graduated in quarters from 0 to 22, figured every 2, round the ring (24 to the turn)
function fuzeScaleTex() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#b88f4c'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1a140c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 34px Georgia, serif';
  const u = (n) => (n / 24) * c.width;
  for (let q = 0; q <= 22 * 4; q++) {
    const n = q / 4, x = u(n), long = q % 4 === 0;
    g.fillRect(x - (long ? 2 : 1), 0, long ? 4 : 2, long ? 30 : q % 2 === 0 ? 22 : 14);
    if (long && n % 2 === 0) g.fillText(String(n), x, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------------- building a half section ----------------
// A part: its outline (closed, r ≥ 0), the material of its surface and of its cut face.
function part(group, outline, mat, faceMat, { lathe = true, seg = 24 } = {}) {
  const pts = outline.map(([r, y]) => D(Math.max(r, 1e-4), y));
  if (lathe) {
    // the back half, φ from 90° to 270° (z ≤ 0): the cut is the plane z = 0, facing +z
    const g = new THREE.LatheGeometry(pts, seg, Math.PI / 2, Math.PI);
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; group.add(m);
  }
  // the cut face: the outline on the right of the axis and its mirror on the left
  for (const side of [1, -1]) {
    const sh = new THREE.Shape(outline.map(([r, y]) => D(r * side, y)));
    const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), faceMat);
    f.position.z = 0.0003; f.receiveShadow = true; group.add(f);
  }
}
// a flat feature on the cut face (a channel, a pellet): a rectangle in r, y, both sides of the axis
function inlay(group, r0, r1, y0, y1, mat, both = true) {
  for (const side of both ? [1, -1] : [1]) {
    const a = Math.min(r0, r1) * side, b = Math.max(r0, r1) * side;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(b - a), y1 - y0), mat);
    m.position.set((a + b) / 2, (y0 + y1) / 2, 0.0006); group.add(m);
  }
}

// a shell's outline, for its calibre R (m) and the length of its body L (to the fuze), and its inside,
// for a wall t thick and a base b thick
const outer = (R, L, og) => [[0, 0], [R * 0.965, 0], [R, R * 0.28], [R, og], [R * 0.965, og + (L - og) * 0.25], [R * 0.87, og + (L - og) * 0.6], [R * 0.72, L]];
const inner = (R, L, og, t, b) => [[R * 0.72 - t * 0.7, L], [R * 0.87 - t, og + (L - og) * 0.6], [R * 0.965 - t, og + (L - og) * 0.25], [R - t, og], [R - t, b], [0, b]];

export function buildAmmoDisplay(m, type) {
  const root = new THREE.Group();
  const anchors = {};   // label keys → { at: Vector3 in root's frame, text: [title, sub] }
  const views = {};     // view keys → [camera, target] in root's frame
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, ...o });
  const F = {   // cut faces: flat, a little brighter than the surfaces, so the section reads
    steel: mat({ color: 0xb4b0a6, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }),
    brass: mat({ color: 0xd4b06a, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }),
    copper: mat({ color: 0xc27a48, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }),
    powder: mat({ color: 0x1c1b1a, roughness: 0.9, side: THREE.DoubleSide }),
    resin: mat({ color: 0x5a3a16, roughness: 0.45, side: THREE.DoubleSide }),
    amatol: mat({ color: 0xd8cc98, roughness: 0.9, side: THREE.DoubleSide }),
    ce: mat({ color: 0xe0c040, roughness: 0.8, side: THREE.DoubleSide }),
    gas: mat({ color: 0x8e9a6c, roughness: 0.2, side: THREE.DoubleSide }),
    cordite: mat({ color: 0x7a5a32, roughness: 0.6, side: THREE.DoubleSide }),
    silk: mat({ color: 0xcdbf98, roughness: 0.95, side: THREE.DoubleSide }),
    lead: mat({ color: 0x7c7f84, metalness: 0.5, roughness: 0.4 }),
  };
  const S = { steel: m.paint, he: m.shellHE, shrap: type === 'qf18' ? m.shellBody : (m.shellBlack || m.shellBody), gas: m.shellGas || m.shellBody, brass: m.brass, copper: m.copper, red: m.redBand, green: m.greenBand };

  // ---- the table ----
  const tableH = 0.78, W = 1.7, Dp = 0.8;
  const wood = mat({ color: 0x5c4630, roughness: 0.9 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, Dp), wood); top.position.y = tableH - 0.02; top.castShadow = top.receiveShadow = true; root.add(top);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.004, Dp - 0.1), mat({ color: 0x3c3b30, roughness: 1 }));
  cloth.position.y = tableH + 0.002; cloth.receiveShadow = true; root.add(cloth);
  for (const sx of [-1, 1]) {   // trestles
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, tableH, 0.05), wood);
      leg.position.set(sx * (W / 2 - 0.15) + sz * 0.06, tableH / 2, sz * (Dp / 2 - 0.12)); leg.rotation.z = sz * 0.1; leg.castShadow = true; root.add(leg);
    }
  }
  // each item lies on the cloth along the table (its axis along +x, nose to the right), cut face up
  const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  const items = {};
  const place = (key, g, x, z, R) => {
    const holder = new THREE.Group();
    holder.quaternion.setFromRotationMatrix(lay);
    holder.position.set(x, tableH + 0.006 + R, z);   // (the back half lies below the cut: its axis a radius up)
    holder.add(g); root.add(holder); items[key] = holder;
    holder.updateMatrix();
    return (r, y, title, sub) => { anchors[`${key}.${title}`] = { at: new THREE.Vector3(r, y, 0.002).applyMatrix4(holder.matrix), text: [title, sub] }; return `${key}.${title}`; };
  };

  // ---- a shell, sectioned ----
  const shell = (kind, R, L, og, fuze, { t, b }) => {
    const g = new THREE.Group();
    const o = outer(R, L, og), wall = [...o, ...inner(R, L, og, t, b)];
    part(g, wall, kind === 'he' ? S.he : kind === 'gas' ? S.gas : S.shrap, F.steel);
    // the driving band: copper, pressed into a groove near the base
    const by = R * 0.75;
    part(g, [[R * 0.98, by], [R * 1.045, by + 0.002], [R * 1.045, by + R * 0.36], [R * 0.98, by + R * 0.38]], S.copper, F.copper);
    // the painted marks, as the Treatise on Ammunition (1915) has them (docs/ground-notes.md, Shell colours):
    // a red ring round the head of every filled shell; a red band round the body of H.E. other than lyddite
    // (the amatol shown here), a green one on the chemical shell (its filling ASSUMED, as at the howitzer);
    // shrapnel's nose painted red. Paint on the outside only: the cut face shows the bare steel.
    {
      const paint = (pts, pm) => { const pg = new THREE.LatheGeometry(pts.map(([r, y]) => D(r * 1.006, y)), 24, Math.PI / 2, Math.PI); g.add(new THREE.Mesh(pg, pm)); };
      const red = S.red, bandTop = by + R * 0.38, mid = (bandTop + og - 0.022) / 2;
      paint([[R, og - 0.022], [R, og - 0.010]], red);
      if (kind === 'he') paint([[R, mid - 0.007], [R, mid + 0.007]], red);
      if (kind === 'gas') paint([[R, mid - 0.015], [R, mid + 0.015]], S.green);
      if (kind === 'shrapnel') { const y0 = og + (L - og) * 0.6; paint([[R * 0.87, y0], [R * 0.72, L]], red); }
    }
    const ins = inner(R, L, og, t, b);
    const top = L, cav = [[0, b], ...ins.slice().reverse().slice(1).map(([r, y]) => [r, y]), [0, top]];
    if (kind === 'shrapnel') {
      const bur = b + R * 0.5, dia = bur + R * 0.15, tube = R * 0.15;
      part(g, [[0, b], [R - t - 0.001, b], [R - t - 0.001, bur], [0, bur]], F.powder, F.powder, { lathe: false });
      part(g, [[0, bur], [R - t, bur], [R - t, dia], [0, dia]], S.steel, F.steel);
      // the resin round the bullets, then the bullets themselves: a section through the packed balls
      const resin = [[tube, dia], [R - t, dia], ...ins.filter(([, y]) => y > dia).reverse().map(([r, y]) => [r, y]), [tube, top]];
      part(g, resin, F.resin, F.resin, { lathe: false });
      const ballR = 0.00635 * (R / 0.0418) ** 0.25, step = ballR * 2.05;
      const sp = new THREE.SphereGeometry(ballR, 10, 8), pos = [];
      const rIn = (y) => { for (let i = 1; i < ins.length; i++) { const [r0, y0] = ins[i - 1], [r1, y1] = ins[i]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return R - t; };
      for (let y = dia + ballR; y < top - ballR; y += step * 0.88) {
        const row = Math.round((y - dia) / step) % 2;
        for (let x = tube + ballR + row * step / 2; x < rIn(y) - ballR; x += step) { pos.push([x, y], [-x, y]); }
      }
      const im = new THREE.InstancedMesh(sp, F.lead, pos.length), mm = new THREE.Matrix4();
      pos.forEach(([x, y], i) => im.setMatrixAt(i, mm.makeTranslation(x, y, 0)));
      im.castShadow = true; g.add(im);
      part(g, [[0, dia], [tube, dia], [tube, top], [0, top]], S.brass, F.brass);
      inlay(g, 0, tube * 0.45, dia, top, F.powder, false);   // the tube's powder, down the axis
      g.userData = { bur: [R * 0.5, (b + bur) / 2], dia: [R * 0.6, (bur + dia) / 2], balls: [R * 0.6, (dia + top) / 2], tube: [tube * 0.5, (dia + top) * 0.55] };
    } else if (kind === 'he') {
      const ex = top - R * 1.3;
      part(g, cav, F.amatol, F.amatol, { lathe: false });
      part(g, [[0, ex], [R * 0.3, ex], [R * 0.3, top], [0, top]], S.brass, F.brass);
      inlay(g, 0, R * 0.22, ex + 0.004, top - 0.002, F.ce);
      g.userData = { fill: [R * 0.5, (b + ex) / 2], ex: [R * 0.15, (ex + top) / 2] };
    } else if (kind === 'gas') {
      part(g, cav, F.gas, F.gas, { lathe: false });
      const bt = b + (top - b) * 0.3;
      part(g, [[0, bt], [R * 0.16, bt], [R * 0.16, top], [0, top]], S.steel, F.steel);
      inlay(g, 0, R * 0.11, bt + 0.004, top - 0.002, F.ce);
      g.userData = { fill: [R * 0.55, (b + top) / 2], ex: [R * 0.08, (bt + top) / 2] };
    }
    // the fuze
    const fr = R * 0.72, fh = fuze === 'time' ? R * 2.3 : R * 1.75;
    const fz = fuze === 'time'
      ? [[0, L], [fr, L], [fr * 1.04, L + fh * 0.16], [fr * 0.97, L + fh * 0.32], [fr * 0.87, L + fh * 0.32], [fr * 0.8, L + fh * 0.62], [fr * 0.52, L + fh * 0.88], [fr * 0.2, L + fh], [0, L + fh]]
      : [[0, L], [fr, L], [fr, L + fh * 0.22], [fr * 0.66, L + fh * 0.7], [fr * 0.22, L + fh], [0, L + fh]];
    part(g, fz, S.brass, F.brass);
    if (fuze === 'time') {
      // the two time rings, each with its train of compressed powder; the magazine at the foot; the
      // percussion pellet in the head (for a graze, if the time train hasn't fired it first)
      inlay(g, fr * 0.55, fr * 0.9, L + fh * 0.05, L + fh * 0.13, F.powder);
      inlay(g, fr * 0.55, fr * 0.9, L + fh * 0.19, L + fh * 0.27, F.powder);
      inlay(g, 0, fr * 0.25, L - 0.002, L + fh * 0.1, F.powder);
      inlay(g, 0, fr * 0.12, L + fh * 0.55, L + fh * 0.72, F.steel);
      g.userData.rings = [fr * 0.72, L + fh * 0.16]; g.userData.mag = [fr * 0.12, L + fh * 0.05]; g.userData.pellet = [fr * 0.06, L + fh * 0.64];
    } else {
      inlay(g, 0, fr * 0.1, L + fh * 0.35, L + fh * 0.95, F.steel);   // the striker
      inlay(g, 0, fr * 0.22, L - 0.001, L + fh * 0.12, F.powder);     // the detonator
      g.userData.striker = [fr * 0.05, L + fh * 0.65];
    }
    g.userData.fuze = [fr * 0.6, L + fh * 0.5]; g.userData.body = [R * 0.99, og * 0.7]; g.userData.band = [R * 1.03, by + R * 0.18];
    return g;
  };
  // a cartridge, sectioned: for the 18-pr the long case of the fixed round, with its cordite sticks;
  // for the howitzer the short case with the core charge and four increments (each a silk bag)
  const cartridge18 = () => {
    const g = new THREE.Group(), y0 = -0.22, R = 0.0447;
    part(g, [[0, y0], [0.0505, y0], [0.0505, y0 + 0.006], [0.0455, y0 + 0.008], [R, y0 + 0.012], [R, 0.03], [0.0435, 0.042], [0.0432, 0.07],
      [0.0405, 0.07], [0.041, 0.042], [0.0418, 0.03], [0.0418, y0 + 0.012], [0, y0 + 0.012]], S.brass, F.brass);
    part(g, [[0, y0 - 0.001], [0.009, y0 - 0.001], [0.009, y0 + 0.02], [0, y0 + 0.02]], S.copper, F.copper);
    // the cordite: a bundle of sticks the length of the case
    const st = new THREE.CylinderGeometry(0.0019, 0.0019, -y0 - 0.034, 6), pos = [];
    for (let x = -0.039; x <= 0.039; x += 0.0042) for (let z = -0.039; z <= 0.002; z += 0.0042) if (Math.hypot(x, z) < 0.04) pos.push([x, z]);
    const im = new THREE.InstancedMesh(st, F.cordite, pos.length), mm = new THREE.Matrix4();
    pos.forEach(([x, z], i) => im.setMatrixAt(i, mm.makeTranslation(x, y0 + 0.012 + (-y0 - 0.034) / 2, z)));
    g.add(im);
    g.userData = { case: [R, -0.1], cordite: [0.02, -0.1], primer: [0.004, y0 + 0.008] };
    return g;
  };
  const cartridgeHow = () => {
    const g = new THREE.Group(), y0 = -0.086;
    part(g, [[0, y0], [0.068, y0], [0.068, y0 + 0.006], [0.0615, y0 + 0.008], [0.0615, 0.0], [0.0578, 0.0], [0.0578, y0 + 0.011], [0, y0 + 0.011]], m.howCase || S.brass, F.brass);
    part(g, [[0, y0 - 0.001], [0.011, y0 - 0.001], [0.011, y0 + 0.02], [0, y0 + 0.02]], S.copper, F.copper);
    // the bags: the core charge at the bottom, the four increments on top of it, each a rounded silk bag
    // full of cordite (drawn with its cut face showing the cordite inside a band of silk)
    const bag = (y, h) => [[0, y], [0.05, y], [0.0545, y + h * 0.2], [0.0545, y + h * 0.8], [0.05, y + h], [0, y + h]];
    const bags = [];
    const mk = (y, h) => {
      const b = new THREE.Group();
      part(b, bag(y, h), F.silk, F.silk);
      inlay(b, 0, 0.046, y + h * 0.15, y + h * 0.85, F.cordite);
      g.add(b); bags.push(b);
    };
    // (all five inside the case, as they were: the core 28 mm deep, each increment 11½)
    mk(y0 + 0.012, 0.027);                                  // core
    for (let i = 0; i < 4; i++) mk(y0 + 0.0395 + i * 0.0115, 0.011);
    g.userData = { bags, case: [0.064, y0 + 0.03], core: [0.03, y0 + 0.025], inc: (i) => [0.03, y0 + 0.045 + i * 0.0115] };
    return g;
  };

  // ---- what lies on the table ----
  const name = (fn, key, title, sub) => fn(...key, title, sub);
  if (type === 'qf18') {
    const R = 0.0418, L = 0.255, og = 0.175;
    // a whole round (top), the shrapnel round sectioned (middle), the H.E. shell sectioned (front)
    const whole = new THREE.Group();
    const sh = shell('shrapnel', R, L, og, 'time', { t: 0.006, b: 0.014 });
    const ct = cartridge18();
    const a = place('round', (() => { const w = new THREE.Group(); w.add(sh, ct); return w; })(), -0.32, -0.12, R);
    const su = sh.userData, cu = ct.userData;
    name(a, su.balls, 'Bullets', '375 lead-antimony balls, set in resin');
    name(a, su.bur, 'Burster', 'black powder, under a steel disc');
    name(a, su.tube, 'Central tube', 'carries the flash from the fuze to the burster');
    name(a, su.rings, 'Time rings', 'trains of compressed powder, set to burn for so many seconds');
    name(a, su.mag, 'Magazine', 'its flash goes down the tube');
    name(a, su.pellet, 'Percussion pellet', 'fires the shell on graze, if the time train has not');
    name(a, cu.cordite, 'Cordite', 'sticks of propellant, the length of the case');
    name(a, cu.primer, 'Primer', 'struck by the firing pin');
    name(a, su.band, 'Driving band', 'copper: bites the rifling and spins the shell');
    name(a, su.dia, 'Steel disc', 'drives the bullets out of the nose');
    const he = shell('he', R, L, og, 'perc', { t: 0.0105, b: 0.018 });
    const b2 = place('he', he, -0.2, 0.2, R);
    name(b2, he.userData.fill, 'Amatol', 'the high-explosive filling');
    name(b2, he.userData.ex, 'Exploder', 'the gaine: detonates the filling');
    name(b2, he.userData.striker, 'Percussion fuze', 'fires on impact');
    // and a whole round to show how it looks before it is opened
    const full = buildRound(m, 'shrapnel');
    full.rotation.x = Math.PI / 2;   // (its nose is along −z: turned to lie along the table like the rest)
    place('whole', full, 0.15, -0.12, 0.0505);
    // On it, the fuze key. The time ring carries a scale, 0 to 22, against an index mark on the fuze body;
    // the key's jaw slides on over the nose and grips the ring, and No. 5 turns it until the ordered setting
    // stands at the mark. (In the round's own frame: its axis along z, the nose to −z, the top +y.)
    const RZ = -0.494;
    const scale = new THREE.Mesh(new THREE.CylinderGeometry(0.0323, 0.0323, 0.0105, 96, 1, true).rotateX(Math.PI / 2),
      mat({ map: fuzeScaleTex(), metalness: 0.55, roughness: 0.4 }));
    scale.position.z = RZ;
    const ringG = new THREE.Group(); ringG.add(scale); full.add(ringG);
    const ink = mat({ color: 0x141210, roughness: 0.6 });
    const index = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0018, 0.008), ink);
    index.position.set(0, 0.0312, RZ - 0.0095); full.add(index);
    const steelK = mat({ color: 0x77736c, metalness: 0.85, roughness: 0.38 });
    const keyG = new THREE.Group();
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.0348, 0.0034, 8, 40, Math.PI * 1.55).rotateZ(Math.PI * 0.725), steelK);
    jaw.position.z = RZ;
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.008), steelK);   // the lug that takes the ring's notch
    lug.position.set(0.0, -0.0318, RZ);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.013, 0.006), steelK);
    handle.position.set(0.0348 + 0.055, 0, RZ);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 12).rotateZ(Math.PI / 2), mat({ color: 0x4a3420, roughness: 0.8 }));
    grip.position.set(0.0348 + 0.085, 0, RZ);
    keyG.add(jaw, lug, handle, grip);
    keyG.visible = false;
    full.add(keyG);
    root.userData.fuzeKey = { ring: ringG, key: keyG, off: 0.11, rot: (n) => Math.PI - 2 * Math.PI * n / 24 };
    ringG.rotation.z = root.userData.fuzeKey.rot(0);
    {
      const holder = items.whole; full.updateMatrix(); holder.updateMatrix();
      const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(full.matrix).applyMatrix4(holder.matrix);
      anchors['whole.Fuze key'] = { at: at(0.1, 0, RZ), text: ['Fuze key', 'its jaw grips the time ring; No. 5 turns it'] };
      anchors['whole.Scale'] = { at: at(-0.023, 0.023, RZ), text: ['Time scale', 'on the ring: 0 to 22'] };
      anchors['whole.Index'] = { at: at(0, 0.032, RZ - 0.01), text: ['Index mark', 'the setting is read against it'] };
    }
    views.table = [new THREE.Vector3(0.1, tableH + 0.75, 0.75), new THREE.Vector3(0, tableH, 0)];
    views.round = [new THREE.Vector3(-0.26, tableH + 0.62, 0.26), new THREE.Vector3(-0.26, tableH, -0.1)];
    views.fuze = [new THREE.Vector3(-0.02, tableH + 0.28, 0.08), new THREE.Vector3(-0.05, tableH, -0.1)];
    views.key = [new THREE.Vector3(0.64, tableH + 0.2, -0.06), new THREE.Vector3(0.645, tableH + 0.056, -0.12)];
    views.he = [new THREE.Vector3(-0.2, tableH + 0.36, 0.48), new THREE.Vector3(-0.2, tableH, 0.2)];
  } else {
    const R = 0.0568, L = 0.336, og = 0.195;
    const he = shell('he', R, L, og, 'perc', { t: 0.012, b: 0.022 });
    const a = place('he', he, -0.45, -0.18, R);
    name(a, he.userData.fill, 'Amatol', 'the high-explosive filling of the 35 lb shell');
    name(a, he.userData.ex, 'Exploder', 'the gaine: detonates the filling');
    name(a, he.userData.striker, 'Percussion fuze', 'fires on impact');
    name(a, he.userData.band, 'Driving band', 'copper: bites the rifling and spins the shell');
    const gas = shell('gas', R, L, og, 'perc', { t: 0.009, b: 0.02 });
    const b2 = place('gas', gas, -0.45, 0.16, R);
    name(b2, gas.userData.fill, 'Gas filling', 'a liquid, thrown out as vapour and droplets');
    name(b2, gas.userData.ex, 'Burster', 'a small charge: enough to open the shell');
    const ct = cartridgeHow();
    const c = place('cart', ct, 0.35, 0.0, 0.068);
    const cu = ct.userData;
    name(c, cu.case, 'Cartridge case', 'short, brass: loaded after the shell');
    name(c, cu.core, 'Core charge', 'always fired: cannot be taken out');
    name(c, cu.inc(1.5), 'Increments', 'four silk bags of cordite: taken out for a lower charge');
    root.userData.bags = cu.bags;
    views.table = [new THREE.Vector3(0.0, tableH + 0.85, 0.8), new THREE.Vector3(-0.05, tableH, 0)];
    views.he = [new THREE.Vector3(-0.42, tableH + 0.48, 0.12), new THREE.Vector3(-0.42, tableH, -0.18)];
    views.gas = [new THREE.Vector3(-0.42, tableH + 0.48, 0.46), new THREE.Vector3(-0.42, tableH, 0.16)];
    views.cart = [new THREE.Vector3(0.36, tableH + 0.34, 0.24), new THREE.Vector3(0.36, tableH, 0.0)];
  }
  root.userData.anchors = anchors; root.userData.views = views;
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return root;
}

// ---------------- a shrapnel shell bursting, slowed down ----------------
// The shell in flight, its own frame: travelling along −z, the burst at the origin when t = 0 (t in
// seconds of real time; negative before). At the burst the fuze fires the burster: the head (fuze and
// socket) is blown off ahead, the steel disc drives the bullets out of the nose about 250 ft/s faster than
// the shell, spreading into a narrow cone once they are clear of it, and the empty case flies on, still
// spinning. The bullets are drawn about two and a half times their size, or they could not be seen.
export function buildBurstDemo(m) {
  const g = new THREE.Group();
  const V = 300, DV = 76;   // m/s: the shell's speed near the end of its flight; the bullets' extra speed
  const round = buildRound(m, 'shrapnel'), shell = round.userData.shell, fuze = round.userData.fuze;
  const caseG = new THREE.Group(), spin = new THREE.Group();
  shell.position.z = 0.22;   // (its base at the origin of the case's frame, the nose to −z)
  spin.add(shell); caseG.add(spin); g.add(caseG);
  const headG = new THREE.Group(); g.add(headG);
  const NOSE = -0.255;       // where the head joins the body, in the case's frame
  // the bullets: packed in the case, between the disc (near the base) and the head
  const N = 375, ballR = 0.0064 * 2.5;
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(ballR, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.6, roughness: 0.35 }), N);
  balls.frustumCulled = false;
  const B = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.029, z0 = -0.04 - Math.random() * 0.2;
    const cone = Math.sqrt(Math.random()) * THREE.MathUtils.degToRad(9), dir = Math.random() * Math.PI * 2;
    B.push({ x0: Math.cos(a) * r, y0: Math.sin(a) * r, z0, dv: DV * (0.85 + Math.random() * 0.3), tan: Math.tan(cone), cx: Math.cos(dir), cy: Math.sin(dir) });
  }
  g.add(balls);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6, 3), transparent: true, depthWrite: false, fog: false }));
  const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 1, transparent: true, depthWrite: false }));
  g.add(flash, puff);
  const mm = new THREE.Matrix4();
  // set the scene at time t; returns where the case is (in the group's frame), for the camera to follow
  const set = (t) => {
    const after = Math.max(0, t);
    const zc = -V * t + (t > 0 ? V * 0.03 * t : 0);   // the case, a little slower once empty
    caseG.position.set(0, 0, zc);
    spin.rotation.z = t * 2 * Math.PI * 180;           // (about 180 turns a second, from the rifling)
    // the head: on the shell until the burst, then thrown off ahead and tumbling
    if (t <= 0) { if (fuze.parent !== shell) { headG.remove(fuze); shell.add(fuze); } }
    else {
      if (fuze.parent !== headG) { shell.remove(fuze); headG.add(fuze); }
      headG.position.set(0.02 * after * 30, 0.015 * after * 30, -V * t - (DV + 20) * after + 0.22);
      headG.rotation.set(after * 40, after * 25, spin.rotation.z);
    }
    // the bullets: carried in the case; once moving, each comes out of the nose, then spreads
    for (let i = 0; i < N; i++) {
      const b = B[i], rel = b.dv * after, z = -V * t + b.z0 - rel;
      const out = Math.max(0, rel - (b.z0 - NOSE));     // how far past the nose it has gone
      const k = Math.min(1, out / 0.05), lat = out * b.tan;
      const x = b.x0 * (1 - 0.6 * k) + b.cx * lat, y = b.y0 * (1 - 0.6 * k) + b.cy * lat;
      balls.setMatrixAt(i, mm.makeTranslation(x, y, z));
    }
    balls.instanceMatrix.needsUpdate = true;
    // the flash at the nose, over in a few thousandths of a second; the smoke left hanging where it burst
    const ft = t / 0.004;
    flash.visible = t > 0 && ft < 1;
    if (flash.visible) { flash.position.set(0, 0, NOSE); flash.scale.setScalar(0.05 + 0.35 * ft); flash.material.opacity = 1 - ft; }
    puff.visible = t > 0;
    if (puff.visible) { puff.position.set(0, 0, NOSE - 0.2); puff.scale.set(0.06 + 3 * after, 0.06 + 3 * after, 0.1 + 9 * after); puff.material.opacity = Math.max(0, 0.75 - after * 6); }
    return new THREE.Vector3(0, 0, zc);
  };
  set(-0.01);
  return { group: g, set, V, DV };
}

// ---------------- the tours ----------------
const fz = (s) => { const q = Math.round(s * 4) / 4, w = Math.floor(q), f = q - w; return w + (f === 0.25 ? '¼' : f === 0.5 ? '½' : f === 0.75 ? '¾' : ''); };

export function ammunitionSteps(type) {
  if (type === 'qf18') return [
    {
      title: 'The round, cut in half',
      body: '<p>Shell and cartridge in one: fixed ammunition, loaded in one movement.</p>',
      run: async (d) => {
        await d.say('Laid out by the gun: a round of 18-pr shrapnel cut down its length, an H.E. shell cut the same way, and a whole round.');
        await d.ammo('table');
        await d.say('The brass case holds the charge: sticks of <b>cordite</b>, fired by the <b>primer</b> in its base when the firing pin strikes it. The copper <b>driving band</b> bites into the rifling and spins the shell.');
        d.ammoLabels(['round.Primer', 'round.Cordite', 'round.Driving band']);
        await d.ammo('round');
        await d.say('Inside the shell: 375 <b>bullets</b> set in resin, round a <b>central tube</b>. Under them, a small <b>burster</b> of black powder, and a <b>steel disc</b>.');
        d.ammoLabels(['round.Burster', 'round.Steel disc', 'round.Bullets', 'round.Central tube']);
        await d.say('The fuze fires the burster down the tube. The disc drives the bullets out of the nose, like the charge of a shotgun, and the case flies on, whole. The bullets do the work: a cone of them, sweeping the ground ahead.');
      },
    },
    {
      title: 'The time fuze',
      body: '<p>The No. 80 time-and-percussion fuze: how a shell is made to burst in the air.</p>',
      run: async (d) => {
        await d.say('In the fuze, two <b>time rings</b>, each carrying a train of compressed powder. Firing lights the train; it burns round the rings for as long as they are set, then fires the <b>magazine</b>, and the flash goes down the tube.');
        d.ammoLabels(['round.Magazine', 'round.Time rings']);
        await d.ammo('fuze');
        await d.say('No. 5 sets the fuze before the round is loaded, with a <b>fuze key</b>. Its jaw slides on over the nose and grips the time ring, and he turns the ring until the ordered setting stands against the <b>index mark</b>: here <b>6¾</b>.');
        d.ammoLabels(['whole.Index', 'whole.Fuze key']);
        await d.ammo('key');
        await d.fuzeKey(6.75, 3.4);
        await d.say('The setting comes with the range, from the range table. The longer it is, the further round the ring the powder has to burn, and the later the shell bursts.');
        await d.say('If the shell strikes the ground before the train has burnt through, the <b>percussion pellet</b> fires it instead: a burst on graze.');
        d.ammoLabels(['round.Magazine', 'round.Time rings', 'round.Percussion pellet']);
      },
    },
    {
      title: 'Fuze timing',
      body: '<p>The same laying, three fuze settings.</p>',
      run: async (d) => {
        d.ammoLabels([]);
        d.aimGround(3000); await d.laid();   // (with the angle of sight to the ground there: it matters on a hilly map)
        const t0 = d.burstTime();
        d.arc(true); await d.camGround(new THREE.Vector3(-440, 22, -2590), new THREE.Vector3(0, 16, -2590), 2.6, 46);   // (broadside on to the last 500 m of the path, from just above the ground there)
        await d.say(`Laid for 3,000 yards with shrapnel. The fuze is set to <b>${fz(t0)}</b> seconds: the shell bursts about 80 yards short of the target and 30 feet up, so the cone of bullets sweeps it.`);
        await d.fire(); await d.wait(d.tof() + 1.5);
        await d.say(`Set a second too short, <b>${fz(t0 - 1)}</b>: the shell bursts earlier on its path, higher and well short, and most of the bullets fall before the target.`);
        d.fuzeAdj(-1); await d.wait(1);
        await d.fire(); await d.wait(d.tof() - 1 + 1.5);
        await d.say(`Set too long, <b>${fz(t0 + 0.8)}</b>: the shell reaches the ground before the train has burnt through. The percussion pellet fires it on graze, and most of the bullets go into the earth.`);
        d.fuzeAdj(0.8); await d.wait(1);
        await d.fire(); await d.wait(d.tof() + 1.5);
        await d.say('So the observers watched the bursts as closely as the range: too high, the fuze was shortened; on graze, lengthened. A good burst stands just short of the target, a little above it.');
        d.fuzeAdj(0);
      },
    },
    {
      title: 'The burst, slowed down',
      body: '<p>A shrapnel shell bursting, eighty times slower than life.</p>',
      run: async (d) => {
        d.arc(false); d.ammoLabels([]);
        await d.say('Close beside a shrapnel shell near the end of its flight, slowed eighty times. It is travelling at about 1,000 ft/s, spinning from the rifling. Watch the nose.');
        await d.burstSlow(-0.012, 0, 2.6);
        await d.say('The fuze fires the burster: the <b>head</b> is blown off, and the steel disc drives the <b>bullets</b> out of the nose, about 250 ft/s faster than the shell. Clear of it, they spread into a narrow cone.');
        await d.burstSlow(0, 0.045, 7.5);
        await d.say('The empty <b>case</b> flies on, still spinning; the bullets go on ahead of it, down the line of the shell\'s path, and sweep the ground in front of the target. (The bullets are drawn about two and a half times their size, so that they can be seen.)');
        await d.burstSlow(0.045, 0.075, 4);
      },
    },
    {
      title: 'High explosive',
      body: '<p>For trenches, wire, machine-gun posts and guns.</p>',
      run: async (d) => {
        d.arc(false);
        await d.say('The H.E. shell has thicker walls, and is filled with <b>amatol</b>. Its <b>percussion fuze</b> fires on impact; the <b>exploder</b> under it detonates the filling.');
        d.ammoLabels(['he.Amatol', 'he.Exploder', 'he.Percussion fuze']);
        await d.ammo('he');
        await d.say('Shrapnel was the 18-pounder\'s main shell at first, against men in the open and for cutting wire. H.E. was wanted more and more as the war went on, against trenches, strong points and wire, and for counter-battery work.');
      },
    },
  ];
  return [
    {
      title: 'Shell and cartridge',
      body: '<p>The howitzer\'s ammunition is loaded in two parts.</p>',
      run: async (d) => {
        await d.say('Laid out by the howitzer: an H.E. shell and a gas shell, cut down their length, and a cartridge cut the same way. The shell is rammed first; the cartridge goes in after it.');
        await d.ammo('table');
        await d.say('The 35 lb H.E. shell: thick walls, filled with <b>amatol</b>, an <b>exploder</b> under the <b>percussion fuze</b>.');
        d.ammoLabels(['he.Driving band', 'he.Amatol', 'he.Exploder', 'he.Percussion fuze']);
        await d.ammo('he');
        await d.say('The gas shell: a liquid <b>filling</b> round a small <b>burster</b>, just enough to break the shell open and throw the liquid out as vapour and droplets.');
        d.ammoLabels(['gas.Gas filling', 'gas.Burster']);
        await d.ammo('gas');
      },
    },
    {
      title: 'The charge',
      body: '<p>A core charge and four increments.</p>',
      run: async (d) => {
        await d.say('The cartridge holds the propellant in silk bags: a <b>core charge</b>, always fired, and four <b>increments</b> on top of it.');
        d.ammoLabels(['cart.Cartridge case', 'cart.Core charge', 'cart.Increments']);
        d.bags(5);
        await d.ammo('cart');
        await d.say('For a shorter range, No. 4 takes out increments before the cartridge is loaded: Charge 5 is everything; Charge 1 the core alone. So the howitzer chooses not only its range but how it gets there.');
        for (let n = 4; n >= 1; n--) { await d.wait(0.9); d.bags(n); }
        await d.wait(0.8); d.bags(5);
      },
    },
    {
      title: 'Five charges, one elevation',
      body: '<p>Each charge sends the shell a different distance at the same angle.</p>',
      run: async (d) => {
        d.ammoLabels([]);
        const qe = 30;
        await d.say(`Laid at the same <b>${qe}°</b>, with each charge in turn: every increment taken out brings the shell down shorter.`);
        d.chargeArcs([1, 2, 3, 4, 5].map((c) => ({ ci: c - 1, qe })));
        await d.cam([new THREE.Vector3(-920, 760, -1200), new THREE.Vector3(0, 250, -2900)], 2.8, 55);
        await d.say('The range table gives the elevation for each range on each charge; the No. 1 orders the charge with the range.');
      },
    },
    {
      title: 'One target, several charges',
      body: '<p>The same range, reached with different charges.</p>',
      run: async (d) => {
        const yds = 2500, list = [];
        for (let ci = 0; ci < 5; ci++) { const q = d.qeFor(yds, ci); if (q !== null) list.push({ ci, qe: q }); }
        await d.say(`A target at <b>${yds.toLocaleString('en-GB')} yards</b>, reached on ${list.length === 5 ? 'every one of the five' : list.length} charges. The lower the charge, the higher the elevation, and the steeper the shell comes down.`);
        d.chargeArcs(list, true);
        await d.cam([new THREE.Vector3(-980, 380, -1150), new THREE.Vector3(0, 110, -2150)], 2.6, 55);
        await d.say('A steep descent drops the shell into a trench, or behind a crest or a wall that would stop a flatter one. A higher charge is quicker, and spreads its rounds less with the wind.');
        d.chargeArcs([]);
      },
    },
  ];
}

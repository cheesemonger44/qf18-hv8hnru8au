// The brigade: a Royal Field Artillery brigade as reorganised in May 1916, with A, B and C batteries of
// four 18-pounders and D (Howitzer) battery of four 4.5-inch howitzers.
//
// All sixteen pieces are complete models running the same drill (src/piece.js); any of them can be the
// one you drill. To keep that affordable the guns of each type are drawn as instances of one model
// (src/bake.js), and so are their ammunition, spent cases and the earthworks round each gun.
import * as THREE from 'three';
import { bakeObject, Instancer, Rack } from './bake.js';
import { Piece } from './piece.js';

import { GUN_INTERVAL, BATTERIES, BATTERY_IDS, GUNS_PER_BATTERY } from './positions.js';
import { H } from './ground.js';
export { GUN_INTERVAL, BATTERIES, BATTERY_IDS, GUNS_PER_BATTERY };

// Guns are numbered from the right, so Nos. 2–4 stand to No. 1's left (−x).
export function brigadeLayout() {
  const guns = [], sites = [], centres = {};
  for (const [b, bat] of Object.entries(BATTERIES)) {
    for (let n = 1; n <= GUNS_PER_BATTERY; n++) guns.push({ battery: b, no: n, type: bat.type, x: bat.x - (n - 1) * GUN_INTERVAL, z: bat.z });
    centres[b] = new THREE.Vector3(bat.x - 1.5 * GUN_INTERVAL, 0, bat.z);
    centres[b].y = H(centres[b].x, centres[b].z);
    sites.push({ x: centres[b].x, z: centres[b].z, r: 95 });
  }
  const mid = Object.values(centres).reduce((a, c) => a.add(c), new THREE.Vector3()).multiplyScalar(1 / 4);
  return { guns, sites, centres, mid };
}

const ONE = new THREE.Vector3(1, 1, 1);
const shadowed = (obj) => { obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return obj; };

// ---------------- what every gun of one type carries ----------------
function buildKit(ctx, spec, count) {
  const { scene, m, tex } = ctx;
  const sep = spec.loading === 'separate';
  // the ammunition point beside each gun (tarpaulin, boxes), drawn as instances
  const ap = spec.buildAmmoPoint(m, tex);
  const apRack = new Rack(scene, bakeObject(ap.group), count);
  const M = (pos, quat) => new THREE.Matrix4().compose(pos, quat, ONE);
  const slotDefs = ap.slots.map((s) => (sep ? { shell: M(s.shellPos, s.shellQuat), cart: M(s.cartPos, s.cartQuat) } : { round: M(s.pos, s.quat) }));
  const cap = count * slotDefs.length;
  const make = sep ? (kind) => shadowed(spec.buildShell(m, kind)) : (kind) => shadowed(spec.buildRound(m, kind));
  // one rack for each nature of shell this type fires (the howitzer also has gas)
  const natures = spec.natures || ['shrapnel', 'he'];
  const racks = Object.fromEntries(natures.map((k) => [k, new Rack(scene, bakeObject(make(k)), cap)]));
  if (sep) racks.cart = new Rack(scene, bakeObject(shadowed(spec.buildCartridge(m))), cap);
  // spent cases on the ground
  const spentObj = sep ? shadowed(spec.buildCartridge(m)) : make('shrapnel');
  if (sep) spentObj.userData.bags.forEach((b) => (b.visible = false)); else spentObj.userData.shell.visible = false;
  const spent = new Rack(scene, bakeObject(spentObj), sep ? 120 : 240);
  // real objects for the rounds being handled, loaded and fired, reused
  const free = [], freeCart = [], freeProj = Object.fromEntries(natures.map((k) => [k, []]));
  const reset = (o) => {
    o.scale.set(1, 1, 1); o.visible = true;
    if (o.userData.ring) o.userData.ring.rotation.z = 0;
    if (o.userData.shell) o.userData.shell.visible = true;
    if (o.userData.bags) o.userData.bags.forEach((b) => (b.visible = true));
  };
  const pool = {
    take(kind) { const o = free.pop() || make(kind); reset(o); o.userData.setKind(kind); return o; },
    takeCart() { const o = freeCart.pop() || shadowed(spec.buildCartridge(m)); reset(o); return o; },
    give(o) { if (o.parent) o.parent.remove(o); (o.userData.bags ? freeCart : free).push(o); },
    projectile(kind) {
      const o = freeProj[kind].pop();
      if (o) return o;
      const g = new THREE.Group(); g.add(spec.projectile(m, kind));
      g.traverse((c) => { if (c.isMesh) c.castShadow = true; });
      return g;
    },
    giveProjectile(o, kind) { freeProj[kind].push(o); },
  };
  return { slotDefs, racks, natures, spent, apRack, pool, all: [apRack, ...Object.values(racks), spent] };
}

// trampled earth, wheel ruts and a soft contact shadow round each gun
function ribbon(curve, width, segs) {
  const pos = [], idx = [], nrm = [], uv = [];
  const p = new THREE.Vector3(), tng = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, p); curve.getTangentAt(u, tng);
    side.set(-tng.z, 0, tng.x).normalize().multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y, p.z - side.z, p.x + side.x, p.y, p.z + side.z);
    nrm.push(0, 1, 0, 0, 1, 0); uv.push(0, u, 1, u);
    if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function buildDressing(scene, tex, count) {
  const trampMat = new THREE.MeshStandardMaterial({ map: tex.trample, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const tramp = new Rack(scene, [{ geometry: new THREE.PlaneGeometry(9, 11).rotateX(-Math.PI / 2).translate(0.2, 0.004, 1.6), material: trampMat, cast: false, receive: true }], count);
  const rutMat = new THREE.MeshStandardMaterial({ color: 0x4b3f2c, transparent: true, opacity: 0.55, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const ruts = [];
  for (const x of [-0.8, 0.8]) {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const z = 0.2 + i * 1.2; pts.push(new THREE.Vector3(x + Math.sin(i * 0.12) * 0.6 * (i / 40) + i * 0.04, 0.006, z)); }
    ruts.push(ribbon(new THREE.CatmullRomCurve3(pts), 0.11, 120));
  }
  const rutRack = new Rack(scene, ruts.map((geometry) => ({ geometry, material: rutMat, cast: false, receive: true })), count);
  // the contact shadow stands in for the sun's shadow where the shadow map doesn't reach
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 64, 4, 32, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(0.6, 'rgba(0,0,0,0.25)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 128);
  const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const blob = new Rack(scene, [{ geometry: new THREE.PlaneGeometry(2.6, 4.6).rotateX(-Math.PI / 2).translate(0, 0.008, 1.3), material: blobMat, cast: false, receive: false }], count);
  return { tramp, rutRack, blob, all: [tramp, rutRack, blob] };
}

// ---------------- the brigade ----------------
export function buildBrigade(ctx) {
  const { scene, m, tex, specs, layout, sched, fx } = ctx;
  const B = { ...ctx, kits: {}, hooks: ctx.hooks || {} };
  const byType = { qf18: layout.guns.filter((g) => g.type === 'qf18'), how45: layout.guns.filter((g) => g.type === 'how45') };
  for (const [type, list] of Object.entries(byType)) B.kits[type] = buildKit(ctx, specs[type], list.length);
  const dressing = buildDressing(scene, tex, layout.guns.length);

  const pieces = [];
  const index = { qf18: 0, how45: 0 };
  for (const g of layout.guns) pieces.push(new Piece(B, g, index[g.type]++));
  pieces.forEach((p, i) => { p.n = i; });

  // every gun of a type drawn as instances of a spare build of the same model
  const instancers = {};
  for (const type of Object.keys(byType)) {
    const template = specs[type].build(m, tex);
    template.root.updateMatrixWorld(true);
    instancers[type] = new Instancer(scene, template, pieces.filter((p) => p.type === type).map((p) => p.gun));
  }

  // place a gun's ammunition point and earthworks (after it is moved round onto a new line)
  B.placeKit = (p) => {
    const M = p.site.matrixWorld;
    B.kits[p.type].apRack.set(p.k, M);
    dressing.tramp.set(p.n, M); dressing.rutRack.set(p.n, M);
    p.blobOn = undefined;
  };
  pieces.forEach((p) => { p.refreshSlots(); p.fillSlots(); });

  // spent cases: smoking for a few seconds, then laid to rest with the others
  const smoking = [];
  B.smoke = (obj, mouth) => smoking.push({ obj, mouth, t: 0 });
  B.retireCase = (p, c) => {
    const kit = B.kits[p.type];
    fx.bodies.remove(c);
    c.updateMatrixWorld(true);
    kit.spent.push(c.matrixWorld);
    kit.pool.give(c);
  };

  const lay = (battery, o, immediate = false) => { for (const p of pieces) if (p.battery === battery) p.lay(o, immediate); };

  // Each frame: run every piece, then copy the moved ones into their instances. Returns whether
  // anything that casts a shadow near `focus` moved (so the shadow map needs redrawing).
  const tmp = new THREE.Vector3();
  let ratchetT = 0;
  const layingAt = new THREE.Vector3();
  const update = (dt, focus, cam) => {
    let nearMoved = false, nearestLaying = Infinity;
    for (const p of pieces) {
      p.update(dt);
      if (p.dirty) instancers[p.type].dirty[p.k] = true;
      const d = Math.hypot(p.x - focus.x, p.z - focus.z);
      if ((p.dirty || p.carrying) && d < 16) nearMoved = true;
      if (p.siteMoved) { p.siteMoved = false; if (d < 16) nearMoved = true; }
      // contact shadow only where the sun's shadow map doesn't reach
      const blobOn = d > 9;
      if (blobOn !== p.blobOn) { p.blobOn = blobOn; dressing.blob.set(p.n, blobOn ? p.site.matrixWorld : null); }
      if (p.laying) { const dl = cam.distanceTo(tmp.set(p.x, 1, p.z)); if (dl < nearestLaying) { nearestLaying = dl; layingAt.set(p.x, 1, p.z); } }
    }
    for (const inst of Object.values(instancers)) inst.update(cam);
    for (const kit of Object.values(B.kits)) kit.all.forEach((r) => r.flush());
    dressing.all.forEach((r) => r.flush());
    for (let i = smoking.length - 1; i >= 0; i--) {
      const s = smoking[i];
      s.t += dt;
      if (Math.random() < dt * 6) fx.caseWisp(s.obj.localToWorld(tmp.set(0, 0, s.mouth)));
      if (s.t > 4) smoking.splice(i, 1);
    }
    // the laying gear's ratchet, from the nearest gun being laid
    if (nearestLaying < 25) { ratchetT -= dt; if (ratchetT <= 0) { ctx.audio.ratchet(layingAt); ratchetT = 0.11; } }
    return nearMoved;
  };

  return {
    pieces, instancers, kits: B.kits,
    of: (battery) => pieces.filter((p) => p.battery === battery),
    byId: (id) => pieces.find((p) => p.id === id),
    lay, update,
    // re-lay every gun on its orders (after the wind changes, or corrections are turned on or off)
    relayAll: () => { for (const p of pieces) if (p.orders) p.lay(p.orders); },
    setOwnMeshes: (p, on) => instancers[p.type].setOwn(p.k, on),
    laying: () => pieces.some((p) => p.laying),
  };
}

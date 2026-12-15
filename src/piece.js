// One piece of ordnance and its detachment's drill: laying, loading, firing, ejecting the case.
// Every gun in the brigade is one of these and all are alike; the one you drill is simply the one
// the panel, the labels and the camera are attached to.
import * as THREE from 'three';
import { AIR } from './air.js';
import { H } from './ground.js';
import { ballisticsFor, chargeOf } from './ballistics.js';
import { PER_M } from './units.js';
import { mulberry, freeRecoil, recoilCycle, rollWheels } from './util.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the orientation that lays a round along `dir` (its nose, local −z, that way; its top up)
function along(dir) {
  const z = dir.clone().negate().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
// a round's (shell's, cartridge's) length from its base (its origin) to its nose, and its radius: measured
// once, for each kind
export function sizeOf(obj) {
  if (obj.userData.size) return obj.userData.size;
  const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), par = obj.parent;
  if (par) par.remove(obj);
  obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse((c) => { if (c.isMesh) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); box.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld)); } });
  obj.position.copy(p0); obj.quaternion.copy(q0);
  if (par) par.add(obj);
  obj.updateMatrixWorld(true);
  return (obj.userData.size = { len: -box.min.z, rad: Math.max(box.max.x, box.max.y) });
}
const _s = new THREE.Vector3(), _p = new THREE.Vector3();
const YAW_RATE = THREE.MathUtils.degToRad(6);     // trail shifted round with the handspike
const NEAR = 60;                                  // within this many metres the small sounds are heard
const Y_AXIS = new THREE.Vector3(0, 1, 0);
// the natures of shell, as named in orders and captions
export const NATURE_NAME = { shrapnel: 'Shrapnel', he: 'H.E.', gas: 'Gas' };
// a normally distributed random number (mean 0, standard deviation 1)
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };

export class Piece {
  // B: the brigade's shared context; g: { battery, no, type, x, z }; k: index among guns of its type
  constructor(B, g, k) {
    Object.assign(this, { battery: g.battery, no: g.no, type: g.type, x: g.x, z: g.z });
    this.B = B; this.k = k;
    this.id = g.battery + g.no;
    this.spec = B.specs[g.type];
    this.kit = B.kits[g.type];
    this.bal = ballisticsFor(this.spec);
    this.separate = this.spec.loading === 'separate';
    this.site = new THREE.Group();
    this.site.name = 'site ' + this.id;
    this.site.position.set(g.x, H(g.x, g.z), g.z);
    this.site.matrixAutoUpdate = false;
    this.site.matrixWorldAutoUpdate = false;     // updated by hand, only when the gun has moved
    this.site.updateMatrix();
    B.scene.add(this.site);
    this.gun = this.spec.build(B.m, B.tex);
    this.site.add(this.gun.root);
    this.gun.yardsForQE = (qe) => this.bal.qeToYards(qe, this.charge);
    // This gun's own muzzle velocity, relative to the standard: no two guns shot quite alike, so each is
    // fixed somewhere within ±0.8% (the same every time the page loads, and it doesn't change with firing).
    // Batteries measured it ("calibration") and allowed for it when laying.
    this.mv = 1 + (mulberry(1000 + k * 7 + (g.type === 'how45' ? 500 : 0))() * 2 - 1) * 0.008;
    this.yaw = this.yawTarget = 0;
    this.charge = this.spec.defaultCharge || 0;
    this.ammo = 'shrapnel';
    this.busy = false; this.live = null; this.spentCase = null;
    this.jumpT = 99; this.carrying = 0; this.sigLast = NaN; this.touched = true; this.dirty = true;
    this.slots = this.kit.slotDefs.map(() => ({ full: false, kind: 'shrapnel', scale: 1 }));
    this.gun.breechT = 1;              // breech open, ready for a round
    this.gun.update(0);
    this.site.updateMatrixWorld(true);
  }

  get laying() { return this.gun.laying || this.yaw !== this.yawTarget; }
  get bearing() { return this.yaw; }
  near(p) { return this.B.camera.position.distanceTo(p) < NEAR; }
  camDist(p) { return this.B.camera.position.distanceTo(p); }
  caption(text, secs) { this.B.hooks.caption && this.B.hooks.caption(this, text, secs); }

  // ---------------- ready-use ammunition on the tarpaulin ----------------
  slotIndex(i) { return this.k * this.kit.slotDefs.length + i; }
  showSlot(i) {
    const s = this.slots[i], d = this.kit.slotDefs[i], R = this.kit.racks, idx = this.slotIndex(i);
    const at = (local) => s.full ? _m.multiplyMatrices(this.site.matrixWorld, local).multiply(new THREE.Matrix4().makeScale(s.scale, s.scale, s.scale)) : null;
    for (const k of this.kit.natures) R[k].set(idx, s.kind === k ? at(this.separate ? d.shell : d.round) : null);
    if (this.separate) R.cart.set(idx, at(d.cart));
  }
  refreshSlots() { this.site.updateMatrixWorld(true); this.slots.forEach((_, i) => this.showSlot(i)); this.B.placeKit(this); }
  // the row is filled again one round at a time, as No. 6 brings them up (src/crew.js)
  fillSlots() {
    let n = 0;
    this.slots.forEach((s, i) => {
      if (s.full) return;
      s.full = true; s.kind = this.ammo; s.scale = 0.001;
      this.showSlot(i);
      const delay = n++ * 0.45;
      this.B.sched.wait(delay).then(() => this.B.sched.tween(0.4, (k) => { s.scale = Math.max(0.001, k); this.showSlot(i); }, this.B.ease.out));
    });
  }
  // world pose of a slot, for the object that is lifted off it
  slotPose(local, obj) {
    _m.multiplyMatrices(this.site.matrixWorld, local);
    _m.decompose(obj.position, obj.quaternion, _s);
    obj.scale.set(1, 1, 1);
  }

  // ---------------- laying ----------------
  // o: the battery's orders { yds, aos, defl, ammo, charge, bearing }
  lay(o, immediate = false) {
    const g = this.gun;
    if (this.type === 'how45') this.charge = o.charge;
    this.orders = o;
    // On a narrow target the guns' lines are converged on it: each gun lays from where it stands, with the
    // battery's range and line corrected by the difference between its own and the battery centre's.
    if (o.converge) {
      const c = o.converge, own = Math.hypot(c.x - this.x, c.z - this.z), ctr = Math.hypot(c.x - c.cx, c.z - c.cz);
      const d = Math.atan2(-(c.x - this.x), -(c.z - this.z)) - Math.atan2(-(c.x - c.cx), -(c.z - c.cz));
      o = { ...o, yds: o.yds + (own - ctr) * PER_M, bearing: (o.bearing || 0) + d };
    }
    const aim = this.aim(o);
    g.qeTarget = aim.qe;
    g.aosTarget = o.aos;
    g.travTarget = aim.defl;
    this.yawTarget = o.bearing || 0;
    if (o.ammo !== this.ammo) {
      this.ammo = o.ammo;
      this.slots.forEach((s, i) => { if (s.full) { s.kind = o.ammo; this.showSlot(i); } });
    }
    if (immediate) {
      g.qeDeg = g.qeTarget; if ('drumDeg' in g) g.drumDeg = g.qeDeg;
      g.aosDeg = g.aosTarget; g.travDeg = g.travTarget;
      this.setYaw(this.yawTarget);
      g.update(0);
      this.touched = true;
    }
  }
  // The elevation and deflection the gun is laid at for these orders: from the range table for the shell
  // being fired, then (if corrections are being applied) adjusted for the day's wind and this gun's own
  // muzzle velocity, so that its rounds fall where a standard gun's would in still air.
  aim(o) {
    const S = this.spec, ci = this.type === 'how45' ? o.charge : 0;
    const qe0 = this.bal.yardsToQE(o.yds, ci, o.ammo);
    const defl0 = THREE.MathUtils.clamp(o.defl, -S.travMax, S.travMax);
    const w = this.B.cond.reported;   // laid from the last weather report, not the wind as it is now
    const RA = this.B.cond.airReported;   // (and the air's temperature and barometer, likewise)
    if (!this.B.cond.correct || (w.lengthSq() < 1e-6 && this.mv === 1 && RA.rho === 1 && RA.mvF === 1)) return { qe: qe0, defl: defl0 };
    const yaw = o.bearing || 0, aos = o.aos || 0, D2R = Math.PI / 180;
    const line0 = yaw - defl0 * D2R;
    const T = this.bal.fly(qe0 + aos, ci, line0);                       // where it should fall
    const R = (p) => Math.hypot(p.x, p.z), ang = (p) => Math.atan2(-p.x, -p.z);
    const slope = (R(this.bal.fly(qe0 + aos + 0.05, ci, line0)) - R(T)) / 0.05;   // metres per degree
    let qe = qe0, line = line0;
    for (let i = 0; i < 3; i++) {
      const A = this.bal.fly(qe + aos, ci, line, this.mv * RA.mvF, w.x, w.z, 0.02, RA.rho);
      line += ang(T) - ang(A);
      if (Math.abs(slope) > 1e-3) qe += (R(T) - R(A)) / slope;
    }
    qe = THREE.MathUtils.clamp(qe, S.elevMin - aos, S.elevMax - aos);
    return { qe, defl: THREE.MathUtils.clamp((yaw - line) / D2R, -S.travMax, S.travMax) };
  }
  // Where this gun's rounds would fall, uncorrected, relative to where they should (for the panel):
  // { over: metres beyond (+) or short (−), right: metres right (+) or left (−) }
  windEffect(o) {
    const ci = this.type === 'how45' ? o.charge : 0, D2R = Math.PI / 180, w = this.B.cond.wind;
    const qe = this.bal.yardsToQE(o.yds, ci, o.ammo) + (o.aos || 0), line = (o.bearing || 0) - (o.defl || 0) * D2R;
    const T = this.bal.fly(qe, ci, line), A = this.bal.fly(qe, ci, line, this.mv * AIR.mvF, w.x, w.z, 0.02, AIR.rho);
    const fx = -Math.sin(line), fz = -Math.cos(line), dx = A.x - T.x, dz = A.z - T.z;
    return { over: dx * fx + dz * fz, right: dx * -fz + dz * fx };
  }
  // the gun shoved off its place (as a round could jolt it on its platform), or put back: an offset in
  // metres from where it stands, in the world's frame
  setOffset(dx = 0, dz = 0) {
    const o = this.offset || { dx: 0, dz: 0 };
    rollWheels(this.gun, (dx - o.dx) * Math.sin(this.yaw || 0) + (dz - o.dz) * Math.cos(this.yaw || 0));
    this.offset = { dx, dz };
    this.site.position.set(this.x + dx, H(this.x + dx, this.z + dz), this.z + dz);
    this.site.updateMatrix();
    this.refreshSlots();
    this.siteMoved = true; this.touched = true; this.dirty = true;
  }
  setYaw(y) {
    if (this.yaw != null) rollWheels(this.gun, 0, y - this.yaw);
    this.yaw = y;
    this.site.rotation.y = y;
    this.site.updateMatrix();
    this.refreshSlots();
    this.siteMoved = true;
  }

  // Called every frame. Returns nothing; sets this.dirty when anything about the gun has moved.
  update(dt) {
    const g = this.gun;
    if (this.yaw !== this.yawTarget) {
      const d = THREE.MathUtils.clamp(this.yawTarget - this.yaw, -YAW_RATE * dt, YAW_RATE * dt);
      this.setYaw(Math.abs(this.yawTarget - this.yaw) < 1e-6 ? this.yawTarget : this.yaw + d);
      if (this.yaw === this.yawTarget) this.siteSettled = true;
    }
    this.jumpT += dt;
    g.jumpAngle = this.jumpT > 3 ? 0 : 0.016 * Math.exp(-this.jumpT * 4.5) * Math.abs(Math.sin(this.jumpT * 11));
    g.update(dt);
    const sig = g.qeDeg + g.aosDeg * 7.31 + (g.drumDeg || 0) * 13.7 + g.travDeg * 17.3 + g.recoilPos * 101.9 + g.breechT * 1009.1
      + g.strikerT * 331.3 + g.leverPull * 577.7 + g.jumpAngle * 9001.1 + this.yaw * 1234.5;
    this.dirty = this.touched || sig !== this.sigLast;
    this.sigLast = sig; this.touched = false;
    if (this.dirty) this.site.updateMatrixWorld(true);
  }

  // ---------------- the drill ----------------
  recoilPose(z) {
    this.site.updateMatrixWorld(true);
    return {
      pos: this.gun.recoil.localToWorld(new THREE.Vector3(0, this.spec.BY, z)),
      quat: this.gun.recoil.getWorldQuaternion(new THREE.Quaternion()),
    };
  }
  async openBreech() {
    const gun = this.gun, B = this.B, S = this.spec;
    if (gun.breechT >= 1) return;
    const face = gun.breechFace.getWorldPosition(new THREE.Vector3());
    // (the howitzer: over breechT 0 → quickLoad its quick-loading gear brings the cradle down to load,
    // and only then is the block drawn)
    const ql = S.quickLoad || 0;
    let clanked = gun.breechT >= ql;
    if (clanked) B.audio.breech(face, true, this.type);
    else if (B.audio.heavy) B.audio.heavy('qlDown', face, { gain: 0.45, dur: 0.7 });
    let ejected = false;
    const from = gun.breechT;
    await B.sched.tween((S.breechOpenS || 0.85) * (1 - from), (k) => {
      gun.breechT = from + (1 - from) * k;
      const open = Math.max(0, (gun.breechT - ql) / (1 - ql));
      if (!clanked && open > 0) { clanked = true; B.audio.breech(gun.breechFace.getWorldPosition(face), true, this.type); }
      gun.strikerT = Math.min(gun.strikerT, Math.max(0, 1 - open / 0.3));   // opening re-cocks the striker
      if (!ejected && gun.breechT > (S.ejectAt || 0.62) && this.spentCase) { ejected = true; this.ejectCase(); }
    }, B.ease.inOut);
    if (!ejected && this.spentCase) this.ejectCase();
    B.hooks.onBreech && B.hooks.onBreech(this);
  }
  async closeBreech() {
    const gun = this.gun, B = this.B;
    if (gun.breechT <= 0) return;
    const from = gun.breechT, S = this.spec, ql = S.quickLoad || 0;
    const face = new THREE.Vector3();
    // (the howitzer: the block shut, the cradle goes back up to the elevation laid and locks to the arcs)
    let shut = gun.breechT <= ql && ql > 0;
    await B.sched.tween((S.breechCloseS || 0.7) * from, (k) => {
      gun.breechT = from * (1 - k);
      if (!shut && ql && gun.breechT <= ql) {
        shut = true; gun.breechFace.getWorldPosition(face);
        B.audio.breech(face, false, this.type);
        if (B.audio.heavy) B.audio.heavy('qlUp', face, { gain: 0.45, dur: 0.55 });
      }
    }, B.ease.inOut);
    gun.breechFace.getWorldPosition(face);
    if (!ql) B.audio.breech(face, false, this.type);
    B.hooks.onBreech && B.hooks.onBreech(this);
  }
  async toggleBreech() {
    if (this.busy) return;
    this.busy = true;
    try { if (this.gun.breechT > 0.5) await this.closeBreech(); else await this.openBreech(); } finally { this.busy = false; }
  }

  ejectCase() {
    const c = this.spentCase, B = this.B;
    this.spentCase = null;
    B.scene.attach(c);
    const { quat } = this.recoilPose(0);
    const back = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(quat);
    const vel = back.clone().multiplyScalar(3.6 + Math.random() * 1.2)
      .addScaledVector(right, 0.25 + Math.random() * 0.3).add(new THREE.Vector3(0, 1.1 + Math.random() * 0.5, 0));
    const angVel = right.clone().multiplyScalar(-(5 + Math.random() * 6)).add(new THREE.Vector3(0, (Math.random() - 0.5) * 4, 0));
    const face = this.gun.breechFace.getWorldPosition(new THREE.Vector3());
    B.fx.bodies.add(c, vel, angVel, {
      radius: this.spec.caseRadius, restitution: 0.3, lieFlat: true, clink: true,
      // once it has stopped smoking it joins the other spent cases (drawn together)
      onRest: () => B.sched.wait(4).then(() => B.retireCase(this, c)),
    });
    B.fx.breechWisp(face, back);
    B.audio.caseOut(face);
    B.smoke(c, this.spec.caseMouth);
  }

  // The loader picks a round (or a shell, or a cartridge) up from the row and carries it to the breech.
  // He kneels on its left and lifts it to his waist, held across his front with its nose to his left; he
  // turns to face the gun and steps across behind the breech; and he swings its nose round into line with
  // the bore, ready to push it in (pushHome). The way it goes follows from where he is: his place and
  // facing at each moment are in this.handling.man (the gun's frame), for the gun crew (src/crew.js) to
  // put him there. The rest of the detachment can see what stage he is at from this.handling.
  // quick (the 75's rafale, spec.handOff): the déboucheur, at the row, lifts the round and hands it to the
  // chargeur waiting beside him (handling.giver while he has it; handling.wait is where the chargeur waits),
  // and the chargeur takes it straight to the breech: about half the time of the loader fetching it himself
  async carryIn(obj, standoff, onLift, quick = false) {
    const B = this.B, site = this.site;
    const { len } = sizeOf(obj);
    site.updateMatrixWorld(true);
    const inv = site.matrixWorld.clone().invert();
    const sq = site.getWorldQuaternion(new THREE.Quaternion()), sqi = sq.clone().invert();
    const toL = (v) => v.clone().applyMatrix4(inv), toW = (v) => v.clone().applyMatrix4(site.matrixWorld);
    const put = (pos, quat) => { obj.position.copy(toW(pos)); obj.quaternion.copy(sq).multiply(quat); };
    const load = () => { const t = this.recoilPose(this.spec.CHAMBER_Z + standoff); return { pos: toL(t.pos), quat: sqi.clone().multiply(t.quat) }; };
    const Y = new THREE.Vector3(0, 1, 0), turn = (th, v) => v.clone().applyAxisAngle(Y, th);
    const yawOf = (f) => Math.atan2(-f.x, -f.z);
    // held across his front, `REACH` in front of him at height h, its nose to his left
    const REACH = 0.33;
    const across = (G, F, h) => {
      const left = turn(Math.PI / 2, F), mid = G.clone().addScaledVector(F, REACH).setY(h);
      return { pos: mid.addScaledVector(left, -len / 2), quat: along(left) };
    };
    // where it lies, and where he kneels to it: on its left, facing it
    const b0 = toL(obj.position), q0 = sqi.clone().multiply(obj.quaternion);
    const mid0 = b0.clone().addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(q0), len / 2);
    const F0 = new THREE.Vector3(1, 0, 0), G0 = new THREE.Vector3(mid0.x - REACH - 0.03, 0, mid0.z);
    // where he stands to load: behind the breech and to the right of the bore, facing the gun
    // (at the howitzer, clear of its box trail)
    const L0 = load(), F2 = turn(Math.PI / 2, F0);
    const G2 = new THREE.Vector3(L0.pos.x + (this.type === 'how45' ? 0.34 : 0.28), 0, L0.pos.z + 0.18);
    const H = this.handling = { obj, phase: 'reach', k: 0, cart: !!obj.userData.bags, man: { x: G0.x, z: G0.z, yaw: yawOf(F0), kneel: true } };
    const Gw = new THREE.Vector3(G0.x - 0.15, 0, G0.z - 0.5);
    if (quick) { H.giver = true; H.wait = { x: Gw.x, z: Gw.z, yaw: yawOf(F0) + 0.6 }; }
    // he goes to it and kneels: longer the further he has to come (from the breech, where he has just
    // loaded the shell, or from his place by the wheel, 0.9 m right and 1.5 m back)
    const fresh = this.loaderAt && B.sched.t - (this.loaderT ?? -99) < 4;
    const from = fresh ? new THREE.Vector3(this.loaderAt.x, 0, this.loaderAt.z) : new THREE.Vector3(0.9, 0, 1.5);
    await B.sched.tween(quick ? 0.7 : 1.1 + 0.9 * Math.max(0, from.distanceTo(G0) - 0.3), (k) => { H.k = k; }, (k) => k);
    // once his hands are on it (the crew say so; a moment at most, if they are not shown) he lifts it,
    // rising as he does
    for (let w = 0; w < (quick ? 0.15 : 0.6) && !H.gripped; w += 1 / 30) await B.sched.wait(1 / 30);
    H.phase = 'lift';
    const A1 = across(G0, F0, 0.84);
    await B.sched.tween(quick ? 0.6 : 0.85, (k) => {
      H.k = k; H.man.kneel = k < 0.35;
      // (it comes up quickest at first)
      const kk = smooth(0.05, 1, k), pos = b0.clone().lerp(A1.pos, kk);
      pos.y = b0.y + (A1.pos.y - b0.y) * Math.min(1, kk * 1.3);
      put(pos, q0.clone().slerp(A1.quat, kk));
      if (onLift) onLift(k);
    }, B.ease.inOut);
    // he turns to face the gun, and steps across behind the breech with it
    // (in a rafale the round is handed across as the gun runs back up: not into the recoil)
    if (quick) while (this.gun.recoilPos > 0.05) await B.sched.wait(1 / 30);
    H.phase = 'carry';
    if (quick) H.giver = false;   // (the chargeur has it now)
    await B.sched.tween(quick ? 0.75 : 0.9, (k) => {
      H.k = k;
      const F = turn((Math.PI / 2) * smooth(0, 0.6, k), F0), G = (quick ? Gw : G0).clone().lerp(G2, smooth(quick ? 0.15 : 0.25, 1, k));
      H.man = { x: G.x, z: G.z, yaw: yawOf(F), kneel: false };
      const A = across(G, F, 0.84 + (load().pos.y - 0.84) * smooth(0.3, 1, k));
      // (handed across: from where the déboucheur held it into the chargeur's hands)
      if (quick) { const kk = smooth(0, 0.35, k); A.pos.copy(A1.pos.clone().lerp(A.pos, kk)); A.quat.copy(A1.quat.clone().slerp(A.quat, kk)); }
      put(A.pos, A.quat);
    }, (k) => k);
    // he swings its nose round into line with the bore
    H.phase = 'swing';
    await B.sched.tween(quick ? 0.45 : 0.7, (k) => {
      H.k = k;
      const L = load(), A = across(G2, F2, L.pos.y);
      put(A.pos.lerp(L.pos, k), A.quat.slerp(L.quat, k));
      H.man = { x: G2.x, z: G2.z, yaw: yawOf(F2) + 0.3 * k, kneel: false };
    }, B.ease.inOut);
    this.loaderAt = { x: G2.x, z: G2.z, yaw: yawOf(F2) + 0.3 };
  }
  async pushHome(obj, from, to, dur) {
    const B = this.B;
    const at = this.loaderAt;
    this.handling = { obj, phase: 'ram', k: 0, cart: !!obj.userData.bags, man: at ? { ...at, kneel: false } : null };
    await B.sched.tween(dur, (k) => {
      this.handling.k = k;
      // (he steps in behind it as he pushes)
      if (at) this.handling.man.z = at.z - (to - from < 0 ? Math.abs(to - from) : 0) * 0.55 * k;
      const tgt = this.recoilPose(from + (to - from) * k);
      obj.position.copy(tgt.pos);
      obj.quaternion.copy(tgt.quat);
    }, B.ease.in);
    this.handling = null;
    this.loaderT = B.sched.t;
    this.gun.chamber.attach(obj);
    obj.position.set(0, 0, to - this.spec.CHAMBER_Z);
    obj.quaternion.identity();
    this.touched = true;
    const face = this.gun.breechFace.getWorldPosition(new THREE.Vector3());
    B.audio.ram(face, this.type);
  }
  // The fuze is set for the range: from the elevation for the range alone, not including the angle of sight
  // (the trajectory is tipped up or down with the angle of sight, and the shell still bursts short of and
  // above the target after the same time).
  fuzeElev() { const g = this.gun; return g.elevDeg - (g.aosDeg || 0); }
  fuzeTurn() { return this.ammo !== 'shrapnel' ? 0 : -this.bal.trajectory(this.fuzeElev(), this.charge).burstT * 0.22; }

  async takeSlot() {
    let i = this.slots.findIndex((s) => s.full && s.scale >= 1);
    if (i < 0) {
      this.caption('Replenishing ready-use ammunition');
      this.fillSlots();
      await this.B.sched.wait(1.0);
      i = this.slots.findIndex((s) => s.full);
    }
    const s = this.slots[i];
    s.full = false;
    this.showSlot(i);
    this.slotTaken = i;   // (the crew: where the round, or the shell and cartridge, came from)
    return i;
  }

  // the next round fetched to the breech, not yet pushed home (the 75's rafale: see cycle)
  async fetchRound() {
    const S = this.spec, kit = this.kit;
    this.carrying++;
    try {
      const i = await this.takeSlot();
      const round = kit.pool.take(this.ammo);
      this.slotPose(kit.slotDefs[i].round, round);
      this.B.scene.add(round);
      round.userData.ring.rotation.z = this.fuzeTurn();
      await this.carryIn(round, S.loadStandoff, null, true);
      return round;
    } finally { this.carrying--; }
  }

  async loadRound() {
    const B = this.B, S = this.spec, kit = this.kit;
    this.carrying++;
    try {
      const i = await this.takeSlot();
      if (this.separate) return await this.loadSeparate(i);
      const round = kit.pool.take(this.ammo);
      this.slotPose(kit.slotDefs[i].round, round);
      B.scene.add(round);
      // (No. 5 has set its fuze in the row) the loader carries it to the breech and pushes it home
      round.userData.ring.rotation.z = this.fuzeTurn();
      await this.carryIn(round, S.loadStandoff, null, !!S.handOff);
      await this.pushHome(round, S.CHAMBER_Z + S.loadStandoff, S.CHAMBER_Z, S.handOff ? 0.4 : 0.55);
      this.live = round;
    } finally { this.carrying--; }
  }

  // Separate loading (howitzer): the shell is rammed until its band bites the rifling, then the cartridge,
  // with the unwanted increments taken out, goes in behind it.
  async loadSeparate(i) {
    const B = this.B, S = this.spec, kit = this.kit;
    const shell = kit.pool.take(this.ammo), cart = kit.pool.takeCart();
    this.slotPose(kit.slotDefs[i].shell, shell);
    this.slotPose(kit.slotDefs[i].cart, cart);
    B.scene.add(shell, cart);
    shell.userData.ring.rotation.z = this.fuzeTurn();
    await this.carryIn(shell, S.loadStandoff);
    await this.pushHome(shell, S.CHAMBER_Z + S.loadStandoff, S.SHELL_SEAT_Z, 0.55);
    // adjust the charge: increments beyond the ordered charge are lifted out and dropped by the trail
    const extra = cart.userData.bags.slice(this.charge + 1);
    if (extra.length) {
      this.caption(`Charge ${S.charges[this.charge].name}: ${extra.length} increment${extra.length > 1 ? 's' : ''} out`, 1.8);
      for (const [j, bag] of extra.reverse().entries()) {
        const fly = bag.clone();
        bag.getWorldPosition(fly.position); bag.getWorldQuaternion(fly.quaternion);
        bag.visible = false;
        B.scene.add(fly);
        const b0 = fly.position.clone();
        await B.sched.tween(0.22, (k) => fly.position.copy(b0).add(_v.set(0.05 * k, 0.16 * k + 0.03 * j * k, 0)), B.ease.out);
        const side = new THREE.Vector3(0.6 + Math.random() * 0.4, 0.8, 0.3 + Math.random() * 0.4).applyQuaternion(this.site.quaternion);
        B.fx.bodies.add(fly, side, new THREE.Vector3(Math.random() * 4, Math.random() * 4, Math.random() * 4), { radius: 0.012, restitution: 0.1, lifetime: 25 });
      }
    }
    await this.carryIn(cart, S.loadStandoff * 0.6);
    await this.pushHome(cart, S.CHAMBER_Z + S.loadStandoff * 0.6, S.CHAMBER_Z, 0.4);
    cart.userData.shell = shell;
    cart.userData.kind = shell.userData.kind;
    this.live = cart;
  }

  fire() {
    const B = this.B, S = this.spec, gun = this.gun, kit = this.kit;
    const round = this.live;
    this.live = null;
    this.spentCase = round;
    const kind = round.userData.kind;
    if (this.separate) {
      kit.pool.give(round.userData.shell); round.userData.shell = null;
      round.userData.bags.forEach((b) => (b.visible = false));    // the charge is burnt
    } else round.userData.shell.visible = false;
    this.touched = true;

    this.site.updateMatrixWorld(true);
    const pos = gun.muzzle.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(gun.recoil.getWorldQuaternion(_q));
    // No two rounds fly alike: a little jump in elevation and line as the shell leaves, and a little
    // variation in muzzle velocity (charge weight, seating, shell weight).
    const sd = S.dispersion || { mv: 0.003, elev: 0.01, line: 0.04 };
    const D2R = Math.PI / 180;
    const across = new THREE.Vector3().crossVectors(dir, Y_AXIS).normalize();
    dir.applyAxisAngle(across, gauss() * sd.elev * D2R).applyAxisAngle(Y_AXIS, gauss() * sd.line * D2R).normalize();
    const mvRound = this.mv * (1 + gauss() * sd.mv);
    const tr = this.bal.trajectory(this.fuzeElev(), this.charge);
    // Time fuzes were never perfectly regular: a small scatter in burst height, and about one round in
    // ten at a correct setting reached the ground first and burst on graze (the fuze's percussion action).
    const graze = kind === 'shrapnel' && Math.random() < 0.1;
    const scatter = (Math.random() + Math.random() + Math.random() - 1.5) * 0.05;
    const burstTime = kind !== 'shrapnel' || graze ? Infinity : Math.max(0.05, tr.burstT + scatter + (this.fuzeAdj || 0));   // (fuzeAdj: set long or short, for a demonstration)
    const ch = chargeOf(S, this.charge, kind);
    const proj = kit.pool.projectile(kind);
    const s = B.shells.launch(proj, pos.clone().addScaledVector(dir, 0.4), dir, {
      // (through the air of the day: its density, and the charge's temperature; src/air.js)
      burstTime, speed: ch.mv * mvRound * AIR.mvF, k: ch.k * AIR.rho,
      onBurst: (p, v) => { s.balls = B.fx.airburst(p, v, S.shrapnel.balls, S.shrapnel.size); B.audio.burst(p, 'shrapnel'); B.hooks.onBurst && B.hooks.onBurst(p, s); },
      onImpact: (p, v) => {
        // H.E. leaves a crater; gas, with its small burster, a shallow one; shrapnel bursting on graze only
        // a scrape; an air burst leaves none
        if (kind === 'he') B.fx.groundBurst(p, S.heBurst);
        else if (kind === 'gas') B.fx.gasBurst(p, S.gasBurst);
        else s.balls = B.fx.grazeBurst(p, v, Math.round(S.shrapnel.balls * 0.8), S.shrapnel.size);
        if (B.craters && S.crater) B.craters.add(p, S.crater[kind === 'shrapnel' ? 'graze' : kind] || S.crater.graze);
        B.audio.burst(p, kind === 'he' ? (this.type === 'how45' ? 'he45' : 'he18') : kind === 'gas' ? 'gas' : 'graze'); B.hooks.onBurst && B.hooks.onBurst(p, s);
      },
      onDone: () => kit.pool.giveProjectile(proj, kind),
    });
    s.tofEst = Math.min(tr.tof, burstTime);
    s.from = pos.clone(); s.graze = graze; s.piece = this; s.nature = kind;
    s.kindLabel = NATURE_NAME[kind] + ` · ${this.battery} Bty No. ${this.no}`;
    B.hooks.onShell && B.hooks.onShell(s, this);

    B.fx.muzzleBlast(pos, dir);
    B.fx.muzzleTrickle && B.fx.muzzleTrickle(gun);
    // the recoil and the run-out (src/util.js): the howitzer's stroke shortens with elevation
    const L = S.recoilLength(gun.elevDeg), mvFull = S.charges[S.charges.length - 1].mv;
    const cyc = recoilCycle(L, freeRecoil(S.recoilMass, ch.mv * mvRound, mvFull), gun.elevDeg);
    B.audio.gun(pos, this.type, { mv: ch.mv * mvRound, full: mvFull, stop: cyc.tR, home: cyc.T });
    B.hooks.onFire && B.hooks.onFire(this, pos, dir);

    this.jumpT = 0;
    return B.sched.tween(cyc.T, (k) => { gun.recoilPos = L * cyc.at(k * cyc.T); }, (x) => x);
  }

  async cycle() {
    if (this.busy) return;
    const B = this.B, S = this.spec;
    this.busy = true;
    B.hooks.onBusy && B.hooks.onBusy(this, true);
    try {
      if (!this.live) {
        if (this.gun.breechT < 1) await this.openBreech();
        this.caption(S.loadCaption(this.ammo, B.fuzeText(this.bal.trajectory(this.totalElev() - this.gun.aosTarget, this.charge).burstT), S.charges[this.charge].name));
        await this.loadRound();
      }
      await this.closeBreech();
      await B.sched.wait(S.handOff ? 0.3 : 0.5);   // the detachment stands clear of the recoil (at the 75 they stay at their posts)
      while (this.laying) await B.sched.wait(0.1);
      this.caption('Ready… Fire!', 1.6);
      this.readyT = B.sched.t;   // the No. 1's signal to fire (the crew watch for it)
      await B.sched.wait(0.35);
      await B.sched.tween(0.14, (k) => { this.gun.leverPull = k; }, B.ease.in);
      await B.sched.tween(0.025, (k) => { this.gun.strikerT = k; }, B.ease.in);   // mainspring drives the pin onto the primer
      const recoilDone = this.fire();
      // The 75's rafale (spec.handOff, while the guns keep firing): as the gun recoils the déboucheur lifts
      // the next round and hands it to the chargeur, who has it at the breech as the tireur opens it, and
      // pushes it home at once; the next order finds the piece loaded (docs/fr75-drill.md)
      const next = S.handOff && !this.separate && B.hooks.rapid && B.hooks.rapid() ? this.fetchRound() : null;
      B.sched.tween(0.4, (k) => { this.gun.leverPull = 1 - k; }, B.ease.inOut);
      await recoilDone;
      await B.sched.wait(S.handOff ? 0.15 : 0.35);
      await this.openBreech();
      if (next) {
        const round = await next;
        await this.pushHome(round, S.CHAMBER_Z + S.loadStandoff, S.CHAMBER_Z, 0.4);
        this.live = round;
      }
    } finally {
      this.busy = false;
      B.hooks.onBusy && B.hooks.onBusy(this, false);
    }
  }
  totalElev() { const g = this.gun; return THREE.MathUtils.clamp(g.qeTarget + g.aosTarget, this.spec.elevMin, this.spec.elevMax); }

  // where a round would fall with the present laying (flat ground): along the line of fire at the range
  fallPoint(o, out = new THREE.Vector3()) {
    const yaw = (o.bearing || 0) - THREE.MathUtils.degToRad(o.defl || 0);
    const r = o.yds / PER_M;
    const x = this.x - Math.sin(yaw) * r, z = this.z - Math.cos(yaw) * r;
    return out.set(x, H(x, z), z);
  }
}

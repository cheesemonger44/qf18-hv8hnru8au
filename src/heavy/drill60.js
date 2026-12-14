// The service of one 60-pounder, round by round, after the *60-pr. B.L. Gun, Section Gun Drill* (1912,
// reprinted with amendments 1915): docs/research-60pdr.md, "Detachment and drill". The same clock and
// interface as the 6-in howitzer's drill (src/heavy/drill6.js), so heavies.js, the crews and the interface
// treat both alike.
//
// To load (p. 8): No. 5 or 7 (turn about) brings the shell "point to the right, on the left of the trail"
// and hands it to No. 4, who "stands on the loading platform, left side to the breech, turns to his right
// and receives the shell point to the left, and places it just inside the bore and rams it hard home"; No. 1
// uncaps the fuze; No. 8 issues a cartridge to No. 6, who hands it to No. 4, who places it in the bore and
// steps clear; No. 2 closes the breech. To fire (p. 9): No. 1 gives the gun's number; No. 2 hooks the
// lanyard to the tube and steps clear of the wheel, the lanyard in his right hand; Nos. 3 and 4 step clear;
// No. 1 "Fire"; No. 2 jerks the lanyard. After the round No. 4 brings the gun to a convenient position for
// loading, No. 2 opens the breech and puts in a fresh tube, and No. 3 relays.
// The times are ASSUMED (the drill gives none; no rate of fire was found): about 18½ s a round.
import * as THREE from 'three';
import { buildShell60, buildCartridge60, H60 } from './gun60.js';
import { win, inWin, ORDER } from './drill6.js';

const IN = 0.0254;
export { win, inWin, ORDER };
// the work after each shot, in seconds
export const T60 = {
  recoil: [0, 2.0],
  lower: [2.0, 4.4],                      // No. 4 brings the gun down to load (if it is laid higher)
  open: [2.0, 2.8], tube: [2.8, 4.0],     // No. 2: one pull, the old tube out
  issue: [0.6, 2.6], carry: [2.6, 6.0],   // No. 9 issues, No. 5 or 7 brings it on the left of the trail
  hand: [6.0, 7.0],                       // to No. 4 on the footboard
  uncap: [7.0, 7.8],                      // No. 1 uncaps the fuze
  place: [7.8, 8.8],                      // No. 4: just inside the bore
  rammerUp: [8.4, 9.4], ram: [9.4, 10.6], rBack: [10.6, 11.6],
  cIssue: [6.0, 7.4], cCarry: [7.4, 10.4], cHand: [11.2, 11.9], cLoad: [11.9, 13.2],
  close: [13.4, 14.1], tubeIn: [14.1, 14.8],
  raise: [14.4, 17.2],                    // No. 4 elevates to the laid elevation again
  lay: [15.2, 18.5],                      // No. 3 lays: level, line
  done: 18.5,
};
const T = T60;
const LOAD_ANGLE = H60.loadAngle;
// the round in the gun: the shell's base 26½ in in front of the breech face, its driving band at the
// forcing cone (the chamber 21.9 in long ahead of the 5½-in screw); the cartridge, 16.6 in long, its base
// against the mushroom head (about 7.3 in in)
const SHELL_SEAT = 26.5, CART_BASE = 7.3, CART_LEN = 16.6;
const put = (mesh, p) => { mesh.position.copy(p); return mesh; };

// the rammer: a staff with a head (the 60-pr's rammer is not described; 8 ft, ASSUMED, to reach the
// shell's seat 26½ in into the bore from behind the breech)
export const RAMMER60_LEN = 96 * IN;
function buildRammer(m, len = RAMMER60_LEN) {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(2.3 * IN, 2.3 * IN, 4 * IN, 18).rotateX(Math.PI / 2), m.wheel), new THREE.Vector3(0, 0, 2 * IN)));
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.8 * IN, 0.8 * IN, len - 4 * IN, 10).rotateX(Math.PI / 2), m.wheel), new THREE.Vector3(0, 0, (len + 4 * IN) / 2)));
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// what differs from gun to gun (the de Bange's: src/heavies.js): the timings, the loading angle, where the
// shell and the charge sit in the bore, the rammer, and whether the piece runs back on firing and must be
// run up and relaid (the T windows runUp and relay)
export const CFG60 = {
  T: T60, loadAngle: LOAD_ANGLE, loadHigh: 8, shellSeat: SHELL_SEAT * IN, cartBase: CART_BASE * IN, cartLen: CART_LEN * IN,
  rammer: RAMMER60_LEN, shell: buildShell60, cart: buildCartridge60, cartAt: [-1.6, 0.25, 2.9], rammerAt: [-0.75, 0.04, 2.4],
};
export class Drill60 {
  constructor(piece, m, scene, heavies) {
    this.p = piece; this.g = piece.gun; this.H = heavies; const cf = this.cf = piece.TY.drillCfg || CFG60;
    // At the start, as every gun in the demonstration: unloaded, the breech open, laid at its elevation
    // and following the range as it is changed; an order to fire starts the loading
    this.cycle = 0.4; this.waiting = true; this.fresh = true; this.order = null; this.round = 0;
    this.qeTarget = piece.gun.qeDeg;
    this.group = new THREE.Group(); scene.add(this.group);
    this.shell = cf.shell(m); this.cart = cf.cart(m); this.rammer = buildRammer(m, cf.rammer);
    for (const o of [this.shell, this.cart]) o.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    this.group.add(this.shell, this.cart, this.rammer);
    // The lanyard for the friction tube (1909 fit, ASSUMED for 1916–17 from the 1915 drill's wording): a
    // cord with a hook that No. 2 hooks to the tube's eye, a toggle in his hand. Its form is not described:
    // a hemp cord about 6 ft long, ASSUMED.
    this.ropeMat = new THREE.MeshStandardMaterial({ color: 0x9a8a68, roughness: 0.9 });
    this.lanyard = new THREE.Mesh(new THREE.BufferGeometry(), this.ropeMat);
    this.lanyard.frustumCulled = false; this.lanyard.visible = false; this.lanyard.castShadow = true;
    this.toggle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 10).rotateZ(Math.PI / 2), m.wheel);
    this.wedge = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 12, Math.PI * 1.4), m.steel);
    this.toggle.visible = this.wedge.visible = false;
    this.group.add(this.lanyard, this.toggle, this.wedge);
    this.lanyardHand = new THREE.Vector3();
    this.taut = 0; this.manualOpen = false;
    this.sfx = () => {};
    this.said = new Set(['s:spade0.06', 's:breechOpen' + cf.T.open[0]]);
    this.say = () => {};
  }
  get ready() { return this.cycle >= this.cf.T.done && this.order === null; }
  get t() { return this.cycle; }
  get T() { return this.cf.T; }
  W(x, y, z, out = new THREE.Vector3()) { return this.g.root.localToWorld(out.set(x, y, z)); }
  // the elevation to load at: the laid elevation, or lower if that is awkward (ASSUMED: 5°, if it is laid
  // above 8°)
  loadAt(qe) { return qe > this.cf.loadHigh ? this.cf.loadAngle : qe; }
  update(dt) {
    const g = this.g, p = this.p, Hv = this.H, T = this.cf.T, W = this.cf.words || {};
    if (this.order !== null) {
      const o0 = this.order; this.order += dt;
      if (o0 < ORDER.ready + 1e-6) this.say('no1', W.num ? W.num(p.no) : `No. ${p.no}!`);
      if (o0 < ORDER.fire && this.order >= ORDER.fire) this.say('no1', W.fire || 'Fire!');
      if (o0 < ORDER.shot && this.order >= ORDER.shot) {
        this.order = null; this.cycle = 0; this.round++; this.said.clear(); this.lineErr = T.relay ? (Math.random() - 0.5) * 0.012 : 0;
        Hv.fireOne(p);
        this.took = false; this.carryPose = null; this.cartPose = null; this.cartFrom = null;
      }
    } else if (this.waiting) {
      if (p.wantFire) this.waiting = false;
    } else if (this.ready && p.wantFire && this.holdAt == null) {
      if (this.manualOpen) { this.manualOpen = false; this.sfx('breechClose'); }
      if (g.breechT < 0.01) { p.wantFire = false; this.order = 0; }
    } else if (this.cycle < T.done) {
      const to = this.holdAt != null && this.cycle < this.holdAt ? Math.min(this.cycle + dt, this.holdAt) : this.holdAt != null ? this.cycle : this.cycle + dt;
      this.cycle = to; if (this.cycle >= T.done) this.fresh = false;
    }
    const t = this.cycle;
    if (t >= T.issue[0] && t < T.done && !this.took) {
      this.took = true; this.stackFrom = p.takeShell ? p.takeShell() : null;
      const a = p.bat && p.bat.ammo;
      this.loadedKind = a === 'shrapnel' ? 'shrapnel' : a === 'gas' ? 'gas' : 'he';
      this.shell.userData.setKind(this.loadedKind);
      this.loadedCharge = p.bat ? p.bat.charge : 1;
    }
    const say = (key, role, text, at) => { if (t >= at && !this.said.has(key)) { this.said.add(key); this.say(role, text); } };
    const sound = (key, at) => { if (t >= at && !this.said.has('s:' + key + at)) { this.said.add('s:' + key + at); this.sfx(key); } };
    if (t < T.done) {
      say('load', 'no1', W.load || 'Load!', T.open[0]);
      if (W.home !== null) say('home', 'no4', W.home || 'Home!', T.ram[1] - 0.2);
      if (W.runUp && T.runUp) say('runUp', 'no1', W.runUp, T.runUp[0]);
      sound('spade', 0.06);
      sound('shellLift', T.issue[0] + 0.3);
      sound('breechOpen', T.open[0]);
      sound('push', T.place[0] + 0.4);
      sound('ram', T.ram[0] + 0.6);
      sound('cartIn', T.cLoad[0] + 0.6);
      sound('breechClose', T.close[0]);
      sound('lock', T.tubeIn[0] + 0.3);
    }
    // a piece without a recoil mechanism: the detachment runs it up into battery again, down the ramps, and
    // relays it, its line a little out after every round (src/heavies.js, the de Bange)
    if (T.runUp && p.back) {
      const k = t >= T.done ? 1 : win(T.runUp, t);
      p.slide = p.back.slide * (1 - k); p.rise = p.back.rise * (1 - k);
      if (k >= 1) p.back = null;
      Hv.place(p);
    }
    if (T.relay) {
      const want = t >= T.done ? 0 : (this.lineErr || 0) * (t < T.runUp[1] ? win(T.runUp, t) : 1 - win(T.relay, t));
      const d = want - (this.lineOn || 0);
      if (Math.abs(d) > 1e-7) { g.root.rotation.y += d; this.lineOn = want; Hv.moved(p); }
    }
    // the gun: down to load if it is laid high, and back up; the breech
    const qe = this.qeTarget, la = this.loadAt(qe);
    let e = null;
    if (t >= T.lower[0] && t < T.done) e = t < T.raise[0] ? qe + (la - qe) * win(T.lower, t) : la + (qe - la) * win(T.raise, t);
    if (e === null) {
      // laid: the elevation follows the orders, No. 4 at the handwheel (about 1° a second, ASSUMED)
      const d = qe - g.qeDeg;
      e = Math.abs(d) < 1e-3 ? qe : g.qeDeg + Math.sign(d) * Math.min(Math.abs(d), dt * 1.2);
    }
    this.laying = Math.abs(e - g.qeDeg) > 1e-4 && (t >= T.done || t < T.lower[0]);
    // (the oscillating sight keeps the elevation set on its drum: it tilts as the gun is brought down to load)
    if (Math.abs(e - g.qeDeg) > 1e-5 || Math.abs(qe - (g.sightSet ?? qe)) > 1e-5 || g.sightSet === undefined) { g.sightSet = qe; g.setElev(e); Hv.moved(p); }
    let b = t >= T.done ? null : t < T.close[0] ? (this.fresh ? 1 : win(T.open, t)) : 1 - win(T.close, t);
    if (b === null) {
      const want = this.manualOpen ? 1 : 0;
      b = g.breechT + Math.sign(want - g.breechT) * Math.min(Math.abs(want - g.breechT), dt * 1.4);
    }
    if (Math.abs(b - g.breechT) > 1e-4) { g.setBreech(b); Hv.moved(p); }
    this.placeThings(t);
  }
  placeThings(t) {
    const T = this.cf.T, cf = this.cf, g = this.g, P2 = new THREE.Vector3(), Q2 = new THREE.Quaternion();
    g.root.updateMatrixWorld(true);
    const cyc = t < T.done;
    // ---- the shell ----
    const sh = this.shell;
    sh.visible = !cyc || t >= T.issue[0];
    if (!cyc) { g.borePoint(-cf.shellSeat, sh.position); g.boreQuat(sh.quaternion); }
    else if (sh.visible) {
      if (t < T.place[0]) {
        if (this.carryPose) { sh.position.copy(this.carryPose.p); sh.quaternion.copy(this.carryPose.q); }
        else if (this.stackFrom) { sh.position.copy(this.stackFrom).y += 0.005; sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)); }
      } else if (t < T.ram[0]) {
        // from No. 4's hands to just inside the bore (its base 4 in behind the breech face... then in)
        const k = win(T.place, t);
        g.borePoint(0.1, P2); g.boreQuat(Q2);
        const from = this.carryPose ? this.carryPose.p : P2;
        sh.position.copy(from).lerp(g.borePoint(-0.12, new THREE.Vector3()), k);
        sh.quaternion.copy(this.carryPose ? this.carryPose.q : Q2).slerp(Q2, Math.min(1, k * 1.6));
      } else {
        g.borePoint(-0.12 - (cf.shellSeat - 0.12) * win(T.ram, t), sh.position); g.boreQuat(sh.quaternion);
      }
    }
    // ---- the cartridge ----
    const c = this.cart;
    c.visible = !cyc || t >= T.cIssue[0];
    if (!cyc) { g.borePoint(-cf.cartBase, c.position); g.boreQuat(c.quaternion); }
    else if (c.visible) {
      if (t < T.cLoad[0]) {
        if (this.cartPose) { c.position.copy(this.cartPose.p); c.quaternion.copy(this.cartPose.q); this.cartFrom = { p: this.cartPose.p.clone(), q: this.cartPose.q.clone() }; }
        else { this.W(...cf.cartAt, c.position); c.quaternion.copy(g.root.getWorldQuaternion(new THREE.Quaternion())); }
      } else {
        const L = cf.cartLen, mid = T.cLoad[0] + (T.cLoad[1] - T.cLoad[0]) * 0.4;
        g.boreQuat(Q2);
        if (t < mid) {
          const k = win([T.cLoad[0], mid], t);
          g.borePoint(L + 0.2, P2);
          c.position.copy(this.cartFrom ? this.cartFrom.p : P2).lerp(P2, k);
          c.quaternion.copy(this.cartFrom ? this.cartFrom.q : Q2).slerp(Q2, k);
        } else {
          g.borePoint(L + 0.2 + (-cf.cartBase - L - 0.2) * win([mid, T.cLoad[1]], t), P2);
          c.position.copy(P2); c.quaternion.copy(Q2);
        }
      }
    }
    // ---- the rammer: on the ground beside the trail, up to the bore, home, and back ----
    const r = this.rammer, P0 = this.W(...cf.rammerAt), Q0 = g.root.getWorldQuaternion(new THREE.Quaternion());
    if (!cyc || t < T.rammerUp[0] || t >= T.rBack[1]) { r.position.copy(P0); r.quaternion.copy(Q0); }
    else {
      g.borePoint(t < T.ram[0] ? -0.12 : -0.12 - (cf.shellSeat - 0.12) * win(T.ram, t), P2); g.boreQuat(Q2);
      const k = t < T.rBack[0] ? win(T.rammerUp, t) : 1 - win(T.rBack, t);
      r.position.copy(P0).lerp(P2, k); r.position.y += Math.sin(Math.PI * k) * 0.3;
      r.quaternion.copy(Q0).slerp(Q2, k);
    }
    // ---- the lanyard: hooked on to the tube at the order, until just after the shot ----
    const on = this.order !== null || (cyc && t < 0.8 && !this.waiting && !this.fresh);
    this.lanyard.visible = this.toggle.visible = this.wedge.visible = on && this.lanyardHand.lengthSq() > 0;
    if (this.lanyard.visible) {
      const a = g.anchors.lock.getWorldPosition(new THREE.Vector3()), h = this.lanyardHand;
      const pull = this.order !== null && this.order > ORDER.shot - 0.2 || (cyc && t < 0.25);
      this.taut += ((pull ? 1 : 0) - this.taut) * Math.min(1, (pull ? 30 : 4) * 0.016);
      const len = a.distanceTo(h), sag = (1 - this.taut) * Math.min(0.3, 0.06 + len * 0.12);   // (a cord: it hangs in a curve)
      const pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(a.clone().lerp(h, u).add(new THREE.Vector3(0, -Math.sin(Math.PI * u) * sag, 0))); }
      this.lanyard.geometry.dispose();
      this.lanyard.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0035, 5, false);
      this.toggle.position.copy(h); this.toggle.quaternion.copy(g.root.getWorldQuaternion(Q2));
      this.wedge.position.copy(a);
    }
  }
}

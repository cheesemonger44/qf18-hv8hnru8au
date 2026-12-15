// The service of one Rimailho, round by round: the same clock and interface as the other heavies' drills
// (src/heavy/drill60.js), so heavies.js and the interface treat it alike. Its own crew: src/heavy/crewrim.js.
//
// What the breech does (the cours quoted by Fortif'Séré, docs/rim155-notes.md): it opens itself as the barrel
// runs out, the screw held back on its rods and the spent case with it, hooked on the screw's face; the shell is
// laid on the loading tray, a fresh case hooked on the screw, and a handwheel brings it all forward, the case
// driving the shell into the bore and the screw turning home at the end of its travel. No rammer.
// The order of the work and every time here are ASSUMED (the Règlement of 4 August 1913 for the 155 C TR has not
// been read): sized to the 5 or 6 rounds a minute the sources give, with the order and the shot about 11½ s a round.
import * as THREE from 'three';
import { win, inWin, ORDER } from './drill6.js';
import { buildShell155 } from './bange155.js';
import { buildCaseRim, R155 } from './rim155.js';
import { H } from '../ground.js';

export { win, inWin, ORDER };
export const TRIM = {
  recoil: [0, 1.9],
  caseOff: [2.0, 2.8], toss: [2.8, 3.4],                  // the chargeur takes the spent case off the screw, throws it clear
  issue: [0.6, 2.2], carry: [2.2, 4.4], place: [4.4, 5.4], // the artificier tips up a fuzed shell; the two pourvoyeurs bring it, lay it on the tray
  cIssue: [1.4, 2.4], cCarry: [2.4, 4.8], cHook: [5.4, 6.2], // an auxiliaire brings a case; the chargeur hooks it on the screw
  close: [6.3, 8.0],                                        // the tireur turns the closing handwheel
  lay: [8.0, 9.6],                                          // the pointeur relays for line; the tireur checks the drum
  done: 9.6,
};
const T = TRIM, UP = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, -1);

export class DrillRim {
  constructor(piece, m, scene, heavies) {
    this.p = piece; this.g = piece.gun; this.H = heavies;
    this.cf = { T, words: piece.TY.words || {} };
    // at the start, as every gun in the demonstration: unloaded, the breech open, laid
    this.cycle = 0.4; this.waiting = true; this.fresh = true; this.order = null; this.round = 0;
    this.qeTarget = piece.gun.qeDeg;
    this.group = new THREE.Group(); scene.add(this.group);
    this.shell = buildShell155(m); this.case = buildCaseRim(m); this.spent = buildCaseRim(m);
    for (const o of [this.shell, this.case, this.spent]) { o.traverse((c) => { if (c.isMesh) c.castShadow = true; }); this.group.add(o); }
    this.spent.visible = false;
    // the tire-feu: a cord from the firing gear at the back of the volet (its form ASSUMED, as the 75's)
    this.ropeMat = new THREE.MeshStandardMaterial({ color: 0x9a8a68, roughness: 0.9 });
    this.lanyard = new THREE.Mesh(new THREE.BufferGeometry(), this.ropeMat);
    this.lanyard.frustumCulled = false; this.lanyard.visible = false; this.lanyard.castShadow = true;
    this.toggle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 10).rotateZ(Math.PI / 2), m.wheel);
    this.toggle.visible = false;
    this.group.add(this.lanyard, this.toggle);
    this.lanyardHand = new THREE.Vector3();
    this.taut = 0; this.manualOpen = false;
    this.sfx = () => {}; this.say = () => {};
    this.said = new Set();
    this.g.setBreech(1);
  }
  get ready() { return this.cycle >= T.done && this.order === null; }
  get t() { return this.cycle; }
  get T() { return T; }
  update(dt) {
    const g = this.g, p = this.p, Hv = this.H, W = this.cf.words;
    if (this.order !== null) {
      const o0 = this.order; this.order += dt;
      if (o0 < ORDER.ready + 1e-6) this.say('no1', W.num ? W.num(p.no) : `No. ${p.no}!`);
      if (o0 < ORDER.fire && this.order >= ORDER.fire) this.say('no1', W.fire || 'Fire!');
      if (o0 < ORDER.shot && this.order >= ORDER.shot) {
        this.order = null; this.cycle = 0; this.round++; this.said.clear(); this.opened = false; this.hadSpent = true;
        Hv.fireOne(p);
        this.took = false; this.carryPose = null; this.casePose = null; this.caseFrom = null; this.spentPose = null; this.spentFrom = null; this.spentLand = null;
      }
    } else if (this.waiting) {
      if (p.wantFire) this.waiting = false;
    } else if (this.ready && p.wantFire && this.holdAt == null) {
      p.wantFire = false; this.order = 0;
    } else if (this.cycle < T.done) {
      const to = this.holdAt != null && this.cycle < this.holdAt ? Math.min(this.cycle + dt, this.holdAt) : this.holdAt != null ? this.cycle : this.cycle + dt;
      this.cycle = to; if (this.cycle >= T.done) this.fresh = false;
    }
    const t = this.cycle, cyc = t < T.done;
    if (t >= T.issue[0] && cyc && !this.took) {
      this.took = true; this.stackFrom = p.takeShell ? p.takeShell() : null;
      this.loadedKind = p.bat && p.bat.ammo === 'gas' ? 'gas' : 'he'; this.shell.userData.setKind(this.loadedKind);   // (the nature ordered)
      this.loadedCharge = p.bat ? p.bat.charge : 1;
    }
    const say = (key, role, text, at) => { if (t >= at && !this.said.has(key)) { this.said.add(key); this.say(role, text); } };
    const sound = (key, at) => { if (t >= at && !this.said.has('s:' + key + at)) { this.said.add('s:' + key + at); this.sfx(key); } };
    // the breech: once the recoil has carried the screw back past the catch, the catch holds it there and the
    // barrel runs out without it (the screw turning its quarter as it parts: src/heavy/rim155.js)
    if (cyc && !this.fresh && !this.opened && g.recoilPos * g.recoilLen() >= R155.gap - 0.005) { this.opened = true; g.setBreech(1); this.sfx('breechOpen'); }
    if (cyc) {
      if (W.load) say('load', 'no1', W.load, T.caseOff[0]);
      sound('trayBack', T.toss[0] + 0.45);
      sound('shellLift', T.issue[0] + 0.3);
      sound('shellTray', T.place[1] - 0.2);
      sound('cartIn', T.cHook[1] - 0.2);
      sound('breechClose', T.close[0] + 0.3);
      sound('lock', T.close[1] - 0.05);
    }
    // the elevation: laid; it follows the orders at the handwheel (about 1° a second, ASSUMED). Loaded at the
    // laid elevation (the photographs of 1915 show the shell brought up to a piece laid high)
    const qe = this.qeTarget, d = qe - g.qeDeg;
    const e = Math.abs(d) < 1e-3 ? qe : g.qeDeg + Math.sign(d) * Math.min(Math.abs(d), dt * 1.1);
    this.laying = Math.abs(e - g.qeDeg) > 1e-4;
    if (Math.abs(e - g.qeDeg) > 1e-5) { g.setElev(e); Hv.moved(p); }
    let b;
    if (!cyc) b = this.manualOpen ? 1 : 0;
    else if (t < T.close[0]) b = this.fresh || this.opened ? 1 : 0;
    else b = 1 - win(T.close, t);
    if (Math.abs(b - g.breechT) > 1e-4) { g.setBreech(b); Hv.moved(p); }
    this.placeThings(t);
  }
  // the shell on the tray, its base this far behind the screw's face's (room for the case)
  trayPose(out = { p: new THREE.Vector3(), q: new THREE.Quaternion() }) {
    this.g.screwPoint(-R155.caseL - 0.02, out.p); this.g.screwQuat(out.q); return out;
  }
  placeThings(t) {
    const g = this.g, cyc = t < T.done, P2 = new THREE.Vector3(), Q2 = new THREE.Quaternion();
    g.root.updateMatrixWorld(true);
    // ---- the shell ----
    const sh = this.shell;
    sh.visible = (!cyc && !this.fresh) || (cyc && t >= T.issue[0]);
    if (!cyc) { g.borePoint(-R155.shellSeat, sh.position); g.boreQuat(sh.quaternion); }
    else if (sh.visible) {
      if (t < T.place[0]) {
        if (this.carryPose) { sh.position.copy(this.carryPose.p); sh.quaternion.copy(this.carryPose.q); }
        else if (this.stackFrom) { sh.position.copy(this.stackFrom).y += 0.005; sh.quaternion.setFromUnitVectors(Z1, UP); }
      } else if (t < T.close[0]) {
        const k = win(T.place, t), tp = this.trayPose();
        if (this.carryPose && k < 1) { sh.position.copy(this.carryPose.p).lerp(tp.p, k); sh.quaternion.copy(this.carryPose.q).slerp(tp.q, k); }
        else { sh.position.copy(tp.p); sh.quaternion.copy(tp.q); }
      } else {
        // the case comes up against its base and drives it home
        const k = win(T.close, t);
        g.screwPoint(-R155.caseL - 0.02 * (1 - Math.min(1, k * 12)), sh.position); g.screwQuat(sh.quaternion);
      }
    }
    // ---- the fresh case ----
    const c = this.case;
    c.visible = !cyc ? !this.fresh : t >= T.cIssue[0];
    if (!cyc || t >= T.cHook[1]) { g.screwPoint(0, c.position); g.screwQuat(c.quaternion); }
    else if (c.visible) {
      if (t < T.cHook[0]) {
        if (this.casePose) { c.position.copy(this.casePose.p); c.quaternion.copy(this.casePose.q); this.caseFrom = { p: this.casePose.p.clone(), q: this.casePose.q.clone() }; }
        else { c.position.copy(g.root.localToWorld(P2.set(-1.95, 0.35, 2.9))); c.quaternion.setFromUnitVectors(Z1, UP); }
      } else {
        const k = win(T.cHook, t);
        g.screwPoint(0, P2); g.screwQuat(Q2);
        const from = this.caseFrom || { p: P2.clone().add(new THREE.Vector3(0.3, 0.2, 0.3)), q: Q2.clone() };
        c.position.copy(from.p).lerp(P2, k); c.quaternion.copy(from.q).slerp(Q2, k);
      }
    }
    // ---- the spent case: out on the screw, taken off and thrown clear to the right rear, where it lies ----
    const s = this.spent;
    if (cyc && this.hadSpent && !this.fresh) {
      s.visible = true;
      if (t < T.caseOff[0]) { g.screwPoint(0, s.position); g.screwQuat(s.quaternion); }
      else if (t < T.toss[0]) {
        if (this.spentPose) { s.position.copy(this.spentPose.p); s.quaternion.copy(this.spentPose.q); }
        else { g.screwPoint(0, s.position); g.screwQuat(s.quaternion); }
        this.spentFrom = { p: s.position.clone(), q: s.quaternion.clone() };
      } else {
        if (!this.spentLand) {
          const L = g.root.localToWorld(new THREE.Vector3(-1.25 - Math.random() * 0.45, 0, 1.75 + Math.random() * 0.5));
          L.y = H(L.x, L.z) + R155.caseR;
          this.spentLand = { p: L, q: new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * 6.28) };   // (lying on its side: its axis level)
        }
        const k = win(T.toss, t), from = this.spentFrom || { p: s.position.clone(), q: s.quaternion.clone() };
        s.position.copy(from.p).lerp(this.spentLand.p, k); s.position.y += Math.sin(Math.PI * k) * 0.5;
        s.quaternion.copy(from.q).slerp(this.spentLand.q, k);
      }
    } else if (!cyc && this.spentLand) { s.position.copy(this.spentLand.p); s.quaternion.copy(this.spentLand.q); s.visible = true; }
    else s.visible = false;
    // ---- the tire-feu: hooked on at the order, until just after the shot ----
    const on = this.order !== null || (cyc && t < 0.8 && !this.waiting && !this.fresh);
    this.lanyard.visible = this.toggle.visible = on && this.lanyardHand.lengthSq() > 0;
    if (this.lanyard.visible) {
      const a = g.anchors.lock.getWorldPosition(new THREE.Vector3()), h = this.lanyardHand;
      const pull = this.order !== null && this.order > ORDER.shot - 0.2 || (cyc && t < 0.25);
      this.taut += ((pull ? 1 : 0) - this.taut) * Math.min(1, (pull ? 30 : 4) * 0.016);
      const len = a.distanceTo(h), sag = (1 - this.taut) * Math.min(0.3, 0.06 + len * 0.12);
      const pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(a.clone().lerp(h, u).add(new THREE.Vector3(0, -Math.sin(Math.PI * u) * sag, 0))); }
      this.lanyard.geometry.dispose();
      this.lanyard.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0035, 5, false);
      this.toggle.position.copy(h); this.toggle.quaternion.copy(g.root.getWorldQuaternion(Q2));
    }
  }
}

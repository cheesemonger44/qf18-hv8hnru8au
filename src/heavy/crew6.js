// The detachments of the siege battery's 6-inch howitzers: ten numbers at each, after the General Staff's
// "Gun Drill for the 6-inch B.L. 26-cwt Howitzer" (May 1920). See docs/heavy-artillery-notes.md.
//
//   No. 1  in command: superintends; lays for elevation; checks the charge; orders Load, Home, Ready, Fire
//   No. 2  the breech and the quick-loading gear (right of the breech, facing the front); fires
//   No. 3  lays for line with the dial sight (left, behind the sight, facing the front)
//   Nos. 4 and 5  the trail, the brakes, the tray and the rammer (one each side, facing each other)
//   No. 6  loads the cartridge, from the left;  No. 10, the coverer, prepares and issues cartridges
//   Nos. 7 and 8  carry the shell to the tray, turn about;  No. 9 prepares and issues the shell
//
// Each man is posed every frame from the drill's clock (src/heavy/drill6.js): where he stands, which way he
// faces, where his hands are (on the quick-loading lever, the breech lever, the tray's bearers, the
// rammer's butt, the shell), and what he looks at. The figures are the same as the field detachments'
// (src/crew.js), their arms and legs solved to fit.
import * as THREE from 'three';
import { Man, KINDS, faceYaw, BEHIND } from '../crew.js';
import { sstep } from '../util.js';
import { soldierGeometry, soldierMaterials } from '../soldier.js';
import { H } from '../ground.js';
import { MAP } from '../maps.js';
import { NATION } from '../nation.js';
import { T, ORDER, win, inWin, RAMMER_LEN } from './drill6.js';
import { Det60, NAMES60 } from './crew60.js';
import { NAMES155 } from './crewbange.js';

const IN = 0.0254;
export const ROLES6 = ['no1', 'no2', 'no3', 'no4', 'no5', 'no6', 'no7', 'no8', 'no9', 'no10'];
export const NAMES6 = {
  no1: ['No. 1', 'commands the howitzer; lays for elevation'],
  no2: ['No. 2', 'the breech and the quick-loading gear; fires'],
  no3: ['No. 3', 'lays for line with the dial sight'],
  no4: ['No. 4', 'the trail, the tray and the rammer (right)'],
  no5: ['No. 5', 'the trail, the tray and the rammer (left); uncaps the fuze'],
  no6: ['No. 6', 'loads the cartridge'],
  no7: ['No. 7', 'carries shell'],
  no8: ['No. 8', 'carries shell'],
  no9: ['No. 9', 'prepares and issues the shell'],
  no10: ['No. 10', 'the coverer: prepares and issues the cartridges'],
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// what each man looks like: the field detachments' six, and four more
function kinds6(summer) {
  const k = KINDS(summer);
  const shirt = summer ? 'shirt' : 'tunic';
  return {
    no1: k.no1, no2: k.no2, no3: { ...k.no3, tilt: 0.25 }, no4: k.no4, no5: k.no5, no6: k.no6,
    no7: { dress: shirt, skin: 0.65, build: 0.85, hair: 0.3, stubble: true, tilt: -0.1, gas: k.no4.gas },
    no8: { dress: shirt, skin: 0.35, build: 0.75, hair: 0.9, moustache: true, tilt: 0.02, roll: 0.04, gas: k.no4.gas },
    no9: { dress: 'tunic', skin: 0.5, build: 0.55, hair: 0.45, moustache: true, gas: k.no4.gas, bottle: true },
    // (the British No. 10, the coverer, is a bombardier; in a French detachment Servant 8 is a gunner)
    no10: { dress: 'tunic', skin: 0.4, build: 0.5, hair: 0.15, chevrons: NATION.id !== 'french', gas: k.no4.gas },
  };
}

class Det6 {
  constructor(piece, men, drill) {
    this.p = piece; this.g = piece.gun; this.d = drill; this.men = men;
    this.R = Object.fromEntries(ROLES6.map((r, i) => [r, men[i]]));
    this.group = new THREE.Group();
    men.forEach((m) => this.group.add(m.mesh));
    this.t = 0;
    drill.say = (role, text) => { this.spoke = { role, t: this.t }; this.onSay && this.onSay(this.R[role], text, 2.0); };
    for (const r of ROLES6) { const m = this.R[r]; this.stand(m, ...POSTS[r]); m.cur.root = m.root.clone(); m.cur.yaw = m.yaw; }
  }
  // a point in the howitzer's ground frame, in the world
  W(x, y, z, out = new THREE.Vector3()) { return this.g.root.localToWorld(out.set(x, y, z)); }
  L(world) { return this.g.root.worldToLocal(world.clone()); }
  // stand (or kneel) at x, z in the howitzer's frame, facing (fx, fz)
  stand(m, x, z, fx, fz, kneel = null) {
    for (const h of [m.hand.R, m.hand.L]) { h.dir = h.palm = null; h.pole = null; h.on = false; h.grip = 0.5; }
    m.root.copy(this.W(x, 0, z)); m.root.y = H(m.root.x, m.root.z);
    m.yaw = this.g.root.rotation.y + faceYaw(x, z, fx, fz);
    m.kneel = kneel; m.hipsY = kneel ? 0.53 : 0.925; m.lean = kneel ? 0.2 : 0.04;
  }
  hands(m, R, L, grip = 0.75) {
    if (R) { m.hand.R.on = true; m.hand.R.t.copy(R); m.hand.R.grip = grip; }
    if (L) { m.hand.L.on = true; m.hand.L.t.copy(L); m.hand.L.grip = grip; }
  }
  // a pose for a held thing in front of a man: its centre at his chest (or lower), axis across him
  held(m, y = 1.02, fwd = 0.34, out = { p: new THREE.Vector3(), q: new THREE.Quaternion() }) {
    const yaw = m.cur.yaw, r = m.cur.root;
    out.p.set(r.x - Math.sin(yaw) * fwd, r.y + y, r.z - Math.cos(yaw) * fwd);
    // shell axis (its local −z, base to nose) along his left (−x): nose to his left
    out.q.setFromAxisAngle(UP, yaw + Math.PI / 2);
    return out;
  }
  update(dt, t) {
    this.t += dt;
    const R = this.R, g = this.g, d = this.d, c = d.t, p = this.p;
    const cyc = c < T.done, ord = d.order;
    g.root.updateMatrixWorld(true);
    const breech = g.anchors.breech.getWorldPosition(new THREE.Vector3());
    const ahead = this.W(0, 2, -80);
    const shot = !cyc || d.fresh ? 99 : c;                        // seconds since the shot (none yet, at the start)
    const clear = ord !== null || shot < 0.7;                     // from "Ready" until just after the shot
    if (this.firedSeen !== d.round) { this.firedSeen = d.round; for (const m of this.men) m.react(0.7 + m.rnd() * 0.3); }
    const isCarrier = (r) => (d.round % 2 === 1 ? 'no7' : 'no8') === r;   // turn about
    const look = (m, w) => { m.look.copy(w); m.lookSet = true; };

    // ---------------- No. 1 ----------------
    {
      const m = R.no1;
      if (clear) {
        // where he can see the breech and the detachment: "Ready", then a glance at the breech, "Fire"
        this.stand(m, -1.75, 1.2, 0, 0.7); look(m, ord !== null && ord > ORDER.fire - 0.5 ? breech : ahead);
        // (he raises his arm only for a salvo or quick battery fire, under 6 seconds: drill, p. 9)
        m.task = ord !== null ? (ord < ORDER.fire ? 'orders “Ready”' : 'glances at the breech and orders “Fire”') : 'watches the round go';
      } else if (cyc && (inWin(T.lay, c) || inWin(T.toFire, c)) || d.laying) {
        // he lays for elevation: the sight clinometer's bubble, the elevating handwheel
        this.stand(m, -0.98, 1.22, -0.5, 0.6); m.lean = 0.3; m.hipsY = 0.86;
        this.hands(m, g.anchors.elevWheel.getWorldPosition(new THREE.Vector3()).add(V(0, 0.1, 0)), null);
        look(m, g.anchors.clino.getWorldPosition(new THREE.Vector3()));
        m.task = 'lays for elevation by the sight clinometer';
      } else if (cyc && inWin(T.cShow, c)) {
        this.stand(m, -1.15, 1.75, -1.1, 2.4); look(m, d.cart.position);
        m.task = 'checks the charge on the cartridge';
      } else if (cyc && c >= T.push[0] && c < T.home[1]) {
        this.stand(m, -1.6, 1.35, 0, 1.2); look(m, breech);
        m.task = c >= T.home[0] ? 'orders “Home”' : 'supervises the loading';
      } else {
        this.stand(m, -1.85, 1.0, 0, 0.9);
        m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.5; m.hand.R.pole = m.hand.L.pole = BEHIND;
        m.mesh.localToWorld(m.hand.R.t.set(0.03, 0.93, 0.155)); m.mesh.localToWorld(m.hand.L.t.set(-0.035, 0.95, 0.16));
        look(m, cyc ? breech : m.idleLook([breech, ahead, this.W(1.5, 1, 3)]));
        m.task = cyc ? 'supervises the service of the howitzer' : 'his howitzer loaded and laid: waits for the order';
      }
    }
    // ---------------- No. 2: the quick-loading gear, the breech, the lanyard ----------------
    {
      const m = R.no2;
      const ql = g.anchors.ql.getWorldPosition(new THREE.Vector3()), slide = g.anchors.slideR.getWorldPosition(new THREE.Vector3()), lever = g.anchors.lever.getWorldPosition(new THREE.Vector3());
      const lock = g.anchors.lock.getWorldPosition(new THREE.Vector3());
      if (clear) {
        if (ord !== null && ord < 0.6) {
          // hooks the firing wedge over the striker
          this.stand(m, 0.6, 1.0, 0, 0.4); m.lean = 0.25; this.hands(m, lock, lock.clone().add(V(0, -0.05, 0.05)));
          m.task = 'hooks the lanyard on';
        } else {
          // clear of the wheel, facing the front, the toggle in his right hand, the lanyard's middle in his left
          this.stand(m, 1.5, 1.15, 1.2, -2); m.lean = 0.08;
          const jerk = ord !== null && ord > ORDER.shot - 0.18 ? 0.18 : 0;
          const hand = this.W(1.32, 1.0, 1.25 + jerk);
          this.hands(m, hand, this.W(1.25, 1.05, 0.95), 0.9);
          d.lanyardHand.copy(hand);
          m.task = ord !== null && ord >= ORDER.fire ? 'jerks the lanyard: fires' : 'stands clear of the wheel, the lanyard in his hand';
        }
        look(m, breech);
      } else if (cyc && (inWin(T.ql, c) || inWin(T.toFire, c))) {
        this.stand(m, 0.64, 1.25, 0.1, 0); m.lean = 0.3;
        this.hands(m, ql, slide);
        look(m, slide);
        m.task = inWin(T.ql, c) ? 'lifts the quick-loading lever: the breech comes up to the loading position' : 'bears down on the lever and lowers the breech to the firing position';
      } else if (cyc && (inWin(T.open, c) || inWin(T.close, c))) {
        this.stand(m, 0.72, 1.3, 0, 0.6); m.lean = 0.38;
        this.hands(m, breech.clone().add(V(0, 0.08, 0)), lever);
        look(m, breech);
        m.task = inWin(T.open, c) ? 'opens the breech: the lever to the rear and round to the right' : 'closes the breech';
      } else if (cyc && (inWin(T.tube, c) || inWin(T.lock, c))) {
        this.stand(m, 0.7, 1.3, 0, 0.6); m.lean = 0.4;
        const wipe = Math.sin(this.t * 9) * 0.03;
        this.hands(m, lock.clone().add(V(wipe, 0, 0.03)), breech.clone().add(V(0.12, 0.04, 0.02)));
        look(m, lock);
        m.task = inWin(T.tube, c) ? 'ejects the tube and wipes the vent' : 'puts a tube in the vent and closes the lock';
      } else if (cyc && c >= T.rammerUp[0] && c < T.home[1]) {
        // he and No. 3 steady the breech carrier and the tray
        this.stand(m, 0.7, 1.2, 0, 0.6); m.lean = 0.38;
        this.hands(m, lever, d.tray.localToWorld(V(0.17, 0.02, 0.12)));
        look(m, breech); m.task = 'steadies the breech carrier and the tray';
      } else {
        this.stand(m, 0.68, 1.05, 0.4, -1); look(m, cyc ? breech : m.idleLook([breech, ahead]));
        m.task = 'at his post by the breech';
      }
    }
    // ---------------- No. 3: lays for line ----------------
    {
      const m = R.no3;
      if (clear) {
        this.stand(m, -1.3, 1.15, -1.2, -2); look(m, ahead);
        m.task = 'stands clear, facing the front';
      } else if (cyc && c >= T.rammerUp[0] && c < T.home[1]) {
        this.stand(m, -0.64, 1.25, 0, 0.6); m.lean = 0.35;
        this.hands(m, d.tray.localToWorld(V(-0.17, 0.02, 0.1)), d.tray.localToWorld(V(-0.17, 0.02, 0.35)));
        look(m, breech); m.task = 'steadies the tray';
      } else {
        // behind the dial sight, facing the front, his eye to it
        const eye = g.anchors.sightEye.getWorldPosition(new THREE.Vector3());
        const loc = this.L(eye);
        // (the sight is over the trail's left bracket: he stands beside the bracket, turned a little in,
        // and stoops to the eyepiece)
        this.stand(m, -0.7, loc.z + 0.36, loc.x + 0.12, loc.z - 3);
        m.hipsY = 0.84; m.lean = 0.3;
        look(m, ahead); m.squintBase = 0.35;
        const laying = cyc && inWin(T.lay, c) || d.laying;
        this.hands(m, g.anchors.travWheel.getWorldPosition(new THREE.Vector3()).add(V(0, 0.12, 0)), null);
        m.task = laying ? 'lays for line: the dial sight on the aiming point' : 'at the dial sight';
      }
    }
    // ---------------- Nos. 4 and 5: the tray, the rammer ----------------
    for (const [r, s] of [['no4', 1], ['no5', -1]]) {
      const m = R[r];
      const tray = d.tray, grips = tray.userData.grips[s > 0 ? 'R' : 'L'];
      const gripW = (i) => tray.localToWorld(grips[i].clone());
      const trayC = this.L(tray.localToWorld(V(0, 0, tray.userData.len / 2)));
      const butt = d.rammer.localToWorld(V(0, 0, RAMMER_LEN - 0.08)), buttL = this.L(butt);
      const onRammer = cyc && c >= T.rammerUp[0] + 0.8 && c < T.home[1] + 0.2;
      if (clear) {
        this.stand(m, s * 1.55, 1.9, s * 1.55, -2); look(m, ahead);
        m.task = 'stands clear, facing the front';
      } else if (cyc && (inWin(T.lift, c) || inWin(T.tBack, c) || (c >= T.uncap[0] + 0.6 && c < T.lift[0]) || (c >= T.tBack[0] - 0.4 && c < T.tBack[0]))) {
        // at the tray's bearers, one each side: lift it from the trail onto the cradle slides, and back
        this.stand(m, s * 0.74, trayC.z, 0, trayC.z); m.yaw = g.root.rotation.y + (s > 0 ? Math.PI / 2 : -Math.PI / 2);
        // (down to it on the trail, his back straight and his knees bent; up with it to the breech)
        const low = 1 - sstep(0.55, 1.05, gripW(0).y - m.root.y);
        m.lean = 0.3 + 0.45 * low; m.hipsY = 0.9 - 0.42 * low;
        // (facing in across the trail: No. 4's right hand is towards the front, No. 5's towards the rear)
        this.hands(m, gripW(s > 0 ? 0 : 1), gripW(s > 0 ? 1 : 0), 0.9);
        look(m, gripW(0));
        m.task = c >= T.tBack[0] - 0.4 ? 'puts the tray back on the trail' : 'lifts the tray onto the cradle slides';
      } else if (onRammer) {
        // on the rammer, facing the rear, bending from the hips, both hands on its butt: at "Home" they ram
        // (straddling the trail arm just in front of the top plate, either side of the stave, facing the rear)
        this.stand(m, s * 0.53, Math.min(1.76, buttL.z - 0.42), s * 0.18, buttL.z + 2); m.lean = 0.5; m.hipsY = 0.86;
        this.hands(m, butt.clone().add(V(0, 0.02, 0)).addScaledVector(this.W(s, 0, 0).sub(this.W(0, 0, 0)), 0.05), butt.clone().add(V(0, -0.02, 0)).addScaledVector(this.W(s, 0, 0).sub(this.W(0, 0, 0)), -0.03), 0.95);
        look(m, butt);
        m.task = c >= T.home[0] ? 'rams home' : 'takes post on the rammer';
      } else if (r === 'no5' && cyc && inWin(T.uncap, c)) {
        // uncaps the fuze, the shell in the tray on the trail
        const nose = d.trayPoint(0.04).p, nl = this.L(nose);
        this.stand(m, -0.55, nl.z + 0.15, nl.x, nl.z); m.lean = 0.5; m.hipsY = 0.8;
        this.hands(m, nose, nose.clone().add(V(0, -0.03, 0.12)));
        look(m, nose); m.task = 'uncaps the fuze';
      } else if (r === 'no5' && cyc && inWin(T.push, c)) {
        // pushes the shell into the chamber with the palm of his right hand, till its base is flush
        const base = d.shell.getWorldPosition(new THREE.Vector3()), bl = this.L(base);
        this.stand(m, -0.62, bl.z + 0.32, 0.05, bl.z - 1); m.lean = 0.4;
        const ax = new THREE.Vector3(0, 0, -1).applyQuaternion(d.shell.quaternion);
        this.hands(m, base.clone().addScaledVector(ax, -0.01), base.clone().addScaledVector(ax, 0.25).add(V(-0.05, 0.06, 0)));
        m.hand.R.dir = UP.clone(); m.hand.R.palm = ax.clone();
        look(m, base); m.task = 'pushes the shell into the chamber';
      } else if (r === 'no5' && cyc && ((c >= T.rammerUp[0] && c < T.rammerUp[0] + 0.8) || inWin(T.rBack, c))) {
        // picks up the rammer (its head under his right arm) and puts its head against the shell; and back
        const mid = d.rammer.localToWorld(V(0, 0, 0.55)), ml = this.L(mid);
        this.stand(m, Math.min(ml.x - 0.35, -0.66), ml.z + 0.1, ml.x, ml.z); m.lean = 0.45; m.hipsY = 0.85;
        this.hands(m, mid, d.rammer.localToWorld(V(0, 0, 1.0)));
        look(m, d.rammer.localToWorld(V(0, 0, 0)));
        m.task = inWin(T.rBack, c) ? 'puts the rammer back' : 'picks up the rammer';
      } else {
        // at his post: in line with the front pump brackets, a yard clear of the trail, facing the trail
        this.stand(m, s * 1.38, 2.08, 0, 2.08);
        look(m, cyc ? breech : m.idleLook([breech, ahead, this.W(-s * 1.4, 1.3, 2.1)]));
        m.task = 'at his post by the trail';
      }
    }
    // ---------------- Nos. 9, 7 and 8: the shell ----------------
    {
      const n9 = R.no9;
      const carrier = R[isCarrier('no7') ? 'no7' : 'no8'], other = R[isCarrier('no7') ? 'no8' : 'no7'];
      const stack = d.stackAt || (d.stackAt = this.L(this.p.stackPoint ? this.p.stackPoint() : this.W(2.0, 0, 2.2)));
      // No. 9 at the shell: lifts the shell from the stack and hands it over
      if (cyc && inWin(T.issue, c)) {
        const k = win(T.issue, c);
        // (a 100-lb shell up off the planks: he squats to it and lifts with his legs)
        const low = 1 - sstep(0.25, 0.6, k);
        const sf = d.stackFrom ? this.L(d.stackFrom) : stack;   // (the shell he takes)
        this.stand(n9, sf.x + 0.12, sf.z + 0.4, sf.x, sf.z); n9.lean = 0.25 + 0.35 * low; n9.hipsY = 0.9 - 0.4 * low;
        // the carrier comes to him and takes it
        this.stand(carrier, sf.x - 0.42, sf.z + 0.48, sf.x, sf.z - 0.1);
        carrier.hipsY = 0.9 - 0.3 * (1 - sstep(0.3, 0.7, k)); carrier.lean = 0.2 + 0.3 * (1 - sstep(0.3, 0.7, k));
        const hp = this.held(carrier, 0.75 + 0.27 * k, 0.32);
        if (k < 0.45) {
          // from standing on its base in the stack (where No. 9 took it from) up and over to be carried
          const st = d.stackFrom ? d.stackFrom.clone() : this.W(stack.x, 0, stack.z);
          const kk = k / 0.45, upright = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), UP);
          st.y += 0.005 + Math.sin(Math.PI * 0.5 * kk) * 0.35;
          const toP = hp.p.clone(), toQ = hp.q.clone();
          hp.p.copy(st).lerp(toP, sstep(0.3, 1, kk)); hp.q.copy(upright).slerp(toQ, sstep(0.2, 1, kk));
        }
        d.carryPose = hp;
        n9.task = 'issues a shell'; carrier.task = 'takes the shell';
      } else {
        this.stand(n9, stack.x + 0.55, stack.z + 0.65, stack.x, stack.z, 'R'); n9.lean = 0.45;
        const brush = this.W(stack.x + 0.1, 0.45 + Math.sin(this.t * 7) * 0.05, stack.z + 0.1);
        this.hands(n9, brush, this.W(stack.x + 0.05, 0.4, stack.z));
        look(n9, brush); n9.task = 'cleans and sorts the shell';
      }
      if (cyc && inWin(T.carry, c)) {
        // he carries it to the gun, cradled in his arms (100 lb)
        const k = win(T.carry, c);
        const a = V(stack.x - 0.35, 0, stack.z + 0.5), b = V(0.72, 0, 2.38);
        const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k + Math.sin(Math.PI * k) * 0.35;
        this.stand(carrier, x, z, k < 0.85 ? b.x : 0, k < 0.85 ? b.z - 0.3 : 2.38);
        carrier.lean = 0.12;
        d.carryPose = this.held(carrier, 1.02, 0.3);
        carrier.task = 'carries the shell to the gun';
      } else if (cyc && inWin(T.place, c)) {
        // across the tray, then turned fuze to the front till it drops in, and slid to the rear
        this.stand(carrier, 0.64, 2.38, 0, 2.38); carrier.lean = 0.5; carrier.hipsY = 0.78;
        carrier.task = 'places the shell in the tray';
      } else if (!(cyc && inWin(T.issue, c))) {
        this.stand(carrier, stack.x - 0.4, stack.z + 0.85, stack.x, stack.z); carrier.task = 'waits his turn at the shell';
        d.carryPose = null;
      }
      this.stand(other, stack.x + 0.9, stack.z + 0.9, stack.x, stack.z); other.task = 'waits his turn at the shell';
      look(other, cyc ? breech : other.idleLook([breech, ahead]));
      // the carrier's hands on the shell: under it, one at each end
      if (d.shell.visible && (cyc && (inWin(T.issue, c) && win(T.issue, c) > 0.45 || inWin(T.carry, c) || inWin(T.place, c)))) {
        const sh = d.shell, ax = new THREE.Vector3(0, 0, -1).applyQuaternion(sh.quaternion);
        const mid = sh.localToWorld(V(0, 0, -0.3));
        this.hands(carrier, mid.clone().addScaledVector(ax, -0.2).add(V(0, -0.07, 0)), mid.clone().addScaledVector(ax, 0.2).add(V(0, -0.07, 0)), 0.85);
        carrier.hand.R.palm = UP.clone(); carrier.hand.L.palm = UP.clone();
        look(carrier, inWin(T.place, c) ? d.tray.position : this.W(0.4, 0.5, 2.0));
      } else if (!(cyc && inWin(T.issue, c))) look(carrier, cyc ? breech : carrier.idleLook([breech, ahead]));
      if (cyc && inWin(T.issue, c)) {
        // No. 9's hands under it too, as he lifts it and hands it over
        const sh = d.shell, ax = new THREE.Vector3(0, 0, -1).applyQuaternion(sh.quaternion), mid = sh.localToWorld(V(0, 0, -0.3));
        if (win(T.issue, c) < 0.5) this.hands(n9, mid.clone().addScaledVector(ax, 0.25).add(V(0, -0.06, 0)), mid.clone().addScaledVector(ax, -0.25).add(V(0, -0.06, 0)), 0.85);
        else { n9.hand.R.on = n9.hand.L.on = false; }   // (the carrier has it)
        look(n9, mid); look(carrier, mid);
      }
    }
    // ---------------- No. 10 and No. 6: the cartridge ----------------
    {
      const n10 = R.no10, n6 = R.no6;
      const box = V(-1.95, 0, 2.45);
      if (cyc && inWin(T.cIssue, c)) {
        const k = win(T.cIssue, c);
        this.stand(n10, box.x - 0.2, box.z + 0.42, box.x, box.z); n10.lean = 0.6 - 0.4 * k; n10.hipsY = 0.6 + 0.3 * k;
        this.stand(n6, box.x + 0.45, box.z + 0.35, box.x, box.z);
        const hp = this.held(n6, 0.7 + 0.35 * k, 0.33);
        hp.q.setFromAxisAngle(UP, n6.cur.yaw + Math.PI / 2);
        if (k < 0.45) hp.p.lerp(this.W(box.x, 0.3, box.z), 1 - k / 0.45);
        d.cartPose = hp;
        n10.task = 'issues a cartridge'; n6.task = 'takes the cartridge';
      } else {
        this.stand(n10, box.x - 0.3, box.z + 0.55, box.x, box.z, 'L'); n10.lean = 0.35;
        this.hands(n10, this.W(box.x, 0.35, box.z), this.W(box.x - 0.12, 0.33, box.z + 0.05));
        look(n10, this.W(box.x, 0.3, box.z)); n10.task = 'prepares cartridges: the sections above the charge ordered removed';
      }
      if (cyc && inWin(T.cCarry, c)) {
        const k = win(T.cCarry, c);
        const a = V(box.x + 0.45, 0, box.z + 0.35), b = V(-0.75, 0, 1.95);
        this.stand(n6, a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, -1.3, 1.6);
        d.cartPose = this.held(n6, 1.05, 0.3); d.cartPose.q.setFromAxisAngle(UP, n6.cur.yaw + Math.PI / 2);
        n6.task = 'brings the cartridge';
      } else if (cyc && (inWin(T.cShow, c) || (c >= T.cShow[1] && c < T.cLoad[0]))) {
        const show = inWin(T.cShow, c);
        this.stand(n6, -0.75, 1.95, show ? -1.15 : 0, show ? 1.75 : 1.0);
        d.cartPose = this.held(n6, show ? 1.15 : 1.05, 0.33); d.cartPose.q.setFromAxisAngle(UP, n6.cur.yaw + Math.PI / 2);
        n6.task = show ? 'shows the cartridge to No. 1, charge number up' : 'waits to load the cartridge';
      } else if (cyc && inWin(T.cLoad, c)) {
        this.stand(n6, -0.66, 1.3, 0, 0.65); n6.lean = 0.4;
        n6.task = c > T.cLoad[1] - 0.3 ? 'reports “In”' : 'places the cartridge in the chamber, igniter to the vent';
      } else if (!(cyc && inWin(T.cIssue, c))) {
        this.stand(n6, -1.45, 2.95, box.x, box.z); n6.task = 'at the cartridges';
        d.cartPose = null;
      }
      if (d.cart.visible && cyc && c >= T.cIssue[0] && c < T.cLoad[1]) {
        const ct = d.cart, ax = new THREE.Vector3(0, 0, -1).applyQuaternion(ct.quaternion), mid = ct.localToWorld(V(0, 0, -0.14));
        const k = inWin(T.cIssue, c) ? win(T.cIssue, c) : 1;
        // No. 10 takes it from the box and hands it up; No. 6 takes it from him
        if (k < 0.5) { this.hands(n10, mid.clone().addScaledVector(ax, -0.1).add(V(0, -0.05, 0)), mid.clone().addScaledVector(ax, 0.1).add(V(0, -0.05, 0)), 0.7); look(n10, mid); }
        if (k > 0.5) this.hands(n6, mid.clone().addScaledVector(ax, -0.1).add(V(0, -0.05, 0)), mid.clone().addScaledVector(ax, 0.1).add(V(0, -0.05, 0)), 0.7);
        else { n6.hand.R.on = n6.hand.L.on = false; }
        look(n6, mid);
      } else look(n6, cyc ? breech : n6.idleLook([breech, ahead]));
    }
    // whoever speaks, the men with nothing in hand look at him
    if (this.spoke && this.t - this.spoke.t < 1.0) {
      const head = this.R[this.spoke.role].b.head.getWorldPosition(new THREE.Vector3());
      for (const [r, m] of Object.entries(R)) if (r !== this.spoke.role && r !== 'no3' && !m.hand.R.on) m.look.copy(head);
    }
    for (const m of this.men) m.update(dt, t);
  }
}
// where each man waits, before the first round (x, z, facing x, z), in the howitzer's frame
const POSTS = {
  no1: [-1.85, 1.0, 0, 0.9], no2: [0.68, 1.05, 0.4, -1], no3: [-0.45, 1.25, -0.45, -2], no4: [1.38, 2.08, 0, 2.08], no5: [-1.38, 2.08, 0, 2.08],
  no6: [-1.45, 2.95, -1.95, 2.45], no7: [1.6, 3.05, 2.0, 2.2], no8: [2.9, 3.1, 2.0, 2.2], no9: [2.55, 2.85, 2.0, 2.2], no10: [-2.25, 3.0, -1.95, 2.45],
};

export function buildHeavyCrews(scene, heavies, opts = {}) {
  const mats = soldierMaterials();
  const kinds = kinds6(MAP.summer);
  const geos = Object.fromEntries(ROLES6.map((r) => [r, soldierGeometry(kinds[r])]));
  const group = new THREE.Group(); scene.add(group);
  let seed = 3100;
  // (the 60-pounder and the de Bange are served alike: src/heavy/crew60.js, src/heavy/crewbange.js)
  const dets = heavies.pieces.map((p) => {
    const roles = p.TY.names ? Object.keys(p.TY.names) : ROLES6;
    const men = roles.map((r) => new Man(geos[r], mats, seed++));
    const det = p.TY.Det ? new p.TY.Det(p, men, p.drill) : p.type === 'gun60' || p.type === 'bange155' ? new Det60(p, men, p.drill) : new Det6(p, men, p.drill);
    group.add(det.group);
    return det;
  });
  const crew = {
    group, dets, visible: true,
    setVisible(on) { crew.visible = on; group.visible = on; },
    // every man, with what he is called (for the labels in main.js)
    men: dets.flatMap((d) => Object.keys(d.R).map((r) => { const N = d.p.TY.names || (d.p.type === 'gun60' ? NAMES60 : d.p.type === 'bange155' ? NAMES155 : NAMES6); return [d.R[r], [`${N[r][0]}`, `${d.p.TY.short} · ${NATION.piece(d.p.no, d.p.TY.piece === 'howitzer')} · ${N[r][1]}`]]; })),
    update(dt, t, camera) {
      if (!crew.visible) return;
      crew.frame = (crew.frame || 0) + 1;
      for (const d of dets) {
        const dist = camera.position.distanceTo(d.p.gun.root.position);
        d.group.visible = dist < 700;
        if (!d.group.visible) continue;
        const every = dist < 120 ? 1 : dist < 350 ? 3 : 8;
        d.acc = (d.acc || 0) + dt;
        if ((crew.frame + d.p.no) % every) continue;
        d.update(d.acc, t);
        d.acc = 0;
      }
    },
  };
  crew.onSay = null;
  for (const d of dets) d.onSay = (m, text, secs) => crew.onSay && crew.onSay(m, text, secs);
  return crew;
}

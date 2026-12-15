// The detachment of a Rimailho: nine men, as the drill of 1922 for the 155 C gives them (cited from the
// Règlement provisoire de manœuvre de l'artillerie lourde, 155 C, by G. François on the forum Pages 14-18:
// docs/rim155-notes.md). That drill is the Schneider's; that the Rimailho was served by the same nine is
// ASSUMED, as are every man's duties and posts, which the drill of 1913 for this piece would give (not read).
//
//   Chef de pièce (no1)   commands
//   Tireur (no2)          the range drum and the elevating handwheel; closes the breech with its handwheel; fires
//   Pointeur (no3)        seated on the left, at the sight: lays for line, the trail moved by the handspike
//   Chargeur (no4)        takes the spent case off the screw; hooks the fresh one on
//   Pourvoyeurs (no5, no6) bring the 43-kg shell between them and lay it on the tray
//   Artificier (no7)      fuzes the shell at the stack
//   Auxiliaires (no8, no9) the cases: one issues them from the boxes, the other brings them up
//
// Placed every frame from the drill's clock (src/heavy/drillrim.js), as the other heavies' detachments are.
// The shell at the right rear, the cases at the left (ASSUMED), so the pourvoyeurs come up on the right of the
// trail and the chargeur works on the left, behind the seated pointeur.
import * as THREE from 'three';
import { BEHIND } from '../crew.js';
import { Det60 } from './crew60.js';
import { ORDER, win, inWin } from './drillrim.js';

export const NAMESRIM = {
  no1: ['Chef de pièce', 'commands the piece'],
  no2: ['Tireur', 'the range drum and the elevating handwheel; closes the breech; fires'],
  no3: ['Pointeur', 'seated at the sight: lays for line'],
  no4: ['Chargeur', 'takes off the spent case; hooks on the fresh one'],
  no5: ['Pourvoyeur', 'brings the shell with the other pourvoyeur'],
  no6: ['Pourvoyeur', 'brings the shell with the other pourvoyeur'],
  no7: ['Artificier', 'fuzes the shell'],
  no8: ['Auxiliaire', 'brings the cartridge case'],
  no9: ['Auxiliaire', 'issues the cartridge cases'],
};
const ROLES = Object.keys(NAMESRIM);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const STACKRIM = V(2.05, 0, 3.0), BOXRIM = V(-1.95, 0, 2.9);
const POSTS = {
  no1: [-1.55, 2.25, 0, 0.6], no2: [1.0, 0.95, 0.2, 0.75], no4: [-0.55, 2.35, 0, 1.4],
  no5: [1.35, 2.25, 0.4, 1.2], no6: [1.55, 1.65, 0.4, 1.2], no7: [2.55, 2.85, 2.05, 3.0],
  no8: [-1.35, 2.85, -1.95, 2.9], no9: [-2.45, 3.25, -1.95, 2.9],
};

export class DetRim {
  constructor(piece, men, drill) {
    this.p = piece; this.g = piece.gun; this.d = drill; this.men = men; this.cf = {}; this.board = 0; this.dz = 0;
    this.R = Object.fromEntries(ROLES.map((r, i) => [r, men[i]]));
    this.group = new THREE.Group();
    men.forEach((m) => this.group.add(m.mesh));
    this.t = 0;
    drill.say = (role, text) => { this.spoke = { role, t: this.t }; this.onSay && this.onSay(this.R[role], text, 2.0); };
    for (const r of ROLES) { const m = this.R[r]; if (POSTS[r]) this.stand(m, ...POSTS[r]); else this.stand(m, -0.52, 1.06, -0.4, -1); m.cur.root = m.root.clone(); m.cur.yaw = m.yaw; }
  }
  update(dt, t) {
    this.t += dt;
    const R = this.R, g = this.g, d = this.d, c = d.t, T = d.cf.T, cyc = c < T.done, ord = d.order;
    g.root.updateMatrixWorld(true);
    const P = (a) => g.anchors[a].getWorldPosition(new THREE.Vector3());
    const breech = P('breech'), screw = P('screw'), ahead = this.W(0, 2, -80);
    const clear = ord !== null || (cyc && !d.fresh && c < 0.7);
    if (this.firedSeen !== d.round) { this.firedSeen = d.round; for (const m of this.men) m.react(0.7 + m.rnd() * 0.3); }
    const look = (m, w) => { m.look.copy(w); m.lookSet = true; };
    const shellOut = cyc && c >= T.issue[0] && c < T.close[0];

    // ---------------- the chef de pièce ----------------
    {
      const m = R.no1;
      this.stand(m, -1.55, 2.25, 0, 0.6);
      m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.5; m.hand.R.pole = m.hand.L.pole = BEHIND;
      m.mesh.localToWorld(m.hand.R.t.set(0.03, 0.93, 0.155)); m.mesh.localToWorld(m.hand.L.t.set(-0.035, 0.95, 0.16));
      look(m, ord !== null && ord > ORDER.fire - 0.5 ? breech : cyc ? breech : m.idleLook([breech, ahead]));
      m.task = ord !== null ? (ord < ORDER.fire ? 'calls the piece' : 'orders “Feu !”') : cyc ? 'superintends the service of the piece' : 'his piece loaded and laid: waits for the order';
    }
    // ---------------- the pointeur: seated at the sight ----------------
    {
      const m = R.no3, st = P('seat'), sl = this.L(st), eye = P('sightEye');
      this.stand(m, sl.x - 0.02, sl.z + 0.05, sl.x + 0.1, sl.z - 2);
      m.seat = true; m.hipsY = st.y - m.root.y + 0.06; m.lean = 0.42;
      this.hands(m, P('osc'), P('sight').add(V(-0.05, -0.05, 0)), 0.8);
      look(m, eye.clone().add(V(0, 0, -2))); m.squintBase = 0.35;
      m.task = cyc && inWin(T.lay, c) ? 'lays for line at the sight' : 'at the sight, seated on the left';
    }
    // ---------------- the tireur: the drum, the handwheels, the tire-feu ----------------
    {
      const m = R.no2;
      if (clear) {
        this.stand(m, 1.45, 1.2, 1.2, -2); m.lean = 0.08;
        const jerk = ord !== null && ord > ORDER.shot - 0.18 ? 0.2 : 0, hand = this.W(1.3, 1.0, 1.3 + jerk);
        this.hands(m, hand, this.W(1.25, 1.05, 1.0), 0.9); d.lanyardHand.copy(hand);
        look(m, breech); m.task = ord !== null && ord >= ORDER.fire ? 'pulls the tire-feu: fires' : 'stands clear, the tire-feu in his right hand';
      } else if (cyc && inWin(T.close, c)) {
        const w = P('closeWheel'), wl = this.L(w);
        this.stand(m, wl.x + 0.5, Math.max(wl.z + 0.15, 1.0), wl.x, wl.z); m.lean = 0.38;   // (behind the wheel, reaching forward)
        const a = c * 9;
        this.hands(m, w.clone().add(V(0.02, Math.cos(a) * 0.12, Math.sin(a) * 0.12)), w.clone().add(V(0.02, -Math.cos(a) * 0.1, -Math.sin(a) * 0.1)), 0.9);
        look(m, screw); m.task = 'turns the handwheel: the case drives the shell home, the screw closes';
      } else {
        const w = P('elevWheel'), wl = this.L(w);
        this.stand(m, wl.x + 0.5, Math.max(wl.z + 0.1, 1.0), wl.x - 0.3, wl.z - 0.4); m.lean = 0.28;
        this.hands(m, w.clone().add(V(0.03, 0.13, 0)), P('drum').add(V(0.06, 0.08, 0)), 0.85);
        look(m, P('drum'));
        m.task = (cyc && inWin(T.lay, c)) || d.laying ? 'sets the range on the drum, elevates with the handwheel' : 'at the drum and the elevating handwheel';
      }
    }
    // ---------------- the chargeur: the cases ----------------
    {
      const m = R.no4, sl = this.L(screw);
      if (clear) { this.stand(m, -0.9, 2.6, -0.5, 0.5); look(m, breech); m.task = 'stands clear'; }
      else if (cyc && !d.fresh && inWin(T.caseOff, c)) {
        this.stand(m, sl.x - 0.66, sl.z + 0.4, sl.x, sl.z); m.lean = 0.35;
        d.spentPose = null;
        const cp = d.spent.localToWorld(V(0, 0, -0.09));
        this.hands(m, cp.clone().add(V(0.05, 0, 0)), cp.clone().add(V(-0.05, -0.03, 0.02)), 0.85);
        look(m, cp); m.task = 'unhooks the spent case from the screw';
      } else if (cyc && !d.fresh && inWin(T.toss, c)) {
        this.stand(m, sl.x - 0.66, sl.z + 0.4, -1.5, 1.8); m.lean = 0.2;
        if (win(T.toss, c) < 0.3) this.hands(m, d.spent.position, null, 0.85);
        look(m, this.W(-1.5, 0, 2.0)); m.task = 'throws the spent case clear';
      } else if (cyc && c >= T.cCarry[1] - 0.6 && c < T.cHook[1]) {
        this.stand(m, sl.x - 0.66, sl.z + 0.4, sl.x, sl.z); m.lean = 0.35;
        if (c < T.cHook[0]) { d.casePose = this.held(m, 1.0, 0.32); d.casePose.q.copy(g.screwQuat(new THREE.Quaternion())); }
        this.hands(m, d.case.localToWorld(V(0.05, 0, -0.06)), d.case.localToWorld(V(-0.05, -0.02, -0.12)), 0.85);
        look(m, screw); m.task = c < T.cHook[0] ? 'takes the case' : 'hooks the case on the screw';
      } else {
        this.stand(m, sl.x - 0.7, Math.max(sl.z + 0.55, 2.0), sl.x, sl.z); m.lean = 0.1;
        look(m, cyc ? screw : m.idleLook([breech, ahead])); m.task = 'behind the breech, on the left';
      }
    }
    // ---------------- the pourvoyeurs: the shell between them ----------------
    {
      const a = R.no5, b = R.no6, stack = d.stackFrom ? this.L(d.stackFrom) : STACKRIM;
      if (shellOut && c >= T.carry[0]) {
        const tp = d.trayPose(), tl = this.L(tp.p);
        if (c < T.place[0]) {
          // they lift it from the stack and walk it up the right of the trail, base to the rear
          const k = win(T.carry, c), lift = Math.min(1, k / 0.25), walk = Math.max(0, (k - 0.25) / 0.75);
          const from = V(stack.x - 0.5, 0, stack.z - 0.1), to = V(tl.x + 0.62, 0, tl.z - 0.28);
          const at = from.clone().lerp(to, walk);
          this.stand(a, at.x, at.z + 0.42, at.x - 1, at.z + 0.42); this.stand(b, at.x, at.z - 0.12, at.x - 1, at.z - 0.12);
          a.lean = b.lean = 0.12 + 0.3 * (1 - lift);
          const mid = this.W(at.x - 0.45, 0.55 + 0.4 * lift, at.z + 0.15);   // (held out from the body, clear of their arms)
          const pose = d.carryPose || { p: new THREE.Vector3(), q: new THREE.Quaternion() };
          pose.p.copy(mid);
          pose.q.copy(tp.q).slerp(new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), V(0, 1, 0)), (1 - lift) * 0.999);
          pose.p.addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(pose.q), -0.3);   // (the shell's middle in their hands)
          d.carryPose = pose;
        } else {
          this.stand(a, tl.x + 0.6, tl.z + 0.3, tl.x, tl.z + 0.15); this.stand(b, tl.x + 0.6, tl.z - 0.25, tl.x, tl.z - 0.35);
          a.lean = b.lean = 0.35;
        }
        const ax = new THREE.Vector3(0, 0, -1).applyQuaternion(d.shell.quaternion);
        const base = d.shell.position.clone(), nose = base.clone().addScaledVector(ax, 0.45);
        this.hands(a, base.clone().add(V(0.05, -0.06, 0)), base.clone().addScaledVector(ax, 0.1).add(V(0.06, -0.07, 0)), 0.9);
        this.hands(b, nose.clone().add(V(0.05, -0.06, 0)), nose.clone().addScaledVector(ax, -0.1).add(V(0.06, -0.07, 0)), 0.9);
        a.hand.R.palm = a.hand.L.palm = b.hand.R.palm = b.hand.L.palm = V(0, 1, 0);
        look(a, d.shell.position); look(b, d.shell.position);
        a.task = b.task = c < T.place[0] ? 'brings the shell up with the other pourvoyeur' : 'lays the shell on the tray';
      } else {
        this.stand(a, ...POSTS.no5); this.stand(b, ...POSTS.no6);
        look(a, cyc ? breech : a.idleLook([breech, ahead])); look(b, cyc ? breech : b.idleLook([breech, ahead]));
        a.task = b.task = 'at the shell, on the right of the trail';
        if (!shellOut) d.carryPose = null;
      }
    }
    // ---------------- the artificier: fuzes at the stack ----------------
    {
      const m = R.no7;
      this.stand(m, ...POSTS.no7);
      if (cyc && inWin(T.issue, c) && d.stackFrom) {
        const nose = d.shell.localToWorld(V(0, 0, -0.55)), nl = this.L(nose);
        this.stand(m, nl.x + 0.42, nl.z + 0.15, nl.x, nl.z); m.kneel = null; m.lean = 0.45;
        this.hands(m, nose.clone().add(V(0.03, 0.02, 0)), nose.clone().add(V(-0.03, -0.04, 0.02)), 0.8);
        look(m, nose); m.task = 'screws the fuze into the shell';
      } else {
        // down on a knee at the stack, screwing the fuze into the next shell (as the 60-pounder's No. 9)
        const st = d.stackFrom ? this.L(d.stackFrom) : STACKRIM, key = this.W(st.x + 0.08, 0.62 + Math.sin(this.t * 5) * 0.02, st.z - 0.05);
        this.stand(m, st.x + 0.5, st.z - 0.2, st.x, st.z, 'R'); m.lean = 0.35;
        this.hands(m, key, this.W(st.x + 0.12, 0.56, st.z + 0.03)); look(m, key); m.task = 'at the shell stack: fuzes the next shell';
      }
    }
    // ---------------- the auxiliaires: the cases ----------------
    {
      const m8 = R.no8, m9 = R.no9;
      this.stand(m9, ...POSTS.no9); this.stand(m8, ...POSTS.no8);
      if (cyc && inWin(T.cIssue, c)) {
        const cp = d.case.localToWorld(V(0, 0, -0.08));
        this.stand(m9, BOXRIM.x - 0.35, BOXRIM.z + 0.35, BOXRIM.x, BOXRIM.z, 'R'); m9.lean = 0.3;   // (down on a knee to the open box)
        this.hands(m9, cp.clone().add(V(0.05, 0, 0)), cp.clone().add(V(-0.05, 0, 0)), 0.8);
        look(m9, cp); m9.task = 'takes a case from the box';
        this.stand(m8, BOXRIM.x + 0.45, BOXRIM.z - 0.1, BOXRIM.x, BOXRIM.z); look(m8, cp); m8.task = 'takes the case';
        if (win(T.cIssue, c) > 0.5) { d.casePose = this.held(m8, 1.0, 0.3); this.hands(m8, d.case.localToWorld(V(0.05, 0, -0.06)), d.case.localToWorld(V(-0.05, -0.02, -0.12)), 0.85); }
      } else if (cyc && c >= T.cCarry[0] && c < T.cCarry[1] - 0.6) {
        const k = win([T.cCarry[0], T.cCarry[1] - 0.6], c), sl = this.L(screw);
        const at = V(BOXRIM.x + 0.45, 0, BOXRIM.z - 0.1).lerp(V(sl.x - 0.95, 0, sl.z + 0.45), k);
        this.stand(m8, at.x, at.z, sl.x, sl.z); m8.lean = 0.1;
        d.casePose = this.held(m8, 1.0, 0.3);
        this.hands(m8, d.case.localToWorld(V(0.05, 0, -0.06)), d.case.localToWorld(V(-0.05, -0.02, -0.12)), 0.85);
        look(m8, screw); m8.task = 'brings the case to the chargeur';
        look(m9, cyc ? breech : m9.idleLook([breech, ahead])); m9.task = 'at the case boxes';
      } else {
        look(m8, cyc ? breech : m8.idleLook([breech, ahead])); look(m9, cyc ? breech : m9.idleLook([breech, ahead]));
        m8.task = 'by the case boxes'; m9.task = 'at the case boxes';
      }
    }
    // whoever speaks, the men with nothing in hand look at him
    if (this.spoke && this.t - this.spoke.t < 1.0) {
      const head = this.R[this.spoke.role].b.head.getWorldPosition(new THREE.Vector3());
      for (const [r, m] of Object.entries(R)) if (r !== this.spoke.role && r !== 'no3' && !m.hand.R.on) m.look.copy(head);
    }
    for (const m of this.men) m.update(dt, t);
  }
}
for (const k of ['W', 'L', 'stand', 'hands', 'held', 'under']) DetRim.prototype[k] = Det60.prototype[k];

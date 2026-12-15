// The detachment of a 60-pounder: ten numbers, after the *60-pr. B.L. Gun, Section Gun Drill* (1912,
// reprinted 1915): docs/research-60pdr.md, "Detachment and drill".
//
//   No. 1  commands; uncaps the fuze; gives the gun's number and "Fire"
//   No. 2  the breech, the tube and the lanyard; fires (close to the breech, on the right)
//   No. 3  lays (close to the breech, on the left; at the sight from the rear sighting step)
//   No. 4  works the elevating and traversing gears, loads and rams (in rear of No. 3; on the footboard)
//   Nos. 5 and 7  bring the shell and the rammer, turn about;  No. 6 brings the cartridge
//   No. 8  issues cartridges;  Nos. 9 and 10 fix and set the fuzes and issue the shell
//
// The posts in action are the drill's (p. 8); where the ammunition stands is not given (ASSUMED: the shell
// at the left rear, so that it comes up "on the left of the trail", the cartridges at the right rear).
// Posed every frame from the drill's clock (src/heavy/drill60.js), as the 6-in's detachment is (crew6.js).
import * as THREE from 'three';
import { faceYaw, BEHIND } from '../crew.js';
import { sstep } from '../util.js';
import { H } from '../ground.js';
import { ORDER, win, inWin, RAMMER60_LEN } from './drill60.js';

export const NAMES60 = {
  no1: ['No. 1', 'commands the gun; uncaps the fuze'],
  no2: ['No. 2', 'the breech, the tube and the lanyard; fires'],
  no3: ['No. 3', 'lays'],
  no4: ['No. 4', 'the elevating and traversing gears; loads and rams'],
  no5: ['No. 5', 'brings shell and the rammer'],
  no6: ['No. 6', 'brings the cartridge'],
  no7: ['No. 7', 'brings shell and the rammer'],
  no8: ['No. 8', 'issues the cartridges'],
  no9: ['No. 9', 'fuzes and issues the shell'],
  no10: ['No. 10', 'fuzes and issues the shell'],
};
const ROLES = Object.keys(NAMES60);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), _w = V(0, 0, 0);
const BOARD = Symbol('board');   // (stand on whatever the loader stands on there: cf.boardAt, else this.board)
// where each man waits (x, z, facing x, z), in the gun's frame (x right, −z to the front, the axle at z = 0,
// the breech face 1.16 m behind it); the shell at the left rear, the cartridges at the right rear
export const STACK60 = V(-2.1, 0, 3.1), BOX60 = V(1.9, 0, 3.0);
const POSTS = {
  no1: [-1.35, 2.05, 0, 0.5], no2: [0.78, 1.4, 0.2, 0.2], no3: [-0.78, 1.35, -0.4, 0], no4: [-0.95, 1.95, -0.4, 0.8],
  no5: [-1.7, 3.55, -2.1, 3.1], no7: [-2.55, 3.6, -2.1, 3.1], no9: [-2.6, 2.75, -2.1, 3.1], no10: [-2.15, 2.5, -2.1, 3.1],
  no6: [1.4, 3.3, 1.9, 3.0], no8: [2.3, 3.4, 1.9, 3.0],
};

export class Det60 {
  constructor(piece, men, drill) {
    this.p = piece; this.g = piece.gun; this.d = drill; this.men = men;
    // (another gun served the same way, the de Bange: its posts, where its loaders stand and its own
    // duties: piece.TY.crewCfg, src/heavies.js)
    const cf = this.cf = piece.TY.crewCfg || {};
    this.posts = cf.posts || POSTS; this.box = cf.box || BOX60; this.dz = cf.dz || 0; this.board = cf.board ?? 0.18;
    this.R = Object.fromEntries(ROLES.map((r, i) => [r, men[i]]));
    this.group = new THREE.Group();
    men.forEach((m) => this.group.add(m.mesh));
    this.t = 0;
    drill.say = (role, text) => { this.spoke = { role, t: this.t }; this.onSay && this.onSay(this.R[role], text, 2.0); };
    // what a man stands on, where the gun gives him a floor (cf.boardAt: the height above the ground at a point
    // in the gun's frame): his feet step up onto it and down again (a man's own floor is otherwise the ground)
    if (cf.boardAt) for (const m of men) m.gy = (x, z) => {
      const l = this.g.root.worldToLocal(_w.set(x, 0, z)), up = cf.boardAt(l.x, l.z);
      return up > 0 ? this.g.root.localToWorld(_w.set(l.x, up, l.z)).y : H(x, z);
    };
    for (const r of ROLES) { const m = this.R[r]; this.stand(m, ...this.posts[r]); m.cur.root = m.root.clone(); m.cur.yaw = m.yaw; }
  }
  // the battery's frame: the gun's, less how far the piece has run back (the men stay where they stand)
  W(x, y, z, out = new THREE.Vector3()) { return this.g.root.localToWorld(out.set(x, y, z - (this.p.slide || 0))); }
  L(world) { const l = this.g.root.worldToLocal(world.clone()); l.z += this.p.slide || 0; return l; }
  stand(m, x, z, fx, fz, kneel = null, up = 0) {
    if (up === BOARD) up = this.cf.boardAt ? this.cf.boardAt(x, z) : this.board;
    for (const h of [m.hand.R, m.hand.L]) { h.dir = h.palm = null; h.pole = null; h.on = false; h.grip = 0.5; }
    m.root.copy(this.W(x, 0, z)); m.root.y = H(m.root.x, m.root.z) + up;
    m.yaw = this.g.root.rotation.y + faceYaw(x, z, fx, fz);
    m.kneel = kneel; m.hipsY = kneel ? 0.53 : 0.925; m.lean = kneel ? 0.2 : 0.04;
  }
  hands(m, R, L, grip = 0.75) {
    if (R) { m.hand.R.on = true; m.hand.R.t.copy(R); m.hand.R.grip = grip; }
    if (L) { m.hand.L.on = true; m.hand.L.t.copy(L); m.hand.L.grip = grip; }
  }
  held(m, y = 1.02, fwd = 0.34, out = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, noseLeft = true) {
    const yaw = m.cur.yaw, r = m.cur.root;
    out.p.set(r.x - Math.sin(yaw) * fwd, r.y + y, r.z - Math.cos(yaw) * fwd);
    out.q.setFromAxisAngle(UP, yaw + (noseLeft ? Math.PI / 2 : -Math.PI / 2));
    return out;
  }
  // both hands under a held thing (the shell or the cartridge), one at each end
  under(m, obj, half = 0.18, back = -0.25) {
    const ax = new THREE.Vector3(0, 0, -1).applyQuaternion(obj.quaternion), mid = obj.localToWorld(V(0, 0, back));
    this.hands(m, mid.clone().addScaledVector(ax, -half).add(V(0, -0.06, 0)), mid.clone().addScaledVector(ax, half).add(V(0, -0.06, 0)), 0.85);
    m.hand.R.palm = UP.clone(); m.hand.L.palm = UP.clone();
    return mid;
  }
  update(dt, t) {
    this.t += dt;
    const R = this.R, g = this.g, d = this.d, c = d.t, T = d.cf.T, cyc = c < T.done, ord = d.order, dz = this.dz, RL = d.cf.rammer || RAMMER60_LEN;
    g.root.updateMatrixWorld(true);
    const breech = g.anchors.breech.getWorldPosition(new THREE.Vector3());
    const ahead = this.W(0, 2, -80);
    const shot = !cyc || d.fresh ? 99 : c;
    const clear = ord !== null || shot < 0.7;
    if (this.firedSeen !== d.round) { this.firedSeen = d.round; for (const m of this.men) m.react(0.7 + m.rnd() * 0.3); }
    const carrierR = d.round % 2 === 1 ? 'no7' : 'no5', otherR = carrierR === 'no5' ? 'no7' : 'no5';
    const look = (m, w) => { m.look.copy(w); m.lookSet = true; };
    const elevW = g.anchors.elevWheel.getWorldPosition(new THREE.Vector3()), travW = (g.anchors.travWheel || g.anchors.elevWheel).getWorldPosition(new THREE.Vector3());
    const board = BOARD;                                   // (No. 4 on the trail's bottom plate and footboard)

    // ---------------- No. 1 ----------------
    {
      const m = R.no1;
      if (clear) {
        this.stand(m, -1.45, 1.55, 0, 0.4); look(m, ord !== null && ord > ORDER.fire - 0.5 ? breech : ahead);
        m.task = ord !== null ? (ord < ORDER.fire ? 'gives the gun’s number' : 'orders “Fire”') : 'watches the round go';
      } else if (cyc && inWin(T.uncap, c)) {
        // the shell in No. 4's arms: he takes the cap off the fuze
        const nose = d.shell.localToWorld(V(0, 0, -0.5)), nl = this.L(nose);
        this.stand(m, nl.x - 0.3, nl.z + 0.25, nl.x, nl.z); m.lean = 0.3;
        this.hands(m, nose, nose.clone().add(V(0, -0.03, 0.08)));
        look(m, nose); m.task = 'uncaps the fuze';
      } else {
        this.stand(m, -1.35, 2.05, 0, 0.5);
        m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.5; m.hand.R.pole = m.hand.L.pole = BEHIND;
        m.mesh.localToWorld(m.hand.R.t.set(0.03, 0.93, 0.155)); m.mesh.localToWorld(m.hand.L.t.set(-0.035, 0.95, 0.16));
        look(m, cyc ? breech : m.idleLook([breech, ahead, this.W(1.5, 1, 3)]));
        m.task = cyc ? 'superintends the service of the gun' : 'his gun loaded and laid: waits for the order';
      }
    }
    // ---------------- No. 2: the breech, the tube, the lanyard ----------------
    {
      const m = R.no2;
      const lever = (g.anchors.lever || g.anchors.screw).getWorldPosition(new THREE.Vector3()), lock = g.anchors.lock.getWorldPosition(new THREE.Vector3());
      if (clear) {
        if (ord !== null && ord < 0.6) {
          this.stand(m, 0.55, 1.45, 0, 1.0); m.lean = 0.25; this.hands(m, lock, lock.clone().add(V(0, -0.05, 0.05)));
          m.task = 'hooks the lanyard to the tube';
        } else {
          // clear of the wheel, the lanyard in his right hand
          this.stand(m, 1.4, 1.25, 1.2, -2); m.lean = 0.08;
          const jerk = ord !== null && ord > ORDER.shot - 0.18 ? 0.2 : 0;
          const hand = this.W(1.25, 1.0, 1.35 + jerk);
          this.hands(m, hand, this.W(1.2, 1.05, 1.05), 0.9);
          d.lanyardHand.copy(hand);
          m.task = ord !== null && ord >= ORDER.fire ? 'jerks the lanyard: fires' : 'stands clear of the wheel, the lanyard in his right hand';
        }
        look(m, breech);
      } else if (cyc && (inWin(T.open, c) || inWin(T.close, c))) {
        this.stand(m, 0.6, 1.45, 0, 0.9); m.lean = 0.35;
        this.hands(m, lever, breech.clone().add(V(0.1, 0.1, 0)));
        look(m, breech); m.task = inWin(T.open, c) ? 'opens the breech: one pull of the lever' : 'swings the breech screw smartly round and closes it';
      } else if (cyc && (inWin(T.tube, c) || inWin(T.tubeIn, c))) {
        this.stand(m, 0.55, 1.5, 0, 1.0); m.lean = 0.4;
        this.hands(m, lock, lock.clone().add(V(0.06, -0.04, 0.04)));
        look(m, lock); m.task = inWin(T.tube, c) ? 'takes out the old tube' : 'puts in a fresh tube';
      } else {
        this.stand(m, ...this.posts.no2); look(m, cyc ? breech : m.idleLook([breech, ahead]));
        m.task = 'at his post by the breech';
      }
    }
    // ---------------- No. 3: lays ----------------
    {
      const m = R.no3;
      const laying = cyc && inWin(T.lay, c) || (!cyc && d.laying);
      if (clear) {
        this.stand(m, -1.2, 1.7, -1.2, -2); look(m, ahead); m.task = 'stands clear';
      } else if (laying || (!cyc && !d.fresh)) {
        // on the rear sighting step, leaning to the sight's eyepiece
        const step = this.L(g.anchors.step.getWorldPosition(new THREE.Vector3()));
        const eye = g.anchors.sightEye.getWorldPosition(new THREE.Vector3()), el = this.L(eye);
        this.stand(m, step.x - 0.02, step.z - 0.05, el.x, el.z - 2, null, step.y + 0.012);
        m.lean = 0.42; m.hipsY = 0.9;
        this.hands(m, g.anchors.osc.getWorldPosition(new THREE.Vector3()), null);
        look(m, ahead); m.squintBase = 0.35;
        m.task = laying ? 'lays: “Elevate … Halt”, “Trail right … Halt”' : 'at the sight';
      } else {
        this.stand(m, ...this.posts.no3); look(m, cyc ? breech : m.idleLook([breech, ahead]));
        m.task = 'close to the breech, on the left';
      }
    }
    // ---------------- No. 4: the gears, the loading ----------------
    {
      const m = R.no4;
      const onBoard = cyc && c >= T.hand[0] && c < T.cLoad[1] + 0.3;
      const atGears = cyc && (inWin(T.lower, c) || c >= T.raise[0]) || (!cyc && d.laying);
      if (clear) {
        this.stand(m, -1.3, 2.4, -1.3, -2); look(m, ahead); m.task = 'stands clear';
      } else if (onBoard) {
        // in the trail behind the breech, on the footboard and bottom plate
        if (inWin(T.hand, c)) {
          // turns to the left of the trail and takes the shell
          this.stand(m, 0.16, 1.7 + dz, -1, 1.7 + dz, null, board); m.lean = 0.15;
          const k = win(T.hand, c);
          if (k > 0.5) { d.carryPose = this.held(m, 0.95, 0.33, d.carryPose && d.carryPose.p ? d.carryPose : undefined); this.under(m, d.shell); }
          look(m, d.shell.position); m.task = 'takes the shell, point to the left';
        } else if (inWin(T.uncap, c) || inWin(T.place, c)) {
          this.stand(m, 0.12, 1.75 + dz, 0, 0, null, board); m.lean = 0.35;
          if (inWin(T.uncap, c)) { d.carryPose = this.held(m, 0.98, 0.32, undefined, false); d.carryPose.q.setFromUnitVectors(V(0, 0, -1), new THREE.Vector3(0, 0, -1).applyQuaternion(g.boreQuat(new THREE.Quaternion())).setY(0).normalize()); }
          this.under(m, d.shell, 0.16);
          look(m, breech); m.task = inWin(T.uncap, c) ? 'holds the shell for No. 1' : 'places the shell just inside the bore';
        } else if (c >= T.rammerUp[0] && c < T.rBack[1]) {
          // the rammer: both hands on the staff, and "rams it hard home"
          const butt = d.rammer.localToWorld(V(0, 0, RL - 0.25)), bl = this.L(butt);
          this.stand(m, bl.x + 0.05, Math.max(1.6 + dz, bl.z + 0.45), bl.x, bl.z - 2, null, board); m.lean = 0.45; m.hipsY = 0.86;
          this.hands(m, butt, d.rammer.localToWorld(V(0, 0, RL - 0.65)), 0.95);
          look(m, breech); m.task = inWin(T.ram, c) ? 'rams it hard home' : inWin(T.rBack, c) ? 'withdraws the rammer' : 'takes the rammer';
        } else {
          // the cartridge from No. 6, into the bore
          this.stand(m, 0.12, 1.72 + dz, 0.6, 1.4 + dz, null, board); m.lean = 0.3;
          if (c >= T.cHand[0] + 0.35 && c < T.cLoad[0]) { d.cartPose = this.held(m, 0.98, 0.3); this.under(m, d.cart, 0.12, -0.2); }
          else if (inWin(T.cLoad, c)) { this.stand(m, 0.1, 1.72 + dz, 0, 0, null, board); m.lean = 0.4; this.under(m, d.cart, 0.12, -0.2); }
          look(m, inWin(T.cLoad, c) ? breech : d.cart.position);
          m.task = inWin(T.cLoad, c) ? 'places the cartridge in the bore and steps clear' : 'takes the cartridge from No. 6';
        }
      } else if (atGears) {
        // at the handwheels on the left: brings the gun down to load, and elevates it again for No. 3
        const wl = this.L(elevW);
        this.stand(m, wl.x + (wl.x < 0 ? -0.42 : 0.42), wl.z + 0.22, wl.x, wl.z); m.lean = 0.3; m.hipsY = 0.86;
        this.hands(m, elevW.clone().add(V(0, 0.08, 0)), travW.clone().add(V(0, 0.1, 0)));
        look(m, elevW); m.task = inWin(T.lower, c) ? 'brings the gun to a convenient position for loading' : 'elevates and traverses as No. 3 directs';
      } else {
        this.stand(m, ...this.posts.no4); look(m, cyc ? breech : m.idleLook([breech, ahead]));
        m.task = 'in rear of No. 3';
      }
    }
    // ---------------- Nos. 9 and 10, 5 and 7: the shell and the rammer ----------------
    {
      const n9 = R.no9, n10 = R.no10, carrier = R[carrierR], other = R[otherR];
      const stack = this.L(this.p.stackPoint ? this.p.stackPoint() : this.W(STACK60.x, 0, STACK60.z));
      if (cyc && inWin(T.issue, c)) {
        const k = win(T.issue, c);
        const sf = d.stackFrom ? this.L(d.stackFrom) : stack;
        const low = 1 - sstep(0.25, 0.6, k);
        this.stand(n9, sf.x - 0.12, sf.z + 0.4, sf.x, sf.z); n9.lean = 0.25 + 0.3 * low; n9.hipsY = 0.9 - 0.32 * low;
        this.stand(carrier, sf.x + 0.42, sf.z + 0.45, sf.x, sf.z - 0.1);
        const hp = this.held(carrier, 0.8 + 0.22 * k, 0.32);
        if (k < 0.45) {
          const st = d.stackFrom ? d.stackFrom.clone() : this.W(stack.x, 0, stack.z), kk = k / 0.45, upright = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), UP);
          st.y += 0.005 + Math.sin(Math.PI * 0.5 * kk) * 0.3;
          hp.p.copy(st).lerp(hp.p.clone(), sstep(0.3, 1, kk)); hp.q.copy(upright).slerp(hp.q.clone(), sstep(0.2, 1, kk));
        }
        d.carryPose = hp;
        const mid = d.shell.localToWorld(V(0, 0, -0.25));
        if (k < 0.5) { this.under(n9, d.shell, 0.18); } else { n9.hand.R.on = n9.hand.L.on = false; }
        if (k > 0.35) this.under(carrier, d.shell);
        look(n9, mid); look(carrier, mid);
        n9.task = 'issues a shell'; carrier.task = 'takes the shell';
      } else {
        this.stand(n9, stack.x - 0.5, stack.z - 0.45, stack.x, stack.z, 'R'); n9.lean = 0.4;
        const key = this.W(stack.x - 0.1, 0.5 + Math.sin(this.t * 5) * 0.02, stack.z - 0.05);
        this.hands(n9, key, this.W(stack.x - 0.05, 0.45, stack.z));
        look(n9, key); n9.task = 'fixes the fuzes';
      }
      this.stand(n10, stack.x + 0.15, stack.z - 0.55, stack.x, stack.z, 'L'); n10.lean = 0.4;
      this.hands(n10, this.W(stack.x + 0.05, 0.45, stack.z - 0.1), null);
      look(n10, this.W(stack.x, 0.4, stack.z)); n10.task = 'sets the fuzes';
      if (cyc && inWin(T.carry, c)) {
        // up the left of the trail, the shell point to the right
        const k = win(T.carry, c), a = V(stack.x + 0.42, 0, stack.z + 0.4), b = V(-0.62, 0, 1.75 + dz);
        const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k + Math.sin(Math.PI * k) * 0.3;
        this.stand(carrier, x, z, k < 0.85 ? b.x : 0.2, k < 0.85 ? b.z - 0.3 : 1.75 + dz);
        carrier.lean = 0.1;
        d.carryPose = this.held(carrier, 1.0, 0.3, undefined, false);
        this.under(carrier, d.shell);
        look(carrier, this.W(0, 0.6, 1.6)); carrier.task = 'brings the shell, point to the right, on the left of the trail';
      } else if (cyc && inWin(T.hand, c)) {
        this.stand(carrier, -0.62, 1.75 + dz, 0.2, 1.75 + dz); carrier.lean = 0.25;
        if (win(T.hand, c) <= 0.5) { d.carryPose = this.held(carrier, 1.0, 0.3, undefined, false); this.under(carrier, d.shell); }
        look(carrier, d.shell.position); carrier.task = 'hands the shell to No. 4';
      } else if (!(cyc && inWin(T.issue, c))) {
        this.stand(carrier, ...this.posts[carrierR]); carrier.task = 'at the shell';
        look(carrier, cyc ? breech : carrier.idleLook([breech, ahead]));
      }
      // the other brings the rammer and helps on its staff
      if (cyc && c >= T.rammerUp[0] && c < T.rBack[1]) {
        const mid = d.rammer.localToWorld(V(0, 0, RL * 0.55)), ml = this.L(mid);
        this.stand(other, ml.x - 0.45, ml.z + 0.05, ml.x, ml.z); other.lean = 0.35;
        this.hands(other, mid, d.rammer.localToWorld(V(0, 0, RL * 0.55 + 0.4)));
        look(other, breech); other.task = inWin(T.rammerUp, c) ? 'brings the rammer' : 'on the rammer';
      } else {
        this.stand(other, ...this.posts[otherR]); other.task = 'at the shell';
        look(other, cyc ? breech : other.idleLook([breech, ahead]));
      }
      if (!cyc || c >= T.ram[0]) d.carryPose = null;   // (rammed: nobody holds it)
    }
    // ---------------- No. 8 and No. 6: the cartridge ----------------
    {
      const n8 = R.no8, n6 = R.no6, box = this.L(this.W(this.box.x, 0, this.box.z));
      if (cyc && inWin(T.cIssue, c)) {
        const k = win(T.cIssue, c);
        this.stand(n8, box.x + 0.2, box.z + 0.42, box.x, box.z); n8.lean = 0.6 - 0.4 * k; n8.hipsY = 0.6 + 0.3 * k;
        this.stand(n6, box.x - 0.45, box.z + 0.35, box.x, box.z);
        const hp = this.held(n6, 0.7 + 0.35 * k, 0.33);
        if (k < 0.45) hp.p.lerp(this.W(box.x, 0.3, box.z), 1 - k / 0.45);
        d.cartPose = hp;
        if (k < 0.5) this.under(n8, d.cart, 0.12, -0.2); else this.under(n6, d.cart, 0.12, -0.2);
        n8.task = 'issues a cartridge'; n6.task = 'takes the cartridge';
      } else {
        this.stand(n8, box.x + 0.3, box.z + 0.55, box.x, box.z, 'L'); n8.lean = 0.35;
        this.hands(n8, this.W(box.x, 0.35, box.z), this.W(box.x + 0.12, 0.33, box.z + 0.05));
        look(n8, this.W(box.x, 0.3, box.z)); n8.task = 'issues the cartridges';
      }
      if (cyc && (inWin(T.cCarry, c) || (c >= T.cCarry[1] && c < T.cHand[0]))) {
        const k = Math.min(1, win(T.cCarry, c)), a = V(box.x - 0.45, 0, box.z + 0.35), b = V(0.62, 0, 1.85 + dz);
        this.stand(n6, a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, k < 0.9 ? b.x : 0, k < 0.9 ? b.z - 0.3 : 1.85 + dz);
        d.cartPose = this.held(n6, 1.02, 0.3); this.under(n6, d.cart, 0.12, -0.2);
        look(n6, this.W(0, 1, 1.4)); n6.task = 'brings the cartridge';
      } else if (cyc && inWin(T.cHand, c)) {
        this.stand(n6, 0.62, 1.85 + dz, 0, 1.85 + dz); n6.lean = 0.25;
        if (win(T.cHand, c) < 0.5) { d.cartPose = this.held(n6, 1.02, 0.3); this.under(n6, d.cart, 0.12, -0.2); }
        look(n6, d.cart.position); n6.task = 'hands the cartridge to No. 4';
      } else if (!(cyc && inWin(T.cIssue, c))) {
        this.stand(n6, ...this.posts.no6); n6.task = 'at the cartridges';
        look(n6, cyc ? breech : n6.idleLook([breech, ahead]));
      }
    }
    if (this.cf.duties) this.cf.duties(this, c, cyc, T);
    if (this.spoke && this.t - this.spoke.t < 1.0) {
      const head = this.R[this.spoke.role].b.head.getWorldPosition(new THREE.Vector3());
      for (const [r, m] of Object.entries(R)) if (r !== this.spoke.role && r !== 'no3' && !m.hand.R.on) m.look.copy(head);
    }
    for (const m of this.men) m.update(dt, t);
  }
}

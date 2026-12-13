// The gun detachments: six men at every gun, posed and moved by the gun's own drill (src/piece.js).
//
// No man is animated from a fixed clip. Each frame he is given where his hands must be (on a handwheel,
// the breech lever, the firing lever, the round being carried), where his eye must be (at the dial
// sight), what he is looking at, and where he stands or kneels; his arms and legs are then solved to fit
// (two-bone inverse kinematics, with the elbows and knees bending the natural way), his feet step when
// his body has moved too far from them, and he breathes, shifts his weight, blinks, and flinches and
// screws up his face when the gun fires.
//
// The duties follow the 18-pr drill of the period in outline (they varied in detail with the drill book
// and the battery): the No. 1, a sergeant, commands the gun and gives the signal to fire; No. 2, on the
// right, sets the range and works the breech; No. 3, the layer, kneels on the left at the sight with the
// elevating and traversing handwheels and fires the gun; No. 4 loads; No. 5 sets the fuzes and hands the
// rounds; No. 6 brings up and prepares the ammunition. The howitzer's detachment is laid out the same way,
// with its one-man laying on the left.
//
// The French 75 (NATION 'french') follows the French drill instead (docs/fr75-drill.md): the chef de pièce
// commands in French and gives no arm signal; the pointeur sits on the left seat at the collimator; the
// tireur sits on the right seat, works the range handle and the breech and fires; in rapid fire the
// déboucheur hands each round to the chargeur, who loads from the left and rear of the breech.
import * as THREE from 'three';
import { soldierGeometry, soldierMaterials, makeSkeleton, BONE, JOINT, LEN, MORPH, HELPERS } from './soldier.js';
import { sizeOf } from './piece.js';
// the ammunition as called in orders (never "Gas!" alone: that was the gas alarm)
const AMMO_WORD = { shrapnel: 'Shrapnel', he: 'H.E.', gas: 'Gas shell' };
// and in the French drill (GONDRY-1918; the gas shell's word is ASSUMED: docs/fr75-drill.md)
const AMMO_FR = { shrapnel: 'Obus à balles', he: 'Obus explosifs', gas: 'Obus spéciaux' };
import { H } from './ground.js';
import { MAP } from './maps.js';
import { NATION } from './nation.js';
import { RANGE, fmtNum } from './units.js';
import { commandPost, OPS, BRIGADE_HQ, HQ_LOCAL, opFace } from './ops.js';
import { TARGETS } from './targets.js';
import { BATTERIES } from './positions.js';
import { mulberry, sstep } from './util.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), NEG_Y = new THREE.Vector3(0, -1, 0);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// A critically damped spring (no overshoot), stepped implicitly so it is stable at any frame time: it
// starts gently, moves, and settles gently, as a man's movements do. s = { x, v }; omega sets the pace.
function spring(s, target, omega, dt) {
  const f = 1 + 2 * dt * omega, oo = omega * omega, hoo = dt * oo, hhoo = dt * hoo, det = 1 / (f + hhoo);
  const x = (f * s.x + dt * s.v + hhoo * target) * det;
  s.v = (s.v + hoo * (target - s.x)) * det;
  s.x = x;
  return x;
}
const sp = (x = 0) => ({ x, v: 0 });
// the rotation (world) that takes a bone's rest direction to `dir`, with its hinge axis (local X) along `hinge`
const restFix = {};
function boneQuat(name, child, dir, hinge, out) {
  if (!restFix[name]) restFix[name] = new THREE.Quaternion().setFromUnitVectors(JOINT[child].clone().sub(JOINT[name]).normalize(), NEG_Y);
  const y = _u.copy(dir).negate().normalize();
  const x = _w.copy(hinge).addScaledVector(y, -hinge.dot(y)).normalize();
  const z = _v.crossVectors(x, y);
  _m.makeBasis(x, y, z);
  return out.setFromRotationMatrix(_m).multiply(restFix[name]);
}
// set a bone's local rotation so that its world rotation is `world`
function setWorld(bone, world) {
  bone.parent.getWorldQuaternion(_q2);
  bone.quaternion.copy(_q2.invert().multiply(world));
  bone.updateMatrixWorld(true);
}

// ---------------- one man ----------------
export class Man {
  constructor(geo, mats, seed) {
    this.skeleton = makeSkeleton();
    const mesh = new THREE.SkinnedMesh(geo, mats);
    mesh.add(this.skeleton.bones[0]);
    mesh.bind(this.skeleton);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7);
    this.mesh = mesh;
    this.b = Object.fromEntries(Object.entries(BONE).map(([n, i]) => [n, this.skeleton.bones[i]]));
    this.rnd = mulberry(seed);
    this.phase = this.rnd() * 10;
    // what he is told to do (set by the drill each frame)
    this.root = new THREE.Vector3(); this.yaw = 0;
    this.kneel = null;                 // 'L' or 'R': the knee he kneels on
    this.floor = null;                 // the height of the floor he stands on, if not the ground (a platform, a loft)
    this.hipsY = 0.93; this.lean = 0.05; this.twist = 0;
    this.look = new THREE.Vector3(); this.lookSet = false;
    this.hand = { R: { t: new THREE.Vector3(), on: false, w: 0, grip: 0.3 }, L: { t: new THREE.Vector3(), on: false, w: 0, grip: 0.3 } };
    this.feet = { R: { at: null, from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1 }, L: { at: null, from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1 } };
    this.face = { blink: 0, mouth: 0, squint: 0, grimace: 0, blinkT: 1 + this.rnd() * 3, flinch: 0 };
    this.cur = { root: null, yaw: 0, hipsY: 0.93, lean: 0.05, twist: 0, look: new THREE.Vector3(), lookYaw: 0, lookPitch: 0 };
    this.sp = { x: sp(), z: sp(), yaw: sp(), hips: sp(0.93), lean: sp(0.05), twist: sp(), lyaw: sp(), lpitch: sp() };
    for (const h of Object.values(this.hand)) { h.cur = null; h.vel = new THREE.Vector3(); h.prevT = new THREE.Vector3(); h.wasOn = false; }
  }
  // dt: seconds. Solves the pose for this frame.
  update(dt, t) {
    const c = this.cur, mesh = this.mesh, b = this.b;
    // the body moves smoothly towards where it is told to be
    if (!c.root) { c.root = this.root.clone(); c.yaw = this.yaw; }
    // a kneeling man who has to shift more than a short way gets up, steps across, and kneels again
    const gap = Math.hypot(this.root.x - c.root.x, this.root.z - c.root.z);
    if (this.kneel) { if (gap > 0.2) this.rising = true; else if (gap < 0.08) this.rising = false; }
    else this.rising = false;
    const kneelNow = this.kneel && !this.rising ? this.kneel : null;
    this.kneelNow = kneelNow;
    const prev = _v.copy(c.root);
    // Where he is told to stand moves smoothly when he is following something (carrying a round): he moves
    // with it. When it jumps (a new task), he walks there, starting and stopping gently.
    if (!this.lastRoot) { this.lastRoot = this.root.clone(); this.sp.x.x = c.root.x; this.sp.z.x = c.root.z; this.sp.yaw.x = c.yaw; }
    const jump = Math.hypot(this.root.x - this.lastRoot.x, this.root.z - this.lastRoot.z);
    if (jump < 0.12 && !(this.kneel && this.rising) && !(this.kneelSide && c.hipsY < 0.8)) { this.sp.x.x += this.root.x - this.lastRoot.x; this.sp.z.x += this.root.z - this.lastRoot.z; }
    this.lastRoot.copy(this.root);
    // (rising first: he moves off once his weight is up off the knee)
    // (a man who has been kneeling gets up before he moves off, whatever made him kneel)
    const go = (this.kneel && this.rising) || (!this.kneel && this.kneelSide) ? 3.4 * sstep(0.8, 0.9, c.hipsY) : 3.6;
    if (go > 0.01) { spring(this.sp.x, this.root.x, go, dt); spring(this.sp.z, this.root.z, go, dt); }
    // no faster than a brisk walk
    const vx = this.sp.x.v, vz = this.sp.z.v, vs = Math.hypot(vx, vz);
    if (vs > 1.5) { this.sp.x.v *= 1.5 / vs; this.sp.z.v *= 1.5 / vs; }
    // and never faster than a man can move, even following something
    { const dx = this.sp.x.x - c.root.x, dz = this.sp.z.x - c.root.z, dd = Math.hypot(dx, dz), mx = 2.0 * dt;
      if (dd > mx && c.root.x !== undefined) { this.sp.x.x = c.root.x + dx * mx / dd; this.sp.z.x = c.root.z + dz * mx / dd; } }
    c.root.x = this.sp.x.x; c.root.z = this.sp.z.x;
    c.root.y = this.gy(c.root.x, c.root.z);
    const speed = Math.hypot(c.root.x - prev.x, c.root.z - prev.z) / Math.max(dt, 1e-4);
    this.speed = damp(this.speed || 0, speed, 8, dt);
    this.walk = (this.walk || 0) + this.speed * dt * Math.PI / 0.62;   // a stride of about 2 ft
    // turning: the shortest way round, eased
    let dy = this.yaw - this.sp.yaw.x; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    spring(this.sp.yaw, this.sp.yaw.x + dy, 4.5, dt);
    c.yaw = this.sp.yaw.x;
    // reaching down: a hand wanted lower than he can reach standing as he is makes him stoop, bending at
    // the hips and (standing) at the knees
    let hipsY = this.kneel && !kneelNow ? 0.9 : this.hipsY, lean = this.kneel && !kneelNow ? 0.12 : this.lean, twist = this.twist;
    this.stoop = 0;
    let shiftX = 0, shiftZ = 0;
    {
      let low = Infinity, far = 0, ax = 0, az = 0, n = 0;
      for (const s of ['R', 'L']) {
        const h = this.hand[s];
        if (!h.on || this.kneel && !kneelNow) continue;   // (getting up to move, his hands leave the work)
        low = Math.min(low, h.t.y - c.root.y);
        const loc = this.mesh.worldToLocal(_u.copy(h.t));
        far = Math.max(far, -loc.z);
        ax += loc.x; az += loc.z; n++;
        // Reaching with the body: what the hand holds further than a comfortable arm's length from the
        // shoulder (about 50 cm of the 55) brings the hips over towards it, as a man shifts his weight to
        // reach rather than locking his arm straight (the lean, below, takes the rest)
        const sx = (s === 'R' ? 1 : -1) * 0.185, sy = this.cur.hipsY + 0.465;
        const ex = loc.x - sx, ey = loc.y - sy, ez = loc.z, dist = Math.hypot(ex, ey, ez), excess = dist - 0.5;
        if (excess > 0 && !this.seat) {   // (a seated man's hips stay on his seat)
          const hd = Math.hypot(ex, ez) || 1, k = Math.min(kneelNow ? 0.17 : 0.2, excess * 0.75) / hd;
          if (Math.abs(ex * k) > Math.abs(shiftX)) shiftX = ex * k;
          if (Math.abs(ez * k) > Math.abs(shiftZ)) shiftZ = ez * k;
          if (ey < 0 && !this.eyeHeld) lean += Math.min(0.35, excess * 0.9);
        }
      }
      // a man lifting from the ground bends his knees as well as his back, and stands wider
      // (a soldier lifting a round from the ground squats to it, knees well bent and back no more than
      // half way to level, rather than folding at the waist with straight legs)
      // (a man holding his eye to a sight reaches with his arm, not by bending: see Detachment.update)
      const need = hipsY + 0.47 - 0.5 - low;
      if (need > 0 && !this.eyeHeld && !this.seat) {
        this.stoop = Math.min(1, need / 0.5);
        lean += Math.min(kneelNow ? 1.0 : 0.75, need * (kneelNow ? 2.0 : 0.95));
        if (!kneelNow) hipsY -= Math.min(0.46, need * 1.05);
      }
      // and leaning forward to something out in front of him
      if (far > 0.4 && !this.eyeHeld && !this.seat) lean += Math.min(0.7, (far - 0.4) * 1.4);
      // turning his shoulders towards what his hands are on
      if (n && !this.noTwist && Math.hypot(ax, az) > 0.15) twist += THREE.MathUtils.clamp(Math.atan2(-ax / n, -az / n) * 0.45, -0.55, 0.55);
    }
    // walking: a forward lean into the stride
    lean += 0.07 * Math.min(1, this.speed || 0);
    // (however the reasons to bend add up, a man bends no further than his back allows: a deep bow over
    // work on the ground, about 85°, and no further; before this cap the reasons could add up to 140°)
    lean = Math.min(lean, 1.48);
    c.hipsY = spring(this.sp.hips, hipsY, 5, dt); c.lean = spring(this.sp.lean, lean, 5, dt); c.twist = spring(this.sp.twist, twist, 4.5, dt);
    this.sp.hx = this.sp.hx || sp(); this.sp.hz = this.sp.hz || sp();
    const hx = spring(this.sp.hx, shiftX, 5, dt), hz = spring(this.sp.hz, Math.max(-0.2, shiftZ), 5, dt);
    mesh.position.copy(c.root);
    mesh.quaternion.setFromAxisAngle(Y, c.yaw);
    mesh.updateMatrixWorld(true);

    // breathing (harder after heavy work) and the slow shift of a standing man's weight from leg to leg
    this.effort = damp(this.effort || 0, this.stoop > 0.3 ? 1 : 0, this.stoop > 0.3 ? 1.5 : 0.25, dt);
    const breath = Math.sin(t * (1.6 + this.effort * 1.2) + this.phase) * (0.011 + this.effort * 0.014);
    const sway = (Math.sin(t * 0.33 + this.phase * 2) * 0.7 + Math.sin(t * 0.71 + this.phase) * 0.3) * 0.024 * (kneelNow ? 0.3 : 1) * (1 - sstep(0.1, 0.4, this.speed));
    const f = this.face;
    // walking: the body rises and falls twice a stride
    const bob = Math.abs(Math.sin(this.walk)) * 0.025 * sstep(0.15, 0.6, this.speed);
    // (down on one knee the hips stay high enough for the knee to rest on the ground, not in it)
    const hipsMin = this.kneelSide ? 0.6 * sstep(0.86, 0.62, c.hipsY) : 0;
    b.hips.position.set(sway + hx, Math.max(c.hipsY, hipsMin) + bob, (kneelNow ? 0.04 : 0) + f.flinch * 0.035 + hz * 0.5);
    // a man bends forward from the hips as much as from the back (lean is the whole bend, positive forward)
    b.hips.quaternion.setFromEuler(_e.set(-(kneelNow ? 0.12 : 0.02) - c.lean * 0.35, c.twist * 0.3, sway * 1.5));
    b.spine.quaternion.setFromEuler(_e.set(-(c.lean * 0.3 + breath * 0.3 - f.flinch * 0.06), c.twist * 0.35, -sway * 0.4));
    b.chest.quaternion.setFromEuler(_e.set(-(c.lean * 0.35 + breath), c.twist * 0.35, -sway * 0.3));
    mesh.updateMatrixWorld(true);

    // the head turns to look (the neck takes part of it)
    if (this.lookSet) c.look.lerp(this.look, 1 - Math.exp(-5 * dt));
    // the eyes and head never quite still: small quick shifts every second or so
    this.sacT = (this.sacT || 0) - dt;
    if (this.sacT < 0) { this.sacT = 0.5 + this.rnd() * 1.4; this.sac = [(this.rnd() - 0.5) * 0.06, (this.rnd() - 0.5) * 0.04]; }
    b.neck.getWorldPosition(_v);
    const dir = _w.copy(c.look).sub(_v);
    b.chest.getWorldQuaternion(_q).invert();
    dir.applyQuaternion(_q);
    const yaw = THREE.MathUtils.clamp(Math.atan2(-dir.x, -dir.z), -1.25, 1.25);
    const pitch = THREE.MathUtils.clamp(Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), -0.95, 0.38) - f.flinch * 0.25;   // (looking up, the eyes do most of it)
    c.lookYaw = spring(this.sp.lyaw, yaw + (this.sac ? this.sac[0] : 0), 8, dt); c.lookPitch = spring(this.sp.lpitch, pitch + (this.sac ? this.sac[1] : 0), 8, dt);
    b.neck.quaternion.setFromEuler(_e.set(c.lookPitch * 0.4, c.lookYaw * 0.4, 0));
    b.head.quaternion.setFromEuler(_e.set(c.lookPitch * 0.6, c.lookYaw * 0.6, 0));
    mesh.updateMatrixWorld(true);

    // arms
    for (const s of ['R', 'L']) this.arm(s, dt);
    // legs and feet
    this.legs(dt, speed);

    // the face
    if (this.idleT !== undefined) this.idleT -= dt;
    f.blinkT -= dt;
    if (f.blinkT < 0) { f.blinkT = 2 + this.rnd() * 4.5; f.blinkOn = 0.16; }
    if (f.blinkOn > 0) f.blinkOn -= dt;
    f.flinch = Math.max(0, f.flinch - dt * 3);
    const infl = mesh.morphTargetInfluences;
    infl[MORPH.blink] = Math.max(f.blinkOn > 0 ? Math.sin((f.blinkOn / 0.16) * Math.PI) : 0, f.squint * 0.3);
    infl[MORPH.mouth] = f.mouth; infl[MORPH.squint] = f.squint; infl[MORPH.grimace] = f.grimace;
    f.mouth = damp(f.mouth, 0, 2.5, dt); f.squint = damp(f.squint, this.squintBase || 0, 2.2, dt); f.grimace = damp(f.grimace, 0, 2.2, dt);
  }
  // two-bone IK: from the shoulder (or hip) to the target, the elbow (or knee) towards the pole
  solve(upper, lower, l1, l2, A, T, pole, legs) {
    // (soft at full stretch: as the target nears the limb's full length the reach eases towards it instead
    // of the limb snapping straight and the joint popping, the usual flaw of plain two-bone IK)
    const d0 = _v.copy(T).sub(A), raw = d0.length(), Lm = l1 + l2, soft = 0.07 * Lm, ds = Lm - soft;
    const dist = THREE.MathUtils.clamp(raw > ds ? ds + soft * (1 - Math.exp(-(raw - ds) / soft)) : raw, 0.05, Lm * 0.998);
    const dir = d0.normalize().clone();
    const cosA = THREE.MathUtils.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    const pp = pole.clone().sub(A); pp.addScaledVector(dir, -pp.dot(dir));
    if (pp.lengthSq() < 1e-8) pp.set(0, 0, -1); pp.normalize();
    const E = A.clone().addScaledVector(dir, l1 * cosA).addScaledVector(pp, l1 * sinA);
    const u = E.clone().sub(A).normalize(), w = A.clone().addScaledVector(dir, dist).sub(E).normalize();
    const hinge = legs ? new THREE.Vector3().crossVectors(w, u) : new THREE.Vector3().crossVectors(u, w);
    if (hinge.lengthSq() < 1e-8) hinge.copy(X).applyQuaternion(this.mesh.quaternion); hinge.normalize();
    const name = upper.name, lname = lower.name;
    const child = { armR: 'foreR', armL: 'foreL', foreR: 'handR', foreL: 'handL', thighR: 'shinR', thighL: 'shinL', shinR: 'footR', shinL: 'footL' };
    setWorld(upper, boneQuat(name, child[name], u, hinge, new THREE.Quaternion()));
    setWorld(lower, boneQuat(lname, child[lname], w, hinge, new THREE.Quaternion()));
    return { u, w, hinge };
  }
  // the helpers at the shoulder and elbow (or the knee) turn half as far as the limb below them
  helpers(s, ...names) {
    for (const n of names) { const hb = this.b[n + s]; hb.quaternion.identity().slerp(this.b[HELPERS[n + s]].quaternion, 0.5); hb.updateMatrixWorld(true); }
  }
  arm(s, dt) {
    const h = this.hand[s], b = this.b, sign = s === 'R' ? 1 : -1;
    h.w = damp(h.w, h.on && !(this.kneel && !this.kneelNow) ? 1 : 0, 9, dt);
    const upper = b['arm' + s], lower = b['fore' + s], hand = b['hand' + s], fing = b['fing' + s];
    // at rest: hanging by his side, a little forward and out
    const A = upper.getWorldPosition(new THREE.Vector3());
    const rest = new THREE.Vector3(sign * 0.23, 0.81 + this.cur.hipsY - 0.93, -0.07).applyMatrix4(this.mesh.matrixWorld);   // relaxed: a little bend at the elbow
    if (this.kneelNow) rest.copy(new THREE.Vector3(sign * 0.22, this.cur.hipsY + 0.05, -0.2).applyMatrix4(this.mesh.matrixWorld));
    // walking: the arms swing against the legs
    else if (this.speed > 0.1) {
      const k = Math.min(1, this.speed / 1.2) * 0.16, sw = Math.sin(this.walk + (s === 'R' ? 0 : Math.PI));
      rest.copy(new THREE.Vector3(sign * 0.225, 0.8 + this.cur.hipsY - 0.93 + Math.abs(sw) * k * 0.2, -0.03 - sw * k).applyMatrix4(this.mesh.matrixWorld));
    }
    // the hand moves to what it is to hold: with it, if that is moving; eased, if it has to reach for it
    const want = h.on && !(this.kneel && !this.kneelNow) ? h.t : rest;
    if (!h.cur) { h.cur = want.clone(); h.prevT.copy(want); }
    const moved = _u.copy(want).sub(h.prevT), same = h.wasOn === h.on && moved.length() < 0.24;   // (a breech lever can move fast)
    if (same) h.cur.add(moved);
    h.prevT.copy(want); h.wasOn = h.on;
    for (const k of ['x', 'y', 'z']) { const st = { x: h.cur[k], v: h.vel[k] }; spring(st, want[k], 9, dt); h.cur[k] = st.x; h.vel[k] = st.v; }
    // The shoulder goes with the arm: as the arm comes up past the horizontal the collarbone lifts it (and
    // the shoulder blade turns), and reaching forward it comes forward. (Without this the arm pivots on a
    // fixed point and the top of the shoulder folds in.)
    {
      const clav = b['clav' + s];
      const d = _w.copy(h.cur).sub(A).applyQuaternion(b.chest.getWorldQuaternion(_q2).invert());
      const len = d.length() || 1;
      const elev = Math.acos(THREE.MathUtils.clamp(-d.y / len, -1, 1));        // 0 hanging down, π straight up
      const fwd = THREE.MathUtils.clamp(-d.z / len, 0, 1);                      // reaching out in front
      const lift = 0.42 * sstep(0.6, 2.6, elev), prot = 0.22 * fwd * sstep(0.5, 1.4, elev);
      h.clav = h.clav || { e: sp(), p: sp() };
      clav.quaternion.setFromEuler(_e.set(0, sign * spring(h.clav.p, prot, 10, dt), sign * spring(h.clav.e, lift, 10, dt)));
      clav.updateMatrixWorld(true);
      upper.getWorldPosition(A);
    }
    // the wrist is a hand's breadth short of the point the hand holds
    const T = h.cur.clone();
    const toT = T.clone().sub(A), dd = toT.length();
    const wrist = T.clone().addScaledVector(toT.normalize(), -Math.min(0.075, dd * 0.2));
    // elbows out and down, a little back
    // elbows down, a little out and back, in the frame of his chest (so a man bent forward still drops
    // his elbows, rather than winging them out)
    const pole = A.clone().add((h.on && h.pole ? h.pole.clone().setX(h.pole.x * sign).applyQuaternion(this.mesh.quaternion)
      : new THREE.Vector3(sign * 0.3, -1, 0.35).applyQuaternion(b.chest.getWorldQuaternion(_q2))));
    this.solve(upper, lower, LEN.upperArm, LEN.foreArm, A, wrist, pole, false);
    this.helpers(s, 'sh', 'elb');
    hand.quaternion.setFromEuler(_e.set(-0.15 * h.w, 0, sign * 0.1));
    // turned to what it holds: the fingers along h.dir, the palm facing h.palm (both in the world)
    if (h.on && h.dir && h.palm && h.w > 0.01) {
      const y = _w.copy(h.dir).negate().normalize();
      const x = _u.copy(h.palm).multiplyScalar(-sign); x.addScaledVector(y, -x.dot(y)).normalize();
      const z = _v.crossVectors(x, y);
      _q.setFromRotationMatrix(_m.makeBasis(x, y, z));
      hand.parent.getWorldQuaternion(_q2).invert();
      hand.quaternion.slerp(_q2.multiply(_q), h.w);
    }
    hand.updateMatrixWorld(true);
    // fingers: open at rest, closed round a grip
    const grip = 0.25 + (h.grip - 0.25) * h.w;
    fing.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -sign * grip * 1.3);
  }
  legs(dt, speed) {
    const b = this.b, mw = this.mesh.matrixWorld, q = this.mesh.quaternion;
    // Kneeling and standing are blended as the hips go down and come up (no snap from one to the other):
    // kb is how far he is down on his knee, from the height of his hips
    if (this.kneelNow) this.kneelSide = this.kneelNow;
    else if (this.cur.hipsY > 0.86) this.kneelSide = null;
    const kSide = this.kneelSide;
    const kb = kSide ? sstep(0.86, 0.62, this.cur.hipsY) : 0;
    for (const s of ['R', 'L']) {
      const sign = s === 'R' ? 1 : -1, ft = this.feet[s];
      const thigh = b['thigh' + s], shin = b['shin' + s], foot = b['foot' + s];
      const A = thigh.getWorldPosition(new THREE.Vector3());
      // standing: each foot stays planted until the body has moved too far from it, then steps
      // feet a little apart; wider, and one a little forward, when he stoops to lift
      // (astride a seat: his feet wide apart either side of it, a little forward)
      const want = (this.seat ? new THREE.Vector3(sign * 0.22, 0, -0.12) : new THREE.Vector3(sign * (0.11 + 0.07 * this.stoop), 0, -0.08 * this.stoop * (s === 'R' ? 1 : -0.5))).applyMatrix4(mw);
      want.y = this.gy(want.x, want.z);
      if (!ft.at) { ft.at = want.clone(); ft.t = 1; }
      let lift = 0;
      if (kb < 0.35) {
        const other = this.feet[s === 'R' ? 'L' : 'R'];
        const far = ft.at.distanceTo(want);
        const moving = (this.speed || 0) > 0.2;
        // (a planted foot the leg can no longer reach without being dragged steps too, however short the way)
        const stretched = A.distanceTo(_u.copy(ft.at).setY(ft.at.y + 0.08)) > (LEN.thigh + LEN.shin) * 0.97;
        if (ft.t >= 1 && (other.t >= 1 || !other.at || (moving && other.t > 0.55)) && (far > (moving ? 0.09 : 0.2) || (stretched && far > 0.05))) {
          ft.from.copy(ft.at);
          ft.dur = moving ? THREE.MathUtils.clamp(0.42 - this.speed * 0.12, 0.24, 0.36) : 0.3;
          // step past where he will be when the foot comes down, in the way he is moving (his velocity
          // over the step, so a walking man's feet keep up with him rather than trailing and sliding)
          const lead = moving ? new THREE.Vector3(this.sp.x.v, 0, this.sp.z.v).multiplyScalar(ft.dur * 0.85 + 0.06)
            : new THREE.Vector3(this.root.x - this.cur.root.x, 0, this.root.z - this.cur.root.z);
          ft.to.copy(want).add(lead.clampLength(0, moving ? 0.42 : 0.26));
          ft.to.y = this.gy(ft.to.x, ft.to.z);
          ft.t = 0;
        }
        if (ft.t < 1) {
          ft.t = Math.min(1, ft.t + dt / (ft.dur || 0.3));
          const k = sstep(0, 1, ft.t);
          ft.at.lerpVectors(ft.from, ft.to, k);
          lift = Math.sin(ft.t * Math.PI) * 0.07;
        }
      }
      let T = ft.at.clone(); T.y += 0.08 + lift;
      let pole = A.clone().add(new THREE.Vector3(sign * 0.12, 0, -1).applyQuaternion(q));
      let pitch = 0;
      if (kb > 0) {
        // kneeling on one knee: that knee on the ground under the hip, its foot back on its toes; the other
        // foot planted forward
        const down = kSide === s, hz = 0.04;
        let Tk, pk;
        if (down) {
          Tk = new THREE.Vector3(sign * 0.12, 0, hz + 0.43).applyMatrix4(mw); Tk.y = this.gy(Tk.x, Tk.z) + 0.11;
          pk = A.clone().add(new THREE.Vector3(0, -1, -0.4).applyQuaternion(q));
          pitch = -1.1 * kb;
        } else {
          Tk = new THREE.Vector3(sign * 0.14, 0, hz - 0.36).applyMatrix4(mw); Tk.y = this.gy(Tk.x, Tk.z) + 0.08;
          pk = A.clone().add(new THREE.Vector3(sign * 0.15, 0.4, -1).applyQuaternion(q));
        }
        // (as he goes down, the leg that will kneel steps back, lifting its foot; coming up, it steps through)
        if (down) T.y += Math.sin(Math.PI * kb) * 0.06;
        T.lerp(Tk, kb); pole.lerp(pk, kb);
        // (while he is down, his planted feet are where his kneeling legs have them: when he rises he
        // stands on them there, and steps from there)
        if (kb > 0.98) { ft.at.copy(Tk); ft.at.y = this.gy(Tk.x, Tk.z); ft.t = 1; }
      }
      this.solve(thigh, shin, LEN.thigh, LEN.shin, A, T, pole, true);
      this.helpers(s, 'knee');
      // the foot flat on the ground (or, for the knee that is down, resting on its toes)
      _q.setFromAxisAngle(Y, this.cur.yaw).multiply(_q2.setFromAxisAngle(X, pitch));
      setWorld(foot, _q);
    }
  }
  // the height under his feet: the ground, or the floor he is on
  gy(x, z) { return this.floor ?? H(x, z); }
  // a man with nothing to do looks about him now and then: at the gun, downrange, at his mates, at the sky
  idleLook(choices) {
    if (!this.idleT || this.idleT < 0) { this.idleT = 2.5 + this.rnd() * 5; this.idleI = Math.floor(this.rnd() * choices.length); }
    return choices[this.idleI % choices.length];
  }
  // hands up over his ears, head turned away from the muzzle
  braceFor(det) {
    const h = this.b.head;
    this.hand.R.on = this.hand.L.on = true; this.hand.R.grip = this.hand.L.grip = 0.15;
    h.localToWorld(this.hand.R.t.set(0.1, 0.1, 0.03)); h.localToWorld(this.hand.L.t.set(-0.1, 0.1, 0.03));
    const hq = h.getWorldQuaternion(new THREE.Quaternion()), hx = new THREE.Vector3(1, 0, 0).applyQuaternion(hq), hy = new THREE.Vector3(0, 1, 0).applyQuaternion(hq);
    this.hand.R.dir = hy.clone(); this.hand.R.palm = hx.clone().negate();
    this.hand.L.dir = hy.clone(); this.hand.L.palm = hx.clone();
    this.look.copy(det.world(3, 1.2, 4)); this.lookSet = true;
    this.face.squint = Math.max(this.face.squint, 0.7);
  }
  react(k = 1) {
    const f = this.face;
    f.squint = Math.max(f.squint, 0.9 * k); f.grimace = Math.max(f.grimace, 0.7 * k); f.mouth = Math.max(f.mouth, 0.55 * k); f.flinch = Math.max(f.flinch, k);
    f.blinkOn = 0.16;
  }
}

export const BEHIND = new THREE.Vector3(0.06, -0.12, 1.0);
const _hp = new THREE.Vector3();
// the way (yaw) for a man at (x, z) to face (tx, tz), in the gun's frame
export const faceYaw = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
// ---------------- the detachment at one gun ----------------
// Stations in the gun's own frame (x right, −z towards the enemy, metres), and the way each man faces.
const STATIONS = {
  no1: { x: -1.55, z: 1.85, yaw: -0.5 },
  no2: { x: 0.66, z: 1.02, yaw: 0.35, kneel: 'R' },
  no3: { x: -0.75, z: 0.3, yaw: -0.25, kneel: 'L' },
  no4: { x: 0.9, z: 1.5, yaw: 0.9 },
  no5: { x: 1.85, z: 2.5, yaw: 0, kneel: 'R' },
  no6: { x: 2.1, z: 3.2, yaw: 0.1, kneel: 'L' },
};
const ROLES = Object.keys(STATIONS);
// who each man is, for the labels (the howitzer's laying and breech differ)
export const ROLE_NAMES = {
  no1: ['No. 1', 'the sergeant: commands the gun'],
  no2: ['No. 2', 'the range; opens the breech'],
  no3: ['No. 3', 'the layer: lays and fires the gun'],
  no4: ['No. 4', 'the loader: carries the rounds to the breech, loads and closes it'],
  no5: ['No. 5', 'sets the fuzes on the rounds'],
  no6: ['No. 6', 'brings up the ammunition'],
};
export const ROLE_NAMES_HOW = { ...ROLE_NAMES, no2: ['No. 2', 'opens the breech'], no5: ['No. 5', 'sets the fuzes on the shells'], no6: ['No. 6', 'brings up shells and cartridges'] };
// the 75's detachment, by their French posts (docs/fr75-drill.md): the same six figures, posed by the
// French drill in Detachment.update where it differs
export const ROLE_NAMES_75 = {
  no1: ['Chef de pièce', 'a maréchal des logis: commands the gun'],
  no2: ['Tireur', 'on the right seat: sets the range, works the breech and fires'],
  no3: ['Pointeur', 'on the left seat: lays for line and angle of site'],
  no4: ['Chargeur', 'loads'],
  no5: ['Déboucheur', 'sets the fuzes'],
  no6: ['Pourvoyeur', 'brings up the ammunition'],
};
export const roleNames = (type) => (type === 'how45' ? ROLE_NAMES_HOW : type === 'fr75' ? ROLE_NAMES_75 : ROLE_NAMES);
export const ROLE_IDS = ROLES;

class Detachment {
  constructor(crew, piece, men) {
    this.crew = crew; this.p = piece; this.men = men;
    this.roles = Object.fromEntries(ROLES.map((r, i) => [r, men[i]]));
    this.group = new THREE.Group();
    men.forEach((m) => this.group.add(m.mesh));
    this.lastFire = -99; this.t = 0;
    // a point on the range handwheel's handle (18-pr), which turns with it
    const g = piece.gun;
    if (g.rangeWheel) { this.rangeHandle = new THREE.Object3D(); this.rangeHandle.position.set(-0.035, 0.075, 0); g.rangeWheel.add(this.rangeHandle); }
    this.fireKnob = new THREE.Object3D(); this.fireKnob.position.set(0, 0.165, 0); g.firingLever.add(this.fireKnob);
    // No. 5's fuze key, in his right hand; the round (at the howitzer, the cartridge) No. 6 takes out to check
    this.key = fuzeKey(); this.key.visible = false; this.roles.no5.b.handR.add(this.key);
    this.prop = piece.separate ? piece.kit.pool.takeCart() : piece.kit.pool.take('shrapnel');
    this.prop.visible = false; this.prop.traverse((c) => { c.castShadow = true; });
    // (its middle, in its own frame, so that it is held by the middle)
    this.prop.position.set(0, 0, 0); this.prop.quaternion.identity(); this.prop.updateMatrixWorld(true);
    this.propMid = new THREE.Box3().setFromObject(this.prop).getCenter(new THREE.Vector3());
    this.group.add(this.prop);
    // the open ammunition box beside the gun
    this.box = piece.separate ? new THREE.Vector3(2.85, 0, 2.75) : new THREE.Vector3(2.95, 0, 2.98);
    // the No. 1's field glasses, carried at his eyes when he watches the fall of shot
    this.glasses = fieldGlasses();
    this.glasses.position.set(0, 0.093, -0.155);
    this.glasses.visible = false;
    this.roles.no1.b.head.add(this.glasses);
    for (const m of men) { const s = STATIONS[ROLES[men.indexOf(m)]]; this.place(m, s.x, s.z, s.yaw, s.kneel); m.cur.root = m.root.clone(); m.cur.yaw = m.yaw; }
  }
  // a word of command, or a man's reply (shown over his head when you are close: see main.js)
  // say it after a delay (the No. 1 repeats the order once the officer has given it)
  sayLater(role, text, secs, delay, lang) { (this.queue = this.queue || []).push({ t: this.t + delay, role, text, secs, lang }); }
  say(role, text, secs = 1.8, lang) {
    this.spoke = { role, t: this.t };
    if (this.crew && this.crew.onSay) this.crew.onSay(this.p, role, text, secs, lang);
  }
  // put a man at a point in the gun's frame
  place(m, x, z, yaw, kneel = null) {
    const p = this.p;
    for (const h of [m.hand.R, m.hand.L]) { h.dir = h.palm = null; h.pole = null; }
    // never inside a wheel, nor standing on the trail
    for (const wx of [-0.81, 0.81]) if (Math.abs(x - wx) < 0.3 && Math.abs(z) < 0.82) {
      // out of the wheel: behind it if he is nearer its back, otherwise to one side of it
      if (z > 0.45) z = 0.82; else x = wx + Math.sign(x - wx || wx) * 0.3;
    }
    if (Math.abs(x) < 0.26 && z > 0.9 && z < 3.2) x = Math.sign(x || 1) * 0.26;
    m.root.set(x, 0, z).applyMatrix4(p.site.matrixWorld);
    m.root.y = H(m.root.x, m.root.z);
    m.yaw = p.yaw + yaw;
    m.kneel = kneel;
    m.hipsY = kneel ? 0.53 : 0.925;
    m.lean = kneel ? 0.18 : 0.04;
    m.eyeHeld = false;
    m.seat = false;
  }
  world(x, y, z, out = new THREE.Vector3()) { return out.set(x, y, z).applyMatrix4(this.p.site.matrixWorld); }
  update(dt, t, detail) {
    const p = this.p, g = p.gun, R = this.roles, S = STATIONS;
    this.t += dt;
    const handling = p.handling, sched = p.B.sched;
    const breech = g.breechFace.getWorldPosition(new THREE.Vector3());
    const ahead = this.world(0, 1.2, -60);
    const ready = p.readyT !== undefined && sched.t - p.readyT < 0.5 && g.leverPull < 0.5;
    // from "Ready" until just after the shot, the men not at the gun's controls brace themselves
    if (p.firedAt !== this.firedSeen) { this.firedSeen = p.firedAt; this.fireT = sched.t; for (const m of this.men) m.react(0.8 + m.rnd() * 0.3); }
    const brace = ready || g.leverPull > 0.02 || sched.t - (this.fireT ?? -99) < 0.45;
    const how = p.type === 'how45', round = p.separate ? 'shell' : 'round';
    // the 75's French drill (docs/fr75-drill.md): the pointeur and tireur on the axle seats, the tireur
    // working the breech and firing; the chargeur only loads
    const fr = p.type === 'fr75';
    const seatAt = (side) => {
      const w = g.anchors.seat.getWorldPosition(new THREE.Vector3()), l = p.site.worldToLocal(w.clone());
      return { x: side * Math.abs(l.x), z: l.z, y: w.y - 0.045 };   // (the anchor stands a little above the cushion)
    };
    const lookChoices = [breech, ahead, this.world(-1.5, 1.4, -8), this.world(3, 2.5, -2), this.world(-3, 1.3, 3)];

    // No. 1: stands to the left rear, watching his gun; raises his arm at "Ready", drops it to fire
    {
      const m = R.no1; this.place(m, S.no1.x, S.no1.z, S.no1.yaw);
      m.look.copy(p.laying || p.busy ? breech : m.idleLook(lookChoices)); m.lookSet = true;
      const up = !fr && (ready || g.leverPull > 0.05);   // (the chef de pièce gives "Feu !" by voice)
      m.hand.R.grip = 0.1;
      // after the shot he raises his field glasses and watches for the burst
      const sinceShot = sched.t - (this.fireT ?? -99);
      const observing = !up && sinceShot > 0.6 && sinceShot < 7.5 && !p.laying;
      this.glasses.visible = observing && m.hand.R.w > 0.6;
      if (observing) {
        m.hand.R.on = m.hand.L.on = true; m.hand.R.pole = m.hand.L.pole = null; m.hand.R.grip = m.hand.L.grip = 0.7;
        m.b.head.localToWorld(m.hand.R.t.set(0.058, 0.082, -0.19)); m.b.head.localToWorld(m.hand.L.t.set(-0.058, 0.082, -0.19));
        {   // gripping the barrels from either side, fingers forward over them
          const hq = m.b.head.getWorldQuaternion(new THREE.Quaternion()), hx = new THREE.Vector3(1, 0, 0).applyQuaternion(hq), fw = new THREE.Vector3(0, 0.35, -1).applyQuaternion(hq).normalize();
          m.hand.R.dir = fw.clone(); m.hand.R.palm = hx.clone().negate(); m.hand.L.dir = fw.clone(); m.hand.L.palm = hx.clone();
        }
        m.look.copy(this.world(0, 30, -2500)); m.squintBase = 0.3;
        m.task = 'watches through his field glasses for the burst';
      } else m.squintBase = 0;
      if (observing) { /* glasses up */ }
      else if (up) { m.hand.R.on = true; m.hand.R.pole = m.hand.L.pole = null; m.hand.R.t.copy(this.world(S.no1.x + 0.25, ready ? 2.05 : 1.45, S.no1.z - 0.35)); m.hand.L.on = false; }
      else {
        // an NCO's stance: hands clasped behind his back
        m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.5;
        m.hand.R.pole = m.hand.L.pole = BEHIND;   // elbows back, not out
        m.mesh.localToWorld(m.hand.R.t.set(0.03, 0.93, 0.155)); m.mesh.localToWorld(m.hand.L.t.set(-0.035, 0.95, 0.16));
      }
      if (!observing && fr) m.task = ready ? 'orders: “Feu !”' : p.laying ? 'watches the laying' : p.busy ? 'watches the service of the piece' : 'watches his detachment';
      else if (!observing) m.task = ready ? 'gives the signal: “Fire!”' : g.leverPull > 0.05 ? 'drops his arm: the gun fires' : p.laying ? 'watches the laying' : p.busy ? 'watches the loading' : 'watches his detachment';
    }
    // The pointeur (at the 75): astride the left seat, turned in towards the collimator, bent down to it as
    // far as he can; his right hand on whichever handwheel is turning, for line or for the angle of site
    if (fr) {
      const m = R.no3, st = seatAt(-1);
      this.place(m, st.x - 0.04, st.z + 0.03, -0.45);
      m.seat = true; m.hipsY = st.y - m.root.y + 0.06;
      const eye = g.sightEye.getWorldPosition(new THREE.Vector3());
      const eyeNow = m.b.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.032, 0.094, -0.09).applyQuaternion(m.b.head.getWorldQuaternion(new THREE.Quaternion())));
      m.leanFit = THREE.MathUtils.clamp((m.leanFit || 0) + (eyeNow.y - eye.y) * 0.05, 0, 0.75);
      m.lean = 0.3 + m.leanFit;
      m.look.copy(eye).add(this.world(0, 0, -30).sub(this.world(0, 0, 0))); m.lookSet = true;
      m.squintBase = 0.35;
      const travTurning = Math.abs(g.travDeg - (this.travPrev ?? g.travDeg)) > 1e-4;
      const elevTurning = Math.abs(g.aosDeg - (this.elevPrev ?? g.aosDeg)) > 1e-4;
      this.travPrev = g.travDeg; this.elevPrev = g.aosDeg;
      if (travTurning) this.layHand = 'trav'; else if (elevTurning || !this.layHand) this.layHand = 'elev';
      m.hand.R.on = true; m.hand.R.grip = 0.8;
      (this.layHand === 'trav' ? g.anchors.travWheel : g.anchors.elevWheel).getWorldPosition(m.hand.R.t);
      // (his left hand on his thigh, clear of the wheel beside him)
      m.hand.L.on = true; m.hand.L.grip = 0.3; m.mesh.localToWorld(m.hand.L.t.set(-0.1, m.hipsY - 0.02, -0.24));
      m.noTwist = true;
      m.task = p.laying ? (this.layHand === 'trav' ? 'lays for line on the aiming point' : 'gives the angle of site') : 'keeps the collimator on the aiming point';
    }
    // No. 3, the layer: his eye at the sight, his hands on the handwheels, and he fires
    else {
      // He kneels at the 18-pr's sight (its eyepiece is about 3 ft 11 in up); the howitzer's stands higher,
      // and he stoops to it standing.
      const kneels = !how;
      const m = R.no3; this.place(m, S.no3.x, S.no3.z, S.no3.yaw, kneels ? 'L' : null);
      // fit his body so that his eye comes to the eyepiece
      const eye = g.sightEye.getWorldPosition(new THREE.Vector3());
      if (how) {   // (while the drum is set ahead of the elevation the sight is tilted down on its carrier, and
        //          he watches the clinometer, his eye where the sight comes back to as he elevates)
        const piv = g.recip.getWorldPosition(new THREE.Vector3());
        const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(g.arcs.getWorldQuaternion(new THREE.Quaternion()));
        eye.sub(piv).applyAxisAngle(ax, THREE.MathUtils.degToRad(g.drumDeg - g.qeDeg)).add(piv);
      }
      const head = m.b.head.getWorldPosition(new THREE.Vector3());
      // his right eye (his nose and chin then clear the sight's body, to the left of it)
      const eyeNow = head.clone().add(new THREE.Vector3(0.032, 0.094, -0.09).applyQuaternion(m.b.head.getWorldQuaternion(new THREE.Quaternion())));
      // (his eye a little off the eyepiece, with his helmet pushed back clear of the sight)
      const want = eye.clone().add(new THREE.Vector3(0, 0, 0.085).applyQuaternion(p.site.quaternion));
      m.fit = m.fit || new THREE.Vector3();
      m.fit.add(want.clone().sub(eyeNow).multiplyScalar(0.12)).clampLength(0, 0.9);
      m.root.x += m.fit.x; m.root.z += m.fit.z;
      {   // kneeling between the wheel and the trail, behind the shield: never in the wheel
        const lc = p.site.worldToLocal(m.root.clone());
        // (standing at the howitzer, no further back than his reach to the handwheels lets him stand upright)
        lc.x = THREE.MathUtils.clamp(lc.x, -0.52, -0.3); lc.z = THREE.MathUtils.clamp(lc.z, 0.05, how ? 0.6 : 0.95);
        m.root.copy(p.site.localToWorld(lc)); m.root.y = H(m.root.x, m.root.z);
      }
      m.hipsY = kneels ? THREE.MathUtils.clamp(0.53 + m.fit.y, 0.42, 0.7) : THREE.MathUtils.clamp(0.86 + m.fit.y, 0.62, 0.95);
      m.lean = 0.3;
      m.eyeHeld = how;   // (standing, his eye kept at the sight while his hand goes round the handwheel)
      // (at the howitzer his head turned a little to the left, his right eye to the eyepiece and his face
      // in the middle of the shield's window)
      m.look.copy(how ? this.world(-15, 1.2, -60) : ahead); m.lookSet = true;
      m.squintBase = 0.35;
      // At the 18-pr the handwheels are by his right hip: his right hand works whichever is turning (the elevating
      // wheel, or the traversing wheel while the line is laid) and pulls the firing lever; his left rests
      // on his knee. His shoulders stay square to the sight.
      const travTurning = Math.abs(g.travDeg - (this.travPrev ?? g.travDeg)) > 1e-4;
      const elevTurning = Math.abs((how ? g.elevDeg : g.aosDeg) - (this.elevPrev ?? (how ? g.elevDeg : g.aosDeg))) > 1e-4;
      this.travPrev = g.travDeg; this.elevPrev = how ? g.elevDeg : g.aosDeg;
      if (travTurning) this.layHand = 'trav'; else if (elevTurning || !this.layHand) this.layHand = 'elev';
      const fire = ready || g.leverPull > 0.02;
      if (how) {
        // At the howitzer his eye is at the sight in the shield's window, the elevating handwheel by his
        // left hip and the traversing handwheel by his left knee: his left hand lays, and his right takes
        // the lanyard to fire.
        m.hand.L.on = true; m.hand.L.grip = 0.8;
        (this.layHand === 'trav' ? g.anchors.travWheel : g.anchors.elevWheel).getWorldPosition(m.hand.L.t);
        m.hand.R.on = fire; m.hand.R.grip = 0.8;
        if (fire) this.fireKnob.getWorldPosition(m.hand.R.t);
      } else {
        m.hand.L.on = false;
        m.hand.R.on = true; m.hand.R.grip = 0.8;
        (fire ? this.fireKnob : this.layHand === 'trav' ? g.anchors.travWheel : g.anchors.elevWheel).getWorldPosition(m.hand.R.t);
      }
      m.noTwist = true;
      m.task = fire ? (how ? 'pulls the lanyard' : 'pulls the firing lever') : p.laying ? (how ? 'lays: line, elevation and angle of sight' : 'lays for line and angle of sight') : 'keeps his eye at the dial sight';
    }
    // The breech: opened by No. 2 after the shot, closed by the loader as he finishes ramming (he is at the
    // breech already). The lever's handle swings right across the back of the breech, to the right when it
    // is open and to the left of the centre when it is shut, so it is worked from behind the breech.
    const lever = g.anchors.lever.getWorldPosition(new THREE.Vector3());
    const bNow = g.breechT, bDelta = bNow - (this.bPrev ?? bNow);
    this.bPrev = bNow;
    const sinceShot = sched.t - (this.fireT ?? -99);
    const toOpen = bDelta > 1e-4 || (sinceShot > 1.05 && sinceShot < 3 && bNow < 0.99 && g.recoilPos < 0.3);
    const toClose = bDelta < -1e-4 || (handling && handling.phase === 'ram' && (!p.separate || handling.cart) && handling.k > 0.8);
    this.openHold = toOpen ? 0.3 : Math.max(0, (this.openHold || 0) - dt);
    this.closeHold = toClose && !ready && g.leverPull === 0 ? 0.12 : Math.max(0, (this.closeHold || 0) - dt);
    // where the man working the lever stands: just behind and to the right of the breech, square to it and
    // leaning in, so that its whole swing is within reach of his left hand
    // (and he moves along with the handle as he works it, his weight shifting behind the breech)
    const lx = p.site.worldToLocal(lever.clone()).x;
    const LEVER_AT = [THREE.MathUtils.clamp(lx + 0.42, 0.22, 0.62), 1.12, 0];
    const onBreech = (m) => { m.hand.R.on = true; m.hand.R.grip = 0.6; m.hand.R.t.copy(breech).add(this.world(0.13, 0.06, 0.06).sub(this.world(0, 0, 0))); };
    // The tireur (at the 75): astride the right seat, turned in towards the breech. His right hand is on the
    // range handwheel as the gun is laid; he opens the breech with his left hand after the shot and closes it
    // once the chargeur has pushed the round home, and fires with his right (docs/fr75-drill.md)
    if (fr) {
      const m = R.no2, st = seatAt(1);
      this.place(m, st.x + 0.03, st.z + 0.02, 2.0);
      m.seat = true; m.hipsY = st.y - m.root.y + 0.06;
      // (his hand leaves the firing handle as the gun goes back: it recoils with the gun)
      const fire = (ready || g.leverPull > 0.02) && g.recoilPos < 0.01, working = this.openHold > 0 || this.closeHold > 0;
      m.hand.L.on = working; m.hand.L.grip = 0.85; m.hand.L.t.copy(lever);
      m.hand.R.on = true; m.hand.R.grip = 0.8;
      // (he fires with the lanyard, his hand out to the right of the hammer, clear of the recoil)
      if (fire) this.fireKnob.getWorldPosition(m.hand.R.t).add(this.world(0.28, -0.12, 0.05).sub(this.world(0, 0, 0)));
      else this.rangeHandle.getWorldPosition(m.hand.R.t);
      m.lean = working || fire ? 0.45 : 0.3;
      m.look.copy(working || fire ? breech : p.laying ? m.hand.R.t : breech); m.lookSet = true;
      m.task = fire ? 'fires: pulls the lanyard' : this.openHold > 0 ? 'opens the breech' : this.closeHold > 0 ? 'closes the breech' : p.laying ? 'sets the range on the range drum' : 'waits, a hand on the range handwheel';
    }
    // No. 2: sets the range (18-pr), and opens the breech
    else {
      const m = R.no2;
      if (this.openHold > 0) {
        // up off his knee and in behind the breech, the lever in his left hand
        this.place(m, ...LEVER_AT); m.lean = 0.35;
        m.hand.L.on = true; m.hand.L.grip = 0.85; m.hand.L.t.copy(lever);
        onBreech(m);
        m.look.copy(breech); m.task = 'opens the breech';
      } else {
        // (at the howitzer, with no range drum to work, he kneels further out, clear of the loader)
        if (this.rangeHandle) this.place(m, S.no2.x, S.no2.z, S.no2.yaw, 'R');
        else this.place(m, 1.0, 1.12, faceYaw(1.0, 1.12, 0, 0.7), 'R');
        m.hand.R.on = true; m.hand.R.grip = 0.8; m.hand.L.on = false;
        if (this.rangeHandle) { this.rangeHandle.getWorldPosition(m.hand.R.t); m.look.copy(p.laying ? m.hand.R.t : breech); m.task = p.laying ? 'sets the range on the range drum' : 'stands by the range handwheel'; }
        else { m.hand.R.on = false; m.look.copy(breech); m.task = 'stands by the breech'; }
        if (brace && !this.rangeHandle) { m.look.copy(this.world(3, 1.2, 3)); }
      }
      m.lookSet = true;
    }
    // No. 4 loads: he picks the round up from the row, carries it to the breech and pushes it home. Where
    // he is at each moment comes with the round (piece.carryIn); his hands are on it: the right at its
    // base, the left under it towards the nose.
    // (at the 75 in a rafale the déboucheur lifts the round from the row and hands it to the chargeur:
    // handling.giver; the same pose is then his)
    const giving = fr && handling && handling.giver;
    {
      const h = handling;
      const m = giving ? R.no5 : R.no4;
      if (h && h.man) {
        const o = h.obj; o.updateMatrixWorld(true);
        const base = o.getWorldPosition(new THREE.Vector3()), quat = o.getWorldQuaternion(new THREE.Quaternion());
        const axis = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);    // towards the nose
        const { len, rad } = sizeOf(o);
        const man = h.man;
        this.place(m, man.x, man.z, man.yaw, man.kneel ? 'R' : null);
        const ground = H(base.x, base.z), height = base.y - ground;
        m.lean = man.kneel ? 0.8 : 0.18 + 0.4 * (1 - sstep(0.45, 0.85, height));
        if (man.kneel) m.hipsY = 0.45;   // down on his knee, his weight back on his heel, to reach the ground
        if (!man.kneel && height < 0.6) m.hipsY = 0.9 - 0.2 * (1 - sstep(0.2, 0.6, height));
        // under it: straight down where it lies level; towards him where it stands on end
        const upv = new THREE.Vector3(0, 1, 0);
        const under = upv.clone().addScaledVector(axis, -axis.dot(upv));
        if (under.lengthSq() < 0.04) under.subVectors(m.root, base).setY(0).normalize().negate(); else under.normalize();
        const toward = new THREE.Vector3().subVectors(base, m.root).setY(0).normalize();
        m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.75;
        m.hand.R.t.copy(base).addScaledVector(axis, Math.min(0.05, len * 0.25)).addScaledVector(under, -rad * 0.95);
        m.hand.L.t.copy(base).addScaledVector(axis, len * 0.62).addScaledVector(under, -rad * 0.95);
        if (Math.abs(axis.y) > 0.7) {
          // (a cartridge standing on end: a hand either side of it, near the top)
          const across = new THREE.Vector3().crossVectors(upv, toward).normalize();
          m.hand.R.t.copy(base).addScaledVector(axis, len * 0.8).addScaledVector(across, -rad);
          m.hand.L.t.copy(base).addScaledVector(axis, len * 0.8).addScaledVector(across, rad);
        }
        m.hand.R.dir = axis.clone(); m.hand.R.palm = under.clone();
        m.hand.L.dir = toward.clone(); m.hand.L.palm = under.clone();
        if (h.phase === 'reach') {
          // reaching down to it as he kneels; he has it once both hands are there
          m.hand.R.on = m.hand.L.on = h.k > 0.45;
          if (m.hand.R.on && m.b.handR.getWorldPosition(_hp).distanceTo(m.hand.R.t) < 0.08 && m.b.handL.getWorldPosition(_hp).distanceTo(m.hand.L.t) < 0.08) h.gripped = true;
        } else if (h.phase === 'ram') {
          // pushing on its base with the flat of his right hand, the left steadying it as it goes in, then
          // going to the breech lever, ready to close it
          m.hand.R.dir = upv.clone(); m.hand.R.palm = axis.clone();
          m.hand.R.t.copy(base).addScaledVector(axis, -0.012);
          m.lean = 0.3 + 0.2 * h.k;
          if (h.k > 0.55 && (!p.separate || h.cart) && !fr) { m.hand.L.t.copy(lever); m.hand.L.dir = m.hand.L.palm = null; }
          else if (h.k > 0.35) m.hand.L.on = false;
        }
        m.look.copy(h.phase === 'reach' || h.phase === 'lift' ? base.clone().addScaledVector(axis, len / 2) : breech); m.lookSet = true;
        const what = h.cart ? 'the cartridge' : `the ${round}`;
        m.task = { reach: `picks up ${what}`, lift: giving ? `hands ${what} to the chargeur` : `lifts ${what}`, carry: `carries ${what} to the breech`, swing: `swings ${what} in line with the bore`, ram: `pushes ${what} home` }[h.phase];
      } else if (this.closeHold > 0 && !fr) {
        // the round home, he closes the breech: the lever pushed across with his left hand
        this.place(m, ...LEVER_AT); m.lean = 0.35;
        m.hand.L.on = true; m.hand.L.grip = 0.85; m.hand.L.t.copy(lever);
        onBreech(m);
        m.look.copy(breech); m.lookSet = true;
        m.task = 'closes the breech';
      } else {
        this.place(m, S.no4.x, S.no4.z, S.no4.yaw);
        m.hand.R.on = m.hand.L.on = false;
        m.look.copy(p.busy ? breech : m.idleLook(lookChoices)); m.lookSet = true;
        m.task = brace ? 'stands clear, covering his ears' : 'waits, clear of the recoil';
        if (brace) m.braceFor(this);
      }
    }
    // the chargeur, while the déboucheur lifts the round: beside him, ready to take it
    if (giving) {
      const m = R.no4, w = handling.wait;
      this.place(m, w.x, w.z, w.yaw);
      m.hand.R.on = m.hand.L.on = false;
      m.look.copy(handling.obj.getWorldPosition(new THREE.Vector3())); m.lookSet = true;
      m.task = `takes the ${round} from the déboucheur`;
    }
    // No. 5 sets the fuze on the next round, kneeling at the row of rounds
    if (!giving) {
      const m = R.no5; this.place(m, S.no5.x, p.separate ? 2.62 : S.no5.z, S.no5.yaw, 'R');
      // (the loader picks the round up himself: No. 5 goes on to the next)
      const lifting = false;
      let tgt = null;
      {
      {
        const i = p.slots.findIndex((s) => s.full);
        if (i >= 0) { const d = p.kit.slotDefs[i]; tgt = new THREE.Vector3().setFromMatrixPosition(d.round || d.shell).applyMatrix4(p.site.matrixWorld); }
      }
      m.hand.R.on = m.hand.L.on = !!tgt; m.hand.R.grip = 0.6; m.hand.L.grip = 0.5;
      this.key.visible = false;
      let phaseTask = null;
      const shr = p.ammo === 'shrapnel';
      if (tgt) {
        // he works along the row to the next round to be fuzed
        const loc = p.site.worldToLocal(tgt.clone());
        // (kneeling close enough behind the row to reach the round without stretching; behind the
        // cartridges, at the howitzer)
        m.root.copy(this.world(THREE.MathUtils.clamp(loc.x, 1.3, 2.4), 0, Math.min(p.separate ? 2.62 : S.no5.z, loc.z + 0.5))); m.root.y = H(m.root.x, m.root.z);
        if (lifting) {
          m.hand.R.t.copy(tgt).add(this.world(0.06, 0.06, -0.12).sub(this.world(0, 0, 0)));
          m.hand.L.t.copy(tgt).add(this.world(-0.06, 0.05, 0.12).sub(this.world(0, 0, 0)));
          m.look.copy(tgt);
        } else {
          // the round's axis, and its fuze at the nose
          const i = p.slots.findIndex((sl) => sl.full), d = p.kit.slotDefs[i], mq = new THREE.Quaternion();
          (d.round || d.shell).decompose(_hp, mq, _u); mq.premultiply(p.site.quaternion);
          const axis = new THREE.Vector3(0, 0, -1).applyQuaternion(mq), nose = tgt.clone().addScaledVector(axis, 0.24);
          // a routine of about six seconds: steady the round, turn the fuze with the key, check it, a pause
          const k = ((this.t + 1.7) % 6.2);
          const side = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3(0, 1, 0);
          if (k < 4.6) {
            m.hand.L.t.copy(tgt).addScaledVector(axis, 0.02).y += 0.06;
            m.hand.L.dir = side.clone().negate(); m.hand.L.palm = up.clone().negate();
            if (k < 1.0) m.hand.R.t.copy(nose).y += 0.05;
            else if (k < 3.6 && shr && !fr) {
              // the key round the fuze: small turns, a quarter at a time
              const a = (k - 1.0) * 5;
              m.hand.R.t.copy(nose).addScaledVector(side, Math.cos(a) * 0.035).addScaledVector(up, 0.04 + Math.sin(a) * 0.035);
              m.hand.R.dir = axis.clone().negate(); m.hand.R.palm = side.clone().multiplyScalar(Math.sin(a) > 0 ? 1 : -1);
              this.key.visible = true;
              phaseTask = `turns the fuze to ${p.B.fuzeText(p.bal.trajectory(p.fuzeElev(), p.charge).burstT)} with the fuze key`;
            } else { m.hand.R.t.copy(nose).y += 0.03; phaseTask = shr ? 'checks the fuze setting' : 'checks the fuze'; }
            m.look.copy(nose);
          } else {
            m.hand.R.on = m.hand.L.on = false;
            m.look.copy(m.idleLook(lookChoices));
            phaseTask = `the next ${round} ready`;
          }
        }
      } else m.look.copy(breech);
      m.lean = 0.45; m.lookSet = true;
      m.task = lifting ? `lifts the ${round}` : phaseTask || (tgt ? (shr ? `sets the fuze on the next ${round}` : `prepares the next ${round}`) : 'waits for more ammunition');
      if (brace && !lifting) { m.braceFor(this); m.task = 'covers his ears'; }
      }
    }
    // No. 6 brings up and prepares the ammunition: he fills the row when it runs low, and at the howitzer
    // takes the unwanted increments out of the cartridge before No. 4 takes it up
    {
      const m = R.no6;
      const slotAt = (i, kind) => { const d = p.kit.slotDefs[i]; return new THREE.Vector3().setFromMatrixPosition(d[kind] || d.round || d.shell).applyMatrix4(p.site.matrixWorld); };
      const filling = p.slots.findIndex((sl) => sl.full && sl.scale < 0.999);
      const cartUp = false;   // (the loader picks the cartridge up himself)
      const increments = p.separate && !handling && p.carrying > 0 && this.afterShell && p.slotTaken !== undefined;
      let tgt = null;
      if (cartUp) {
        const o = handling.obj, pos = o.getWorldPosition(new THREE.Vector3()), loc = p.site.worldToLocal(pos.clone());
        const ox = 0.1, oz = 0.5;
        this.place(m, loc.x + ox, loc.z + oz, faceYaw(loc.x + ox, loc.z + oz, loc.x, loc.z));
        m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.6;
        m.hand.R.t.copy(pos).add(this.world(0.05, 0.02, 0).sub(this.world(0, 0, 0)));
        m.hand.L.t.copy(pos).add(this.world(-0.05, 0.02, 0).sub(this.world(0, 0, 0)));
        m.look.copy(pos); m.lean = 0.3;
        m.task = 'hands the cartridge to No. 4';
      } else {
        if (increments) { tgt = slotAt(p.slotTaken, 'cart'); m.task = `takes out the increments: charge ${p.spec.charges[p.charge].name}`; }
        else if (filling >= 0) { tgt = slotAt(filling, 'round'); m.task = `brings up a ${round} to the row`; }
        if (tgt) {
          // kneeling behind the row, at the round he is working on
          const loc = p.site.worldToLocal(tgt.clone());
          const kx = Math.min(loc.x + 0.08, 2.4), kz = Math.max(loc.z + 0.5, p.separate ? 2.62 : 2.5);
          this.place(m, kx, kz, faceYaw(kx, kz, loc.x, loc.z), 'L');
          m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.6;
          m.hand.R.t.copy(tgt).add(this.world(0.06, 0.06, 0.02).sub(this.world(0, 0, 0)));
          m.hand.L.t.copy(tgt).add(this.world(-0.06, 0.06, 0.04).sub(this.world(0, 0, 0)));
          m.look.copy(tgt); m.lean = 0.45;
        } else {
          // behind the open box: he takes out a round (a cartridge, at the howitzer), wipes it and looks it
          // over, and puts it back; then a pause. A routine of about nine seconds.
          const bx = this.box.x, bz = this.box.z;
          this.place(m, bx + 0.05, bz + 0.62, 0.1, 'L');
          const k = (this.t + 4.1) % 9;
          const inBox = this.world(bx, 0.13, bz - 0.02), held = m.mesh.localToWorld(new THREE.Vector3(0, m.cur.hipsY + 0.2, -0.38));
          const what = how ? 'a cartridge' : `a ${round}`;
          m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.65;
          const across = new THREE.Vector3(1, 0, 0).applyQuaternion(m.mesh.quaternion), up = new THREE.Vector3(0, 1, 0);
          let at = null;
          if (k < 1.0) { at = inBox; m.task = `takes ${what} from the box`; }
          else if (k < 1.7) { at = inBox.clone().lerp(held, sstep(1.0, 1.7, k)); m.task = `takes ${what} from the box`; }
          else if (k < 5.0) { at = held; m.task = how ? 'checks the cartridge and its increments' : `wipes the ${round} and looks it over`; }
          else if (k < 5.8) { at = held.clone().lerp(inBox, sstep(5.0, 5.8, k)); m.task = `puts the ${round === 'shell' ? 'cartridge' : round} back in the box`; }
          else { m.hand.R.on = m.hand.L.on = false; m.task = 'waits'; }
          this.prop.visible = !!at && k > 0.9 && k < 5.9;
          if (at) {
            const len = how ? 0.07 : 0.2;
            m.hand.L.t.copy(at).addScaledVector(across, -len * 0.5).y -= 0.03;
            m.hand.R.t.copy(at).addScaledVector(across, len * 0.5).y -= 0.03;
            // wiping: the right hand runs along it
            if (k > 1.9 && k < 4.8 && !how) { m.hand.R.t.copy(at).addScaledVector(across, Math.sin(k * 6) * len * 0.45).y += 0.04; m.hand.R.palm = up.clone().negate(); }
            m.hand.L.palm = up.clone(); m.hand.L.dir = across.clone();
            this.prop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), across.clone().negate());
            if (how) this.prop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), up);
            this.prop.position.copy(at).sub(this.propMid.clone().applyQuaternion(this.prop.quaternion));
          }
          m.look.copy(at ? at : m.idleLook(lookChoices));
          m.lean = 0.35;
          if (brace) { m.braceFor(this); m.task = 'covers his ears'; }
        }
      }
      if (cartUp || increments || filling >= 0 || brace) this.prop.visible = false;
      m.lookSet = true;
    }
    // whoever speaks, the men who can spare a glance look at him (the layer keeps his eye to the sight)
    if (this.spoke && this.t - this.spoke.t < 1.0) {
      const sp = R[this.spoke.role], head = sp.b.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0));
      for (const [r, m] of Object.entries(R)) {
        if (r === this.spoke.role || r === 'no3' || brace) continue;
        if (r !== 'no2' && m.hand.R.on && m.hand.R.w > 0.5 && !(r === 'no1')) continue;   // busy hands: eyes on the work
        m.look.copy(head);
      }
    }
    this.words(p, g, handling, how);
    if (detail) for (const m of this.men) m.update(dt, t);
  }
  // Words of command and replies, simplified from the drill of the period: the No. 1 gives the orders, each
  // man calls out what he has done, the layer reports "Ready" and the No. 1 orders "Fire".
  words(p, g, handling, how) {
    const o = p.orders || {};
    const yds = Math.round((o.yds || 0) / 25) * 25;
    const key = `${yds}|${o.ammo}|${o.charge}|${o.target}|${o.bearing && o.bearing.toFixed ? o.bearing.toFixed(3) : 0}|${(o.defl || 0).toFixed(2)}`;
    if (this.ordKey !== undefined && key !== this.ordKey) {
      const ammo = AMMO_WORD[o.ammo] || 'Shrapnel';
      const lift = o.target === 'barrage' && this.ordTarget === 'barrage';
      const ch = orderChange(this.prevOrder, o);
      // (the French drill, at the 75: the nature of the shell and the range, then each new range alone, as
      // GONDRY-1918 p. 61 gives them: "Obus à balles — 3.000 !", "3.200 !"; ranges written with a point)
      const frR = `${String(yds).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} !`;
      const text = p.type === 'fr75' ? (lift || ch.kind === 'correction' ? frR : `${AMMO_FR[o.ammo] || AMMO_FR.shrapnel} — ${frR}`)
        : lift ? `Lift! ${fmtNum(yds)}!`
        : ch.kind === 'correction' ? `${ch.text}! ${fmtNum(yds)}!`
          : `${ammo}! ${how ? `Charge ${p.spec.charges[p.charge].name}! ` : ''}${fmtNum(yds)}!`;
      // with a command post, the order comes from the officer there, and each No. 1 repeats it in turn
      const lang = p.type === 'fr75' ? 'fr-FR' : undefined;
      if (this.cp && !lift && o.target !== 'barrage') { const dl = 2.3 + (p.no - 1) * 0.45; this.sayLater('no1', text, 2.0, dl, lang); this.echoAt = this.t + dl; }
      else { this.say('no1', text, 2.2, lang); this.echoAt = this.t; }
      this.orderedAt = this.t;
    }
    this.ordKey = key; this.ordTarget = o.target; this.prevOrder = { yds: o.yds, ammo: o.ammo, target: o.target, defl: o.defl };
    // laid: No. 2 (who set the range on the 18-pr) answers
    // (never before the No. 1 has given him the order)
    // (the 75's servants' replies are not in the sources found: at the 75 only the chef de pièce speaks)
    const fr = p.type === 'fr75';
    if (!fr && this.wasLaying && !p.laying && this.t - (this.orderedAt ?? -99) < 30) this.sayLater('no2', this.rangeHandle ? 'Set!' : 'Laid!', 1.4, Math.max(0, (this.echoAt ?? 0) + 0.9 - this.t));
    this.wasLaying = p.laying;
    // the ammunition: the fuze (or the charge, at the howitzer) is called as the round is taken up
    const ph = handling ? handling.phase + (handling.cart ? 'c' : 's') : '';
    // (between the shell going home and the cartridge being taken up, the increments come out)
    if (this.lastPhase === 'rams' && !handling) this.afterShell = true;
    if (!p.carrying || (handling && handling.cart)) this.afterShell = false;
    if (ph !== this.lastPhase && fr) this.lastPhase = ph;
    if (ph !== this.lastPhase) {
      if (ph === 'lifts') this.say('no5', p.ammo === 'he' ? 'H.E.!' : p.ammo === 'gas' ? 'Gas shell, percussion!' : `Fuze ${p.B.fuzeText(p.bal.trajectory(p.fuzeElev(), p.charge).burstT)}!`, 1.8);
      if (ph === 'liftc') this.say('no6', `Charge ${p.spec.charges[p.charge].name}!`, 1.6);
      // the round home (and, at the howitzer, the cartridge after it)
      if (!handling && this.lastPhase && this.lastPhase.startsWith('ram') && (!p.separate || this.lastPhase === 'ramc')) this.say('no4', 'Loaded!', 1.3);
      this.lastPhase = ph;
    }
    if (this.queue && this.queue.length) {
      for (const q of this.queue.filter((x) => x.t <= this.t)) this.say(q.role, q.text, q.secs, q.lang);
      this.queue = this.queue.filter((x) => x.t > this.t);
    }
    if (p.readyT !== undefined && p.readyT !== this.readySeen) { this.readySeen = p.readyT; if (!fr) this.say('no3', 'Ready!', 1.2); else this.say('no1', 'Feu !', 1.2, 'fr-FR'); }
    const pulling = g.leverPull > 0.02;
    if (pulling && !this.pulling && !fr) this.say('no1', 'Fire!', 1.2);
    this.pulling = pulling;
  }
}

// a fuze key: a short steel shank with a cross handle, held in the fingers (hand frame: fingers along −y)
function fuzeKey() {
  const grp = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x55524a, roughness: 0.4, metalness: 0.7 });
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 8), mat); shank.position.set(-0.01, -0.09, -0.01); grp.add(shank);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 8).rotateZ(Math.PI / 2), mat); bar.position.set(-0.01, -0.04, -0.01); grp.add(bar);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.03), mat); jaw.position.set(-0.01, -0.15, -0.01); grp.add(jaw);
  return grp;
}
// a pair of field glasses (two short barrels and a hinge), in the head's frame looking forward (−z)
export function fieldGlasses() {
  const grp = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x1a1915, roughness: 0.5, metalness: 0.3 });
  for (const sx of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.11, 12).rotateX(Math.PI / 2), mat);
    tube.position.set(sx * 0.033, 0, -0.02);
    grp.add(tube);
  }
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 0.05), mat);
  hinge.position.set(0, 0.006, -0.02);
  grp.add(hinge);
  grp.traverse((c) => { c.castShadow = true; });
  return grp;
}

// How an order is called when it changes: a new target is named; a correction to the one being fired on
// is given as the change ("Add 25!", "Drop 50!", "Right 10 minutes!"); otherwise the ammunition and range.
const mins = (deg) => { const m = Math.round(Math.abs(deg) * 60 / 5) * 5; return m >= 60 ? `${Math.floor(m / 60)} degree${m >= 120 ? 's' : ''} ${m % 60 ? `${m % 60} minutes` : ''}`.trim() : `${m} minutes`; };
function orderChange(prev, o) {
  const yds = Math.round((o.yds || 0) / 25) * 25, pyds = prev ? Math.round((prev.yds || 0) / 25) * 25 : yds;
  if (!prev || prev.target !== o.target || prev.ammo !== o.ammo) return { kind: 'new', yds };
  const parts = [];
  if (yds !== pyds) parts.push(`${yds > pyds ? 'Add' : 'Drop'} ${Math.abs(yds - pyds)}`);
  const dd = (o.defl || 0) - (prev.defl || 0);
  if (Math.abs(dd) * 60 >= 4) parts.push(`${dd > 0 ? 'Right' : 'Left'} ${mins(dd)}`);
  return parts.length ? { kind: 'correction', yds, text: parts.join('! ') } : { kind: 'new', yds };
}

// ---------------- the command post ----------------
// At the battery position the orders came by telephone from the observation post. A telephonist took them
// down; the officer at the guns (a subaltern) gave them out to the detachments, whose No. 1s repeated them.
export const CP_NAMES = { off: ['Subaltern', 'commands the guns at the position'], tel: ['Telephonist', 'takes the orders from the O.P.'] };
class CommandPost {
  constructor(battery, pieces, men) {
    this.b = battery; this.pieces = pieces; this.t = 0;
    this.roles = { off: men[0], tel: men[1] };
    this.men = men;
    this.group = new THREE.Group();
    men.forEach((m) => this.group.add(m.mesh));
    const c = commandPost(battery), ctr = new THREE.Vector3();
    pieces.forEach((q) => ctr.add(q.site.position)); ctr.multiplyScalar(1 / pieces.length);
    const d = new THREE.Vector3(ctr.x - c.x, 0, ctr.z - c.z).normalize(), side = new THREE.Vector3(-d.z, 0, d.x);
    this.c = c; this.toGuns = d; this.ctr = ctr;
    const at = (a, sdw) => c.clone().addScaledVector(d, a).addScaledVector(side, sdw);
    this.offAt = at(2.6, 0.5); this.telAt = at(2.0, -1.1); this.boxAt = at(2.25, -1.55);
    this.offAt.y = H(this.offAt.x, this.offAt.z); this.telAt.y = H(this.telAt.x, this.telAt.z); this.boxAt.y = H(this.boxAt.x, this.boxAt.z);
    // the field telephone, in its wooden case, on the ground beside the telephonist
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.14), new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.8 }));
    box.position.copy(this.boxAt).add(new THREE.Vector3(0, 0.1, 0)); box.rotation.y = Math.atan2(d.x, d.z); box.castShadow = true;
    this.group.add(box);
    for (const [m, p0, kneel] of [[this.roles.off, this.offAt, null], [this.roles.tel, this.telAt, 'L']]) {
      m.root.copy(p0); m.kneel = kneel; m.hipsY = kneel ? 0.53 : 0.925; m.lean = kneel ? 0.15 : 0.03;
      m.cur.root = m.root.clone();
    }
    this.roles.off.yaw = this.roles.off.cur.yaw = Math.atan2(-d.x, -d.z);
    const tf = new THREE.Vector3(this.offAt.x - this.telAt.x, 0, this.offAt.z - this.telAt.z);
    this.roles.tel.yaw = this.roles.tel.cur.yaw = Math.atan2(-tf.x, -tf.z) + 0.5;
  }
  say(role, text, secs = 2) { this.spoke = { role, t: this.t }; if (this.crew && this.crew.onSay) this.crew.onSay(this, role, text, secs); }
  sayLater(role, text, secs, delay, lang) { (this.queue = this.queue || []).push({ t: this.t + delay, role, text, secs, lang }); }
  update(dt, t, detail) {
    this.t += dt;
    const off = this.roles.off, tel = this.roles.tel, lead = this.pieces[0], o = lead.orders || {};
    // a new order for the battery (not the barrage, which ran to its timetable)
    const yds = Math.round((o.yds || 0) / 25) * 25;
    const key = `${yds}|${o.ammo}|${o.charge}|${o.target}|${(o.defl || 0).toFixed(2)}`;
    if (this.key !== undefined && key !== this.key && o.target !== 'barrage') {
      const ch = orderChange(this.prev, o), tgt = TARGETS.find((x) => x.id === o.target);
      const how = lead.type === 'how45';
      if (ch.kind === 'correction') {
        this.say('tel', `From the O.P.: ${ch.text[0].toLowerCase()}${ch.text.slice(1)}!`, 2.2);
        this.sayLater('off', `${this.b} Battery! ${ch.text}!`, 2.2, 1.1);
      } else {
        const from = this.viaBde !== undefined && t - this.viaBde < 1.5 ? NATION.field.from : 'From the O.P.';
        this.say('tel', tgt ? `${from}: target, ${tgt.said || tgt.name}!` : `${from}: ${fmtNum(yds)} ${RANGE.word}!`, 2.2);
        this.sayLater('off', `${this.b} Battery! ${AMMO_WORD[o.ammo] || 'Shrapnel'}! ${how ? `Charge ${lead.spec.charges[lead.charge].name}! ` : ''}${fmtNum(yds)}!`, 2.2, 1.1);
      }
      this.ordersAt = this.t;
    }
    this.key = key; this.prev = { yds: o.yds, ammo: o.ammo, target: o.target, defl: o.defl };
    if (this.queue && this.queue.length) {
      for (const q of this.queue.filter((x) => x.t <= this.t)) this.say(q.role, q.text, q.secs, q.lang);
      this.queue = this.queue.filter((x) => x.t > this.t);
    }
    const giving = this.spoke && this.spoke.role === 'off' && this.t - this.spoke.t < 1.4;
    const listening = this.ordersAt !== undefined && this.t - this.ordersAt < 2.4;
    // the officer: watches his guns, hands behind his back; points to them as he gives the order
    off.root.copy(this.offAt); off.lookSet = true;
    off.look.copy(giving || listening ? (listening && !giving ? tel.b.head.getWorldPosition(new THREE.Vector3()) : this.ctr.clone().setY(this.ctr.y + 1.5)) : off.idleLook([this.ctr.clone().setY(this.ctr.y + 1.2), this.ctr.clone().addScaledVector(this.toGuns, 2000).setY(this.ctr.y + 30), tel.b.head.getWorldPosition(new THREE.Vector3())]));
    if (giving) {
      off.hand.R.on = true; off.hand.L.on = false; off.hand.R.pole = null; off.hand.R.grip = 0.15;
      off.hand.R.t.copy(off.mesh.localToWorld(new THREE.Vector3(0.28, 1.45, -0.45)));
      off.task = 'gives the order to the guns';
    } else {
      off.hand.R.on = off.hand.L.on = true; off.hand.R.pole = off.hand.L.pole = BEHIND; off.hand.R.grip = off.hand.L.grip = 0.5;
      off.mesh.localToWorld(off.hand.R.t.set(0.03, 0.93, 0.155)); off.mesh.localToWorld(off.hand.L.t.set(-0.035, 0.95, 0.16));
      off.task = listening ? 'listens to the order from the O.P.' : 'watches his guns';
    }
    // the telephonist: the receiver at his ear, his other hand writing the order on his knee
    tel.root.copy(this.telAt); tel.lookSet = true;
    tel.hand.L.on = true; tel.hand.L.grip = 0.6; tel.b.head.localToWorld(tel.hand.L.t.set(-0.1, 0.08, 0.0));
    tel.hand.R.on = true; tel.hand.R.grip = 0.7;
    const writing = listening || (this.t % 9) < 3;
    tel.mesh.localToWorld(tel.hand.R.t.set(0.1 + (writing ? Math.sin(this.t * 7) * 0.02 : 0), 0.62, -0.32));
    tel.look.copy(writing ? tel.hand.R.t : off.b.head.getWorldPosition(new THREE.Vector3()));
    tel.task = listening ? 'repeats the order from the O.P.' : 'on the telephone to the O.P.';
    if (detail) for (const m of this.men) m.update(dt, t);
  }
}

// ---------------- the battery commanders, at their observation posts ----------------
// Each battery was commanded by a major, and in action his place was his observation post: from there he
// could see the target and the fall of his rounds, and he sent his orders and corrections down the
// telephone to the command post at the guns. A signaller kept the line. Where one post serves two
// batteries, both majors are in it. Positions are in the post's own frame (−z towards the enemy).
const OP_PLACES = {
  // a dug-in post on the crest or a hill: the first major at the battery commander's telescope, the
  // second at the slit with field glasses, the signaller kneeling at the back with the telephone
  pit: { maj: [[0.95, -0.6, 'scope'], [-0.7, -0.72, 'glass']], sig: [-0.75, 0.75], box: [-1.1, 0.95], floor: () => 0 },
  // up the elm: both majors on the platform; the signaller and the telephone at the foot of the ladder,
  // shouting up and down
  tree: { maj: [[-0.42, 0.12, 'glass'], [0.42, 0.12, 'glass']], sig: [0.7, 2.3], box: [0.35, 2.45], floor: (o) => o.eyeH - 1.6 + 0.04, sigGround: true },
  // in the barn loft, looking out through a gap in the gable: the majors are inside (only their labels
  // show); the signaller and the telephone below at the foot of the gable
  loft: { maj: [[-0.45, 1.8, 'glass'], [0.45, 1.8, 'glass']], sig: [1.2, -1.6], box: [1.55, -1.75], floor: (o) => o.eyeH - 1.62, sigGround: true },
};
export const FAR_NAMES = {
  maj: (b) => ['Major', `commands ${BATTERIES[b].name}`],
  sig: ['Signaller', 'keeps the line to the guns'],
  col: ['Lieutenant-Colonel', 'commands the brigade'],
  hqsig: ['Signaller', 'at the brigade exchange'],
};
const telephone = (at, yaw) => {
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.14), new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.8 }));
  box.position.copy(at).add(new THREE.Vector3(0, 0.1, 0)); box.rotation.y = yaw; box.castShadow = true;
  return box;
};
// the order as the major sends it down the line, or as brigade sends it
function orderText(o, lead, ch, how) {
  if (ch.kind === 'correction') return `${ch.text}!`;
  const tgt = TARGETS.find((x) => x.id === o.target), yds = Math.round((o.yds || 0) / 25) * 25;
  return `${tgt ? `Target, ${tgt.said || tgt.name}! ` : ''}${AMMO_WORD[o.ammo] || 'Shrapnel'}! ${how ? `Charge ${lead.spec.charges[lead.charge].name}! ` : ''}${fmtNum(yds)}!`;
}
class OPParty {
  constructor(op, batteries, brigade, men, sig) {
    this.op = op; this.t = 0; this.group = new THREE.Group();
    const L = OP_PLACES[op.kind === 'crest' || op.kind === 'summit' ? 'pit' : op.kind];
    const yaw = op.kind === 'tree' ? 0 : opFace(op), q = new THREE.Quaternion().setFromAxisAngle(Y, yaw);
    this.yaw = yaw; this.q = q;
    const at = (x, z) => new THREE.Vector3(x, 0, z).applyQuaternion(q).add(op.pos);
    const floor = op.y + L.floor(op);
    this.c = at(0, 0).setY(floor + 1);
    this.majors = batteries.map((b, i) => {
      const [x, z, how] = L.maj[i], m = men[i];
      m.floor = floor;
      const p = at(x, z).setY(floor);
      return { b, m, p, how, pieces: brigade.of(b), fired: 0, watchUntil: -1, cycle: m.rnd() * 9 };
    });
    this.sig = sig;
    sig.floor = L.sigGround ? null : floor;
    this.sigAt = at(...L.sig); this.sigAt.y = sig.gy(this.sigAt.x, this.sigAt.z);
    const boxAt = at(...L.box); boxAt.y = sig.gy(boxAt.x, boxAt.z);
    this.group.add(telephone(boxAt, yaw));
    this.men = [...this.majors.map((k) => k.m), sig];
    this.men.forEach((m) => this.group.add(m.mesh));
    // where he looks: the stretch of the enemy line the post faces
    this.front = at(0, -1500); this.front.y = op.y + 10;
    for (const k of this.majors) { k.m.root.copy(k.p); k.m.yaw = k.m.cur.yaw = yaw; k.m.cur.root = k.p.clone(); }
    sig.root.copy(this.sigAt); sig.kneel = 'L'; sig.hipsY = 0.53; sig.lean = 0.15; sig.cur.root = this.sigAt.clone();
    // the signaller faces the majors (or, at the foot of a tree or a barn, up at them)
    const mid = this.majors[0].p;
    sig.yaw = sig.cur.yaw = Math.atan2(-(mid.x - this.sigAt.x), -(mid.z - this.sigAt.z));
    // the telescope's eyepieces (pitPost in ops.js: the V's foot)
    this.eyepiece = at(0.95, -0.78).setY(floor + op.eyeH - 0.05 - 0.24);
    this.glasses = this.majors.map((k) => { const g = fieldGlasses(); g.position.set(0, 0.093, -0.155); g.visible = false; k.m.b.head.add(g); return g; });
  }
  say(m, text, secs = 2) { this.spoke = { m, t: this.t }; if (this.crew && this.crew.onSayMan) this.crew.onSayMan(m, text, secs); }
  sayLater(m, text, secs, delay) { (this.queue = this.queue || []).push({ t: this.t + delay, m, text, secs }); }
  update(dt, t, detail) {
    this.t += dt;
    const sig = this.sig;
    // a new order for one of the batteries: the major gives it, the signaller sends it down the line;
    // a brigade order comes up the line the other way
    for (const k of this.majors) {
      const lead = k.pieces[0], o = lead.orders || {}, how = lead.type === 'how45';
      const key = `${Math.round((o.yds || 0) / 25)}|${o.ammo}|${o.charge}|${o.target}|${(o.defl || 0).toFixed(2)}`;
      if (k.key !== undefined && key !== k.key && o.target !== 'barrage') {
        const text = orderText(o, lead, orderChange(k.prev, o), how);
        const cp = this.crew && this.crew.cpOf(k.b);
        if (cp && cp.viaBde !== undefined && t - cp.viaBde < 1.5) this.say(sig, `${NATION.field.from}: ${k.b} Battery, ${text[0].toLowerCase()}${text.slice(1)}`, 2.4);
        else { this.say(k.m, `${k.b} Battery: ${text}`, 2.4); this.sayLater(sig, `${k.b} Battery, ${text[0].toLowerCase()}${text.slice(1)}`, 2.2, 1.2); }
        k.orderT = this.t;
      }
      k.key = key; k.prev = { yds: o.yds, ammo: o.ammo, target: o.target, defl: o.defl };
      // his guns have fired: he watches for the rounds to arrive
      const fired = k.pieces.reduce((a, p) => a + (p.firedAt || 0), 0);
      if (fired !== k.fired) { k.fired = fired; k.watchUntil = this.t + 30; }
    }
    if (this.queue && this.queue.length) {
      for (const q of this.queue.filter((x) => x.t <= this.t)) this.say(q.m, q.text, q.secs);
      this.queue = this.queue.filter((x) => x.t > this.t);
    }
    this.majors.forEach((k, i) => {
      const m = k.m, g = this.glasses[i];
      m.root.copy(k.p); m.yaw = this.yaw; m.lookSet = true;
      const giving = this.spoke && this.spoke.m === m && this.t - this.spoke.t < 1.6;
      if (k.how === 'scope') {
        // at the telescope: his eyes to the eyepieces, a hand on each arm; he straightens to give an order
        g.visible = false;
        // (a standing man's eye is about 1.62 m up: lower eyepieces, on a lower post, make him stoop)
        m.lean = giving ? 0.05 : THREE.MathUtils.clamp((k.p.y + 1.62 - this.eyepiece.y) * 2.2, 0.05, 0.7);
        m.hand.R.pole = m.hand.L.pole = null; m.hand.R.grip = m.hand.L.grip = 0.6;
        if (giving) { m.hand.R.on = m.hand.L.on = false; m.look.copy(sig.b.head.getWorldPosition(_hp)); m.task = 'gives his order to the signaller'; }
        else {
          m.hand.R.on = m.hand.L.on = true;
          const side = new THREE.Vector3(1, 0, 0).applyQuaternion(this.q);
          m.hand.R.t.copy(this.eyepiece).addScaledVector(side, 0.1).y -= 0.12;
          m.hand.L.t.copy(this.eyepiece).addScaledVector(side, -0.1).y -= 0.12;
          m.look.copy(this.front); m.squintBase = 0.25;
          m.task = this.t < k.watchUntil ? 'watches for his rounds through the battery commander’s telescope' : 'studies the enemy line through the battery commander’s telescope';
        }
      } else {
        // field glasses: raised while his rounds are on their way or bursting, and now and then to search
        // the ground; lowered to give an order or to look along the line with the naked eye
        m.lean = 0.05;
        const searching = ((this.t + k.cycle) % 14) < 8;
        const up = !giving && (this.t < k.watchUntil || searching);
        g.visible = up && m.hand.R.w > 0.6;
        m.hand.R.pole = m.hand.L.pole = null;
        if (up) {
          m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.7;
          m.b.head.localToWorld(m.hand.R.t.set(0.058, 0.082, -0.19)); m.b.head.localToWorld(m.hand.L.t.set(-0.058, 0.082, -0.19));
          const hq = m.b.head.getWorldQuaternion(new THREE.Quaternion()), hx = new THREE.Vector3(1, 0, 0).applyQuaternion(hq), fw = new THREE.Vector3(0, 0.35, -1).applyQuaternion(hq).normalize();
          m.hand.R.dir = fw.clone(); m.hand.R.palm = hx.clone().negate(); m.hand.L.dir = fw.clone(); m.hand.L.palm = hx.clone();
          m.look.copy(this.front).add(new THREE.Vector3(Math.sin(this.t * 0.07 + k.cycle) * 120, 0, 0).applyQuaternion(this.q)); m.squintBase = 0.3;
          m.task = this.t < k.watchUntil ? 'watches for his rounds through his field glasses' : 'searches the enemy line with his field glasses';
        } else {
          m.hand.R.dir = m.hand.L.dir = m.hand.R.palm = m.hand.L.palm = null;
          m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.5; m.hand.R.pole = m.hand.L.pole = BEHIND;
          m.mesh.localToWorld(m.hand.R.t.set(0.03, 0.93, 0.155)); m.mesh.localToWorld(m.hand.L.t.set(-0.035, 0.95, 0.16));
          m.look.copy(giving ? sig.b.head.getWorldPosition(_hp) : this.front); m.squintBase = 0.15;
          m.task = giving ? 'gives his order to the signaller' : 'looks along the enemy line';
        }
      }
    });
    // the signaller: the receiver at his ear, writing down what passes
    sig.root.copy(this.sigAt); sig.lookSet = true;
    sig.hand.L.on = true; sig.hand.L.grip = 0.6; sig.b.head.localToWorld(sig.hand.L.t.set(-0.1, 0.08, 0.0));
    sig.hand.R.on = true; sig.hand.R.grip = 0.7;
    const writing = (this.spoke && this.t - this.spoke.t < 3) || (this.t % 11) < 3;
    sig.mesh.localToWorld(sig.hand.R.t.set(0.1 + (writing ? Math.sin(this.t * 7) * 0.02 : 0), 0.62, -0.32));
    sig.look.copy(writing ? sig.hand.R.t : this.majors[0].m.b.head.getWorldPosition(_hp));
    sig.task = writing ? 'passes the order down the line' : 'on the line to the guns';
    if (detail) for (const m of this.men) m.update(dt, t);
  }
}

// ---------------- the brigade commander, at brigade headquarters ----------------
// The lieutenant-colonel commanding the brigade worked from his headquarters behind the guns, at the map,
// on the telephone to his batteries and to the divisional artillery. When the whole brigade is turned on
// to one target, the order comes from him.
class BrigadeHQ {
  constructor(brigade, men) {
    this.t = 0; this.group = new THREE.Group();
    this.brigade = brigade;
    this.col = men[0]; this.sig = men[1]; this.men = men;
    men.forEach((m) => this.group.add(m.mesh));
    const at = (x, z) => { const p = new THREE.Vector3(x, 0, z).add(BRIGADE_HQ); p.y = H(p.x, p.z); return p; };
    this.c = BRIGADE_HQ.clone().setY(BRIGADE_HQ.y + 1);
    this.colAt = at(...HQ_LOCAL.col); this.sigAt = at(...HQ_LOCAL.sig);
    this.table = at(...HQ_LOCAL.table).setY(at(...HQ_LOCAL.table).y + 0.8);
    this.front = at(0, -2500); this.front.y += 20;
    const { col, sig } = this;
    col.root.copy(this.colAt); col.yaw = col.cur.yaw = Math.PI; col.cur.root = this.colAt.clone();
    sig.root.copy(this.sigAt); sig.kneel = 'L'; sig.hipsY = 0.53; sig.lean = 0.15; sig.yaw = sig.cur.yaw = 0; sig.cur.root = this.sigAt.clone();
    this.keys = {};
  }
  say(m, text, secs = 2) { this.spoke = { m, t: this.t }; if (this.crew && this.crew.onSayMan) this.crew.onSayMan(m, text, secs); }
  sayLater(m, text, secs, delay) { (this.queue = this.queue || []).push({ t: this.t + delay, m, text, secs }); }
  // every frame (cheap): has the brigade been turned on to one target together?
  watch(t) {
    const changed = [];
    for (const b of Object.keys(BATTERIES)) {
      const o = (this.brigade.of(b)[0] || {}).orders || {};
      if (this.keys[b] !== undefined && this.keys[b] !== o.target && o.target && o.target !== 'barrage') changed.push([b, o.target]);
      this.keys[b] = o.target;
    }
    if (changed.length >= 2 && changed.every(([, x]) => x === changed[0][1])) {
      const tgt = TARGETS.find((x) => x.id === changed[0][1]);
      if (tgt) {
        this.say(this.col, `The brigade will engage ${tgt.said || 'the ' + tgt.name.replace(/^(German|Turkish) /, '')}!`, 2.6);
        this.sayLater(this.sig, `To all batteries: target, ${tgt.said || tgt.name}!`, 2.4, 0.6);
        this.orderT = this.t;
        for (const [b] of changed) { const cp = this.crew.cpOf(b); if (cp) cp.viaBde = t; }
      }
    }
  }
  update(dt, t, detail) {
    this.t += dt;
    if (this.queue && this.queue.length) {
      for (const q of this.queue.filter((x) => x.t <= this.t)) this.say(q.m, q.text, q.secs);
      this.queue = this.queue.filter((x) => x.t > this.t);
    }
    const { col, sig } = this;
    const giving = this.spoke && this.spoke.m === col && this.t - this.spoke.t < 2;
    // the colonel at his map, his back to the dug-out: leaning on the table, now and then turning to look
    // towards the front
    col.root.copy(this.colAt); col.lookSet = true;
    const looking = !giving && ((this.t + 4) % 16) < 4;
    col.yaw = looking ? 0.3 : Math.PI;
    col.hand.R.pole = col.hand.L.pole = null;
    if (giving || looking) {
      col.hand.R.on = col.hand.L.on = true; col.hand.R.grip = col.hand.L.grip = 0.5; col.hand.R.pole = col.hand.L.pole = BEHIND;
      col.mesh.localToWorld(col.hand.R.t.set(0.03, 0.93, 0.155)); col.mesh.localToWorld(col.hand.L.t.set(-0.035, 0.95, 0.16));
      col.look.copy(giving ? sig.b.head.getWorldPosition(_hp) : this.front);
      col.task = giving ? 'gives the brigade its target' : 'looks towards the front';
    } else {
      col.hand.R.on = col.hand.L.on = true; col.hand.R.grip = 0.2; col.hand.L.grip = 0.4;
      const px = Math.sin(this.t * 0.3) * 0.15;
      col.hand.R.t.copy(this.table).add(new THREE.Vector3(-0.12 + px, 0.03, -0.05));
      col.hand.L.t.copy(this.table).add(new THREE.Vector3(0.35, 0.03, -0.28));
      col.look.copy(col.hand.R.t);
      col.task = 'studies the map';
    }
    // the signaller at the exchange: the receiver at his ear, plugging the lines through
    sig.root.copy(this.sigAt); sig.lookSet = true;
    sig.hand.L.on = true; sig.hand.L.grip = 0.6; sig.b.head.localToWorld(sig.hand.L.t.set(-0.1, 0.08, 0.0));
    sig.hand.R.on = true; sig.hand.R.grip = 0.5;
    const plug = Math.floor(this.t / 2.5) % 3;
    sig.mesh.localToWorld(sig.hand.R.t.set(-0.12 + plug * 0.12, 0.5, -0.5));
    sig.look.copy(sig.hand.R.t);
    sig.task = this.orderT !== undefined && this.t - this.orderT < 4 ? 'sends the order to all batteries' : 'at the exchange, on the lines to the batteries';
    if (detail) for (const m of this.men) m.update(dt, t);
  }
}

// What each man wears and looks like. In summer the men doing the heavy work stripped to their shirts;
// in the cold of April all are in tunics. Each man's distinctions are his own (ASSUMED, as is who wears
// which tunic): the sergeant's chevrons, gun badge and spurs (he rode); good-conduct chevrons for years
// of service (worn by men below sergeant); a wound stripe for a man back from hospital; the white
// lanyard; the older 1902 tunic with its pleats and rifle patches, or the plainer one of 1914.
// kneel: the knee each kneels on at his station (docs/uniform-notes.md).
export function KINDS(summer) {
  if (NATION.id === 'french') return KINDS_FR(summer);
  const kinds = {
    no1: { dress: 'tunic', hat: 'cap', chevrons: true, moustache: true, skin: 0.7, build: 0.7, hair: 0.2, bottle: true, spurs: true },
    no2: { dress: 'tunic', skin: 0.4, build: 0.4, hair: 0.6, stubble: true, tilt: -0.08, roll: 0.03, bandolier: true, kneel: 'R', simplified: true },
    no3: { dress: 'tunic', skin: 0.55, build: 0.5, moustache: true, hair: 0.3, tilt: 0.42, lanyard: true, gc: 1, kneel: 'L' },   // helmet pushed back, to get his eye to the sight
    no4: { dress: summer ? 'shirt' : 'tunic', skin: 0.8, build: 0.9, hair: 0.8, stubble: true, tilt: -0.14, roll: -0.04, lanyard: true, wound: 1 },
    no5: { dress: summer ? 'shirt' : 'tunic', skin: 0.3, build: 0.3, hair: 0.1, tilt: 0.1, roll: 0.05, simplified: true, kneel: 'R' },
    no6: { dress: summer ? 'shirt' : 'tunic', skin: 0.6, build: 0.6, moustache: true, hair: 0.5, stubble: true, tilt: -0.04, bottle: true, lanyard: true, gc: 1, kneel: 'L' },
  };
  kinds.off = { dress: 'tunic', hat: 'cap', officer: true, skin: 0.45, build: 0.45, hair: 0.4, moustache: true, spurs: true };
  kinds.tel = { dress: 'tunic', skin: 0.5, build: 0.4, hair: 0.7, tilt: 0.05, bandolier: true, kneel: 'L', wound: 1 };
  // the battery commanders (majors) at their posts, in steel helmets; the brigade commander (a
  // lieutenant-colonel) at headquarters, in his cap; and their signallers
  kinds.maj = { dress: 'tunic', officer: true, field: true, skin: 0.6, build: 0.55, hair: 0.25, moustache: true, spurs: true };
  kinds.maj2 = { dress: 'tunic', officer: true, field: true, skin: 0.35, build: 0.4, hair: 0.6, tilt: 0.06, spurs: true };
  kinds.col = { dress: 'tunic', hat: 'cap', officer: true, field: true, skin: 0.75, build: 0.8, hair: 0.05, moustache: true, spurs: true };
  kinds.sig = { dress: 'tunic', skin: 0.45, build: 0.45, hair: 0.35, tilt: -0.05, stubble: true, kneel: 'L', simplified: true, lanyard: true };
  for (const k of Object.values(kinds)) k.gas = summer && !MAP.dry ? 'hip' : 'chest';   // (Palestine is 1917: the box respirator)
  return kinds;
}

// The French detachment of a 75 in summer 1916 (docs/uniform-notes-french.md): the same keys as the British
// (no1 is the chef de pièce, and so on: FR_ROLE_NAMES). In the heat some work in the linen bourgeron or in
// shirt sleeves; the chef de pièce, a maréchal des logis, has his galons, leather leggings and spurs (the
// NCOs of a field battery were mounted); service chevrons on the left arm, wound chevrons on the right;
// the M2 gas mask in its tin on every man. Who wears what is ASSUMED.
function KINDS_FR(summer) {
  const kinds = {
    no1: { dress: 'tunic', chevrons: true, leggings: true, moustache: true, skin: 0.7, build: 0.7, hair: 0.2, bottle: true, spurs: true, gc: 2 },
    no2: { dress: 'tunic', skin: 0.4, build: 0.4, hair: 0.6, stubble: true, tilt: -0.08, roll: 0.03, kneel: 'R', gc: 1 },
    no3: { dress: 'tunic', skin: 0.55, build: 0.5, moustache: true, hair: 0.3, tilt: 0.3, gc: 2, wound: 1, kneel: 'L' },
    no4: { dress: summer ? 'bourgeron' : 'tunic', skin: 0.8, build: 0.9, hair: 0.8, stubble: true, tilt: -0.14, roll: -0.04, moustache: true },
    no5: { dress: summer ? 'shirt' : 'tunic', skin: 0.3, build: 0.3, hair: 0.1, tilt: 0.1, roll: 0.05, kneel: 'R' },
    no6: { dress: summer ? 'bourgeron' : 'tunic', skin: 0.6, build: 0.6, moustache: true, hair: 0.5, stubble: true, tilt: -0.04, bottle: true, kneel: 'L' },
  };
  kinds.off = { dress: 'tunic', officer: true, galons: 2, skin: 0.45, build: 0.45, hair: 0.4, moustache: true, spurs: true };
  kinds.tel = { dress: 'tunic', skin: 0.5, build: 0.4, hair: 0.7, tilt: 0.05, bandolier: true, kneel: 'L', wound: 1, gc: 1 };
  kinds.maj = { dress: 'tunic', officer: true, galons: 3, skin: 0.6, build: 0.55, hair: 0.25, moustache: true, spurs: true };
  kinds.maj2 = { dress: 'tunic', officer: true, galons: 3, skin: 0.35, build: 0.4, hair: 0.6, tilt: 0.06, spurs: true };
  kinds.col = { dress: 'tunic', officer: true, galons: 4, skin: 0.75, build: 0.8, hair: 0.05, moustache: true, spurs: true };
  kinds.sig = { dress: 'tunic', skin: 0.45, build: 0.45, hair: 0.35, tilt: -0.05, stubble: true, kneel: 'L', bandolier: true };
  for (const k of Object.values(kinds)) k.gas = 'tin';
  return kinds;
}

// ---------------- all of them ----------------
export function buildCrews(scene, brigade, opts = {}) {
  const mats = soldierMaterials();
  const kinds = KINDS(MAP.summer);
  const geos = Object.fromEntries([...ROLES, 'off', 'tel', ...(OPS.length ? ['maj', 'maj2', 'col', 'sig'] : [])].map((r) => [r, soldierGeometry(kinds[r])]));
  const group = new THREE.Group();
  scene.add(group);
  const dets = brigade.pieces.map((p, i) => {
    const men = ROLES.map((r, j) => new Man(geos[r], mats, 100 + i * 10 + j));
    const d = new Detachment(null, p, men);
    group.add(d.group);
    return d;
  });
  // soft contact shadows under each man, where the sun's shadow map does not reach (as under the guns)
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grd.addColorStop(0, 'rgba(0,0,0,0.5)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.22)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), dets.length * ROLES.length);
  blobs.frustumCulled = false;
  blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(blobs);
  const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bs = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const crew = {
    group, dets, blobs, visible: opts.visible !== false, hidden: new Set(), moved: false,
    of: (piece) => dets.find((d) => d.p === piece),
    setVisible(on) { crew.visible = on; group.visible = on; },
    // hide a whole detachment (the one at the gun you look through the sights of)
    hide(piece, on) { if (on) crew.hidden.add(piece); else crew.hidden.delete(piece); },
    // the gun fired: its detachment flinches
    fired(piece) { piece.firedAt = (piece.firedAt || 0) + 1; },
    update(dt, t, camera, focus) {
      crew.moved = false;
      if (!crew.visible) return;
      crew.frame = (crew.frame || 0) + 1;
      if (crew.hq) crew.hq.watch(t);
      for (const cp of [...(crew.cps || []), ...(crew.parties || [])]) {
        const dist = camera.position.distanceTo(cp.c);
        cp.group.visible = dist < 700;
        const every = dist < 120 ? 1 : dist < 350 ? 3 : 8;
        cp.acc = (cp.acc || 0) + dt;
        if ((crew.frame + 3) % every) continue;
        cp.update(cp.acc, t, cp.group.visible);
        cp.acc = 0;
      }
      for (const d of dets) {
        const dist = camera.position.distanceTo(d.p.site.position);
        const show = dist < 700 && !crew.hidden.has(d.p);
        d.group.visible = show;
        const di = dets.indexOf(d);
        if (!show) { if (d.blobOn !== false) { for (let j = 0; j < ROLES.length; j++) blobs.setMatrixAt(di * ROLES.length + j, ZERO); blobs.instanceMatrix.needsUpdate = true; d.blobOn = false; } continue; }
        // close by every frame; further off less often, where the small movements can't be seen
        const every = dist < 120 ? 1 : dist < 350 ? 3 : 8;
        d.acc = (d.acc || 0) + dt;
        if ((crew.frame + d.p.n) % every) continue;
        d.update(d.acc, t, true);
        d.acc = 0;
        // a man the camera is right up against (or inside) is not drawn
        if (dist < 8) for (const m of d.men) m.mesh.visible = m.b.head.getWorldPosition(_hp).distanceTo(camera.position) > 0.32 && m.mesh.position.distanceTo(camera.position) > 0.25;
        else if (d.near) for (const m of d.men) m.mesh.visible = true;
        d.near = dist < 8;
        // contact shadows only beyond the shadow map round the focus
        const inMap = focus && Math.hypot(d.p.x - focus.x, d.p.z - focus.z) < 9;
        d.men.forEach((m, j) => {
          const r = m.cur.root;
          blobs.setMatrixAt(di * ROLES.length + j, inMap ? ZERO : _bm.compose(_bs.set(r.x, r.y + 0.01, r.z), _bq.setFromAxisAngle(Y, m.cur.yaw), _bs.clone().set(m.kneel ? 0.9 : 0.7, 1, m.kneel ? 1.1 : 0.7)));
        });
        blobs.instanceMatrix.needsUpdate = true; d.blobOn = true;
        if (focus && Math.hypot(d.p.x - focus.x, d.p.z - focus.z) < 18) crew.moved = true;
      }
    },
  };
  // a command post for each battery that has one (every battery, where there are observation posts)
  const cps = OPS.length ? Object.keys(BATTERIES).map((b, i) => {
    const cp = new CommandPost(b, brigade.of(b), [new Man(geos.off, mats, 900 + i * 2), new Man(geos.tel, mats, 901 + i * 2)]);
    cp.crew = crew; group.add(cp.group);
    return cp;
  }) : [];
  crew.cps = cps;
  crew.cpOf = (b) => cps.find((c) => c.b === b);
  // the battery commanders at their posts (each at the first post, not the front-line trench, that
  // serves his battery), and the brigade commander at his headquarters
  crew.parties = [];
  if (OPS.length) {
    let seed = 950;
    const posts = OPS.filter((o) => o.kind !== 'trench');
    for (const op of posts) {
      const mine = op.serves.filter((b) => posts.find((o) => o.serves.includes(b)) === op);
      if (!mine.length) continue;
      const men = mine.map((_, i) => new Man(geos[i ? 'maj2' : 'maj'], mats, seed++));
      const party = new OPParty(op, mine, brigade, men, new Man(geos.sig, mats, seed++));
      party.crew = crew; group.add(party.group); crew.parties.push(party);
    }
    const hq = new BrigadeHQ(brigade, [new Man(geos.col, mats, 990), new Man(geos.sig, mats, 991)]);
    hq.crew = crew; group.add(hq.group); crew.parties.push(hq); crew.hq = hq;
  }
  // every man away from the guns, with what he is called, for the labels (main.js)
  crew.farMen = crew.parties.flatMap((p) => (p.majors ? [...p.majors.map((k) => [k.m, FAR_NAMES.maj(k.b)]), [p.sig, FAR_NAMES.sig]] : [[p.col, FAR_NAMES.col], [p.sig, FAR_NAMES.hqsig]]));
  for (const d of dets) { d.crew = crew; d.cp = crew.cpOf(d.p.battery); }
  crew.setVisible(crew.visible);
  return crew;
}


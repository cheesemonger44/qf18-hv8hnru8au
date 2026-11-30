// The service of the 6-inch 26-cwt howitzer, round by round, after the General Staff's "Gun Drill for the
// 6-inch B.L. 26-cwt Howitzer, Mark I, Carriage Mark I" (May 1920), Chapter II §§16–18 (see
// docs/heavy-artillery-notes.md). This drives the howitzer (elevation, breech), the things handled (the
// shell, the cartridge, the loading tray, the rammer, the lanyard) and says who is doing what; the men
// themselves are posed from it in crew6.js, and it runs the same whether they are drawn or not.
//
// One round, from the shot (seconds; the drill gives the order of things, not their times, so the times
// are ASSUMED, chosen so a round takes about 25 s, within the 2 rounds a minute quoted as the maximum):
//   0     the shot. The howitzer recoils and the recuperator runs it back.
//   0.5   No. 9 issues a shell to No. 7 (or 8, turn about), who carries it to the gun and places it on the
//         loading tray, lying on the trail: across the tray, then turned fuze to the front till it drops in.
//   2.3   No. 2 lifts the quick-loading lever and, his hands on the cradle slide, lets the breech come up
//         to the loading position (7½°); he opens the breech, ejects the tube and wipes the vent.
//   7.0   No. 5 uncaps the fuze. Nos. 4 and 5 lift the tray onto the cradle slides behind the breech;
//         No. 5 pushes the shell into the chamber with his palm till its base is flush with the breech face,
//         picks up the rammer and puts its head to the shell; Nos. 4 and 5 take post on the rammer facing
//         the rear; Nos. 2 and 3 steady the breech carrier and the tray. No. 1: "Home!"; Nos. 4 and 5 ram
//         home. No. 5 puts the rammer back; Nos. 4 and 5 put the tray back on the trail.
//   10.2  No. 10 issues a cartridge to No. 6, who shows it to No. 1, charge number up, places it in the
//         chamber and reports "In".
//   18    No. 2 closes the breech, lowers it by the cradle slide to the firing position, puts a tube in
//         the vent and closes the lock. No. 3 lays for line, No. 1 for elevation.
//   24.9  ready. At the order, No. 1: "No. … Ready!"; No. 2 hooks on the lanyard and steps clear of the
//         wheel; Nos. 3, 4 and 5 step clear, facing the front. No. 1 glances at the breech: "Fire!"
import * as THREE from 'three';
import { buildShell6, buildCartridge6 } from './how6.js';

const IN = 0.0254;
// Where the round lies when loaded, behind the breech face (inches): the breech screw is about 6 in long and
// its obturator pad and mushroom head stand about 1¾ in proud of it (how6.js), so the chamber (11.53 in,
// handbook p. 5) runs forward from there; the cartridge (11.25 in) fills it, and the shell is rammed home
// ahead of it, its driving band in the origin of the rifling: about 19 in in.
const CART_BASE = 7.75, SHELL_SEAT = 19;
export const LOAD_ANGLE = 7.5;
// the windows of the round, from the shot
export const T = {
  recoil: [0, 2.3],
  issue: [0.5, 2.5], carry: [2.5, 5.6], place: [5.6, 7.0],
  ql: [2.3, 3.9], open: [3.9, 4.9], tube: [4.9, 6.9],
  uncap: [7.0, 8.2], lift: [8.2, 10.2], push: [10.2, 11.6], rammerUp: [11.6, 13.6], home: [13.6, 14.4], rBack: [14.4, 15.6], tBack: [15.4, 16.8],
  cIssue: [10.2, 11.7], cCarry: [11.7, 14.0], cShow: [14.0, 15.4], cLoad: [16.8, 18.2],
  close: [18.3, 19.3], toFire: [19.3, 20.9], lock: [20.9, 21.9], lay: [21.9, 24.9],
  done: 24.9,
};
export const ORDER = { ready: 0, fire: 1.6, shot: 1.9 };   // from No. 1's "Ready" to the shot
const put = (mesh, p) => { mesh.position.copy(p); return mesh; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const win = (w, t) => ss(w[0], w[1], t);            // 0 before the window, 1 after, smooth between
export const inWin = (w, t) => t >= w[0] && t < w[1];

// The loading tray: a steel trough on a frame with two tubular bearers, its front shaped to enter the
// breech (handbook, p. 60). Its size is ASSUMED (not given): a trough for the 24-in shell with its fuze.
function buildTray(m) {
  const g = new THREE.Group();
  const L = 28 * IN;
  // trough: a half-pipe, open on top, its axis along z (front at z = 0, back at z = L)
  const trough = new THREE.Mesh(new THREE.CylinderGeometry(3.3 * IN, 3.3 * IN, L, 20, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 0, L / 2), m.paintDS || m.paint);
  g.add(trough);
  // the frame under it, its feet resting on the cradle's side plates
  for (const z of [3 * IN, L - 3 * IN]) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(15.5 * IN, 2.2 * IN, 1.4 * IN), m.darkSteel), new THREE.Vector3(0, -4.0 * IN, z)));
  }
  // the bearers: tubes across under the frame, with marline grips at each end (one man each side). Their
  // length is ASSUMED (41 in), long enough to be carried by men standing outside the trail's sides.
  for (const z of [6 * IN, L - 6 * IN]) {
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.6 * IN, 0.6 * IN, 41 * IN, 10).rotateZ(Math.PI / 2), m.steel), new THREE.Vector3(0, -4.4 * IN, z)));
    for (const s of [-1, 1]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.8 * IN, 0.8 * IN, 5 * IN, 10).rotateZ(Math.PI / 2), m.canvas), new THREE.Vector3(s * 18 * IN, -4.4 * IN, z)));
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData.grips = { L: [new THREE.Vector3(-18 * IN, -4.4 * IN, 6 * IN), new THREE.Vector3(-18 * IN, -4.4 * IN, L - 6 * IN)], R: [new THREE.Vector3(18 * IN, -4.4 * IN, 6 * IN), new THREE.Vector3(18 * IN, -4.4 * IN, L - 6 * IN)] };
  g.userData.len = L;
  return g;
}
// The rammer: an elm head on an ash stave, with a white band painted on the stave to show when the shell
// is home (handbook, p. 59). Its length is ASSUMED: 5 ft 3 in, so that Nos. 4 and 5, standing either side of
// it just in front of the trail's top plate (the drill: one foot inside the trail arm, the other against
// the rear pump bracket), facing the rear, have its butt in front of them to pull on.
export const RAMMER_LEN = 63 * IN;
function buildRammer(m) {
  const g = new THREE.Group();
  // head at z = 0, the stave running back along +z
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(2.9 * IN, 2.9 * IN, 5 * IN, 20).rotateX(Math.PI / 2), m.wheel), new THREE.Vector3(0, 0, 2.5 * IN)));
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.85 * IN, 0.85 * IN, RAMMER_LEN - 5 * IN, 10).rotateX(Math.PI / 2), m.wheel), new THREE.Vector3(0, 0, (RAMMER_LEN + 5 * IN) / 2)));
  const white = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.8 });
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.88 * IN, 0.88 * IN, 2 * IN, 10).rotateX(Math.PI / 2), white), new THREE.Vector3(0, 0, 18 * IN)));
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// one howitzer's drill
export class Drill6 {
  constructor(piece, m, scene, heavies) {
    this.p = piece; this.g = piece.gun; this.H = heavies;
    // At the start, as every gun in the demonstration starts: unloaded and the breech open, the howitzer laid
    // at its firing elevation (following the range as it is changed) and the detachment at its posts. The
    // drill's clock stands just before the shell is issued; an order to fire starts the loading: No. 2 drops
    // the howitzer to the loading position with the quick-loading gear, and the round goes when it is ready.
    this.cycle = 0.4;            // seconds since the last shot (≥ T.done: loaded, laid and ready)
    this.waiting = true;         // (unloaded, waiting for an order)
    this.fresh = true;           // (the first loading: the breech already open, the howitzer already down)
    this.order = null;           // seconds since No. 1's "Ready", while a round is ordered
    this.round = 0;              // rounds fired (the shell carriers take turns)
    this.qeTarget = piece.gun.qeDeg;
    this.group = new THREE.Group(); scene.add(this.group);
    this.shell = buildShell6(m); this.cart = buildCartridge6(m); this.tray = buildTray(m); this.rammer = buildRammer(m);
    for (const o of [this.shell, this.cart]) o.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    this.group.add(this.shell, this.cart, this.tray, this.rammer);
    // The firing lanyard, No. 33 (for the P.H. lock and "V" slide box, which the 1920 drill uses): a
    // flexible steel wire rope 6 ft long with a spliced eye, a steel wedge fork with two prongs that No. 2
    // passes over the striker's cap at "Ready", and a T-bar toggle he holds in his right hand, the middle of
    // the rope in his left (handbook p. 58 and Plate V; drill pp. 10–11). (The older No. 35, for the
    // Martini-Metford lock, was a 57-in hemp rope with a firing peg; which lock was commoner in 1916 is not known.)
    this.ropeMat = new THREE.MeshStandardMaterial({ color: 0x8c8f92, roughness: 0.55, metalness: 0.6 });
    this.lanyard = new THREE.Mesh(new THREE.BufferGeometry(), this.ropeMat);
    this.lanyard.frustumCulled = false; this.lanyard.visible = false; this.lanyard.castShadow = true;
    this.toggle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 10).rotateZ(Math.PI / 2), m.wheel);
    this.wedge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 0.012), m.steel);
    this.toggle.visible = this.wedge.visible = false;
    this.group.add(this.lanyard, this.toggle, this.wedge);
    this.lanyardHand = new THREE.Vector3();
    this.taut = 0;                // 0 slack … 1 snatched straight
    this.manualOpen = false;      // the breech opened by hand (between rounds)
    this.sfx = () => {};          // (sounds: set by heavies.js)
    this.said = new Set(['s:spade0.06', 's:breechOpen' + T.open[0]]);
    this.say = () => {};
  }
  get ready() { return this.cycle >= T.done && this.order === null; }
  get t() { return this.cycle; }
  // a point in the howitzer's ground frame (x right, −z to the front) in the world
  W(x, y, z, out = new THREE.Vector3()) { return this.g.root.localToWorld(out.set(x, y, z)); }
  // the tray lying on the trail's top plate, its front to the front, and the same on the cradle slides
  trayOnTrail(pos, q) {
    const g = this.g, z0 = 80, z1 = 108;   // (inches: from just behind the trail's opening)
    const y0 = g.trailTop(z0) + 4.6, y1 = g.trailTop(z1) + 4.6;
    pos.set(0, y0 * IN, z0 * IN); g.root.localToWorld(pos);
    const slope = Math.atan2((y0 - y1), (z1 - z0));
    q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), slope).premultiply(g.root.getWorldQuaternion(new THREE.Quaternion()));
  }
  trayOnCradle(pos, q) {
    // its trough's axis on the bore's axis, its front at the breech face
    this.g.borePoint(0.0, pos); this.g.boreQuat(q);
  }
  // Each frame: the drill's clock, what the howitzer and the things handled are doing, and the words.
  update(dt) {
    const g = this.g, p = this.p, H6 = this.H;
    // the order to fire: "Ready", then "Fire" and the shot
    if (this.order !== null) {
      const o0 = this.order; this.order += dt;
      if (o0 < ORDER.ready + 1e-6) this.say('no1', `No. ${p.no}: Ready!`);
      if (o0 < ORDER.fire && this.order >= ORDER.fire) this.say('no1', 'Fire!');
      if (o0 < ORDER.shot && this.order >= ORDER.shot) {
        this.order = null; this.cycle = 0; this.round++; this.said.clear();
        H6.fireOne(p);
        this.took = false; this.carryPose = null; this.cartPose = null; this.cartFrom = null;
      }
    } else if (this.waiting) {
      if (p.wantFire) this.waiting = false;   // (load: the order stays, and it fires when it is ready)
    } else if (this.ready && p.wantFire && this.holdAt == null) {
      // (if the breech has been opened by hand, it is shut first)
      if (this.manualOpen) { this.manualOpen = false; this.sfx('breechClose'); }
      if (g.breechT < 0.01) { p.wantFire = false; this.order = 0; }
    }
    else if (this.cycle < T.done) {
      // (the tutorial may hold the work at a point, to show it: this.holdAt, a time in the cycle)
      const to = this.holdAt != null && this.cycle < this.holdAt ? Math.min(this.cycle + dt, this.holdAt) : this.holdAt != null ? this.cycle : this.cycle + dt;
      this.cycle = to; if (this.cycle >= T.done) this.fresh = false;
    }
    const t = this.cycle;
    // the shell for the next round comes off the stack beside the trail as No. 9 lifts it
    if (t >= T.issue[0] && t < T.done && !this.took) {
      this.took = true; this.stackFrom = p.takeShell ? p.takeShell() : null;
      this.loadedKind = p.bat && p.bat.ammo === 'gas' ? 'gas' : 'he';   // (the nature ordered: this round's, whatever is ordered later)
      this.shell.userData.setKind(this.loadedKind);
    }
    const say = (key, role, text, at) => { if (t >= at && !this.said.has(key)) { this.said.add(key); this.say(role, text); } };
    const sound = (key, at) => { if (t >= at && !this.said.has('s:' + key + at)) { this.said.add('s:' + key + at); this.sfx(key); } };
    if (t < T.done) {
      say('load', 'no1', 'Load!', T.ql[0]);
      say('home', 'no1', 'Home!', T.home[0]);
      say('in', 'no6', 'In!', T.cLoad[1]);
      // the sounds of the work (src/audio.js, heavy())
      sound('spade', 0.06);
      sound('shellLift', T.issue[0] + 0.3);
      sound('qlDown', T.ql[0]);              // (to the loading position)
      sound('breechOpen', T.open[0]);
      sound('shellTray', T.place[1] - 0.5);
      sound('trayOnCradle', T.lift[1] - 0.15);
      sound('push', T.push[0]);
      sound('ram', T.home[0] + 0.35);
      sound('trayBack', T.tBack[1] - 0.1);
      sound('cartIn', T.cLoad[0] + 0.7);
      sound('breechClose', T.close[0]);
      sound('qlUp', T.toFire[0]);            // (back to the laid elevation)
      sound('lock', T.lock[0] + 0.3);
    }
    // the howitzer: elevation (the quick-loading gear takes it to 7½° to load and back), breech
    const qe = this.qeTarget;
    let e;
    if (t < T.ql[0] || t >= T.done) e = null;
    else if (t < T.toFire[0]) e = qe + (LOAD_ANGLE - qe) * win(T.ql, t);
    else e = LOAD_ANGLE + (qe - LOAD_ANGLE) * win(T.toFire, t);
    if (e === null) {
      // laid: the elevation follows the orders, the layers turning their handwheels (about 1° a second)
      const d = qe - g.qeDeg;
      e = Math.abs(d) < 1e-3 ? qe : g.qeDeg + Math.sign(d) * Math.min(Math.abs(d), dt * 1.2);
    }
    this.laying = Math.abs(e - g.qeDeg) > 1e-4 && (t >= T.done || t < T.ql[0]);
    // (the elevating arc, and the sights with it, stay at the laid elevation while the quick-loading gear
    // takes the cradle to the loading position and back)
    const arc = (t >= T.ql[0] && t < T.toFire[1]) ? qe : e;
    if (Math.abs(e - g.qeDeg) > 1e-5 || Math.abs(arc - (g.arcDeg ?? e)) > 1e-5) { g.arcDeg = arc; g.setElev(e); H6.moved(p); }
    let b = t >= T.done ? null : t < T.close[0] ? (this.fresh ? 1 : win(T.open, t)) : 1 - win(T.close, t);
    if (b === null) {
      // between rounds: open or shut by hand, about a second either way
      const want = this.manualOpen ? 1 : 0;
      b = g.breechT + Math.sign(want - g.breechT) * Math.min(Math.abs(want - g.breechT), dt * 1.0);
    }
    if (Math.abs(b - g.breechT) > 1e-4) { g.setBreech(b); H6.moved(p); }
    this.placeThings(t, dt);
  }
  // where the shell, cartridge, tray, rammer and lanyard are at this moment
  placeThings(t) {
    const g = this.g, P = new THREE.Vector3(), Q = new THREE.Quaternion(), P2 = new THREE.Vector3(), Q2 = new THREE.Quaternion();
    g.root.updateMatrixWorld(true);
    const cyc = t < T.done;
    // ---- the tray ----
    this.trayOnTrail(P, Q);
    if (cyc && t >= T.lift[0] && t < T.tBack[1]) {
      this.trayOnCradle(P2, Q2);
      const k = t < T.tBack[0] ? win(T.lift, t) : 1 - win(T.tBack, t);
      const lift = Math.sin(Math.PI * k) * 0.22;     // carried up and over, not slid along the trail
      P.lerp(P2, k).y += lift; Q.slerp(Q2, k);
    }
    this.tray.position.copy(P); this.tray.quaternion.copy(Q);
    this.tray.updateMatrixWorld(true);
    // ---- the shell ----
    // in the trough its base is 26 in behind the tray's front (its nose 2 in behind it); pushed in till
    // its base is flush with the breech face; rammed home 12 in further (ASSUMED: from the chamber's
    // length, 11.53 in, the cartridge filling it behind the shell)
    const sh = this.shell;
    // (once rammed it stays in the bore, seated, until it is fired: it can be seen down the bore from the
    // muzzle, and in the cutaway)
    sh.visible = !cyc || t >= T.issue[0];
    if (!cyc) { g.borePoint(-SHELL_SEAT * IN, sh.position); g.boreQuat(sh.quaternion); }
    else if (sh.visible) {
      if (t < T.place[1]) {
        // carried (crew6.js sets carryPose while he has it); into the tray at the end
        const inTray = this.trayPoint(26 * IN, P2, Q2);
        if (!this.carryPose && t < T.carry[0] && this.stackFrom) {
          // (before the men have it: standing in the stack where No. 9 takes it from)
          sh.position.copy(this.stackFrom).y += 0.005; sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
        } else if (this.carryPose && t < T.place[0]) { sh.position.copy(this.carryPose.p); sh.quaternion.copy(this.carryPose.q); }
        else if (this.carryPose) {
          const k = win(T.place, t);
          sh.position.copy(this.carryPose.p).lerp(inTray.p, k); sh.quaternion.copy(this.carryPose.q).slerp(inTray.q, k);
        } else { sh.position.copy(inTray.p); sh.quaternion.copy(inTray.q); }
      } else if (t < T.push[0]) { const a = this.trayPoint(26 * IN); sh.position.copy(a.p); sh.quaternion.copy(a.q); }
      else {
        const d = t < T.home[0] ? 26 * IN * (1 - win(T.push, t)) : -SHELL_SEAT * IN * win([T.home[0] + 0.3, T.home[1]], t);
        g.borePoint(d, sh.position); g.boreQuat(sh.quaternion);
      }
    }
    // ---- the cartridge ----
    const c = this.cart;
    c.visible = !cyc || t >= T.cIssue[0];
    if (!cyc) { g.borePoint(-CART_BASE * IN, c.position); g.boreQuat(c.quaternion); }   // (in the chamber, behind the shell)
    else if (c.visible) {
      if (t < T.cLoad[0] && !this.cartPose) {
        // (in its box, before No. 10 takes it out)
        this.W(-1.95, 0.25, 2.45, c.position); c.quaternion.copy(this.g.root.getWorldQuaternion(new THREE.Quaternion()));
      } else if (t < T.cLoad[0] && this.cartPose) { c.position.copy(this.cartPose.p); c.quaternion.copy(this.cartPose.q); this.cartFrom = { p: this.cartPose.p.clone(), q: this.cartPose.q.clone() }; }
      else if (t >= T.cLoad[0]) {
        // No. 6 brings it into line behind the open breech, then slides it in along the bore till it lies
        // against the shell's base, the igniter towards the vent and just clear of the mushroom head
        // (drill, p. 16): its base against the mushroom head, its front against the shell (see CART_BASE).
        const LEN = 11.25 * IN, mid = T.cLoad[0] + (T.cLoad[1] - T.cLoad[0]) * 0.45;
        g.boreQuat(Q2);
        if (t < mid) {
          const k = win([T.cLoad[0], mid], t);
          const from = this.cartFrom ? this.cartFrom.p : g.borePoint(LEN + 0.5);
          g.borePoint(LEN + 0.3, P2);
          c.position.copy(from).lerp(P2, k);
          c.quaternion.copy(this.cartFrom ? this.cartFrom.q : Q2).slerp(Q2, k);
        } else {
          const k = win([mid, T.cLoad[1]], t);
          g.borePoint(LEN + 0.3 + (-CART_BASE * IN - LEN - 0.3) * k, P2);
          c.position.copy(P2); c.quaternion.copy(Q2);
        }
      }
    }
    // ---- the rammer ----
    const r = this.rammer;
    const onGround = () => { this.W(-1.15, 0.05, 0.9, P); r.position.copy(P); r.quaternion.copy(g.root.getWorldQuaternion(Q)); };
    if (!cyc || t < T.rammerUp[0] || t >= T.rBack[1]) onGround();
    else {
      // head to the shell's base and the stave along the bore, then home with the shell, then back
      g.borePoint(t < T.home[0] ? 0 : -SHELL_SEAT * IN * win([T.home[0] + 0.3, T.home[1]], t), P2); g.boreQuat(Q2);
      const P0 = this.W(-1.15, 0.05, 0.9), Q0 = g.root.getWorldQuaternion(new THREE.Quaternion());
      const k = t < T.rBack[0] ? win([T.rammerUp[0], T.rammerUp[0] + 1.4], t) : 1 - win(T.rBack, t);
      r.position.copy(P0).lerp(P2, k); r.position.y += Math.sin(Math.PI * k) * 0.25;
      r.quaternion.copy(Q0).slerp(Q2, k);
    }
    // ---- the lanyard: hooked on at "Ready" until just after the shot ----
    const on = this.order !== null || (cyc && t < 0.8 && !this.waiting && !this.fresh);
    this.lanyard.visible = this.toggle.visible = this.wedge.visible = on && this.lanyardHand.lengthSq() > 0;
    if (this.lanyard.visible) {
      const a = g.anchors.lock.getWorldPosition(P), h = this.lanyardHand;
      // slack while No. 2 waits; straight as he jerks it (and for a moment after)
      const pull = this.order !== null && this.order > ORDER.shot - 0.2 || (cyc && t < 0.25);
      this.taut += ((pull ? 1 : 0) - this.taut) * Math.min(1, (pull ? 30 : 4) * 0.016);
      const len = a.distanceTo(h), sag = (1 - this.taut) * Math.min(0.18, 0.04 + len * 0.06);   // (wire rope: it hangs stiffly)
      const pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(a.clone().lerp(h, u).add(new THREE.Vector3(0, -Math.sin(Math.PI * u) * sag, 0))); }
      this.lanyard.geometry.dispose();
      this.lanyard.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.003, 5, false);
      this.toggle.position.copy(h); this.toggle.quaternion.copy(g.root.getWorldQuaternion(Q));
      this.wedge.position.copy(a); this.wedge.quaternion.copy(Q);
    }
  }
  // a point along the tray's trough: d metres behind its front, on its axis, and the way it points
  trayPoint(d, p = new THREE.Vector3(), q = new THREE.Quaternion()) {
    this.tray.updateMatrixWorld(true);
    p.set(0, 0, d).applyMatrix4(this.tray.matrixWorld);
    this.tray.getWorldQuaternion(q);
    return { p, q };
  }
}

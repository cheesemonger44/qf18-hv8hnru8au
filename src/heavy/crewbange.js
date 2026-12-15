// The detachment of a 155 L de Bange: a chef de pièce and nine servants, served as the 60-pounder's
// detachment is (src/heavy/crew60.js: the same keys, no1 to no10), with what this gun asks of them besides.
// The regulation drill for it (the Règlement provisoire de manœuvre … du matériel de 155 L, May 1916) has
// not been found: the numbers, the duties and the posts are ASSUMED, by the 60-pounder's and by what the
// gun needs (docs/bange155-notes.md).
//
//   Chef de pièce (no1)  commands, from the left of the piece; uncaps the fuze
//   Servant 1 (no2)      the breech screw, the friction tube and the tire-feu; fires; at the right wheel
//   Pointeur (no3)       lays with the hausse, from the step on the right cheek; at the right wheel
//   Servant 2 (no4)      the elevating handwheel; loads and rams, standing on the trail behind the breech;
//                        guides the trail's end with a handspike as the piece runs up
//   Servants 3 and 5 (no5, no7)  bring the shell between them, one the rammer; one at the left wheel; heave
//                        the trail across with handspikes for the relaying
//   Servant 4 (no6)      brings the charge;  Servant 6 (no8) issues the charges
//   Servants 7 and 8 (no9, no10) fuze and issue the shell; Servant 8 at the left wheel
//
// The piece has no recoil mechanism: it runs back up its ramps and is run down them again into battery,
// two men at each wheel; it comes back a little out of line, and the trail is heaved across with handspikes
// before the pointeur lays again.
import * as THREE from 'three';
import { B155 } from './bange155.js';
import { placeBetween } from '../gun.js';
import { BEHIND } from '../crew.js';
import { sstep } from '../util.js';
import { win, inWin } from './drill6.js';

export const NAMES155 = {
  no1: ['Chef de pièce', 'commands the piece; uncaps the fuze'],
  no2: ['Servant 1', 'the breech, the friction tube and the tire-feu; fires; runs the piece up at the right wheel'],
  no3: ['Pointeur', 'lays with the hausse, from the step on the right cheek; at the right wheel'],
  no4: ['Servant 2', 'the elevating handwheel; loads and rams from the trail; guides the trail as the piece runs up'],
  no5: ['Servant 3', 'brings the shell with Servant 5, or the rammer; heaves the trail across'],
  no6: ['Servant 4', 'brings the charge'],
  no7: ['Servant 5', 'brings the shell with Servant 3, or the rammer; heaves the trail across'],
  no8: ['Servant 6', 'issues the charges'],
  no9: ['Servant 7', 'fuzes and issues the shell'],
  no10: ['Servant 8', 'fuzes the shell; runs the piece up at the left wheel'],
};

const half = B155.track / 2, A = B155.axleY, TZ = B155.trailZ;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// in the gun's frame, at its place in battery (x right, −z to the front, the axle at z = 0, the breech face
// 1.23 m behind it, the ramps behind the wheels from 0.35 to 1.95 m; the shell at the left rear, the charges
// at the right rear): where each man waits (x, z, facing x, z)
const POSTS = {
  no1: [-1.75, 1.15, 0.2, 1.0], no2: [1.1, 1.5, 0.2, 1.2], no3: [1.45, 1.05, 0.4, 0.2], no4: [0.95, 2.35, 0.2, 1.3],
  no5: [-1.55, 3.2, -2.3, 2.5], no7: [-2.6, 3.35, -2.3, 2.5], no9: [-2.95, 2.55, -2.3, 2.5], no10: [-2.4, 1.95, -2.3, 2.5],
  no6: [1.3, 3.2, 1.88, 2.75], no8: [2.4, 3.4, 1.88, 2.75],
};

export const CREW155 = {
  posts: POSTS, box: V(1.88, 0, 2.75),
  // the loader stands in the trail on its transom, 0.81 m up, the breech at his chest
  dz: 0.2, board: 0.81,
  // between the cheeks he stands on the trail's top (its flanges and transoms); the pointeur on the iron step
  // outside the right cheek (src/heavy/bange155.js: 0.62 m up, 1.5 m behind the axle); elsewhere the ground
  boardAt: (x, z) => Math.abs(x) < 0.4 && z > 0.9 && z < TZ - 0.15 ? Math.min(1.0, 1.36 - (z - 0.65) * 0.4085)
    : Math.abs(x - 0.47) < 0.2 && Math.abs(z - 1.5) < 0.2 ? 0.645 : 0,
  duties(D, c, cyc, T) {
    const R = D.R, g = D.g, d = D.d, sl = D.p.slide || 0, onGun = (x, y, z) => g.root.localToWorld(V(x, y, z));
    const look = (m, w) => { m.look.copy(w); m.lookSet = true; };
    for (const m of D.men) if (m.task) m.task = m.task.replace(/No\. \d+/g, (k) => CREW155.names[k] || k).replace(/cartridge/g, 'charge')
      .replace('close to the breech, on the left', 'by the right wheel').replace('in rear of the pointeur', 'behind the breech, on the right of the trail');
    // the two handspikes (leviers de manœuvre: 1.8 m of ash, ASSUMED), on the ground either side of the trail when
    // nobody has them (src/gun.js placeBetween: the staff along a to b)
    if (!D.spikes) {
      const wood = d.rammer.children[1].material, geo = new THREE.CylinderGeometry(0.022, 0.03, 1.8, 10).rotateX(Math.PI / 2);
      D.spikes = [-1, 1].map(() => { const o = new THREE.Mesh(geo, wood); o.castShadow = true; D.group.add(o); return o; });
    }
    const spike = (i, a, b) => placeBetween(D.spikes[i], a, a.clone().add(b.clone().sub(a).setLength(1.8)));
    // a man on a handspike: its foot against the trail's end at one side (s), the staff rising out and back to
    // his hands; he stands at its end, heaving
    const lever = (i, m, tip, dir, pump) => {
      dir.normalize(); const at = (k) => onGun(...tip.clone().addScaledVector(dir, k).toArray()), h = tip.clone().addScaledVector(dir, 1.6), out = V(dir.x, 0, dir.z).normalize();
      spike(i, onGun(tip.x, tip.y, tip.z), at(1.8));
      D.stand(m, h.x + out.x * 0.38, h.z + out.z * 0.38 + sl, tip.x, tip.z + sl); m.lean = 0.4; m.hipsY = 0.84 + pump * 0.04;
      D.hands(m, at(1.62 - pump * 0.04), at(1.3 - pump * 0.04), 0.95); look(m, onGun(tip.x, 0.2, tip.z));
    };
    const rest = [true, true];
    // standing clear for the shot, each on his own side: the pointeur and Servant 2 on the right, so that nobody
    // climbs over the trail (the 60-pounder's places for them are on its left)
    for (const [m, x, z] of [[R.no3, 1.3, 2.0], [R.no4, 1.05, 2.8]]) if (m.task === 'stands clear') { D.stand(m, x, z, x, -2); look(m, onGun(0, 2, -80)); }
    // the chef de pièce uncaps the fuze from beside the left cheek, the shell up in Servant 2's arms on the trail
    if (cyc && inWin(T.uncap, c)) {
      const m = R.no1, nose = d.shell.localToWorld(V(0, 0, -0.5)), nl = D.L(nose);
      D.stand(m, -0.62, nl.z + 0.2, nl.x, nl.z); m.lean = 0.15;
      D.hands(m, nose, nose.clone().add(V(0, -0.03, 0.08)), 0.75); look(m, nose);
    }
    // the chef de pièce stands out on the left, forward of the shell-bearers' way up the trail, where he sees the
    // breech, the pointeur and the men at the shell (the 60-pounder's post for No. 1 is in their way here)
    if (/superintends|waits for the order|watches the round/.test(R.no1.task)) {
      const m = R.no1, task = R.no1.task, lk = m.look.clone();
      D.stand(m, ...POSTS.no1);
      m.hand.R.on = m.hand.L.on = true; m.hand.R.grip = m.hand.L.grip = 0.5; m.hand.R.pole = m.hand.L.pole = BEHIND;
      m.mesh.localToWorld(m.hand.R.t.set(0.03, 0.93, 0.155)); m.mesh.localToWorld(m.hand.L.t.set(-0.035, 0.95, 0.16));
      m.task = task; m.look.copy(lk);
    }
    const carrierR = d.round % 2 === 1 ? 'no7' : 'no5', otherR = carrierR === 'no5' ? 'no7' : 'no5', carrier = R[carrierR], other = R[otherR];
    if (cyc) {
      // the run-up: it rolls back down its ramps, two men at each wheel, at the spokes and at the tyre: on the
      // right Servant 1 and the pointeur, on the left the shell-bearer not carrying this round (until he is wanted
      // at the shell) and Servant 8 from the fuzes; Servant 2 guides the trail's end with a handspike from behind
      // (ASSUMED: four at the wheels for 6½ tonnes, each from his own side of the piece)
      if (!d.fresh && c >= T.runUp[0] - 0.5 && c < T.runUp[1]) {   // (not before the first round: it has not run back)
        for (const [m, s] of [[R.no2, 1], [other, -1]]) {
          if (m === other && c >= T.issue[1] - 1.6) continue;
          D.stand(m, s * (half + 0.45), 0.85 + sl, s * (half + 0.45), -3 + sl); m.lean = 0.32; m.hipsY = 0.88;
          D.hands(m, onGun(s * (half + 0.12), A + 0.6, 0.45), onGun(s * (half + 0.12), A + 0.3, 0.72), 0.9);
          look(m, onGun(s * half, A, 0)); m.task = 'at the wheel, hands on the spokes, as the piece rolls down its ramp';
        }
        for (const [m, s] of [[R.no3, 1], [R.no10, -1]]) {
          D.stand(m, s * (half + 0.02), 1.3 + sl, s * (half + 0.02), -3 + sl); m.lean = 0.5; m.hipsY = 0.82;
          D.hands(m, onGun(s * (half + 0.08), A + 0.42, 0.76), onGun(s * (half - 0.08), A + 0.12, 0.86), 0.95);
          look(m, onGun(s * half, A + 0.3, 0.6)); m.task = 'pushes at the wheel as the piece is run up';
        }
        lever(1, R.no4, V(0.18, 0.14, TZ - 0.02), V(0.3, 0.5, 0.81), Math.sin(c * 2.2) * 0.5 + 0.5); rest[1] = false;
        R.no4.task = 'guides the trail’s end with a handspike as the piece runs up';
      }
      // the relaying: the piece back out of line, the trail heaved across with handspikes before the pointeur lays
      if (!d.fresh && T.relay && c >= T.relay[0] && c < T.lay[0] + 1.5) {
        const pump = Math.max(0, Math.sin((c - T.relay[0]) * 2.4));
        for (const [i, m, s] of [[0, R.no5, -1], [1, R.no7, 1]]) {
          lever(i, m, V(s * 0.36, 0.12, TZ - 0.3), V(s * 0.55, 0.5, 0.67), pump); rest[i] = false;
          m.task = 'heaves the trail across with a handspike, as the pointeur directs';
        }
      }
      // Servant 2 climbs onto the trail behind the breech once the piece is down to load, ready for the shell
      if (c >= T.lower[1] + 0.5 && c < T.hand[0]) {
        D.stand(R.no4, 0.14, 1.72 + CREW155.dz, -1, 1.72 + CREW155.dz); R.no4.lean = 0.1;
        look(R.no4, carrier.b.head.getWorldPosition(V(0, 0, 0))); R.no4.task = 'on the trail behind the breech, ready for the shell';
      }
      // the shell, 43 kg, carried by the two shell-bearers between them, crosswise, point to the left of the one
      // who took it from the stack (ASSUMED, as the Rimailho's pourvoyeurs: no French drill for the 155 L found);
      // lifted up to Servant 2 on the trail
      const lf = (m) => V(-Math.cos(m.cur.yaw), 0, Math.sin(m.cur.yaw)), fw = (m) => V(-Math.sin(m.cur.yaw), 0, -Math.cos(m.cur.yaw));
      const pair = (k, y, ahead) => {
        const p = { p: carrier.cur.root.clone().addScaledVector(fw(carrier), ahead).addScaledVector(lf(carrier), 0.31 * k), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), carrier.cur.yaw + Math.PI / 2) };
        p.p.y += y; p.p.addScaledVector(V(0, 0, -1).applyQuaternion(p.q), -0.33);   // (its middle between them)
        return p;
      };
      const bearer = (k) => {
        const o = D.L(carrier.cur.root.clone().addScaledVector(lf(carrier), 0.62)), f = D.L(carrier.cur.root.clone().addScaledVector(lf(carrier), 0.62).addScaledVector(fw(carrier), 2));
        D.stand(other, o.x, o.z, f.x, f.z); other.lean = carrier.lean;
        if (k) { D.under(other, d.shell, 0.09, -0.47); look(other, d.shell.position); }
      };
      if (inWin(T.issue, c) && c >= T.issue[1] - 1.6) {
        bearer(c >= T.issue[1] - 0.8); D.under(carrier, d.shell, 0.09, -0.12);
        other.task = 'takes the point of the shell';
      } else if (inWin(T.carry, c)) {
        d.carryPose = pair(1, 1.05, 0.28); bearer(true); D.under(carrier, d.shell, 0.09, -0.12);
        carrier.task = other.task = 'brings the shell between them, on the left of the trail';
      } else if (inWin(T.hand, c)) {
        const k = win(T.hand, c), up = sstep(0, 0.45, k), give = sstep(0.4, 0.8, k), a = pair(1, 1.05 + 0.4 * up, 0.28);
        const to = D.held(R.no4, 0.95, 0.33, undefined, false);
        d.carryPose = { p: a.p.lerp(to.p, give), q: a.q };
        bearer(give < 0.95); if (give < 0.95) D.under(carrier, d.shell, 0.09, -0.12); else carrier.hand.R.on = carrier.hand.L.on = false;
        if (give > 0.05) D.under(R.no4, d.shell, 0.16); else R.no4.hand.R.on = R.no4.hand.L.on = false;
        carrier.lean = other.lean = 0.15 + 0.2 * up; look(carrier, d.shell.position);
        carrier.task = other.task = 'lift the shell up to Servant 2 on the trail';
      }
      // the rammer, 2.4 m: Servant 2 on the trail behind the breech, his hands well along the staff so that he
      // stays on the trail; the other shell-bearer helps at its middle
      if (c >= T.rammerUp[0] && c < T.rBack[1]) {
        const RL = d.cf.rammer, m = R.no4, butt = d.rammer.localToWorld(V(0, 0, RL - 0.75)), bl = D.L(butt);
        D.stand(m, bl.x + 0.05, Math.max(1.75, bl.z + 0.4), bl.x, bl.z - 2, null); m.lean = 0.45; m.hipsY = 0.86;
        D.hands(m, butt, d.rammer.localToWorld(V(0, 0, RL - 1.15)), 0.95);
      }
    }
    for (const i of [0, 1]) if (rest[i]) { const s = i ? 1 : -1; spike(i, onGun(s * 1.05, 0.03, 2.5), onGun(s * 1.12, 0.03, 4.3)); }
  },
  // the task lines in this detachment's names, and charges for cartridges
  names: { 'No. 1': 'the chef de pièce', 'No. 3': 'the pointeur', 'No. 4': 'Servant 2', 'No. 6': 'Servant 4' },
  // in French (the words ASSUMED, as the 75's: docs/fr75-drill.md)
  words: { num: (n) => `${n === 1 ? '1re' : n + 'e'} pièce !`, fire: 'Feu !', load: 'Chargez !', home: null, runUp: 'En batterie !' },
};

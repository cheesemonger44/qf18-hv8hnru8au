// The detachment of a 155 L de Bange: a chef de pièce and nine servants, served as the 60-pounder's
// detachment is (src/heavy/crew60.js: the same keys, no1 to no10), with what this gun asks of them besides.
// The regulation drill for it (the Règlement provisoire de manœuvre … du matériel de 155 L, May 1916) has
// not been found: the numbers, the duties and the posts are ASSUMED, by the 60-pounder's and by what the
// gun needs (docs/bange155-notes.md).
//
//   Chef de pièce (no1)  commands; uncaps the fuze
//   Servant 1 (no2)      the breech screw, the friction tube and the tire-feu; fires; steadies the right wheel
//   Pointeur (no3)       lays: the hausse, from the step on the right cheek, and the elevating handwheel;
//                        steadies the left wheel
//   Servant 2 (no4)      loads and rams, standing in the trail; guides the trail as the piece runs up
//   Servants 3 and 5 (no5, no7)  bring the shell and the rammer; heave the trail across for the relaying
//   Servant 4 (no6)      brings the charge;  Servant 6 (no8) issues the charges
//   Servants 7 and 8 (no9, no10) fuze and issue the shell
//
// The piece has no recoil mechanism: it runs back up its ramps and rolls down them again into battery, the
// men at the wheels steadying it; it comes back a little out of line, and the trail is heaved across with
// handspikes before the pointeur lays again.
import * as THREE from 'three';
import { B155 } from './bange155.js';

export const NAMES155 = {
  no1: ['Chef de pièce', 'commands the piece; uncaps the fuze'],
  no2: ['Servant 1', 'the breech, the friction tube and the tire-feu; fires; steadies the right wheel'],
  no3: ['Pointeur', 'lays with the hausse and the elevating handwheel; steadies the left wheel'],
  no4: ['Servant 2', 'loads and rams; guides the trail as the piece runs up'],
  no5: ['Servant 3', 'brings shell and the rammer; heaves the trail across'],
  no6: ['Servant 4', 'brings the charge'],
  no7: ['Servant 5', 'brings shell and the rammer; heaves the trail across'],
  no8: ['Servant 6', 'issues the charges'],
  no9: ['Servant 7', 'fuzes and issues the shell'],
  no10: ['Servant 8', 'fuzes the shell'],
};

const half = B155.track / 2, A = B155.axleY, TZ = B155.trailZ;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// in the gun's frame, at its place in battery (x right, −z to the front, the axle at z = 0, the breech face
// 1.23 m behind it, the ramps behind the wheels from 0.35 to 1.95 m; the shell at the left rear, the charges
// at the right rear): where each man waits (x, z, facing x, z)
const POSTS = {
  no1: [-1.5, 2.1, 0, 0.6], no2: [1.1, 1.5, 0.2, 1.2], no3: [1.05, 0.95, 0.4, 0.2], no4: [-1.05, 2.3, -0.4, 1.0],
  no5: [-1.55, 3.2, -2.3, 2.5], no7: [-2.6, 3.35, -2.3, 2.5], no9: [-2.95, 2.55, -2.3, 2.5], no10: [-2.4, 1.95, -2.3, 2.5],
  no6: [1.3, 3.2, 1.88, 2.75], no8: [2.4, 3.4, 1.88, 2.75],
};

export const CREW155 = {
  posts: POSTS, box: V(1.88, 0, 2.75),
  // the loader stands in the trail on its transom, 0.81 m up, the breech at his chest
  dz: 0.2, board: 0.81,
  // between the cheeks he stands on the trail's top (its flanges and transoms); beyond it, on the ground
  boardAt: (x, z) => Math.abs(x) < 0.4 && z > 0.9 && z < TZ - 0.15 ? Math.min(1.0, 1.36 - (z - 0.65) * 0.4085) : 0,
  duties(D, c, cyc, T) {
    for (const m of D.men) if (m.task) m.task = m.task.replace(/No\. \d+/g, (k) => CREW155.names[k] || k).replace(/cartridge/g, 'charge').replace(', on the left', ', by the right wheel');
    if (!cyc) return;
    // (D.stand places a man in the battery's frame, where the piece stands in battery; these walk with it)
    const sl = D.p.slide || 0, R = D.R, g = D.g, onGun = (x, y, z) => g.root.localToWorld(V(x, y, z));
    const look = (m, w) => { m.look.copy(w); m.lookSet = true; };
    // the run-up: the two at the wheels walk with it, hands on the spokes; Servant 2 at the trail's end
    if (c >= T.runUp[0] - 0.5 && c < T.runUp[1]) {
      for (const [m, s] of [[R.no2, 1], [R.no3, -1]]) {
        D.stand(m, s * (half + 0.45), 0.85 + sl, s * (half + 0.45), -3 + sl); m.lean = 0.32; m.hipsY = 0.88;
        D.hands(m, onGun(s * (half + 0.12), A + 0.6, 0.45), onGun(s * (half + 0.12), A + 0.3, 0.72), 0.9);
        look(m, onGun(s * half, A, 0));
        m.task = 'steadies the wheel at the spokes as the piece rolls back down its ramp';
      }
      const m = R.no4;
      D.stand(m, 0.6, TZ + 0.45 + sl, 0, TZ - 1 + sl); m.lean = 0.35; m.hipsY = 0.84;
      D.hands(m, onGun(0.28, 0.5, TZ - 0.35), onGun(0.34, 0.42, TZ - 0.1), 0.9);
      look(m, onGun(0, 0.4, TZ)); m.task = 'guides the trail with a handspike as the piece runs up';
    }
    // the relaying: back out of line, the trail heaved across before the pointeur lays
    if (T.relay && c >= T.relay[0] && c < T.lay[0] + 1.5) {
      for (const [m, s] of [[R.no5, -1], [R.no7, 1]]) {
        D.stand(m, s * 0.85, TZ - 0.25, 0, TZ - 0.15); m.lean = 0.45; m.hipsY = 0.8;
        D.hands(m, onGun(s * 0.38, 0.55, TZ - 0.45), onGun(s * 0.4, 0.35, TZ - 0.1), 0.95);
        look(m, onGun(0, 0.3, TZ)); m.task = 'heaves the trail across with a handspike, as the pointeur directs';
      }
    }
  },
  // the task lines in this detachment's names, and charges for cartridges
  names: { 'No. 1': 'the chef de pièce', 'No. 3': 'the pointeur', 'No. 4': 'Servant 2', 'No. 6': 'Servant 4' },
  // in French (the words ASSUMED, as the 75's: docs/fr75-drill.md)
  words: { num: (n) => `${n === 1 ? '1re' : n + 'e'} pièce !`, fire: 'Feu !', load: 'Chargez !', home: null, runUp: 'En batterie !' },
};

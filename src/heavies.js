// The heavy artillery behind the brigade: Royal Garrison Artillery batteries of the corps' heavy
// artillery, not under the brigade's orders. On the summer farmland, a siege battery of four 6-inch
// 26-cwt howitzers (src/heavy/how6.js). The 60-pounders and the 8-inch and 9.2-inch howitzers follow.
//
// Sources and every assumption: docs/heavy-artillery-notes.md. In short:
//   · the mix: on 1 July 1916 the heavies stood about one to every 58½ yds of front (Official History);
//     on our 750 yds that is about 13 pieces, which in the proportions of the day is roughly a battery
//     each of 60-pdrs and 6-in howitzers and a section each of 8-in and 9.2-in howitzers
//   · four howitzers to a siege battery in 1916 (six from 1917)
//   · where: no rule has been found. The battery stands about 1,100 yds behind A Battery (≈2,700 yds
//     behind the British front line), from where it reaches the German second position and their
//     batteries with plenty in hand (ASSUMED, from the ranges)
//   · 30 yds between howitzers (ASSUMED: no figure found)
//   · the position as a photograph of a 6-in howitzer in action on the Somme on 15 September 1916 shows
//     one: no deep pit, a low wall of sandbags, planks and timber underfoot, the 100-lb shells stood on
//     their bases beside the trail. No heap of empty cases: the charges were in silk bags.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';

import { strip, faceWay, merge, mergeAll, sandbagTexture, spoilTexture } from './trenches.js';
import { bakeObject, bakeGun, Instancer, Rack } from './bake.js';
import { ballisticsFor } from './ballistics.js';
import { PER_M, RANGE } from './units.js';
import { AIR } from './air.js';
import { buildHow6, buildShell6, H6, recoilLength } from './heavy/how6.js';
import { Drill6 } from './heavy/drill6.js';
import { buildGun60, buildShell60, H60, RECOIL60 } from './heavy/gun60.js';
import { Drill60 } from './heavy/drill60.js';
import { STACK60, BOX60 } from './heavy/crew60.js';
import { CREW155 } from './heavy/crewbange.js';
import { buildBange155, buildShell155, buildCharge155, B155, CHARGE155_L } from './heavy/bange155.js';
import { buildRim155, R155, recoilLengthRim } from './heavy/rim155.js';
import { DrillRim } from './heavy/drillrim.js';
import { DetRim, NAMESRIM, STACKRIM, BOXRIM } from './heavy/crewrim.js';
import { mulberry, freeRecoil, recoilCycle, rollWheels } from './util.js';
import { bagLayer } from './sandbags.js';

const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
// The 6-in H.E. burst and crater against the 4.5-in's (4.3 lb of amatol: a crater about 3 m across and
// 1 m deep): 11 lb 5 oz of H.E. (handbook, p. 61). Scaled by the cube root of the filling (ASSUMED: no
// measured 6-in crater has been found): about 4.2 m across and 1.3 m deep.
const BURST6 = 2.0, CRATER6 = { r: 2.1, d: 1.3 };
const PLANK = 0.06;   // the platform's planks, under the wheels
// The carriage on firing: it rocks back about its spade, the wheels lifting a little at low elevations
// (most of the shock going into the ground at high ones), and the spade beds itself in over the first
// rounds, the carriage sliding back a little each time: the drill has No. 3 take the dial sight off "for
// the first two rounds or until the spade is properly embedded". (The amounts are ASSUMED.)
function placeRoot(p) {
  const r = p.gun.root, a = p.jumpA || 0, sl = p.slide || 0, yaw = r.rotation.y;
  const Py = p.TY.spade.y, Pz = p.TY.spade.z;
  const oy = Py - (Py * Math.cos(a) - Pz * Math.sin(a)), oz = Pz - (Py * Math.sin(a) + Pz * Math.cos(a)) + sl;
  r.rotation.x = a;
  r.position.set(p.base.x + Math.sin(yaw) * oz, p.base.y + oy + (p.rise || 0), p.base.z + Math.cos(yaw) * oz);
}

const YD = 0.9144;
// The 6-in 26-cwt's ballistics with the 100-lb shell (docs/research-6in-ranges-ammo.md). No WWI range table
// has been found. The full charge's 1,240 ft/s and 10,000 yds are the US Handbook of Ordnance Data's (15 Nov
// 1918, p. 58, "Vickers 6-inch howitzer"); Clarke gives 9,500 yds and Farndale 9,800. In 1916 the cartridge
// was made up in four portions (Explanatory List of Service Markings, 1918, Plate II: a cartridge filled
// 27.10.16), so charges 1 to 4. The lower charges' velocities are not recorded: 690, 880 and 1,020 ft/s are
// ASSUMED (an estimate in proportion to the portions). The drag is fitted to the full charge, so that its
// greatest range, at up to 45°, is 10,000 yds, and the same shell keeps it at every charge.
const MV6 = [690, 880, 1020, 1240].map((f) => f * 0.3048);
const K6 = (() => {
  const reach = (k) => {   // the greatest range (m) at up to 45°, from 1.3 m up
    let best = 0;
    for (let e = 25; e <= 45; e += 0.5) {
      const a = e * Math.PI / 180, dt = 0.01;
      let vy = MV6[3] * Math.sin(a), vz = MV6[3] * Math.cos(a), y = 1.3, z = 0;
      while (y > 0) { const v = Math.hypot(vy, vz); vy += (-k * v * vy - 9.81) * dt; vz += (-k * v * vz) * dt; y += vy * dt; z += vz * dt; }
      best = Math.max(best, z);
    }
    return best;
  };
  let lo = 0, hi = 0.0004;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (reach(mid) > 10000 / 1.0936) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
})();
export const HOW6_SPEC = {
  charges: MV6.map((mv, i) => ({ name: i === 3 ? '4 (full)' : String(i + 1), mv, k: K6 })),
  muzzleH: 1.3, calibH: 1.3, elevMax: 45, tableStep: 0.1,
};
const FULL = 3;

// The 60-pounder's ballistics (docs/research-60pdr.md, the range tables of 1916–18, AWM2023.9.12): the full
// charge, 9 lb 7 oz of cordite, 2,080 ft/s; the reduced charge, 4 lb 15 oz 6 dr, 1,550 ft/s; the 60-lb
// 2-c.r.h. shell of 1916. At 2,080 ft/s the shell starts well above the speed of sound, where its drag is
// far higher than the plain square law the field guns use would give, so its drag follows the standard
// G1 curve with Mach number, half as much again above Mach 1 (fitted), and a constant for each charge set
// so that the range at the carriage's 21° 30′ is the tables': 10,850 yds full, 8,520 yds reduced. Against
// the tables, every row from 2,000 to 10,000 yds (full) and 2,000 to 8,000 (reduced) comes within 15′ of
// elevation and about a second of time of flight. The 8-c.r.h. shell of 1917 (12,280 yds) is not modelled.
const G1 = [[0, 0.2629], [0.5, 0.2034], [0.6, 0.2034], [0.7, 0.2165], [0.8, 0.2546], [0.85, 0.284], [0.9, 0.3385], [0.95, 0.404], [1.0, 0.4805], [1.05, 0.542], [1.1, 0.5933], [1.2, 0.6318], [1.3, 0.644], [1.4, 0.6465], [1.5, 0.6427], [1.6, 0.638], [1.8, 0.623], [2.0, 0.604], [2.2, 0.583]];
const g1 = (M) => { if (M <= 0) return G1[0][1]; for (let i = 1; i < G1.length; i++) if (M <= G1[i][0]) { const [a, ca] = G1[i - 1], [b, cb] = G1[i]; return ca + (cb - ca) * (M - a) / (b - a); } return G1[G1.length - 1][1]; };
export const law60 = (v) => { const M = v / 340.3; return g1(M) * (1 + 0.5 * Math.min(1, Math.max(0, (M - 0.9) / 0.3))) / 0.2034; };
const H60m = H60.boreY * 0.0254;
const fitK = (mv, yds, elev, law, h0 = H60m) => {
  const reach = (k) => {
    const a = elev * Math.PI / 180, dt = 0.01;
    let vy = mv * Math.sin(a), vz = mv * Math.cos(a), y = h0, z = 0;
    while (y > 0) { const v = Math.hypot(vy, vz), kk = k * law(v); vy += (-kk * v * vy - 9.81) * dt; vz += (-kk * v * vz) * dt; y += vy * dt; z += vz * dt; }
    return z;
  };
  let lo = 0, hi = 0.0005;
  for (let i = 0; i < 36; i++) { const mid = (lo + hi) / 2; if (reach(mid) > yds / 1.0936) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
};
const MV60 = [1550 * 0.3048, 2080 * 0.3048];
export const GUN60_SPEC = {
  charges: [
    { name: 'Reduced', mv: MV60[0], k: fitK(MV60[0], 8520, 21.5, law60) },
    { name: 'Full', mv: MV60[1], k: fitK(MV60[1], 10850, 21.5, law60) },
  ],
  law: law60,
  muzzleH: H60m, calibH: H60m, elevMax: H60.elevMax, tableStep: 0.05,
};

// The 155 L de Bange's (docs/french-artillery-sources.md): before the war 470 m/s, a range of 9,000 m at its
// greatest elevation, 28° (FS-155L; W-155L gives 9,800); in 1915 a stronger charge, 561 m/s and 2,900 m more
// (W-155L, after Vauvillier). Both Poudre B (the notes' reasoning). The 1890 shell is taken for both, with the
// 60-pr's drag law (its velocities are about as high), a constant fitted for each charge so that it reaches
// 9,000 and 11,900 m at 28°. (The 12,700 m of the 1915 cast-steel shell is not modelled.)
const MVB = [470, 561];
export const BANGE_SPEC = {
  charges: [
    { name: 'Normale', mv: MVB[0], k: fitK(MVB[0], 9000 * 1.0936, 28, law60, B155.trunY) },
    { name: 'Renforcée', mv: MVB[1], k: fitK(MVB[1], 11900 * 1.0936, 28, law60, B155.trunY) },
  ],
  law: law60, muzzleH: B155.trunY, calibH: B155.trunY, elevMax: B155.elevMax, tableStep: 0.05,
};
// The de Bange's service, after the shot (seconds; ASSUMED: no French drill for it has been found; "one round a
// minute at most", FS-155L). The piece runs back about a metre and a quarter, up the wooden ramps behind its
// wheels (coins de retour en batterie, FS-155L: on the platform; on the wheel belts ASSUMED the same); the
// detachment heaves it up into battery again at the wheels and the trail; opens the screw; loads the shell
// (43 kg, two men with a carrier) and the charge; closes; puts in the friction tube; and relays it, line and
// elevation, from scratch, the piece being a little out of line every time it has run back.
const T155 = {
  recoil: [0, 1.0], runUp: [3.0, 11.0],
  open: [11.0, 13.5], tube: [13.5, 14.5], lower: [11.0, 14.0],
  issue: [6.0, 10.0], carry: [10.0, 17.0], hand: [17.0, 18.5], uncap: [18.5, 19.5], place: [19.5, 21.5],
  rammerUp: [21.0, 22.5], ram: [22.5, 25.5], rBack: [25.5, 27.0],
  cIssue: [16.0, 18.0], cCarry: [18.0, 24.0], cHand: [26.0, 27.0], cLoad: [27.0, 29.0],
  close: [29.5, 32.5], tubeIn: [32.5, 33.5], raise: [33.0, 38.0], relay: [33.0, 52.0], lay: [38.0, 52.0],
  done: 52.0,
};
const DRILL155 = {
  // (the shell's base at the front of the chamber, its band in the forcing cone; the charge's base against the
  // obturator's domed head, 8.5 cm in front of the screw's face, filling the chamber to the shell)
  T: T155, loadAngle: 0, loadHigh: 3, shellSeat: B155.screw + B155.chamberL, cartBase: B155.screw + 0.085, cartLen: CHARGE155_L,
  rammer: 2.4, shell: buildShell155, cart: buildCharge155, cartAt: [-1.2, 0.2, 2.2], rammerAt: [-0.9, 0.04, 2.0], words: CREW155.words,
};

// The Rimailho's two charges of Poudre B in their case, 0.9 and 1.1 kg (FS-RIM); the greater gives 291 m/s
// and 6,280 m (FS-RIM). The lesser's velocity ASSUMED as the square root of the charge (263 m/s); the same
// shell, so the same drag constant for both, fitted to the 6,280 m at the greatest elevation. The tables of
// 1916 kept to the lesser: the full charge broke breeches and rods, and the range in practice was 4,000 m
// (Gudmundsson, after Linnenkohl; the breakdowns at Verdun: docs/rim155-notes.md).
const KRIM = fitK(291, 6280 * 1.0936, 41, law60, R155.trunY);
export const RIM_SPEC = {
  charges: [{ name: 'Charge réduite', mv: 263, k: KRIM }, { name: 'Charge normale', mv: 291, k: KRIM }],
  law: law60, muzzleH: R155.trunY, calibH: R155.trunY, elevMax: R155.elevMax, tableStep: 0.05,
};

// The 155s' gas shell, the obus spécial n° 5 (phosgene), from the second half of 1916 (docs/fr75-notes.md,
// "Gas shell"): its puff and crater as the 6-in's, a shell of much the same weight (ASSUMED)
const GAS155 = { size: 1.42, crater: { r: 0.78, d: 0.26 } };
// The kinds of heavy piece: what differs between them, for the battery, the firing and the position.
export const TYPES = {
  how6: {
    id: 'how6', prefix: 'S', unit: 'Siege battery', unitLc: 'siege battery', short: 'Siege battery', mark: 'S', tag: '6-in how', piece: 'howitzer', pieces: 'howitzers',
    build: buildHow6, shell: buildShell6, spec: HOW6_SPEC, full: FULL, Drill: Drill6, natures: ['he', 'gas'],
    recoil: (deg) => recoilLength(deg), shortFirst: [0.85, 0.93], lift: 0.35,
    // what recoils (docs/recoil-notes.md): the howitzer, 2,856 lb, with the buffer and recuperator body (ASSUMED
    // 250 kg); the 100-lb shell; the full charge, 4 lb 11¾ oz of cordite
    mass: { kg: 1550, shell: 45.36, cord: 2.146 },
    scatter: { elev: 0.02, line: 0.05 },          // (the 4.5-in's figures: ASSUMED, no 6-in 50% zones found)
    burst: BURST6, crater: CRATER6, report: 'how6', bang: 'he6', blast: 1.6, balls: 0,
    // the chemical shell: about three times the 4.5-in's by weight, its puff and crater by the cube root (ASSUMED)
    gas: { size: 1.42, crater: { r: 0.78, d: 0.26 } },
    label: (k) => `${k === 'gas' ? 'Gas shell' : 'H.E.'}, 100-lb`,
    spade: { y: -0.34, z: 3.35 }, spadeZin: H6.spadeZ, wheelX: [-1.06, 1.06],
    posts: { ang: 75, d: [12, 24] },
    elevMax: 45, depMax: 0,
  },
  gun60: {
    id: 'gun60', prefix: 'H', unit: 'Heavy battery', unitLc: 'heavy battery', short: 'Heavy battery', mark: 'H', tag: '60-pr', piece: 'gun', pieces: 'guns',
    build: buildGun60, shell: buildShell60, spec: GUN60_SPEC, full: 1, Drill: Drill60, natures: ['he', 'shrapnel'],
    // the recoil is constant at every elevation (about 55 in). What recoils (docs/recoil-notes.md): the gun,
    // 39 cwt, with the buffer's moving parts (ASSUMED 100 kg); the 60-lb shell; 9 lb 7 oz of cordite
    recoil: () => RECOIL60, shortFirst: [1, 1], lift: 0.45, mass: { kg: 2080, shell: 27.2, cord: 4.28 },
    // the full-charge table's 50% zones at 5,000 yds, 39.3 yds in range and 4.4 in line: in angle about
    // 0.058° and 0.038° (one standard deviation)
    scatter: { elev: 0.058, line: 0.038 },
    // 60-lb lyddite: its filling is not given; the 1917 H.E. shell's 6 lb 2 oz is used, the burst and crater
    // scaled from the 4.5-in's (4.3 lb) by the cube root (ASSUMED, as for the 6-in)
    burst: 1.6, crater: { r: 1.7, d: 1.1 }, report: 'gun60', bang: 'he60', blast: 1.45, balls: 990, fill: 'lyddite',
    puff: 1.48,   // (the shrapnel's puff, by the cube root of the shell's weight against the 18-pr's: ASSUMED)
    label: (k) => `${k === 'shrapnel' ? 'Shrapnel' : 'Common lyddite'}, 60-lb`,
    spade: { y: -0.246, z: 2.957 }, spadeZin: H60.spadeZ, wheelX: [-0.73, 0.84],
    // "Aiming posts about 50 yds in front, in line with the rocking-bar sight" (drill, 1915, p. 7); the
    // angle off the line of fire is not given: 10° left, ASSUMED
    posts: { ang: 10, d: [23, 46] },
    elevMax: H60.elevMax, depMax: H60.depMax,
  },
  bange155: {
    id: 'bange155', prefix: 'L', unit: 'Batterie de 155 L', unitLc: 'batterie de 155 L', short: '155 L', mark: 'L', tag: '155 L', piece: 'gun', pieces: 'guns',
    build: buildBange155, shell: buildShell155, spec: BANGE_SPEC, full: 1, Drill: Drill60, drillCfg: DRILL155, crewCfg: CREW155, natures: ['he', 'gas'],
    // what runs back: the whole piece on its wheel belts, 6,500 kg (W-155L); the 43-kg shell; the stronger
    // charge's Poudre B (3.2 kg for 470 m/s, FS-155L, so about 4.6 kg for 561: ASSUMED in proportion to the
    // square of the velocity). It runs back about 1.25 m at the full charge (ASSUMED: the 1883 brake allowed
    // 0.9–1.1 m), less at the normal, as the square of its speed; the ramps lift it about 8 cm.
    recoil: () => 0, runBack: { len: 1.25, rise: 0.08 }, shortFirst: [1, 1], lift: 0.6, mass: { kg: 6500, shell: 43, cord: 4.6 },
    scatter: { elev: 0.06, line: 0.045 },   // (ASSUMED: no French zones found)
    // the 1890 shell's 10.3 kg of melinite (picric acid, which the British called lyddite): its burst and crater
    // scaled from the 6-in's (5.1 kg) by the cube root (ASSUMED, as the 6-in's)
    burst: 2.5, crater: { r: 2.65, d: 1.65 }, report: 'bange155', bang: 'he6', blast: 1.7, balls: 0, fill: 'lyddite',
    label: (k) => (k === 'gas' ? 'Obus spécial n° 5' : 'Obus allongé, 43 kg'),
    gas: GAS155,
    spade: { y: 0, z: B155.trailZ }, wheelX: [-B155.track / 2, B155.track / 2],
    // (the aiming point: a picket 20 to 40 m off to the left front, ASSUMED as the 60-pr's)
    posts: { ang: 20, d: [20, 40] },
    elevMax: B155.elevMax, depMax: B155.depMax,
  },
  rim155: {
    id: 'rim155', prefix: 'R', unit: 'Batterie de 155 C', unitLc: 'batterie de 155 C', short: '155 C', mark: 'R', tag: '155 C', piece: 'howitzer', pieces: 'howitzers',
    build: buildRim155, shell: buildShell155, spec: RIM_SPEC, full: 1, Drill: DrillRim, Det: DetRim, names: NAMESRIM, words: CREW155.words, natures: ['he', 'gas'],
    // the recoil, 1.40 m level to 0.90 m at 41°, the brake changing it with the elevation (FS-RIM: taken as
    // straight in between). What recoils: the barrel with its brake and sleeve, 1,175 kg (FS-RIM); the 43-kg
    // shell; the 1.1-kg charge
    recoil: (deg) => recoilLengthRim(deg), shortFirst: [1, 1], lift: 0.4, mass: { kg: 1175, shell: 43, cord: 1.1 },
    scatter: { elev: 0.06, line: 0.045 },   // (ASSUMED, as the de Bange's: no French zones found)
    burst: 2.5, crater: { r: 2.65, d: 1.65 }, report: 'rim155', bang: 'he6', blast: 1.3, balls: 0, fill: 'lyddite',
    label: (k) => (k === 'gas' ? 'Obus spécial n° 5' : 'Obus allongé, 43 kg'),
    gas: GAS155,
    spade: { y: 0, z: R155.trailZ }, wheelX: [-R155.track / 2, R155.track / 2],
    posts: { ang: 20, d: [20, 40] },
    elevMax: R155.elevMax, depMax: R155.depMax,
  },
};

export function heavySites() {
  const Q = MAP.heavies;
  if (!Q) return [];
  return Object.values(Q).map((b) => {
    const cx = b.x - 1.5 * b.interval * YD;
    return { id: b.id, name: b.name, sub: b.sub, x: cx, z: b.z, y: H(cx, b.z), view: [48, 22, 60], r: 80 };
  });
}

export function buildHeavies(scene, m, targets) {
  const Q = MAP.heavies;
  if (!Q) return null;
  const rand = mulberry(1917);
  const out = { batteries: [], pieces: [] };
  for (const bat of Object.values(Q)) {
    // the line the battery is laid on, and the elevation for it
    const t = targets.find((x) => x.id === bat.lay) || targets[0];
    const cx = bat.x - 1.5 * bat.interval * YD;
    const dx = t.x - cx, dz = t.z - bat.z, rangeYds = Math.hypot(dx, dz) * PER_M;
    const yaw = Math.atan2(-dx, -dz);
    const TY = TYPES[bat.type || 'how6'];
    const B = ballisticsFor(TY.spec);
    const qe = B.yardsToQE(rangeYds, TY.full, 'he');
    const pieces = [];
    bat.TY = TY; bat.B = B; bat.ammo = bat.ammo || 'he';
    for (let n = 1; n <= 4; n++) {
      // numbered from the right, as the field batteries are; the line of guns square to the line of fire
      const off = -(n - 1) * bat.interval * YD;
      const x = bat.x + Math.cos(yaw) * off, z = bat.z - Math.sin(yaw) * off;
      const gun = TY.build(m);
      bakeGun(gun, gun.keep);
      // (on its platform: the wheels stand on the planks, 2½ in thick, not in them)
      gun.root.rotation.order = 'YXZ';
      gun.root.position.set(x, H(x, z) + PLANK, z);
      gun.root.rotation.y = yaw;
      gun.setElev(qe);
      gun.setTrav((rand() - 0.5) * 0.6);
      scene.add(gun.root);
      pieces.push({ gun, x, z, yaw, no: n, id: `${TY.prefix}${n}`, heavy: true, type: TY.id, TY, base: gun.root.position.clone() });
    }
    bat.shellRack = buildPosition(scene, m, pieces, rand, TY).userData.shellRack;
    // the four drawn as instances of a spare build, each following its own piece's moving parts
    const template = TY.build(m);
    bakeGun(template, template.keep);
    template.root.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);
    bat.instancer = new Instancer(scene, template, pieces.map((p) => p.gun));
    const centre = new THREE.Vector3(pieces.reduce((a, p) => a + p.x, 0) / pieces.length, 0, pieces.reduce((a, p) => a + p.z, 0) / pieces.length);
    centre.y = H(centre.x, centre.z);
    pieces.forEach((p) => { p.bat = bat; });
    out.batteries.push(Object.assign(bat, { pieces, target: t, rangeYds, qe, centre, yaw }));
    out.pieces.push(...pieces);
  }
  // ---- laying and firing (main.js gives out.ctx: shells, fx, audio, craters, sched, ease, hooks) ----
  out.ctx = null;
  // Lay a battery on a target: the line from the battery's centre, every howitzer parallel to it (their
  // trails shifted round by handspikes for a big switch, the saddle's 4° of traverse for the rest), and
  // the elevation for the range from the range table. Takes a few seconds unless `now`.
  out.lay = (bat, target, now = false) => {
    const c = bat.centre, dx = target.x - c.x, dz = target.z - c.z, B = bat.B, TY = bat.TY;
    const nat = bat.ammo === 'shrapnel' ? 'shrapnel' : 'he';   // (shrapnel is laid by its own table: fuzed to burst short of and above the target)
    bat.target = target;
    bat.rangeYds = Math.hypot(dx, dz) * PER_M;
    // the charge: the smallest that reaches with a little in hand, unless one has been ordered
    const fixed = bat.chargeFixed;
    bat.charge = fixed !== undefined && fixed !== null && B.rangeMax(fixed, nat) >= bat.rangeYds ? fixed : B.chargeFor(bat.rangeYds, nat);
    const ci = bat.charge;
    bat.maxYds = B.rangeMax(TY.full, nat);
    // from the range table; then, with "corrections of the moment" on, allowing for the reported wind and
    // the air's temperature and barometer, as the field guns do (src/piece.js, aim)
    const yaw0 = Math.atan2(-dx, -dz), qeTab = B.yardsToQE(bat.rangeYds, ci, nat);
    bat.line0 = yaw0;   // (the line to the target, before any correction)
    // the angle of sight: the target above or below the battery (the downs, the Judaean hills). The angle
    // to the target was added to the elevation for the range, with a "complementary" angle for the
    // trajectory's not being rigid at a howitzer's steep elevations: here the two together, solved so
    // the descending branch passes through the target's height.
    const D = Math.hypot(dx, dz), dh = (target.y ?? H(target.x, target.z)) - H(c.x, c.z);
    bat.aos = Math.abs(dh) < 2 ? 0 : sightAngle(TY.spec, dh, D, ci, qeTab);
    const qe0 = THREE.MathUtils.clamp(qeTab + bat.aos, -TY.depMax, TY.elevMax);
    let qe = qe0, yaw = yaw0;
    const cond = out.ctx && out.ctx.cond;
    if (cond && cond.correct) {
      const w = cond.reported, RA = cond.airReported;
      const R = (p) => Math.hypot(p.x, p.z), ang = (p) => Math.atan2(-p.x, -p.z);
      const T = B.fly(qe0, ci, yaw0), slope = (R(B.fly(qe0 + 0.05, ci, yaw0)) - R(T)) / 0.05;
      for (let i = 0; i < 3; i++) {
        const A = B.fly(qe, ci, yaw, RA.mvF, w.x, w.z, 0.02, RA.rho);
        yaw += ang(T) - ang(A);
        if (Math.abs(slope) > 1e-3) qe += (R(T) - R(A)) / slope;
      }
      qe = THREE.MathUtils.clamp(qe, -TY.depMax, TY.elevMax);
    }
    bat.qe = qe; bat.qe0 = qe0;
    // the time of flight; for shrapnel, the fuze's time to the burst (set for the range, without the angle of sight)
    bat.fuzeT = nat === 'shrapnel' ? B.trajectory(qeTab, ci).burstT : null;
    bat.tof = bat.fuzeT ?? B.trajectory(bat.qe, ci).tof;
    for (const p of bat.pieces) {
      const y0 = p.gun.root.rotation.y, q0 = p.gun.qeDeg;
      let dy = yaw - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      // the line: the trail shifted round (handspikes, or the saddle's traverse for a small switch); the
      // elevation is laid by No. 1 at the elevating handwheel, between rounds (src/heavy/drill6.js)
      if (p.drill) p.drill.qeTarget = bat.qe;
      const set = (k) => { p.gun.root.rotation.y = y0 + dy * k; placeRoot(p); if (!p.drill || now) p.gun.setElev(q0 + (bat.qe - q0) * k); p.yaw = p.gun.root.rotation.y; out.moved(p); };
      if (now || !out.ctx) set(1);
      else out.ctx.sched.tween(Math.min(8, 2 + Math.abs(dy) * 20 + Math.abs(bat.qe - q0) * 0.15), set, out.ctx.ease.inOut);
    }
  };
  // the angle of sight, rigid and complementary together: the elevation for which the shell, coming
  // down, passes the target's height dh at distance D, less the elevation for the range on the level
  const sightAngle = (spec, dh, D, ci, qeTab) => {
    const { mv, k } = spec.charges[ci], rigid = Math.atan2(dh, D) * 180 / Math.PI;
    const heightAt = (eDeg) => {
      const e = eDeg * Math.PI / 180, dt = 0.01;
      let vy = mv * Math.sin(e), vz = mv * Math.cos(e), y = spec.muzzleH, z = 0, py = y, pz = 0, t = 0;
      while (z < D && t < 150) {
        const v = Math.hypot(vy, vz), kk = spec.law ? k * spec.law(v) : k;
        vy += (-kk * v * vy - 9.81) * dt; vz += (-kk * v * vz) * dt;
        py = y; pz = z; y += vy * dt; z += vz * dt; t += dt;
        if (vy < 0 && y < dh - 400) break;
      }
      return z >= D ? py + (y - py) * (D - pz) / (z - pz) : -1e4;
    };
    let e = qeTab + rigid;
    for (let i = 0; i < 6; i++) {
      const f = heightAt(e) - dh, f2 = heightAt(e + 0.02) - dh;
      if (Math.abs(f2 - f) < 1e-6) break;
      e -= f * 0.02 / (f2 - f);
    }
    return Number.isFinite(e) ? e - qeTab : rigid;
  };
  const pools = {};
  const projectile = (TY, kind) => { const key = TY.id + kind, pool = pools[key] || (pools[key] = []); return pool.pop() || (() => { const g = new THREE.Group(); const sh = TY.shell(m, kind); g.add(sh); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.userData.pool = pool; return g; })(); };
  // Fire one howitzer: the shell leaves along the bore, with a little scatter, flies through the air of the
  // day and the wind, and bursts on impact; the howitzer recoils and the recuperator runs it back up.
  out.fireOne = (p) => {
    const { shells, fx, audio, craters, sched, hooks = {} } = out.ctx;
    const g = p.gun, TY = p.TY, bat = p.bat;
    g.root.updateMatrixWorld(true);
    const pos = g.muzzle.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(g.recoil.getWorldQuaternion(new THREE.Quaternion()));
    const D2R = Math.PI / 180, across = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    dir.applyAxisAngle(across, gauss() * TY.scatter.elev * D2R).applyAxisAngle(new THREE.Vector3(0, 1, 0), gauss() * TY.scatter.line * D2R).normalize();
    const kind = (p.drill && p.drill.loadedKind) || bat.ammo || 'he';
    const ci = (p.drill && p.drill.loadedCharge != null) ? p.drill.loadedCharge : bat.charge ?? TY.full;
    const ch = TY.spec.charges[ci];
    // shrapnel: the time fuze set for the range by the table (a small scatter in the burst; about one round
    // in ten grazes first and bursts on the ground, as the field guns' do)
    const graze = kind === 'shrapnel' && Math.random() < 0.1;
    const burstTime = kind !== 'shrapnel' || graze ? Infinity : Math.max(0.05, (bat.fuzeT ?? bat.tof) + (Math.random() + Math.random() + Math.random() - 1.5) * 0.06);
    const proj = projectile(TY, kind);
    const s = shells.launch(proj, pos.clone().addScaledVector(dir, 0.5), dir, {
      burstTime, speed: ch.mv * (1 + gauss() * 0.0035) * AIR.mvF, k: ch.k * AIR.rho, law: TY.spec.law || null,
      onBurst: (pt, v) => { s.balls = fx.airburst(pt, v, TY.balls, TY.puff); audio.burst(pt, 'shrapnel'); hooks.onBurst && hooks.onBurst(pt, s); },
      onImpact: (pt, v) => {
        // H.E.: its burst and crater (see TYPES); the chemical shell's small burster only breaks it open
        // and throws out its filling (its crater ASSUMED, as the 4.5-in's); shrapnel on graze, a scrape
        if (kind === 'gas') { fx.gasBurst(pt, TY.gas.size); if (craters) craters.add(pt, TY.gas.crater); audio.burst(pt, 'gas'); }
        else if (kind === 'shrapnel') { s.balls = fx.grazeBurst(pt, v, Math.round(TY.balls * 0.8), TY.puff); if (craters) craters.add(pt, { r: 0.5, d: 0.15 }); audio.burst(pt, 'graze'); }
        else { fx.groundBurst(pt, TY.burst, false, TY.fill); if (craters) craters.add(pt, TY.crater); audio.burst(pt, TY.bang); }
        hooks.onBurst && hooks.onBurst(pt, s);
      },
      onDone: () => proj.userData.pool.push(proj),
    });
    s.from = pos.clone(); s.nature = kind; s.heavy = true; s.unit = TY.prefix; s.tofEst = bat.tof; s.graze = graze;
    s.kindLabel = `${TY.label(kind)} · ${TY.short.toLowerCase()} No. ${p.no}`;
    hooks.onShell && hooks.onShell(s, p);
    fx.muzzleBlast(pos, dir, TY.blast);
    fx.muzzleTrickle && fx.muzzleTrickle(g, TY.blast);
    // the recoil and the run-out (src/util.js). The first round or two recoil short while the gun settles
    // (the 6-in's handbook; for the 60-pr not)
    if (TY.runBack) return runBack(p, TY, ch, pos);
    const n = p.drill ? p.drill.round : 9, short = n <= 1 ? TY.shortFirst[0] : n === 2 ? TY.shortFirst[1] : 1;
    const cyc = recoilCycle(TY.recoil(g.qeDeg) * short, freeRecoil(TY.mass, ch.mv, TY.spec.charges[TY.full].mv), g.qeDeg);
    audio.gun(pos, TY.report, { mv: ch.mv, full: TY.spec.charges[TY.full].mv, stop: cyc.tR, home: cyc.T });
    hooks.onFire && hooks.onFire(pos, p);
    return (async () => {
      // the carriage rocks back on its spade through the recoil and settles; the spade beds in over the first
      // rounds (the rocking is a token: no source describes the wheels lifting; the bedding-in of the spade is
      // the 6-in drill's, and for the 60-pr ASSUMED)
      const lift = TY.lift * Math.PI / 180 * Math.cos(g.qeDeg * Math.PI / 180) ** 2;
      const bed = n <= 1 ? 0.05 : n === 2 ? 0.025 : 0.003, slide0 = p.slide || 0;
      // the jolt: the buffer's pull comes on with the shot and holds through the stroke, so the carriage is
      // thrown up about the spade and back at once, held there till the stroke ends, then settles with a few
      // quick dying shudders (ASSUMED amounts: TYPES.lift; no source measures them)
      const kick = 0.012 * Math.cos(g.qeDeg * Math.PI / 180) ** 2, r = cyc.tR, D = r + 0.65;
      sched.tween(D, (k) => {
        const tt = k * D, on = Math.min(1, Math.sin(Math.PI / 2 * Math.min(1, tt / 0.04)));
        const up = tt < r ? on : Math.exp(-(tt - r) * 6.5) * Math.abs(Math.cos((tt - r) * Math.PI * 4.5));   // (bounces: it can't go below the ground)
        p.jumpA = lift * up;
        p.slide = slide0 + bed * Math.min(1, tt / 0.25) + kick * (tt < r ? on : Math.exp(-(tt - r) * 11));
        placeRoot(p); out.moved(p);
      }, (x) => x).then(() => { p.jumpA = 0; p.slide = slide0 + bed; placeRoot(p); out.moved(p); });
      await sched.tween(cyc.T, (k) => { g.setRecoil(short * cyc.at(k * cyc.T)); out.moved(p); }, (x) => x);
    })();
  };
  // by range and line: a point that far out along the battery's present line (from its centre)
  // A piece with no recoil mechanism (the de Bange): the whole of it runs back on its wheels, its trail
  // ploughing, up the ramps, faster the bigger the charge, and stops; its trail jumps. The detachment runs it
  // up again (src/heavy/drill60.js, runUp).
  const runBack = (p, TY, ch, pos) => {
    const { audio, sched } = out.ctx, g = p.gun, full = TY.spec.charges[TY.full].mv;
    const v0 = freeRecoil(TY.mass, ch.mv, full), vF = freeRecoil(TY.mass, full, full);
    const L = TY.runBack.len * (v0 / vF) ** 2, tR = 2 * L / v0, rise = TY.runBack.rise * L / TY.runBack.len;
    audio.gun(pos, TY.report, { mv: ch.mv, full, stop: tR, home: tR });
    const lift = TY.lift * Math.PI / 180 * Math.cos(g.qeDeg * Math.PI / 180) ** 2, D = tR + 0.6;
    return sched.tween(D, (k) => {
      const tt = k * D, f = tt < tR ? 1 - (1 - tt / tR) ** 2 : 1;
      p.slide = L * f; p.rise = rise * f;
      p.jumpA = lift * (tt < 0.05 ? tt / 0.05 : Math.exp(-(tt - 0.05) * 7) * Math.abs(Math.cos((tt - 0.05) * Math.PI * 4)));
      placeRoot(p); out.moved(p);
    }, (x) => x).then(() => { p.jumpA = 0; p.back = { slide: L, rise }; placeRoot(p); out.moved(p); });
  };
  out.place = (p) => { placeRoot(p); out.moved(p); };
  out.layRange = (bat, yds) => {
    const c = bat.centre, yaw = bat.line0 ?? bat.pieces[0].gun.root.rotation.y, d = yds / PER_M;
    out.lay(bat, { id: '', name: `by range and line, ${Math.round(yds / 25) * 25} ${RANGE.abbr}`, x: c.x - Math.sin(yaw) * d, z: c.z - Math.cos(yaw) * d, look: 70 });
  };
  // deflection: each howitzer's saddle traversed on its trail (4° either way), right +
  out.setDefl = (bat, deg) => {
    bat.defl = THREE.MathUtils.clamp(deg, -4, 4);
    for (const p of bat.pieces) { p.gun.setTrav(bat.defl); out.moved(p); }
  };
  // lay every battery again on its target (the weather report has changed, or corrections were turned on or off)
  out.relay = () => { for (const b of out.batteries) out.lay(b, b.target); };
  // Battery fire: Nos. 1 to 4 in turn from the right, `interval` seconds apart
  // The order goes to each howitzer in turn; its No. 1 gives "Ready" and "Fire" when it is loaded and laid
  // (src/heavy/drill6.js), so a howitzer still loading fires as soon as it is ready.
  out.fire = async (bat, which = 'battery', interval = 10) => {
    if (!out.ctx) return;
    const list = which === 'battery' ? bat.pieces : [bat.pieces[0]];
    for (let i = 0; i < list.length; i++) {
      if (i) await out.ctx.sched.wait(interval);
      list[i].wantFire = true;
    }
  };

  // each frame (after world matrices are up to date): copy moved howitzers into their instances
  out.byId = (id) => out.pieces.find((p) => p.id === id);
  // the charge a battery is firing (with its drag, fitted by ballistics.js)
  out.chargeOf = (bat) => bat.TY.spec.charges[bat.charge ?? bat.TY.full];
  out.update = (dt, cam) => {
    if (out.ctx) for (const p of out.pieces) p.drill.update(dt);
    for (const b of out.batteries) if (b.shellRack) b.shellRack.flush();
    for (const b of out.batteries) b.instancer.update(cam);
  };
  out.moved = (piece) => {
    // the wheels roll as the piece runs back and is run up, or its trail is shifted round
    const r = piece.gun.root, sl = piece.slide || 0;
    if (piece.rolled) rollWheels(piece.gun, sl - piece.rolled.sl, r.rotation.y - piece.rolled.yaw);
    piece.rolled = { sl, yaw: r.rotation.y };
    for (const b of out.batteries) { const k = b.pieces.indexOf(piece); if (k >= 0) b.instancer.dirty[k] = true; } };
  // each howitzer's drill: the service of the piece, round by round, with or without the men drawn
  for (const p of out.pieces) {
    p.drill = new p.TY.Drill(p, m, scene, out); p.drill.qeTarget = p.gun.qeDeg;
    // the sounds of the work at the breech (src/audio.js)
    p.drill.sfx = (kind) => { const a = out.ctx && out.ctx.audio; if (a && a.heavy) a.heavy(kind, p.gun.anchors.breech.getWorldPosition(new THREE.Vector3())); };
  }
  for (const b of out.batteries) out.lay(b, b.target, true);
  // The aiming posts: two for each howitzer, red and white in 1 ft bands, planted out to the front-left in
  // line with its No. 7 dial sight, which No. 3 lays on for line. The 1920 drill has the 6-in laid on
  // aiming posts (with crossheads, a later fitting); where they stood is not given. ASSUMED: about 75° left
  // of the line of fire, 13 and 26 yds off. The sight's eye is below the top of the 5-ft wheel, so posts
  // out to the front-left as the field guns have them would be hidden by it; and at this distance they
  // stand in the gap before the next howitzer, out of its line.
  const posts = new Map(), pg = [], eye = new THREE.Vector3();
  for (const p of out.pieces) {
    p.gun.root.updateMatrixWorld(true);
    p.gun.anchors.sightEye.getWorldPosition(eye);
    const h = p.gun.root.rotation.y + p.TY.posts.ang * Math.PI / 180;
    const pair = p.TY.posts.d.map((d) => { const x = eye.x - Math.sin(h) * d, z = eye.z - Math.cos(h) * d; return new THREE.Vector3(x, H(x, z), z); });
    posts.set(p.id, { near: pair[0], far: pair[1] });
    for (const q of pair) for (let k = 0; k < 6; k++) {
      const seg = new THREE.CylinderGeometry(0.025, 0.025, 0.305, 6).toNonIndexed().translate(q.x, q.y + 0.15 + k * 0.305, q.z);
      const c = k % 2 ? new THREE.Color(0.72, 0.7, 0.66) : new THREE.Color(0.5, 0.06, 0.04);
      const n = seg.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      seg.setAttribute('color', new THREE.BufferAttribute(a, 3));
      seg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      pg.push(seg);
    }
  }
  const pm = new THREE.Mesh(mergeAll(pg), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  pm.castShadow = true; pm.matrixAutoUpdate = false;
  scene.add(pm);
  out.postsFor = (id) => posts.get(id);
  return out;
}

// The position, as on the Somme in 1916: no deep pit; a low sandbag wall round the front and the side
// open to the enemy, planks and baulks of timber underfoot, the trail's end dug in, shells stood up on
// their bases and cartridges in their boxes behind the trail, and a dug-out between the howitzers.
function buildPosition(scene, m, pieces, rand, TY) {
  const lit = (map, color, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 1, metalness: 0, vertexColors: true, ...extra });
  const off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const sand = sandbagTexture(51), spoil = spoilTexture(52, true);
  for (const t of [sand, spoil]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mats = [lit(sand, 0xc8c0b0, off), lit(spoil, MAP.summer ? 0xb8ae9a : 0x948a7a, off)];
  const geos = [], plainG = [], bags = bagLayer(5200 + TY.id.length * 31 + Math.round(pieces[0].x));   // (the sandbags, bag by bag: src/sandbags.js)
  const col = (r, g, b) => new THREE.Color(r, g, b);
  const PLANK = col(0.2, 0.15, 0.1), BAULK = col(0.13, 0.1, 0.07), CRATE = col(0.24, 0.18, 0.11), DARK = col(0.02, 0.018, 0.015);
  const boxAt = (w, h, d, x, y, z, c, ry = 0, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 0.85 + ((i * 7919) % 13) / 45; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    plainG.push(g);
  };
  // shells stood on their bases (instanced)
  const shellParts = bakeObject(TY.shell(m));
  const shells = new Rack(scene, shellParts, pieces.length * 24);
  let nShell = 0;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  for (const p of pieces) {
    const { x, z, yaw } = p, gy = H(x, z);
    const six = TY.id === 'how6';
    const SP = six ? { u: 2.0, w: 2.18 } : TY.runBack ? { u: -2.3, w: 2.5 } : TY.id === 'rim155' ? { u: STACKRIM.x, w: STACKRIM.z } : { u: STACK60.x, w: STACK60.z };
    p.stackPoint = () => { const c0 = Math.cos(yaw), s0 = Math.sin(yaw); return new THREE.Vector3(x + c0 * SP.u + s0 * SP.w, gy, z - s0 * SP.u + c0 * SP.w); };
    const c = Math.cos(yaw), s = Math.sin(yaw);
    // local (u right, w back) → world
    const W = (u, w) => [x + c * u + s * w, z - s * u + c * w];
    if (TY.runBack) { positionBange(p, W, gy, yaw); continue; }
    if (TY.id === 'rim155') { positionRim(p, W, gy, yaw); continue; }
    if (!six) { position60(p, W, gy, yaw); continue; }
    // the sandbag wall: round the front from the right flank to the left, about 2½ ft high, lower at
    // the ends, open behind for the trail, the ammunition and the detachment
    const path = [];
    for (let i = 0; i <= 16; i++) {
      const a = -1.95 + (3.9 * i) / 16;
      path.push(W(Math.sin(a) * 4.6, -Math.cos(a) * 4.6 - 0.6));
    }
    const prof = [[-0.14, 0], [-0.22, 0.68], [-0.5, 0.78], [-1.1, 0.55], [-1.8, 0.15], [-2.2, 0]];
    const hScale = (i) => (i < 2 || i > 14 ? 0.55 : 1);
    const par = strip(path, prof, { mats: [0, 0, 1, 1, 1], lift: 0.005, jitter: 0.1, rand, hScale, uLen: 1.8 });
    geos.push(faceWay(par, prof.length, 2, new THREE.Vector3(0, 1, 0)));
    bags.wall(path.slice(1, -1), [x, z], 0.72);
    bags.wall([path[0], path[1]], [x, z], 0.42).wall([path[15], path[16]], [x, z], 0.42);
    // planks under each wheel, the middle left open: at high elevation the cradle's end and the recoiling
    // breech come down between the trail's brackets nearly to the ground (ASSUMED: the handbook does not
    // describe a platform); and baulks under the trail
    for (let i = 0; i < 8; i++) for (const side of [-1, 1]) {
      const [px, pz] = W(side * 1.06 + (rand() - 0.5) * 0.04, -0.95 + i * 0.27);
      boxAt(1.15, 0.06, 0.24, px, gy + 0.03, pz, PLANK.clone().multiplyScalar(0.8 + rand() * 0.35), -yaw + (rand() - 0.5) * 0.03);
    }
    for (const u of [-0.32, 0.32]) {
      const [px, pz] = W(u, 2.6);
      boxAt(0.25, 0.14, 2.6, px, gy + 0.07, pz, BAULK, -yaw + (u > 0 ? 0.04 : -0.04));
    }
    // the trail's end dug in: a pit for the spade and the earth thrown up behind it
    {
      const [px, pz] = W(0, H6.spadeZ * 0.0254 + 0.35);
      const mound = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.22, 0.55).translate(px, gy, pz);
      mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, gy);
      geos.push(mound);
    }
    // shells stood on their bases, to the right rear of the trail, in rows (P-SEPT15); two dozen
    for (let i = 0; i < 24; i++) {
      const row = Math.floor(i / 8), k = i % 8;
      const [px, pz] = W(1.4 + k * 0.17 + (row % 2) * 0.08, 2.0 + row * 0.18);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28).multiply(up);
      M.compose(new THREE.Vector3(px, gy + 0.005, pz), q, new THREE.Vector3(1, 1, 1));
      const slot = nShell++;
      shells.set(slot, M);
      (p.stack = p.stack || []).push({ slot, m: M.clone(), pos: new THREE.Vector3(px, gy, pz) });
    }
    // No. 9 takes the shell for each round from the stack, the nearest row first; when it is nearly gone
    // more are brought up from the battery's store (not shown) and it is made up again
    p.stackLeft = p.stack.length;
    p.takeShell = () => {
      if (p.stackLeft <= 4) { for (const st of p.stack) shells.set(st.slot, st.m); p.stackLeft = p.stack.length; }
      const st = p.stack[--p.stackLeft];
      shells.set(st.slot, null); shells.dirty = true;
      return st.pos.clone();
    };
    // cartridges in their boxes, to the left rear (ASSUMED: plain wooden boxes; the 1916 packing has not
    // been found), a box open with two cartridges in it
    for (let k = 0; k < 4; k++) {
      const [px, pz] = W(-1.7 - (k % 2) * 0.62, 2.2 + Math.floor(k / 2) * 0.5);
      boxAt(0.56, 0.3, 0.42, px, gy + 0.15, pz, CRATE.clone().multiplyScalar(0.85 + rand() * 0.25), -yaw + (rand() - 0.5) * 0.2);
    }
    {
      const [px, pz] = W(-1.4, 3.3);
      boxAt(0.56, 0.06, 0.42, px, gy + 0.03, pz, CRATE, -yaw + 0.5);
    }
    // a dug-out between this howitzer and the next (to the left)
    if (p.no < 4) {
      const [px, pz] = W(-13.7, 2.0);
      dugout(px, pz, 3.0, 2.4, 1.3, -yaw);
    }
  }
  // The 60-pounder's position, as photographs of 1916–17 show (research-60pdr.md, "Period photographs"):
  // at Dainville in May 1916 (IWM Q 563, Q 564) the emplacement walled with wattle hurdles and screened
  // overhead with branches on poles, logs and planks under the wheels and the trail; in Palestine, batteries
  // firing in the open desert (AWM J06536). The hurdles' size and the screen's form are ASSUMED from the
  // photographs. The shell stands at the left rear, so that it comes up "on the left of the trail" (drill),
  // and the cartridges at the right rear (ASSUMED).
  function position60(p, W, gy, yaw) {
    const WATTLE = col(0.15, 0.11, 0.065), STAKE = col(0.12, 0.09, 0.06), LEAF = col(0.11, 0.15, 0.06);
    // planks under each wheel, logs under the trail
    for (let i = 0; i < 7; i++) for (const ux of TY.wheelX) {
      const [px, pz] = W(ux + (rand() - 0.5) * 0.04, -0.85 + i * 0.27);
      boxAt(0.5, 0.06, 0.24, px, gy + 0.03, pz, PLANK.clone().multiplyScalar(0.8 + rand() * 0.35), -yaw + Math.PI / 2 + (rand() - 0.5) * 0.04);
    }
    for (const u of [-0.25, 0.37]) {
      const [px, pz] = W(u, 2.55);
      const g = new THREE.CylinderGeometry(0.11, 0.12, 1.6, 8).rotateX(Math.PI / 2);
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(-yaw)).translate(px, gy + 0.1, pz);
      const nn = g.toNonIndexed(); const a = new Float32Array(nn.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([BAULK.r, BAULK.g, BAULK.b], i);
      nn.setAttribute('color', new THREE.BufferAttribute(a, 3)); plainG.push(nn);
    }
    // the spade's pit and the earth thrown up behind it
    {
      const [px, pz] = W(0.056, TY.spadeZin * 0.0254 + 0.3);
      const mound = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 0.2, 0.5).translate(px, gy, pz);
      mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, gy);
      geos.push(mound);
    }
    if (!MAP.dry) {
      // wattle hurdles round the flanks and the front corners, about 4 ft high, on stakes
      const hurdle = (u0, w0, u1, w1, hgt) => {
        const [x0, z0] = W(u0, w0), [x1, z1] = W(u1, w1), len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
        boxAt(0.07, hgt, len, (x0 + x1) / 2, gy + hgt / 2, (z0 + z1) / 2, WATTLE.clone().multiplyScalar(0.85 + rand() * 0.3), ry);
        for (let k = 0; k <= Math.round(len / 0.45); k++) { const t = k / Math.round(len / 0.45); boxAt(0.05, hgt + 0.15, 0.05, x0 + (x1 - x0) * t, gy + (hgt + 0.15) / 2, z0 + (z1 - z0) * t, STAKE, ry); }
        for (let k = 1; k < 6; k++) boxAt(0.09, 0.025, len, (x0 + x1) / 2, gy + hgt * k / 6, (z0 + z1) / 2, STAKE.clone().multiplyScalar(0.8), ry);   // the weave
      };
      hurdle(-2.9, -1.6, -2.9, 2.0, 1.25); hurdle(3.0, -1.6, 3.0, 2.0, 1.25);
      hurdle(-2.9, -1.6, -1.6, -2.6, 1.0); hurdle(3.0, -1.6, 1.7, -2.6, 1.0);
      // the screen overhead: four poles, a frame and branches laid on it round the edges, high enough
      // for the muzzle at full elevation (about 3½ m)
      const top = 3.6;
      for (const [u, w] of [[-2.7, -2.2], [2.8, -2.2], [-2.7, 1.8], [2.8, 1.8]]) { const [px, pz] = W(u, w); boxAt(0.1, top, 0.1, px, gy + top / 2, pz, STAKE); }
      for (const [u0, w0, u1, w1] of [[-2.7, -2.2, 2.8, -2.2], [-2.7, 1.8, 2.8, 1.8], [-2.7, -2.2, -2.7, 1.8], [2.8, -2.2, 2.8, 1.8]]) {
        const [x0, z0] = W(u0, w0), [x1, z1] = W(u1, w1);
        boxAt(0.08, 0.08, Math.hypot(x1 - x0, z1 - z0), (x0 + x1) / 2, gy + top, (z0 + z1) / 2, STAKE, Math.atan2(x1 - x0, z1 - z0));
      }
      for (let k = 0; k < 26; k++) {
        const edge = k % 4, t = rand(), [u, w] = edge === 0 ? [-2.7 + 5.5 * t, -2.2] : edge === 1 ? [-2.7 + 5.5 * t, 1.8] : edge === 2 ? [-2.7, -2.2 + 4 * t] : [2.8, -2.2 + 4 * t];
        const [px, pz] = W(u + (rand() - 0.5) * 0.8, w + (rand() - 0.5) * 0.8);
        boxAt(0.9 + rand() * 0.8, 0.12, 0.35 + rand() * 0.3, px, gy + top + 0.08, pz, LEAF.clone().multiplyScalar(0.7 + rand() * 0.5), rand() * 6.28);
      }
    }
    // the shell, stood on its bases at the left rear; a dozen and a half
    for (let i = 0; i < 18; i++) {
      const row = Math.floor(i / 6), k = i % 6;
      const [px, pz] = W(STACK60.x - 0.35 + k * 0.14 + (row % 2) * 0.07, STACK60.z - 0.15 + row * 0.15);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28).multiply(up);
      M.compose(new THREE.Vector3(px, gy + 0.005, pz), q, new THREE.Vector3(1, 1, 1));
      const slot = nShell++;
      shells.set(slot, M);
      (p.stack = p.stack || []).push({ slot, m: M.clone(), pos: new THREE.Vector3(px, gy, pz) });
    }
    p.stackLeft = p.stack.length;
    p.takeShell = () => {
      if (p.stackLeft <= 4) { for (const st of p.stack) shells.set(st.slot, st.m); p.stackLeft = p.stack.length; }
      const st = p.stack[--p.stackLeft];
      shells.set(st.slot, null); shells.dirty = true;
      return st.pos.clone();
    };
    // the cartridges in their cases at the right rear ("Case, powder, metal-lined", 1909: drawn plain)
    for (let k = 0; k < 4; k++) {
      const [px, pz] = W(BOX60.x + (k % 2) * 0.55, BOX60.z + Math.floor(k / 2) * 0.45);
      boxAt(0.5, 0.3, 0.38, px, gy + 0.15, pz, CRATE.clone().multiplyScalar(0.85 + rand() * 0.25), -yaw + (rand() - 0.5) * 0.2);
    }
    if (!MAP.dry && p.no < 4) { const [px, pz] = W(-11.4, 2.4); dugout(px, pz, 3.0, 2.4, 1.3, -yaw); }
  }
  // The de Bange on its wheel belts, as photographs of 1916 show the long 155s: in the open, or under netting
  // and branches, no platform; behind each wheel the two wooden ramps it runs back up; the shell stood on its
  // base at the left rear, the charges in their cases at the right (ASSUMED, as the 60-pr's); a low wall of
  // sandbags round the front (ASSUMED).
  function positionBange(p, W, gy, yaw) {
    for (const ux of TY.wheelX) {
      // a ramp: a wedge 1.6 m long rising to 15 cm, its foot at the tyre (ASSUMED)
      const [px, pz] = W(ux, 1.15);
      const g = new THREE.BoxGeometry(0.34, 0.15, 1.6).toNonIndexed();
      const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) if (pa.getZ(i) < 0 && pa.getY(i) > 0) pa.setY(i, -0.07);
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(-yaw)).translate(px, gy + 0.075, pz);
      const a = new Float32Array(pa.count * 3); for (let i = 0; i < a.length; i += 3) a.set([PLANK.r * 0.5, PLANK.g * 0.5, PLANK.b * 0.5], i);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); plainG.push(g);
    }
    // the trail's groove, ploughed by its running back
    { const [px, pz] = W(0, TY.spade.z + 0.65); boxAt(0.42, 0.03, 1.4, px, gy + 0.005, pz, DARK.clone().lerp(BAULK, 0.6), -yaw); }
    bags.wall(Array.from({ length: 13 }, (_, k) => { const a = -1.2 + k * 0.205; return W(Math.sin(a) * 3.6, -Math.cos(a) * 3.6 + 0.4); }), W(0, 0.4), 0.34, { free: true });
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 8), k = i % 8;
      const [px, pz] = W(-1.7 - k * 0.17 - (row % 2) * 0.08, 2.4 + row * 0.18);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28).multiply(up);
      M.compose(new THREE.Vector3(px, gy + 0.005, pz), q, new THREE.Vector3(1, 1, 1));
      const slot = nShell++;
      shells.set(slot, M);
      (p.stack = p.stack || []).push({ slot, m: M.clone(), pos: new THREE.Vector3(px, gy, pz) });
    }
    p.stackLeft = p.stack.length;
    p.takeShell = () => {
      if (p.stackLeft <= 4) { for (const st of p.stack) shells.set(st.slot, st.m); p.stackLeft = p.stack.length; }
      const st = p.stack[--p.stackLeft];
      shells.set(st.slot, null); shells.dirty = true;
      return st.pos.clone();
    };
    for (let k = 0; k < 4; k++) {
      const [px, pz] = W(1.6 + (k % 2) * 0.55, 2.4 + Math.floor(k / 2) * 0.45);
      boxAt(0.5, 0.3, 0.4, px, gy + 0.15, pz, CRATE.clone().multiplyScalar(0.85 + rand() * 0.25), -yaw + (rand() - 0.5) * 0.2);
    }
  }
  // The Rimailho in its emplacement, as the photographs of 1915–16 show it (Ribécourt; "Un Rimailho en
  // action"): a wall of sandbags round the front, a roof of thatch and branches on poles overhead, clear of the
  // muzzle at 41° (about 2.7 m up); the shell stood on its base at the right rear, the cases in their boxes at
  // the left (ASSUMED); planks under the wheels and a baulk under the spade
  function positionRim(p, W, gy, yaw) {
    const STAKE = col(0.12, 0.09, 0.06), THATCH = col(0.3, 0.25, 0.14), LEAF = col(0.11, 0.15, 0.06);
    for (let i = 0; i < 6; i++) for (const ux of TY.wheelX) {
      const [px, pz] = W(ux + (rand() - 0.5) * 0.04, -0.7 + i * 0.27);
      boxAt(0.42, 0.06, 0.24, px, gy + 0.03, pz, PLANK.clone().multiplyScalar(0.8 + rand() * 0.35), -yaw + Math.PI / 2 + (rand() - 0.5) * 0.04);
    }
    { const [px, pz] = W(0, TY.spade.z - 0.1); boxAt(0.9, 0.14, 0.24, px, gy + 0.05, pz, BAULK, -yaw); }
    bags.wall(Array.from({ length: 13 }, (_, k) => { const a = -1.25 + k * 0.214; return W(Math.sin(a) * 3.3, -Math.cos(a) * 3.3 + 0.5); }), W(0, 0.5), 0.51, { free: true });
    const top = 3.3, U0 = -2.9, U1 = 2.9, F = -2.4, Bk = 2.0;
    for (const [u, w] of [[U0, F], [U1, F], [U0, Bk], [U1, Bk]]) { const [px, pz] = W(u, w); boxAt(0.12, top, 0.12, px, gy + top / 2, pz, STAKE); }
    for (const [u0, w0, u1, w1] of [[U0, F, U1, F], [U0, Bk, U1, Bk], [U0, F, U0, Bk], [U1, F, U1, Bk]]) {
      const [x0, z0] = W(u0, w0), [x1, z1] = W(u1, w1);
      boxAt(0.1, 0.1, Math.hypot(x1 - x0, z1 - z0), (x0 + x1) / 2, gy + top, (z0 + z1) / 2, STAKE, Math.atan2(x1 - x0, z1 - z0));
    }
    for (let k = 0; k < 7; k++) { const u = U0 + (U1 - U0) * (k + 0.5) / 7, [x0, z0] = W(u, F), [x1, z1] = W(u, Bk); boxAt(0.06, 0.06, Math.hypot(x1 - x0, z1 - z0), (x0 + x1) / 2, gy + top + 0.07, (z0 + z1) / 2, STAKE, Math.atan2(x1 - x0, z1 - z0)); }
    for (let k = 0; k < 40; k++) {
      const [px, pz] = W(U0 + rand() * (U1 - U0), F + rand() * (Bk - F));
      boxAt(1.0 + rand() * 0.9, 0.1, 0.5 + rand() * 0.4, px, gy + top + 0.14 + rand() * 0.06, pz, (k % 3 ? THATCH : LEAF).clone().multiplyScalar(0.7 + rand() * 0.5), rand() * 6.28);
    }
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 8), k = i % 8;
      const [px, pz] = W(STACKRIM.x - 0.3 + k * 0.17 + (row % 2) * 0.08, STACKRIM.z + row * 0.18);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28).multiply(up);
      M.compose(new THREE.Vector3(px, gy + 0.005, pz), q, new THREE.Vector3(1, 1, 1));
      const slot = nShell++;
      shells.set(slot, M);
      (p.stack = p.stack || []).push({ slot, m: M.clone(), pos: new THREE.Vector3(px, gy, pz) });
    }
    p.stackLeft = p.stack.length;
    p.takeShell = () => {
      if (p.stackLeft <= 4) { for (const st of p.stack) shells.set(st.slot, st.m); p.stackLeft = p.stack.length; }
      const st = p.stack[--p.stackLeft];
      shells.set(st.slot, null); shells.dirty = true;
      return st.pos.clone();
    };
    for (let k = 0; k < 4; k++) {
      const [px, pz] = W(BOXRIM.x - 0.25 + (k % 2) * 0.5, BOXRIM.z + 0.25 + Math.floor(k / 2) * 0.42);
      boxAt(0.46, 0.3, 0.38, px, gy + 0.15, pz, CRATE.clone().multiplyScalar(0.85 + rand() * 0.25), -yaw + (rand() - 0.5) * 0.2);
    }
  }
  function dugout(x, z, w, d, hgt, ry) {
    const g = H(x, z);
    const walls = new THREE.BoxGeometry(w, hgt, d).rotateY(ry).translate(x, g + hgt / 2 - 0.1, z);
    walls.clearGroups(); walls.addGroup(0, walls.index.count, 0); uvBox(walls, g);
    geos.push(walls);
    const mound = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2 + 0.6, 0.6, d / 2 + 0.6).rotateY(ry).translate(x, g + hgt - 0.15, z);
    mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, g);
    geos.push(mound);
    const c = Math.cos(ry), s = Math.sin(ry), fx = x + s * (d / 2 + 0.03), fz = z + c * (d / 2 + 0.03);
    boxAt(0.75, 0.95, 0.06, fx, g + 0.45, fz, DARK, ry);
  }
  function uvBox(geo, gy) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv || new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i));
      if (ny > 0.6) uv.setXY(i, x / 2.4, z / 2.4); else uv.setXY(i, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? z : x) / 1.8, y - gy);
    }
    geo.setAttribute('uv', uv);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  }
  const group = new THREE.Group();
  for (const [mi, list] of merge(geos)) {
    const mm = new THREE.Mesh(mergeAll(list), mats[mi < 0 ? 1 : mi]);
    mm.castShadow = mm.receiveShadow = true;
    group.add(mm);
  }
  if (plainG.length) {
    const pm = new THREE.Mesh(mergeAll(plainG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    pm.castShadow = pm.receiveShadow = true;
    group.add(pm);
  }
  shells.flush();
  bags.finish(group);
  scene.add(group);
  group.userData.shellRack = shells;
  return group;
}

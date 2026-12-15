// Matériel de 75 mm mle 1897: what main.js needs to know about this gun. Figures from
// docs/french-artillery-sources.md (keys in brackets there); ASSUMED where none was found.
import * as THREE from 'three';
import { aimingPostsStep, layingForLineStep } from '../tutorial.js';
import { buildAmmoPoint } from '../gun.js';
import { build75, buildRound75, buildCaisson75, BY, CHAMBER_Z, RECOIL_LENGTH } from '../fr75.js';
import { toRange } from '../units.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (m) => Math.round(toRange(m));   // metres → the army's unit of range (the drill's ranges are given in metres)

export default {
  id: 'fr75',
  name: '75 mm',
  docTitle: 'Canon de 75',
  title: ['Canon de 75 mm mle 1897', 'Affût mle 1897 · French field artillery'],
  loaderSub: 'French field artillery · 1916',

  build: (m) => build75(m),
  // the ready-use rounds on the ground at the gun's right, as the 18-pr's (the drill takes them from there), and
  // the caisson behind the pit, its rounds going into the niche (src/emplacements.js): tipped up beside the
  // gun was the drill for coming into action in the open (docs/fr75-drill.md, point 4); a position held for
  // weeks kept its rounds in niches, and the caisson stood back
  buildAmmoPoint: (m, tex) => {
    const ap = buildAmmoPoint(m, tex, [{ text: 'CARTOUCHES', size: 24 }, { text: 'DE 75', size: 30 }, { text: 'OBUS A BALLES', size: 20 }]);
    const c = buildCaisson75(m); c.position.set(-3.2, 0, 7.4); c.rotation.y = Math.PI + 0.2; ap.group.add(c);
    return ap;
  },
  loading: 'fixed',                  // shell and brass case in one round (FS-75)
  // the obus spécial n° 5 (phosgene with tin tetrachloride, "collongite"), fired by the 75s at Verdun from
  // February 1916 (docs/fr75-notes.md, "Gas shell"); flown as the H.E. shell, whose body it was
  natures: ['shrapnel', 'he', 'gas'],
  buildRound: buildRound75,
  projectile: (m, kind) => { const sh = buildRound75(m, kind).userData.shell; sh.position.z = 0.32; return sh; },
  BY, CHAMBER_Z,
  loadStandoff: 0.7,
  // the round handed by the déboucheur to the chargeur at the breech, for the rafale (src/piece.js carryIn;
  // docs/fr75-drill.md)
  handOff: true,
  recoilLength: () => RECOIL_LENGTH,
  recoilText: 'the gun runs back about 1.20 m on its rollers.',
  caseRadius: 0.0415, caseMouth: -0.35,
  heBurst: 1.05,                     // about 0.8 kg of melinite against the 18-pr's under a pound of amatol
  // what recoils: the gun, 461 kg with its breech (FS-75), with the piston rod and rollers (ASSUMED 30 kg
  // more); the 7.24 kg shrapnel shell and its 0.69 kg charge of Poudre B (FS-75)
  recoilMass: { kg: 490, shell: 7.24, cord: 0.69 },
  shrapnel: { balls: 290, size: 0.95 },   // 290 balls of 12 g (FS-75)
  dispersion: { mv: 0.003, elev: 0.008, line: 0.035 },   // ASSUMED as the 18-pr's: no French figure found
  crater: { he: { r: 0.95, d: 0.48 }, gas: { r: 0.4, d: 0.12 }, graze: { r: 0.36, d: 0.1 } },   // ASSUMED, scaled from the 18-pr by the filling
  // the gas shell's puff and cloud against the 4.5-in's, by the cube root of the shell's weight (5.3 kg against
  // 15.9: ASSUMED; the 75's held about half a litre, guerredesgaz.fr)
  gasBurst: 0.7,

  // elevation −10° to +19° (HOA-1920 p. 83; FS-75 gives −11° to +18°); traverse 3° each way
  elevMin: -10, elevMax: 19, travMax: 3,
  muzzleH: 1.03, calibH: 1.03,
  // one charge (no reduced charge in 1916; Malandrin discs curved the path instead): shrapnel 530 m/s
  // to 6,800 m, H.E. 585 m/s to 7,900 m (short fuze), both at 19° on the carriage (FS-75; HOA-1920 p. 83)
  charges: [{ name: 'Normale', mv: 530, calib: [6800, 19], he: { mv: 585, calib: [7900, 19] } }],
  defaultCharge: 0,
  startYds: Math.round(toRange(2000) / 25) * 25,
  rangeHint: 'range handwheel, right (tireur)',
  aosHint: 'pointeur, left',
  rangeWord: 'Range drum (metres)',
  tableStep: 0.05,

  labels: {
    barrel: ['Gun', '75 mm · 24 grooves · steel tube and hoops'],
    jacket: ['Jacket', 'carries the rollers the gun recoils on'],
    breech: ['Breech', 'Nordenfelt eccentric screw'],
    lever: ['Breech handle', 'turned 156° to open, from the right'],
    cradle: ['Cradle', 'the recoil cylinders bored in it'],
    shield: ['Shield', 'with a hinged top shield and an apron'],
    sight: ['Collimator', 'mle 1901 · deflection plate and drum'],
    rbar: ['Rocker', 'on the trunnions · carries the sight'],
    rangeDrum: ['Range drum', 'metres · set by the tireur'],
    elevWheel: ['Angle-of-site handwheel', 'pointeur · ±13°'],
    travWheel: ['Traversing handwheel', 'pointeur · 3° each side'],
    elevScrew: ['Range screw', 'telescopic · rocker to cradle'],
    trail: ['Trail', 'one box girder'],
    spade: ['Trail spade', null],
    wheel: ['Wheel', '1.334 m · steel naves'],
    abatage: ['Abatage', 'a brake shoe under each wheel, with its spade'],
    seat: ['Axle seats', 'pointeur left, tireur right'],
  },
  cutLabels: {
    block: ['Breech block', 'a threaded cylinder below the bore'],
    buffer: ['Recoil cylinder', 'oil forced through ports by the piston'],
    recuperator: ['Recuperator', 'air at 150 kg/cm² behind a floating diaphragm'],
    firingPin: ['Hammer', 'struck by the lanyard'],
  },
  ammoLabel: ['Fixed ammunition', '7.24 kg shrapnel · 5.3 kg H.E. · special (gas) shell · brass case', [1.85, 0.3, 1.9]],

  viewNames: { drum: 'Range drum', sight: 'Collimator' },
  views: {
    overview: () => [V(-3.4, 2.4, -2.4), V(0.1, 0.8, 0.4)],
    breech: () => [V(1.0, 1.6, 2.05), V(0.0, 1.0, 0.7)],
    side: () => [V(-3.8, 1.3, 0.4), V(0, 0.9, 0.2)],
    front: () => [V(1.5, 2.2, -3.8), V(0, 1.0, -0.5)],
    sights: () => [V(-1.1, 1.35, 0.95), V(-0.24, 1.0, 0.1)],
    drum: () => [V(0.95, 1.3, 0.95), V(0.25, 0.86, 0.36)],
    leftside: () => [V(-1.5, 1.7, 1.3), V(-0.2, 0.95, -0.1)],
    crew: () => [V(4.9, 3.0, 6.0), V(0.7, 0.6, 1.2)],
    posts: () => [V(3.4, 3.4, 5.2), V(-10, 0.6, -19)],
    rearhigh: () => [V(0.4, 3.0, 4.2), V(0, 0.9, -2.5)],
    angles: () => [V(-3.7, 1.5, -1.3), V(-0.7, 1.1, -1.3)],
    wheels: () => [V(-2.0, 1.0, -1.6), V(-0.6, 0.3, 0.1)],
  },
  eyes: {
    sight: { eye: (g) => g.sightEye, aim: (g) => g.rbar, fov: 10, near: 0.02, note: 'Collimator mle 1901' },
    bore: { eye: (g) => g.boreEye, aim: (g) => g.boreAim, fov: 24, near: 0.004, note: 'Down the bore from the open breech' },
  },

  loadCaption: (ammo, fuze) => (ammo === 'he' ? 'Obus explosif, fusée instantanée — Chargez !' : ammo === 'gas' ? 'Obus spécial n° 5, fusée instantanée — Chargez !' : `Obus à balles, débouchoir ${fuze} — Chargez !`),

  // The tour: the gun's mechanism (its detachment comes later)
  steps: ({ fireWithCam }) => [
    {
      title: 'The 75',
      body: '<p>The first field gun with a long recoil on its carriage.</p>',
      run: async (d) => {
        await d.say('The <b>75 mm modèle 1897</b>. On firing, the gun runs back about 1.20 m on its <b>cradle</b> and returns; the carriage does not move.');
        d.labels(['barrel', 'cradle', 'shield', 'trail']); await d.cam('overview');
        await d.say('So the gun stays laid from round to round, and the detachment can stay close behind the <b>shield</b>. Earlier field guns ran back several feet and had to be pushed up and relaid after every shot.');
      },
    },
    {
      title: 'Three spades',
      body: '<p>What holds the carriage still.</p>',
      run: async (d) => {
        await d.say('In action the 75 stands on its <b>abatage</b>: a brake shoe dropped under each wheel, each with a small spade of its own, as well as the <b>trail spade</b>.');
        d.labels(['abatage', 'spade', 'wheel']); await d.cam('wheels');
        await d.say('For small changes of line the carriage slides along its threaded axle and pivots on the trail spade, <b>3° each way</b>: one wheel rolls forward on its shoe and the other back.');
        d.labels(['travWheel', 'wheel']); d.setDefl(2.5); await d.laid();
        d.setDefl(0); await d.laid();
      },
    },
    {
      title: 'Two layers, seated',
      body: '<p>The pointeur and the tireur, on seats on the axle.</p>',
      run: async (d) => {
        await d.say('On the left, the <b>pointeur</b> keeps the <b>collimator</b> on the aiming point, for line and for the angle of site.');
        d.labels(['sight', 'elevWheel', 'travWheel', 'seat']); await d.cam('sights');
        await d.say('This is his view through it: a collimator, not a telescope.');
        d.eye('sight');
        await d.say('On the right, the <b>tireur</b> sets the range on the <b>range drum</b>, in metres. He also works the breech and fires the gun.');
        d.labels(['rangeDrum', 'lever']); await d.cam('drum');
      },
    },
    aimingPostsStep(),
    layingForLineStep(2),
    {
      title: 'The rocker',
      body: '<p>An independent line of sight.</p>',
      run: async (d) => {
        await d.say('The sight rides on a <b>rocker</b> on the trunnions. The pointeur tilts the rocker with the gun on it for the angle of site.');
        d.labels(['rbar', 'elevWheel']); d.show('horizon', 'sight', 'bore'); await d.cam('angles');
        await d.say('The tireur’s range handwheel drives a <b>telescopic screw</b> between the rocker and the cradle: it lifts the gun alone, so the sight does not move.');
        d.labels(['rbar', 'elevScrew', 'rangeDrum']); d.show('horizon', 'sight', 'bore', 'range'); d.setRange(M(4000)); await d.laid();
        d.setRange(M(2400)); await d.laid();
      },
    },
    {
      title: 'The breech',
      body: '<p>One movement of the handle.</p>',
      run: async (d) => {
        await d.say('The <b>Nordenfelt breech</b>: a threaded cylinder, its axis below the bore, with a hole through it. The handle on top turns it through 156° until the hole lines up with the chamber.');
        d.labels(['breech', 'lever']); await d.cam('breech');
        await d.say('The round goes in through the hole, and turning the handle back closes it. As it opens, the extractor throws out the empty case.');
      },
    },
    {
      title: 'Fire',
      body: '<p>The recoil, and the run back.</p>',
      action: { label: 'Follow a round', fn: () => fireWithCam() },
      run: async (d) => {
        await d.say('The tireur pulls the lanyard. The gun recoils on its rollers against the oil in the <b>recoil cylinder</b>, and the air in the <b>recuperator</b> beneath it drives it back.');
        d.labels(['cradle', 'barrel']); const firing = d.fire(); await d.cam('side'); await firing;
        await d.say('The system was secret until after the war. <b>Follow a round</b> fires another and rides with the shell.');
        d.labels([]); await d.cam('overview');
      },
    },
  ],
};

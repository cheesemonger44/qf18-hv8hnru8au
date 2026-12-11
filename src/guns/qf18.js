// Ordnance, QF 18-pr Mk II: what main.js needs to know about this gun.
import * as THREE from 'three';
import { detachmentStep, aimingPostsStep, layingForLineStep, afterRoundStep } from '../tutorial.js';
import { buildGun, buildRound, buildAmmoPoint, BY, CHAMBER_Z, RECOIL_LENGTH } from '../gun.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default {
  id: 'qf18',
  name: '18-pounder',
  docTitle: 'QF 18-Pounder',
  title: ['Ordnance, Q.F. 18-pr. Mk II', 'on Carriage, Field, Mk I · “A” Sub-section, Royal Field Artillery'],
  loaderSub: 'Royal Field Artillery · mid-war',

  build: buildGun,
  buildAmmoPoint,
  loading: 'fixed',                 // shell and cartridge in one round
  buildRound,
  projectile: (m, kind) => { const sh = buildRound(m, kind).userData.shell; sh.position.z = 0.35; return sh; },
  BY, CHAMBER_Z,
  loadStandoff: 0.78,
  recoilLength: () => RECOIL_LENGTH,
  recoilText: 'the barrel runs back 41 in.',
  caseRadius: 0.046, caseMouth: -0.29,
  heBurst: 1,
  // what recoils (docs/recoil-notes.md): the gun, 9 cwt, with the buffer cylinder and half the spring case
  // (ASSUMED 50 kg more); the 18½ lb shell; the full charge, 1 lb 8.8 oz of cordite
  recoilMass: { kg: 510, shell: 8.39, cord: 0.694 },
  shrapnel: { balls: 375, size: 1 },   // (the burst's puff: the size the others are scaled from)
  // round-to-round scatter (standard deviations): muzzle velocity (fraction), jump in elevation and line (degrees)
  dispersion: { mv: 0.003, elev: 0.008, line: 0.035 },
  // craters (radius, depth in metres): H.E. with under a pound of filling; shrapnel bursting on graze
  crater: { he: { r: 0.9, d: 0.45 }, graze: { r: 0.38, d: 0.1 } },

  elevMin: -5, elevMax: 16, travMax: 4.5,
  muzzleH: 1.13, calibH: 1.1,
  // one charge; drag calibrated so 16° gives the tabulated 6,525 yds
  charges: [{ name: 'Full', mv: 492, calib: [5966, 16] }],
  defaultCharge: 0,
  startYds: 2175,
  rangeHint: 'range drum, right',
  aosHint: 'layer, left',
  rangeWord: 'Range drum',
  tableStep: 0.05,

  labels: {
    barrel: ['Barrel', '3.3 in bore · 18-groove rifling'],
    breech: ['Breech ring', 'single-motion interrupted screw'],
    lever: ['Breech lever', null],
    cradle: ['Cradle', 'the gun recoils in guides beneath it'],
    springCase: ['Spring case', 'buffer & running-out springs, above the barrel · rope-wound'],
    shield: ['Shield', 'steel plate, splinter-proof'],
    sight: ['Dial sight', 'No. 7, for laying on an aiming point'],
    rbar: ['Rocking-bar sight', 'open sights & telescope · independent line of sight'],
    rangeDrum: ['Range drum', 'hundreds of yards · set on the right'],
    elevWheel: ['Elevating handwheel', 'layer · angle of sight'],
    travWheel: ['Traversing handwheel', '4½° each side'],
    elevScrew: ['Elevating screw', 'double-ended · −5° to +16°'],
    trail: ['Pole trail', 'tubular steel'],
    spade: ['Trail spade', null],
    wheel: ['Wheel', '4 ft 8 in · 12 spokes'],
  },
  cutLabels: {
    threads: ['Interrupted screw', '3 threaded sectors · ⅙ turn unlocks'],
    firingPin: ['Firing pin & mainspring', 'cocked as the breech opens'],
    extractor: ['Extractor', 'throws out the empty case'],
    buffer: ['Buffer & springs', 'telescope back out of the spring case on recoil'],
  },
  ammoLabel: ['Fixed ammunition', '18½ lb shell · brass case', [1.85, 0.3, 1.9]],

  viewNames: { drum: 'Range drum' },
  views: {
    overview: () => [V(-3.5, 2.5, -2.3), V(0.1, 0.8, 0.45)],   // (inside the emplacement's parapet)
    breech: () => [V(1.0, 1.6, 2.15), V(0.0, 1.03, 0.75)],
    side: () => [V(-3.9, 1.4, 0.7), V(0, 0.9, 0.45)],   // (inside the emplacement's parapet)
    front: () => [V(1.5, 2.3, -3.7), V(0, 1.1, -0.5)],
    sights: () => [V(-1.2, 1.41, 1.05), V(-0.33, 1.05, 0.28)],
    drum: () => [V(0.95, 1.35, 0.95), V(0.30, 0.99, 0.33)],
    leftside: () => [V(-1.55, 1.78, 1.35), V(-0.2, 1.03, -0.15)],
    crew: () => [V(4.9, 3.0, 6.0), V(0.7, 0.6, 1.2)],
    posts: () => [V(3.4, 3.4, 5.2), V(-10, 0.6, -19)],   // out to the aiming posts, front-left
    rearhigh: () => [V(0.4, 3.0, 4.2), V(0, 0.9, -2.5)],
    angles: () => [V(-3.7, 1.6, -1.45), V(-0.7, 1.2, -1.45)],   // broadside, for the lines drawn on the gun
  },
  eyes: {
    sight: { eye: (g) => g.sightEye, aim: (g) => g.rbar, fov: 9, near: 0.02, note: 'No. 7 Dial Sight' },
    scope: { eye: (g) => g.scopeEye, aim: (g) => g.rbar, fov: 12, near: 0.02, note: 'Telescopic sight' },
    open: { eye: (g) => g.openEye, aim: (g) => g.rbar, fov: 24, near: 0.01, note: 'Open sights: notch and foresight' },
    bore: { eye: (g) => g.boreEye, aim: (g) => g.recoil, fov: 24, near: 0.004, note: 'Down the bore from the open breech' },
  },

  loadCaption: (ammo, fuze) => (ammo === 'he' ? 'H.E., percussion — Load!' : `Shrapnel, fuze ${fuze} — Load!`),

  // The tutorial: each step's script shows what it is about (src/tutorial.js, director() in main.js)
  steps: ({ fireWithCam }) => [
    detachmentStep([
      ['no1', '<b>No. 1</b>, the sergeant, commands the gun and gives the signal to fire.'],
      ['no3', '<b>No. 3</b>, the layer, kneels at the sights on the left. He lays the gun and fires it.'],
      ['no2', '<b>No. 2</b>, on the right, sets the range on the range drum, and opens the breech after each round.'],
      ['no4', '<b>No. 4</b>, the loader, carries each round to the breech, pushes it home and closes the breech.'],
      ['no5', '<b>No. 5</b> sets the fuze on each round, for the range.'],
      ['no6', '<b>No. 6</b> brings up the ammunition and lays it out.'],
    ], 'The orders come by telephone. The No. 1 repeats them to the detachment, and each man answers as he carries them out: watch the words over their heads.'),
    {
      title: 'Two men lay the gun',
      body: '<p>The 18-pounder was laid by two men at once.</p>',
      crew: true,
      run: async (d) => {
        await d.say('The <b>layer</b>, on the left, keeps the sights on the target, moving the gun for line and for the angle of sight.');
        d.labels(['no3', 'elevWheel', 'travWheel']); await d.man('no3');
        await d.say('<b>No. 2</b>, on the right, sets the range on the <b>range drum</b>.');
        d.labels(['no2', 'rangeDrum']); await d.man('no2');
        await d.say('The sights ride on a <b>rocking bar</b>, apart from the gun, so neither man upsets the other’s work: the <b>independent line of sight</b>. The next steps show how.');
        d.labels(['rbar', 'rangeDrum', 'elevWheel']); await d.cam('overview');
      },
    },
    {
      title: 'The rocking-bar sight',
      body: '<p>The sights the layer works with, and what carries them.</p>',
      run: async (d) => {
        await d.say('The <b>rocking bar</b> is pivoted at its front on an extension of the left trunnion, the axis the gun itself elevates about.');
        d.labels(['rbar']); await d.cam('sights');
        await d.say('It carries open sights and a telescope, for a target the layer can see. This is the view through the telescope.');
        d.eye('scope');
        await d.say('Outboard of it, the <b>No. 7 dial sight</b>, for laying on aiming posts or a distant aiming point when the target is out of sight.');
        d.labels(['sight', 'rbar']); await d.cam('sights');
        await d.say('A rod links the back of the bar to the layer’s <b>elevating gear</b>, so when he turns his handwheel the bar and the gun move together. No. 2’s range gear moves the gun alone.');
        d.labels(['rbar', 'elevWheel', 'elevScrew', 'rangeDrum']);
      },
    },
    aimingPostsStep(),
    layingForLineStep(2.5),
    afterRoundStep(),
    {
      title: 'Angle of sight',
      body: '<p>When the target is higher or lower than the gun.</p>',
      run: async (d) => {
        await d.say('Three lines from the trunnions: the <b>horizontal</b>, the <b>line of sight</b> (the way the rocking bar points) and the <b>axis of the bore</b>.');
        d.labels(['rbar']); d.show('horizon', 'sight', 'bore'); await d.cam('angles');
        await d.say('Say the target stands 4° above the gun. The layer turns his <b>elevating handwheel</b>: bar and gun rise together, through the <b>angle of sight</b>.');
        d.labels(['elevWheel', 'rbar']); d.show('horizon', 'sight', 'bore', 'aos'); d.setAOS(4); await d.laid();
        await d.say('For a target below the gun, the same downwards.');
        d.setAOS(-2); await d.laid();
        await d.say('This ground is flat, so here the angle of sight goes back to nothing.');
        d.setAOS(0); await d.laid();
      },
    },
    {
      title: 'Setting the range',
      body: '<p>No. 2 puts on the range.</p>',
      run: async (d) => {
        await d.say('No. 2 turns his handwheel until the <b>range drum</b> reads the ordered range: 3,500 yards.');
        d.labels(['rangeDrum']); await d.cam('drum'); d.setRange(3500); await d.laid();
        await d.say('His gear has tilted the gun up against the rocking bar; the sights haven’t moved.');
        d.labels(['rbar']); d.show('horizon', 'sight', 'bore'); await d.cam('angles');
        await d.say('The angle between the line of sight and the bore is the <b>elevation for the range</b>. Added to the angle of sight, it makes the <b>quadrant elevation</b>, the bore’s angle above the horizontal.');
        d.show('horizon', 'sight', 'bore', 'range', 'qe');
      },
    },
    {
      title: 'Independent line of sight',
      body: '<p>Why the sights ride on a bar of their own.</p>',
      run: async (d) => {
        await d.say('Now the range comes down to 2,000 yards. Watch the lines: the bore drops, the line of sight stays where it is.');
        d.labels(['rbar', 'rangeDrum']); d.show('horizon', 'sight', 'bore', 'range'); await d.cam('angles');
        d.setRange(2000); await d.laid();
        await d.say('Through the dial sight, as the range goes back up to 3,500: the picture doesn’t move.');
        d.show(); d.eye('sight'); await d.wait(1); d.setRange(3500); await d.laid();
        await d.say('So the layer stays on his mark while No. 2 changes the range, and the gun is ready the moment both report.');
        d.show('horizon', 'sight', 'bore', 'range'); await d.cam('angles');
      },
    },
    {
      title: 'Fuze, load, fire',
      body: '<p>One round, from its path to its firing.</p>',
      crew: true,
      action: { label: 'Follow a round', fn: () => fireWithCam() },
      run: async (d) => {
        d.setRange(3500);
        await d.say('The shell’s path from this laying, its <b>trajectory</b>: out to 3,500 yards, the burst just short of the target. Drawn to scale, a gun’s path is flat, never much over 300 feet up.');
        d.arc(true); await d.cam([new THREE.Vector3(-950, 230, 80), new THREE.Vector3(0, 50, -1350)], 2.6, 50);
        await d.say(d.piece.ammo === 'shrapnel'
          ? 'Closer, where it comes down: the shell bursts short of the target and a little above it, and its bullets carry on down the line of its path.'
          : 'Closer, where it comes down: the angle it strikes at, and its speed, are marked where it lands.');
        await d.fallView();
        await d.say('<b>No. 5</b> sets the fuze from the range, so the shrapnel bursts at that point: a little short of the target and above it.');
        d.arc(false); d.labels(['no5']); await d.man('no5');
        await d.say('<b>No. 4</b> carries the round to the breech and pushes it home. The breech is closed, the layer reports ready, the <b>No. 1</b> drops his arm, and the layer fires.');
        d.labels(['no4', 'no1']); const firing = d.fire(); await d.cam('breech'); await firing;
        await d.say('The barrel recoils and runs out again, No. 2 opens the breech and the empty case is thrown out. <b>Follow a round</b> fires another and rides with the shell.');
        d.labels([]); await d.cam('overview');
      },
    },
  ],
};

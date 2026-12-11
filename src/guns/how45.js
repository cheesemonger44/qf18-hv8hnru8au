// Ordnance, QF 4.5-inch Howitzer Mk I: what main.js needs to know about this piece.
import * as THREE from 'three';
import { detachmentStep, aimingPostsStep, layingForLineStep, afterRoundStep } from '../tutorial.js';
import { buildHowitzer, buildHowAmmoPoint, buildShell, buildCartridge, BY, CHAMBER_Z, SHELL_SEAT_Z, recoilLength, QUICK_LOAD } from '../howitzer.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Range table (4.5-in. How. Mk II, worn gun): muzzle velocity and maximum range for each charge.
// Drag is calibrated per charge so 45° reaches the tabulated maximum.
const CHARGES = [
  { name: '1', mv: 550 * 0.3048, maxYds: 2700 },
  { name: '2', mv: 630 * 0.3048, maxYds: 3300 },
  { name: '3', mv: 700 * 0.3048, maxYds: 3900 },
  { name: '4', mv: 820 * 0.3048, maxYds: 4900 },
  { name: '5', mv: 1000 * 0.3048, maxYds: 6600 },
].map((c) => ({ ...c, calib: [c.maxYds / 1.0936, 45] }));

export default {
  id: 'how45',
  name: '4.5-inch howitzer',
  docTitle: 'QF 4.5-inch Howitzer',
  title: ['Ordnance, Q.F. 4.5-in. Howitzer Mk I', 'on Carriage, Field, Mk I · Royal Field Artillery (Howitzer Battery)'],
  loaderSub: 'Royal Field Artillery · mid-war',

  build: buildHowitzer,
  buildAmmoPoint: buildHowAmmoPoint,
  loading: 'separate',              // shell rammed first, then the cartridge
  natures: ['shrapnel', 'he', 'gas'],   // gas shell: the howitzer's alone among the field pieces here
  buildShell, buildCartridge,
  projectile: (m, kind) => { const g = new THREE.Group(); const sh = buildShell(m, kind); sh.position.z = 0.21; g.add(sh); return g; },
  BY, CHAMBER_Z, SHELL_SEAT_Z,
  loadStandoff: 0.69,
  ejectAt: 0.95,                    // the extractor is kicked at the end of the block's travel
  quickLoad: QUICK_LOAD,            // to open, the cradle is first brought down to the loading position
  breechOpenS: 1.6, breechCloseS: 1.3,   // (seconds: cradle down and block out; block in and cradle up)
  recoilLength,
  caseRadius: 0.064, caseMouth: -0.086,
  // what recoils (docs/recoil-notes.md): the howitzer and breech, 972 lb, with the buffer cylinder and the
  // compressor (ASSUMED 60 kg more); the 35 lb shell; the full charge ASSUMED 1.1 lb of cordite (the 18-pr's
  // and the 6-in's give about the same muzzle energy for each pound)
  recoilMass: { kg: 500, shell: 15.88, cord: 0.5 },
  heBurst: 1.45,                    // 4.3 lb of amatol against the 18-pr's much smaller H.E. filling
  // shrapnel: about 490 balls (a Great War Forum account of one; ASSUMED), the puff by the cube root of the
  // shell's weight against the 18-pr's (35 lb against 18½: ASSUMED)
  shrapnel: { balls: 490, size: 1.24 },
  dispersion: { mv: 0.0035, elev: 0.02, line: 0.05 },   // round-to-round scatter (s.d.): velocity fraction, degrees
  crater: { he: { r: 1.5, d: 0.95 }, gas: { r: 0.55, d: 0.18 }, graze: { r: 0.45, d: 0.12 } },   // metres: radius and depth

  elevMin: -5, elevMax: 45, travMax: 3,
  muzzleH: 1.14, calibH: 1.14,     // the bore 3 ft 9 in. up
  charges: CHARGES,
  defaultCharge: 2,
  startYds: 3000,
  rangeHint: 'from the range table',
  aosHint: 'sight clinometer',
  rangeWord: 'Range',
  tableStep: 0.1,
  hideEyes: ['scope', 'open'],

  labels: {
    barrel: ['Barrel', '4.5 in bore · 32 grooves · 13.4 calibres'],
    breech: ['Breech', 'a square block sliding across the jacket'],
    lever: ['Breech mechanism lever', 'one pull to open, one thrust to close'],
    cradle: ['Cradle', 'buffer, running-out springs & cut-off gear'],
    shield: ['Shield', 'leaning back over the breech; the upper part folds'],
    sight: ['Dial sight', 'No. 7'],
    carrier: ['Sight carrier', 'reciprocating · elevation drum in degrees'],
    clino: ['Sight clinometer', 'angle of sight'],
    elevWheel: ['Elevating handwheel', '−5° to +45°'],
    travWheel: ['Traversing handwheel', '3° each side'],
    arc: ['Elevating arc', null],
    ql: ['Quick-loading gear', 'frees the cradle to come down level to load'],
    trail: ['Box trail', 'open between the cheeks for the breech'],
    spade: ['Trail spade', null],
    wheel: ['Wheel', '4 ft 8 in · 12 spokes'],
  },
  cutLabels: {
    block: ['Sliding block', 'drawn out to the right by the lever’s cam'],
    firingPin: ['Striker & mainspring', 'cocked as the block opens'],
    extractor: ['Extractor', 'kicked by the block at the end of its travel'],
    charge: ['Cartridge', 'core charge + increments'],
    cutoff: ['Cut-off gear', 'a cam on the capsquare turns the buffer’s piston: 40 in. of recoil level, 20 in. at 45°'],
    springs: ['Running-out springs', 'three, round the buffer · pressed up by the recoil, they run the howitzer out'],
  },
  ammoLabel: ['Separate ammunition', '35 lb shell · cartridge, 5 charges', [1.95, 0.32, 2.2]],

  viewNames: { drum: 'Sight carrier' },
  views: {
    overview: () => [V(-3.6, 2.7, -2.5), V(0.1, 0.95, 0.45)],   // (inside the emplacement's parapet)
    breech: () => [V(1.3, 1.9, 1.2), V(0.0, 1.0, 0.52)],   // clear of the man standing behind the lever
    side: () => [V(-3.9, 1.55, 0.9), V(0, 1.0, 0.45)],   // (inside the emplacement's parapet)
    front: () => [V(1.6, 2.5, -3.8), V(0, 1.1, -0.6)],
    sights: () => [V(-1.3, 1.6, 1.0), V(-0.38, 1.35, 0.1)],
    drum: () => [V(-1.05, 1.45, 0.95), V(-0.38, 1.16, 0.18)],
    leftside: () => [V(-1.8, 2.0, 1.5), V(-0.2, 1.2, -0.1)],
    crew: () => [V(4.9, 3.0, 6.0), V(0.7, 0.6, 1.2)],
    posts: () => [V(3.4, 3.4, 5.2), V(-10, 0.6, -19)],   // out to the aiming posts, front-left
    rearhigh: () => [V(0.4, 3.2, 4.3), V(0, 0.9, -2.5)],
    highangle: () => [V(-3.0, 1.3, 2.3), V(0, 0.85, 0.55)],
    angles: () => [V(-3.7, 1.75, -1.45), V(-0.7, 1.75, -1.45)],   // broadside, for the lines drawn on the gun
    anglesHigh: () => [V(-3.7, 2.0, -1.45), V(-0.7, 2.2, -1.45)],   // the same, for high angles
  },
  eyes: {
    sight: { eye: (g) => g.sightEye, aim: (g) => g.sightAim, fov: 9, near: 0.02, note: 'No. 7 Dial Sight' },
    bore: { eye: (g) => g.boreEye, aim: (g) => g.recoil, fov: 24, near: 0.004, note: 'Down the bore from the open breech' },
  },

  loadCaption: (ammo, fuze, charge) => (ammo === 'he' ? `H.E., charge ${charge} — Load!`
    : ammo === 'gas' ? `Gas shell, charge ${charge}, percussion — Load!` : `Shrapnel, charge ${charge}, fuze ${fuze} — Load!`),

  // The tutorial: each step's script shows what it is about (src/tutorial.js, director() in main.js)
  steps: ({ fireWithCam }) => [
    detachmentStep([
      ['no1', '<b>No. 1</b>, the sergeant, commands the howitzer and gives the signal to fire.'],
      ['no3', '<b>No. 3</b>, the layer, lays it from the left and fires it.'],
      ['no2', '<b>No. 2</b> works the breech.'],
      ['no4', '<b>No. 4</b> loads: the shell first, then the cartridge.'],
      ['no5', '<b>No. 5</b> sets the fuzes on the shells.'],
      ['no6', '<b>No. 6</b> brings up the shells and cartridges, and takes out the increments the charge doesn’t need.'],
    ], 'The orders come by telephone. The No. 1 repeats them to the detachment, and each man answers as he carries them out: watch the words over their heads.'),
    {
      title: 'One man lays the howitzer',
      body: '<p>The howitzer was laid by one man, from the left.</p>',
      crew: true,
      run: async (d) => {
        await d.say('The <b>layer</b> has everything to hand on the left: the dial sight, both handwheels and the lanyard.');
        d.labels(['no3', 'elevWheel', 'travWheel']); await d.man('no3');
        await d.say('There is no second man for the range. The <b>dial sight</b> sits on a <b>sight carrier</b>: he sets the elevation on the carrier himself, then lays the howitzer to match it.');
        d.labels(['sight', 'carrier', 'elevWheel']); await d.cam('sights');
      },
    },
    {
      title: 'Why a howitzer',
      body: '<p>A heavier shell, fired high, so it comes down steeply.</p>',
      run: async (d) => {
        d.setCharge(2);
        await d.say('It throws a 35 lb shell more slowly than the 18-pounder, at up to 45°.');
        d.labels(['barrel']); d.show('horizon', 'bore', 'qe'); await d.cam('anglesHigh');
        d.setRange(d.rangeMax()); await d.laid();
        await d.say('So the shell comes down steeply: into trenches, sunken roads and the far side of hills. This is its <b>trajectory</b> at that elevation.');
        d.show(); d.arc(true); await d.cam([new THREE.Vector3(-950, 400, 80), new THREE.Vector3(0, 430, -1500)], 2.6, 50);
        await d.say('Closer, where it comes down: the angle it strikes at is marked where it lands, steep enough to drop into a trench.');
        await d.fallView(320);
        await d.say('Shell and cartridge are loaded separately. The cartridge holds a <b>core charge and four increments</b>; for a shorter range the unwanted increments are taken out, and the howitzer can choose how steeply to fire.');
        d.arc(false); await d.cam([new THREE.Vector3(3.0, 1.3, 3.4), new THREE.Vector3(2.0, 0.1, 2.06)]);
        d.setRange(3000);
      },
    },
    aimingPostsStep(),
    layingForLineStep(2.5),
    afterRoundStep(),
    {
      title: 'Elevation on the sight carrier',
      body: '<p>The layer sets the elevation on his sight, then lays the howitzer to it.</p>',
      run: async (d) => {
        await d.say('From the range table he finds the <b>quadrant elevation</b> for 3,600 yards, and sets it on the elevation drum of the <b>sight carrier</b>, in degrees.');
        d.labels(['carrier', 'sight']); await d.cam('drum'); d.setRange(3600); await d.wait(1.6);
        await d.say('Setting the drum tilted the sight down on its carrier. He elevates the howitzer until the sight is level again: then the bore stands at that quadrant elevation.');
        d.labels(['carrier', 'elevWheel']); d.show('horizon', 'sight', 'bore', 'qe'); await d.cam('angles'); await d.laid();
      },
    },
    {
      title: 'Laying back on',
      body: '<p>The same thing, seen through the sight.</p>',
      run: async (d) => {
        await d.say('Through the dial sight. The drum is set for 2,600 yards: the sight tips, and the picture jumps off the aiming point…');
        d.eye('sight'); await d.wait(1); d.setRange(2600); await d.wait(1.2);
        await d.say('…and comes back onto it as the layer brings the howitzer down. When the picture is back where it was, the barrel carries exactly the elevation on the drum.');
        await d.laid();
      },
    },
    {
      title: 'Angle of sight',
      body: '<p>When the target is above or below the howitzer.</p>',
      run: async (d) => {
        await d.say('The angle of sight is set on the <b>sight clinometer</b>, and the layer lays its bubble level. Here, +3°: the bore rises with it.');
        d.labels(['clino']); d.show('horizon', 'sight', 'bore', 'aos', 'qe'); await d.cam('angles');
        d.setAOS(3); await d.laid();
        await d.say('This ground is flat, so here it goes back to nothing.');
        d.setAOS(0); await d.laid();
      },
    },
    {
      title: 'High angle, short recoil',
      body: '<p>Fired at over 40°, in slow motion.</p>',
      run: async (d) => {
        const p = d.piece;
        await d.say('Laid for its longest range on this charge, the howitzer is at over 40°.');
        d.labels(['trail', 'cradle']); await d.cam('highangle'); d.setRange(d.rangeMax()); await d.laid();
        await d.say('Watch the breech as it fires, slowed down: it runs back <i>down between the trail cheeks</i>, and a <b>cut-off gear</b> in the buffer has shortened the recoil from 40 in. to about 20.');
        d.show(); const r0 = p.readyT, firing = d.fire();
        await d.until(() => p.readyT !== r0, 25); d.slow(true);
        await firing; await d.wait(1.6); d.slow(false);
      },
    },
    {
      title: 'Load and fire',
      body: '<p>One round, from fuze to firing.</p>',
      crew: true,
      action: { label: 'Follow a round', fn: () => fireWithCam() },
      run: async (d) => {
        d.setRange(3000);
        await d.say('<b>No. 5</b> sets the fuze on the shell.');
        d.labels(['no5']); await d.man('no5');
        await d.say('<b>No. 4</b> rams the shell until its driving band bites the rifling, then the cartridge goes in behind it, its unwanted increments taken out. The breech is closed, the layer reports ready, the <b>No. 1</b> drops his arm, and the layer fires.');
        d.labels(['no4', 'no6', 'no1']); const firing = d.fire(); await d.cam('breech'); await firing;
        await d.say('The howitzer recoils and runs out, No. 2 opens the breech and the empty case is thrown out. <b>Follow a round</b> fires another and rides with the shell.');
        d.labels([]); await d.cam('overview');
      },
    },
  ],
};

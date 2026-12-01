// The laying tutorial for the 60-pounder: what its ten men do, how it is laid, and how it is loaded and
// fired, after the *60-pr. B.L. Gun, Section Gun Drill* (1912, reprinted 1915) and the 1909 and 1921
// handbooks (docs/research-60pdr.md). The same machinery as the 6-in howitzer's (src/heavy/tutorial6.js).
import * as THREE from 'three';
import { aimingPostsStep, layingForLineStep } from '../tutorial.js';
import { T60 as T } from './drill60.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const heavySteps60 = ({ fireWithCam }) => [
  {
    title: 'The detachment',
    crew: true,
    body: '<p>Ten men served each 60-pounder, by the drill of 1915.</p>',
    run: async (d) => {
      const who = [
        ['no1', '<b>No. 1</b>, the sergeant, commands the gun. He also takes the cap off each shell’s fuze before it goes in.'],
        ['no2', '<b>No. 2</b>, close to the breech on the right, opens and closes it, puts in the firing tube and fires with the lanyard.'],
        ['no3', '<b>No. 3</b>, close to the breech on the left, <b>lays</b> the gun.'],
        ['no4', '<b>No. 4</b>, behind No. 3, turns the <b>elevating and traversing handwheels</b> as No. 3 directs, and <b>loads and rams</b>.'],
        ['no5', '<b>Nos. 5 and 7</b> bring the shell, turn about, and the rammer.'],
        ['no6', '<b>No. 6</b> brings the cartridge, which <b>No. 8</b> issues.'],
        ['no9', '<b>Nos. 9 and 10</b> fix and set the fuzes and issue the shell.'],
      ];
      for (const [role, text] of who) { await d.say(text); await d.man(role); }
      await d.say('There is no shield: heavy guns, says <i>Field Artillery Training</i> (1914), “are unprovided with shields”.');
      await d.cam('crew');
    },
  },
  {
    title: 'The layer and the gears',
    crew: true,
    body: '<p>No. 3 lays; No. 4 turns the handwheels as he directs.</p>',
    run: async (d) => {
      await d.say('<b>No. 3</b> lays from the rear sighting step on the left. He has the <b>oscillating sight</b> for elevation and, on it, the <b>No. 7 dial sight</b> for line.');
      d.labels(['osc', 'dial7']); await d.cam('sights');
      await d.say('The handwheels are not his: <b>No. 4</b> turns them, at his word: “Elevate … Halt”, “Trail right … Halt”.');
      d.labels(['elevWheel', 'travWheel']); await d.man('no4');
      await d.say('The traversing gear moves the carriage body on its saddle, 4° either way. A bigger switch means moving the trail itself, with handspikes and drag ropes.');
      d.labels(['carriage', 'saddle', 'travWheel']); await d.cam('overview');
    },
  },
  {
    title: 'Why a 60-pounder',
    body: '<p>A long gun: a 60-lb shell, fast and flat, a long way.</p>',
    run: async (d) => {
      d.labels(['barrel', 'springs', 'buffer']);
      await d.say('The gun is 14 ft long. It throws a <b>60-lb shell</b> at 2,080 ft/s, far faster than the howitzers, on a flatter path.');
      await d.cam('side');
      await d.say('Over the barrel, its recoil system: a <b>hydraulic buffer</b> between two <b>spring cases</b>. It recoils about 55 in at every elevation, and the springs run it out again.');
      d.setCharge(1); d.setRange(d.rangeMax() - 150); await d.laid();
      await d.say('Laid for its longest range, the carriage’s 21½°: nearly 11,000 yards with the full charge. This is the shell’s <b>trajectory</b>.');
      d.labels([]); d.arc(true); await d.cam([V(-9000, 1500, -4800), V(0, 800, -4900)], 3.0, 55);
      await d.say('On the Somme the heavies’ work was the enemy’s batteries, his railways and roads, and his strong points (the Official History); the 60-pounders could reach the furthest.');
      await d.fallView(420);
      d.arc(false); d.setCharge(null); d.setRange(5500); await d.cam('overview');
    },
  },
  aimingPostsStep({ near: 25, far: 50, ang: 10, note: '(The drill: “about 50 yds in front, in line with the rocking-bar sight”. How far off the line of fire is not given: 10°, assumed.)',
    where: 'The 60-pounder’s drill puts them in front, a little to the left, where the layer on his step looks out over the gun. The head of the dial sight turns right round, so posts anywhere he can see them would do.' }),
  layingForLineStep(2.5, 'At No. 3’s word, No. 4 turns the'),
  {
    title: 'Laying for elevation',
    body: '<p>The elevation set on the oscillating sight; the gun elevated till its bubble is level.</p>',
    run: async (d) => {
      await d.say('The order: <b>8,000 yards</b>. From the range table No. 3 finds the elevation for it, and sets it on the <b>oscillating sight’s drum</b>. That tilts the sight’s bar, and its bubble runs off.');
      d.labels(['osc', 'elevWheel']); await d.cam('sights');
      await d.say('“<b>Elevate</b>”: No. 4 turns the elevating handwheel until the bubble is level again. “<b>Halt</b>”: the gun stands at the elevation on the drum.');
      d.setRange(8000); await d.laid();
      d.labels(['barrel']); await d.cam('side'); await d.wait(0.5);
      const aos = d.aos();
      await d.say(Math.abs(aos) >= 0.1
        ? `The target is ${aos > 0 ? 'above' : 'below'} the battery: an <b>angle of sight</b> of about ${Math.abs(aos).toFixed(1)}° ${aos > 0 ? 'up' : 'down'} goes on the sight as well.`
        : 'On hilly ground an <b>angle of sight</b> would go on the sight as well, for a target above or below the battery. This ground is flat.');
      d.setRange(5500); await d.laid();
    },
  },
  {
    title: 'Shrapnel and lyddite',
    body: '<p>Two kinds of shell, and the fuze set for each.</p>',
    run: async (d) => {
      await d.say('In 1916 the 60-pounder fired <b>common lyddite</b>, bursting on impact, and <b>shrapnel</b>: about 990 bullets, its time fuze set from the range table to burst short of the target and above it.');
      d.setAmmo('shrapnel'); d.arc(true); await d.fallView(320);
      await d.say('The trajectory now ends in the <b>burst</b>, in the air: the bullets sweep on down onto the ground beyond.');
      await d.wait(1.0);
      await d.say('Back to lyddite, for the rest of this.');
      d.setAmmo('he'); d.arc(false); await d.cam('overview');
    },
  },
  {
    title: 'Loading',
    crew: true,
    body: '<p>Brought down to load, loaded by hand, laid again.</p>',
    run: async (d) => {
      const p = d.piece;
      d.setRange(9000); await d.laid();
      await d.say('The order to fire. Laid this high the breech is awkward to load, so <b>No. 4</b> first brings the gun down to a convenient angle (5° here: the drill does not say how far).');
      d.labels(['elevWheel', 'no4']); await d.cam('side');
      const firing = d.fire();
      await d.to(T.tube[1]);
      await d.say(p.drill.fresh ? 'The breech already stands open: the gun was left unloaded. <b>No. 9</b> issues a shell, and <b>No. 5</b> brings it up, point to the right, on the left of the trail.'
        : '<b>No. 2</b> opens the breech, one pull of the lever, and takes out the old tube. <b>No. 9</b> issues a shell, and <b>No. 5</b> brings it up on the left of the trail.');
      d.labels(['breech', 'no5', 'no9']); await d.cam('breechHigh'); await d.to(T.hand[1]);
      await d.say('<b>No. 4</b>, on the <b>footboard</b> inside the trail, takes it, point to the left. <b>No. 1</b> takes the cap off the fuze.');
      d.labels(['no4', 'no1', 'footboard']); await d.to(T.uncap[1]);
      await d.say('No. 4 places the shell just inside the bore, and with the <b>rammer</b>, which No. 7 has brought, “rams it hard home”.');
      d.labels(['no4']); await d.man('no4'); await d.to(T.rBack[1]);
      await d.say('<b>No. 8</b> issues a cartridge; <b>No. 6</b> brings it and hands it to No. 4, who puts it in the bore and steps clear.');
      d.labels(['no6', 'no8']); await d.cam('breechHigh'); await d.to(T.cLoad[1]);
      await d.say('<b>No. 2</b> closes the breech and puts in a fresh <b>tube</b>. No. 4 elevates the gun again and No. 3 lays it.');
      d.labels(['breech', 'osc']); await d.cam('side'); await d.to(T.done);
      await d.say('No. 1 calls the gun’s number. No. 2 hooks the lanyard to the tube and steps clear of the wheel, Nos. 3 and 4 step clear. “<b>Fire</b>!”');
      d.labels(['no2', 'no1']); await d.cam('overview'); d.release(); await firing;
      await d.say('The gun recoils along its cradle, the buffer stops it and the springs run it out. Then down to load again.');
      d.labels([]); d.setRange(5500);
    },
  },
  {
    title: 'The battery fires',
    body: '<p>Four guns, laid parallel, each firing when it is ready.</p>',
    action: { label: 'Follow a round', fn: () => fireWithCam() },
    run: async (d) => {
      await d.say('The heavy battery: four 60-pounders 25 yards apart, laid parallel on the same line. <b>Follow a round</b> fires your gun and rides with the shell.');
      await d.cam('battery', 2.6);
    },
  },
];

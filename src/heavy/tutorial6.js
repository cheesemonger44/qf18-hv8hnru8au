// The laying tutorial for the 6-inch 26-cwt howitzer: what its ten men do, how it is laid for line and for
// elevation, and how it is loaded and fired. The same machinery as the field guns' (src/tutorial.js;
// director() in main.js, which gives a siege howitzer its own d.cam, d.man, d.setRange …).
//
// From the 1920 gun drill (GD6-1920) and the 1919 handbook (H6-1919): docs/heavy-artillery-notes.md, "The
// detachment and its drill". Where the 1916 practice may have differed, or nothing is recorded, it says so.
import * as THREE from 'three';
import { aimingPostsStep, layingForLineStep } from '../tutorial.js';
import { T } from './drill6.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const heavySteps6 = ({ fireWithCam }) => [
  {
    title: 'The detachment',
    crew: true,
    body: '<p>Ten men served each 6-inch howitzer: the gun numbers at the howitzer, and the ammunition numbers behind it.</p>',
    run: async (d) => {
      const who = [
        ['no1', '<b>No. 1</b>, the sergeant, commands the howitzer. He also lays it for <b>elevation</b>, and orders “Ready” and “Fire”.'],
        ['no2', '<b>No. 2</b> works the <b>breech</b> and the <b>quick-loading gear</b>, and fires the howitzer with the lanyard.'],
        ['no3', '<b>No. 3</b> lays it for <b>line</b> with the dial sight, from the left.'],
        ['no4', '<b>Nos. 4 and 5</b> work the trail, the brakes and the handspikes, put the loading tray on, and ram the shell home.'],
        ['no6', '<b>No. 6</b> loads the <b>cartridge</b>, the charge in silk bags, after showing it to No. 1.'],
        ['no7', '<b>Nos. 7 and 8</b> carry the 100-lb shells to the howitzer, in turn.'],
        ['no9', '<b>No. 9</b> prepares the shell: cleaned, sorted and fuzed, stood on its base on clean planks.'],
        ['no10', '<b>No. 10</b>, the “coverer”, second in command, prepares the cartridges, taking out the sections the charge ordered doesn’t need.'],
      ];
      for (const [role, text] of who) { await d.say(text); await d.man(role); }
      await d.say('The orders come from the battery commander, and No. 1 passes them on. Watch the words over the men’s heads as they work.');
      await d.cam('crew');
    },
  },
  {
    title: 'Two men lay it',
    crew: true,
    body: '<p>The field howitzer was laid by one man. The 6-inch is laid by two: one for line, one for elevation.</p>',
    run: async (d) => {
      await d.say('<b>No. 3</b>, on the left, lays for <b>line</b>: the direction. He has the <b>No. 7 dial sight</b> and the traversing handwheel.');
      d.labels(['dial7', 'travWheel']); await d.man('no3');
      await d.say('<b>No. 1</b> lays for <b>elevation</b>. He sets the angle of sight and the elevation on the <b>sight clinometer</b>, and has the elevating handwheel turned until its bubble is level.');
      d.labels(['clino', 'elevWheel']); await d.man('no1');
      await d.say('The sights sit on a rocking bar beside the cradle. Here, with the parts named.');
      d.labels(['dial7', 'clino', 'elevWheel', 'travWheel', 'dial1']); await d.cam('sights');
      await d.say('(A second dial sight, the No. 1, stands on a pillar on the right. This is from the 1920 drill; no earlier one has been found, and the 1916 practice may have differed in detail.)');
    },
  },
  {
    title: 'Why a 6-inch howitzer',
    body: '<p>A 100-lb shell, fired high, from well behind the field guns.</p>',
    run: async (d) => {
      d.labels(['barrel']);
      await d.say('The howitzer throws a <b>100-lb shell</b>, nearly six times the 18-pounder’s, at up to <b>45°</b>. With its full charge it reaches about <b>10,000 yards</b>.');
      await d.cam('side');
      d.setCharge(3); d.setRange(d.rangeMax() - 200); await d.laid();
      await d.say('Laid for its longest range, it stands at nearly 45°. This is the shell’s <b>trajectory</b>: up to the vertex and down, more than half a minute in the air.');
      d.labels([]); d.arc(true); await d.cam([V(-8200, 1500, -4300), V(0, 1000, -4500)], 3.0, 55);
      await d.say('Where it comes down, steeply: onto trenches, dug-outs, batteries and strong-points the field guns’ shrapnel cannot touch.');
      await d.fallView(420);
      await d.say('The cartridge is in <b>four sections</b>. For a shorter range the coverer takes some out, so the shell still comes down steeply. The smallest charge that reaches is used, unless one is ordered.');
      d.arc(false); d.setCharge(null); d.setRange(5500); await d.cam('overview');
    },
  },
  aimingPostsStep({ near: 13, far: 26, ang: 75, note: '(Where the 6-inch’s posts stood is not recorded: here they are where the sight can see them past the wheel.)' }),
  layingForLineStep(2.5),
  {
    title: 'Laying for elevation',
    body: '<p>No. 1 sets the elevation on the sight clinometer and lays its bubble.</p>',
    run: async (d) => {
      await d.say('The order: a new range, <b>7,000 yards</b>. From the range table, No. 1 finds the elevation for it with the charge in use, and sets it on the <b>sight clinometer</b>.');
      d.labels(['clino', 'elevWheel']); await d.cam('sights');
      await d.say('The bubble runs off its centre. The elevating handwheel is turned, a degree a turn, until the bubble is level again: the howitzer now stands at that elevation.');
      d.setRange(7000); await d.laid();
      await d.say('From further off: the howitzer’s new elevation.');
      d.labels(['barrel']); await d.cam('side'); await d.wait(0.5);
      const aos = d.aos();
      if (Math.abs(aos) >= 0.1) {
        await d.say(`The target here stands ${aos > 0 ? 'above' : 'below'} the battery, so No. 1 also sets an <b>angle of sight</b> on the clinometer: here about ${Math.abs(aos).toFixed(1)}° ${aos > 0 ? 'up' : 'down'}, with the small extra angle a steep trajectory needs.`);
      } else {
        await d.say('On hilly ground No. 1 would also set an <b>angle of sight</b> on the clinometer, for a target above or below the battery. This ground is flat.');
      }
      d.setRange(5500); await d.laid();
    },
  },
  {
    title: 'Loading',
    crew: true,
    body: '<p>The howitzer is loaded at 7½°, and laid again after every round.</p>',
    run: async (d) => {
      const p = d.piece;
      await d.say('The order to fire. The barrel is <b>dropped to load</b>: No. 2 lifts the lever of the <b>quick-loading gear</b> and the cradle swings down to 7½°. The sights stay where they were laid.');
      d.labels(['ql', 'no2']); await d.cam('side');
      const firing = d.fire();
      await d.to(T.open[1]);
      await d.say(p.drill.fresh ? 'The <b>breech</b> already stands open, swung to the right: the howitzer was left unloaded. No. 9 issues a shell and No. 7 carries it up.'
        : 'No. 2 swings the <b>breech</b> open to the right. No. 9 issues a shell and No. 7 carries it up.');
      d.labels(['breech', 'no7', 'no9']); await d.cam('breechHigh'); await d.to(T.place[1]);
      await d.say('Nos. 4 and 5 lift the <b>loading tray</b> onto the cradle. No. 5 pushes the shell into the chamber; then both put their weight on the <b>rammer</b>, and at “<b>Home</b>!” drive it until its driving band bites the rifling.');
      d.labels(['no4', 'no5']); await d.man('no5'); await d.to(T.tBack[1]);
      await d.say('No. 6 shows the <b>cartridge</b> to No. 1, charge number up, puts it in behind the shell and reports “<b>In</b>!”.');
      d.labels(['no6']); await d.cam('breechHigh'); await d.to(T.cLoad[1]);
      await d.say('No. 2 closes the breech and brings the howitzer back up to the laid elevation. A tube goes in the vent and the lock is closed. No. 3 and No. 1 check the laying.');
      d.labels(['breech', 'ql']); await d.cam('side'); await d.to(T.done);
      await d.say('“<b>Ready</b>”: No. 2 hooks the lanyard on and steps clear of the wheel, the others stand clear. “<b>Fire</b>!”');
      d.labels(['no2', 'no1']); await d.cam('overview'); d.release(); await firing;
      await d.say('The howitzer recoils on its cradle and the recuperator runs it back. At once it goes down to 7½° again, and the next round is loaded.');
      d.labels([]);
    },
  },
  {
    title: 'The first rounds',
    body: '<p>Until the spade has bedded itself in, the howitzer moves.</p>',
    run: async (d) => {
      await d.say('Nothing anchors the carriage but its <b>spade</b>. Over the first rounds it is driven back a little each time, until the spade has dug itself in.');
      d.labels(['spade', 'trail']); await d.cam([V(-4.5, 1.2, 6.5), V(0, 0.2, 3.0)]);
      await d.say('For the first two rounds, “or until the spade is properly embedded”, the drill has No. 3 take his dial sight off the howitzer to save it. After each, he lays back on his aiming posts.');
      await d.say('No. 1 watches the spade at every round, and the howitzer is laid again on its posts before the next.');
      d.labels([]);
    },
  },
  {
    title: 'The battery fires',
    body: '<p>Four howitzers, laid parallel, each firing when it is ready.</p>',
    action: { label: 'Follow a round', fn: () => fireWithCam() },
    run: async (d) => {
      await d.say('The siege battery: four howitzers 30 yards apart, laid parallel on the same line, so their shells fall spread across the target. <b>Follow a round</b> fires your howitzer and rides with the shell.');
      await d.cam('battery', 2.6);
    },
  },
];

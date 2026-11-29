// At night: how a battery stood ready in the dark, and answered an SOS.
//
// By the middle of the war every field battery had its SOS line (its night line): a stretch of ground
// in front of the infantry it covered, usually where an attack on them would form up or cross, ranged on
// by day. At dusk the guns were laid on it, with rounds fuzed for it beside each gun, and the
// detachments slept by their guns. To lay in the dark, each gun's aiming posts carried shaded lamps,
// seen only from the gun, and the dial sight's cross-hairs were lit by a small lamp of their own. When the
// infantry were attacked, or thought they would be, they sent up the SOS: a rocket or rifle grenade
// bursting into coloured lights (the combination changed from time to time; here, red over green), and
// by telephone if the line held. Sentries at the guns watched for it all night; the batteries opened on
// their SOS lines at once, as fast as they could fire, then slowed to a steady rate. A battery that
// took more than a minute or so from the rocket to its first round was slow.
//
// See director() in main.js for the helpers (d.night, d.sosLines, d.lamps, d.sosRocket, d.sosFire …).
import * as THREE from 'three';
import { OPEN } from './front.js';

export function nightSteps() {
  const st = {};
  return [
    {
      title: 'SOS lines',
      body: '<p>Every battery has its own stretch of ground to cover.</p>',
      run: async (d) => {
        d.night(8.5);   // (a clear morning: before the heat haze, on the dry map)
        d.labels([]);
        d.sosShow(true);
        await d.say('By day, from above the brigade. Each battery has its <b>SOS line</b>, drawn here in red: a stretch of no man\u2019s land in front of the infantry it covers, just short of the enemy\u2019s wire, where an attack on them would form up and cross.');
        await d.cam([new THREE.Vector3(-200, 420, -650), new THREE.Vector3(0, 0, -1720)], 2.6, 52);
        await d.say('The four lie side by side along the front, each as wide as its battery\u2019s guns are spread. Each battery has ranged on its own by day, so it knows the range and line to it exactly.');
        d.sosLines();
      },
    },
    {
      title: 'Night lines',
      body: '<p>At dusk, every battery is laid on its SOS line.</p>',
      run: async (d) => {
        d.night(22.5);
        d.labels([]);
        d.sosLines();
        await d.batteryView(2.4);
        await d.say('Night on the gun line. Before dark, every battery was laid on its SOS line, and there the guns stay.');
        await d.laid();
        await d.say('The guns stay laid on it all night. Rounds fuzed for the SOS line stand ready by each gun, and the detachments sleep beside their guns, a sentry awake at each battery.');
        await d.say('Flares go up along the front all night, as the sentries in the trenches on both sides watch no man’s land.');
        d.flares(true);
        await d.cam([new THREE.Vector3(0, 30, -700), new THREE.Vector3(0, 30, -1800)], 2.4, 50);
        await d.wait(5);
      },
    },
    {
      title: 'Laying in the dark',
      body: '<p>Shaded lamps on the aiming posts.</p>',
      run: async (d) => {
        d.night(22.5);
        d.flares(true);
        d.lamps(true);
        await d.say('To lay in the dark, each aiming post carries a <b>lamp</b>, shaded so that only the gun can see it: the near one low, the far one higher.');
        await d.cam('posts', 2.2);
        await d.say('Through the dial sight the layer lays on the lamps, as on the posts by day, his cross-hairs lit by a small lamp on the sight. If the gun is jolted off its line, the lamps show it as the posts would.');
        d.eye('posts');
        await d.wait(2);
      },
    },
    {
      title: 'SOS',
      body: '<p>The infantry are attacked. They send up the SOS.</p>',
      run: async (d) => {
        d.night(22.5);
        d.flares(true);
        d.lamps(true);
        d.sosLines();
        await d.say(`${OPEN ? 'In an outpost below the ridge' : 'In the front line'}, the infantry think an attack is coming. They fire the <b>SOS signal</b>: a rocket bursting into coloured lights, red over green. Watch the front.`);
        await d.cam([new THREE.Vector3(-40, 14, 60), new THREE.Vector3(0, 150, -1500)], 2.2, 55);
        await d.wait(1.5);
        st.t0 = d.now();
        d.sosRocket();
        await d.wait(2.5);
        await d.say('The sentry shouts <b>“SOS!”</b>. The detachments tumble out to their guns, already laid and with rounds ready, and open fire: every gun as fast as it can be loaded.');
        await d.batteryView(1.2);
        st.fired = d.sosFire();
        await d.until(() => d.firstShot() !== null, 60);
        st.dt = d.firstShot() - st.t0;
      },
    },
    {
      title: 'On the SOS line',
      body: '<p>Shrapnel on the ground the attack must cross.</p>',
      run: async (d) => {
        d.night(22.5);
        d.flares(true);
        d.sosShow(true);
        await d.say(`From the rocket to the first round: <b>${st.dt ? Math.round(st.dt) : 'about 40'} seconds</b>. A battery that took much over a minute was slow; a good one, half that.`);
        await d.cam([new THREE.Vector3(-260, 70, -1250), new THREE.Vector3(0, 10, -1700)], 2.4, 50);
        await d.wait(6);
        await d.say('The shrapnel bursts along the SOS line, a curtain of bullets across the ground the attack must cross. After the first minutes the guns slow to a steady rate, until the infantry signal that the danger is past.');
        await d.wait(6);
        await d.say('Laid and loaded by day, the guns could do all this in the dark without seeing anything: the infantry’s rocket told them when, and the SOS line where.');
        if (st.fired) await st.fired;
      },
    },
  ];
}

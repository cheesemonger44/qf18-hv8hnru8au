// The supply tour: one shell's journey from the lorries at the light railway's yard to the gun, by the
// roads and the railway behind the line (src/roads.js, src/rear.js); in Palestine, from the camel lines, by
// camel convoy. The camera follows the way it went,
// and a line on the ground grows stage by stage to show it. Nothing on the roads moves: the lorries, the
// trucks and the wagons stand where they are.
//
// The chain, as the sources give it (docs/roads-and-supply-notes.md):
//   · by ship and standard-gauge railway to a railhead several miles back, off the map; on by Army Service
//     Corps lorry (IWM-TS), the lorries kept two miles or more from the front (SHOE-2023, p. 96)
//   · forward by 60 cm light railway, hauled by petrol tractors or mules (IWM-TS; UOL-9), built up fast
//     from the end of 1916 (IWM-TS), its line kept out of the enemy's sight (SHOE-2023, pp. 100–1)
//   · the dump at the end of the line, where the horse-drawn wagons filled up: the divisional ammunition
//     column's and the batteries' own (SHOE-2023, p. 95; GWF-DAC; IWM-TS: dumps "at road-heads")
//   · forward by night (IWM-TS), the roads in the enemy's view screened at a few places (AWM-E01889;
//     Britannica 1922)
//   · each battery's own short track off the lane (FAJ-1917), its store beside the track behind the guns,
//     and the rounds carried up to the guns by hand (src/batterystore.js, docs/ground-notes.md)
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { sunAt } from './sky.js';
import { BATTERIES, GUN_INTERVAL } from './positions.js';
import { roadPlan, laneZ, batteryTrackX, nearestOn } from './roadplan.js';

// the part of a polyline between the points nearest a and b, in that order
function between(pts, a, b) {
  const na = nearestOn(pts, a[0], a[1]), nb = nearestOn(pts, b[0], b[1]);
  const out = [[na.x, na.z]];
  if (na.i < nb.i || (na.i === nb.i)) for (let i = na.i + 1; i <= nb.i; i++) out.push(pts[i]);
  else for (let i = na.i; i > nb.i; i--) out.push(pts[i]);
  out.push([nb.x, nb.z]);
  return out;
}
// the way the shell goes, in stages: [[x, z], …] for each; and the places the camera wants
function routeStages() {
  const Q = MAP.rear, plan = Object.fromEntries(roadPlan().map((r) => [r.id, r]));
  const A = BATTERIES.A, sx = A.x - 1.5 * GUN_INTERVAL;
  const tx = (along) => batteryTrackX(sx, along);
  // where battery A's track leaves the lane, and the track from there to its store
  let al = 480; for (let k = 0; k < 4; k++) al = laneZ(tx(al)) - A.z;
  const x1 = tx(al);
  const track = []; for (let along = al; along >= 30; along -= 6) track.push([tx(along), A.z + along]);
  // from the dump to the lane: its track, or its spur if the dump's road is the lane
  const toLane = plan.dumptrack ? plan.dumptrack.pts : plan.dump.pts.slice().reverse();
  const lx0 = toLane[toLane.length - 1][0], lane = [];
  for (let k = 0, n = Math.max(1, Math.round(Math.abs(x1 - lx0) / 6)); k <= n; k++) { const x = lx0 + (x1 - lx0) * k / n; lane.push([x, laneZ(x)]); }
  const main = plan.main.pts, start = main[0];
  let s1, s2, from;
  if (Q.light) {
    // 1: up the main road from the rear, and along the spur to the yard's lorry park; 2: the light railway
    const R = Q.railhead, fx = R.flip || 1;
    s1 = [...between(main, start, plan.yard.pts[0]), ...plan.yard.pts.slice(1)];
    s2 = [[R.x - 380 * fx, R.z - 2], ...Q.light];
    from = { lorries: plan.yard.pts[plan.yard.pts.length - 1], platform: [R.x - 380 * fx, R.z - 4], fx };
  } else {
    // 1: up the main track from the rear to the camel lines; 2: by camel convoy, back out to the track and on to the dump
    s1 = [...between(main, start, plan.camels.pts[0]), ...plan.camels.pts.slice(1)];
    s2 = [...plan.camels.pts.slice().reverse(), ...between(main, plan.camels.pts[0], plan.dump.pts[0]).slice(1), ...plan.dump.pts.slice(1)];
    from = { camels: [Q.camels.x, Q.camels.z] };
  }
  const D = Q.dump;
  return {
    stages: [
      s1, s2,
      // 3: the dump
      [[D.x - 15, D.z + 28], [D.x, D.z], toLane[0]],
      // 4: by night, from the dump to the lane, and along the lane
      [...toLane, ...lane],
      // 5: the battery's own track, to its store behind the guns
      [[x1, laneZ(x1)], ...track, [tx(30) + 5.5, A.z + 30]],
      // 6: carried up by hand to the guns
      [[tx(30) + 5.5, A.z + 30], [A.x - 4, A.z + 6], [A.x, A.z + 2]],
    ],
    from, toLane,
  };
}

export function buildSupplyRoute(scene) {
  const { stages, from, toLane } = routeStages();
  // one ribbon for the whole way, drawn up to the end of the stage reached
  const pos = [], idx = [], ends = [];
  let n = 0;
  for (const st of stages) {
    const curve = new THREE.CatmullRomCurve3(st.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const pts = curve.getSpacedPoints(Math.max(2, Math.ceil(curve.getLength() / 3)));
    pts.forEach((p, i) => {
      const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let tx = q.x - o.x, tz = q.z - o.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      for (const s of [-0.3, 0.3]) { const x = p.x - tz * s, z = p.z + tx * s; pos.push(x, H(x, z) + 0.7, z); }
      if (i < pts.length - 1) { const a = n + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    n += pts.length * 2;
    ends.push(idx.length);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ color: 0xf0b040, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 5; mesh.visible = false; mesh.frustumCulled = false; mesh.name = 'supply route';
  scene.add(mesh);
  return {
    stages, from, toLane,
    // show the way as far as the end of stage k (1-based); 0 hides it
    show(k) { mesh.visible = k > 0; g.setDrawRange(0, k > 0 ? ends[Math.min(k, ends.length) - 1] : 0); },
  };
}

// dusk on this map's date: the evening, the sun 3° up (the light going, the roads still to be seen; the wagons went on up after dark) in the evening (the light going, the
// roads still to be seen)
function dusk() {
  for (let h = 15; h < 23; h += 1 / 60) if (sunAt(h, MAP.date).elev < 3) return h;
  return 20.5;
}

// where to look from for each stage: [x, height above the ground, z] for the eye and the target
const P = (x, h, z) => [x, h, z];

export function supplySteps(route, roads) {
  const Q = MAP.rear, D = Q.dump, A = BATTERIES.A, F = route.from;
  const sx = A.x - 1.5 * GUN_INTERVAL, storeX = batteryTrackX(sx, 30) + 5.5;
  const lx = route.stages[4][0][0], DUSK = dusk();
  const mid = (pts) => pts[Math.floor(pts.length / 2)];
  const first = Q.light ? [
    {
      title: 'From the railhead',
      body: '<p>One shell’s journey to the gun.</p>',
      run: async (d) => {
        d.night(10.5); d.labels([]); route.show(0);
        await d.say('Every shell the guns fire has come a long way: from the factories in Britain by ship to France, by train to a <b>railhead</b> several miles behind the front, off this map, and on from there by <b>Army Service Corps lorry</b>, up the main road.');
        { const [mx, mz] = mid(route.stages[0].slice(-12)); await d.camWorld(P(mx - 160 * F.fx, 55, mz + 170), P(mx, 0, mz), 3.2, 46); }
        route.show(1);
        await d.say('The lorries came no closer than two miles or so to the front. Here, at the <b>light railway’s yard</b> about three miles back, they unload by the stores shed. The shells come in boxes and baskets, and are stacked between low walls of sandbags.');
        await d.camWorld(P(F.lorries[0] - 70 * F.fx, 38, F.lorries[1] + 60), P(F.lorries[0] + 30 * F.fx, 0, F.lorries[1] - 8), 2.6, 46);   // (high enough to see over the trees round the yard)
      },
    },
    {
      title: 'By light railway',
      body: '<p>Forward from the yard on rails 60 cm apart.</p>',
      run: async (d) => {
        d.night(10.5); route.show(1);
        await d.say('At the loading platform the boxes go onto the trucks of the <b>light railway</b>: track of 60 cm gauge, laid on the ground in ready-made lengths. The trains are hauled by small <b>petrol tractors</b>, or by mules.');
        await d.camWorld(P(F.platform[0] - 30 * F.fx, 9, F.platform[1] - 16), P(F.platform[0] + 10 * F.fx, 0, F.platform[1] + 6), 2.6, 46);
        route.show(2);
        await d.say('The line runs forward to the dump behind the batteries, following the lie of the land and kept out of the enemy’s sight where it can be. (The British built their light railways up fast from the end of 1916; before that, more of the load went forward by road.)');
        // (alongside the line where a train of trucks stands, its tractor at the head)
        { const c = new THREE.CatmullRomCurve3(Q.light.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), a = c.getPointAt(0.355), b = c.getPointAt(0.37);
          await d.camWorld(P(a.x + 14, 5, a.z - 10), P(b.x, 0.8, b.z), 3.2, 46); }
      },
    },
  ] : [
    {
      title: 'From the railhead',
      body: '<p>One shell’s journey to the gun.</p>',
      run: async (d) => {
        d.night(10.5); d.labels([]); route.show(0);
        await d.say('Every shell the guns fire has come a long way: from the factories in Britain by ship to Egypt, by the military railway built across Sinai to a <b>railhead</b> behind the front, off this map, and on from there by <b>camel</b>.');
        { const [mx, mz] = mid(route.stages[0]); await d.camWorld(P(mx + 150, 60, mz + 160), P(mx, 0, mz), 3.2, 46); }
        route.show(1);
        await d.say('Beyond the railhead there is no railway here, and the tracks are no good for lorries. The army’s stores, water and ammunition go forward on camels, in the lines of the <b>Egyptian Camel Transport Corps</b>. Between journeys the camels rest “barracked”, kneeling in rows, each one’s load set down beside it.');
        await d.camWorld(P(F.camels[0] + 70, 24, F.camels[1] + 80), P(F.camels[0], 0, F.camels[1]), 2.6, 46);
      },
    },
    {
      title: 'By camel convoy',
      body: '<p>Forward from the camel lines.</p>',
      run: async (d) => {
        d.night(10.5); route.show(1);
        await d.say('The convoys go forward along the track: boxes of shells, sacks of stores, and the water tanks called <b>fanatis</b>, two to a camel, each of 12½ or 15 gallons. Water is short in these hills: it came up by pipe-line to a <b>water point</b>, where the fanatis were filled.');
        { const W = Q.water; if (W) await d.camWorld(P(W.x + 30, 12, W.z + 34), P(W.x - 4, 0, W.z), 2.6, 46); }
        route.show(2);
        await d.say('Down the main track to the dump behind the batteries.');
        { const [mx, mz] = mid(route.stages[1]); await d.camWorld(P(mx + 120, 70, mz + 120), P(mx, 0, mz - 60), 3.2, 46); }
      },
    },
  ];
  return [
    ...first,
    {
      title: 'The dump',
      body: '<p>Where the wagons fill up.</p>',
      run: async (d) => {
        d.night(10.5); route.show(3);
        await d.say(`The ${Q.light ? 'end of the line' : 'end of the convoys’ journey'} is the <b>ammunition dump</b>, about half a mile behind the guns: shells in stacks between traverses of sandbags, so that one hit does not set off the lot.`);
        await d.camWorld(P(D.x + 60, 26, D.z + 70), P(D.x, 0, D.z), 2.8, 46);
        await d.say('Here the horse-drawn wagons fill up. In 1916 the brigades’ own ammunition columns were done away with: the <b>divisional ammunition column</b> brought the shells up to a refilling point like this, and the batteries’ own wagons took them on to the guns.');
      },
    },
    {
      title: 'Up by night',
      body: '<p>Forward of the dump, the enemy can see.</p>',
      run: async (d) => {
        d.night(DUSK); route.show(4);
        await d.say('Forward of here, the roads are in the enemy’s view from his lines and his balloons. So the wagons wait for the light to go, and go up <b>after dark</b>: ammunition came up to the guns largely at night.');
        { const [mx, mz] = mid(route.toLane), [ex, ez] = route.toLane[route.toLane.length - 1]; await d.camWorld(P(mx + 90, 70, mz + 180), P(ex - 15, 0, ez + 7), 3.2, 50); }
        // (a screened stretch this map has: on the lane by a battery's turning if there is one, else the main road)
        const runs = (roads && roads.screens && roads.screens.runs) || [];
        const sc = runs.find((r) => r.id === 'lane') || runs.find((r) => r.id === 'main') || runs[0];
        const where = !sc ? '' : sc.id === 'lane' ? 'here on the lane behind the guns, where a battery’s track turns off it' : sc.id === 'main' ? 'here on the main road, where it runs on towards the front line' : 'here on the road that runs forward on the right';
        await d.say(`Where a road the traffic must use can be seen from his side, <b>screens of hessian</b> on poles hide it, at a few places only${where ? ': ' + where : ''}.`);
        // (standing on the road, looking along it between the screens)
        if (sc && sc.id === 'main') await d.camWorld(P(sc.x + 1.5, 2.2, sc.z + 40), P(sc.x, 1.4, sc.z - 25), 3.0, 50);
        else if (sc) await d.camWorld(P(sc.x + 40, 2.2, sc.z + 1.5), P(sc.x - 25, 1.4, sc.z), 3.0, 50);
      },
    },
    {
      title: 'The battery’s track',
      body: '<p>Off the lane, only as far as the guns.</p>',
      run: async (d) => {
        d.night(DUSK); route.show(5);
        await d.say('The wagons turn off the lane onto the battery’s own <b>track</b>, worn into two ruts by their wheels. From the air, tracks were what most often gave a battery away, so it is kept short: the traffic stays on the lane, a road the enemy knows already, as long as it can.');
        await d.camWorld(P(lx + 22, 44, laneZ(lx) + 40), P(lx - 10, 0, laneZ(lx) - 160), 3.0, 52);   // (above the poplars along the lane)
        await d.say('Thirty yards behind the guns, the wagons unload beside the track into the battery’s <b>store</b>: the 18-pounder rounds in their cane baskets, stacked on bearers, under a tarpaulin.');
        await d.camWorld(P(storeX + 9, 4, A.z + 40), P(storeX, 0.5, A.z + 30), 2.6, 46);
      },
    },
    {
      title: 'To the gun',
      body: '<p>The last stretch by hand.</p>',
      run: async (d) => {
        d.night(DUSK); route.show(6);
        await d.say('From the store the gunners carry the rounds up to the guns by hand, in the dark, to the ammunition kept by each gun.');
        await d.camWorld(P(storeX + 14, 9, A.z + 46), P(A.x - 10, 0.5, A.z), 2.6, 46);
        await d.batteryView(2.4);
        await d.say('And from there into the breech: every round the gun fires has come up this way.');
        route.show(0);
        await d.fire();
        await d.wait(2);
      },
    },
  ];
}

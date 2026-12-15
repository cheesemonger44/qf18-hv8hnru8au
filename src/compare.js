// compare.html: the guns side by side, at true scale, on a plain ruled ground, with their particulars
// and their reach compared. The guns are the demonstration's own models (src/gun.js, src/howitzer.js,
// src/heavy/how6.js), built with the same materials and drawn with the same renderer settings as main.js.
//
// Every figure in GUNS is taken from the project's own researched notes and code, and says where it came
// from (the `src` of each figure is shown when you hover over it):
//   README.md                         the 18-pounder and 4.5-inch sections, "How accurate is the 18-pounder?",
//                                     the creeping barrage, the craters, the heavy artillery, Downrange
//   docs/heavy-artillery-notes.md     the 6-inch 26-cwt: War Office handbook (1919), drill (1920), numbers on the Somme
//   docs/research-6in-ranges-ammo.md  the 6-inch's velocity and range (US Handbook of Ordnance Data, 1918), charges,
//                                     shells; the 18-pr's and 4.5-in's recoil from their handbooks (1913, 1915)
//   src/guns/qf18.js, src/guns/how45.js, src/effects.js, src/heavies.js   range table figures, velocities, charges
//   docs/french-artillery-sources.md  the French 75 mm mle 1897 (its keys: FS-75, HOA-1920, KELLY-1920 and others)
//                                     and the 155 L de Bange mle 1877 (FS-155L, W-155L, BASART, GASCOUIN-1920)
//                                     and the 155 C Rimailho mle 1904 TR (FS-RIM, W-RIM, P1418, GUD-HFH)
// A figure that is not in those is null and shows as a dash. Nothing is filled in by guesswork.
//
// ADDING A GUN: append an entry to GUNS below. It needs
//   id, name, short (for the chart), sub (the line under the label), colour (for its label, column and bar)
//   build(m, tex) → the builder's `gun` object (with gun.root, a THREE.Group, the piece pointing along −Z,
//                   the ground at y = 0, as all the builders here do)
//   pose(gun, deg) → lay it at `deg` of elevation with the breech closed and the gun run up
//   elevMax        → the greatest elevation, used by the "Full" button
//   stats          → the table's figures (keys as in ROWS; a string, { v, src, note }, or null for a dash)
//   ranges         → { max, charges: [{ n, yds, assumed? }] | null, alt?: string } for the reach chart
//   mapYdsBehind   → how far behind A Battery it stands on the summer farmland map (yards), or null if it
//                    isn't on the map yet
// Everything else (spacing, scale poles, dimension lines, the camera's views, the table and chart) follows
// from the list, so the 60-pounder and the 8-inch and 9.2-inch howitzers can go in as they are built.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildMaterials } from './textures.js';
import { buildGun } from './gun.js';
import { buildHowitzer } from './howitzer.js';
import { buildHow6 } from './heavy/how6.js';
import { buildGun60 } from './heavy/gun60.js';
import { build75 } from './fr75.js';
import { buildBange155 } from './heavy/bange155.js';
import { buildRim155 } from './heavy/rim155.js';
import { bakeGun } from './bake.js';

const $ = (id) => document.getElementById(id);
const FT = 0.3048, IN = 0.0254;

// ---------------------------------------------------------------- the sources
// Short keys for the figures' sources; the long form is listed under the table.
const S = {
  h18: 'Handbook for the 18-pr Q.F. Gun, War Office, 1913 (docs/research-6in-ranges-ammo.md §3)',
  w18: 'Wikipedia and a militaria article (README: How accurate is the 18-pounder?)',
  d18: 'Mk I carriage rear elevation, 1/12 scale, measured (README: How accurate is the 18-pounder?)',
  rt18: '18-pr range table: 6,525 yds at 16° (src/guns/qf18.js); 492 m/s (src/effects.js)',
  h45: 'Handbook for the 4.5-inch Q.F. Howitzer, War Office, 1915 (docs/howitzer-45-notes.md)',
  rt45: '4.5-in. How. Mk II range table, worn gun (src/guns/how45.js; README: What works: the 4.5-inch howitzer)',
  m45: 'src/howitzer.js and src/guns/how45.js (from the handbook and museum photographs)',
  h6: 'Handbook of the B.L. 6-inch 26-cwt. Mk I Howitzer, War Office, 1919 (docs/heavy-artillery-notes.md)',
  od18: 'US Handbook of Ordnance Data, 15 Nov 1918, p. 58 (docs/research-6in-ranges-ammo.md §1)',
  w6: 'Wikipedia, relaying Clarke (2005) and Farndale (docs/heavy-artillery-notes.md)',
  gd6: 'Gun Drill for the 6-inch B.L. 26-cwt Howitzer, General Staff, 1920 (docs/heavy-artillery-notes.md)',
  mk18: 'Explanatory List of Service Markings, 1918, Plate II: a cartridge filled 27.10.16 (docs/research-6in-ranges-ammo.md)',
  toa: 'Treatise on Ammunition, 1915, Table 19 (docs/research-6in-ranges-ammo.md §2)',
  oh: 'Official History (Edmonds, 1916 vol. 1), as tabulated by The Long, Long Trail (docs/heavy-artillery-notes.md)',
  h60: 'Handbook for the 60-pr. B.L. Gun, Mk I, War Office, 1909 (Plates I, III, VII; table p. 14) (docs/research-60pdr.md)',
  h60b: 'Handbook of the B.L. 60-pr. Marks I to I** Guns on Marks I and III Field Carriages, War Office, 1921 (docs/research-60pdr.md)',
  gd60: '60-pr. B.L. Gun, Section Gun Drill, 1912, reprinted 1915 (docs/research-60pdr.md)',
  rt60: '60-pr. range tables 1916–18, AWM2023.9.12 (docs/research-60pdr.md)',
  fsm60: 'Field Service Manual, Heavy Artillery (B.L. 60-pr.) Battery, 1916 (docs/research-60pdr.md)',
  fat14: 'Field Artillery Training, 1914 (docs/research-60pdr.md)',
  readme: 'README.md',
  brig: 'README: The brigade (four guns to a battery from May 1916)',
  barr: 'README: The creeping barrage (a typical figure; it varied from one attack to another)',
  crat: 'README: Craters',
  det: 'README: The gun detachments',
};
const f = (v, src, note) => ({ v, src, note });
const FR = (k) => `docs/french-artillery-sources.md: ${k}`;

// ---------------------------------------------------------------- the guns
const GUNS = [
  {
    id: 'qf18', name: '18-pounder', short: '18-pounder', sub: 'Field gun · R.F.A.', colour: '#c9a25a',
    build: (m, tex) => buildGun(m, tex),
    pose: (g, deg) => {
      Object.assign(g, { qeDeg: deg, qeTarget: deg, aosDeg: 0, aosTarget: 0, travDeg: 0, travTarget: 0, recoilPos: 0, breechT: 0, jumpAngle: 0 });
      g.update(0);
    },
    elevMax: 16,
    mapYdsBehind: 0,   // A Battery (B and C stand level with it, 330 yds either side)
    ranges: { max: 6525, charges: null },
    stats: {
      designation: 'Ordnance, Q.F. 18-pr. Mk II on Carriage, Field, Mk I',
      kind: 'Field gun',
      arm: f('Royal Field Artillery: three batteries of four in each field brigade', S.brig),
      calibre: f('3.3 in', S.w18),
      barrel: f('8 ft 1 in; 18 grooves', S.w18),
      breech: f('Single-motion interrupted screw', S.w18),
      weight: null,
      length: null,
      boreH: f('1.03 m (3 ft 4½ in), level with the trunnions', S.d18),
      wheels: f('4 ft 8 in, 12 spokes', S.w18),
      track: f('63 in', S.d18),
      shield: f('Steel, splinter-proof, with a lower shield', S.d18),
      shell: f('18½ lb', S.crat),
      natures: f('Shrapnel (375 balls); H.E. (under a pound of filling)', S.readme),
      loading: f('Fixed: shell and brass case in one round', 'src/guns/qf18.js'),
      mv: f('1,615 ft/s (492 m/s)', S.rt18),
      range: f('6,525 yds at 16°', S.rt18),
      elev: f('−5° to +16°', S.w18),
      trav: f('4½° each side', S.w18),
      recoil: f('About 41 in, the same at every elevation; hydraulic buffer and running-out springs, in a case above the barrel', S.h18),
      detachment: f('Six: Nos. 1 to 6', S.det),
      laying: f('Two men: the layer for line and angle of sight, No. 2 for range (independent line of sight)', S.readme),
      rofNormal: f('About 4 rounds a minute in a creeping barrage', S.barr),
      rofMax: null,
      tasks: f('Cutting the wire and men in the open, with shrapnel; trenches and strong points; the creeping barrage', 'README: Targets and The creeping barrage; Official History captions via The Long, Long Trail'),
      somme: f('808', S.oh, 'on 25,000 yds of front'),
    },
  },
  {
    id: 'fr75', name: '75 mm mle 1897', short: 'French 75', sub: 'Field gun · French artillery', colour: '#8fa6c9',
    build: (m) => build75(m),
    pose: (g, deg) => {
      Object.assign(g, { qeDeg: deg, qeTarget: deg, aosDeg: 0, aosTarget: 0, travDeg: 0, travTarget: 0, recoilPos: 0, breechT: 0, jumpAngle: 0 });
      g.update(0);
    },
    elevMax: 18,
    mapYdsBehind: null,   // not on a map yet
    ranges: { max: 7440, charges: null, alt: 'shrapnel 7,440 yds (6,800 m); H.E. 8,640 yds (7,900 m), both at 19° (HOA-1920 p. 83)' },
    stats: {
      designation: 'Matériel de 75 mm mle 1897',
      kind: 'Field gun',
      arm: f('French field artillery: batteries of four guns, three batteries to a groupe', FR('MUSEE-75; CHARENTE')),
      calibre: f('75 mm (2.95 in)', FR('FS-75')),
      barrel: f('2.733 m (8 ft 11½ in); 24 grooves', FR('FS-75; HOA-1920 p. 83')),
      breech: f('Nordenfelt eccentric screw: a threaded cylinder below the bore, turned 156° by one handle', FR('TM9-305 par. 7')),
      weight: f('1,138 kg (22 cwt 1 qr)', FR('FS-75')),
      length: f('4.70 m, muzzle to trail end', FR('FS-75')),
      boreH: f('1.026 m (3 ft 4½ in)', FR('HOA-1920 p. 83')),
      wheels: f('1.334 m (4 ft 4½ in)', FR('HOA-1920 p. 91')),
      track: f('1.52 m (60 in)', FR('FS-75')),
      shield: f('Steel, with a hinged top shield and an apron', FR('TM9-305 pars. 9, 13'), 'its size and thickness not found; drawn from photographs'),
      shell: f('H.E. 5.3 kg (11.7 lb); shrapnel 7.24 kg (16 lb)', FR('FS-75')),
      natures: f('Shrapnel (290 balls); H.E. (about 0.8 kg of melinite); gas, the obus spécial n° 5 (phosgene), from February 1916', FR('FS-75; GASCOUIN-1920') + '; docs/fr75-notes.md: Gas shell', 'the gas shell from modern histories, not a period notice'),
      loading: f('Fixed: shell and brass case in one round', FR('FS-75')),
      mv: f('H.E. 585 m/s (1,920 ft/s); shrapnel 530 m/s (1,740 ft/s)', FR('FS-75')),
      range: f('Shrapnel 6,800 m (7,440 yds); H.E. 7,900 m (8,640 yds)', FR('HOA-1920 p. 83'), 'at 19°, with US ammunition; ENG-1915 gives 6,500 m'),
      elev: f('−11° to +18°', FR('FS-75')),
      trav: f('3° each side, the carriage sliding along its axle', FR('KELLY-1920; HOA-1920 p. 90')),
      recoil: f('About 1.20 m (47 in), constant; hydropneumatic, secret until after the war', FR('ENG-1915 p. 7; MUSEE-75')),
      detachment: f('Seven: the chef de pièce and six', FR('GONDRY-1918 p. 58')),
      laying: f('Two men seated on the axle: the pointeur for line and angle of site, the tireur for range (independent line of sight)', FR('HOA-1920 p. 86')),
      rofNormal: f('6 rounds a minute advisable (US)', FR('TM9-305 par. 4b')),
      rofMax: f('About 20 a minute in theory; up to 30 on trial', FR('MUSEE-75; HOA-1920 p. 80')),
      tasks: f('Shrapnel against men in the open, H.E. on trenches and wire, barrages, sweeping fire over an area', FR('AF-1918')),
      somme: f('444 French 75s on 15 km', FR('GASCOUIN-1920 p. 169'), 'the French sector of the Somme'),
    },
  },
  {
    id: 'how45', name: '4.5-inch howitzer', short: '4.5-in how.', sub: 'Field howitzer · R.F.A.', colour: '#7fb3a8',
    build: (m, tex) => buildHowitzer(m, tex),
    pose: (g, deg) => {
      Object.assign(g, { qeDeg: deg, qeTarget: deg, drumDeg: deg, aosDeg: 0, aosTarget: 0, travDeg: 0, travTarget: 0, recoilPos: 0, breechT: 0, jumpAngle: 0 });
      g.update(0);
    },
    elevMax: 45,
    mapYdsBehind: 440,   // D (Howitzer) Battery, about 440 yds behind A
    // src/guns/how45.js CHARGES: the range table's greatest range for each charge
    ranges: { max: 6600, charges: [{ n: '1', yds: 2700 }, { n: '2', yds: 3300 }, { n: '3', yds: 3900 }, { n: '4', yds: 4900 }, { n: '5', yds: 6600 }] },
    stats: {
      designation: 'Ordnance, Q.F. 4.5-in. Howitzer Mk I on Carriage, Field, 4.5-in. How. Mk I',
      kind: 'Field howitzer',
      arm: f('Royal Field Artillery: the howitzer battery (D) of each field brigade, four howitzers', S.brig),
      calibre: '4.5 in',
      barrel: f('13.4 calibres; 32 grooves', S.m45),
      breech: f('A square block sliding across the jacket, worked by one lever; percussion, trip action, fired with a lanyard', S.h45),
      weight: null,
      length: null,
      boreH: f('3 ft 9 in', S.h45),
      wheels: f('4 ft 8 in, 12 spokes (as the 18-pr’s)', S.m45),
      track: f('5 ft 3 in', S.h45),
      shield: f('Steel, fixed to the axletree, leaning back, the upper part folding; a hood over the dial sight; no lower shield', S.h45),
      shell: f('35 lb', S.crat),
      natures: f('Shrapnel; H.E. (4.3 lb of amatol); gas (the howitzers’ alone among the field pieces)', 'README: Craters and Gas shell; src/guns/how45.js'),
      loading: f('Separate: shell, then a short brass cartridge of a core and four increments', S.rt45),
      mv: f('550 to 1,000 ft/s, by charge (1 to 5)', S.rt45),
      range: f('6,600 yds (charge 5)', S.rt45, 'charges 1–4: 2,700, 3,300, 3,900, 4,900 yds'),
      elev: f('−5° to +45°', S.m45),
      trav: f('3° each side', S.m45),
      recoil: f('40 in level, cut down to 20 in at 45°; hydraulic buffer and running-out springs', S.h45),
      detachment: f('Six: Nos. 1 to 6', S.det),
      laying: f('One man, from the left: dial sight on a reciprocating carrier', S.readme),
      rofNormal: null,
      rofMax: null,
      tasks: f('Trenches and strong points, with H.E. falling steeply; gas shell on hostile batteries. No part in the creeping barrage', 'README: Gas shell and The creeping barrage'),
      somme: f('202', S.oh, 'on 25,000 yds of front'),
    },
  },
  {
    id: 'how6', name: '6-inch 26-cwt howitzer', short: '6-in 26-cwt', sub: 'Siege howitzer · R.G.A.', colour: '#d08a66',
    build: (m) => { const g = buildHow6(m); bakeGun(g, g.keep); return g; },
    pose: (g, deg) => {
      Object.assign(g, { travDeg: 0, recoilPos: 0, breechT: 0 });
      g.setElev(deg);
    },
    elevMax: 45,
    mapYdsBehind: 1100,   // the siege battery, about 1,100 yds behind A Battery
    // src/heavies.js HOW6_SPEC: charge 4 from the US Handbook of Ordnance Data; 1–3 from ASSUMED velocities
    ranges: { max: 10000, charges: [{ n: '1', yds: 4100, assumed: true }, { n: '2', yds: 6100, assumed: true }, { n: '3', yds: 7600, assumed: true }, { n: '4', yds: 10000 }], alt: 'Clarke gives 9,500 yds, Farndale 9,800' },
    stats: {
      designation: 'Ordnance, B.L. 6-inch 26-cwt. Howitzer Mk I on Carriage, Travelling, Mk I',
      kind: 'Siege (heavy) howitzer',
      arm: f('Royal Garrison Artillery: a siege battery of four (six from 1917), under the corps heavy artillery', 'docs/heavy-artillery-notes.md: Organisation and numbers'),
      calibre: f('6 in', S.h6),
      barrel: f('87.55 in long; bore 13.3 calibres; 30 grooves; wire-wound. The howitzer alone 25½ cwt (2,856 lb)', S.h6),
      breech: f('Welin screw on a carrier hinged on the right; fired by lanyard', S.h6),
      weight: f('72 cwt 2 qr 22 lb (8,142 lb; 3,693 kg)', S.h6, 'carriage with howitzer; limber 10 cwt more'),
      length: f('17 ft 6 in (5.33 m)', S.h6, 'carriage with howitzer'),
      boreH: f('4 ft 3 in, spade buried; 5 ft 9 in greatest, firing', S.h6),
      wheels: f('5 ft, 14 oak spokes, 6-in tyres', S.h6),
      track: f('6 ft 7 in; 7 ft 10 in over the axle', S.h6),
      shield: f('None', S.h6),
      shell: f('100 lb (H.E. Mk XVI: 11 lb 5 oz of H.E.)', S.h6),
      natures: f('H.E. Chemical shell is in the 1919 handbook (its 1916 filling not known). 6-in howitzer shrapnel existed, but nothing shows the 26-cwt firing it in 1916', `${S.h6}; ${S.toa}`),
      loading: f('Separate: shell rammed, then the charge in silk bags, no case. Four portions in 1916 (charges 1–4)', S.mk18),
      mv: f('1,240 ft/s, full charge', S.od18, 'the lower charges’ not recorded'),
      range: f('10,000 yds, full charge', S.od18, 'Clarke 9,500; Farndale 9,800'),
      elev: f('0° to +45°', S.h6),
      trav: f('4° each side, on the saddle', S.h6),
      recoil: f('About 52 in level (54 in on the plates), cut down to 24 in at 45°; hydraulic buffer and hydro-pneumatic recuperator', S.h6),
      detachment: f('Ten: Nos. 1 to 10', S.gd6),
      laying: f('No. 3 for line at the dial sight, No. 1 for elevation', S.gd6),
      rofNormal: f(null, null, 'the drill gives no times; the demonstration’s takes about 25 s a round'),
      rofMax: f('2 rounds a minute', S.w6),
      tasks: f('The corps’ fire plan: trenches, emplacements, strong points and hostile batteries; roads and railways', 'docs/heavy-artillery-notes.md: Tasks on the Somme (Official History via The Long, Long Trail)'),
      somme: f('104', S.oh, 'on 25,000 yds of front'),
    },
  },
  {
    id: 'gun60', name: '60-pounder gun', short: '60-pr', sub: 'Heavy gun · R.G.A.', colour: '#8fae6a',
    build: (m) => { const g = buildGun60(m); bakeGun(g, g.keep); return g; },
    pose: (g, deg) => {
      Object.assign(g, { travDeg: 0, recoilPos: 0, breechT: 0 });
      g.setElev(deg);
    },
    elevMax: 21.5,
    mapYdsBehind: 1375,   // the heavy battery, about 1,375 yds behind A Battery (its siting ASSUMED: src/maps.js)
    // the range tables: full charge (2,080 ft/s) and reduced (1,550 ft/s), 2-c.r.h. shell, at the carriage's
    // 21° 30′; the 8-c.r.h. shell of 1917 reached about 12,280 yds
    ranges: { max: 10850, charges: [{ n: 'reduced', yds: 8520 }, { n: 'full', yds: 10850 }], alt: '12,280 yds with the 8-c.r.h. shell of 1917' },
    stats: {
      designation: 'Ordnance, B.L. 60-pr. Mk I on Carriage, Field, B.L. 60-pr. Mk I',
      kind: 'Heavy (field) gun',
      arm: f('Royal Garrison Artillery: a heavy battery of four, under the corps heavy artillery (six from mid-1916 on the Western Front, by one secondary source)', `${S.fsm60}; Wikipedia citing Farndale`),
      calibre: f('5 in (60-lb shell)', S.h60),
      barrel: f('168.05 in long; bore 32 calibres; 24 grooves; wire-wound. The gun alone 39 cwt (4,368 lb)', S.h60),
      breech: f('Single-motion interrupted screw, hinged on the right: one pull opens it; fired by lanyard and friction tube', `${S.h60}; ${S.gd60}`, 'the tube for 1916–17 assumed from the 1915 drill'),
      weight: f('91 cwt 3 qr 7 lb (10,283 lb; 4,664 kg)', S.h60, 'carriage with gun and two firing shoes; 88 cwt packed in 1921'),
      length: f('21 ft 7 in on the ground', S.h60, 'trail on the ground, with the gun'),
      boreH: f('4 ft 4.4 in', S.h60),
      wheels: f('5 ft, 14 spokes, 6-in tyres', S.h60),
      track: f('5 ft 2 in', S.h60, 'the plan measures 58.4 in between tyre centres: unresolved'),
      shield: f('None', S.fat14, '“unprovided with shields”'),
      shell: f('60 lb (common lyddite, shrapnel; H.E. with 6 lb of explosive, 8 c.r.h., from 1917)', `${S.h60}; ${S.h60b}`),
      natures: f('Shrapnel and common lyddite in 1914–16; H.E., shrapnel and gas, 8 c.r.h., from 1917', `${S.h60b}; ${S.rt60}`),
      loading: f('Separate: shell rammed, then the cartridge in a silk bag, no case. Full charge 9 lb 7 oz cordite; reduced 4 lb 15 oz', `${S.h60}; ${S.rt60}`),
      mv: f('2,080 ft/s full; 1,550 ft/s reduced', S.rt60),
      range: f('10,850 yds full charge at 21° 30′ (2-c.r.h.); 12,280 yds with the 8-c.r.h. shell', S.rt60, 'the range tables run to 34° 48′, with the trail dug in'),
      elev: f('−5° to +21° 30′', S.h60),
      trav: f('4° each side; 3° above 16½°', S.h60),
      recoil: f('About 55 in, constant at every elevation (60 in at most); hydraulic buffer, two spring running-out presses', `${S.h60}; ${S.h60b}`),
      detachment: f('Ten: Nos. 1 to 10', S.gd60),
      laying: f('No. 3 lays (oscillating sight for elevation, dial sight for line); No. 4 works the gears, loads and rams', S.gd60),
      rofNormal: f(null, null, 'not found in the handbooks or drill'),
      rofMax: f(null, null, 'not found'),
      tasks: f('With the other heavies on the Somme: hostile batteries, railways and roads, trenches and strong points', 'docs/heavy-artillery-notes.md: Tasks on the Somme (Official History via The Long, Long Trail)', 'the heavies as a whole; no source found gives the 60-pr’s share'),
      somme: f('128', S.oh, 'on 25,000 yds of front'),
    },
  },
  {
    id: 'bange155', name: '155 L de Bange mle 1877', short: '155 L', sub: 'Heavy gun · French artillery', colour: '#b39ad0',
    build: (m) => { const g = buildBange155(m); bakeGun(g, g.keep); return g; },
    pose: (g, deg) => {
      Object.assign(g, { travDeg: 0, recoilPos: 0, breechT: 0 });
      g.setElev(deg);
    },
    elevMax: 28,
    mapYdsBehind: null,   // on the Verdun map, not the summer farmland
    // 9,000 m with the normal charge (on a level platform), 11,900 m with the stronger charge of 1915
    ranges: { max: 13014, charges: [{ n: 'normal', yds: 9843 }, { n: '1915', yds: 13014 }], alt: '13,890 yds (12,700 m) with the cast-steel shell of 1915 (W-155L)' },
    stats: {
      designation: 'Canon de 155 L mle 1877 sur affût de siège et place mle 1877',
      kind: 'Heavy (siege and fortress) gun',
      arm: f('French heavy artillery: 738 in mobile service on 1 August 1916, horse-drawn or motorised', FR('W-155L')),
      calibre: f('155 mm (6.1 in)', FR('FS-155L')),
      barrel: f('4.2 m (13 ft 9 in), steel, hooped; 48 grooves. The gun alone 2,530 kg', FR('FS-155L')),
      breech: f('De Bange interrupted screw with its plastic obturator: turned a sixth, drawn back, swung out; fired by friction tube', FR('FS-155L')),
      weight: f('5,806 kg (5 tons 14 cwt); about 6,500 kg on wheel belts', FR('FS-155L; W-155L')),
      length: f('6 m (19 ft 8 in), muzzle to trail end', FR('FS-155L')),
      boreH: f('Trunnions 1.945 m (6 ft 4½ in)', FR('FS-155L'), 'built tall to fire over a 2-m parapet'),
      wheels: f(null, null, 'not found'),
      track: f('1.465 m (4 ft 9.7 in)', FR('FS-155L')),
      shield: f('None', null, 'the photographs show none'),
      shell: f('Obus allongé mle 1890, 43 kg (95 lb), 10.3 kg of melinite', FR('FS-155L; BASART')),
      natures: f('Common, long H.E., shrapnel, case, armour-piercing; the cast-steel shell of 1915; gas (n° 5) from late 1916', FR('FS-155L; BASART; GASCOUIN-1920 p. 195') + '; docs/fr75-notes.md: Gas shell'),
      loading: f('Separate: shell rammed, then the charge in a cloth bag. Poudre B 3.2 kg for 470 m/s; black-powder charges still in store', FR('FS-155L; FS-ART')),
      mv: f('470 m/s (1,540 ft/s); 561 m/s (1,840 ft/s) with the stronger charge of 1915', FR('FS-155L; W-155L')),
      range: f('9,000 m (9,843 yds); 11,900 m (13,014 yds) with the 1915 charge', FR('FS-155L; W-155L'), 'at 28°'),
      elev: f('−12° to +28°', FR('FS-155L'), 'W-155L gives −10°'),
      trav: f('4° on the carriage; more by shifting the trail', FR('W-155L')),
      recoil: f('No recoil mechanism: the whole piece ran back up wooden ramps and was run up and relaid every round', FR('FS-155L; W-155L'), 'on a platform, a hydraulic brake of 1883 held it to 0.9 m'),
      detachment: f(null, null, 'the 1916 drill not found; ten are shown'),
      laying: f(null, null, 'the 1916 drill not found'),
      rofNormal: f('1 round a minute at most', FR('FS-155L')),
      rofMax: f(null, null, 'not found'),
      tasks: f('Counter-battery and the enemy’s rear; at Verdun beside the 75s in great numbers, but no high-angle fire', FR('GASCOUIN-1920 pp. 193–195; FS-155L')),
      somme: f('140 on 18 km', FR('GASCOUIN-1920 pp. 169–170'), 'the French sector of the Somme; the OCR reads 440'),
    },
  },
  {
    id: 'rim155', name: '155 C Rimailho mle 1904 TR', short: '155 C', sub: 'Heavy howitzer · French artillery', colour: '#c97f94',
    build: (m) => { const g = buildRim155(m); bakeGun(g, g.keep); return g; },
    pose: (g, deg) => {
      Object.assign(g, { travDeg: 0, recoilPos: 0, breechT: 0 });
      g.setElev(deg);
    },
    elevMax: 41,
    mapYdsBehind: null,   // on the Verdun map, not the summer farmland
    // 6,280 m with the full charge; about 4,000 m in practice, the full charge avoided (GUD-HFH)
    ranges: { max: 6868, charges: [{ n: 'full', yds: 6868 }], alt: 'about 4,374 yds (4,000 m) in practice: the full charge broke breeches and rods (GUD-HFH)' },
    stats: {
      designation: 'Obusier de 155 C mle 1904 TR (Rimailho)',
      kind: 'Heavy field howitzer, quick-firing',
      arm: f('French heavy artillery: 104 in 26 batteries of four in 1914; 23 left in November 1918', FR('P1418')),
      calibre: f('155 mm (6.1 in)', FR('FS-RIM')),
      barrel: f('2.4 m (7 ft 10 in), 15.5 calibres: the de Bange 155 C barrel of 1881. With its brake and sleeve 1,175 kg', FR('FS-RIM')),
      breech: f('Interrupted screw, two threaded and two plain sectors, on a carrier on two rods: opened by the recoil itself, closed by a handwheel that drove the case and shell home', FR('FS-RIM')),
      weight: f('3,100–3,200 kg (about 3 tons 1 cwt)', FR('FS-RIM; W-RIM')),
      length: f('4.75 m (15 ft 7 in)', FR('FS-RIM')),
      boreH: f('Trunnions 1.5 m (4 ft 11 in)', FR('FS-RIM')),
      wheels: f(null, null, 'not found; about 1.5 m is drawn'),
      track: f('1.47 m (4 ft 10 in)', FR('FS-RIM')),
      shield: f('None', null, 'the photographs show none'),
      shell: f('Obus allongé mle 1890, 43 kg (95 lb), 10.3 kg of melinite', FR('FS-RIM')),
      natures: f('H.E.; shrapnel; gas (n° 5) from late 1916', FR('W-RIM') + '; docs/fr75-notes.md: Gas shell'),
      loading: f('Semi-fixed: the shell laid on the tray, the charge of Poudre B, 0.9 or 1.1 kg, in a brass case hooked on the screw', FR('FS-RIM')),
      mv: f('291 m/s (955 ft/s) with the full charge', FR('FS-RIM')),
      range: f('6,280 m (6,868 yds); in practice about 4,000 m', FR('FS-RIM; GUD-HFH')),
      elev: f('0° to +41°', FR('W-RIM'), 'fr.wikipedia gives +43°'),
      trav: f('100 millièmes (about 5.6°), the carriage sliding on its axle', FR('FS-RIM')),
      recoil: f('Hydropneumatic brake: 1.40 m level, 0.90 m at the greatest elevation; compressed-air equilibrator', FR('FS-RIM')),
      detachment: f('Nine: chef de pièce, pointeur, tireur, chargeur, two pourvoyeurs, artificier, two auxiliaires', FR('P1418'), 'the 1922 drill for the 155 C Schneider; the 1913 drill for this piece not read'),
      laying: f('An independent sight on the left, the pointeur seated; drift corrected on it', FR('FS-RIM')),
      rofNormal: f('5 rounds a minute', FR('FS-RIM')),
      rofMax: f('6 a minute', FR('W-RIM; P1418'), 'in 1914 batteries broke down firing too long at that rate'),
      tasks: f('Trenches and shelters at short range; at Verdun in 1916 by Fort Souville, breaking down more and more often', FR('W-RIM; P1418')),
      somme: f(null, null, 'not found'),
    },
  },
];

// The table's rows: [key, heading]; a key of null starts a section.
const ROWS = [
  [null, 'What it was'],
  ['designation', 'Designation'], ['kind', 'Type'], ['arm', 'Manned by'],
  [null, 'The piece'],
  ['calibre', 'Calibre'], ['barrel', 'Barrel'], ['breech', 'Breech'], ['weight', 'Weight in action'],
  ['length', 'Length overall'], ['boreH', 'Height of bore'], ['wheels', 'Wheels'], ['track', 'Track'], ['shield', 'Shield'],
  [null, 'Measured off the models, as shown'],
  ['mLen', 'Length overall'], ['mH', 'Greatest height'], ['mW', 'Greatest width'],
  [null, 'Ammunition and ballistics'],
  ['shell', 'Shell'], ['natures', 'Natures'], ['loading', 'Loading'], ['mv', 'Muzzle velocity'], ['range', 'Greatest range'],
  ['elev', 'Elevation'], ['trav', 'Traverse'], ['recoil', 'Recoil'],
  [null, 'In action'],
  ['detachment', 'Detachment'], ['laying', 'Laying'], ['rofNormal', 'Rate of fire, usual'], ['rofMax', 'Rate of fire, greatest'],
  ['tasks', 'Usual tasks, 1916'], ['somme', 'On the Somme, 1 July 1916'],
];

// Distances on the summer farmland map, in yards in front of A Battery (the 18-pounders): README, Downrange
// and Open farmland, summer. Illustrative ground, not a particular place.
const MAP_REFS = [
  { yds: 1600, name: 'British front', full: 'British front line, about 1,600 yds' },
  { yds: 1850, name: 'German front', full: 'German front line, about 1,850 yds (no man’s land about 250 yds)' },
  { yds: 3100, name: 'Village', full: 'The village, about 3,100 yds' },
  { yds: 4400, name: 'Hostile battery', full: 'The German field battery, about 4,400 yds' },
  { yds: 5250, name: 'Second position', full: 'The German second position, about 5,200–5,300 yds' },
  { yds: 7200, name: 'Railhead', full: 'The railhead and dumps, about 7,200 yds' },
];

// ---------------------------------------------------------------- formatting
const ftIn = (m) => {
  let inches = Math.round(m / IN);
  const ft = Math.floor(inches / 12); inches -= ft * 12;
  return inches ? `${ft} ft ${inches} in` : `${ft} ft`;
};
const dimText = (m) => `${m.toFixed(2)} m · ${ftIn(m)}`;
const yds = (n) => n.toLocaleString('en-GB');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------- the table
function buildTable() {
  const t = $('stats');
  let h = '<thead><tr><th></th>';
  for (const g of GUNS) h += `<th style="--c:${g.colour}">${esc(g.name)}</th>`;
  h += '</tr></thead><tbody>';
  for (const [key, head] of ROWS) {
    if (!key) { h += `<tr class="sec"><th colspan="${GUNS.length + 1}">${esc(head)}</th></tr>`; continue; }
    h += `<tr><th>${esc(head)}</th>`;
    for (const g of GUNS) {
      if (key[0] === 'm' && key !== 'mv') { h += `<td class="model" id="${key}-${g.id}">…</td>`; continue; }
      const c = g.stats[key];
      const o = c == null ? { v: null } : typeof c === 'string' ? { v: c } : c;
      const title = o.src ? ` title="${esc(o.src)}"` : '';
      const note = o.note ? `<span class="note">${esc(o.note)}</span>` : '';
      h += o.v == null ? `<td class="none"${title}>—${note}</td>` : `<td${title}>${esc(o.v)}${note}</td>`;
    }
    h += '</tr>';
  }
  t.innerHTML = h + '</tbody>';
}

function buildSources() {
  $('sources').innerHTML = [
    '<b>6-inch 26-cwt howitzer:</b> War Office, <i>Handbook of the B.L. 6-inch 26-cwt. Mk I Howitzer on Mk I Travelling Carriage</i>, 1919 (dimensions, weights, recoil, ammunition); US Ordnance Department, <i>Handbook of Ordnance Data</i>, 1918 (muzzle velocity and range); General Staff, <i>Gun Drill for the 6-inch B.L. 26-cwt Howitzer</i>, 1920 (the detachment); <i>Explanatory List of Service Markings</i>, 1918 (the four charges of 1916); Clarke and Farndale as relayed by Wikipedia (other ranges, rate of fire). The ranges of charges 1–3 rest on assumed velocities.',
    '<b>18-pounder:</b> the Mk I carriage drawings, Wikipedia and a militaria article, as listed in the README’s <i>How accurate is the 18-pounder?</i>; <i>Handbook for the 18-pr Q.F. Gun</i>, 1913 (recoil); the range table (6,525 yds at 16°).',
    '<b>4.5-inch howitzer:</b> the 4.5-in. How. Mk II range table (charges, velocities, ranges); <i>Handbook for the 4.5-inch Q.F. Howitzer</i>, 1915 (dimensions, the breech mechanism, the cradle and its recoil gear); museum photographs (the shield and the breech).',
    '<b>155 L de Bange:</b> the French sources gathered in docs/french-artillery-sources.md (FS-155L, W-155L after Vauvillier, BASART, Gascouin 1920); the photographs in the album <i>Matériel de l’artillerie</i>. Its drill of 1916 has not been found.',
    '<b>155 C Rimailho:</b> the French sources gathered in docs/rim155-notes.md: a period <i>cours d’artillerie</i> quoted by Fort’Séré (FS-RIM), Wikipedia (W-RIM), the forum Pages 14-18 (P1418) and Gudmundsson’s <i>Tactical Notebook</i> (GUD-HFH); the museum photographs in Brussels. Its drill of 1913 has not been read.',
    '<b>Numbers on the Somme:</b> the Official History (Edmonds, <i>Military Operations, France and Belgium, 1916</i>, vol. 1), as tabulated by The Long, Long Trail.',
    '<b>Distances on the map:</b> the demonstration’s summer farmland, which is typical ground, not a particular place.',
    'All as gathered in the project’s README.md, docs/heavy-artillery-notes.md and docs/research-6in-ranges-ammo.md, which give pages and plates.',
  ].map((p) => `<p>${p}</p>`).join('');
}

// ---------------------------------------------------------------- the reach chart
let chartFrom = 'gun';
function buildChart() {
  const onMap = chartFrom === 'map';
  $('range-lede').textContent = onMap
    ? 'Each piece’s greatest range, from where its battery stands on the summer farmland: yards in front of A Battery, the 18-pounders. The ticks are the map’s targets.'
    : 'Each piece’s greatest range in yards, from the gun. For the howitzers, each band ends at the greatest range of that charge. The ticks are the farmland map’s distances from the 18-pounders.';
  const W = 440, L = 84, R = 12, rowH = 36, axisH = 36;
  const off = (g) => (onMap && g.mapYdsBehind != null ? g.mapYdsBehind : 0);
  const lo = Math.min(0, ...GUNS.map((g) => -off(g)));
  const hi = Math.max(...GUNS.map((g) => g.ranges.max - off(g)), ...MAP_REFS.map((r) => r.yds));
  const x0 = Math.floor(lo / 1000) * 1000, x1 = Math.ceil((hi + 200) / 1000) * 1000;
  const X = (y) => L + (y - x0) / (x1 - x0) * (W - L - R);
  // the map's labels, each in the first row where it doesn't run into the one before
  const rowEnds = [];
  const refs = MAP_REFS.map((r) => {
    const x = X(r.yds), w = r.name.length * 5.6 + 6;
    let a = x - w / 2; a = Math.max(L - 20, Math.min(W - R - w, a));
    let row = rowEnds.findIndex((end) => a > end);
    if (row < 0) { row = rowEnds.length; rowEnds.push(0); }
    rowEnds[row] = a + w;
    return { ...r, x, a, w, row };
  });
  const top = 14 + rowEnds.length * 12 + 14;
  const H = top + GUNS.length * rowH + axisH;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Greatest range of each piece, in yards">`;
  s += '<defs>';
  for (const g of GUNS) s += `<pattern id="hatch-${g.id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="${g.colour}" opacity="0.28"/><line x1="0" y1="0" x2="0" y2="5" stroke="${g.colour}" stroke-width="2.2"/></pattern>`;
  s += '</defs>';
  // grid and axis
  const bottom = top + GUNS.length * rowH;
  s += '<g class="axis">';
  for (let y = x0; y <= x1; y += 1000) {
    const x = X(y);
    s += `<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${bottom}" stroke="rgba(239,230,207,${y === 0 ? 0.35 : 0.08})"/>`;
    if ((y / 1000) % 2 === 0 || x1 - x0 <= 8000) s += `<text x="${x}" y="${bottom + 13}" text-anchor="${y === x1 ? 'end' : 'middle'}">${y === 0 ? '0' : yds(y)}</text>`;
  }
  s += `<text x="${W - R}" y="${bottom + 30}" text-anchor="end">${onMap ? 'yards in front of A Battery' : 'yards from the gun'}</text></g>`;
  // the map's distances, labels staggered in two rows
  s += '<g class="ref">';
  for (const r of refs) {
    const ly = 12 + r.row * 12;
    s += `<line x1="${r.x}" y1="${ly + 3}" x2="${r.x}" y2="${bottom}" stroke="rgba(239,230,207,0.32)" stroke-dasharray="2 3"><title>${esc(r.full)}</title></line>`;
    s += `<text x="${r.a + r.w / 2}" y="${ly}" text-anchor="middle"><title>${esc(r.full)}</title>${esc(r.name)}</text>`;
  }
  s += '</g>';
  // a row for each piece
  GUNS.forEach((g, i) => {
    const yMid = top + i * rowH + rowH / 2, bh = 15, by = yMid - bh / 2 + 2;
    const start = -off(g);
    s += `<text class="gunlab" x="${L - 10}" y="${yMid + 5}" text-anchor="end">${esc(g.short || g.name)}</text>`;
    const ch = g.ranges.charges || [{ n: '', yds: g.ranges.max }];
    let prev = 0;
    ch.forEach((c, k) => {
      const a = X(start + prev), b = X(start + c.yds), w = Math.max(0, b - a);
      const op = ch.length === 1 ? 0.9 : 0.35 + 0.6 * (k + 1) / ch.length;
      const fill = c.assumed ? `url(#hatch-${g.id})` : g.colour;
      s += `<rect x="${a}" y="${by}" width="${w}" height="${bh}" fill="${fill}" opacity="${c.assumed ? 1 : op}"><title>${esc(g.name)}${c.n ? `, charge ${c.n}` : ''}: ${yds(c.yds)} yds${c.assumed ? ' (from an assumed velocity)' : ''}</title></rect>`;
      if (c.n && w > 11) s += `<text class="chg${op < 0.65 || c.assumed ? ' lt' : ''}" x="${a + w / 2}" y="${by + bh - 4}" text-anchor="middle">${c.n}</text>`;
      prev = c.yds;
    });
    const endX = X(start + g.ranges.max);
    s += `<text class="val" x="${endX + 4}" y="${by - 3}" text-anchor="${endX > W - 50 ? 'end' : 'start'}">${yds(g.ranges.max)}</text>`;
    if (onMap && start < 0) s += `<circle cx="${X(start)}" cy="${by + bh / 2}" r="2.6" fill="${g.colour}"/>`;
  });
  s += '</svg>';
  const assumed = GUNS.filter((g) => g.ranges.charges?.some((c) => c.assumed));
  let note = '<p class="chart-note">';
  note += GUNS.filter((g) => g.ranges.charges).map((g) => `${esc(g.name)}: charges ${g.ranges.charges.map((c) => `${c.n} ${yds(c.yds)}`).join(', ')} yds.`).join(' ');
  if (assumed.length) note += ` Hatched: worked out from assumed velocities, since no range table of the time has been found (${assumed.map((g) => esc(g.name)).join(', ')}).`;
  for (const g of GUNS) if (g.ranges.alt) note += ` ${esc(g.name)}: ${esc(g.ranges.alt)}.`;
  if (onMap) note += ' The dot marks where each battery stands.';
  else note += ' D Battery stands about 440 yds behind A, the siege battery about 1,100 yds and the heavy battery about 1,375: see “As placed on the map”.';
  note += '</p>';
  $('chart').innerHTML = s + note;
}

// ---------------------------------------------------------------- the scene
const host = $('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// as main.js: AgX tone mapping and sRGB output, so the materials look as they do in the demonstration
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.inset = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
host.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const SKY = new THREE.Color(0xc9d3d8);
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 80, 300);

// reflections: a pale sky over a grey-green ground, as main.js's sky and ground domes give
{
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xb9c8d6, side: THREE.BackSide })));
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x59604a, side: THREE.BackSide })));
  scene.environment = pm.fromScene(env, 0.04).texture;
  pm.dispose();
}
const sun = new THREE.DirectionalLight(0xfff0dc, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xdde6ee, 0x6a6e58, 0.9));
const SUN_DIR = new THREE.Vector3(-0.55, 0.8, -0.35).normalize();   // high, from the front-left

// the ground: plain, light grey-green, ruled in metre squares with a stronger line every 5 m
function gridTexture() {
  const px = 64, n = 5, c = document.createElement('canvas');
  c.width = c.height = px * n;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(40, 48, 32, 0.16)';
  for (let i = 0; i < n; i++) { g.fillRect(i * px, 0, 1.5, c.height); g.fillRect(0, i * px, c.width, 1.5); }
  g.fillStyle = 'rgba(40, 48, 32, 0.32)';
  g.fillRect(0, 0, 3, c.height); g.fillRect(0, 0, c.width, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const GROUND = 500;
const groundTex = gridTexture();
groundTex.repeat.set(GROUND / 5, GROUND / 5);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb4baa6, map: groundTex, roughness: 1, metalness: 0 }));
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 1000);
camera.position.set(14, 9, -18);   // (until the guns are built and the first view is fitted to them)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 1;
controls.maxDistance = 300;

// ---------------------------------------------------------------- scale and dimension furniture
const inkMat = new THREE.LineBasicMaterial({ color: 0x23251d });
const RED = new THREE.MeshStandardMaterial({ color: 0xb4342a, roughness: 0.7 });
const WHITE = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x3a3d35, roughness: 0.9 });

// A scale pole 6 ft high, banded red and white by the foot
function scalePole() {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, FT, 12), i % 2 ? WHITE : RED);
    m.position.y = FT * (i + 0.5);
    m.castShadow = true;
    g.add(m);
  }
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 16), DARK);
  foot.position.y = 0.01; g.add(foot);
  return g;
}

// A plain figure of a man 6 ft tall (1.83 m), facing +Z
function figure() {
  const g = new THREE.Group();
  const part = (geo, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, DARK); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; g.add(m); };
  const H = 6 * FT;
  for (const s of [-1, 1]) {
    part(new THREE.CapsuleGeometry(0.075, 0.74, 4, 10), s * 0.1, 0.45, 0);            // legs
    part(new THREE.CapsuleGeometry(0.052, 0.58, 4, 10), s * 0.25, 1.17, 0, s * 0.07); // arms
  }
  part(new THREE.CapsuleGeometry(0.17, 0.42, 4, 12), 0, 1.15, 0);                     // body
  g.children.at(-1).scale.z = 0.6;
  part(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 10), 0, 1.53, 0);                // neck
  part(new THREE.SphereGeometry(0.11, 16, 12), 0, H - 0.13, 0);                       // head (crown at 6 ft)
  g.children.at(-1).scale.set(0.9, 1.15, 1);
  const d = document.createElement('div'); d.className = 'lab-pole'; d.textContent = 'a man 6 ft tall';
  const lab = new CSS2DObject(d); lab.position.y = H + 0.16; g.add(lab);
  return g;
}

function dimLabel(text, colour) {
  const d = document.createElement('div'); d.className = 'lab-dim'; d.textContent = text;
  if (colour) d.style.setProperty('--c', colour);
  return new CSS2DObject(d);
}
// A dimension line between a and b, with end ticks along `tick` (a direction), labelled in the middle
function dimLine(a, b, tick, text, labelOffset, colour) {
  const g = new THREE.Group();
  const t = tick.clone().multiplyScalar(0.12);
  const pts = [a, b, a.clone().add(t), a.clone().sub(t), b.clone().add(t), b.clone().sub(t)];
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), inkMat));
  const lab = dimLabel(text, colour);
  lab.position.copy(a).add(b).multiplyScalar(0.5).add(labelOffset || new THREE.Vector3());
  g.add(lab);
  return g;
}

// ---------------------------------------------------------------- measuring a gun
// Its true extent (every vertex of every visible mesh) in the space of `space`, with the point where
// it stands highest.
const _v = new THREE.Vector3(), _mat = new THREE.Matrix4();
function measure(root, space) {
  space.updateMatrixWorld(true);
  const inv = space.matrixWorld.clone().invert();
  const box = new THREE.Box3();
  const top = new THREE.Vector3(0, -Infinity, 0);
  const shown = (o) => { for (let p = o; p && p !== space; p = p.parent) if (!p.visible) return false; return true; };
  root.traverse((o) => {
    if (!o.isMesh || !shown(o)) return;
    const pos = o.geometry.attributes.position;
    if (!pos) return;
    _mat.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_mat);
      box.expandByPoint(_v);
      if (_v.y > top.y) top.copy(_v);
    }
  });
  return { box, top };
}

// ---------------------------------------------------------------- building the line
const entries = [];
let arrangement = 'abreast', elevMode = '10';
// (on a phone the dimension labels would crowd the guns out: off to start with there)
let showDims = !window.matchMedia('(max-width: 600px)').matches, showNames = true;
$('dims').checked = showDims;

function poseAll() {
  for (const e of entries) {
    const deg = elevMode === 'max' ? e.def.elevMax : +elevMode;
    e.def.pose(e.gun, deg);
    // the front of the gun (the muzzle) at z = 0 of its holder, centred across it
    e.gun.root.position.set(0, 0, 0);
    const { box } = measure(e.gun.root, e.holder);
    e.gun.root.position.set(-(box.min.x + box.max.x) / 2, 0, -box.min.z);
    const mm = measure(e.gun.root, e.holder);
    e.box = mm.box; e.top = mm.top;
    // what the models measure, into the table
    const len = e.box.max.z - e.box.min.z, h = e.box.max.y, w = e.box.max.x - e.box.min.x;
    const cell = (k, v) => { const td = $(`${k}-${e.def.id}`); if (td) td.textContent = dimText(v); };
    cell('mLen', len); cell('mH', h); cell('mW', w);
    for (const k of ['mLen', 'mH', 'mW']) { const td = $(`${k}-${e.def.id}`); if (td) td.title = `Measured off the model at ${deg}° elevation, the trail spade buried`; }
    e.label.position.set(0, h + 0.8, (e.box.min.z + e.box.max.z) * 0.45);
  }
  arrange();
}

// The scale pole and the dimension lines, on the side of the gun the side view looks at: s = +1 its
// right, −1 its left. The length is along the ground; the height is taken at its highest point.
const ROOM = 1.3;   // the room they take beside the gun
// (a label's element leaves the page only when the label itself is removed, not a group it is in)
const empty = (g) => {
  g.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); if (o.geometry && !o.isMesh) o.geometry.dispose(); });
  g.clear();
};
function furnish(e, s) {
  empty(e.furn); empty(e.dims);
  const len = e.box.max.z - e.box.min.z, h = e.box.max.y;
  const xD = s > 0 ? e.box.max.x + 0.32 : e.box.min.x - 0.32;
  const len3 = dimLine(new THREE.Vector3(xD, 0.012, e.box.min.z), new THREE.Vector3(xD, 0.012, e.box.max.z),
    new THREE.Vector3(1, 0, 0), `length ${dimText(len)}`, new THREE.Vector3(0, 0.05, len * 0.22), e.def.colour);
  const hgt = dimLine(new THREE.Vector3(xD, 0, e.top.z), new THREE.Vector3(xD, h, e.top.z),
    new THREE.Vector3(0, 0, 1), `height ${dimText(h)}`, new THREE.Vector3(0, h / 2 + 0.14, 0), e.def.colour);
  // a dashed line across from the highest point to the height line
  const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(xD, h, e.top.z), e.top.clone()]),
    new THREE.LineDashedMaterial({ color: 0x23251d, dashSize: 0.06, gapSize: 0.05 }));
  lead.computeLineDistances();
  e.dims.add(len3, hgt, lead);
  e.dims.visible = showDims;
  const pole = scalePole();
  // beside the wheels, so their height reads against it
  const axleZ = e.gun.root.position.z;   // (the builders put the axle at z = 0 of the gun)
  pole.position.set(s > 0 ? e.box.max.x + 0.95 : e.box.min.x - 0.95, 0, axleZ + 0.15);
  e.furn.add(pole);
  e.fbox = e.box.clone().expandByPoint(new THREE.Vector3(pole.position.x + 0.1 * s, 6 * FT, pole.position.z));
}

function arrange() {
  // Abreast: wheel to wheel, all facing −Z, fronts in line, the first on the right (numbered from the
  //   right, as a battery is), so from the front-right the smallest stands nearest.
  // End to end: broadside on, each pointing −X, one after another from the left, so the side view (from
  //   +Z, the guns' left) shows every profile whole.
  const abreast = arrangement === 'abreast';
  let x = 0;
  entries.forEach((e, i) => {
    furnish(e, abreast ? 1 : -1);
    // (end to end, the names alternate high and low, so each clears its neighbours' in the side view)
    e.label.position.y = e.box.max.y + 0.8 + (!abreast && i % 2 ? 4.2 : 0);
    if (abreast) {
      x -= e.box.max.x + ROOM;
      e.holder.rotation.y = 0;
      e.holder.position.set(x, 0, 0);
      x += e.box.min.x - 1.0;
    } else {
      e.holder.rotation.y = Math.PI / 2;     // −Z → −X; the gun's left (−X) → +Z
      e.holder.position.set(x, 0, 0);
      x += e.box.max.z - e.box.min.z + 1.8;
    }
  });
  hideLabels();
  // the man, at the near end of the line, facing the three-quarter view
  if (abreast) {
    // in the gap between the first two, a little ahead of the muzzles
    const a = entries[0], b = entries[1] || entries[0];
    man.position.set((a.holder.position.x + a.box.min.x + b.holder.position.x + b.box.max.x) / 2, 0, -1.2);
    man.rotation.y = Math.PI * 0.75;
  } else {
    man.position.set(-1.8, 0, 1.4);
    man.rotation.y = -Math.PI * 0.25;
  }
  scene.updateMatrixWorld(true);
  // the bounds of the whole line, for the shadow and the views
  bounds.makeEmpty();
  for (const e of entries) bounds.union(e.box.clone().applyMatrix4(e.holder.matrixWorld));
  bounds.expandByObject(man);
  bounds.min.y = 0;
  const c = bounds.getCenter(new THREE.Vector3()), r = bounds.getSize(new THREE.Vector3()).length() / 2 + 1;
  sun.position.copy(c).addScaledVector(SUN_DIR, 40);
  sun.target.position.copy(c);
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 });
  sun.shadow.camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------- the views
const bounds = new THREE.Box3();
const UP = new THREE.Vector3(0, 1, 0);
const VIEWS = {
  // (in a tall, narrow frame, more from the side, so the line recedes rather than spreading across it)
  three: { fov: 26, dir: (F, Sd, aspect) => F.clone().multiplyScalar(aspect < 1 ? 0.42 : 0.8).addScaledVector(Sd, 0.75).addScaledVector(UP, 0.48) },
  side: { fov: 9, dir: (F, Sd) => Sd.clone().addScaledVector(UP, 0.045) },
  front: { fov: 12, dir: (F) => F.clone().addScaledVector(UP, 0.08) },
  plan: { fov: 14, dir: (F) => UP.clone().addScaledVector(F, -0.002) },
};
let view = 'three';
const anim = { t: 1, p0: new THREE.Vector3(), p1: new THREE.Vector3(), q0: new THREE.Vector3(), q1: new THREE.Vector3(), f0: 24, f1: 24 };
function goView(name, instant = false) {
  view = name; userMoved = false;
  const V = VIEWS[name];
  const abreast = arrangement === 'abreast';
  const F = abreast ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(-1, 0, 0);   // the way the guns point
  const Sd = abreast ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);    // the side the side view looks at
  const dir = V.dir(F, Sd, camera.aspect).normalize();
  const centre = bounds.getCenter(new THREE.Vector3());
  centre.y = Math.max(0.6, bounds.max.y * 0.45);
  // fit the line to the view: the nearest distance at which every corner of its bounds (with room for
  // the labels above, and the buttons below) is inside the frame
  const fwd = dir.clone().negate();
  const upHint = Math.abs(fwd.y) > 0.99 ? F : UP;
  const right = new THREE.Vector3().crossVectors(fwd, upHint).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const tv = Math.tan(THREE.MathUtils.degToRad(V.fov / 2)), th = tv * camera.aspect;
  // (each gun's own box with its furniture, which fits the line much closer than one box round it all)
  const pts = [];
  for (const e of entries) {
    const b = e.fbox;
    for (let i = 0; i < 8; i++) {
      pts.push(new THREE.Vector3(i & 1 ? b.max.x + 0.3 : b.min.x - 0.3, i & 2 ? b.max.y + 0.8 : 0, i & 4 ? b.max.z : b.min.z).applyMatrix4(e.holder.matrixWorld));
    }
  }
  const mb = new THREE.Box3().setFromObject(man);
  for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? mb.max.x : mb.min.x, i & 2 ? mb.max.y + 0.3 : 0, i & 4 ? mb.max.z : mb.min.z));
  let dist = 0;
  for (const p of pts) {
    _v.copy(p).sub(centre);
    const d = _v.dot(dir);
    dist = Math.max(dist, d + Math.abs(_v.dot(right)) / (th * 0.86), d + Math.abs(_v.dot(up)) / (tv * 0.8));
  }
  // the haze: only well beyond the guns, however far back the long lens puts the camera
  scene.fog.near = dist + 30; scene.fog.far = dist + 260;
  anim.p0.copy(camera.position); anim.q0.copy(controls.target); anim.f0 = camera.fov;
  anim.p1.copy(centre).addScaledVector(dir, dist); anim.q1.copy(centre); anim.f1 = V.fov;
  anim.t = instant ? 1 : 0;
  if (instant) apply(1);
  for (const b of document.querySelectorAll('[data-view]')) b.classList.toggle('on', b.dataset.view === name);
}
function apply(k) {
  const s = k * k * (3 - 2 * k);
  camera.position.lerpVectors(anim.p0, anim.p1, s);
  controls.target.lerpVectors(anim.q0, anim.q1, s);
  camera.fov = anim.f0 + (anim.f1 - anim.f0) * s;
  camera.updateProjectionMatrix();
}
// a drag of the mouse ends a move between views
let userMoved = false;
controls.addEventListener('start', () => { anim.t = 1; userMoved = true; });

// ---------------------------------------------------------------- size and the loop
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
// (the view is fitted again to the new frame, unless you have moved the camera yourself since)
new ResizeObserver(() => { resize(); if (entries.length && !userMoved) goView(view, true); }).observe(host);

const man = figure();
man.visible = false;   // (until the guns are built)
man.traverse((o) => { if (o.isCSS2DObject) o.visible = false; });
scene.add(man);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (anim.t < 1) { anim.t = Math.min(1, anim.t + dt / 0.9); apply(anim.t); }
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  declutter();
});

// ---------------------------------------------------------------- start
buildTable();
buildSources();
buildChart();
resize();

// (built after a frame, so the page and the loading note show first: the materials take a moment)
requestAnimationFrame(() => setTimeout(() => {
  const { m, tex } = buildMaterials();
  for (const def of GUNS) {
    const gun = def.build(m, tex);
    const holder = new THREE.Group(); holder.name = `holder-${def.id}`;
    holder.add(gun.root);
    gun.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; } });
    const furn = new THREE.Group(), dims = new THREE.Group();
    holder.add(furn, dims);
    const d = document.createElement('div');
    d.className = 'lab-name'; d.style.setProperty('--c', def.colour);
    d.innerHTML = `${esc(def.name)}<small>${esc(def.sub)}</small>`;
    const label = new CSS2DObject(d);
    holder.add(label);
    scene.add(holder);
    entries.push({ def, gun, holder, furn, dims, label });
  }
  poseAll();
  man.traverse((o) => { o.visible = true; });
  goView('three', true);
  $('loading').classList.add('done');
  window.__compare = { scene, camera, controls, entries, renderer, goView, poseAll };
}, 30));

// ---------------------------------------------------------------- controls
for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => goView(b.dataset.view);
for (const b of document.querySelectorAll('[data-arr]')) b.onclick = () => {
  arrangement = b.dataset.arr;
  document.querySelectorAll('[data-arr]').forEach((x) => x.classList.toggle('on', x === b));
  arrange();
  goView(view);
};
for (const b of document.querySelectorAll('[data-elev]')) b.onclick = () => {
  elevMode = b.dataset.elev;
  document.querySelectorAll('[data-elev]').forEach((x) => x.classList.toggle('on', x === b));
  poseAll();
  goView(view);
};
$('dims').onchange = (ev) => { showDims = ev.target.checked; for (const e of entries) e.dims.visible = showDims; hideLabels(); };
$('names').onchange = (ev) => { showNames = ev.target.checked; hideLabels(); };
// (CSS2DRenderer shows a label whose own flag is set, whatever its group's: so the flags are set on the labels)
function hideLabels() {
  for (const e of entries) {
    e.label.visible = showNames;
    e.dims.traverse((o) => { if (o.isCSS2DObject) o.visible = showDims; });
  }
}
// A label that would land on one already placed is hidden, so a distant view isn't a heap of them: the
// names first, nearest gun first, then the man's, then the dimensions. They come back as the view opens.
const _w = new THREE.Vector3();
function declutter() {
  const items = [];
  const add = (o, rank) => {
    if (o.element.style.display === 'none') return;
    items.push({ el: o.element, rank, d: o.getWorldPosition(_w).distanceToSquared(camera.position) });
  };
  for (const e of entries) {
    add(e.label, 0);
    e.dims.traverse((o) => { if (o.isCSS2DObject) add(o, 2); });
  }
  man.traverse((o) => { if (o.isCSS2DObject) add(o, 1); });
  items.sort((a, b) => a.rank - b.rank || a.d - b.d);
  const rects = items.map((i) => i.el.getBoundingClientRect()), kept = [], P = 1;
  items.forEach((it, k) => {
    const r = rects[k];
    const hit = kept.some((q) => r.left < q.right + P && r.right > q.left - P && r.top < q.bottom + P && r.bottom > q.top - P);
    it.el.classList.toggle('lab-hid', hit);
    if (!hit) kept.push(r);
  });
}
for (const b of document.querySelectorAll('[data-from]')) b.onclick = () => {
  chartFrom = b.dataset.from;
  document.querySelectorAll('[data-from]').forEach((x) => x.classList.toggle('on', x === b));
  buildChart();
};

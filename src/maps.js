// The maps. Each describes the ground in front of (and round) the brigade: where the front lines,
// roads, village, infantry column and hostile battery are, and the shape of the ground itself.
//
// Neither is a real place or a particular day. They are settings typical of the Western Front in the
// middle years of the war, for showing how a brigade of field artillery was laid out and how it worked.
// The distances (front lines, guns, observation posts, the rear) follow the practice of the time; the
// country, the village and the targets are there to give the gunnery something to work on.
// The map in use is chosen by the address (?map=downs); everything that depends on it imports MAP.
//
// Lines (trench lines, roads) are sums of sines, so that the same curve can be drawn both in
// JavaScript (placing things) and in the ground shader (painting the roads and the shelled belt).
//   wave(c, [[a, b, p], …]) is  c + Σ a·sin(v / b + p)

import { sstep, mulberry } from './util.js';
const wave = (c, terms = []) => {
  const f = (v) => { let s = c; for (const [a, b, p] of terms) s += a * Math.sin(v / b + p); return s; };
  // GLSL expression in the variable v
  f.glsl = (v) => '(' + [c.toFixed(1), ...terms.map(([a, b, p]) => `${a.toFixed(2)} * sin(${v} / ${b.toFixed(1)} + ${p.toFixed(4)})`)].join(' + ') + ')';
  return f;
};

// Each map has its own country behind the British line (src/roadplan.js builds the roads from it; src/rear.js
// what stands beside them). net:
//   main      the main road, a pre-war road, from the rear to its road-head: where wheeled traffic stops, and
//             the old road to the village goes on, unused, across the lines (src/roadplan.js)
//   lane      a lane behind the guns, z = lane(x) for x in laneX (the field batteries' tracks run back to it);
//             laneOn: where it goes on beyond laneX
//   rearRoad  a road further back, z = rearRoad(x) for x in rearX (the heavies' tracks run back to it)
//   roads     other roads, lanes and tracks: [{ id, name, kind, pts }]
//   oldFrom   (if the main road does not end where the old road begins) the z the old road starts from
// heads: where the communication trenches begin, one for each of commTrenchesB; tracks are worn to each from
// the nearest road (src/roadplan.js). NIOTW p. 21: communication trenches "made to the front system from
// points on roads which can be reached without too much exposure to view".
// rear: an ammunition dump behind the batteries (at the end of a light railway, where there is one); the
// brigade's wagon lines; a reserve battalion's camp; the light railway's yard, where it starts (the
// standard-gauge railhead that feeds it would be several miles further back, off the map); an advanced
// dressing station, about 1½ miles behind the front; the track the wagons take up from their lines.
// None of it is a real place: where each stands is the demonstration's (ASSUMED).

// the farmland: the main road comes up diagonally from the left rear to a road-head about 1,000 yds behind
// the front line; a lane behind the guns, slanting across, crosses it; a second road goes forward on the right
const plainLane = (x) => 500 - 0.08 * x + 15 * Math.sin(x / 230);
const plainRear = (x) => 1800 + 0.12 * x + 30 * Math.sin(x / 380 + 1);
// the chalk downs: the main road comes up the valley behind the brigade to a road-head behind the crest,
// where a sunken road runs off along the back of the crest; the lane slants the other way
const downsLane = (x) => 520 - 0.12 * x + 10 * Math.sin(x / 230);
const downsRear = (x) => 1900 - 0.15 * x + 30 * Math.sin(x / 380 + 1);
// the dry hills: tracks only, the main one coming up on the right to the brow; tracks down the dry gullies
// (wadis) to the outposts on the lower slopes
const hillsLane = (x) => 500 + 0.1 * x + 12 * Math.sin(x / 210);
const hillsRear = (x) => 1750 + 0.1 * x + 25 * Math.sin(x / 400);

// ---------------- open farmland in summer: flat, open country ----------------
// The kit of the earlier part of the period: the PH gas helmet, men in shirtsleeves in the heat; the
// reserve battalion under canvas.
const plain = {
  id: 'plain',
  nation: 'british',   // whose guns (src/nation.js)
  name: 'Open farmland, summer',
  sub: 'flat, open country astride the front lines on a summer morning',
  summer: true,
  flat: true,
  zBritish: wave(-1480, [[18, 170, 0], [10, 53, 0.7]]),
  zGerman: wave(-1730, [[22, 210, 1], [9, 61, 0]]),
  zSupport: wave(-1930, [[20, 190, 2]]),
  // their second position, about 3,300 yds behind the front line, and what lies beyond it
  zSecond: wave(-4800, [[24, 260, 0.6], [9, 71, 1.3]]),
  camp: { x: 600, z: -5500 },
  railhead: { x: -250, z: -6600 },
  shelled: [-2010, -1440],
  farFront: { a: 380, b: 100, t: [-0.06, 0.1] },   // (the front beyond the map's edge: src/front.js FAR_M; ASSUMED)
  harassed: 0.35,   // (lightly shelled behind the lines, more round what the guns aimed at, the belt's edges ragged: src/harass.js; ASSUMED)
  hostile: { x: -650, z: -3972 },
  columnZ: -2470,
  village: { x: 120, z: -2860 },
  farm: { x: -430, z: -1260 },
  // The history of this ground (docs/battlefield-notes.md). The front set here where the armies met at the end of
  // September 1914 and hardly moved after; the French held it until the British took it over in the summer of
  // 1915. So there are no old front lines: the old works are a reserve line far behind the guns, dug and wired in
  // 1915 and never fought in, grassed over (src/oldline.js); scraps of the first trenches of 1914 between the
  // support and reserve lines (src/forward.js); and, where the lines were fought over underground, a field of
  // mine craters in no man's land (mines: src/mines.js), some from 1915 and grown over, some from this spring.
  oldLines: [{ id: 'old', z: wave(1230, [[25, 300, 0.4], [8, 90, 1.2]]), s: -1, wire: 'british', name: 'Old line' }],
  mines: { x0: 780, x1: 1030 },
  trackX: wave(120, [[40, 300, 0]]),
  net: {
    main: [[-1050, 3700], [-1150, 3200], [-1300, 2700], [-1380, 2200], [-1300, 1650], [-1150, 1050], [-1000, 560], [-780, 140], [-520, -200], [-230, -430], [80, -500]],
    lane: plainLane, laneX: [-1250, 1450], laneOn: [[1650, 560], [1820, 950], [1950, 1400], [2030, plainRear(2030)]],
    rearRoad: plainRear, rearX: [-3350, 3350],
    roads: [{ id: 'right', name: 'The road on the right', kind: 'lane', pts: [[700, plainLane(700)], [820, 250], [960, 0], [1080, -250], [1230, -480]] }],
  },
  heads: [[-1500, -640], [-760, -560], [-250, -425], [380, -560], [1236, -492], [1900, -600]],
  rear: {
    dump: { x: -700, z: 1000 }, wagons: { x: 1000, z: 2350 }, camp: { x: -950, z: 2450 }, railhead: { x: -150, z: 3350 }, ads: { x: -1450, z: 1050 },
    // the light railway, from the yard forward to the dump
    light: [[-520, 3350], [-600, 2900], [-660, 2300], [-720, 1700], [-740, 1300], [-715, 1015]],
    track: [[930, 2310], [820, 1900], [600, 1400], [380, 950], [260, 640], [230, plainLane(230)]],
  },
  poplars: true,
  // the corps heavy artillery behind the brigade (src/heavies.js; docs/heavy-artillery-notes.md): x, z is
  // No. 1 (the right-hand howitzer); interval in yards; lay: the target the battery is laid on
  heavies: {
    siege6: { id: 'siege6', name: 'Siege battery, R.G.A.', sub: '4 × 6-in 26-cwt howitzers · corps heavy artillery', x: -300, z: 1000, interval: 30, lay: 'battery' },
    // a heavy battery of four 60-pounders, 25 yds apart (Field Artillery Training, 1914); where it stood is
    // not recorded: to the right of the siege battery and a little further back (ASSUMED)
    heavy60: { id: 'heavy60', type: 'gun60', name: 'Heavy battery, R.G.A.', sub: '4 × B.L. 60-pr guns · corps heavy artillery', x: 420, z: 1250, interval: 25, lay: 'battery' },
  },
  commTrenchesG: [-2300, -1500, -620, 140, 860, 1700, 2450],
  commTrenchesB: [-1900, -1000, -300, 520, 1300, 2100],
  mgX: 380,
  op: null,   // observed from a ladder behind the guns
  seed: 1916,
  // the sun: midsummer in northern France
  date: { month: 7, day: 1, lat: 50.0, lon: 2.65, label: 'Midsummer' },
  startClock: 6.25,   // (a low morning sun, about 12° up, for long shadows: as low as 07:30 is on the spring downs)
  // zero hour, when the infantry go over: a summer morning after early mist
  // observation posts (src/ops.js). On flat country an observer needs height: a farmhouse loft, a tree.
  ops: [
    { id: 'farm', kind: 'loft', name: 'Farm OP', x: -411.5, z: -1285.2, eye: 9.5, serves: ['A', 'B'], note: 'in the loft of the farm barn, looking out through the gable end' },
    { id: 'tree', kind: 'tree', name: 'Tree OP', x: 760, z: -1180, eye: 15, serves: ['C', 'D'], note: 'on a platform 50 ft up a shell-stripped elm' },
    { id: 'foo', kind: 'trench', name: 'Forward observer', x: 150, eye: 1.15, serves: 'all', note: 'a forward observation officer in the British front line, by periscope' },
  ],
};

// ---------------- chalk downs in spring: rolling chalk country ----------------
// The kit of the later part of the period: the small box respirator, everyone in tunics in the cold; the
// reserve battalion in Nissen huts. The brigade in a fold behind a low crest, with an
// observation post on the crest; the front lines across the valley bottom beyond; the German lines
// climbing the far slope to a village on the ridge; a higher ridge behind that, where a hostile battery
// stands at the edge of a wood; a company of infantry coming down a fold of the hill from the village.
const downs = {
  id: 'downs',
  nation: 'british',   // whose guns (src/nation.js)
  name: 'Chalk downs, spring',
  sub: 'rolling chalk downland: guns behind a crest, the enemy on the ridges beyond',
  summer: false,
  flat: false,
  zBritish: wave(-1450, [[20, 190, 0.3], [9, 57, 1.1]]),
  zGerman: wave(-1700, [[24, 230, 1.4], [10, 66, 0]]),
  zSupport: wave(-1900, [[22, 200, 2.3]]),
  // their second position along the higher ridge, and a camp and railhead on the plateau behind it
  zSecond: wave(-4750, [[24, 260, 0.6], [9, 71, 1.3]]),
  camp: { x: 600, z: -5250 },
  railhead: { x: -300, z: -6600 },
  shelled: [-1980, -1410],
  farFront: { a: 450, b: 120, t: [0.08, -0.14] },   // (bending forward on the right, as the line did at a salient; ASSUMED)
  harassed: 0.5,
  far: { a: 55, s: 1900 },   // (the downs rolling on beyond, in long rounded ridges: src/ground.js)   // (shelled behind the lines, heavier than the farmland; the belt's edges ragged: src/harass.js; ASSUMED)
  hostile: { x: -700, z: -4080 },
  columnZ: -2420,
  village: { x: 300, z: -2960 },
  farm: { x: -560, z: -1230 },
  reserveBack: 420,   // (on the valley's far slope, 460 yds behind the front line: src/front.js; on the left, where the
  // valley's floor lies further back, 500 m, so that it is on the slope and not at its foot: reserveZ, below)
  // The history of this ground (docs/battlefield-notes.md). In October 1914 the front set two miles and more
  // behind where it is now; the French offensives of May–June and September 1915 carried it forward to the
  // valley, and the British took it over in March 1916. So behind the guns lie the front lines of early 1915,
  // two years given up and grassed over (src/oldline.js): the old German front line, facing back the way the
  // French came (s: +1, its wire on the side towards us), and 200 yds behind it the old French line, with the
  // old no man's land between them, its shell holes and mine craters grown over (src/main.js, src/mines.js).
  oldLines: [
    { id: 'german-1915', z: wave(1390, [[30, 350, 2], [9, 85, 0.3]]), s: 1, wire: 'german', name: 'Old German line, 1915' },
    { id: 'french-1915', z: wave(1585, [[24, 330, 2.6], [8, 77, 1.1]]), s: -1, wire: 'thin', name: 'Old French line, 1915' },
  ],
  trackX: wave(300, [[70, 380, 2950 / 380]]),
  net: {
    main: [[600, 3700], [420, 3000], [200, 2300], [60, 1700], [20, 1150], [120, 750], [520, 430], [640, 80], [560, -230], [326, -420]],
    lane: downsLane, laneX: [-1050, 467],
    rearRoad: downsRear, rearX: [-3350, 3350],
    // the sunken road: an old lane worn down between chalk banks along the back of the crest (MASEFIELD)
    roads: [{ id: 'sunken', name: 'The sunken road', kind: 'sunken', pts: [[326, -420], [120, -385], [-150, -340], [-420, -305], [-650, -250]] }],
  },
  heads: [[-1150, -520], [-640, -256], [-262, -330], [200, -403], [900, -470], [1700, -560]],   // (three open into the sunken road)
  rear: {
    dump: { x: -750, z: 1150 }, wagons: { x: -1400, z: 2300 }, camp: { x: 560, z: 2600 }, railhead: { x: -200, z: 3350, flip: -1 }, ads: { x: 170, z: 980 },
    light: [[180, 3350], [0, 2900], [-250, 2400], [-500, 1900], [-700, 1500], [-765, 1180]],
    track: [[-1330, 2260], [-1250, 1900], [-1150, 1400], [-1060, 1000], [-1000, 800], [-960, downsLane(-960)]],
  },
  poplars: false,
  commTrenchesG: [-2300, -1500, -620, 140, 860, 1700, 2450],
  commTrenchesB: [-1900, -1000, -300, 520, 1300, 2100],
  mgX: -380,
  // Arras, April 1917: siege batteries still had four howitzers (most were made up to six from the middle
  // of 1917 on); the battery stands behind the crest, as on the farmland (docs/heavy-artillery-notes.md)
  heavies: {
    siege6: { id: 'siege6', name: 'Siege battery, R.G.A.', sub: '4 × 6-in 26-cwt howitzers · corps heavy artillery', x: -300, z: 1000, interval: 30, lay: 'battery' },
    // a heavy battery of four 60-pounders, 25 yds apart (Field Artillery Training, 1914); where it stood is
    // not recorded: to the right of the siege battery and a little further back (ASSUMED)
    heavy60: { id: 'heavy60', type: 'gun60', name: 'Heavy battery, R.G.A.', sub: '4 × B.L. 60-pr guns · corps heavy artillery', x: 420, z: 1250, interval: 25, lay: 'battery' },
  },
  op: { x: 40, note: 'Field glasses ×6, from the observation post on the crest' },   // z found on the crest
  seed: 1917,
  // the sun: early spring in northern France
  date: { month: 4, day: 9, lat: 50.29, lon: 2.78, label: 'Early spring' },
  ops: [
    { id: 'crest', kind: 'crest', name: 'Crest OP', x: 40, eye: 1.9, serves: ['A', 'B'], note: 'dug into the crest in front of the guns' },
    { id: 'knoll', kind: 'summit', name: 'Knoll OP', x: 1250, z: -800, r: 120, eye: 1.7, serves: ['C'], note: 'on the knoll to the right, looking obliquely across the valley' },
    { id: 'hill', kind: 'summit', name: 'Hill OP', x: -1500, z: -300, r: 150, eye: 1.7, serves: ['D'], note: 'on the round hill to the left, high above the valley' },
    { id: 'foo', kind: 'trench', name: 'Forward observer', x: 160, eye: 1.15, serves: 'all', note: 'a forward observation officer in the British front line, by periscope' },
  ],
  // the ground: heights (m) along the line of fire, bent and varied across it
  profile: [[5000, 95], [3000, 80], [1500, 55], [800, 22], [300, 5], [0, 0], [-250, 1.5], [-420, 3], [-560, 3.5],
    // (the valley's floor at 1,180 m; the slope up to our front line steady past it, so that the support line,
    // 160 m behind the front, lies on the slope 10 m above the floor and not in it: docs/battlefield-notes.md)
    [-700, 0], [-850, -22], [-1000, -58], [-1180, -85], [-1300, -74], [-1450, -60], [-1700, -22], [-1900, 5],
    [-2200, 40], [-2550, 92], [-2950, 150], [-3250, 154], [-3550, 132], [-3900, 175], [-4300, 245], [-4800, 278],
    [-5600, 290], [-8000, 260], [-14000, 210]],
  // hills and folds: { x, z, h, r } (round), or along a line for the fold the track comes down
  bumps: [
    { x: -1500, z: -300, h: 70, r: 430 },     // a round hill on the left of the brigade
    { x: 2300, z: -1500, h: 120, r: 650 },    // high ground on the right flank
    { x: -2500, z: -2800, h: 80, r: 600 },
    { x: -950, z: -2150, h: 38, r: 320 },     // a spur running down from the far ridge
    { x: 1500, z: 900, h: 50, r: 500 },
    { x: -2600, z: 1200, h: 60, r: 700 },
    { x: 1300, z: -3300, h: -45, r: 450 },    // a hollow in the far ridge
    { x: 1250, z: -800, h: 30, r: 260 },      // a knoll on the near slope, right of the line of fire
  ],
};
downs.fold = { depth: 24, width: 115, z0: -2880, z1: -1750 };   // along the track to the village

// ---------------- dry hills in southern Palestine, autumn 1917: guns high above their targets ----------------
// Typical of the Palestine campaign at the time of the third battle of Gaza (late October and November
// 1917), without being any particular place: the brigade on the brow of a ridge of dry, stony hills; the
// ground falling away in front of the guns, five hundred feet, cut by dry gullies, to a plain where the
// front lines run; a village of flat-roofed houses with its mosque and its gardens hedged with prickly
// pear, and a mound (an old tell) out on the plain; more hills far beyond.
// The front is open, as it was facing Beersheba: no continuous lines on either side. The Ottoman works
// are redoubts dug round low rises, a mile and more apart, with thin wire and no concrete (the
// machine-gun post is a stone sangar roofed with timber); the British hold only outposts on the lower
// slopes, some 650 yds short of them. The reserve camp is under canvas.
// Every target is well below the guns, so the angle of sight is down (depression) and large: the
// lesson of this ground. The guns are on the brow, not behind it: firing down at targets this far below,
// the barrel is laid near the horizontal, or below it for the nearer ones, and a crest in front of the
// guns would stop the shells. (Guns that had to fire down onto low ground were sited forward like this.)
// The heat thins the air and warms the charges, so the guns shoot long until they correct for it; and
// from the middle of the morning the heat haze over the plain makes the fall of shot hard to see.
// The enemy is the Ottoman army ("the Turks" to the British of the day).
// The history of this ground (docs/battlefield-notes.md): the front had stood since April, through six months of
// stalemate along the Gaza–Beersheba line, after the second battle of Gaza (WP-STALEMATE). In that battle an
// attack across the open plain was stopped short of the redoubts, the men digging in where they lay, and
// withdrawn that night to the line held since (as the 54th Division was, back to Sheikh Abbas: WP-GAZA2). Their
// scrapes are still out on the plain (scrapes), half filled with blown dust: in dry country nothing grows over
// them. Where, and how many: ASSUMED.
const hills = {
  id: 'hills',
  nation: 'british',   // whose guns (src/nation.js)
  name: 'Dry hills, Palestine',
  sub: 'guns on a ridge high above a dry plain, southern Palestine, autumn 1917',
  summer: true,
  flat: false,
  dry: true,
  enemy: 'Turkish',
  climate: { tempF: 75, swing: 11, inHg: -0.12, windK: 0.8 },
  zBritish: wave(-1130, [[14, 260, 0.6], [6, 70, 1.9]]),   // (the line of the outposts)
  zGerman: wave(-1760, [[26, 220, 2.1], [9, 64, 0.4]]),
  zSupport: wave(-1960, [[22, 195, 1.2]]),
  zSecond: wave(-4600, [[30, 280, 0.2], [10, 75, 2.2]]),
  camp: { x: 700, z: -5300 },
  railhead: { x: -350, z: -6500 },
  shelled: [-2080, -1500],   // (only round the redoubts: front.js worksMask)
  far: { a: 110, s: 1500, ridged: true },   // (stony ridges on every side: src/ground.js)
  hostile: { x: -700, z: -3900 },
  columnZ: -2450,
  village: { x: 150, z: -2900 },
  farm: { x: -480, z: -1300 },
  trackX: wave(150, [[50, 320, 0.4]]),
  net: {
    main: [[1500, 3700], [1300, 3000], [1080, 2300], [920, 1700], [830, 1150], [780, 700], [720, 350], [670, 150], [650, 60]],
    lane: hillsLane, laneX: [-900, 757],
    rearRoad: hillsRear, rearX: [-2500, 963],
    oldFrom: -110,   // (the old track up from the village is lost on the stony ridge just short of the brow)
    roads: [
      // down the dry gullies to the outposts at x = 760 and −1040 (src/front.js, OUTPOSTS)
      { id: 'wadi-r', name: 'The track down the wadi', kind: 'path', pts: [[650, 60], [652, -200], [648, -480], [652, -700], [668, -870], [700, -980], [748, -1019]] },
      { id: 'wadi-l', name: 'The track down the wadi', kind: 'path', pts: [[-900, hillsLane(-900)], [-880, 100], [-850, -250], [-830, -520], [-822, -720], [-845, -900], [-880, -980], [-1052, -1014]] },
    ],
  },
  heads: [],
  rear: {
    dump: { x: 560, z: 980 }, wagons: { x: -700, z: 1950 }, camp: { x: 1420, z: 2620 }, ads: { x: 1150, z: 1600 },
    // no railway: the Egyptian Camel Transport Corps' lines, and a water point (src/rear.js)
    camels: { x: 760, z: 2450 }, water: { x: 860, z: 2150 },
    track: [[-650, 1905], [-600, 1500], [-560, 1000], [-520, 700], [-500, hillsLane(-500)]],
  },
  poplars: false,
  commTrenchesG: [-2300, -1500, -620, 140, 860, 1700, 2450],
  commTrenchesB: [-1900, -1000, -300, 520, 1300, 2100],
  mgX: 380,
  // Third Gaza: the corps' heavy artillery groups had siege batteries; a 6-in 26-cwt battery here is
  // ASSUMED, not yet confirmed from an order of battle (docs/heavy-artillery-notes.md)
  heavies: {
    siege6: { id: 'siege6', name: 'Siege battery, R.G.A.', sub: '4 × 6-in 26-cwt howitzers · corps heavy artillery', x: -300, z: 1000, interval: 30, lay: 'battery' },
    // a heavy battery of four 60-pounders, 25 yds apart (Field Artillery Training, 1914); where it stood is
    // not recorded: to the right of the siege battery and a little further back (ASSUMED)
    heavy60: { id: 'heavy60', type: 'gun60', name: 'Heavy battery, R.G.A.', sub: '4 × B.L. 60-pr guns · corps heavy artillery', x: 420, z: 1250, interval: 25, lay: 'battery' },
  },
  // an open front (front.js): Ottoman redoubts on low rises, a mile and more apart, and British outposts
  // every 650 yds or so along the lower slopes (the forward observer is in the one at x = 160)
  open: {
    redoubts: [
      { xc: 50, w: 570, backW: 420, depth: 200, onSupport: true },               // the brigade's targets are in this one
      { xc: -2330, w: 260, backW: 170, depth: 150, dz: -45, bow: 30 },
      { xc: 2260, w: 240, backW: 160, depth: 140, dz: 35, bow: 25 },
    ],
    outposts: { first: 160, every: 600 },
  },
  op: { x: 40, note: 'Field glasses ×6, from the observation post on the brow of the ridge' },
  // the scrapes of April's attack: along x0..x1, about `short` m short of the redoubt's front (src/main.js)
  scrapes: { x0: -430, x1: 300, short: 330 },
  seed: 1915,
  date: { month: 10, day: 30, lat: 31.45, lon: 34.6, utc: 2, label: 'Late October 1917' },   // (the army in Palestine kept Egyptian time)
  startClock: 7.25,
  weather: 'clear',   // (clear: the usual weather there before the winter rains)
  ops: [
    // (not on the brow itself: the slope below it bulges, and hides the foot of the ridge and the near plain; the post is
    // forward, on the 'military crest', where the whole slope down to the plain can be seen)
    { id: 'crest', kind: 'crest', name: 'Brow OP', x: 40, z: -520, eye: 1.9, serves: ['A', 'B'], note: 'dug into the forward slope below the brow, where the whole fall of the ground to the plain can be seen' },
    { id: 'spur', kind: 'summit', name: 'Spur OP', x: 1300, z: -560, r: 140, eye: 1.7, serves: ['C'], note: 'on a spur running down towards the plain, right of the line of fire' },
    { id: 'knoll', kind: 'summit', name: 'Knoll OP', x: -1450, z: -380, r: 160, eye: 1.7, serves: ['D'], note: 'on a knoll on the ridge to the left' },
    { id: 'foo', kind: 'trench', name: 'Forward observer', x: 160, eye: 1.15, serves: 'all', note: 'a forward observation officer in an outpost on the lower slopes, by periscope' },
  ],
  // the ground along the line of fire: the ridge the guns stand on, its brow just behind the 18-pounders
  // (whose batteries stand 0–45 m back), the ground already falling at the guns and on down to the
  // plain; the plain itself; hills far beyond
  profile: [[5000, 75], [3000, 58], [1500, 36], [700, 16], [300, 6], [60, 0], [0, -5], [-60, -11], [-150, -19], [-300, -31], [-450, -43], [-600, -58],
    [-800, -79], [-1000, -104], [-1200, -130], [-1400, -150], [-1600, -161], [-1800, -166], [-2100, -169], [-3000, -171],
    [-4000, -166], [-4800, -150], [-5600, -118], [-7000, -60], [-10000, 10], [-14000, 60]],
  bumps: [
    { x: -1450, z: -380, h: 35, r: 300 },     // a knoll on the ridge, left
    { x: 1300, z: -560, h: 22, r: 260 },      // a spur running down, right
    { x: -2700, z: -700, h: 95, r: 850 },     // the ridge climbs on either flank
    { x: 2700, z: -800, h: 85, r: 800 },
    // dry gullies down the face of the ridge
    { x: -820, z: -700, h: -16, r: 170 }, { x: -840, z: -900, h: -20, r: 190 }, { x: -870, z: -1100, h: -14, r: 170 },
    { x: 640, z: -760, h: -18, r: 180 }, { x: 670, z: -980, h: -22, r: 200 }, { x: 700, z: -1200, h: -12, r: 160 },
    { x: 1120, z: -3300, h: 16, r: 240 },     // an old tell out on the plain
    // the low rises the Ottoman redoubts are dug round
    { x: 50, z: -1900, h: 9, r: 560 }, { x: -2330, z: -1850, h: 12, r: 330 }, { x: 2260, z: -1760, h: 10, r: 300 },
    { x: -2000, z: -7300, h: 130, r: 1600 }, { x: 2400, z: -8200, h: 160, r: 1900 },   // the hills beyond
  ],
};


// ---------------- the heights above the Meuse, summer 1916: the French at Verdun ----------------
// Typical of the right bank at Verdun in the summer of 1916, without being any particular place: a groupe of
// 75s in a fold behind the crest of a low ridge; in front, a wooded ravine, then a spur where the lines run,
// the ground there churned into shell holes, then a second ravine; beyond it the next ridge, and on its crest a fort taken by the
// enemy, like Douaumont in February; a ruined village on its near slope. On the left the ridge falls a
// hundred metres to the valley of the Meuse, with the river, the canal and the railway along its floor; on
// the right, on the near ridge, a fort still held. The town lies some miles behind, down the valley,
// out of sight but always there: everything comes up to it, by road and by the narrow-gauge railway, and is
// carried forward from it at night. None of it is a real place: the shape of the ground, the forts, the
// village and the distances are the demonstration's (ASSUMED), after the Verdun ground described in
// docs/verdun-notes.md.
// a ravine's bottom, winding: [x, z, floor, half-width] every 60 m from x0 to x1 (MAP.ravines, src/ground.js)
const winding = (x0, x1, zf, ff, wf) => {
  const pts = [], n = Math.ceil(Math.abs(x1 - x0) / 60);
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; pts.push([x, zf(x), ff(x), wf(x)]); }
  return pts;
};
// the Verdun ravines: the two main ones (winding: every 60 m), then the side gullies off them
function verdunRavines() {
  const lerp = (x, pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [xa, a] = pts[i], [xb, b] = pts[i + 1]; if (x >= Math.min(xa, xb) && x <= Math.max(xa, xb)) return a + (b - a) * sstep(0, 1, (x - xa) / (xb - xa)); } return x > pts[0][0] ? pts[0][1] : pts[pts.length - 1][1]; };
  // the further ravine and the nearer, each from its head on the right to the Meuse, the spur between them
  // running down to the valley with the lines along it (they do not meet: if they did, the lines would run
  // along the floor where they join)
  const B = winding(3000, -2650, (x) => lerp(x, [[3000, -2260], [0, -2120], [-1000, -2070], [-2200, -2090], [-2650, -2090]]) + 48 * Math.sin(x / 520 - 0.9) * sstep(-2400, -1800, x) + 22 * Math.sin(x / 190 + 0.4),
    (x) => lerp(x, [[3000, -3], [1800, -30], [0, -56], [-2200, -88], [-2650, -104]]), (x) => lerp(x, [[3000, 60], [1800, 180], [0, 240], [-2200, 270], [-2650, 300]]) * (1 + 0.22 * Math.sin(x / 310 + 1.1) + 0.1 * Math.sin(x / 113)));
  const A = winding(2850, -2650, (x) => lerp(x, [[2850, -880], [0, -1030], [-900, -1080], [-1800, -1110], [-2650, -1120]]) + 55 * Math.sin(x / 430 + 0.6) * sstep(-2100, -1500, x) + 26 * Math.sin(x / 170 + 2.3),
    (x) => lerp(x, [[2850, -2], [1500, -30], [0, -48], [-2200, -88], [-2650, -104]]), (x) => lerp(x, [[2850, 55], [1500, 190], [0, 220], [-2200, 270], [-2650, 300]]) * (1 + 0.22 * Math.sin(x / 280 + 2.6) + 0.1 * Math.sin(x / 127 + 1)));
  // side gullies: every 400–700 m along each, on one side or the other, slanting back towards the head (they
  // join downstream), curving, ending in a rounded head, as ravines on limestone do; none where the batteries,
  // the forts, the village or the observation posts stand
  const rand = mulberry(1916), out = [{ pts: B }, { pts: A }];
  const clear = (x, z) => !(Math.abs(x + 40) < 640 && z > -720) && Math.hypot(x - 250, z + 3350) > 330 && Math.hypot(x - 1650, z + 420) > 300
    && !(Math.abs(x - 350) < 380 && Math.abs(z + 2700) < 200) && Math.hypot(x + 1500, z + 300) > 260 && x < 3100 && x > -2350
    // (nor under the brigade's targets in the lines, the wire, the front line, the machine-gun post and the
    // support line, which the observation posts must see: gullies cross the lines elsewhere)
    && ![[60, -1630], [-240, -1662], [-380, -1658], [-120, -1904]].some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 170);
  for (const main of [A, B]) {
    for (let k = 3 + Math.floor(rand() * 4); k < main.length - 4; k += 7 + Math.floor(rand() * 5)) {
      const [xj, zj, fj, wj] = main[k], side = rand() < 0.5 ? -1 : 1, L = 300 + rand() * 450, a = (50 + rand() * 30) * Math.PI / 180;
      const curl = (rand() < 0.5 ? -1 : 1) * (0.25 + rand() * 0.35);   // (how far it swings off a straight line, and which way)
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, along = L * t, off = Math.sin(t * Math.PI) * curl * L * 0.35 + (rand() - 0.5) * 18 * t;
        const x = xj + Math.cos(a) * along * 0.75 + off * side * Math.sin(a), z = zj + side * Math.sin(a) * along - off * Math.cos(a) * 0.5;
        pts.push([x, z, fj + 3 + (2 - fj) * Math.pow(t, 1.6), wj * (0.6 - 0.15 * t) * (0.85 + 0.3 * rand())]);
      }
      if (pts.some(([x, z], i) => i > 1 && !clear(x, z))) continue;
      out.push({ pts });
    }
  }
  return out;
}
const VR = verdunRavines();
const verdunLane = (x) => 520 - 0.12 * x + 10 * Math.sin(x / 230);
const verdunRear = (x) => 1900 - 0.15 * x + 30 * Math.sin(x / 380 + 1);
const verdun = {
  id: 'verdun',
  nation: 'french',   // whose guns (src/nation.js)
  name: 'Heights of the Meuse, summer 1916',
  sub: 'French 75s in a ravine above the Meuse, a fort lost on the ridge in front: Verdun, 1916',
  summer: true,
  // (the batteries some 280 m up on the heights: the barometer about 25 mm below the sea's, at 0.09 mm a
  // metre, AF-1918 App. 4; the weather's air otherwise the summer maps')
  climate: { tempF: 63, swing: 9, inHg: -1 },
  flat: false,
  soil: 'limestone',   // (MICHELIN-1919: "the hard limestone plateau"; the spoil of shell holes pale)
  holedFront: true,   // (the front lines held from shell holes joined by scraps of trench: src/targets.js)
  harassed: true,   // (the whole map shelled, lightly, more round what the guns aimed at; the belt's edges ragged: src/harass.js)
  abandoned: true,   // (no one has farmed here since the people were sent away in 1916: every field gone to weeds)
  woods: 0.06,   // (a few woods at random; the rest stand on the ravines' sides: woodZones, below)
  zBritish: wave(-1430, [[30, 210, 0.9], [12, 61, 0.2]]),   // (the French front line)
  zGerman: wave(-1690, [[34, 240, 2.2], [12, 70, 0.6]]),
  zSupport: wave(-1900, [[26, 210, 0.4]]),
  zSecond: wave(-4750, [[24, 260, 0.6], [9, 71, 1.3]]),
  camp: { x: 650, z: -5300 },
  railhead: { x: -300, z: -6600 },
  shelled: [-2450, -1150],   // (wider than on the other fronts: months of shelling by both sides)
  farFront: { a: 600, b: 150, t: [-0.05, 0.25] },   // (on the right bending back south, as the line ran from Fleury by Vaux towards the Woëvre; ASSUMED)
  far: { a: 70, s: 1300, ridged: true },   // (the Meuse heights going on, narrow ridges and deep ravines: src/ground.js)
  hostile: { x: -650, z: -4080 },
  columnZ: -2420,
  village: { x: 350, z: -2700 },
  farm: { x: -560, z: -1230 },
  reserveBack: 420,
  trackX: wave(300, [[70, 380, 2950 / 380]]),
  net: {
    main: [[600, 3700], [420, 3000], [200, 2300], [60, 1700], [20, 1150], [120, 750], [520, 430], [640, 80], [560, -230], [326, -420]],
    lane: verdunLane, laneX: [-1050, 467],
    rearRoad: verdunRear, rearX: [-2050, 3350],
    roads: [
      { id: 'sunken', name: 'The sunken road', kind: 'sunken', pts: [[326, -420], [120, -385], [-150, -340], [-420, -305], [-650, -250]] },
      // each fort had its road from the town (MICHELIN-1919): the held fort's runs to its gorge; the lost fort's,
      // from the village up to its gorge, is cut by the lines and lost in the shell holes
      { id: 'fortroad', name: 'The road to the fort', kind: 'lane', pts: [[640, 80], [900, 60], [1180, -40], [1420, -170], [1590, -290]] },
      { id: 'oldfort', name: 'The old road to the lost fort', kind: 'old', pts: [[350, -2700], [330, -2860], [300, -3020], [275, -3170]] },
      // the path worn along the floor of the nearer ravine, the way the reliefs and the carrying parties came
      // up, out of sight of the enemy (ASSUMED)
      { id: 'ravinepath', name: 'The path along the ravine', kind: 'path', pts: VR[1].pts.filter(([x]) => x < 700 && x > -1900).map(([x, z]) => [x, z]) },
    ],
  },
  heads: [[-1150, -520], [-640, -256], [-262, -330], [200, -403], [900, -470], [1700, -560]],
  rear: {
    dump: { x: -750, z: 1150 }, wagons: { x: -1400, z: 2300 }, camp: { x: 560, z: 2600 }, railhead: { x: -200, z: 3350, flip: -1 }, ads: { x: 170, z: 980 },
    // the narrow-gauge railway (60 cm) forward from its yard to the dump
    light: [[180, 3350], [0, 2900], [-250, 2400], [-500, 1900], [-700, 1500], [-765, 1180]],
    track: [[-1330, 2260], [-1250, 1900], [-1150, 1400], [-1060, 1000], [-1000, 800], [-960, verdunLane(-960)]],
  },
  poplars: false,
  commTrenchesG: [-2300, -1500, -620, 140, 860, 1700, 2450],
  commTrenchesB: [-1900, -1000, -300, 520, 1300, 2100],
  mgX: -380,
  // the army's heavy artillery behind the groupe: a battery of four 155 L de Bange, 25 yds apart, about 1,500 m
  // behind the 75s, on the far side of the road up from the town (ASSUMED: where such a battery stood is not
  // recorded). A battery of four Rimailhos by the held fort, on its reverse slope: in 1916 the Rimailhos of
  // the 106e RAL fought by Fort Souville (docs/rim155-notes.md); here about 2.7 km from the German support
  // line, inside the 4,000 m they kept to (the place itself ASSUMED).
  heavies: {
    bange: { id: 'bange', type: 'bange155', name: 'Batterie de 155 L', sub: '4 × 155 L de Bange mle 1877 · artillerie lourde', x: 1000, z: 1500, interval: 25, lay: 'battery' },
    rim: { id: 'rim', type: 'rim155', name: 'Batterie de 155 C', sub: '4 × 155 C Rimailho mle 1904 TR · artillerie lourde', x: 1350, z: 250, interval: 22, lay: 'support' },
  },
  // what the rear is called here (src/roadplan.js, src/rear.js): everything came up the one road from Bar-le-Duc,
  // the Voie Sacrée, by lorry, and beside it by the metre-gauge Meusien railway, to the town; forward of it
  // by the army's 60 cm railways and by horse (docs/verdun-notes.md)
  names: {
    main: 'The road up from the town',
    railhead: ['Narrow-gauge yard', 'stores up the Voie Sacrée by lorry and by the Meusien railway to the town, and forward from here by the 60 cm railway'],
    ads: ['Dressing station', 'poste de secours: the wounded brought back from the aid posts in the line'],
  },
  // the forts (src/verdun.js): one lost on the far ridge, one held on the near ridge to the right
  forts: [
    { id: 'fort-lost', name: 'The lost fort', held: 'german', x: 250, z: -3350, r: 150, rot: 0.2 },
    { id: 'fort-held', name: 'The fort on the right', held: 'french', x: 1650, z: -420, r: 120, rot: -0.4 },
  ],
  // the Meuse: its valley floor along x = valley.x(z), `depth` below the guns, `floor` m wide, the sides
  // `side` m across; the river, the canal and the railway along the floor, each `off` m from the middle
  // (river, canal, rail) and so wide (riverW, canalW) (src/verdun.js)
  valley: { x: wave(-2950, [[160, 1700, 0.3], [60, 610, 1.1]]), depth: 105, floor: 900, side: 650, river: -140, riverW: 70, canal: 220, canalW: 20, rail: 330,
    // the river winding across its floor (the canal beside it cut straight, as the Canal de l'Est was), in bends a
    // few kilometres long and smaller ones within them, kept off the canal and inside the floor; straight
    // through the town, whose quays and bridges are laid out on it (src/town.js). Its course ASSUMED.
    meander: wave(-20, [[190, 520, 0.4], [60, 210, 1.7], [18, 80, 0.9]]) },
  // the town, down the valley behind the guns: out of sight from them, its cathedral towers seen from the heights
  town: { x: -2950, z: 6200 },
  op: { x: 40, note: 'Field glasses ×6, from the observation post on the crest' },
  seed: 1916,
  date: { month: 8, day: 1, lat: 49.19, lon: 5.42, label: 'High summer 1916' },
  startClock: 6.5,
  ops: [
    { id: 'crest', kind: 'crest', name: 'Crest OP', x: 40, eye: 1.9, serves: ['A', 'B'], note: 'dug into the crest in front of the guns' },
    { id: 'knoll', kind: 'summit', name: 'Fort OP', x: 1650, z: -420, r: 120, eye: 2.4, serves: ['C'], note: 'in an armoured observation post on the fort, looking obliquely across the ravine' },
    { id: 'hill', kind: 'summit', name: 'Hill OP', x: -1500, z: -300, r: 150, eye: 1.7, serves: ['D'], note: 'on the shoulder of the ridge above the Meuse, looking across the ravine' },
    { id: 'foo', kind: 'trench', name: 'Forward observer', x: 160, eye: 1.15, serves: 'all', note: 'an artillery observer in the French front line, by periscope' },
  ],
  // the ground along the line of fire (MICHELIN-1919: a limestone plateau cut by deep ravines, narrow ridges
  // between them): the near ridge, its crest 600 m in front of the guns and only 7 m above them, low enough for
  // the 75's flat trajectory to clear it at 1,450 m (crest clearance: higher, and the nearer targets could not
  // be reached); a ravine; a flat-topped spur, the
  // lines across it; a second ravine; the far ridge, the fort on its crest; the plateau beyond
  // (the ravines themselves are carved along their own winding courses: ravines, below)
  profile: [[5000, 45], [3000, 42], [1500, 30], [800, 18], [300, 6], [0, 0], [-200, 1], [-400, 4], [-560, 7], [-680, 7], [-800, 3],
    [-1000, -1], [-1200, -3], [-1320, -3], [-1450, -1], [-1600, -1], [-1720, -3], [-1900, -5], [-2100, -4], [-2300, -1],
    [-2450, 3], [-2600, 10], [-2800, 28], [-3000, 44],
    [-3300, 60], [-3600, 55], [-4000, 38], [-4400, 40], [-4800, 52], [-5600, 60], [-8000, 55], [-14000, 45]],
  // the plateau between the ravines is not flat but rolls, in knolls and saddles 10–30 m high and the hollows
  // (dolines) of limestone country (MICHELIN-1919's "hills and ravines"; the heights ASSUMED); kept low in front
  // of the batteries out to the crest (guard), so their line of fire still clears it
  relief: {
    a: 15, s: 430, a2: 6, s2: 150, guard: [-950, 950, -820, 480],
    // and low along the observation posts' lines of sight to what they watch, so each still sees it: [from, to]
    // (the crest, fort and hill OPs and the forward observer; the wire, front and support lines, the infantry,
    // the village, the lost fort, the camp)
    keep: [[40, -700], [1670, -450], [-1530, -300]],
    sight: [
      [[40, -700], [[60, -1630], [-240, -1662], [-120, -1904], [350, -2700], [250, -3260]]],
      [[1670, -450], [[60, -1630], [-240, -1662], [-120, -1904], [369, -2420], [350, -2700], [250, -3260]]],
      [[-1530, -300], [[60, -1630], [-240, -1662], [350, -2700], [250, -3260], [650, -5300]]],
      [[160, -1397], [[60, -1630], [250, -3260]]],
    ].flatMap(([a, bs]) => bs.map((b) => [...a, ...b])),
  },
  bumps: [
    { x: -1500, z: -300, h: 30, r: 430 },     // the shoulder of the ridge above the valley
    { x: 1650, z: -420, h: 42, r: 520 },      // the rise the fort on the right stands on
    { x: 2500, z: -2600, h: 50, r: 700 },
    { x: 1500, z: 900, h: 30, r: 500 },
  ],
  // the ravines' bottoms [x, z, floor, half-width] (ASSUMED): two across the line of fire, winding, narrow at
  // their heads on the right and widening and deepening to the left, where the nearer runs into the further
  // before it opens into the Meuse valley, as the Dame ravine runs into the Bras ravine; side gullies
  // branch off both, joining them at a slant downstream, cutting the ridges into spurs
  ravines: VR,
  // the woods on the ravines' sides and the valley's (MICHELIN-1919): standing behind the guns; in the shelled
  // belt, broken trunks and stumps (src/landscape.js). [x, z, r]
  woodZones: [
    [-950, 250, 380], [950, 320, 400], [-300, 1300, 350], [900, 1600, 420], [-1750, 900, 450], [-2000, 2600, 450], [-2250, -350, 330],
    [-480, -880, 300], [450, -900, 320], [1350, -950, 320], [-1500, -950, 360], [2300, -900, 350], [-2250, -1500, 340],
    [-1200, -2150, 360], [-300, -2200, 330], [800, -2170, 330], [1850, -2200, 380], [1380, -2800, 300], [-930, -2700, 280],
    [-1450, -3150, 450], [1550, -3550, 420],
  ],
};
verdun.fold = { depth: 18, width: 110, z0: -2880, z1: -1750 };
// the ravines' line, centre and half-width at x (pts: x falling from the head)
const ravineAt = (A, x) => {
  let i = 0; while (i < A.length - 2 && A[i + 1][0] > x) i++;
  const [xa, za, , wa] = A[i], [xb, zb, , wb] = A[i + 1], t = Math.max(0, Math.min(1, (x - xa) / (xb - xa)));
  return [za + (zb - za) * t, wa + (wb - wa) * t];
};
// the German support line: where the further ravine swings close behind their front line (on the left), not
// along its floor but half-way up its near side, still 150 m or more behind their front line (ASSUMED)
{
  const zs = verdun.zSupport, zg = verdun.zGerman, B = VR[0].pts;
  verdun.zSupport = Object.assign((x) => { const [zc, w] = ravineAt(B, x); return Math.min(zg(x) - 150, Math.max(zs(x), zc + 0.5 * w)); }, zs);
}
// the British reserve line on the downs: 420 m back, but on the left, where the valley's floor is 350–400 m
// behind the front line, up to 80 m more, so that it stands on the far slope (ASSUMED: docs/battlefield-notes.md)
{
  const D = downs, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  D.reserveZ = (x) => D.zBritish(x) + 420 + 80 * sm(-2100, -1600, x) * (1 - sm(-900, -350, x));
}
// the French reserve line: not 420 m back, which is the nearer ravine's floor, but dug into the ravine's far
// side, the reverse slope of the spur, out of the enemy's sight and below his flat-trajectory fire, where the
// dugouts were; never less than 40 m behind the support line (ASSUMED: docs/verdun-notes.md)
{
  const A = VR[1].pts;
  verdun.reserveZ = (x) => { const [zc, w] = ravineAt(A, x); return Math.max(verdun.zBritish(x) + 200, zc - 0.5 * w); };
}

// the river's offset from the valley's middle at z (the meander faded out through the town), and its GLSL
{ const V = verdun.valley, tz = verdun.town.z, fade = (z) => sstep(700, 1300, Math.abs(z - tz));
  V.riverAt = (z) => V.river + V.meander(z) * fade(z);
  V.riverGlsl = (v) => `(${V.river.toFixed(1)} + ${V.meander.glsl(v)} * smoothstep(700.0, 1300.0, abs(${v} - ${tz.toFixed(1)})))`;
  // in the river or the canal, or within m of it
  V.inWater = (x, z, m = 0) => { const u = x - V.x(z); return Math.abs(u - V.riverAt(z)) < V.riverW / 2 + m || Math.abs(u - V.canal) < V.canalW / 2 + m; }; }
export const MAPS = { plain, downs, hills, verdun };
export const ENEMY = (() => { const q = new URLSearchParams(location.search).get('map'); return (MAPS[q] || plain).enemy || 'German'; })();
export const MAP_IDS = Object.keys(MAPS);
export const MAP = (() => {
  const q = new URLSearchParams(location.search).get('map');
  return MAPS[q] || plain;   // (the first map, also for old links with ?map=somme)
})();

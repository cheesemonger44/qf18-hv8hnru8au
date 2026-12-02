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

const wave = (c, terms = []) => {
  const f = (v) => { let s = c; for (const [a, b, p] of terms) s += a * Math.sin(v / b + p); return s; };
  // GLSL expression in the variable v
  f.glsl = (v) => '(' + [c.toFixed(1), ...terms.map(([a, b, p]) => `${a.toFixed(2)} * sin(${v} / ${b.toFixed(1)} + ${p.toFixed(4)})`)].join(' + ') + ')';
  return f;
};

// The British rear, behind the guns (+z), the same on both maps (src/rear.js): an ammunition dump behind
// the batteries at the end of a light railway; the brigade's wagon lines; a reserve battalion's camp;
// the light railway's yard, where it starts (the standard-gauge railhead that feeds it would be several
// miles further back, off the map); and an advanced dressing station, about 1½ miles behind the front.
const REAR = {
  dump: { x: -700, z: 1000 },
  wagons: { x: 1000, z: 2350 },
  camp: { x: -1250, z: 2500 },
  railhead: { x: -150, z: 3350 },   // (the light railway's yard)
  ads: { x: -1450, z: 1050 },
  // the light railway, from the railhead forward to the dump
  light: [[-520, 3350], [-600, 2900], [-660, 2300], [-720, 1700], [-740, 1300], [-715, 1015]],
  // the track the wagons take up from their lines to the guns
  track: [[930, 2310], [820, 1900], [600, 1400], [380, 950], [260, 640], [230, 480]],
};

// ---------------- open farmland in summer: flat, open country ----------------
// The kit of the earlier part of the period: the PH gas helmet, men in shirtsleeves in the heat; the
// reserve battalion under canvas.
const plain = {
  id: 'plain',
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
  hostile: { x: -650, z: -3972 },
  columnZ: -2470,
  village: { x: 120, z: -2860 },
  farm: { x: -430, z: -1260 },
  rear: REAR,
  roadZ: wave(-950, [[25, 400, 0]]),
  trackX: wave(120, [[40, 300, 0]]),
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
  zero: { clock: 7.5, weather: 'clear', note: 'Zero hour: 7.30 a.m., a fine, clear summer morning after early mist' },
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
  hostile: { x: -700, z: -4080 },
  columnZ: -2420,
  village: { x: 300, z: -2960 },
  farm: { x: -560, z: -1230 },
  rear: REAR,
  roadZ: wave(-1150, [[30, 450, 0]]),
  reserveBack: 250,   // (short of the lateral road, 300 m behind the front line here: src/front.js)
  trackX: wave(300, [[70, 380, 2950 / 380]]),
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
  zero: { clock: 5.5, weather: 'snow', note: 'Zero hour: 5.30 a.m., before sunrise, in sleet and snow showers' },
  ops: [
    { id: 'crest', kind: 'crest', name: 'Crest OP', x: 40, eye: 1.9, serves: ['A', 'B'], note: 'dug into the crest in front of the guns' },
    { id: 'knoll', kind: 'summit', name: 'Knoll OP', x: 1250, z: -800, r: 120, eye: 1.7, serves: ['C'], note: 'on the knoll to the right, looking obliquely across the valley' },
    { id: 'hill', kind: 'summit', name: 'Hill OP', x: -1500, z: -300, r: 150, eye: 1.7, serves: ['D'], note: 'on the round hill to the left, high above the valley' },
    { id: 'foo', kind: 'trench', name: 'Forward observer', x: 160, eye: 1.15, serves: 'all', note: 'a forward observation officer in the British front line, by periscope' },
  ],
  // the ground: heights (m) along the line of fire, bent and varied across it
  profile: [[5000, 95], [3000, 80], [1500, 55], [800, 22], [300, 5], [0, 0], [-250, 1.5], [-420, 3], [-560, 3.5],
    [-700, 0], [-850, -22], [-1000, -58], [-1180, -85], [-1300, -82], [-1450, -62], [-1700, -22], [-1900, 5],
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
const hills = {
  id: 'hills',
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
  hostile: { x: -700, z: -3900 },
  columnZ: -2450,
  village: { x: 150, z: -2900 },
  farm: { x: -480, z: -1300 },
  rear: REAR,
  roadZ: wave(-980, [[30, 420, 0.8]]),
  trackX: wave(150, [[50, 320, 0.4]]),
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
  seed: 1915,
  date: { month: 10, day: 30, lat: 31.45, lon: 34.6, utc: 2, label: 'Late October 1917' },   // (the army in Palestine kept Egyptian time)
  startClock: 7.25,
  weather: 'clear',   // (clear: the usual weather there before the winter rains)
  zero: { clock: 5.25, weather: 'clear', note: 'Zero hour: 5.15 a.m., first light, the plain still cool below the guns' },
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

export const MAPS = { plain, downs, hills };
export const ENEMY = (() => { const q = new URLSearchParams(location.search).get('map'); return (MAPS[q] || plain).enemy || 'German'; })();
export const MAP_IDS = Object.keys(MAPS);
export const MAP = (() => {
  const q = new URLSearchParams(location.search).get('map');
  return MAPS[q] || plain;   // (the first map, also for old links with ?map=somme)
})();

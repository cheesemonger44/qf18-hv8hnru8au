# Where the code assumes the British

A survey made before the French chapter: every place the program takes for granted that the guns are British,
and what each needs before a French map (a 75 mm mle 1897 battery, then the 155 C Rimailho and 155 L de Bange)
can run. Line numbers are as of this survey (December 2026).

Verdicts:

- **Done**: now read from `NATION` (src/nation.js) or the units helpers in src/units.js. British output is unchanged.
- **Nation**: needs a per-nation setting or text later.
- **Units**: depends on the unit of range (yards or metres) or of angle (degrees and minutes, or millièmes).
- **Gun**: belongs to a gun's own spec (src/guns/*.js, src/heavy/*). A French gun brings its own, so nothing
  shared needs to change.
- **Map**: belongs to a map's own text in src/maps.js. A French map writes its own.
- **Stays**: correct for any nation, or only a name inside the code.

## What this step put in place

- `src/nation.js`: a `NATIONS` table with `british` as its only entry, and `NATION`, chosen by `MAP.nation`
  (each of the three maps now says `nation: 'british'`). It holds the unit of range (`range.unit`, `perMetre`,
  `abbr`, `word`, `one`), the angle system (`angle: 'degrees'`), the locale (numbers and the speaking voice), the
  field artillery's arm and its group (`brigade`, `Brigade H.Q.`, `Bde H.Q.`, `From Brigade`), the heavy arm, the
  adjective (`British`) and the loading screen's tagline.
- `src/units.js`: `RANGE` and `PER_M` (the unit of range in a metre), `toRange` / `fromRange`, `fmtNum` (numbers in
  the nation's locale) and `fmtAngle` (degrees and minutes: the one routine in place of four copies). `fmtRange`
  now takes its value in the nation's unit of range. Before, it assumed yards. It also handles a metric army.
- Every conversion between metres and the order or range-table unit that used the literal `1.0936` now uses
  `PER_M`: main.js (15 places), piece.js:120 and :540, heavies.js:172, :216 and :350, ballistics.js:40 and :56,
  firemission.js:82, barrage.js:20. fireplan.js's `YD` and the heavy correction (main.js:2421) were `0.9144`.
  They are now `1 / PER_M`, which differs only in the fifth significant figure, less than a pixel on the map board.
- Ranges written with a fixed "yds" or "yards" now take the word from `RANGE`: the fire plan (fireplan.js:82,
  :151, :241, :528, :605, :638), the heavy panel (main.js:2158, :2294, :2297, :2300-2301), the "too close"
  caption (main.js:800), the heavy battery's "by range and line" (heavies.js:351), the fire mission's narration
  (firemission.js:38, :95, :99) and the telephonist's "N yards!" (crew.js:955).
- Labels: the title's arm (main.js:70), the loading screen's tagline (main.js:200), the Brigade H.Q. label
  (main.js:754), the heavy pieces' titles (main.js:2240, :2249), "British front system" and "Bde H.Q." on the map
  board (fireplan.js:499, :536), "From Brigade" (crew.js:954, :1070), the support trench's note (rear.js:46), and
  the voice's language (audio.js:723, :727).

These were checked on all three maps: the battery fired, the fire plan and laying panel opened, a correction sent
and the siege battery's panel shown. There were no console errors, and the readouts were the same as before. The
old and new range and angle formatters were compared over 200,000 random values with no difference.

## Units

| Assumption | Where | Verdict |
|---|---|---|
| Orders, range tables, the range drum, the slider and `orders[b].yds` are in yards. The field name `yds` (also `rangeYds`, `maxYds`, `mapYds`, `reachYds`, `yardsToQE`, `qeToYards`) runs through main.js, piece.js, heavies.js, ballistics.js, fireplan.js and crew.js | throughout | **Units**. The conversions now go through `PER_M`, so the values follow the nation's unit. Rename the fields to `range…` when the French map is built, as a separate mechanical change. |
| The display toggle: Imperial or Metric, "as the Royal Artillery used" | index.html:297-298, units.js:1-19, main.js:1790-1792 | **Nation**. For a French map, "Imperial" would be the odd choice. The labels and the default should follow `NATION` (for example "French: metres" against "Imperial"). |
| `localize()` converts text written in yards ("200 yds") | units.js:47; target notes in targets.js:19-30, rear.js | **Units**. It assumes the text is in yards. A French map's notes would be written in metres and need the reverse conversion. |
| Rounding to 25 (yards): range steps, the slider, corrections, the brackets | main.js:963, :976, :2294; fireplan.js:59, :149; crew.js:829, :900; heavies.js:351 | **Units**. The step belongs in `NATION.range` (the French range scale may step differently). Not moved yet. |
| Fixed distances in yards: the creeping barrage's lifts of 50 or 100 and lanes of 25 (index.html:68, barrage.js:20-21); "too close", 200 yds (main.js:798); bursts "aimed 70 yds short" (main.js:1283, fireplan.js:149, :248); the fire mission's STEP 400 and ENOUGH 100 (firemission.js:13-14) | as listed | **Nation** (drill), **Units** (numbers). These are British practice: a French map needs its own values, in metres. |
| Shrapnel burst practice in yards: `burstShortYds`, `HOB` 15′ | ballistics.js:10-12, :40-42 | **Gun**. This is the 18-pr's practice. The French 75's fuze and burst rule would go in its spec (`spec.burstShort`). |
| Range tables calibrated from yards: `calib: [maxYds / 1.0936, 45]`, `startYds`, the 10,000 yds and `yds / 1.0936` in heavies.js's calibration | guns/how45.js:15, guns/qf18.js:66-67, heavies.js:71, :100 | **Gun**. These are sourced British tables in yards, so they stay. A French gun gives its own in metres. |
| Layout distances given in yards from sources: gun interval 20 yds, heavy intervals, road and track spacing | positions.js:3, maps.js `interval`, ground.js:84, roadplan.js:20, wear.js:192, batterystore.js:180, heavies.js:50 | **Stays** (each is a metre value with its sourced yard figure noted). The French battery's own interval goes in its own layout. |
| Angles in degrees and minutes: corrections ("Right 0°10′"), the dial sight, the laying plan, the fall of shot | main.js:1134, :1223, :2540 and fireplan.js:60 (now `fmtAngle`); crew.js:898 (spoken "10 minutes"); firemission.js:16-20 | **Units**. `fmtAngle` is the switch point, and `NATION.angle` names the system. The millième is not implemented: its definition (1/6400 of a circle or 1/1000 of the range) must come from the French source notes first. crew.js:898 and firemission.js:16-20 still word their own angles. |
| Elevation, Q.E., angle of sight, deflection and line in decimal degrees ("+3.0°", "R 1.5°", "trails left 7.2°") | main.js:835-836, :868; index.html:166, :201, :205; heavy panel main.js:2295, :2298 | **Units**. The French laid in millièmes (the 75's sights and quadrant). Route these through the angle helpers in the same change. |
| Weather in °F, inches of mercury and mph, the barometer, the wind slider in mph | main.js:1851-1852, :1870; wind.js; index.html:254 | **Nation**. The display toggle covers it, but the stored values are imperial. A French meteorological message would give mm of mercury and m/s. |
| Speeds and heights in ft/s and ft | units.js `fmtSpeed`, `fmtHeight`; the charge tips main.js:2253 | **Stays**: the display toggle covers them. Hard-coded text such as "2,080 ft/s" in a British gun's tip is **Gun**. |
| Numbers written as "2,175" (`en-GB`) | units.js `fmtNum` (done); other `toLocaleString('en-GB')`: main.js:2285 (done), ammunition.js:512, compare.js:270 | **Nation**. French practice is "2 175". Done in the shared helpers, the rest left. |

## Fire control, orders and words of command

| Assumption | Where | Verdict |
|---|---|---|
| Spoken orders, English and British drill: "Shrapnel! 1,850!", "Add 25! Right 10 minutes!", "Lift!", "Ready!", "Fire!", "Set!", "Laid!", "Loaded!", the No. 1's signal | crew.js:20 `AMMO_WORD`, :833-868, :898-907, :945-960, :1020, :1068-1071, :1171; piece.js:520 "Ready… Fire!" | **Nation**. The words of command should come from a per-nation table (`NATION.words`), or the French drill (in French, with an English gloss) should go in its own crew file. Only "From Brigade" and "yards" are routed so far. |
| The detachment, No. 1 to No. 6 and their duties | crew.js:423-431 `ROLE_NAMES`, `ROLE_NAMES_HOW`; guns/qf18.js:94-101 | **Gun** (each gun's detachment). The French 75's chef de pièce, pointeur, tireur, chargeur and pourvoyeurs go in its own spec and crew. |
| The command post, the O.P. and brigade ranks: Subaltern, Telephonist, Major, Lieutenant-Colonel | crew.js:912 `CP_NAMES`, :1006-1012 | **Nation** (capitaine commandant la batterie, chef d'escadron commandant le groupe, and so on). |
| Fuze settings written in quarters ("fuze 4½") | ballistics.js:14-18 `fuzeText` | **Gun**. The 75's fuze scale had its own graduation. |
| Load captions: "Shrapnel, fuze 4½ — Load!", "H.E., charge 3 — Load!" | guns/qf18.js:105, guns/how45.js:107 | **Gun**. |
| Fire plan rates: "Battery fire, 5 seconds", "Gun fire", "Slow", "Stand by" | fireplan.js:30-35; index.html (the interval buttons) | **Nation**. The French "feu de batterie", "tir progressif", "rafale" and so on need their own list. The 75's *rafale* is the point of the chapter. |
| The fire mission's procedure: bracket from 400 yds, split to 100, then fire for effect | firemission.js | **Nation**. The French procedure (the *fourchette*) is close but has its own steps and figures. Write it as its own script, sharing the director helpers. |
| The creeping barrage: 4 rounds a minute, 25 yds a gun, lifts of 50 or 100 yds every few minutes | barrage.js:20-21, main.js:1200-1215, :1807, index.html:41, :68 | **Nation**. The French *barrage roulant* had its own timetable. Make it a per-nation (or per-map) barrage spec. |
| The SOS, harassing fire, counter-battery and bombardment plans | fireplan.js; main.js `plans` | **Nation** for their wording, **Map** for their targets. |
| The OP's corrections: "Add/Drop N", "Right/Left N minutes" | main.js:1283-1290, fireplan.js:145-152 | **Nation** and **Units**. |

## Organisation

| Assumption | Where | Verdict |
|---|---|---|
| A brigade of four batteries, A to D: three of 18-prs and D (Howitzer) of 4.5s, with four guns each | positions.js:6-13 `BATTERIES`, `GUNS_PER_BATTERY`; brigade.js:1-24 | **Nation**. A French *groupe* was three batteries of four 75s. `BATTERIES` should come from the nation (or the map), not from positions.js. Almost everything iterates over `BATTERIES`, so the shape can change, but see the next rows. |
| Code that names the letters or the types directly: `'ABCD'` sub-sections (main.js:69), `/^[A-D][1-4]$/` in the address (main.js:213), `bty === 'D' \|\| bty === 'S'` (main.js:2346), the battery picker's fixed A/B/C/D/S/H buttons (index.html:125-130), the fire plan's `COLOURS` by letter (fireplan.js:28), the OPs' `serves: ['A','B']` (maps.js:116+, :190+, :308+) | as listed | **Nation**. Build the picker and colours from `BATTERIES`. The address pattern should follow the letters in use. |
| Only two field types are known: `qf18` and `how45`, chosen as `typeOf(b) === 'how45'` (howitzer or not) in some 30 places, and loaded by name | main.js:63, :210, :401-402, :626, :684, :842-895, :952-1058, :1453, :1725, :2397-2406; piece.js; crew.js:951 | **Nation** and **Gun**: the largest piece of work. Replace "is it the 4.5?" with properties of the spec (`spec.howitzer`, `spec.natures`, `spec.charges.length > 1`), and load the specs the nation names (`NATION.field.guns`). |
| The heavies: a siege battery of 6-in 26-cwt and a heavy battery of 60-prs, R.G.A., in every map | maps.js:99-104, :179-184, :284-289; heavies.js; main.js:2232-2260 (`hui()` titles, ammunition and charges); index.html:43-44, :129-130 | **Map** (which heavies stand behind the guns) and **Gun**. On a French map these would become the 155 C and 155 L. `hui()`'s per-type text belongs in heavies' own specs. |
| "Royal Field Artillery" and "Royal Garrison Artillery" in gun titles, battery tooltips and the start page | guns/qf18.js:12-13, guns/how45.js:21-22 (**Gun**); index.html:35, :43, :55, :125-130 (static, still British); compare.js:74-207 (**Stays**: the comparison page is of British guns) | The page's static text needs filling from `NATION` at startup when a non-British map is chosen. |
| Brigade H.Q., wired to four batteries; the lieutenant-colonel | main.js:754, ops.js `BRIGADE_HQ`, crew.js:1142 `BrigadeHQ` | **Done** for the label. The "four batteries" note and the class name stay until the French *groupe* is built. |

## Crews and uniforms

| Assumption | Where | Verdict |
|---|---|---|
| The soldier: British service dress, 1902 tunic, puttees, Brodie helmet (pith helmet in the hills), PH helmet, badges, wound stripes after July 1916 | soldier.js (throughout: 288 `soldierGeometry`, 879-948 the helmet, 686 wounds, 1416 materials); crew.js:1225-1247 the men's kinds; docs/uniform-notes.md | **Nation**. A French uniform (horizon blue, Adrian helmet) is a new figure set. Make `soldierGeometry` take a `kit` from the nation, or add a French soldier module. Scope note: no new *infantry* figures (user decision); the gunners only. |
| The infantry column, the assault and the trench garrisons are British | infantry.js, assault.js, trenchlife.js | **Stays** for now. Scope: no new infantry figures. |

## Maps, the front and the map board

| Assumption | Where | Verdict |
|---|---|---|
| Each map is "the British side": `zBritish`, `zGerman`, `commTrenchesB/G`, `wire: 'british'`, `OPS` notes "in the British front line" | maps.js (each map); front.js:8-31 and its users (targets.js, roads.js, forward.js, landscape.js, footpaths.js, fireplan.js, debris.js, mines.js) | **Stays**: `zBritish` is a name for "our front line" in code. A French map supplies the same fields. Renaming it `zOwn` / `zEnemy` would read better but touches 15 files, so it was left. Text such as OP notes is **Map**. |
| The enemy's name: `ENEMY` ('German' or 'Turkish') from the map | maps.js:337 | **Stays**: already per map. The French map leaves it as German. |
| The map board: "German front system", "German second position" fixed; 1,000-yard squares and scale bar; British map colours (blue ours, red theirs) | fireplan.js:425, :457, :498-500, :605 | The squares and scale bar are **Done** (they follow `RANGE`: 1,000 of the nation's unit). The "German" names ignore `ENEMY`, so the hills map shows "German front system" over the Turkish lines (pre-existing). French *plans directeurs* used a kilometre grid (Lambert), so the board's grid should be a nation setting. |
| The map list and choice: the address `?map=`, `MAP_IDS`, the Settings select; every map has the same brigade and heavies | maps.js:333-341; main.js:197-205 | **Map**. A French map adds `nation: 'french'` and its own battery layout. The select can group maps by nation. |
| The loading line: "British artillery at work, 1916–17" | main.js:200 (done); index.html:25 (static, before the scripts run) | **Done** in script. The static fallback stays British. |

## Tutorials, captions and the start page

| Assumption | Where | Verdict |
|---|---|---|
| Tutorials written for British guns and drill, in yards and degrees: how a gun is laid, aiming posts "25 and 50 yards", switching "Right 2.5°", the ammunition, the SOS, the shell's journey, the 6-in and 60-pr | tutorial.js:33-66; guns/qf18.js:94-195; guns/how45.js; ammunition.js:429, :510-512; supply.js; heavy/tutorial6.js, heavy/tutorial60.js | **Gun** and **Nation**: each gun's own steps go with its spec. The shared steps in tutorial.js take their figures as arguments but hard-code "yards" and "°". Route them through `RANGE` and `fmtAngle` when the 75's tutorial is written. |
| The start page's lede and the tutorial list | index.html:35-46 | **Nation**. Generate it from the nation's tutorials. |
| Captions that name the 18-pr or the howitzer ("the 18-pr elevates no more than 16°", "each 18-pr") | main.js:862, :875, :1807 | **Gun**. Use `spec.name`. |

## Audio

| Assumption | Where | Verdict |
|---|---|---|
| The words are spoken by an `en-GB` voice | audio.js:723, :727 | **Done** (`NATION.locale`). The voice-name hints (Daniel, Arthur, George) only match English voices, so add per-nation names. |
| The guns' sounds (18-pr crack, 4.5 and 6-in report) | audio.js | **Gun**. The 75 needs its own report. |

## Left for later, in order

1. Generalise the field types: replace `typeOf(b) === 'how45'` with spec properties, and load the specs and
   `BATTERIES` from the nation. This is the main blocker for a French *groupe*.
2. Words of command and fire-plan rates as a per-nation table. Write the French fire mission and barrage as their
   own scripts.
3. Millièmes: implement `fmtAngle`'s second system and route the laying panel's degrees through it. This waits on
   a sourced definition in docs/.
4. Rename the `yds` fields to `range` once the French map is about to use metres.
5. ~~The static HTML (start page, battery picker, units toggle) filled from `NATION` at startup.~~ Done: main.js fills them, with names from `NATION.piece`, `BATTERIES[b].mark` and the heavy types' `mark`.
6. Fix the map board's "German" place names to use `ENEMY` (a pre-existing slip on the hills map).

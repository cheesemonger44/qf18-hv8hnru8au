# The Verdun map: the heights of the Meuse, summer 1916

`?map=verdun`. Typical of the right bank at Verdun in the summer of 1916, not a particular place or day
(as with the other maps). Built in `src/maps.js` (the `verdun` entry), `src/ground.js` (the valley and the
forts' earthworks), `src/verdun.js` (the river, canal, railway, forts and town) and `src/front.js` (the
forts' churned ground).

## What is on it

| Where | What | Why it is there |
|---|---|---|
| The guns | A groupe of three batteries of 75s (1re, 2e, 3e) in a ravine behind the crest of a ridge, and a fourth battery of 75s from the next groupe further back | French field batteries on the right bank stood in the ravines behind the ridges |
| 600 m in front | The crest, only 7 m above the guns, with the observation post dug into it | low enough for the 75 to clear it from about 1,400 m (crest clearance) |
| 1,000 m | A ravine, its sides wooded, the trees stripped to trunks nearer the line | the ravines of the right bank |
| 1,400–1,700 m | The French and German front lines across a flat-topped spur, in a belt of shell holes 1,300 m deep, wider than on the other maps; a side ravine cuts across the lines on the right | months of shelling by both sides; the lines ran across ridges and ravines alike |
| 2,100 m | A second ravine, the German support line on its near side, out of sight of the crest OP | a reverse-slope position |
| 2,700 m | A ruined village on the far slope | like Fleury, fought over from June to August 1916 |
| 3,350 m | **The lost fort** on the far crest: a pentagonal mound over concrete in a dry ditch, turrets and observation cupolas, the barracks' front to the gorge (the side towards us), the whole churned into shell holes. A target: work for heavy howitzers; the 75s search its approaches | like Douaumont, taken in February 1916 and retaken in October |
| Right, on the near ridge | **The fort still held**, its armoured observation post the OP for 3e batterie | like Souville, the high-water mark of the German advance in July 1916 |
| Left | The ridge falls 105 m to the valley of the Meuse: the river, the canal beside it lined with poplars, the railway along the foot of the valley side | the right-bank heights stand above the Meuse valley |
| Behind, down the valley | **The town**: roofs, the cathedral's two towers, the citadel's walls, 6 km behind the guns; not seen from them | |
| The rear | "The road up from the town", the dump at the end of the 60 cm railway, the wagon lines, the dressing station (poste de secours), the narrow-gauge yard | everything came up the one road from Bar-le-Duc, the Voie Sacrée, by lorry, and by the metre-gauge Meusien railway beside it |

The distances suit the 75: the lost fort at 3,350 m, the hostile battery at about 4,100 m, inside the
75's 6,800 m with shrapnel.

## Sources

The history behind the setting is general and well known; these were not re-read for this pass and should
be checked before any figure from them goes into the map:
- Battle of Verdun: <https://en.wikipedia.org/wiki/Battle_of_Verdun> (Douaumont taken 25 Feb 1916 and
  retaken 24 Oct 1916; Vaux lost 7 June; the attack on Souville on 12 July; Fleury fought over June–August)
- Voie Sacrée: <https://en.wikipedia.org/wiki/Voie_Sacr%C3%A9e> (the road from Bar-le-Duc, and the Meusien
  metre-gauge railway beside it)
- Fort de Douaumont: <https://en.wikipedia.org/wiki/Fort_Douaumont> (a polygonal fort, concrete under earth,
  turrets, a dry ditch with counterscarp casemates)
- The 75s and the de Bange guns at Verdun: `docs/french-artillery-sources.md` (GASCOUIN-1920)

## ASSUMED

- The whole shape of the ground: the profile, the ravines (`ravines` in the map: their lines and floors), the
  valley's depth (105 m) and width, the river, canal and railway's places.
- Where the woods stand (`woodZones`), and their names left off.
- The forts' roads' courses.
- The forts' size (150 m and 120 m to the ditch), shape and fittings; the number of shell holes on them.
- The town's size and place; its buildings are blocks, to be seen from far off only.
- A fourth battery of 75s where the British maps have their howitzers, until the French howitzers are built.
- The rear (dump, wagon lines, camp, yard) is laid out as on the chalk downs map.

The French heavies: the de Bange battery behind the 75s ([bange155-notes.md](bange155-notes.md)); the Rimailho battery by the held fort, on its reverse slope ([rim155-notes.md](rim155-notes.md)).

## Not yet

- French infantry, and French words at the observation and command posts: British figures and words stand in.
- Lorries on the road; the Meusien itself (off the map, behind the town).
- The Fleury–Vaux narrow-gauge railway along a ravine.

## Terrain review, December 2026

The map was checked against period descriptions of the right bank. Heights were sampled from the built
ground (`__qf.H`), with the guns at 0 m.

### What the sources say

- **The plateau** (MICHELIN-1919, p. on Douaumont Fort; Introduction): "the hard limestone plateau which
  forms the region of Verdun", its culminating point Hill 388 at Douaumont. Streams have cut it into
  *côtes*, and deep ravines (Vaux, Haudromont, Fleury, Bras, Dame, Helly) run into it, leaving **narrow
  ridges** between them. Bras ravine descends west to the Meuse; Vaux (Bazil) ravine east to the Woëvre.
  Souville stands at 388 m, the same height as Douaumont (CHEMINS-SOUVILLE).
- **The woods**: the slopes were wooded. The guide names Chapitre and Fumin woods ("cover the flanks of the
  plateau which dominates Vaux Ravine"), Caillette, Hardaumont, La Laufée and Chenois. By 1919, of La Laufée
  and Chenois "only a few broken, branchless trunks remain", and its photograph of Dame ravine shows tree
  stumps. Behind the line the woods stood: a French account of 1916 has the trees of Vaux-Chapitre still
  upright, some wounded and some fallen across the track (LILLE-1999). The tops of the plateau round the
  villages were fields; Fleury lived by farming and woodworking (WP-FLEURY).
- **The forts' roads and railways**: the guide's itineraries follow the roads to Souville, Vaux and Douaumont
  forts and to Bourvaux battery, and the Fleury–Vaux narrow-gauge railway, where "the French 75's checked"
  the German advance in June 1916. Each fort had its road from the town.
- **Distances, summer 1916**: in July the enemy "had been within a few hundred yards of Souville Fort".
  After October the French field guns stood on two lines: "one from Vacherauville to Thiaumont, Fleury and
  Souville, the other passing through Belleville, St. Michel Hill and Tavannes Fort". That is roughly 2 to 4
  km behind the December start line. The front at Fleury was held as shell holes joined by scraps of trench
  and sandbags rather than as continuous trenches (MENTALFLOSS-FLEURY, after Horne), with gaps of up to
  400 m in the French line. No source found gives a typical width of no man's land at Fleury or Thiaumont in
  the summer.
- **The ground**: limestone and clay; quarries showed "visible from afar on account of their white colour".

### How the map compares

| | The map | Typical of the right bank, 1916 | Verdict |
|---|---|---|---|
| Height of the valley | Meuse 105 m below the guns; 170 m from the river to the far crest | Meuse at Verdun about 200 m; ridges 330–388 m | Right |
| The ravine the lines cross | 70–100 m deep but 3 km from crest to crest: slopes of 3–4°, like downland | Deep ravines with narrow ridges between: steep wooded sides, ridges 1–1.5 km apart | Too broad and gentle: from the crest it looks like the downs |
| The ravines' shape | One straight trough across the whole map, the same depth end to end | Branching ravines running down to the Meuse (west) or the Woëvre (east), spurs between them | Too regular |
| Number of ridges | Near ridge, far ridge with the fort, plateau beyond | Between Souville and Douaumont: Fleury, Thiaumont–Froideterre ridges and the ravines between | One spur too few |
| Woods | 22% of blocks, placed at random, none in a 840 m corridor along the line of fire; 260 snags in no man's land | Woods on the ravine sides and plateau edges; stumps and branchless trunks for 2–3 km round the line; fields on the plateau tops | Too few where it matters, and not tied to the ground |
| The lost fort | On the far crest, 1.7 km behind the German front line, its gorge towards us | Douaumont on the culminating point; the summer front at Thiaumont and Fleury 1–2.5 km from it; its gorge faced the French | Right |
| The fort on the right | On the near ridge, 1 km behind the French front line | Souville, the Germans "a few hundred yards" off in July | Right |
| Roads to the forts | None | Each fort on its road; the Fleury–Vaux narrow-gauge railway | Missing |
| Guns behind the front line | 1.4 km | 75s 1.5–4 km behind the line | Close, but possible in the summer crisis |
| No man's land | 260 m | Close and irregular; not sourced | Plausible |
| The front | Continuous trenches | Shell holes joined by scraps of trench | Already listed under "Not yet" |
| The town | 6.2 km behind the guns, down the valley | Souville to Verdun about 4.5 km | Right enough |

### What was changed

- **The ravines**: the one broad trough became two ravines 50–60 m deep with sides of 10° and more, a
  flat-topped spur between them with the lines across it, and the far ridge beyond. Both ravines deepen to
  the left and open into the Meuse valley. Four side ravines branch off them, one across the lines.
  The ravines are carved by `MAP.ravines` in `src/ground.js`.
- **The near crest**: moved out from 400 m to 600 m in front of the guns and lowered from 22 m to 7 m above
  them. Tested: at 22 m the 75's shells grazed the slope in front of the guns at ranges up to 2,000 m. Now
  the crest subtends at most 0.9° from any battery, and an H.E. round ordered at 1,450 m bursts at 1,448 m.
  The guns stand in view of the lost fort on the far ridge: as Douaumont did, it "dominates the entire
  region".
- **The woods**: 21 woods on the ravines' sides, the valley's slopes and behind the guns (`MAP.woodZones`,
  laid first in `src/landscape.js`). In the shelled belt they are broken trunks and stumps. They thin to
  standing trees behind the guns. Random woods cut from 22% to 6% of blocks. The forts' glacis are kept
  clear of trees.
- **Roads**: the held fort's road runs from the road up from the town to its gorge. The lost fort's old road
  runs from the village to its gorge, lost in the shell holes.

### Second pass: the ravines' courses, the limestone, the front in shell holes

- **The ravines** were two even-width troughs, parallel to each other and to the line, with rounded ends.
  Now (`verdunRavines()` in `src/maps.js`):
  - Each winds along its own course, narrow and shallow at its head on the right, wider and deeper to
    the left.
  - The nearer runs into the further before the pair open into the Meuse valley, as the Dame ravine runs
    into the Bras ravine (MICHELIN-1919).
  - Side gullies branch off both every 400–700 m, slanting towards the ravine's head, curving, and ending
    in rounded heads. None is cut where the batteries, the forts, the village or the observation posts
    stand.
  - Crest clearance is unchanged: at most 0.9° from any battery.
- **Limestone** (`MAP.soil: 'limestone'`):
  - The churned ground of the shelled belt is grey clay with pale rubble of white stone showing through,
    more of it than on the chalk-country maps.
  - Shell holes throw up stone under 0.3 m of topsoil (ASSUMED).
  - The spoil round their lips is paler, and cut banks are pale stone.
- **The front in shell holes** (`MAP.holedFront`, `src/targets.js`): the French and German front lines are
  held as shell holes joined by scraps of trench (MENTALFLOSS-FLEURY, after Horne).
  - Each line is in pieces 15–50 m long with gaps of 20–70 m, held from a row of shell holes.
  - The pieces are kept whole where communication trenches join, at the machine-gun post and at the
    forward observer's post.
  - The support lines are still continuous.
  - The old-crater limit is raised from 3,200 to 4,000 on this map so that none is dropped.
- **The village** stays where it is: on the near slope of the far ridge, 650 m below the lost fort, 1 km
  behind the German front line.
  - That is where Douaumont village stood, below its fort and 500 yards from it (MICHELIN-1919), and Vaux
    stood in its own ravine.
  - In the summer the fighting was for Fleury, which lay on the line itself. But a village on the line would
    sit in the trenches, and the barrage tour lifts on to the village behind the line.

### Third pass: the ground beyond the belt

Outside the shelled belt the map was still farmland, with crops in strips. It would not have looked like
that in the summer of 1916. The people were sent away early in the battle; Fleury and the other villages
were emptied and then destroyed. Both sides' guns searched the ground behind the lines.
- **Abandoned fields** (`MAP.abandoned`): every field has gone to weeds, with no ploughland, stubble, corn
  or hay. The old strips show only as changes of colour, with poppies in them.
- **Light shelling everywhere** (`MAP.harassed`, `src/harass.js`): a map of how heavily each place was
  shelled. It falls off from the belt over a few kilometres and is heavier round what the guns aimed at: the
  batteries, the hostile battery, the roads, the heads of the communication trenches, the observation posts,
  the dumps, the camps and the ravine floors (the weights ASSUMED). The ground shader paints rank grass,
  turned earth and shell holes by it, in patches. 700 shell holes are also dug where it is heaviest, kept
  off the roads, the guns, the trenches, the rear's buildings, the village and the river.
- **The belt's edges** are ragged (`EDGE` in `src/front.js`, shared by the shader and the code that places
  trees and stumps, so the two agree). Widened after review, below.
- **The path along the ravine**: a path worn along the floor of the nearer ravine, the way the reliefs and
  carrying parties came up out of sight.
- Fixed: the fort roads from the first pass had been added to the chalk downs map as well; they are now on
  Verdun only.

### Second pass: a rough belt and rolling ground

The belt still read as a neat band with straight edges, and the ground either side of the two ravines was
flat (about 5 m of rise and fall in a kilometre between the guns and the first ravine, and on the spur).
- **The belt's edges** (`EDGE`, `beltAt` in `src/front.js`) now sweep in and out by as much as 300 m, in
  bays and tongues half a kilometre across and smaller; along the map the far edge runs between about 2,320
  and 2,660 m out, the near edge between 1,030 and 1,360. The churned ground frays out further (±75 m more at
  15–50 m), fading over a 90 m strip in patches, with islands of less-broken ground inside. The litter near
  the camera (`src/debris.js`) and the wet of the ground (`src/soil.js`) follow the same edge.
- **The 3D shell holes** round the lines no longer stop at a line: they thin out beyond the lines raggedly,
  reaching further where the belt does (up to 900 m on the enemy's side, 650 m on ours).
- **The plateau rolls** (`MAP.relief`, `src/ground.js`): knolls, saddles and hollows of 10–30 m at 150 m and
  430 m across, as limestone plateau with its dolines does (MICHELIN-1919: "hills and ravines"; the heights
  **ASSUMED**). Three things are protected, and were measured before and after:
  - the guns' line of fire: in front of the batteries out to the crest only hollows and low rises (12%), so
    the steepest ground on any line of fire is still under 0.9° above the guns;
  - the observation posts: no relief within about 250 m of them, so they keep the heights they stand on;
  - their lines of sight: neither rises nor hollows within about 100 m of each line from an OP to what it
    watches, so every OP sees what it saw before (the hill OP sees the village's houses from 2 m up).

### The trench lines checked against the ground

Each line was measured against the ground every 400 m along the front (its height, the slope it stands on,
and how far it is from the ravines' floors). Three were badly placed:
- **The French reserve line** ran along the floor of the nearer ravine for most of its length (420 m behind
  the front line was where the floor lay). A trench there has no field of fire and is overlooked from both
  sides. It is now dug half-way up the ravine's far side, the reverse slope of the spur, out of the enemy's
  sight and below his flat-trajectory fire, where the dugouts of a reserve were (`MAP.reserveZ`). It runs
  40–310 m behind the support line: close where the ravine hugs the line on the left, NIOTW's 400–600 yds
  being more than this ground allows (**ASSUMED**).
- **Both front lines on the left** ran down the ravines' floors where the two ravines met, 1.5–2.4 km left of
  the guns. The ravines no longer meet: each runs on to the Meuse, and the spur between them, with the lines
  on it, runs down to the valley, which the lines then cross.
- **The German support line on the left** lay along the further ravine's floor where it swings close behind
  their front line. It is now half-way up the ravine's near side, still 150 m or more behind their front line.

Where the lines cross a side gully they go down into it and up again, as real lines did. Side gullies are
kept from under the brigade's own targets (the wire, the front line, the machine-gun post and the support
line), which the observation posts must see. Measured after the change: the guns still clear the crest
(under 0.9°) and every observation post sees what it saw before.

### Sources for this review

- MICHELIN-1919: *The Battle of Verdun (1914–1918)*, Michelin Illustrated Guides to the Battlefields, 1919:
  <https://www.gutenberg.org/ebooks/53408>
- CHEMINS-SOUVILLE: Fort Souville, Chemins de mémoire (Ministère des Armées):
  <https://www.cheminsdememoire.gouv.fr/en/fort-souville>
- LILLE-1999: thesis on the Douaumont plateau's woods, Université de Lille, 1999:
  <https://pepite-depot.univ-lille.fr/LIBRE/Th_Num/1999/50377-1999-13-3.pdf>
- WP-FLEURY: <https://en.wikipedia.org/wiki/Fleury-devant-Douaumont>
- MENTALFLOSS-FLEURY: "The Tide Turns at Verdun" (secondary):
  <https://www.mentalfloss.com/article/84927/wwi-centennial-tide-turns-verdun>

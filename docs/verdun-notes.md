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
| Behind, down the valley | **The town** (`src/town.js`): the cathedral and the bishop's palace on the valley side, the citadel, the bastioned ramparts, close-packed roofs down to the Meuse and across it, the Chaussée gate, shelled; 6 km behind the guns, not seen from them | like Verdun in the summer of 1916 (below, "The town") |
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
- The town's size and place, and the sizes and places of its buildings (below, "The town"); its houses are blocks, to be seen from far off only.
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

## Mist in the low ground

`src/lowmist.js` (added to the weather's layer in `src/sky.js`, driven from `src/environment.js`). On a still,
clear night the ground cools, the chilled air drains downhill and collects in the valley and the ravines, and
it mists over there. At dawn the Meuse valley and the ravines lie under it while the ridges, the forts and the
guns on the plateau stand above. The observers on the heights could not see the fall of shot in the ravines
beneath them. The mist is thickest about sunrise. It thins and lifts as the sun warms the ground, and it is
gone by the middle of the morning.

### What the sources say

- Radiation fog forms by surface cooling after sunset "in clear and calm conditions". It is commonest "in
  valleys where cold air flows in and collects". Moderate to strong wind prevents it, and it is "thickest
  shortly after sunrise" before the sun's warmth clears it. It can lie several hundred feet deep, and ground
  fog only tens of centimetres (WP-FOG).
- The Meuse holds such inversions: in December 1930, fog and a local temperature inversion in the Meuse valley
  in Belgium held the smoke of the works along it for five days (WP-MEUSE-1930).
- On the Somme on 1 July 1916, observation at dawn was hampered by patches of mist, and a river mist lay in
  the valleys (WP-SOMME-D1; read in the fetch tool's summary, not checked word for word).
- That the French attack of 24 October 1916 on Douaumont went in through thick fog is well known, but it was
  not found in the page read for this pass and should be checked (e.g. MICHELIN-1919).

### How it is drawn

The mist is a fog relative to the ground under it, not sprites. A texture with one texel per 25 m holds two
values. The first is the floor the mist lies on: the height of the stream bed or closed hollow that the ground
there drains to. The second is how deep it can lie there, which is half the valley's depth below its lower
rim, less 10 m. The shader integrates the density along each line of sight over four stretches, so the guns'
observers (`env.opticalDepth`) lose what lies in it exactly as it is drawn. Smoke and bursts are veiled only
by the part of the line of sight that runs through the mist, so a burst's cloud shows above the top.

### ASSUMED

- How deep: at most 60 m, which half-fills the Meuse valley (about 50 m on its floor). The ravines fill to
  about 20–35 m and the shallow troughs of the plateau not at all. The density profile is thick at the bottom
  with a fairly sharp top. At its thickest you see about 100 m at the bottom (density 0.03/m).
- The amount: by the night's sky (clear 1, fair 0.8, overcast 0.25, rain 0.3, snow 0.15, the Mist weather 1.6).
  By the season, from the long damp nights of October–November (1) to high summer (0.45–0.55), and dry
  country × 0.35. A reported wind of about 2 m/s (4–5 mph) starts to thin it, and by 6½ m/s (15 mph) it is
  gone: with the weathers' usual winds it is thick on a clear morning and thin on a fair one. Warm air, above
  60°F, also thins it.
- When: it forms from dusk and is thickest about sunrise. It thins, lifts off the ground and breaks into
  patches as the sun climbs from 5° up, and is gone with the sun 26–36° up (about 9 o'clock on a summer
  morning here; in late autumn, when the sun climbs less, by the time it is most of the way to noon's height).
  Under the Mist weather it never quite clears.
- Its patches drift at 0.6 of the surface wind's speed.

### Sources

- WP-FOG: <https://en.wikipedia.org/wiki/Fog> (radiation fog)
- WP-MEUSE-1930: <https://en.wikipedia.org/wiki/1930_Meuse_Valley_fog>
- WP-SOMME-D1: <https://en.wikipedia.org/wiki/First_day_on_the_Somme>

## The town

`src/town.js`, called from `src/verdun.js`. It stands where it always stood: down the valley behind the guns,
centred about `MAP.town`, across the river and the canal, with the upper town on the valley side to the west.
It is seen from the balloon, the heights and the free camera, never from the guns. It is built like Verdun in
the summer of 1916, but it is not a plan of Verdun.

### What the sources say

- **Layout** (MICHELIN-1919, "A Visit to the City of Verdun"):
  - The cathedral, the bishop's palace and the citadel are in the upper town. From the Place Chevert, "on the
    right bank of the Meuse", there is a fine view of all three.
  - The citadel's glacis "passes underneath the terraces of the Bishop's Palace". The citadel stands on the
    site of St Vanne's abbey, on its hill.
  - The Chaussée gate stands at the end of the Rue Chaussée, where the Chaussée bridge crosses the Meuse.
    Leaving the town eastwards, you cross the Meuse and then the fortified enclosure.
  - Three bridges are named: St Croix, Chaussée and Minimes.
  - The lower town is "crowded with picturesque old streets and narrow bridges over the winding canals".
  - The guide's photograph from a cathedral tower shows the Meuse, the Chaussée gate and, beyond them, a "Line
    of trees marking the ramparts".
- **The cathedral** (MICHELIN-1919):
  - Romanesque, with two transepts and two apses. Its four towers with spires were lost after the fire of 1755,
    and "Only the two western towers were replaced by the present large ones".
  - The great choir ends in a polygonal apse. It is photographed "from the banks of the Meuse".
  - It "did not greatly suffer" in 1916. It was badly damaged in April–May 1917, when the roof was destroyed.
  - ENWP-CATHEDRAL gives it as about 94 m long, with a nave 12.4 m wide vaulted at 18.5 m.
- **The bishop's palace**: built 1725–55 to plans by Robert de Cotte. It "has two terraces and a garden,
  with a view over the whole town" (MICHELIN-1919). Its stone wings stand round a horseshoe court, and its
  straight back front looks over the garden. It was a hospital in 1916 and was heavily damaged
  (FRWP-PALAIS).
- **The citadel**: the first was begun in 1552, and the second was Vauban's (1670–82). Of the abbey only "a
  square Roman Tower of the 11th century remains". The guide has photographs of "The Citadel and St. Vanne
  Tower, with wireless antenna" and "The Citadel buildings after the bombardments of 1916". It was "often a
  target for the German heavy guns" (MICHELIN-1919). The underground citadel was dug in 1886–93 (FRWP-CITADELLE).
- **The Chaussée gate**: built about 1380. "Its architecture recalls that of the Bastille", and the
  bombardments did not damage it beyond shell splinters on its pediment (MICHELIN-1919). It has two round
  towers 20 m high, crowned with crenellations and machicolations, joined by a portico (FRWP-CHAUSSEE).
- **Shelling**: the systematic shelling began in February 1916, and the last residents were evacuated on the
  25th (MICHELIN-1919). The guide's cover reads "VERDUN BURNING IN 1916 DURING BOMBARDMENT WITH INCENDIARY
  SHELLS". Its 1916 photographs show ruins in the Rues Mazel, Châtel and St Esprit, below the cathedral, and
  the Rue des Gros-Degrés "suffered greatly". After the war a quarter of the town was entirely destroyed and
  half badly damaged (FRWP-VERDUN). That was by 1918; summer 1916 was earlier and less.

### How it is drawn

- **The ground**: past the close-in 10 m grid the ground is the coarse 200 m mesh (`buildTerrain`,
  `src/ground.js`). The town is set on that mesh's surface, not on `H`, so nothing floats or sinks. The
  coarse mesh cannot show the river's 70 m bed, so the river and canal in the town are drawn at the floor's
  level between stone quays, held up by sluices where the ramparts cross them. A paved ground (streets and
  courts) covers the inside of the walls, with a dark ditch outside them.
- **The houses**: about 3,000, in blocks 30–70 m across between streets 5–10 m wide. Each block is turned a
  little off the next, so the streets wander. Houses are 5½–9½ m wide and 8–15 m high (two to four storeys)
  round the blocks' edges, with outbuildings in the courts. They climb the valley side in the upper town,
  their downhill walls taller. Most roofs are of low-pitched red tile, as in Lorraine, and about a fifth are
  of slate, the larger buildings among them.
- **The monuments**: the cathedral on a terrace above the lower town, its great choir towards the river and
  its two west towers 52 m above the terrace (ASSUMED), with belfry openings and low slate caps. The palace
  beside it, with its terraces stepping down towards the river. The citadel's bastioned walls on the hill
  to the south-west, with four barracks (one burnt out), St Vanne's tower and the wireless mast. The Chaussée
  gate on the river, three bridges, three other churches, and three gates in the ramparts.
- **The damage**: about one roof in twelve broken in, one house in thirty burnt out to its walls and a few
  heaped as rubble. Three times as many are damaged in the old streets below the cathedral. One wing of the
  palace has a broken roof. With "War elsewhere" on, smoke goes up from up to three burnt-out houses there
  (the plumes of `fx.setPlumes`). No smoke rises from the chimneys: the town was empty.
- **The cost**: about 70,000 triangles in four draw calls: the town, its ground, the trees (instanced) and
  the small things (chimneys, parapets, merlons and the mast), which are drawn only within 2.5 km (a
  `THREE.LOD`). This replaces about 520 houses in boxes, a nave, two towers and a ring of wall.

### ASSUMED

- Everything's size and place. The walled town is about 1.1 km across, as Verdun's was. The real upper town
  stands about 30 m above the river. Here the valley side is steeper, so the cathedral terrace is about 15 m
  up and the citadel 25–55 m.
- The towers' height and caps, the palace's size, the citadel's barracks, the other churches' places, the
  faubourg outside the east gate, the rates of damage, and where the damage is worst.
- The canal through the town is the map's own canal, standing in for Verdun's arms of the Meuse.

### Sources

- MICHELIN-1919 (above): "A Visit to the City of Verdun" and the list of photographs, read in the Project
  Gutenberg plain text.
- ENWP-CATHEDRAL: <https://en.wikipedia.org/wiki/Verdun_Cathedral>
- FRWP-PALAIS: <https://fr.wikipedia.org/wiki/Centre_mondial_de_la_paix> (the bishop's palace)
- FRWP-CITADELLE: <https://fr.wikipedia.org/wiki/Citadelle_souterraine_de_Verdun>
- FRWP-CHAUSSEE: <https://fr.wikipedia.org/wiki/Porte_Chauss%C3%A9e>
- FRWP-VERDUN: <https://fr.wikipedia.org/wiki/Verdun>

## The front across the Meuse, and the river's bends (15 Dec 2026)

- The front did cross the Meuse in 1916: north of the town it ran from the heights of the right bank (the
  Côte du Poivre) down across the valley to the left bank (Cumières, the Mort-Homme, Hill 304), where the
  Germans attacked from March 1916 because the French guns there could fire across the river into the flank of
  their attack on the right bank (MICHELIN-1919). So the belt now goes on across the valley and up the far side.
- In the valley bottom, the river and its wet meadows: the lines are not drawn across the water. The built
  trenches and their wire stop 25 m and 15 m short of the river and the canal (src/targets.js, dryRuns); beyond
  the map's end the drawn lines stop short of the water and on the valley floor break into short pieces with
  long gaps, posts rather than a dug line (src/front.js). ASSUMED in detail.
- The river now winds across its floor (MAP.valley.meander: bends about 3.3 km and 1.3 km long, and small
  ones), while the canal beside it stays straight, as the Canal de l'Est was cut. The bends fade out through
  the town, whose quays and bridges are laid on the river's old line. The course is ASSUMED, not the real one.
- Nothing stands in the water: woods give way to water meadow within 25 m of the river and the canal, and no
  tree, far or near, and no shell hole is placed in them (MAP.valley.inWater; a shell into the water splashes
  but leaves no hole).
- The poplars along the canal are shattered where the front crosses the valley: in the belt nearly all gone,
  the rest bare trunks snapped off at 2–8 m; in the wrecked ground either side thinned and many broken.
  ASSUMED, as the woods there.

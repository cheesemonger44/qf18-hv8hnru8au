# The ground: notes, sources and assumptions

Work of 1–2 Dec 2026 on how the ground looks, after the user found the maps "bland" and "cheap". What
changed, and what each part rests on.

## The farmland (src/landscape.js, fieldColour)

- **The black lines across the country were the field telephone cables** (src/ops.js), drawn one pixel wide
  at any distance. A cable a few millimetres thick is lost against the grass within a few tens of metres, so
  they now fade out from about 35 m. The faint furrows between field strips fade once thinner than a pixel.
- **Each strip its own tint**, and broad patches of wetter or thinner soil; the grass texture's mottle is
  now kept to grass (pasture, meadow, fallow), as on the crops and the plough it looked sprayed on.
- **Drill passes:** faint bands about 2 m wide, each pass of the seed drill a shade different, along the
  strip, as fields look from the air. The width of a drill's pass is ASSUMED (about the width of a horse
  drill of the period).
- **Grass balks with poppies** between crop strips on the summer farmland. Narrow balks rather than hedges
  between strips are typical of the open-field country of Picardy and Artois; the poppies of the summer of
  1916 are well attested. Their density is the demonstration's.
- **Hay in windrows:** on the July map, half the hay meadows are cut, the hay lying in rows to dry. Hay
  harvest in northern France in late June and July is general knowledge; which meadows, and the row
  spacing (4.5 m), are ASSUMED.

## The battery positions

- **Trodden ground and footpaths** round each position, and **the wagons' track** running back from it.
  Ammunition came up from the wagon lines by night; tracks to a position were what most often gave it away
  in air photographs, and hiding them was a large part of camouflage discipline (Ives, 1920, and the AWM:
  see "Blast marks and footpaths" below). The tracks' course is the demonstration's. (From 1 Dec 2026 the tracks are solid, and run back only to the lane behind the guns: docs/roads-and-supply-notes.md.)
- **The battery's ammunition store** (src/batterystore.js), beside the track about 30 m behind the guns:
  - 18-pounder rounds came up in **cane shell baskets**, one round to a basket: a tapering tube, open at
    both ends, woven on a mould to fit the round tight; the round put in at the wide end; most with a leather
    cuff at the wide end. Dryad's minutes give the basket as 22½ in long; the MERL basket (MERL 90/43) is
    12 cm across the wide end, 6 cm the narrow. Baskets went up in limbers or hung on pack-saddles. Sources:
    *Artillery shell baskets* (Everyday Lives in War, 2017); M. Crabb, *Dryad and the MERL artillery shell
    basket* (Everyday Lives in War, 2017), which also notes rounds stacked on the ground beside a limber.
  - The 4.5-in howitzer's baskets are listed in the 1915 price list but not described: drawn in proportion
    to its round, ASSUMED.
  - **How much is kept at the guns:** no figure has been found for the rounds stocked at a battery position.
    The store holds about a day's firing in an ordinary day of a long battle: some 100 rounds a gun, about
    400 for an 18-pounder battery (ASSUMED). For scale: in the bombardment before the Somme "some Divisions
    [were] firing at rate of 4-500 shells per gun per day on cutting the wire" (Long Long Trail, *British
    artillery bombardment before the infantry attack on the Somme*, after the Official History, 1916 Vol. I);
    a Great War Forum post gives the 25th Division's 18-pounders 13,318 rounds a gun from 5 July to November
    1916, about 110 a day (not checked against its source).
  - **The store's layout is ASSUMED:** three piles beside the track, each two rows of baskets back to back on
    timber bearers, the cartridge bases out; tarpaulins over them, the pile in use half uncovered; a few
    rounds drawn and lying ready. Covered and camouflaged dumps by the guns are in the photographs of 1916 (for
    example IWM, *Camouflaging a shell dump*, 29 July 1916, not seen here), but no drawing of one was found.
  - **The empties:** at each gun its own heap of fired cases (as before, src/emplacements.js); and by the
    store the battery's empties collected for salvage, a heap of cases and a heap of empty baskets. Heaps of
    fired 18-pounder cases, with their boxes, are in the photographs of 1916: IWM, a dump of 18-pounder cases
    from the bombardment of Fricourt (July 1916); AWM, a pile of empty cases beside a gun at Pozières (July
    1916). Where the empties were heaped at a position is ASSUMED.

- **The heavy batteries' ammunition** (src/batterystore.js, buildHeavyStores), beside their tracks: no cane
  baskets; the shells stand on their bases on planks, fuzed, in blocks under tarpaulins (the 6-in drill's
  No. 9 keeps shell "stored standing on clean planks", GD6-1920; the 60-pounder's taken to be the same,
  ASSUMED), and the cartridges are kept apart: the 6-in's in wooden boxes marked with a red square for a
  howitzer cartridge (Explanatory List of Service Markings, 1918, p. 29), the 60-pounder's 12 to a metal-lined
  powder case (60-pr handbook, 1909). About 200 rounds a battery, after the 95th Siege Battery's allowance of
  50 shells a gun a day at the opening of the Somme bombardment (ASSUMED as a day's stock). Their empties are
  emptied cartridge boxes and powder cases, heaped for return: a bag charge leaves no fired case. The layout,
  the tarpaulins and the heaps are ASSUMED.

## The shelled ground (src/front.js, shelling; src/debris.js)

- **Chalk:** on the two chalk maps (the farmland, which stands for the Somme, and the downs), the shelling
  has thrown up chalk through the brown, and chalk spoil lies round the crater lips. The chalk subsoil of the
  Somme and Artois, and the white spoil of the trenches and craters, are in every photograph of them.
- **Water** in about one shell hole in seven; the churned ground gives back little of the sky's sheen.
- **Litter round the camera:** clods and lumps of chalk, splintered timber from revetments and duckboards,
  old wooden stakes, scraps of iron. Within about 170 m of the camera (the small clods within 34 m), placed
  afresh as it moves; kept off the trench lines and the craters. What lay about is from the photographs; the
  proportions and sizes are the demonstration's.

## Shell colours (review of 2 Dec 2026)

The rule followed is the one in force for 1916, the *Treatise on Ammunition*, 10th ed., 1915 (pp. 236–7, and
its section on shrapnel); the *Explanatory List of Service Markings*, 1918 (pp. 13–15), shows what changed by
1918. Both are held in the sources (`toa1915`, `markings1918`).

- **Body:** lyddite and H.E. shell yellow; all others black, or slate (lead colour); "the driving band is
  never painted" (1915). The 13- and 18-pr's shrapnel Marks II and III were lead colour, "to distinguish them
  from the Mark I"; the slate colour was discontinued by 1918. Smoke light green, chemical light grey (1918).
- **Ring round the head:** red, on every filled shell.
- **Band round the body:** red on H.E. other than lyddite (1915); by 1918 a light green band for amatol and
  trotyl, and none for lyddite.
- **Shrapnel:** the nose painted red as well as the red ring (1915); a red tip (1918).
- **Tips:** black on common shell (except lyddite) (1915); by 1918 black on H.E. without smoke composition.

What the demonstration draws now:

| Shell | Body | Head ring | Body band | Nose | Fuze (as drawn; the metal not checked) | Driving band |
|---|---|---|---|---|---|---|
| 18-pr shrapnel (Mk II) | lead colour | red | – | red | No. 80, brass | copper |
| 18-pr H.E. | yellow | red | red (amatol/T.N.T.) | – | brass | copper |
| 4.5-in H.E. | yellow | red | red | – | No. 101, brass | copper |
| 4.5-in shrapnel | black | red | – | red | brass, time ring | copper |
| 4.5-in gas | light grey | red | green (filling: ASSUMED) | – | brass | copper |
| 6-in H.E. | yellow | red | red (amatol: ASSUMED filling) | – | No. 101, brass | copper |
| 60-pr common lyddite | yellow | red | none (lyddite) | – | brass | copper |
| 60-pr shrapnel | black | red | – | red | No. 83, brass | copper |

Corrected in this review: the H.E. and lyddite paint was drawn over the gun's olive paint texture, which
turned the yellow a dark olive-brown wherever a shell was shown (at the guns, in flight); the heavies' new
ammunition stores used a separate, brassy yellow; the 4.5-in's and 60-pr's shrapnel were drawn in the 18-pr's
lead colour instead of black; shrapnel had no red ring or red nose; the 18-pr's and 4.5-in's H.E. had no red
band round the body. The stores' shells are now the guns' own shell models. The sectioned shells on the
ammunition table now carry the same marks (2 Dec 2026): the red head ring on every filled shell, the red body
band on H.E., the green band on the chemical shell, the red nose on shrapnel, all painted on the outside only,
so the cut face shows the bare steel.

**The H.E. fillings in 1916.** What the sources held here say:

- The *Treatise* (1915) lists the 4.5-in howitzer's high-explosive round as "lyddite shell" (its gun stores
  include a "Box, Ammunition, Q.F., 4·5-inch Howitzer, Lyddite, Mark I"), and the 6-in on siege carriage's as
  lyddite too (the 26-cwt came into service after this edition).
- The 4.5-in handbook of 1920 gives the filling as "Amatol, Lyddite, or Trotyl", "of these Amatol is by far
  the most important", in its 40/60 and 80/20 mixtures; the exploder is trotyl or C.E.
- Secondary sources (forum discussion and general histories, not primary) agree that the 18-pr's H.E. was at
  first filled with T.N.T. and later amatol, and the 4.5-in's at first lyddite, later amatol. The Ministry of
  Munitions was building a factory to fill large-calibre shell with amatol from August 1915 (Chilwell).

So in 1916 each of these shells could have been amatol, T.N.T. or (the howitzers') lyddite, the change-over
being under way. The marks drawn hold for amatol and T.N.T. alike (the 1915 rule: a red band for H.E. other
than lyddite); only a lyddite shell would have no body band. The demonstration keeps **amatol (ASSUMED)** for
the 18-pr, 4.5-in and 6-in H.E., and lyddite for the 60-pr's common shell, as the models state. The year each
calibre went over to amatol was not found; a primary source (the Ministry of Munitions' filling records, or a
1916 ammunition handbook) would settle it.

## Blast marks and footpaths (src/wear.js)

- **Blast marks.** "Another indication is the blast marks in front of the gun muzzles": H. E. Ives,
  *Airplane Photography* (1920), on reading the photographs of 1917–18, where blast marks and tracks are the
  signs that a battery is in use ("Tracks in the snow show which trenches or batteries are in actual use";
  [bookdome.com](https://bookdome.com/arts/Airplane-Photography/The-Interpretation-Of-Aerial-Photographs-Continued.html)).
  The Canadian War Museum's Vimy Ridge air photograph of early 1917 notes that snow made the blast marks of
  active batteries easy to see ([warmuseum.ca](https://www.warmuseum.ca/firstworldwar/objects-and-photos/photographs/battles-and-fighting-photographs/vimy-ridge-from-the-air/)).
  Each gun's mark is a fan on its battery's line of fire, scorched close in and the grass beaten flat and
  bleached further out; half made at the start (the guns have been in action some days), darker as the gun
  fires. Its size (18-pr and 75 15 m, 4.5-in 9 m, 6-in 12 m, Rimailho 13 m, 60-pr 24 m, de Bange 27 m), shape, colour and rate of darkening are
  ASSUMED: no source measures one.
- **Footpaths.** A position could not be hidden "without the position being given away in the air
  photograph by tracks and gun pits" (Heming, after the war, quoted by the Australian War Memorial,
  "What did we do before Google Earth?", 2011, [awm.gov.au](https://www.awm.gov.au/articles/blog/what-did-we-do-before-google-earth)).
  The paths run where men would walk: pit to dug-out, pit to ammunition store, the dump by the wagons' track
  to the stores (ammunition carried up by hand at night), the command post to the track, out to the latrine,
  and beside the duckboards. Where each runs, and how worn, is ASSUMED. The grass is thinned along them and
  in the blast fans.

### Building up as the guns fire, the empties, and the sandbags (15 Dec 2026)

The user asked for "scorched ground in front of muzzles, worn tracks, spent casing and boxes", and for the
sandbags round the firing positions to "look more natural".

- **What is chosen:** a position that has been **in action for some days**. Its footpaths are worn in from the
  start (they do not grow), its old blast marks are there, weathered, and its heaps of empties have begun. What
  builds up as the guns fire in the session: a **fresh, sootier blast mark** over each gun's old one, and the
  **heaps of fired cases and packing** by each gun.
- **Blast marks (src/wear.js).** The old mark is drawn stronger than before (it hardly showed through the grass),
  the ground scoured bare close in front of the muzzle and the grass beaten flat further out (the grass is laid
  round your gun when you take it over, so the bare patch spreads only then). Over it a fresh mark, blacker and
  closer in, darkens with the rounds fired: most of the way after about 70 rounds of an 18-pr or a 75, 30 of a
  6-in, a 60-pr or a de Bange; the 4.5-in's rounds count for less at a low charge. The howitzers' marks are
  shorter and wider, burnt hardest close in: their blast, fired high over the parapet, strikes the ground short
  and steep. All the sizes and rates are **ASSUMED**; no source measures a blast mark (Ives, above, only says
  they showed in the air photographs).
- **Footpaths (src/wear.js).** Drawn darker, and two more kinds added: from pit to pit behind the guns, and from
  the right of the line to the command post; pit to pit at the heavy batteries. Where they run is **ASSUMED**.
  The wagons come no nearer than their track and the dump beside it (src/batterystore.js), as before.
- **The empties (src/empties.js).** At each quick-firing gun a heap of fired brass cases (18-pr, 4.5-in, 75, and
  the Rimailho's short case), thrown down at the left rear to be collected for return, growing by one with each
  round; beside it the packing thrown down as the rounds were taken out: for the 18-pr and 4.5-in their cane
  baskets (one a round: "The battery positions", above) and some wooden boxes of four (the box at the ammunition
  point, src/gun.js; the share of rounds that came in boxes **ASSUMED**, one box for every four rounds fired); for
  the 75 wooden boxes (**ASSUMED**, one for every three rounds: the French packing of 1916 has not been found;
  searches of 14 Dec 2026 turned up only collectors' cases and German 77 mm wicker baskets for three; the Défense
  digital library lists *Tableaux de la composition et du chargement de la batterie de 75 mle 1897*, Oct 1917,
  and a 1918 note on the marks on 75 cartridges, not read); for the Rimailho wicker baskets for two shells (as
  the long 155's, FS-155L in docs/french-artillery-sources.md: **ASSUMED** the same for the Rimailho) and its
  cases' boxes. The B.L. heavies leave no cases (bag charges): only their emptied cartridge boxes and powder
  cases, one for every two (6-in), six (60-pr) or four (de Bange) rounds (**ASSUMED**). Each heap starts with
  what a few days' firing has left since it was last cleared (40 cases, 24 baskets, 5 boxes) and grows to at
  most 260 cases, 150 baskets and 36 boxes a gun (**ASSUMED**), as a cone of loose things spreading and rising
  as it grows. Heaps of fired cases are in the photographs of 1916 cited above (AWM, Pozières; IWM, Fricourt);
  the great heaps of 75 cases at Verdun are general knowledge from the photographs, not a particular one cited.
  The spent cases the drill throws out still lie where they fall behind each gun (src/brigade.js) until the
  oldest are taken up.
- **The sandbags (src/sandbags.js).** The parapets' inner faces, the 6-in howitzers' walls and the low
  free-standing walls round the de Bange and the Rimailho are now laid bag by bag, in courses of stretchers and
  headers by turns (general revetting practice), each bag a pillow of hessian about 20 × 11 × 5 in. filled
  "only three-fourths full and well beaten" (NIOTW p. 28; size **ASSUMED**, as src/trenchlife.js). To look
  natural: three shapes (plump; slumped and spread, sagging in the middle, one end drooping; burst, one end
  emptied flat); each bag its own size and lean; the courses wavering and sagging along the wall, more the higher
  they are, and leaning in or out; the top course broken, about one bag in six gone and one in five of the rest
  pushed askew; about one in twelve new and paler (the wall patched); the others weathered, some greyed or
  rotting dark, stained with the soil of the place (chalk on the downs and the farmland, the clay of Verdun, the
  dust of the dry hills), most low down where the mud splashed; earth run out at the foot of the burst ones and
  crumbled along the foot of the wall; tufts of grass at the foot and on the earth of the parapet behind. That
  sandbags "do not stand the weather so well" (NIOTW p. 28) and that the old line's sandbags rotted to rags,
  "Nature has already begun to change those heaps to her own colours" (MASEFIELD, docs/battlefield-notes.md),
  are the sources for the weathering; the shares, sizes and colours are **ASSUMED**. The earth face behind is set
  back 14 cm so the bags' inner face stands where the old face did: the pits' footprint is unchanged. Recesses
  for ready-use rounds are left in the side walls. Each battery's bags are drawn within 240 m of the camera;
  beyond, the old textured face stands for them.

## Craters by size and age (src/front.js, src/craters.js, src/main.js)

- The old craters of the shelled ground now run through every size from the field guns' to the heavies' (radius
  about 1.2 to 5.5 m, most of them small), a third of them placed close to another so that their lips run
  together, and of every age: a fresh one raw, its lip high and its spoil thrown out round it; an old one
  grown over and worn down, its spoil faded. The craters painted into the ground's shader have the same: the
  spoil thrown out unevenly in lobes and broken into patches, rather than an even pale ring round each.
- In the photographs of the Somme in 1916 old, grassed craters of the earlier fighting lie between fresh ones
  (general; no particular photograph is cited). How quickly a crater grows over, and the mix of ages, are
  ASSUMED. In the shelled belt itself the ground is churned too often for much to grow, so the tint of age is
  slight there.
- **Overlapping craters** (src/craters.js, cutAway). Where craters overlap, the ground left is what neither
  blast removed: each crater's bowl and lip are cut away inside its neighbours' holes, so no lip runs across
  another crater's hole and no bowl wall stands in it. Up to eight neighbours a crater are kept.

## Craters and bursts by the shell and the ground (src/soil.js, src/craters.js, src/effects.js)

**By the shell.** The H.E. burst (its column, its clods, the splash in water, and now its flash and the light
it throws) and the crater grow with the shell: the 18-pr 1, the 4.5-in 1.45, the 60-pr 1.6, the 6-in 2.0
(the burst sizes and craters as before: src/guns/, src/heavies.js).
- **Shrapnel** bursting in the air: the puff by the cube root of the shell's weight against the 18-pr's,
  1.24 for the 4.5-in (35 lb) and 1.48 for the 60-pr (60 lb) (ASSUMED: no measured puff sizes found). The
  4.5-in's balls: about 490 (a Great War Forum post describes a 4.5-in shrapnel shell throwing out 490 balls,
  https://www.greatwarforum.org/topic/307186-i%E2%80%99m-unsure-on-id-of-this-shell-head/; ASSUMED until a
  handbook figure is found). Bursting on graze, four-fifths of them fly (as before).
- **Gas:** the 6-in's chemical shell weighed 100 lb against the 4.5-in's 35, so held about three times the
  liquid (ASSUMED: no filling weights found): its puff and crater by the cube root (1.42; crater about 1.6 m
  across and 0.26 m deep), and its vapour cloud given off twice as fast.
- **The fumes** of the 60-pr's common lyddite shell are faintly yellow, the others' grey (amatol and T.N.T.).

**By the ground** (src/soil.js). How wet: the dry hills none, the summer farmland a little (0.25), the
spring downs more (0.5), 0.6 more in rain, and more again in the shelled belt, where "shelling had also
destroyed the drainage systems" (Veterans Affairs Canada on Passchendaele,
https://www.veterans.gc.ca/en/remembrance/wars-and-conflicts/first-world-war/battle-of-passchendaele). Over
about 0.45 it is mud. All these figures are ASSUMED.
- **In mud** the shell is in the ground before it bursts: the percussion fuzes of 1916 "would penetrate
  objects or ground slightly before detonating" (No. 106 fuze, https://en.wikipedia.org/wiki/No._106_fuze,
  which quotes the Ministry of Munitions on 18-pr H.E. that "buried themselves on graze"), and in the
  sodden ground of 1917 the ground "smothered shell explosions" (https://en.wikipedia.org/wiki/Gheluvelt_Plateau_actions,_July%E2%80%93August_1917).
  So: the crater a quarter deeper and a tenth wider when sodden, its earth darker, water seeping into it
  (over 0.7 wet); the burst a narrower, lower column of black mud that falls back fast, half as many clods
  again and bigger ones, little dust skirt. (Cratering guides give saturated soil craters up to half as
  big again as dry sand's for a buried charge; the factors here are smaller, and ASSUMED.)
- **Chalk.** Both French maps are chalk country under the soil: thin on the downs (0.35 m), deeper loam on the
  farmland (1 m) (both ASSUMED). The Somme trenches were "lined by white chalk from the subsoil"
  (https://en.wikipedia.org/wiki/Hawthorn_Ridge_Redoubt). A crater that goes down into the chalk is pale: its
  lip, spoil and bowl tinted grey-white, and grey-white chalk dust and lumps in the burst's column and clods.
  So on the downs every H.E. crater is pale with chalk; on the farmland the 4.5-in's a little, the 60-pr's
  and 6-in's much.
- **Dry country** (the hills): the dust as before.

**Smoke after the burst.** Yes, but only a little: once the column has blown away, the burnt explosive's fumes
hang thin and low in the fresh crater and drift off with the wind, for about half a minute (from about 3 s
after the burst, falling off over about 10 s; ASSUMED). Nothing goes on burning: H.E. detonates in an instant,
and a crater does not smoke like a fire. (Contemporaries took the fumes of a burst seriously: one theory of
shell shock put it down to the carbon monoxide given off by a shell that only partly went off,
https://en.wikipedia.org/wiki/Shell_shock. A burst that only half went off, and smoked longer, is not
modelled.)

## Kite balloons (src/balloons.js)

Sources: Western Front Association, "Observation balloons on the Western Front" (2008,
[link](https://www.westernfrontassociation.com/world-war-i-articles/2008/may/observation-balloons-on-the-western-front/));
WFA, "Balloonatics during the First World War" (2021,
[link](https://www.westernfrontassociation.com/world-war-i-articles/balloonatics-during-the-first-world-war-1914-1918/));
Wikipedia, "Caquot kite balloon" and "Kite balloon".

- **What for.** Artillery observation above all: "the most important activity concerned shell spotting",
  locating the enemy's guns and telling the artillery so that it could engage them (WFA 2008). A section
  commander on the Somme spent "14 hours aloft observing for the artillery" near Thiepval (WFA 2021).
- **Who.** A crew of two in the basket (WFA 2008). The observers were R.F.C. officers (responsibility for
  kite balloons in France passed from the R.N.A.S. to the R.F.C. in autumn 1915, WFA 2021). After the Somme,
  on Maj.-Gen. Birch's proposal, an artillery officer was posted to each of the twenty-two balloon units
  (November 1916; Wikipedia, "Kite balloon"). So an artillery observer in the basket is right from the end of
  1916, on the spring 1917 and Palestine maps; on the summer 1916 map the two are R.F.C. observers working
  for the artillery. Their dress (officers' service dress and caps) is ASSUMED.
- **Equipment.** Telephone handsets (the line down the cable), field glasses, maps and a map board, and a
  parachute each (WFA 2008: static-line parachutes from 1915, the "Guardian Angel" of 1916). Drawn: the
  telephone, the map board, field glasses, and a parachute pack hung outside each end of the basket.
- **Where and how high.** About 3 miles behind the front line (WFA 2008; its text is garbled here, "5.5-km
  metres (3 miles)"), 3,000–4,000 ft up. Here 2.9–3.3 miles back and 2,900–3,300 ft. Two on each side
  (WFA 2008 has three or four up at once along a front; the spacing, about 4–5 km here, is ASSUMED).
- **The winch.** A winch "bolted to the back of a 3-ton lorry and powered by a petrol engine" (WFA 2008).
  The lorry's form is ASSUMED. The balloon rides downwind of it, nose into the wind, following the wind's
  direction slowly.
- **In the wind.** The wind of the day (its strength aloft, with the gusts) lays the balloon over: the cable
  leans about 20° from the upright in an ordinary 11 mph breeze, about 55° in 30–35 mph, nearly upright in a
  calm, so on the same length of cable it flies lower and further downwind as the wind gets up. On a
  kilometre of cable it moves over slowly (no faster than about 3 m/s), so a change in the wind takes minutes
  to lay it over, and a gust only surges it a few yards. It hunts about, swings and pitches more in a
  stronger wind, the Drachen about twice as much as the Caquot (the Caquot rode higher, steadier and in
  stronger winds than the Parseval-Sigsfeld type: Wikipedia, "Kite balloon"; that the Drachen's observers were
  often airsick is general, not checked against a source). The basket swings under the envelope as a pendulum
  on its rigging, about 6 s to a swing: a degree or two in a breeze, several degrees in a gale. All of these
  amounts are ASSUMED: no source gives the cable's angle against the wind, and in a real gale the balloon
  would have been hauled down.
- **Types and dates.** The Drachen (Parseval-Sigsfeld) type, flown steeply nose-up with its steering bag
  round the tail, about 65 × 27 ft; the Caquot, about 92 × 32 ft, nearly level, with three inflated tail
  fins (WFA 2008). The Caquot was just reaching the British in 1916: 46 built in France for them between
  July and November 1916 (Wikipedia, "Caquot kite balloon"). So on the summer map (1 July 1916) both sides
  fly the Drachen type, and on the spring 1917 and Palestine maps the British fly Caquots. The Germans copied
  the Caquot (the Ae 800) after capturing one in 1917, so theirs stay the Drachen type. Colour: "usually
  yellow or grey" (WFA 2008); the shades are ASSUMED.
- **Detail.** The envelopes are made up in gores and panels with taped seams, a few mended patches and
  uneven weathering; the Caquot has its three tail fins as long bags fattest towards their after ends, braced
  to the body by lines, and a rigging band along each lower flank. Six suspension lines a side run down to a
  ring above the basket and four from the ring to its corners; the cable is made fast to a bridle from the
  forward belly, not to the basket. The Drachen's steering bag has its wind scoop and its tail of cups streams
  out downwind. The numbers of gores, panels and lines, and the fins' shape, are ASSUMED from the general look
  of the photographs. The Drachen's small side sails are left off: their shape has not been found.
- **Seen from the guns.** The German balloons are about 7 km from the batteries: a few pixels on the skyline,
  faint in haze. They are drawn with about half the fog their distance would give, because haze lies thickest
  near the ground (ASSUMED amount).
- **The Balloon view** puts the camera beside the basket of the British balloon behind the brigade, over the
  observers' shoulders, with a readout of the basket's height above the ground, the cable's lean and the
  wind. A camera near the basket is carried along as it sways. `G` there looks through the observer's field
  glasses at the hostile battery (and `G` again steps back out): the enemy's guns were what the balloons chiefly looked for
  (WFA 2008). From 3,000 ft most of the line of sight is above the haze that lies near the ground, so the view
  is drawn through about half the haze its distance would give along the ground (ASSUMED amount).

## Things lying about a position (src/litter.js)

- By each detachment's dug-out: a two-gallon petrol tin of water (and an empty one), mess tins, a pick or a
  shovel by the door, and a blanket or a greatcoat spread on the roof to air. A cooking place of bricks and
  stones with a dixie on cold ashes and two ration boxes; a stack of filled sandbags for repairs; the
  latrine behind a three-sided screen of sacking, out behind a flank. The heavies have the same by their
  pieces.
- What these things are is general knowledge of the period (water carried up in petrol tins, the dixie as
  the section's cooking pot, kit aired on the dug-out roofs in fine weather); none has been checked against
  a particular source here. How many, where, and their sizes are ASSUMED.
- **Cooking smoke.** No order forbidding cooking fires at a position in view of the air has been found
  (searches of 1 Dec 2026). Concealment orders of the time are strict about anything an aeroplane could see,
  so here the fire is out by day and gives no smoke (ASSUMED).
- **Telephone lines** from the observation posts and brigade headquarters to each command post were already
  drawn (src/ops.js). No lines are drawn from the command post to the guns: here the orders pass by voice,
  as the detachments' drill does (src/crew.js).


## Water in the shell holes and the trenches (src/craters.js, src/trenches.js; 15 Dec 2026)

- **Shell holes.** Which old craters hold water is no longer chance alone. Each has a need for water: lower
  for one lying below the ground 40 m round it (up to 6 m below: the low ground drains into it), lower for
  an old, puddled bowl, higher for a fresh one in broken ground. It fills when the season and the rain
  outrun that need: the season 0.3 on the spring and autumn maps, 0.05 in summer, none in the dry hills;
  the rain adds up to 0.5 as the weather's wetness rises (src/soil.js). The pool's level rises up the bowl
  as it fills. On Verdun in summer about 12% hold water in fair weather and 50% in rain; on the downs 33%
  and about 70%. The forts' ditches and the mines' craters, which always held water, still do. All the
  weights **ASSUMED**: the photographs show the low-lying shell holes brimming in autumn and most dry in
  summer, and no more than that.
- **Trench floors.** A sheet of water along each floor, level across each dip: at each point, its height
  above the lowest floor within 15 m; the water stands to that lowest floor plus a depth of 5 cm on the
  wet maps (none in summer) and up to 22 cm more in rain. So the low stretches flood first, over the
  duckboards, as the photographs and NIOTW's sumps and boards say they did. Depths **ASSUMED**. None in
  the dry hills, nor in the old lines' grassed hollows.

## The guns' own wear (src/grime.js; 15 Dec 2026)

Each gun's muzzle and the last 0.55 m of its barrel are dulled to soot black, fading back from the muzzle
(the blast of every round; the photographs of guns long in action show the muzzle ends dark). Each wheel's
tyre and felloe carry dried mud, patchy round the rim, from the outer 40% of its radius. Both **ASSUMED**
in extent and colour. Worked out per pixel from where it lies on the part, so a long barrel with only
two rings of points still shades smoothly. Oil at the slides was left out: too small to see.

## A position lived in (src/emplacements.js REAR, niche, spoilHeap; src/litter.js; 15 Dec 2026)

- **Ammunition niches.** By 1916 a battery's wagons went back to the wagon lines and its rounds came up at
  night into niches and small stores by the guns. Here each field gun has a niche at its right rear,
  outside the parapet: sandbag walls 1.3 × 1.9 m, 0.95 m high, roofed with corrugated iron under earth, its
  mouth to the pit and two rows of rounds in it bases out. The French 75's caisson, which stood tipped up
  at the gun's left (the drill for coming into action in the open), now stands back behind the pit, its
  doors towards it. Sizes and placing **ASSUMED**.
- **Churned ground.** The worn patch round each pit is wider (21 m) and churned: muddy or dusty patches,
  the ruts of the gun run in from behind, heaps of spoil where men dug, and four half-filled shell holes
  among each battery's guns besides the older ones about it. **ASSUMED** in extent.
- **The camp behind.** Two curved corrugated-iron shelters half buried and earthed along the flanks
  ("elephant" shelters, standard by 1916–17 and in the photographs of positions), one with a tarpaulin
  lean-to; a tarpaulin over the command post's door; a timber stack for revetting, barbed wire on rolls with
  screw pickets, coils of telephone cable, a spare wheel, bales of empty sandbags, a handcart for carrying
  rounds and a rubbish heap of broken boxes and tins. What each is: the photographs and general knowledge
  of the period, not checked against a particular source here. How many, where, and their sizes are
  **ASSUMED**. The shell holes seeded about the position are kept off them (REAR). Not added: camouflage
  screens (the nets were taken out of the demonstration at the user's wish) and anything for the heavy
  batteries, which keep their own litter.

## Harassing fire on the downs and the farmland (src/harass.js, src/front.js HK; 15 Dec 2026)

- The shelling of the whole map built for Verdun (src/harass.js) now runs on the downs and the farmland too,
  at a strength per map (MAP.harassed): Verdun 1, the downs 0.5, the farmland 0.35. Every front in 1916 had
  harassing fire on the roads, crossroads, batteries and dumps behind the lines; Verdun's was exceptional.
  The strengths are **ASSUMED**.
- The strength scales the map of how heavily each place was shelled, the number of real shell holes dug by
  it (700 at Verdun, 350 on the downs, 245 on the farmland, each placed the same way) and how far the shelled
  belt's edges wander (0.85 and 0.7 of Verdun's).
- The standing corn is thinned where the map is shelled (src/corn.js), so that it doesn't stand over the
  painted shell holes; holes are kept off the farm as well as the village.
- The dry hills are left as they were: that front was open, held by redoubts, and quieter behind.

## The country beyond the edge (src/landscape.js, src/ground.js MAP.far, src/main.js FLY_BOX; 15 Dec 2026)

- **Free camera:** kept within x ±3,050 m and z −6,700 to +3,550 m, and 700 m above the ground: inside the
  landscape built field by field (x ±3,200, z −7,000 to +3,700), so it never reaches the simple country
  beyond. Moving on at the edge is stopped and the camera rests there.
- **Middle distance (300 m to about 3.8 km out):** 11 villages, 55 farms, 85 woods (150 at Verdun), 190
  hedgerow lines, roads from every village and every third farm wandering in to the edge, poplar-lined on
  some; on the farmland a river behind the lines with poplars along it. Pitched roofs, red tile or slate (flat
  roofs and pale walls in the dry hills). Trees nearer than 1.5 km are 80-face blobs, further ones 20-face.
  All instanced, no shadows; about 1.2 M more triangles. Counts, sizes and colours **ASSUMED**.
- **Far ground (MAP.far):** rises and falls added to the ground from 200 m beyond the close-in grid, at full
  strength 2 km out: the downs 55 m in rounded ridges 1.9 km apart, the dry hills 110 m in sharp ridges, Verdun
  70 m in narrow ridges. The farmland is flat (its ground is one plane) and is left so. Within the grid
  nothing changes.
- **Landmarks:** each placed where it can be seen from the guns, the crest and the edge of the map (the
  first of a few hundred places within 5 km seen from most of them): the farmland's town and basilica tower
  (placed by hand, behind the lines), the downs' windmill (its sails turned to face the guns), a fort of the
  Verdun ring on the heights to the right, and a white-domed tomb in the dry hills. Generic; none is a real
  place.

## The front beyond the map's ends (src/front.js FAR_M, MAP.farFront; 15 Dec 2026)

- Past the ends of the built trenches (x ±3,000 m) the belt and its lines are moved in z by FAR_M(x): zero
  inside, then a bend away forward or back (t, per side), a long swing (a, about 13 km a wave) and shorter
  ones (b, about 4.6 and 1.6 km). Farmland a 380 b 100, t −0.06 / +0.10; downs a 450 b 120, t +0.08 / −0.14
  (a salient forward on the right); Verdun a 600 b 150, t −0.05 / +0.25 (bending back south on the right, as
  the line ran from Fleury by Vaux towards the Woëvre). All ASSUMED; the dry hills are left as they were.
- The ground shader draws the belt there as inside (churned ground, shell holes at three sizes faded out
  where a pixel covers several), and over it the lines, as seen from a height: the front and support lines
  on both sides, 2 m dark trench stepped in fire bays of uneven length between banks of spoil (chalk on the
  downs, limestone at Verdun, earth on the farmland), each wandering ±20 m on its own; at Verdun the front
  lines broken into scraps; the wire a rusty band in front of each front line; communication trenches every
  380 m or so, wandering back up to 800 m and lost among the shell holes at their ends. Lines are drawn no
  thinner than a pixel and fainter as they are widened, so they neither break up nor shimmer far off.
- Villages and farms keep 200–400 m back from it, woods in it become stumps (bare trunks 1–11 m), hedgerows
  in it are mostly gone, and roads stop where they reach it (inFarBelt).
- The light shelling's map (src/harass.js) is no longer smeared out past the area it covers.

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
  in air photographs, and hiding them was a large part of camouflage discipline (general; the wording of
  the period's camouflage instructions has not been checked here). The tracks' course is the
  demonstration's.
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

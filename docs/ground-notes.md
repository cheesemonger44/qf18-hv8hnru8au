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

## The shelled ground (src/front.js, shelling; src/debris.js)

- **Chalk:** on the two chalk maps (the farmland, which stands for the Somme, and the downs), the shelling
  has thrown up chalk through the brown, and chalk spoil lies round the crater lips. The chalk subsoil of the
  Somme and Artois, and the white spoil of the trenches and craters, are in every photograph of them.
- **Water** in about one shell hole in seven; the churned ground gives back little of the sky's sheen.
- **Litter round the camera:** clods and lumps of chalk, splintered timber from revetments and duckboards,
  old wooden stakes, scraps of iron. Within about 170 m of the camera (the small clods within 34 m), placed
  afresh as it moves; kept off the trench lines and the craters. What lay about is from the photographs; the
  proportions and sizes are the demonstration's.

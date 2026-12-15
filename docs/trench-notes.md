# The trenches, line by line, and the machine guns' fields of fire: notes, sources and assumptions

Work of 2 Dec 2026, after the user asked for the trenches to look "more individual" (front line against
support and second line; quality, contents, repairs, damage, equipment), and asked whether the German
machine-gun post could see over its own wire. What changed, what it rests on; what is ASSUMED is marked so.

## Sources

| Key | Source | What it gave |
|---|---|---|
| NIOTW | General Staff, *Notes for Infantry Officers on Trench Warfare* (1916), US reprint of Nov 1916 ([PDF](https://www.314th.org/numbered-documents/0582-notes-for-infantry-officers-on-trench-warfare.pdf), read by OCR; printed page numbers). See also docs/wire-and-ruin-notes.md. | **Machine guns:** "Emplacements for machine guns are constructed in the front line so that the whole front of the line can be swept with machine-gun fire, which for the maximum effect should be from a flank across the front covered" (p. 19); the ideal "in advance of and to a flank of the part of the line it is to cover" (p. 36); "flanking fire from well selected positions" (p. 58); wire sited so that every part of it is enfiladed from the fire trench (p. 32). **The lines:** support trenches "designed as traversed fire trenches", deep dugouts "in the support line behind the parados", not in the front trench (p. 30); deep dugouts with "two or more separate exits" (p. 34); the reserve line "more usually of dugouts" (p. 20). **Fittings:** one or two loopholes in each bay, steel loophole plates with a flap "probably the best form", a curtain of sacking on the firer's side, sited obliquely (pp. 29–30); periscopes, and "small pieces of mirror set up at an angle on the parados" (p. 30); the parapet's top irregular, the parados as high or higher (p. 29); filled sandbags kept behind the parados "for building up a gap formed by artillery fire" (p. 29); revetment: hurdles best, "sandbags do not stand the weather so well" (p. 28); sump pits at intervals to one side of the trench, revetted, covered with planks, pumped out over parapet or parados (p. 37); bombing pits, recesses about 5 ft square behind the front line (p. 27). |
| WEA | *Wire Entanglements, Addenda No. 1* (wartime; date not confirmed) ([PDF at archive.org](https://ia601309.us.archive.org/27/items/wire_entanglements/wire_entanglements.pdf)), from a search summary | *Flanquement*: entanglement and machine guns sited together "so that the front of the entanglement is swept by the fire from the machine guns", the most important consideration in siting wire; wire covered everywhere by fire, frontal or enfilade; wire not to parallel the fire trench. |
| NAM-WEAPONS | National Army Museum, "Weapons of the Western Front" ([page](https://www.nam.ac.uk/explore/weapons-western-front)) | Wire "designed to channel attacking infantry ... into machine-gun and artillery fields of fire". |
| WIKI-WIRE | Wikipedia, [Wire obstacle](https://en.wikipedia.org/wiki/Wire_obstacle) | Gaps in the wire made to act as a funnel, drawing attackers into the direct and enfilade fire of machine guns. Secondary, uncited there. |
| WIKI-SOMME | Wikipedia, [Battle of the Somme](https://en.wikipedia.org/wiki/Battle_of_the_Somme) | German dugouts deepened before the battle from 6–9 ft to 20–30 ft, about 50 yds apart, each for 25 men. |

Not found, so ASSUMED where used: how German trenches were revetted (boards and hurdles here); which side of
a German trench its dugout stairs opened from (the front, here); the gas alarm (a shell case on a frame);
the pitch and slope of the wire's saw-tooth; where the other German machine guns stood and how they were
built; the shares of bays blown in and repaired in each line.

## The machine gun and its wire (src/front.js GERMAN_MG, zGermanWire; src/targets.js)

The user found the view from the German machine-gun post blocked by its own wire, belts of 4-ft wire laid
straight along the front just in front of it. That is not how wire and machine guns were sited.

- **The German belts are laid in a saw-tooth**, not parallel to the trench (WEA): their line runs out from
  the trench by 1 in 8 on either side of each machine gun, to salients half-way between.
- **A lane is left right through both belts at each re-entrant**, opposite the gun, about 14 yds wide: the
  funnel an attack is drawn into (NAM-WEAPONS, WIKI-WIRE). The gun sweeps the lane, and obliquely the faces
  of the wire on either side (NIOTW p. 19; WEA).
- **A gun about every 280 yds** (ASSUMED): the concrete post at one re-entrant, sandbagged emplacements with
  timber and earth over them at the others (their make ASSUMED).
- From the concrete post's loophole you now look out down its lane across no man's land, the wire to either
  side.
- **Not done:** the guns are not modelled firing, or their arcs drawn; the British wire is still laid
  straight along the front.

## Each line its own (src/trenches.js CHAR, src/trenchlife.js)

| Line | Revetment | Parapet and parados | Bays blown in / repaired (ASSUMED shares) | In it |
|---|---|---|---|---|
| Our front line | sandbags in front, corrugated iron behind | full height, sandbagged face, parados as high as the parapet, tops irregular (NIOTW p. 29) | 12% / 30% | loophole plates with sacking curtains, periscopes, mirrors on the parados, ammunition and bombs on the fire step, rifles, a gas gong now and then, sump pits with plank covers (pumps on the wet map), filled sandbags stacked behind the parados |
| Our support line | hurdles both sides (NIOTW p. 28) | lower, earth faced | 7% / 12% | dugout entrances in the back wall, every other bay, a gas blanket rolled above (ASSUMED); a loophole in every other bay; stores; sump pits |
| Our reserve line | hurdles in front, earth behind | low, grassed over | 3% / 4% | dugout entrances in every bay |
| Their front line | boards (ASSUMED) | full height, sandbagged | 32% / 10%: much knocked about by our bombardment | deep-dugout entrances in pairs about every 50 yds (WIKI-SOMME), heavily timbered, the first steps showing, some blown in; steel loophole shields and periscopes (ASSUMED) |
| Their support line | boards and hurdles | lower, earth faced | 16% / 6% | deep-dugout entrances |
| Their second position | boards | earth faced | 3% / 2% | deep-dugout entrances |

- **A bay blown in:** the parapet knocked down to a third of its height, earth heaped in the trench nearly
  to the top, the revetment broken and hanging, sandbags scattered.
- **A bay repaired:** a course or two of new sandbags along the parapet, paler than the old, or laid across
  a gap.
- **On the wet map** water stands in the bottom of about two bays in five.
- What is in the trenches is built within about 400 m of the camera, in 150 m pieces.
- **Not done:** bombing pits, latrines, the supervision trench and its splinter-proof shelters; men in the
  trenches.

## The wire's draw distances (src/wire.js)

Raised at the user's request: barbed wire with its barbs out to about 50 m (was 25 m), lines on real pickets
out to 800 m (was 350 m), the haze beyond.

## Sandbags, one by one, and less blocky traverses (2 Dec 2026, later)

The user found the trenches "quite blocky" and the sandbags "a sandbag wallpaper effect".

- **Individual sandbags** within about 170 m of the camera (src/trenchlife.js): each a flattened pillow of
  hessian about 20 × 11 × 5 in. (ASSUMED), filled "only three-fourths full and well beaten" (NIOTW p. 28),
  its ends pinched; laid in courses, alternate courses half a bag along, each course set back a little and
  a little out of true; darker and lighter, the new ones of a repaired bay paler. On the inner face of the
  parapet above the ground, down the front wall of a sandbagged trench to the fire step, and on the faces
  of the traverses. Beyond that distance the textured faces stand for them. About 4,000 bags in each 150 m
  of trench near the camera, drawn as instances of one bag.
- **The traverses** are no longer boxes: their sides battered back as they rise, their tops rounded and
  uneven with the earth thrown up on them.


## Shell damage during the session (src/trenchdamage.js, src/craters.js; 11 Dec 2026)

The user asked for the trench lines to take damage, "probably only from HE shells if that's right?". It is:

| Key | Source | What it gave |
|---|---|---|
| WIKI-SHRAPNEL | Wikipedia, [Shrapnel shell](https://en.m.wikipedia.org/wiki/Shrapnel_shell) | Shrapnel "made no impression on trenches and other earthworks"; it was kept for infantry in the open. |
| WIKI-18PR | Wikipedia's 18-pounder article, [mirrored here](http://self.gutenberg.org/articles/18-pounder) | The 18-pr could attack lightly protected troops by destroying trench parapets, small houses and barricades. |
| GWF-SOMME | Great War Forum, [Artillery on the Somme](https://www.greatwarforum.org/topic/144084-artillery-on-the-somme/) | Trench destruction was given to the corps' heavy artillery; only the heavy howitzers could break into deep dugouts, and only if accurate. Forum post. |
| WIKI-106 | Wikipedia, [No. 106 fuze](https://en.wikipedia.org/wiki/No._106_fuze) | Before the instantaneous fuze (late 1916, in service 1917), British H.E. went into the ground before bursting. |

- **Only H.E. does it.** Shrapnel balls do nothing to earthworks (WIKI-SHRAPNEL). A gas shell's charge only
  opens the shell, so gas does no harm to the trench either (general knowledge; no source looked for). Air
  bursts do nothing. Each H.E. round of the field brigade and of the heavy batteries that bursts on the ground
  within 5 m (18-pr) to 6.5 m (6-in) of a trench's middle damages it (ASSUMED); the fire plan's count of trench hits (H.E. within 12 m, docs/fire-plan.md)
  is separate and unchanged.
- **What a hit does:**
  - The crater blows its own hole in the trench: the parapet, parados, traverses, the trench's walls and
    floor, what lies in it (stores, sandbags) and earlier debris are cut away inside the crater's hole, to
    the pixel, so the crater's bowl shows there.
  - Round the hole the parapet, parados and traverses are knocked down, to a sixth of their height or less
    within about half the reach, less further out (the reach: 1.5 m for the 18-pr, 2.2 m for the 4.5-in,
    2.4 m for the 60-pr, 3 m for the 6-in; ASSUMED).
  - Earth falls into the trench either side of the crater, nearly to the top; under the crater it fills
    the trench to just below the bowl. Chalk among it where the crater goes down into the chalk.
  - The revetment breaks and hangs into the trench (fire trenches). Sandbags are thrown out of a sandbagged
    parapet (2 + 3 × the burst size), and clods all round.
  - The crater's lip is cut where it would lie across a trench's open top (the nearest two trenches, for
    junctions), so the trench runs into the crater and is not bridged by it. This holds for every crater
    near a trench, including those made before.
- **Bigger shells do more**, by the burst size already used for the column and crater (18-pr 1, 4.5-in 1.45,
  60-pr 1.6, 6-in 2.0). How far the damage reaches for each is ASSUMED. The 18-pr's breach is small, as
  WIKI-18PR and GWF-SOMME suggest: trench destruction was the heavies' work.
- **What lasts:** the knocked-down earthworks and the crater's cut last for the session. The debris of
  the last 128 hits is kept; older debris goes, so a long barrage on one place thins its oldest heaps.
- **Not done:** dugouts crushed (GWF-SOMME: only heavy howitzers, and only with accuracy); trenches dug out
  and repaired again; the men's bodies left where the trench was blown in.

## Each bay faced as it came (src/trenches.js WALLS; 15 Dec 2026)

A line was revetted bay by bay with what came up the communication trench that week, so no two bays are
alike. Each bay now draws its front and back walls from a choice for its kind of line (sandbags, hurdles,
corrugated iron, planks, bare earth) and has duckboards or a trodden earth floor; the traverses between
keep the line's own facing (CHAR). Sources: NIOTW p. 28 (hurdles); the Musée de l'Armée's sheet on its model
of a French trench in the Aisne, 1915, which has fascines on the walls and logs underfoot and notes that
lattice walls and log floors were not the rule in French units, unlike the Germans
([PDF](https://www.musee-armee.fr/fileadmin/user_upload/Ressources_pedagogiques/2025/FicheObjet_MaquetteDeTrancheesVF.pdf)).
So the German lines are boarded and floored more, and the French lines at Verdun are more often bare
earth or wattle, with duckboards in four bays in ten. The proportions for each kind of line are
**ASSUMED**.

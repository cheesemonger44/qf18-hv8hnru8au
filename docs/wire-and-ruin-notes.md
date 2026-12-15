# The wire, and the ground between the guns and the front: notes, sources and assumptions

Work of 2 Dec 2026, after the user found the ground between the guns and the front line "pristine
farmland", the lateral road and its telegraph poles "too perfect", and the wire "blocks of squiggles".
What changed, what each part rests on; what is ASSUMED is marked so.

## Sources

| Key | Source | What it gave |
|---|---|---|
| NIOTW | General Staff, *Notes for Infantry Officers on Trench Warfare* (HMSO, 1916), US reprint "with revised diagrams from the British edition of November, 1916" (GPO, 1917) ([PDF at 314th.org](https://www.314th.org/numbered-documents/0582-notes-for-infantry-officers-on-trench-warfare.pdf); scanned, read by OCR here). Page numbers are the printed ones. | The best source found, a primary one. **Layout:** support trenches 70–100 yds behind the front line; "the reserve line may be from 400 to 600 yards in rear of the front line", "more usually of dugouts" improving natural cover (p. 20); communication trenches "made to the front system from points on roads which can be reached without too much exposure to view" (p. 21); signposts "should always be placed at the entrance to communication trenches" (p. 31). **Wire:** the near edge of the entanglement "about 20 yards from the trench", "at least 10 yards broad", "a height of 2 feet 6 inches is sufficient" (p. 32); sometimes a second belt, its outer edge "some 40 or 50 yards from the trench" (p. 32); iron posts "which screw into the ground" now issued (p. 32); knife-rests in two or three rows for a quick obstacle; wire balls thrown out (p. 32–33); the wire "must be inspected every night", a permanent wiring party in each company for its repair (p. 33); the brigade workshop making up knife-rests and signboards for communication trenches (p. 47); telephone lines crossing roads buried or carried high (p. 55). **Figures** (pp. 105–122): conventional signs; screw and angle-iron pickets, long posts 5 ft 10½ in, short pickets 2 ft 8 in (fig. 24); the double apron (fig. 25); trip, fence and apron, loose wire (fig. 26); rows of fences (fig. 27); low wire, French wire (figs. 28–29); gaps in entanglements, "knife rests or other obstacles handy for blocking gaps" (fig. 33); sunk wire (fig. 34); "gooseberries" (fig. 35); knife-rests: small 2 ft 6 in by 6 ft, large 10–15 ft (fig. 36); concertina, First Army pattern (fig. 38). |
| WYNNE | G. C. Wynne, *If Germany Attacks: The Battle in Depth in the West* (1940; repr. 1976), pp. 100–101, as given in Wikipedia, [Capture of Contalmaison](https://en.wikipedia.org/wiki/Capture_of_Contalmaison) (background, 1915) | German wire enlarged from one belt 5–10 yds wide to "two belts 30 yd (27 m) wide and about 15 yd (14 m) apart", double and triple thickness, 3–5 ft high (ordered January 1915). Secondary, through Wikipedia: check against Wynne. |
| ADAMS | Bernard Adams, *Nothing of Importance* (1917), p. 269, as quoted in Wikipedia, [Concertina wire](https://en.wikipedia.org/wiki/Concertina_wire) | Concertinas made in the line from ordinary barbed wire, round stakes, opening out into ten-yard lengths. |
| WIKI-WIRING | Wikipedia, [Wiring party](https://en.wikipedia.org/wiki/Wiring_party) and [Cheval de frise](https://en.wikipedia.org/wiki/Cheval_de_frise) | Wire put out and repaired at night; shrapnel cut it; knife-rests used to plug gaps (citing Boyd 1923 and a 2nd Middlesex diary). Leads only. |
| IWM-Q1086 | IWM photograph Q 1086, "the badly shelled main road to Bapaume through Pozières", 20 Sept 1916 ([on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_badly_shelled_main_road_to_Bapaume.jpg)) | A pre-war road near the line shelled to a track, broken trees. Catalogue description only seen. |
| WPB | "War photographers in the Great War", booklet ([PDF](https://rqs.freeola.com/media/other/4247/BOOKLET-NB-WARPHOTOGRAPHERSINTHEGREATWAR.pdf)) | Describes a photograph of a telegraph line near the Ancre after the battle, wires taut on one side and slack and collapsed on the other. Seen only in a search summary. |

Also, from the roads work (docs/roads-and-supply-notes.md): SHOE-2023 (crossroads shelled by both sides) and
AWM-E01889 (Hellfire Corner).

Not found, so ASSUMED where used: the shape of the fall-off of shelling behind the line; the diameter of a
concertina and a gooseberry; how often patrol lanes were left; how much of a belt was cut or patched at any
time; the names of the communication trenches; where the battalion headquarters and the forward dump stood.

## What changed

### The wire (src/wire.js; the belts in src/targets.js)

Built strand by strand on its pickets, no longer a texture.

- **Ours (NIOTW):** the front belt from about 20 to 30 yds out, 2 ft 6 in to 3 ft high: fences of long posts,
  staggered, five wires on each, crossed diagonals and a low trip wire between them, aprons down to short
  pickets on each side, some loose wire over the top. Iron screw pickets (about 60%) and wooden stakes.
  Here and there a second belt out to 45 yds. Lighter belts in front of the support and reserve lines.
- **Theirs (WYNNE):** two belts, each about 30 yds deep and 15 yds apart, 4 ft high, the nearer starting
  10 m out (ASSUMED): rows of iron pickets in a staggered grid, wires along each row at four heights and
  crossed three ways to the next, with loose wire thrown over: "double and triple thickness". A belt in
  front of the support line and the second position too.
- **The state of each belt**, stretch by stretch (about 25 yds each): intact; **cut** by shellfire, its
  pickets leaning, down or gone, wires slack on the ground or broken and curled, heaps of tangled wire; or
  **patched** at night: fresh grey wire among the rusty, a knife-rest dropped in, a concertina run out along
  the front, gooseberries thrown out. Theirs is cut more than ours (35% of the front belt against 22%:
  ASSUMED shares).
- **Patrol lanes** through our front belt every 200–300 yds (ASSUMED spacing), slanting so they cannot be
  seen straight through, with a knife-rest lying ready to close each (NIOTW fig. 33).
- **On the open front (Palestine)**, thin belts of two rows in front of the redoubts and the outposts.
- **How it is drawn:** within about 50 m each strand is a twisted wire with its barbs every 5 in (drawn about
  9 mm across, thicker than real, so that it can be seen at all: ASSUMED); out to 350 m it is drawn as fine
  lines on real pickets; beyond that, as the grey haze a belt is from far off. Each belt is built in 300 m
  chunks as the camera comes near (one mesh of pickets and one of lines each), its close-up wire in 30 m
  tiles, and dropped again as it leaves. At the front line it adds about 40 draw calls and 160,000 triangles.

### The ground between the guns and the front (src/front.js, src/main.js, src/landscape.js)

- **Shelled behind the line** (front.js, `shelledBehind`): heaviest by the front line, thinning to nothing
  about 1,000 yds back, short of the guns (ASSUMED shape). It sets how many craters, road holes and wrecked
  poles there are, and the wrecked zone of the ground (rank grass and weeds, the field pattern lost, broken
  hedges and trees) now reaches back to about 300 yds in front of the guns instead of stopping 570 yds
  behind the front line.
- **About 1,150 more old shell holes** behind our line, of every size and age, in clusters, some holding
  water; off the trenches, the roads and the battery positions. More small pockmarks painted in the ground,
  and patches of earth turned up and not yet grown over.

### The lateral road and its telegraph line (src/roads.js, src/landscape.js)

(Superseded on 7 Dec 2026: there is no longer a road close behind the front line. Each map has its own roads,
the communication trenches begin at trench heads a road or track reaches, and the civil telegraph line runs
along the main road, wrecked only in its forward stretch: docs/roads-and-supply-notes.md,
docs/battlefield-notes.md. Kept for the record.)

- **Shell holes through the road itself**, about one every 15 m on the lateral road (ASSUMED: a road the enemy
  knew and could see), fewer on the main road forward of the lane and on the old road: the road cut through
  to the crater beneath, spoil heaped round the lip, mud and earth spread over the surface in patches.
- **The telegraph line**: on the farmland about one pole in ten still standing, one in five leaning, two in
  five snapped with the top and its crossarm lying beside the stump, the rest splintered stumps (ASSUMED
  shares, worse the nearer the line). Wires
  sag only between poles still up; elsewhere they trail to the ground and lie in loops along the verge, or
  are gone.
- **The poplars** along it: most shattered, stripped trunks or stumps, a few still in leaf.

### The trenches and what is behind them (src/targets.js, src/front.js, src/forward.js)

- **Communication trenches run back to the lateral road** (NIOTW p. 21); before, they stopped 280 yds
  behind the front line, in the open. (Since 7 Dec 2026, to trench heads set for each map, by a road or at
  the end of a track: docs/battlefield-notes.md.)
- **A reserve line**, 500 yds behind the front line on the farmland (NIOTW p. 20: 400–600 yds); on the downs,
  where the lateral road is only 330 yds back, 270 yds (ASSUMED), short of the road. (Since 7 Dec 2026, with
  the lateral road gone, 460 yds on the downs, on the valley's far slope.)
- **A signboard at each communication trench's entrance** (NIOTW p. 31), named for a London street (ASSUMED).
- **A battalion headquarters**: dug-outs in a bank by the entrance nearest the main road (ASSUMED place).
- **A forward dump** by another entrance: coils of wire, bundles of screw pickets, knife-rests, boxes of
  small-arms ammunition, sandbags, duckboards, water tins (ASSUMED place and quantities).
- **Old trenches** of the earlier fighting between the support and reserve lines, given up when the line was
  straightened or dug forward: since 7 Dec 2026 built as real, grassed-over trenches (the first trenches of
  1914 on the farmland, French trenches of 1915 on the downs; docs/battlefield-notes.md) (ASSUMED).
- **A plough and a harrow** left in the fields (ASSUMED).
- **The downs' duckboard tracks are gone**: the communication trenches now reach the road themselves.

### Where roads and trenches meet, and trenches meet each other (2 Dec 2026, later)

The user found these crossings "need some work": the old road ran into the trenches and stopped short, the
communication trenches ended in a field short of the road, and where one trench crossed another the two
simply overlapped, parapet over trench.

- **The old road over our support and reserve lines is bridged**: the parapet and parados opened, their ends
  faced with sandbags, and a timber trench bridge carrying the road over: sills either side, three baulks
  across the trench, planks across them, a wheel guard along each side, the ends banked up. "Bridges will
  have to be made over our trenches at certain points to provide for the advance of the artillery" (NIOTW
  p. 67); this is the eve of an attack. The bridge's make is ASSUMED (after the plank roads, BEAN-1917).
- **The front lines on both sides cut the old road**: their parapets run on across it, a barricade
  ("barricading a road" with sandbags: NIOTW p. 28). No road holes within 10 m of a trench, or 12 m of a
  bridge; the old road, unused for two years, has far fewer holes than the lateral road.
- **Communication trenches join the fire trenches**: each runs straight for its last 6 m into a fire trench
  so as to meet it square, and opens into it, the fire trench's wall left out on its side (behind, for ours
  from the front line; through, at the support and reserve lines; in front, for theirs at their support
  line), the cut ends of the walls and fire step faced off, the parapet and parados opened with sandbag
  ends; no traverse where a trench joins (the bay runs straight on). Their floors are as deep as the fire
  trenches', so the two meet flush. Before, each communication trench was one zig-zag laid over the fire
  trenches it crossed.
- **At the road**, each communication trench runs to the road's edge, its mouth built up each side with
  sandbags in courses, timber steps down to the floor, its signboard beside it (steps ASSUMED).
- **Not done**: a junction is modelled as an opening in the fire trench's wall with flat ends; the fillet of
  earth where two sloping walls meet is not shaped, and a hairline gap can show at its corners close to.


## The wire redrawn (14 Dec 2026)

The user found the German wire "too black, thick and artificial", and disliked how it rendered in. What was
wrong: every strand beyond 50 m was a one-pixel line at 80% opacity in near-black, so a belt 30 yds deep, seen
edge-on, became a solid black stripe at any range; the strands shimmered as the camera moved; the far "haze"
was switched on and off whole 300 m chunks at a time at 800 m, and the close-up wire appeared over the lines
at 50 m, so belts popped in. The pickets were near-black too.

### Sources

| Key | Source | What it gave |
|---|---|---|
| MASEFIELD | John Masefield, *The Old Front Line* (Macmillan, 1917), pp. 87–88, as quoted in Wikipedia, [Barbed wire](https://en.wikipedia.org/wiki/Barbed_wire) (WWI section). Read second-hand; the book itself not read here. | The enemy wire "deep, thick, and securely staked with iron supports"; a "thick web, about four feet high and from thirty to forty feet across"; the supports "either crossed like the letter X, or upright, with loops to take the wire and shaped at one end like corkscrews"; the wire as thick as "two twisted rope yarns", "some sixteen barbs to the foot"; ours galvanised and grey, theirs "not being galvanized, rusted to a black color, and shows up black at a great distance". |
| WIKI-SCREW | Wikipedia, [Screw picket](https://en.wikipedia.org/wiki/Screw_picket) | Screw pickets introduced about 1915 in place of timber posts, screwed in silently, with eyes for the wire (secondary, uncited for the date). |

Also NIOTW and WYNNE (above). Not found: a German regulation of 1916 on the wire, or IWM photograph captions
(the IWM site refused automated reading).

### What changed (src/wire.js only)

- **Colour.** Theirs is now a dark rust brown-grey close to, ours zinc grey as before; pickets weathered timber
  and rusted iron, no longer near-black. Masefield's "black at a great distance" is kept as the belt seen as a
  mass far off (a darker band than the ground), not as the colour of each strand. That rust reads brown close to
  is ASSUMED (the colour of rusted iron), as are all the shades.
- **Fineness.** A strand is drawn at its true size where it is bigger than a pixel, and beyond that a pixel
  wide but only as dark as the share of the pixel it would cover (lifted a little to the power ¾, as the eye
  sees faint lines). Strand over strand, a belt builds up into a see-through brownish haze instead of a stripe,
  and nothing thin shimmers. Since a real belt held many more wires than are drawn ("double and triple
  thickness"), each line stands for more as the strands merge: 9 mm close to, up to 3 cm where a pixel is
  22 cm across (ASSUMED, matched by eye). Pickets are widened and faded the same way.
- **No popping.** Close-up wire (5 mm twisted strand with barbs) gives way to lines between 12 and 20 m, the
  two matched so the change cannot be seen; lines and pickets fade out between 560 and 790 m while the far band
  (now faint, 45% at most, rust brown) fades in between 260 and 620 m; chunks are built before they show. These
  distances are as the naked eye sees: through field glasses (the OPs' ×6) the wire stays wire six times as
  far, and chunks in view are built that much farther out. Chunks the camera lands among (within 250 m) are
  built at once.
- **Shape.** Theirs on round iron screw pickets and, one in four (ASSUMED share), pairs of stakes crossed like
  an X (MASEFIELD); six wires along each row (was four) and over twice as much loose wire thrown over ("double
  and triple thickness", WYNNE), in loops of every size; strands sag and kink irregularly, more where cut. Cut
  stretches are torn by one or two bursts each, 3 to 6 m across (ASSUMED), pickets gone or flat at the centre
  and leaning round it, so a shelled belt shows holes, not an even thinning.
- **Cost.** Lines and pickets are still one merged mesh each per 300 m chunk; the close-up wire is built only
  within 45 m (was 50 m plus) and casts no shadow (a 5 mm strand's shadow only flickered in the shadow map).

The wire-cutting score of the fire plan (src/fireplan.js) is unchanged: the wire's cut state is drawn, not
changed by fire.

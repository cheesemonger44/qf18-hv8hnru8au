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
- **How it is drawn:** within about 25 m each strand is a twisted wire with its barbs every 5 in (drawn about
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
  behind the front line, in the open.
- **A reserve line**, 500 yds behind the front line on the farmland (NIOTW p. 20: 400–600 yds); on the downs,
  where the lateral road is only 330 yds back, 270 yds (ASSUMED), short of the road.
- **A signboard at each communication trench's entrance** (NIOTW p. 31), named for a London street (ASSUMED).
- **A battalion headquarters**: dug-outs in a bank by the entrance nearest the main road (ASSUMED place).
- **A forward dump** by another entrance: coils of wire, bundles of screw pickets, knife-rests, boxes of
  small-arms ammunition, sandbags, duckboards, water tins (ASSUMED place and quantities).
- **Old trenches** of the earlier fighting between the support and reserve lines, filled in and grown over
  (ASSUMED).
- **A plough and a harrow** left in the fields (ASSUMED).
- **The downs' duckboard tracks are gone**: the communication trenches now reach the road themselves.

# Roads and the supply of ammunition: notes, sources and assumptions

Work of 1 Dec 2026: the British roads behind the line (src/roads.js) and the supply tour, a shell's journey
from the light railway's yard to the gun. What each part rests on; what is ASSUMED is marked so.

## Sources

Those that were informative, with what each gave. Quotes are short; page numbers are the journal's.

| Key | Source | What it gave |
|---|---|---|
| SHOE-2023 | Bradley Shoebottom, "Vital Links: Roads and Light Railways in the Military Operations of the Canadian Corps during the First World War", *Scientia Canadensis* 45:1 (2023), pp. 91–110, doi 10.7202/1111980ar ([PDF](https://erudit.org/en/revue/scientia/2023/v45/n1/1111980ar.pdf)) | The best single source found. Lorries hauled ammunition from the corps and divisional parks to the horse transport of the Divisional Ammunition Column (p. 95); lorries kept back from the front, "not permitted to come any closer than two miles" (p. 96); culverts, ditches, fencing, vehicle parks and hard standings as parts of a road (p. 96); road signs, with a Canadian Corps circular on them (p. 96 and n. 21); roads patched with "rough quarry rubble or gravel", chalk as a substitute (p. 98); plank roads a third of the lorry loads of a stone road and twice as fast to build (p. 98); dust from lorries on dry roads in summer, and speed limits (p. 97); light railways following the contours, behind a sight line from enemy observation (pp. 100–1); crossroads shelled by both sides, loads dumped at the roadside under fire (section "Enemy"); drivers told not to stop in intersections, to pull over to the right (p. 96). |
| IWM-TS | Imperial War Museums, "Transport and supply during the First World War" ([page](https://www.iwm.org.uk/history/transport-and-supply-during-the-first-world-war)) | The chain: standard-gauge trains to railheads, lorries to forward refilling points, light railways (60 cm) for part of the gap, dumps at road-heads where horse and mule transport collected, the last stage often by hand at night; supply forward "largely at night"; the Somme roads broken up by rain and solid-tyred lorries in 1916; a 40 hp Simplex petrol tractor on the light railway at Brielen, Aug 1917. |
| UOL-9 | "The road to victory: transportation in the British Expeditionary Force, 1917–18", ch. 9 of *Civilian Specialists at War* (University of London Press) ([chapter](https://read.uolpress.co.uk/read/civilian-specialists-at-war/section/16b0f98f-2a45-42cb-87fe-e20f69dcedc0)) | Labour Corps "always repairing shell holes in the roads" (X Corps, Sept 1917); tracks kept up by filling shell holes with rubble from ruined farms (RE history); roads "planned for the service of the batteries and ammunition dumps"; light railways "right up to the heavy batteries" before Messines; RFA mules hauling light railway trains at Arras, April 1917; 60 cm gauge. |
| BEAN-1917 | C. E. W. Bean, diaries, AWM38 3DRL 606/249/1, 1917–32 (AWM RCDIG1066610). Part 3 ([transcription](https://transcribe.awm.gov.au/transcription/item/rcdig1066610-1)), typed p. 3, under "Sept 20. 1917"; Part 5 ([transcription](https://transcribe.awm.gov.au/transcription/item/rcdig1066610-3)), scan page 49, "Work of Pioneers at Ypres 1917" | Plank roads at Ypres. Part 3: planks "10 ft x 9 to 12 in x 2 to 2½ in", laid on five longitudinal sleepers about 2 ft apart, with an edging of 6-in half-round pine. Part 5: planks 10 ft by 12 in by 1½–2 in, five to the yard, half-round lengths along each edge "to hold vehicles on". Also planks brought up by lorry and unloaded at the roadside (Part 3). (Transcriptions awaiting approval at the AWM.) |
| AWM-E01889 | AWM photograph E01889, Hellfire Corner on the Menin Road, 27 Sept 1917 ([record](https://www.awm.gov.au/collection/E01889)) | Hessian screening at a road junction in enemy view, the road shelled continually and used by night. |
| FAJ-1917 | *The Field Artillery Journal* VII:2 (Apr–Jun 1917) ([PDF](https://tradocfcoeccafcoepfwprod.blob.core.usgovcloudapi.net/fires-bulletin-archive/1917/APR_JUN_1917/APR_JUN_1917_FULL_EDITION.pdf)) | Batteries given away by air photographs of paths converging on them; approach routes laid so there is no convergence at the battery; muzzle blast marking the ground. |
| GWF-DAC | Great War Forum, "Division Ammunition Column 1916–1918" ([thread](https://www.greatwarforum.org/topic/156438-division-ammunition-column-1916-1918/)) | Secondary: the Brigade Ammunition Columns abolished in 1916, the DAC carrying to a refilling point where the batteries' own wagons collected. Agrees with SHOE-2023 and IWM-TS. |
| 1914-1918-MURRAY | *1914-1918-online*, "Murray, Archibald James, Sir" ([article](https://encyclopedia.1914-1918-online.net/article/murray-archibald-james-sir/?format=pdf)) | Wire-netting roads for infantry in southern Palestine under Murray, 1917. |
| BRIT-1922 | *Encyclopædia Britannica* (1922), "Camouflage" ([Wikisource](https://en.wikisource.org/wiki/1922_Encyclop%C3%A6dia_Britannica/Camouflage)) | Road screens to hide traffic "from direct view", a screen between the road and the enemy; "restricted to a few favourable places", long stretches impractical (weather, shelling). Seen in a search summary, page not read in full. |
| SI-SCREENS | Smithsonian National Museum of American History, "Road Screens of Slashed Burlap", Signal Corps photograph c. 1917–18 ([record](https://americanhistory.si.edu/collections/object/nmah_1452051)) | Screens standing on both sides of a dirt road. American, and a little late, but the same practice. Catalogue summary only. |
| AWM-C155056 | AWM, notice board, Ypres – Hooge ([record](https://www.awm.gov.au/collection/C155056)) | A direction board: two planks, black paint, a place name on each with an arrow pointing its way. Also AWM C117826, a British board naming a corner ("Idiot Corner"), and C117756, an improvised sign at Pozières. |


Looked at and not informative for this work (kept so as not to repeat the search): HistoryNet "Narrow Path
to Victory" (railway screens, unattributed); the IWM collections search for "road screen" (no hit); the
WFA article on crossing the devastated zone, 1917 (only excerpts seen).

The State Library of NSW transcript of another diary with beech slabs 3 in thick could not be opened (403), so is not used.

Not yet found, so ASSUMED where used: the wording of any warning board on a road in enemy view; the height
and spacing of road screens; widths of forward roads; whether the wire-netting roads were laid as far
east as the Beersheba front.

## What is built, and on what

### The road network (src/roadplan.js)

Where each road runs is the demonstration's (ASSUMED); the kinds of road are those the sources describe.

Since 7 Dec 2026 each map has its own roads (MAP.net, src/maps.js), and **no road runs along close behind the
front line**: the user did not like the lateral road a few hundred yards behind it, the same on every map.
The communication trenches begin where a road or a track can reach them "without too much exposure to view"
(NIOTW p. 21), at trench heads set for each map (MAP.heads), not along one road. See also
docs/battlefield-notes.md.

- **The country's own roads**, used by the army: a main road up from the rear to a **road-head**, where
  wheeled traffic stops and the old road to the village goes on, unused, across the lines; a lane behind
  the batteries; a road further back. By map:
  - **Farmland**: the main road comes up diagonally from the left rear to a road-head about 1,000 yds behind
    the front line, poplars along it and the civil telegraph line beside it; the lane behind the guns
    slants across it; a second road goes forward on the right.
  - **Downs**: the main road comes up the valley behind the brigade to a road-head behind the crest, where
    a **sunken road** runs off along the back of the crest (docs/battlefield-notes.md); the lane slants the
    other way.
  - **Dry hills**: tracks only, the main one coming up on the right to the brow; tracks down the dry gullies
    (wadis) to the outposts; the old track to the village lost on the stony ridge short of the brow. No
    railway: camels instead (docs/battlefield-notes.md).
- The rear (the dump, the wagon lines, the camp, the yard, the dressing station) stands in different places
  on each map, beside its own roads.
- **What the army added**: made roads to the light railway's yard (where the lorries unload), the camp, the
  dressing station and the dump; an earth track from the dump to the lane; the wagons' track from the wagon
  lines; and each battery's own track.
- **Each battery's track runs back only to the lane** (the heavies' to the rear road), so the traffic is on
  a road the enemy already knows and the tracks do not converge on the guns (FAJ-1917). Before this the
  tracks were painted on the ground and ran 520 m straight back from each position.
- Lorries reach the yard about 3 miles behind the front line and no further forward (SHOE-2023, p. 96).

### The roads themselves (src/roads.js)

Solid, not painted: each a cambered carriageway with its own cross-section, on the ground.

- **Main road**: a paved crown of setts 3.2 m wide, earth shoulders, a ditch and a low bank either side.
  Many main roads in the north of France had a paved crown; the widths are ASSUMED. Roads needed "sand and
  cobblestone" (SHOE-2023, p. 98).
- **Lateral road and lanes**: broken stone, two wheel ruts worn in, ditched. Widths ASSUMED.
- **Made roads**: rubble and gravel, and on the chalk downs chalk, as gravel ran short (SHOE-2023, p. 98).
- **Tracks**: two ruts with the grass worn off between them. Those worn to the trench heads are marked for
  the night with white-topped posts, on the dry hills small cairns (docs/battlefield-notes.md).
- **Where roads cross**, the lesser goes under the greater's surface, and the greater's ditch is filled
  where the lesser crosses it (as a culvert would carry it; SHOE-2023 names culverts as part of a road).
- **Heaps of road metal** beside the metalled roads about every 120 m, for the repairs that never stopped
  (UOL-9). The spacing is ASSUMED.
- **The shelled road-head**, which the enemy knows: holes in the road filled with rubble, craters on the
  verges, a wrecked G.S. wagon in the ditch (SHOE-2023: crossroads shelled by both sides; drivers dumping
  loads at the roadside under fire). (Until 7 Dec 2026, the crossroads of the main road and the lateral road.)
- **Screens of hessian on poles**, 3 m high, where a road the traffic uses can be seen by the enemy:
  - the main road forward of the lane, both sides (SI-SCREENS; AWM-E01889, BRIT-1922);
  - on the farmland, the road on the right forward of the lane;
  - the lane where a battery's track turns off it, on the enemy's side.
  - "Seen" means a line of sight clear of the ground from an observer 6 m up along the enemy's support
    line, or in the village church tower, to a point 2.5 m above the road (a loaded wagon), within
    2,200 m. Observer heights and the range are ASSUMED, as are the screens' height and the torn bays.
- **Direction boards** at the main road's turnings, black on pale planks with an arrow (AWM-C155056). The
  wording (LIGHT RLY, CAMP, WAGON LINES, A.D.S., DUMP) is ASSUMED.
- **The old road to the village** is cut where each trench crosses it and lost in no man's land.
- **By map**:
  - **Farmland, July 1916**: dusty metalled roads, a paved main road.
  - **Downs, April 1917**: muddy roads and chalk made roads. The main road's last 550 m to the crossroads
    is a **plank road** over the broken old road: planks 10 ft long, 9–12 in wide, 2–2½ in thick, laid
    close across five sleepers, with half-round edging along each side (BEAN-1917), some missing or
    sprung, many muddy, and water standing in the holes beside them. Plank roads were built at Vimy in
    April 1917 (SHOE-2023); which stretch is planked here is ASSUMED. (The duckboard tracks from the lateral road to the
    communication trenches were removed on 2 Dec 2026, and the lateral road itself on 7 Dec.)
  - **Dry hills, Palestine 1917**: made tracks of beaten earth with the stones thrown to the sides; no
    ditches, metalling or plank roads. Wire-netting roads (1914-1918-MURRAY) were laid on sand; this ground
    is stony, so none is shown.
- The roads are merged in 500 m tiles by material, so what is off the screen is not drawn. In the
  brigade view they add about 100,000 triangles.

### The supply tour (src/supply.js)

*A shell's journey*, six steps, from the start menu or the Your gun panel. The camera follows the way a
shell came to the gun, and an amber line on the ground grows stage by stage to show it. Nothing on the
roads moves: the user asked to leave moving men and horses for later.

1. **From the railhead**: by ship, train and Army Service Corps lorry (IWM-TS), up the main road to the light
   railway's yard, the lorries no closer than two miles or so to the front (SHOE-2023, p. 96).
2. **By light railway**: 60 cm, petrol tractors or mules (IWM-TS, UOL-9), kept out of the enemy's sight
   (SHOE-2023, pp. 100–1); built up fast from the end of 1916 (IWM-TS), so on the 1916 map more went by road.

   In Palestine steps 1 and 2 are the camel lines of the Egyptian Camel Transport Corps and the camel convoy
   up the main track, with the water point and the fanatis (docs/battlefield-notes.md: ECTC, BLUETT).
3. **The dump**: the refilling point where the divisional ammunition column and the batteries' own wagons
   filled up; the brigade ammunition columns abolished in 1916 (SHOE-2023, p. 95; GWF-DAC).
4. **Up by night**: forward of the dump in the enemy's view; ammunition up "largely at night" (IWM-TS); the
   screens. Shown in the evening light, the sun 3° up, so that the roads can still be seen.
5. **The battery's track** and the store beside it, about 30 yds behind the guns (docs/ground-notes.md).
6. **To the gun**: carried up by hand at night; the gun fires.


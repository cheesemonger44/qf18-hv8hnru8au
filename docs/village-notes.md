# The village: notes, sources and assumptions

Work of 7–8 Dec 2026. The user asked for the village on the maps to look more war-torn, realistic, and lived
in and in use, and to fit into its landscape as if it belonged there. The guiding principles: realistic,
educational, beautiful. What changed, what it rests on; what is ASSUMED is marked so.

The code is src/village.js (the houses, the church, the street and everything in and round the village) and
the village's ground in src/landscape.js (`villageGround`, and the trees round the village).

## Sources

| Key | Source | What it gave |
|---|---|---|
| MICHELIN | *The Somme, Volume 1: The First Battle of the Somme (1916–1917)*, Michelin Illustrated Guides to the Battlefields (1919) ([Project Gutenberg #49122](https://www.gutenberg.org/ebooks/49122)) | Only the first part of the text (about the first 40,000 characters) was read word for word. **The villages:** "surrounded with orchards"; "low, red-tiled houses" grouped round the church. **The roads:** "bordered with fine elms". **What the war did to them:** the villages behind the German front "bristled with defence-works and machine-guns"; the defenders took refuge in "cellars and ruins"; by the end nearly all were razed to "vast heaps of débris". The rest of the guide was seen only as a summary (cellars joined up and fortified at Thiepval, dressing stations in cellars at Contalmaison, and so on), not checked. |
| CAUE80 | CAUE de la Somme, *La maison paysanne* (guide), via Maisons Paysannes de Picardie ([PDF](https://picardie.maisons-paysannes.org/wp-content/uploads/sites/19/2013/12/117_CAUE80-guide-maison-paysanne.pdf)), seen only through a search summary | The Picardy farmhouse: a timber frame filled with **torchis** (clay, straw and sand), earth plasters, and a **thatched** roof, the building low and long. Brick spread through the 19th century as it grew cheaper; the authorities discouraged torchis and thatch because they burned. The PDF has no text layer the fetch could read. |
| PANNES | Maisons Paysannes du Loiret, *Toitures n° 2: les pannes picardes et flamandes* ([PDF](https://www.maisons-paysannes-loiret.org/attachments/article/39/Toitures%20N%C2%B0%202%20Les%20pannes%20picardes%20et%20flamandes.pdf)), seen only through a search summary | The Picardy pantile (*panne*); the wall's foot (*soubassement*) protected with **tar**; the steep roofs first thatched. Other inventories give brick or sandstone plinths instead, so both are drawn. |
| DREAL-COURTILS | DREAL Hauts-de-France, *Fiche 10: villages bosquets* ([PDF](https://www.hauts-de-france.developpement-durable.gouv.fr/IMG/pdf/fiche_10_villages_bosquets.pdf)), citing the *Atlas des paysages de la Somme*, t. 1, pp. 108–109; seen only through a search summary | The **village-courtil** or **village-bosquet** of the Somme plateaux: the village sits in a ring of trees and small closes, a *courtil* being a little garden "closed by hedges, not walls" (after F. de Dainville). The ring of trees makes the change from the village to the open plateau. |
| GOUY | Inventaire du patrimoine, Hauts-de-France, *Le village de Gouy-les-Groseillers* ([PDF](https://inventaire.hautsdefrance.fr/dossier/pdf/5d078642-47b0-4096-9699-8c21858e6b85/le-village-de-gouy-les-groseillers.pdf)), seen only through a search summary | A street village (*village-rue*) of the Picardy plateau, with its **ponds at the ends of the main street**. Other villages in the inventory have a pond near the church. |
| CAMOUFLAGE-1918 | *Camouflage for Troops of the Line* (British manual, 1918) ([archive.org](https://archive.org/download/MManuals/WwiCamouflageForTroopsOfTheLine1918_text.pdf)), seen only through a search summary: the scan has no text layer | Roads running towards the front are best screened by **vertical screens hung across the road**, between trees, houses or poles; canvas and jute screens wear out in the weather much faster than wire garnished with brushwood. A German study of camouflage (Nübel, *First World War Studies*, 2015, also seen only through a summary) gives the Germans' own screens, "masks" against observation from roads leading towards the enemy, as everyday practice from 1916. |

See also docs/ground-notes.md (the hedged closes round the villages, the open fields beyond them) and
docs/wire-and-ruin-notes.md (the ruins behind our line).

## The houses (src/village.js)

- **Walls:** brick, or **torchis** on a timber frame, plastered and limewashed (CAUE80), the limewash
  streaked by rain, stained, and in places fallen off to show the clay and the frame beneath. Some houses
  are washed ochre instead of white (ASSUMED one in seven). The foot of each wall is **tarred black** or
  laid in brick against the damp (PANNES).
- **Roofs:** red pantiles (MICHELIN, PANNES) or slate; about a third of the barns on the back lane are
  still **thatched** (CAUE80, PANNES; the share ASSUMED), with deep, rounded eaves and a ridge roll.
- **Gardens:** walls with gateways run between the houses along the street; behind the houses the closes
  have run to rank grass and nettles since the people left (DREAL-COURTILS; their state ASSUMED).

## The shelling (src/village.js)

The village is about a mile behind the German front, so it has been shelled for two years (MICHELIN, for
what became of such villages). How much damage there is, house by house, is ASSUMED: about 15% of the
houses whole, 40% with their roofs holed to the rafters or the tiles shaken off in patches, 30% broken down
to walls, and 15% heaps of rubble.

- **Broken walls** stand to uneven heights over a heap of rubble that spills out front and back into the
  street and the yards. Their broken tops wander, stepped and lumpy, with here and there a deeper bite out of
  them; a corner or a whole gable is left standing, sometimes with its chimney.
- **Timber-framed houses** lose their clay first: the posts, sill, rail and brace stand with the torchis
  knocked out of them and only low clay left between (from how torchis is built: CAUE80).
- **Burnt houses:** every thatched house that has been knocked down has burnt, and about one in five of the
  others (ASSUMED). Their walls are blackened and their timbers charred.
- **The debris:** joists sag across the ruins, rafters lean, broken tiles and lumps of wall lie in the street
  and the yards, and brick dust is spread over the ground near the street.
- **The church** keeps its tower, broken off ragged at the top with its rubble at its foot. The nave roof is
  holed and stripped in patches and a breach has been blown in its wall. The churchyard wall is broken into
  pieces, with about two dozen graves of the parish behind it.
- **Old shell holes:** 34 old craters, grassed or half grassed, lie in the closes and gardens round the
  village, none in the street (filled in to keep the traffic moving) or under the houses (ASSUMED). The
  craters of your own rounds are added as they fall, and houses are knocked down a stage at a time by
  heavy shell, as before.

## Lived in and in use (src/village.js)

The enemy's troops are billeted in the village and work from it. No one is shown (the scope of the
demonstration: see the project's scope notes), only what they have left. What follows comes from what the
sources say of fortified and occupied villages in general (MICHELIN: the cellars as shelters, the
defence-works); its details, how much of it there is and where it stands are ASSUMED.

- **Billets:** about 60% of the houses still roofed, and about 30% of the broken-walled ones, are lived in.
  In them, windows are **boarded up** or hung with **sacking**, the cellar windows **sandbagged**, holes in
  the roofs patched with **tarpaulins** lashed down over the rafters, **firewood** stacked by the doors, and
  **stovepipes** out through walls and windows. In wet country the stovepipes smoke at dawn and dusk with the
  other stoves of the line (src/stoves.js); in the dry country there are no stoves.
- **Cellars** are made into shelters from the shells: steps cut down beside the house, walled with
  sandbags and roofed with timber and corrugated iron.
- **The local commandant's office:** the house on the street nearest the church, kept roofed, has a board
  over its door, *Ortskommandantur* (the German term for it).
- **The street** is a working road: a cobbled or flinty crown, its shoulders cut by ruts and trodden to mud
  (on the downs, to chalky mud). In the dry country it is dust.
- **Wagons and carts:** three army wagons, some with their tilts, and four of the farms' own two-wheeled
  carts, tipped up on their shafts in the yards and by the street.
- **Road screens:** in wet country, four screens of slashed hessian on poles are hung across the track
  where it runs from the village towards the front, 65 to 280 m out, in our observers' view
  (CAMOUFLAGE-1918; where and how many ASSUMED).
- **The engineers' park** at the end of the village: stacks of timber, coils of wire, bundles of pickets,
  corrugated iron, rolls of netting and filled sandbags, on ground trodden to mud, with a track worn out to
  it from the street (contents ASSUMED).
- **The cemetery** beyond the last houses: rows of wooden crosses on low mounds, the oldest rows grassing
  over and the last one raw clay and not yet full, a larger cross, and a fence of posts and rails (its make
  and size ASSUMED). Not in the dry country.

## Fitting the village into its country (src/village.js, src/landscape.js)

- **The pond** at one end of the street (GOUY), murky and scummed, with a bank of poached mud
  that falls away to the ground. On a slope the bank is built up on the low side. Not in the dry country.
- **The calvary** where the street leaves the village at the other end: an iron cross on a stepped stone
  base (ASSUMED).
- **The well** on the square: a brick drum with its windlass under a little roof (in the dry country, a
  stone well-head and a trough).
- **A direction post** at the crossroads, its boards pointing along the street and down the track.
- **The ground:** the yards and the ground along the house fronts are trodden bare (pale with chalk on the
  downs, dusty in the dry country), with paths worn between them. The closes behind are rank grass and
  dark beds of nettles. None of the trodden ground gives back the sky's sheen.
- **The trees:** the village stands in its ring of tall trees, elms by the street's ends (MICHELIN's "fine
  elms" on the roads) and tall trees standing over the closes behind the houses, so that from far off the
  village is a dark clump on the open plateau with its church tower among the trees (DREAL-COURTILS). About
  a third of the tall trees, and a fifth of the orchard trees, are dead snags, stripped by the shelling
  (ASSUMED). Not in the dry country, which keeps its own gardens, palms and cypresses.

## Each map

- **The farmland:** all of the above.
- **The downs:** the same village on chalk: the street and trodden ground pale with it, and the pond's bank
  chalky mud.
- **Palestine (the dry hills):** flat-roofed, limewashed or mud-plastered houses round the mosque, sandbagged
  in use; no thatch, stoves, road screens, cemetery, calvary or pond. The billets' sandbags are a dusty
  khaki. How the Ottoman army used such villages behind its line was not researched here.

## Not done

- **German military cemeteries** as they were laid out in 1916, and the crosses' make: not researched; the
  cemetery is a sketch.
- **Fortification of the village itself**: loopholed walls, barricades across the street, machine-gun posts
  in the ruins (MICHELIN says the villages "bristled" with them). The village here is a billet area well
  behind the line, so none is drawn.
- **The church's windows** are plain dark openings, not pointed tracery with its glass blown out.
- **Rebuilding on a hit** takes about 50–70 ms when a house is knocked down (measured on the dry hills
  map), a brief hitch at most once every quarter of a second while the village is shelled.
- **The sources** were mostly seen through search summaries, because the PDFs had no text layer the tools
  could read. Their texts, and the rest of MICHELIN, are worth reading in full.

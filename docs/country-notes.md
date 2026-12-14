# The country, the season and the wire's colour: notes, sources and assumptions

Work of 3–6 Dec 2026. The user asked for a new name for the demonstration, whether the barbed wire would
really be so rusty (and if so, to make it look better), for the countryside to look less basic, and for the
rest of the demonstration to be made more like the places where it already looks best. The guiding
principles: realistic, educational, beautiful. What changed, what it rests on; what is ASSUMED is marked so.

## Sources

| Key | Source | What it gave |
|---|---|---|
| MASEFIELD | John Masefield, *The Old Front Line* (1917), the Somme front as he walked it early in 1917 ([Project Gutenberg #20616](https://www.gutenberg.org/cache/epub/20616/pg20616.txt)) | **The wire:** ours "generally galvanized" and "grey after months of exposure"; the enemy's "not being galvanized, rusted to a black colour, and shows up black at a great distance". The German wire "very thick", with many barbs to the foot. **The chalk:** the enemy parapet "whitish from the chalk"; our communication trenches "like long white mole-runs". The German wire "about four feet high and from thirty to forty feet across", with "some sixteen barbs to the foot". **The country:** "chalk hill and downland", corn-land, with "steep, regular banks or terraces" (*remblais*, lynchets) almost everywhere, and roads sunken between two such banks. The best single source here; read in full. |
| LINFOOT | Arthur Linfoot, 58th Field Ambulance, diary for 7 July 1916, near Albert (a 1976 typescript of the diary) ([page](https://www.arthurlinfoot.org.uk/about/1976-transcription/battle-of-the-somme/page-2/)) | "The yellow corn fields and the red of poppy patches" a week after 1 July: the corn standing and turning, the harvest not yet in. |
| RICHARDS | Diary of a member of the 1st Field Ambulance, A.I.F., late July 1916 (Australian War Memorial transcription, [RCDIG0001488](https://transcribe.awm.gov.au/transcription/item/rcdig0001488-17)) | The crops "ripening now"; "rich scarlet poppies" and cornflowers of a "royal blue" in the corn. |
| BUCHAN | John Buchan, *The Battle of the Somme* (1916–17), seen only through a search summary | The Somme uplands as open, rolling, hedgeless corn country. A lead, not checked against the text. |

See also docs/ground-notes.md (the open fields in strips, the hedged closes round the villages) and
docs/wire-and-ruin-notes.md (how the wire was built, and the ground behind our line).

## The name

**The Field Battery** (index.html, README; until December 2026 *Gun Line*): what the demonstration is
about, how a field battery worked, now for more than one army. A period term in both: the British *field
battery* (as against the heavy and siege batteries), the French *batterie de campagne*. The old name, "the
gun line", is the row of batteries in action, as against the wagon lines behind it.

## Would the wire be so rusty? (src/wire.js, src/targets.js)

Half right. MASEFIELD is plain about it: **ours was galvanised and stayed grey; theirs was not, and rusted
black** (not the orange-brown of a rusty nail: wire that has rusted through in the weather goes a dark
blackish brown, which at any distance reads as black). Before, every belt was drawn in one dark rust brown.

- **Our wire** is now a dull zinc grey, fresh wire a little brighter. **Theirs** is near black, fresh wire
  a dark iron grey. The thin belts of Palestine a dark brown (ASSUMED).
- Each strand is a shade lighter or darker than the next, so a belt reads as wire, not a block.
- **The haze** a belt becomes far off takes the same finish: ours a pale grey veil, theirs a black smudge,
  which is what MASEFIELD says it looked like ("shows up black at a great distance").
- **Their barbs** are drawn closer together than ours: a four-pointed barb about every 2½ in., about 19
  points to the foot, for MASEFIELD's "some sixteen barbs to the foot" (taking his barbs as points:
  ASSUMED); ours every 5 in. (ASSUMED).
- The wire target's note in the Target box now says why it shows up so dark.
- (Fixed in passing: one thin belt in Palestine had no height, which made the haze's geometry NaN.)
- (Fixed 7 Dec 2026: at night our wire gleamed pale grey across the dark ground. Between about 50 and 800 m
  the strands are drawn as lines, which three.js draws unlit, in their daylight colour whatever the light.
  Those lines, and the scenery's other lines (telegraph and telephone wires, balloon cables), are now scaled
  with the light on the ground: unchanged on a fair day, about half under overcast, a tenth by moonlight.
  src/sky.js, dimmed.)

## Where the demonstration looked best, and making the rest like it

Looking round all three maps, it looked best close to the guns on a fair summer day: in the round, lit by a
low sun, with leafy trees, long grass moving in the wind and a blue sky. It looked worst where things were
flat or blocky: the fields a painted texture under the camera, the far trees and hedges faceted balls, the
farm a set of boxes, the sky bleached nearly white, the distance lost in haze. So:

### The sky and the haze (src/environment.js, src/sky.js)

- **A blue sky.** The tone mapping bleached a bright sky to near white. The sky shader now deepens the
  colour before it, so a clear day is blue overhead, paler towards the horizon, and greyer under cloud.
- **White clouds.** Fair-weather cloud is now brighter than the blue round it, white in the sun with grey
  undersides; an overcast stays a grey lid.
- **Clearer distance.** The haze is a quarter to a third thinner on clear, fair and overcast days, so the
  far country shows. (Mist, rain and snow were left as they were then; redone on 7 Dec 2026, below.)

### The fields in their season (src/landscape.js, fieldColour)

Every strip was stubble and grass whatever the season. Now each map has its season:

- **The farmland in midsummer (1 July):** the corn standing and ripening (LINFOOT, RICHARDS), each strip its
  own crop: **wheat** turning from green to gold, **barley** riper and paler, **oats** still a grey, bluish
  green; each strip at its own stage. Patches laid flat by rain or wind, paler. Gusts running over the corn
  as they do over the grass, the ears bowing and showing their paler side, moved by the same wind.
  **Poppies and cornflowers** in the corn, thickest along the edges and in patches, which from far off show
  as a flush of red (LINFOOT, RICHARDS). **Beet and mangolds** in rows. Some plough bare, being worked.
- **The downs in early April:** the winter corn a few inches up in its drills, a fresh green with the earth
  between; last year's stubble bleached grey, waiting for the plough; **the plough on the chalk pale**, a
  grey-brown with lumps of chalk and flints turned up (MASEFIELD). No poppies: dandelions on the fallow, a
  few daisies in the meadows.
- **Palestine** keeps its dry fields as before.
- Crop shares (of the corn strips about 58% wheat, 20% barley, 22% oats), the share of beet and plough, how
  ripe each crop is on the day, and the flowers' density are ASSUMED.

### The corn in three dimensions (src/corn.js, new)

Within about 65 m of the camera the summer corn stands up in the round, so you can walk the camera through
it as through the grass by the guns:

- Clumps of two crossed cards, each a dozen stalks with their ears and leaves drawn into a texture made in
  code: wheat with its square ears, barley nodding with long awns, oats in loose sprays, and a tile with
  poppies and cornflowers among the stalks.
- The same crop and ripeness as the ground shader paints for that strip, so the near corn and the far
  field match; thinner and shorter at the edges of a strip and along the headlands; none on roads, in the
  works, in shell holes or on the gun positions; flattened where the ground is wrecked.
- Heights (ASSUMED, for the old long-strawed varieties): wheat 1.05–1.3 m, barley 0.82–1.0 m, oats
  0.95–1.18 m.
- It sways in the wind in step with the gusts painted on the fields beyond (the same noise and wind).
- Built in 16 m cells as the camera comes near and dropped as it leaves: about 29,000 clumps at once next to
  a field, drawn as instances; the frame rate on the test machine held at its cap of 30 a second with the
  corn and without it.

### Trees and hedges (src/landscape.js)

- **Leafy trees wherever the camera is.** Only the trees by the guns had leaf cards; the rest were faceted
  low-polygon balls. Now the nearest of the far trees (within about 260 yds of the camera) are put in leaf
  as the camera comes near, and swapped back as it leaves.
- **Foliage, not balls.** Every crown and hedge, near and far, is shaded smooth and mottled in clumps a
  metre or two across, darker underneath and inside, where the light does not reach. The far crowns are
  lobed, not round.
- **No sheen on leaves.** The sky's reflection off leaf cards seen edge-on made pale crescents round the
  trees; most of it is taken off, and off the crowns and hedges too.
- **Hedges close to.** A hedge seen from a few yards was a row of smooth, pale pillows: a smooth shape takes
  the whole sky's light, as a mass of leaves, shading itself, does not. Now the hedges are darker inside
  (they get about half the sky's light), and their surface is raised in clumps of leaves laid out along
  the ground, not stretched with the hedge's long shape, so the light catches them.

### The farm behind our line (src/village.js, src/landscape.js)

The farm was a set of boxes. It is now a **courtyard farm** of the country: the brick house, the barn and the
cart shed round a yard, a brick wall closing it with a gateway on the side away from the line. A few
hundred yards behind our front line, it has been shelled: the house's roof holed, the cart shed knocked
down, the wall broken in places. **On the farmland the barn's loft is the Farm O.P.**: a hole knocked through
the gable end facing the enemy, at the observer's eye height, with the barn's loft door below it, as an
observation post in a loft was made. The barn plastered over timber and clay and limewashed, the house
brick (materials and damage ASSUMED).

### Haystacks (src/landscape.js)

The haystacks were simple flat-shaded shapes. They are now **round ricks** built up by hand: a tall body
widening a little to the eaves so that the rain drips clear, a thatched top greyer than the hay, held by
ropes, a knob at the peak, never quite true. A texture made in code gives the hay raked down the sides,
the thatch's ragged edge at the eaves, and the straw of the thatch combed down the slope in courses. In
July the new ricks of the hay harvest are a fresh, greenish gold. In April last year's are weathered
grey-brown, and about two in five have been **cut into** through the winter for fodder: a slice taken
down from top to bottom with the hay knife, the cut face the browner, close-packed hay inside. (A first
try, with a low body under a tall roof, looked like bell tents: a confusion to avoid among an army's
camps.) Proportions, colours and the share cut are ASSUMED. The farm has its own ricks by the yard. None in
Palestine, where the straw is heaped by the threshing floors.

### The chalk (src/trenches.js, src/front.js)

- **Chalk spoil.** On the downs the parapets and spoil heaps are paler, a grey-white with lumps and flecks of
  chalk: "whitish from the chalk", "long white mole-runs" (MASEFIELD).
- **Milky water.** In chalk country the water standing in shell holes is a milky grey-green, not brown.

## Rain, snow and mist (7 Dec 2026; src/sky.js, src/environment.js)

The user asked for the rain, snow and mist to look better. Before: rain was evenly scattered white sticks a
pixel wide with no splashes; snow was dots too small to see beyond a couple of metres, with the grass
poking through it as dark speckles; mist was the same haze as any other weather, only thicker, ending at a
hard line against a blue sky. Nothing here was read from a source: the figures below are common physics or
judged by eye, and what is chosen is marked ASSUMED.

- **A second fog for the weather** (FX in src/sky.js), drawn by every material over the haze. Its density
  falls off exponentially with height above the low ground, so its integral along a line of sight is exact,
  and it varies from place to place in banks or showers that drift with the wind.
  - **Mist**: about 25 m deep (scale height 24 m), so it fills the valleys and leaves the ridges and tree tops
    above it. At the low ground its density is such that a mean visibility is about 550 m (thicker and
    thinner banks from about 350 m to 1.5 km). Strictly, under 1 km is fog; the button keeps the name Mist. The banks are
    about 230 m across and drift at a third of the wind's speed. ASSUMED.
  - **Rain and snow**: deep (scale height 600 m, as high as low cloud), visibility at the ground about 2.7 km
    in rain and 1.5 km in snow on average, heavier and lighter in showers about 500 to 650 m across that drift
    at two to three times the surface wind's speed (the wind higher up being stronger). ASSUMED.
  - A thin mist gives back less light than it takes away; only a thick one, light scattered again and again in
    it, shines as brightly as the sky. So its own light is reckoned as for a layer about half as thick: the
    ground under a thin mist is greyed, not whitened. (A simplification, chosen by eye.)
  - The mist's colour on a misty day is duller than the bright sky's (the sky is veiled to it near the
    horizon), so the mist matches the light on the ground under it. Looking towards the sun the mist glows
    round it.
- **The sky and clouds** are veiled by the same fog along the line of sight to them: wholly at the horizon,
  little overhead when the mist is shallow.
- **Raindrops** fall at about 6 to 11 m/s (bigger drops faster: the usual terminal speeds of drops 1 to 4 mm
  across) and are drawn as the streak a drop makes in the eye over about 1/20 s, about 40 cm long.
- **Snowflakes** fall at about 0.6 to 1.4 m/s, the usual speed of snowflakes, and flutter from side to side.
  They are drawn 1 to 3 cm across, the size of the large wet flakes of a shower near freezing. Against a
  bright overcast sky a flake shows as its shaded underside, darker than the sky.
- **Wet** (every MeshStandardMaterial, through three's lights_physical_fragment chunk): darker, and a little
  glossier on the tops of things. **The ground in rain** (its own shader): the trodden and churned ground
  darker and glossier as mud, water standing in its ruts, footpaths and hollows near the camera, ringed by
  the drops falling on it, one drop at a time in each 25 cm square.
- **Snow lying** (every MeshStandardMaterial): on whatever faces up to the sky, so the parapets, sandbags,
  dugout roofs, boxes and trees carry it. **On the ground**: deeper in the hollows, the ridges of the
  furrows and the tussocks showing through, trodden to grey slush on the paths, tracks and round the guns,
  patchy on churned ground. **The grass**: most blades buried, the taller tufts standing out, bowed.
- **The observers' lines of sight** (src/ops.js) use the same fog, worked out the same way in JS, so a
  burst is lost exactly when it would be lost to the eye: less than 5% of its light getting through, the
  meteorologists' measure of visibility.

## Not done

- **Lynchets** (MASEFIELD): the steep banks between the strips on the chalk slopes. They need the ground's
  height to step along the strips' edges. (One sunken road, on the downs, was built on 7 Dec 2026:
  docs/battlefield-notes.md.)
- **Beet in three dimensions**: the beet is painted on the ground, not stood up in the round.
- **People in the fields**: French farmers went on working land a few miles behind the line; none are
  shown (not researched here).
- **The farm's interior**, and the village damaged by season (more knocked about later in the war). (The
  farm is shelled to a ruin on every map since 7 Dec 2026: docs/battlefield-notes.md.)
- **Weather**: no splashes on anything but the ground, no water running off roofs or down the trench
  walls, no snow on the moving men or guns that is brushed off as they work (snow settles on their upper
  surfaces by the direction they face), and no frozen puddles.

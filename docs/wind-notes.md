# The sound of the wind, the free camera's glasses, and fire on your own position: notes

Work of 8 Dec 2026. The user said the wind sounded like wind through trees, rustling leaves, which only
makes sense in or near a tree, not in the open, and asked for it to be made more realistic. In the free
camera they asked for field glasses (`G`), a readout of height as well as speed, their position on the fire
plan's map, and a "Fire on my position" target among the prepared ones, fixed where they were when they
chose it. What changed, what it rests on; what is ASSUMED is marked so.

The code: the wind's sound is `#wind` in src/audio.js, fed from src/main.js (`windAround`) with the ground
round the ears (`env.groundCover`, src/environment.js) and the trees near by (`foliageNear`, src/landscape.js).
The glasses and the readout are in src/main.js (`freeGlass`, `freeHud`); the map's marker in src/fireplan.js;
the target in src/targets.js and src/main.js (`markMine`).

## Sources

| Key | Source | What it gave |
|---|---|---|
| LOGWIND | The logarithmic wind profile, u(z) ∝ ln(z / z₀) (standard; Wikipedia, [Log wind profile](https://en.wikipedia.org/wiki/Log_wind_profile) and [Roughness length](https://en.wikipedia.org/wiki/Roughness_length)); the roughness length of "open flat terrain; grass, few isolated obstacles", z₀ = 0.03 m, Wieringa's class for the standard "open terrain" of wind observations (as given in a NOAA paper, [ASOS](https://www.aoml.noaa.gov/hrd/Powell/ASOS.pdf)) | How much lighter the wind is near the ground. With z₀ = 3 cm the wind 2 m up is two-fifths of the wind about 1,000 m up, which is how src/wind.js already took the wind near the ground against the wind aloft; so the one profile gives both, and everything between. |
| STRASBERG | M. Strasberg, "Dimensional analysis of windscreen noise", *Journal of the Acoustical Society of America* (1988), seen only as cited in a University of Kansas thesis and a paper by Zander (University of Melbourne), not read | Wind noise on a microphone is the air's own turbulence and its flow round the microphone, at low speeds scaling as an incompressible flow does: its pressure as the square of the wind's speed, its frequencies with the speed over the size of the thing the wind flows round. The ear in a wind is taken to be the same. |

## The wind (src/audio.js, `#wind`)

Out in the open there is little for the wind to sound in: the grass and the corn, the trees and hedges
some way off, and your own ears. The first wind (a low roar, and a bright rustle all round, wherever you
were) sounded like trees everywhere. Its first rebuild sounded, to the user, like someone rattling a metal
sheet (see *The metal sheet*, below). It is now five parts, each where it would be:

- **The country round about:** a soft, broad rush (noise from about 200 to 1,400 Hz), the wind in the
  crops, hedges and trees out to a few hundred metres. There is more of it the more trees and hedges stand
  within about 250 m (each weighted by its size and falling off with distance), and more over long grass
  and corn. It grows as the square of the wind's speed 10 m up (STRASBERG, LOGWIND), and as you climb it
  gets quieter and duller. (Its level, its band and how much the trees add are ASSUMED.)
- **The grass and the corn round you:** a soft hiss, as much as there is cover within a few metres: most
  in the hay grass and the standing corn, less in pasture, little on the plough, none on the trodden ground
  round the guns, the roads, the paths, the mud, or where snow lies (the amounts ASSUMED). It is crisper
  (higher) in the ripening corn of the summer map and the dry grass of the hills. From above, the field is
  still heard below you, quieter only as the logarithm of your height (a plane of sound falls off slowly)
  and duller, gone by about 300 m up.
- **The leaves,** only where there are trees or hedges: the three loudest clumps within 80 m (the trees
  and hedge bushes gathered into 16 m squares, weighted by their size), each heard from where it stands, in
  3D, falling off with distance; and, inside a wood, the rest of the wood all round. The rustle is a dense
  crackle of tiny ticks, about 900 a second at random strengths, each a millisecond or two long (a leaf
  knocking against another or flicking on its stalk), over a faint hiss; below it, the soughing of the
  crown. They differ by kind: broad leaves; **poplars**, whose leaves hang on flattened stalks and patter in
  the least breeze, so brighter and quicker; the **palms'** dry fronds (and the stiff leaves of the dry
  hills' trees), a higher clatter; the **cypresses**, a low sigh. (The crackle, the sound of each kind and
  its weight are ASSUMED, by ear.)
- **Round your ears:** the buffeting of the air going past your head, only from a stiff breeze on: it
  begins when the wind at your head reaches about 3 m/s and is full by about 7 m/s (ASSUMED). The speed is the
  wind's at your height (LOGWIND), so in the usual 11 mph wind (aloft) there is none on the ground; in a
  17 mph wind a little; in a gale, or a few hundred metres up, a good deal. It is noise from about 110 Hz up
  to a top that rises with the speed (about 430 Hz at 3 m/s, about 950 Hz at 12 m/s), its loudness as the
  square of the speed (STRASBERG), and a little louder on the side the wind comes from. (The level, the band
  and the panning are ASSUMED.)
- **The gusts.** Everything swells and fades slowly. The grass, the country and the trees swell as each
  gust runs over them, at the same moment as they are seen to lean (the same wave that sways them in
  src/wind.js), so the sound of a gust can be heard coming across a wood; on top of that each part drifts
  in level by up to about a third, over seconds. In a light air the grass and leaves are silent, coming up as
  the wind near them rises from about 0.3 to 1.5 m/s (ASSUMED).

### The metal sheet

The wind's first rebuild (8 Dec 2026) had the buffeting round the ears in every wind, as low noise
(mostly below about 120 Hz), its level shaken several times a second, and the leaves' rustle fluttered 10
to 25 times a second. The user heard it as someone rattling a metal sheet. That is what a theatre's thunder
sheet is: a low rumble swelling and fading fast as the sheet is shaken. A fast flutter on a hiss also
sounds like a rattle, not like leaves. So in this version:

- nothing is shaken fast: every swell takes a second or more;
- the ears' buffeting is gone in the usual breeze, and starts above about 110 Hz, not 60 Hz. Below that,
  noise flickers quickly of itself, and a small loudspeaker pushed hard there buzzes and rattles;
- the open country's sound is a broad rush higher up the scale, with no low rumble;
- the leaves are a crackle of separate ticks, not a hiss fluttered fast.

**Checked by measurement, not by ear.** The wind's own output was recorded in the app (the farmland map) at
11, 17 and 30 mph: at the guns, in the open field, under a poplar, in a wood and 300 m up. In each case:

- no peak in its spectrum stood more than about 2 dB above its neighbours, so nothing rings as a sheet of
  metal does;
- on the ground, 70–95% of the change in its loudness was slower than 3 Hz;
- the only quick flicker left is 300 m up in a strong wind, where the ears' low buffeting dominates. That
  flicker is the size steady noise in that band has of itself (about ±1.5 dB), not a shaking.

### Levels

Measured in the app (the farmland map), set against each other, not by ear. They are rough: each was a few
seconds long, and the gusts move them by several dB. (All ASSUMED.)

- **At the guns, 17 mph:** mostly the grass, about 5 dB quieter than the first wind was, so the rain, set
  against that, now stands a little further above the wind.
- **In the usual 11 mph breeze:** a few dB quieter at the guns, and quieter still in the open field, where
  the grass is barely stirring.
- **The trees:** beside a lone poplar, about 5 dB louder than at the guns; in a wood, about 4 to 10 dB
  louder.
- **300 m up, 17 mph:** about as loud as at the guns, almost all of it the buffeting round the ears.
- **In a 30 mph gale at the guns:** about 11 to 15 dB louder than at 17 mph.

### Not done

- **The wires' singing.** Wind across a wire sheds eddies at a steady rate (Strouhal: about 0.2 × the
  wind's speed over the wire's thickness), so a telegraph wire 3 mm thick sings at a few hundred hertz in a
  fresh breeze, and barbed wire whistles. The telegraph poles along the roads and the wire belts are not yet
  heard.
- **Shelter.** In a trench, a gun pit or behind a wall the wind round the ears would drop; it does not.
- **The camera's own speed.** Flying fast in the free camera adds no wind of its own: you hear the wind
  where you are, as if carried along with it.
- **Season and weather on the leaves:** rain on the leaves, and bare trees in winter, are not sounded apart.

## The delay of sound (src/audio.js, `#far`, `#arrivals`, `#shellVoices`)

Work of 14 Dec 2026. Light arrives at once, sound at its own speed, wherever the camera is. A gun's report
or a burst far off does not sound when it happens: it waits while its wave spreads out at c metres a second
(scaled with the slow motion and the fast forward), and is built and timed on the AudioContext's clock to
the moment the wave reaches the camera as it is then, so a cut to an observation post or to the target after
the gun has fired still hears the report when it should (and a wave that has already gone past where the
camera jumps to is not heard). At most 64 sounds wait at once, the farthest giving way; nothing beyond 30 km
is kept. Near sounds (the drill, the breech, the telephone) are placed with the same delay as before.

Checked on the downs (14 Dec, 41°F, c = 334 m/s, timings in simulation seconds from the debug hooks): from the
Crest OP, A1's report 460 m off came 1.38 s after it fired, and its burst on the target 1,447 m off 4.36 s after
it burst; at the battery, a burst 1,950 m off 5.85 s after; from the target view, the shell's crack, the burst
169 m off 0.54 s after, then the gun's report from 1,781 m, 5.34 s after it fired (the shell took 4.5 s). Each
within a frame (1/30 s) of distance ÷ c.

A shell faster than sound drags a cone-shaped shock wave behind it, of half-angle asin(1/M); a listener a
distance b from its path hears the crack b·√(M² − 1)/v after the shell is nearest (v its speed, M = v/c), the
shock weakening roughly as b^−¾ (**ASSUMED**, the far-field fall of an N-wave). It is heard within 300 m of
the path, as the shell goes by or, if it bursts while still coming, from the path behind it. Wherever the shell
is still faster than sound (an 18-pr's at 2,000 yds lands at about 356 m/s), this crack comes before the gun's
report, which is still on its way: so from the Crest OP the shell passing overhead cracked 0.35 s before A1's
report arrived, and at the target the crack came about a second before it: the separation Bragg's sections had
to make before they could time a report (SOUNDRANGE). The shells' rush and whine in flight are still heard as
the shell is now, not as it was a moment ago: within 700 m, where the voices are heard, that is under 2 s out.

| Key | Source | What it gave |
|---|---|---|
| SOUND | The speed of sound in dry air, c ≈ 331.3 + 0.606 θ m/s (θ in °C), from c = √(γRT) with γ = 1.4 (Wikipedia, [Speed of sound](https://en.wikipedia.org/wiki/Speed_of_sound)) | 331 m/s at 0°C, 343 m/s at 20°C; here taken from the map's air temperature (src/air.js `AIR.tempF`, the slider in Time & weather). Humidity (under 0.5% more) and the wind (which carries the sound with it) are left out: **ASSUMED** small beside the distances. |
| SOUNDRANGE | Wikipedia, [Artillery sound ranging](https://en.wikipedia.org/wiki/Artillery_sound_ranging); and, not read here, W. L. Bragg, A. H. Dowson and H. H. Hemming, *Artillery Survey in the First World War* (Field Survey Association, 1971) | The French first fielded sound ranging, Lucien Bull and Charles Nordmann recording microphones on film with a string galvanometer. Bragg was put to it for the British in mid-1915; the first British crews took a bearing on a gun's flash (flash-spotting) and timed the gap between flash and bang for its range. A gun's report had to be told from the crack of its shell; Tucker's hot-wire microphone (mid-1916), deaf to the high crack and alive to the low report, did it. The times a report reached a line of microphones gave bearings whose crossing found the gun, from 1917 to within 25–50 m. The Germans timed by stopwatch at three posts. |

The sentence in the fire mission (src/firemission.js, *Ranging*) says only what is above: the burst is seen at
once and heard seconds later, and the enemy's guns were found by timing their reports and taking bearings on
their flashes.

## The free camera (src/main.js)

- **Field glasses (`G`).** ×6 to begin with, as the observers' glasses elsewhere in the demonstration: the
  view narrowed to the glasses' field, and turned more finely as you drag (about the height of the view
  for a drag the height of the screen). Scroll to zoom them (as at the posts, about ×1.3 to ×26). The names
  over the map are hidden while you look through them. `G`, `Esc` or *Lower the glasses* puts them down; you
  can still fly with them up. Leaving the free camera puts them away.
- **Height.** The readout gives your height above the ground under you, beside the speed. There is no
  height above the sea: the maps have no datum.

## Fire on my position (src/targets.js, src/main.js)

- In every target box (your gun's orders, the heavy battery's, and each battery's on the fire plan) there
  is a last group, *Where you are*, with **Fire on my position**. Choosing it marks the ground under you at
  that moment; the batteries ordered are laid on that point, and it stays there as you move on. Chosen
  again, the mark moves to where you are then, and every battery already on it is laid on the new point.
  Clicking the mark on the map, or its name in the scene, lays a battery on it without moving it.
- It is drawn and named as the other targets are (*Your position*), on the map and in the scene, once
  called, and the officers call it "the observer's position" in their orders. Its shell is H.E.
- **Not within 200 yds of the guns** that are to fire on it: the order is refused, with the distance. (The
  200 yds is ASSUMED, a margin for the demonstration so a battery is never ordered onto its own position;
  it is not a figure for the guns' least range.)
- The call itself is historical in spirit (an observer about to be overrun calling the guns down on his own
  position), but here it is simply a way to bring fire down wherever you are.

## The fire plan's map (src/fireplan.js)

- **You** are marked on the map where the camera is, as a dot with a wedge for the width and direction of
  your view, moving as you move. Off the edge of the map shown, a pointer at the edge shows which way you
  are.

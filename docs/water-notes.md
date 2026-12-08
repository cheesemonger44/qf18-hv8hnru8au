# Standing water and the sound of rain: notes, sources and assumptions

Work of 8 Dec 2026. The user asked for the sound of rain hitting things (metal, mud, puddles), and for the
puddles to show the raindrops hitting them and to be water that moves, in the wind and with blasts.
What changed, what it rests on; what is ASSUMED is marked so.

The code is src/water.js (the water's surface), its use in the ground's shader (src/environment.js: the
puddles that rain leaves and the pools in the shell holes of src/front.js) and on the water meshes (the
crater pools, src/craters.js; the holes by the plank road, src/roads.js; the village pond, src/village.js),
the blasts it feels (src/effects.js), and the rain's sound (src/audio.js, `#rain`, fed from src/main.js).

## Sources

| Key | Source | What it gave |
|---|---|---|
| WAVES | The dispersion relation of capillary-gravity waves on deep water, c² = g/k + σk/ρ (standard; e.g. Lamb, *Hydrodynamics*; Wikipedia, [Capillary wave](https://en.wikipedia.org/wiki/Capillary_wave)) | How fast each ripple runs: gravity holds the longer waves and surface tension the shorter, so no wave runs slower than about 0.23 m/s, at a length of about 1.7 cm; shorter ripples run faster again. With σ/ρ = 7.4 × 10⁻⁵ m³/s² for clean water at about 15 °C. |
| MINNAERT | M. Minnaert, "On musical air-bubbles and the sounds of running water", *Philosophical Magazine* 16 (1933), 235–248 | A bubble of air in water rings at a note set by its size (about 3.3 kHz for a bubble 1 mm in radius, lower for larger): the "plink" of water. Cited from memory, not re-read for this work. |
| PROSPERETTI | A. Prosperetti and H. N. Oguz, "The impact of drops on liquid surfaces and the underwater noise of rain", *Annual Review of Fluid Mechanics* 25 (1993), 577–602 | The sound of rain on water is mostly the ringing of the small bubbles that some drops trap as they land, not the impact itself; whether a drop traps one depends on its size and speed, so only some do. Small drops (about 0.8 to 1.1 mm across) trap one regularly, about 0.2 mm in radius, ringing near 14 kHz: the peak of rain's noise under water; larger drops trap larger bubbles, lower, now and then. Cited from memory, not re-read. |
| PHILLIPS | S. Phillips, A. Agarwal and P. Jordan, "The sound produced by a dripping tap is driven by resonant oscillations of an entrapped air bubble", *Scientific Reports* 8 (2018), 9515 | The bubble's ringing sets the water's surface vibrating, which is what is heard in the air; its pitch rises as it rings. Cited from memory, not re-read. |

## The water (src/water.js)

None of it is a simulation of the water. At each point of the surface on screen the slope it would have is
worked out from the waves that would be there, and the light is reflected off that: so it costs nothing
where there is no water, and every puddle on the field moves at once.

- **Level.** Standing water lies flat whatever the ground under it does; only its own ripples tilt it.
- **The wind:** six trains of ripples, 2 to 33 cm long, within about 55° of the wind, each running at its
  own speed (WAVES), broken into short patches that come and go so no regular pattern shows. The gusts
  sweep patches of stronger ripples across the water downwind (cat's paws). They grow with the wind; the
  longer waves are less steep. (Their steepness and the patches' size and speed are ASSUMED.)
- **The rain:** a ring from each drop: two or three ripples about 2 cm apart spreading about 9 cm out from where
  the drop fell in three-quarters of a second and dying away, with a fleck of splash for the first instant. Up to about
  60 rings a square metre a second, fewer in a lighter shower (ASSUMED: the visible rings are from the
  larger drops only).
- **Blasts:** a gun's muzzle blast or a shell's burst reaches the water at the speed of sound (343 m/s) and
  is felt more the nearer it is (falling as 1/distance beyond 10 m). It shivers the surface into a confused
  chop of ripples a few centimetres long, carried away from it, dying in about a second; and it sets the
  water slopping in longer waves (7 to 19 cm) whose crests ring the blast, for a few seconds. The water
  feels eight blasts at once; a new one takes the place of whichever is felt least where you stand. (All
  the strengths and how fast they die are ASSUMED; the 18-pounder's muzzle blast 10 m off is the unit.)
- **Too fine to draw:** a ripple is drawn only where it spans several pixels in the direction it runs.
  Looking low across the water the ripples running away from you go first; what cannot be drawn makes the
  water rougher instead, so far off it is a duller, broken sheen in a wind or a shower.

## The sound of the rain (src/audio.js)

Close to, rain is heard as thousands of separate drops, each landing on something. Each kind of drop is
made once, 15 to 300 drops a second (more on the earth, fewest on the steel) through five seconds, and looped (the drops wrap
round, so the loop has no seam); a second, denser set is added as a shower grows heavier.

- **On the earth and the grass:** a short tick of filtered noise, duller with a little thud on the earth,
  crisper and shorter on a blade of grass.
- **On water:** mostly a wet patter: a splat of noise (round 1.5 to 4 kHz, a few milliseconds) with a soft
  low plop under it (220 to 480 Hz) as the drop's little crater closes. About three drops in ten also give
  a tiny bubble's ring, very high (12 to 16 kHz) and over in a few milliseconds, the small drops' bubbles
  (MINNAERT, PROSPERETTI): together a faint fizz. About one in twenty-five gives the lower "plink" of a big
  drop's larger bubble, 1.4 to 3.6 kHz for 3 to 7 ms, its pitch rising as it rings (PHILLIPS). The shares,
  pitches and the plop are ASSUMED. (First made with the plink from a third of the drops at 0.8 to 2 kHz:
  near the guns, where much of the trodden ground is puddled, it came through as a constant squeaking that
  did not sound like rain, and was replaced on 8 Dec 2026.)
- **On steel:** a click and five modes of a plate ringing (their ratios ASSUMED, roughly those of a thin
  plate), at 0.6 to 1.6 kHz for the lowest, dying in one or two hundredths of a second: a short, dull tink,
  the shield being thick, painted plate under a film of water. Placed at the two nearest guns within 40 m,
  at the height of the shield, and well below the rain on the ground. (First made brighter, longer and
  louder; taken down on 8 Dec 2026, when the user found it too much.)
- **How much of each:** the earth and water all round you, in stereo, as much water as stands round about
  (the trodden and blasted ground round the guns, the roads, tracks and paths: where the ground's shader
  puts most of its puddles). Heard near the ground only, fading from about 2.5 m up; from high up only the
  hiss of the rain over the country (filtered noise) is left. None in snow.
- **Levels** are ASSUMED, set against the wind (a light shower near the guns about 13 dB above a 17 mph
  wind in the grass) and well below the guns.

## Not done

- **Splashes** standing up off the water, the crowns and the jets of big drops, and spray thrown up by a
  burst landing in water.
- **Water moving as a body:** a burst does not throw the water out of a pool, nor does it slop over the
  edges; puddles do not fill or spread through a shower.
- **Reflections** are of the sky only: the guns, the men and the trees are not seen in the water.
- **The sound of rain on canvas,** wood and the sandbags, the drip from the eaves of the dugouts, and water
  running in the trenches.
- **The sources** were cited from memory, not read again for this work; they are worth reading in full.

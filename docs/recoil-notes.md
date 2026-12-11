# Recoil and run-out, all four guns: notes, sources and assumptions

Work of 11 Dec 2026. The user saw the barrel run back quickly and come back slowly, "compared say to an
automatic action on a small arm", and asked whether that was right. The time to come back was about
right. The way it came back was not, and the recoil itself was too fast. The code is `freeRecoil` and
`recoilCycle` in src/util.js, used by src/piece.js (the 18-pr and the 4.5-in) and src/heavies.js (the 6-in
and the 60-pr). What is ASSUMED is marked so.

## Sources

| Key | Source | What it gave |
|---|---|---|
| RS-1921 | US Ordnance Dept., *Theory and Design of Recoil Systems and Gun Carriages* (1921), [OCR text at archive.org](http://archive.org/stream/theorydesignofre00unitiala/theorydesignofre00unitiala_djvu.txt) | The run-out designed for "a max. velocity of 2.95 ft/sec" (c. p. 44), or "a uniform velocity attained at 3 ft/sec" (c. p. 67), the throttling made to "nearly maintain uniform motion through a considerable part of counter recoil" (c. p. 4). The buffer's throttling worked out for a nearly even pull through the stroke. Design run-out speeds of 3.5 ft/s level and 2.5 ft/s at the greatest elevation (pp. 475, 484, as read earlier: docs/research-6in-ranges-ammo.md). Read through a summary of a garbled OCR; check against the scan. |
| H6-1919 | *Handbook of the B.L. 6-inch 26-cwt. Mark I Howitzer* (1919), pp. 22, 49–50 (docs/research-6in-ranges-ammo.md) | The run-out "smooth and steady, without hesitation, vibration or bump"; kept from "running up with violence"; too slow at high elevation if badly set. The first round or two recoil short. |
| H18-1921 / GD18-1920 | 18-pr handbook and drill (docs/research-6in-ranges-ammo.md) | The control plunger brings the gun "gently… to rest in the firing position"; it "can be fired when within 2-inches" of it; No. 1 adjusts the run-out valve if "the last few inches" are "either sluggish or violent". |
| ARMY-M119 | US Army, [Picatinny engineers modify M119A3 howitzer](https://www.army.mil/article/171926/picatinny_engineers_modify_m119a3_howitzer_to_make_it_safer_simpler_more_reliable) | A modern 105 mm howitzer, its recoil system improved to return faster, still takes under one second at low elevation and under two at its highest. |
| WIKI-18PR | Wikipedia, [QF 18-pounder gun](https://en.wikipedia.org/wiki/QF_18-pounder_gun) | The gun 9 cwt; the H.E. round's cordite 1 lb 8.8 oz (694 g); shell 18½ lb; 1,615 ft/s; recoil 41 in. (Read through a summary for the weights.) |
| WIKI-45 | Wikipedia, [QF 4.5-inch howitzer](https://en.wikipedia.org/wiki/QF_4.5-inch_howitzer) | Howitzer and breech 972 lb (Mk I). |
| Handbooks | docs/heavy-artillery-notes.md, docs/research-60pdr.md | 6-in: the howitzer 2,856 lb, 100-lb shell, 4 lb 11¾ oz of cordite, recoil 52 in level and 24 in at 45°. 60-pr: the gun 39 cwt, 60-lb shell, 9 lb 7 oz of cordite, recoil about 55 in. |

No source gives a recoil or run-out time in seconds for any of the four guns.

## The recoil

- The buffer is meant to stop the recoiling parts at a nearly even pull (RS-1921), so the stroke takes
  2L/v: L the recoil length, v the speed the parts start back at ("free recoil").
- v is the shell's momentum and the powder gases' over the weight that recoils. The gases are taken as
  leaving at 4,700 ft/s, a rule of thumb of the ordnance texts (ASSUMED). A lower charge's cordite is taken
  in proportion to the square of its velocity, as src/audio.js does.
- What recoils, besides the barrel (ASSUMED): the 18-pr's buffer cylinder and half its spring case, 50 kg;
  the 4.5-in's buffer cylinder and compressor, 60 kg; the 6-in's buffer and recuperator body, 250 kg; the
  60-pr's buffer parts, 100 kg. The 4.5-in's full charge, about 1.1 lb, is ASSUMED: it gives the same
  muzzle energy for each pound of cordite as the 18-pr's and the 6-in's do. (src/audio.js still takes
  1.7 lb for the 18-pr and 2 lb for the 4.5-in, for the sound.)

| Gun | Starts back at | Stroke | Recoil, was |
|---|---|---|---|
| 18-pr | 10 m/s | 41 in in 0.21 s | 0.075 s |
| 4.5-in, charge 5 | 11 m/s | 40 in level in 0.18 s, 20 in at 45° in 0.09 s | 0.075 s, 0.05 s |
| 4.5-in, charge 1 | 6 m/s | 40 in level in 0.35 s | 0.075 s |
| 6-in, charge 4 | 13 m/s | 52 in level in 0.20 s, 24 in at 45° in 0.09 s | 0.09 s |
| 60-pr, full / reduced | 11 / 8 m/s | 55 in in 0.25 / 0.36 s | 0.09 s |

- The recoil length is still set by elevation alone, and a lower charge's stroke is still taken at an even
  pull. Worked through for a buffer throttled for an even pull at full charge, with the springs or the
  recuperator and friction a fifth of that pull (ASSUMED), a lower charge starting back at 0.7 of the full
  charge's speed recoils about 96% of the length and takes about 15% longer than the even pull gives; at
  half the speed, about three-quarters of the length in about 0.9 of the time. Not modelled.

### Why the 60-pr's stroke is the slowest

The user found the 60-pr's recoil "a little sluggish". Its gun weighs about four times the 18-pr's, and its
shell and charge carry about four and a half times the momentum at full charge, so it starts back at about
the same speed (11 m/s) but has 55 in to go against 41: about 0.25 s. At the ranges it is usually laid for
it fires the reduced charge (1,550 ft/s), and starts back at about 8 m/s: about 0.35 s, half the stroke in
the first 0.1 s. A real buffer would make that a little slower still, not faster (above). The barrel's
stroke was left as it is.

## The run-out

- It starts at once: there is no pause at full recoil (there was 0.12–0.15 s).
- It picks up in about 0.12 s to a steady speed, 3.5 ft/s level falling to 2.5 ft/s at 45° (RS-1921's
  design figures, mapped to 45° here: ASSUMED), and is eased home over the last 4 in ("the last few
  inches": ASSUMED). The pick-up time is ASSUMED.
- It was a curve slow at both ends: it hung near full recoil for 0.5–0.7 s, then moved at 7–8 ft/s,
  more than twice RS-1921's design speed.

| Gun | Run-out now | Was |
|---|---|---|
| 18-pr | 1.1 s level, 1.25 s at 16° | 1.35 s, after the pause |
| 4.5-in | 1.1 s level, 0.86 s at 45° | 1.35 s at every elevation |
| 6-in | 1.4 s level, 1.0 s at 45° | 1.8 s level, 1.2 s at 45° |
| 60-pr | 1.5 s level, 1.7 s at 21½° | 1.6 s |

## Why not like a rifle's action

A rifle's bolt carrier weighs about a third of a kilogram and moves a few inches. The 18-pr's recoiling
parts weigh about half a tonne and move 41 in. Back in a tenth of a second, they would strike home at
about the speed they recoiled, throwing the gun forward off its spade and off its laying. The handbooks
count a run-out "with violence" as a fault (H6-1919). The run-out costs no rate of fire: the detachment
reloads as the gun runs up, and the 18-pr could be fired within 2 in of it (H18-1921).

## With it

- The sounds close to the gun follow it: the slide back for the stroke, the buffer at its end, the
  springs or the recuperator through the run-out, the clank home when it is back (src/audio.js).
- The heavy carriage is thrown up about its spade and back as soon as the buffer's pull comes on (in about
  0.04 s), held there through the stroke, and settles when the stroke ends (src/heavies.js). (On 11 Dec it
  was first made to rise slowly through the whole stroke, which made the 60-pr look sluggish.)
- The 60-pr's No. 4 lowers the gun to load once it is back (src/heavy/drill60.js, from 2.0 s; was 1.6 s).

# The French 75 mm mle 1897: what is modelled

The first piece of the French chapter (see `docs/french-artillery-sources.md` for every source key used
here). The gun is built in `src/fr75.js`; what the battery needs to know about it is in `src/guns/fr75.js`.
Its own map is `?map=verdun` (`docs/verdun-notes.md`), where ranges are in metres; `?field=fr75` also arms
A, B and C Batteries of the British maps with 75s, and the comparison page (`compare.html`) stands it
beside the British guns at true scale.

## From the sources

| What | Figure | Source |
|---|---|---|
| Gun | 2.733 m overall, 24 grooves; steel tube, breech hoop, painted bronze jacket with two pairs of rollers, muzzle hoop with a third | FS-75; HOA-1920 p. 83; KELLY-1920 |
| Breech | Nordenfelt eccentric screw, axis below the bore, turned through 156° by a handle on top; a hole through it lines up with the chamber when open | TM9-305 par. 7 |
| Recoil | 1.20 m, constant; recoil cylinder above, recuperator below, floating diaphragm, air at 150 kg/cm² | ENG-1915 p. 7; HOA-1920 p. 89; KELLY-1920 |
| Carriage | wheels 1.334 m, track 1.52 m, axle 1.81 m, trunnions 0.935 m up, bore 1.026 m up, front of wheels to trail end 3.42 m | FS-75; HOA-1920 |
| Laying | rocker on the trunnions carrying the collimator; angle-of-site handwheel (pointeur, left); range handwheel and telescopic screw (tireur, right) with a drum in metres | HOA-1920 pp. 86–93 |
| Traverse | the carriage slides along its threaded axle and pivots on the spade, 3° each way, one wheel rolling forward and the other back | KELLY-1920; HOA-1920 p. 90 |
| Abatage | a brake shoe with a spade under each wheel: three spades in all | TM9-305 par. 10; ENG-1915 |
| Elevation | −10° to +19° (HOA-1920; FS-75 gives −11° to +18°) | |
| Ammunition | shrapnel 7.24 kg, 290 balls, 530 m/s; H.E. 5.3 kg, 585 m/s; one charge (no reduced charge in 1916) | FS-75 |
| Range | shrapnel 6,800 m (7,440 yds), H.E. 7,900 m (8,640 yds), both at 19°; the model's tables end at 7,425 and 8,625 yds | HOA-1920 p. 83 |

The H.E. shell has its own muzzle velocity and range table (a charge may now carry `he: { mv, calib }`,
`src/ballistics.js` `chargeOf`), so H.E. and shrapnel at the same range are laid at different elevations.

Measured in the browser: the gun recoils the full 1.20 m in about 0.25 s and is back in battery 1.55 s
after firing; the drum reads 4,000 m for a range of 4,375 yds.

## ASSUMED

- Paint: a blue-grey (no 1916 colour found; many 75s were camouflaged in patches from 1915).
- Shield, top shield and apron: shape and size drawn from photographs; no dimensions found.
- The cradle's section, the slides, the trail's taper, the spade, the brake shoes and the seats.
- The trunnions 2 cm behind the axle; the breech block's radius and offset.
- Recoiling mass 490 kg (the gun's 461 kg with the piston rod and rollers); the diaphragm's travel.
- Round-to-round dispersion and crater sizes, as the 18-pr's scaled by the filling.
- The shells' outlines.

- The breech block's length (0.16 m) and the chamber behind the rifling (0.375 m, for the 350 mm case and
  the shell's band): the round's base seats against the face of the closed block.
- The sighting window in the shield, on the collimator's line, and its size.
- The layers' seats, on arms 0.5 m back from the axle, so the handwheels are before the seated man's knees
  and he stoops to the sight (from photographs).

## Not yet

- The caisson tipped up beside the gun and the débouchoir on it (the British ammunition point stands in);
  millièmes; French words at the command and observation posts; the seventh man. The detachment's French
  dress, duties, words at the gun and the rafale are built: `docs/uniform-notes-french.md`,
  `docs/fr75-drill.md` (which ranks what to build next).
- Millièmes on the collimator's deflection drum (waiting for a sourced definition: `docs/nation-survey.md`).
- Fauchage (sweeping fire) and the French fire discipline.

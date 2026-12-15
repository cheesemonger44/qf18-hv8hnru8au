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

## How the gun rides on the cradle and is tied to the recoil (checked 14 Dec 2026)

From KELLY-1920 ch. VI: in battery and in travel the gun lies on the cradle by its **jacket**; on firing it
recoils on its **jacket rollers** along the **lower slides** on the cradle's upper part, and as they run off,
the **muzzle rollers** come under the **upper slides**; inclined planes lift the rollers off the slides as it
returns, so the slides do not carry it at rest. The gun is tied to the recoil system by the **recoil lug under
the breech hoop**, to which the **piston rod** (24 mm) is fixed with a coupling key; the cylinders are bored in
the cradle and stay with it.

The model had the gun floating: the jacket 7.7 cm above the cradle's top, the rollers 7.5 cm above the lower
slides, the trunnions 3 cm above the cradle, the muzzle rollers 2 cm into the upper slides, and the piston rod
drawn only in the cutaway, 4 cm below the lug, so the gun ran back 1.20 m with nothing joining it to the
cradle. Now (measured by casting rays through the model): the cradle's top is at the jacket's underside, the
lower slides 1 mm under the rollers, the upper slides on the muzzle rollers, the trunnions in the cradle's
sides; the lug comes down from the breech hoop to the rod, and the rod is always drawn, so it is seen drawn
out of the cradle's rear as the gun recoils. At 18° and full recoil the lug clears the trail by 2.5 cm.

**ASSUMED:** the cradle's top stepped down 3 cm for its last 16 cm, under the locking and breech hoops; the
lug's depth and section; the slides' sections; the rollers 1 mm clear of the slides in battery. The coupling
key is not drawn.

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

## Gas shell (obus spéciaux), 1916

The French called their chemical shells *obus spéciaux* and numbered them by their filling. Researched
14 Dec 2026. The French notices on them (the *Conférence sur les obus spéciaux* of 1917, the marking
instructions) were **not read**; what stands in for them is below. Grades as in
`docs/french-artillery-sources.md`.

| Key | Source | Grade | What it gave |
|---|---|---|---|
| LEPICK-2017 | O. Lepick, "France's Political and Military Reaction in the Aftermath of the First German Chemical Offensive in April 1915", in B. Friedrich et al. (eds), *One Hundred Years of Chemical Warfare* (Springer, open access, 2017), pp. 69–76: [link.springer.com](https://link.springer.com/chapter/10.1007/978-3-319-51664-6_5) | C (cites the SHD files) | The *obus n° 1*; the hydrocyanic-acid shells held back until Verdun |
| JOHNSON-2017 | J. A. Johnson, "Military-Industrial Interactions in the Development of Chemical Warfare, 1914–1918", same volume, pp. 135–149: [link.springer.com](https://link.springer.com/chapter/10.1007/978-3-319-51664-6_8) | C (after Lepick, *La Grande Guerre chimique*, 1998, pp. 113–119, and Haber, *The Poisonous Cloud*, 1986) | The 75's phosgene shell first fired at Verdun from February 1916; Table 1, the order the agents came in |
| GDG-SUB | guerredesgaz.fr, "Artillerie française – Substances": [guerredesgaz.fr](http://www.guerredesgaz.fr/Agression/artillerie/francaise/Substances/Substances.htm) | C/D (a specialist site working from the SHD files, unit diaries and private papers; its own sources not always given) | The numbers and fillings; the first firings; targets; the 120 and 155 later; a 75 gas shoot of December 1915 in detail |
| GDG-MUN | guerredesgaz.fr, "Les munitions chimiques françaises": [guerredesgaz.fr](http://www.guerredesgaz.fr/Artillerie-francaise-munitions.php) | C/D (quotes the marking instruction without its date) | The shells used, bursters, the filling works, the markings |
| FRIES-1921 | A. A. Fries and C. J. West, *Chemical Warfare* (McGraw-Hill, 1921): [archive.org chemicwar00frierich](https://archive.org/details/chemicwar00frierich) | B (American, 1917–18) | Phosgene by weight in the 75 mm and 155 mm shells filled in the United States; how a non-persistent gas was fired |
| BOCN | British Ordnance Collectors Network forum, "French 75mm gas shells" and "French 75mm gas shell colours" (2020–22): [bocn.co.uk](https://www.bocn.co.uk/threads/french-75mm-gas-shell-colours.105045) | D | Collectors agreeing with GDG-MUN on the paint; "n° 5 CO" read as 75% phosgene, 25% tin tetrachloride |

### What the sources say

- **Numbers and fillings.** *N° 1* was carbon tetrachloride (as LEPICK-2017 has it): more than 420,000 were
  fired in Champagne in September 1915 and then dropped as almost harmless (LEPICK-2017 p. 74; GDG-MUN).
  *N° 4*, **vincennite**: hydrocyanic acid with arsenic trichloride, tin tetrachloride and chloroform, in
  the end 50/30/15/5 (GDG-SUB). *N° 5*, **collongite**: phosgene, named after the Collonges works at Lyon
  that made it, mixed with tin tetrachloride (*opacite*) as a smoke that weighed the vapour down and showed
  where the rounds fell (GDG-SUB; GDG-MUN; BOCN gives 75/25). In 1915–16 only these two could go straight
  into the steel shell; the others needed glass linings, ready only at the end of 1916 (GDG-MUN). N° 5 was
  the filling the French artillery fired most in the war (GDG-SUB).
- **When.** The phosgene shell was filled from the end of summer 1915 (the Aubervilliers fort, cooled below
  −15 °C, from late August 1915: GDG-MUN). Its first firing is usually put on **21 February 1916 at Verdun**
  (Hanslian, *Der chemische Krieg*, 1927, as GDG-SUB reports); JOHNSON-2017 (p. 142) has the 75s' phosgene
  shells held in stock until "the German offensive against Verdun beginning in February 1916", when they
  took the Germans by surprise. GDG-SUB argues for an earlier use: a 75 shoot of at least 6,000 n° 5 rounds
  at the Hartmannswillerkopf on **21 December 1915**. Either way, by the Verdun of 1916 the 75s had it.
  Vincennite was first fired on **1 July 1916** on the Somme (GDG-SUB; JOHNSON-2017 Table 1: "July:
  hydrogen cyanide"); LEPICK-2017 (p. 74) says instead that the hydrocyanic shells were first used at
  Verdun in February 1916 (citing a GQG message of 18 Feb 1916). **Not settled.**
- **The heavies.** The 75 came first because the French had few heavy guns in 1915 (JOHNSON-2017 p. 142).
  "The calibres of 120 and 155 mm were certainly introduced after August 1916" (GDG-SUB, our translation). The
  shells filled included the 155 mm steel shell mle 1890 and 1890/1914 (GDG-MUN): the *obus allongé* the
  de Bange and the Rimailho fire here. The 155's own gaine, for its 63 mm eye, came in November 1916 (GDG-MUN).
- **The shell.** The 75's was the H.E. shell (mle 1900 or 1915) with a small burster: 25 g of melinite in
  the gaine against the half litre of liquid of the n° 4 (GDG-MUN). The heavies' gaines took 60 or 90 g of
  melinite, the 155's special gaine 190 g (GDG-MUN). Filled in the United States in 1918, a 75 mm shell held
  1.32 lb (0.6 kg) of phosgene and a 155 mm shell 11 lb (5 kg) (FRIES-1921 p. 58: their shells, not the
  French of 1916).
- **Markings** (GDG-MUN, quoting a French instruction; BOCN): special shells painted **green**; **one white
  band** for a non-persistent toxic that hangs as a mist (n° 4B, 5, 8), two for one that is a true gas
  (n° 4); orange bands for persistent ones; the **number on the ogive**, repeated on the base, the case and
  the 75's cartridge; under it the initials of the fillings; a third line the filling works and the date.
  The instruction speaks of shells filled before 1 January 1918, so it was in force by 1918; **what the shells
  of 1916 bore is NOT FOUND**.
- **Use.** Their targets were often the enemy's batteries, "neutralised in many cases" (GDG-SUB). The shoot of
  December 1915, from the papers of the groupement's commander and the unit diaries (GDG-SUB): one battery of
  75s, all four guns at **10 rounds a minute for 5 minutes**, the cloud formed by the third minute over a
  square of about 200 m; then kept up by two guns in turn at 10 a minute (8 on average); 2,000 rounds in 2½
  hours, and the next battery 1,500 more; the gas fire stopped a quarter of an hour before the assault.
  Six other 75s fired special shell on the German batteries. FRIES-1921 (pp. 397–398, American doctrine of
  1918–21): a non-persistent gas such as phosgene must all be fired within two or three minutes, best by night.

### What is modelled

- **The 75** (`src/guns/fr75.js`, `src/fr75.js`): Shrapnel, H.E. or **Gas** in the Laying panel and on the fire
  plan's card. The round is the H.E. shell painted green with one white band, with the H.E. shell's
  percussion fuze and flown by its table (the band's place, the shade of green and the fuze **ASSUMED**; the
  number on the ogive is not drawn). The load caption reads "Obus spécial n° 5, fusée instantanée — Chargez !";
  the order, "Obus spéciaux" (**ASSUMED**: `docs/fr75-drill.md`).
- **The 155 L and the 155 C** (`src/heavies.js`, `src/heavy/bange155.js`): **Obus n° 5** beside the obus
  allongé, the shell green with a white band. Right for Verdun only from the autumn of 1916, after the
  sources' "after August 1916"; the map has no date, so it is offered.
- **The burst** (`src/effects.js`, as the British gas shell's): a dull pop, a squat white puff, and a low cloud
  that spreads and drifts with the wind for about 40 s. Its size **ASSUMED**: the 75's against the 4.5-in's by
  the cube root of the shells' weights (5.3 kg against 15.9: 0.7); the 155s' as the 6-in's (a shell of much
  the same weight). Craters as small: **ASSUMED**. The cloud lasts the same for every size, and phosgene's
  own look (all but colourless) is as the British note in `src/effects.js` says.

### Not done

- The n° 4 (vincennite, two white bands), and any number or letters on the ogive.
- The gas shoot as fired: the first five minutes of rapid fire to make the cloud, then two guns keeping it up.
  The fire plan's rates are the H.E. ones.
- What the gas does to the men and horses at the target, and the German batteries' masks.

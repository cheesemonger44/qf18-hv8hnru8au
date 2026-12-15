# The weather and the fall of shot: the corrections of the moment

Work of 14 Dec 2026. The brief: make the wind, the air's temperature and barometer (its density) and the
charge's temperature move the fall of shot by the right amounts for each gun, and show the battery applying
(or not) "the corrections of the moment", British and French, in the Your gun panel. What the code already
did, what changed, what it rests on; what is ASSUMED is marked so.

The code: src/air.js (the standard day, density, the charge), src/wind.js (the wind), src/ballistics.js
(`fly`, `dayEffect`), src/piece.js (`aim`) and src/heavies.js (`lay`) for the laying, src/main.js
(`syncMoment`, the air and wind section of the Weather panel).

## Sources

| Key | Source | What it gave |
|---|---|---|
| BA-METEOR | britishartillery.co.uk, "Fire control: meteor" ([page](https://www.britishartillery.co.uk/fc_meteor.htm)), a specialist history site | The British standard day (60°F, 30 in, no wind); range-table "basic data" for the corrections from 1915; meteor telegrams to the artillery in France from 12 April 1916 (wind in ft/s and direction at 2,000 and 4,000 ft), air temperature added August 1916, three a day from January 1917; from 2 March 1917 six a day, by the shell's time of flight (7, 10, 20, 30, 40, 50 s); batteries read their own barometer until March 1918. Wind weighted as an "equivalent constant wind" only from mid-1918. "Correction of the moment" the British name. |
| AF-1918 | *Artillery Firing*, War Dept Document 808 (June 1918), translation of the French *Instruction sur le tir d'artillerie* (1917): [archive.org artilleryfiring00statgoog](https://archive.org/details/artilleryfiring00statgoog) | par. 15: the mil (millième) 1/6400 of a circle. par. 29, 43: the tables' standard, a litre of air weighing 1.208 g at the battery (15°C, 750 mm, relative humidity ½); the correction from the difference in milligrams. par. 44: the ballistic wind from the stations, its longitudinal and lateral components, range and deflection corrections from the tables. par. 47: the powder's temperature, dV = k·V₀·dt from 15°, k "ordinarily .001". par. 174–176, 190–192: "the conditions of the moment", collected just before opening fire: the lateral wind added to the deflection; the range corrected for the litre of air, the longitudinal wind, the shell's weight and the powder. App. 4: army and corps meteorological stations; temperature and barometer for the region's mean altitude; ballistic wind for maximum ordinates of 500 m to 5,000 m; data every four hours, day and night; the barometer falls 0.09 mm a metre of height. |
| RT-1917 | *Range Tables for French 75-mm Gun, Model 1897*, Supplement I to Form 983 (French Ministry of Armament, 25 Aug 1917; US reprint 1918): [archive.org cu31924032188868](https://archive.org/details/cu31924032188868) | Table VII's charts: the range variation for the weight of a litre of air, the longitudinal wind, the muzzle velocity and the shell's weight. Worked example, shrapnel at 6,500 m: +80 mg → about −165 m; −7 m/s of velocity → about −65 m. |
| NORDMANN-1917 | C. Nordmann, "La préparation du tir de l'artillerie", *Revue des Deux Mondes* 1917, t. 39: [Wikisource](https://fr.wikisource.org/wiki/Revue_scientifique_-_La_Pr%C3%A9paration_du_tir_de_l%E2%80%99artillerie) | The French tables for 15°C and 750 mm (1,208 mg the litre); the velocity up about a thousandth for each degree above 15°C; a wind of 10 m/s moves the 75's range about 150 m at 5,000 m and 330 m at 8,000 m; temperature and pressure act on range only, the wind on range and line. |
| TM6-215 | US War Dept, TM 6-215, *Abbreviated Firing Tables* (75-mm gun M1897, H.E. shell Mk I, 1,784 ft/s; later than the war): [govinfo](https://www.govinfo.gov/content/pkg/GOVPUB-W-ffa0bf85457422dc46c7463809b99c1b/html/GOVPUB-W-ffa0bf85457422dc46c7463809b99c1b.htm) | A cross-check by the 75's later American table, per unit: density +1% −10 / −15 / −19 yds at 3,000 / 4,000 / 5,000 yds; a 1-mph rear wind +2.3 / +4.1 / +6.2 yds; a 1-mph cross wind 0.2 / 0.3 / 0.4 mil; powder 40°F against 70°F, −22 ft/s. |
| RT60-AWM | The 60-pr's range tables, 1916–18 (docs/research-60pdr.md) | The cordite's temperature: 12.3 f.s. for each 10°F on 2,080 f.s. |

Not found: the 18-pr's or 4.5-in's own correction figures (yards per inch of barometer, per 10°F, per mph of
wind), the 1917 GHQ instructions on the meteor telegram, and *Field Artillery Training* 1914's text on
corrections. *Field Artillery Notes No. 2* (War Dept, May 1917) is a scan that could not be read here.

## What the weather already did (before this work)

- **The shells flew through it.** Every round, field and heavy, was flown (src/effects.js) through the wind
  aloft as it was at that moment (wandering and gusting, src/wind.js), with the drag scaled by the air's
  density against the standard (`AIR.rho`) and the muzzle velocity by the charge's temperature (`AIR.mvF`).
  Shrapnel kept its time fuze, so in thin air or a following wind it burst further on and higher.
- **The guns were laid for it**, with *Corrections of the moment* on (the default, in Weather › Air and
  wind): each gun (src/piece.js, `aim`) and each heavy battery (src/heavies.js) solved for the elevation and
  line that put a round, in the last *reported* wind and air, where the table puts it on a standard day; a
  field gun allowed for its own muzzle velocity (calibration) too. The report came every 2½ minutes, so the
  allowance was always a little out of date; moving a slider was a new report at once.
- **What was missing:** nothing on the gun's own panel said what the correction was, in the battery's own
  terms; the French maps used the British standard day (60°F, 30 in) and the British charge figure; the
  Weather panel's note gave the air's effect alone, in yards.

## What changed

- **The standard day is each army's own** (src/air.js): the British 60°F and 30 in (BA-METEOR); the French
  15°C and 750 mm, a litre of air 1,208 mg (AF-1918, NORDMANN-1917). The density the shells feel is taken
  against it, so a French battery on a 750-mm, 15°C day needs no correction.
- **The charge's temperature:** the French a thousandth of the velocity a °C (AF-1918 par. 47); the British
  12.3 f.s. a 10°F on 2,080 f.s. (RT60-AWM), taken for the 18-pr and 4.5-in too (**ASSUMED**; it was
  0.075% a °F, unsourced). The charges are still taken to be at the air's temperature (**ASSUMED**: both
  armies took the powder's own where they could).
- **The barometer at Verdun:** the map's climate gives the batteries, some 280 m up on the heights, a
  barometer about 25 mm below the sea's (AF-1918's 0.09 mm a metre; the 280 m **ASSUMED** for the ravines),
  so the default weather reads about 738 mm, near the tables' 750. The barometer is shown in millimetres on
  the French maps.
- **The line in your orders** (index.html `#corr-note`, `#hv-corr` for a heavy piece; src/main.js
  `syncMoment`): the correction of the moment for the battery's orders, from the last report, under the
  line of fire. It is what the reported wind, air and charge would do to a standard gun's round laid by the
  table (`dayEffect`, src/ballistics.js), reversed:
  - British: a range in yards (to 25) and a switch in minutes (to 5′): *Corrections of the moment: +75 yds,
    10′ left, for the wind 14 mph from the WSW, 41°F, 29.60 in.*
  - French: metres (to 25) and millièmes (1/6400, AF-1918 par. 15), the air as the weight of a litre:
    *Corrections du moment: +50 m, 4 millièmes left, for the wind 6 m/s from the WSW, 18°C, 738 mm (a litre
    of air 1,183 mg).*
  - With corrections off: *not applied: laid by the table alone, the rounds fall about 75 yds short, 10′
    right*, in the warning colour. Its tooltip says where the figures came from.
  - One toggle, as before, in Weather › Air and wind; no second control on the gun panel (the line states
    which way the battery is laying). Each gun's own calibration is not in the line: it was a correction
    of the gun, not of the moment.
- The heavy battery's note no longer says "Corrected for the wind and the air": its own line gives the figures.

## How the model's amounts compare

Measured with `fly` in the page (the drag a square law, calibrated per charge to the tabulated maximum
range; uniform wind aloft):

| Check | Source | Model |
|---|---|---|
| 75 shrapnel, 6,500 m, litre of air +80 mg | RT-1917: about −165 m | −213 m |
| 75 shrapnel, 6,500 m, −7 m/s | RT-1917: about −65 m | −83 m |
| 75, a litre of air +100 mg (8.3%), at 4,000 / 2,000 m | Bulletin de renseignements de l'artillerie 1917 (seen only in a search summary): −122 / −48 m | −117 / −35 m (shrapnel), −106 / −29 m (H.E.) |
| 75 H.E., density +1%, at 3,000 / 4,000 / 5,000 yds | TM6-215: −10 / −15 / −19 yds | 18-pr H.E. −8 / −13 / −19 yds; 75 H.E. about the same |
| A 10 m/s wind along the line, 75 at 5,000 m | NORDMANN-1917: about 150 m; TM6-215 about 140 m | 76 m (H.E.), 95 m (shrapnel) |
| A cross wind of 1 mph, 75 at 5,000 yds | TM6-215: 0.4 mil | 0.4 millième (H.E.) |

So density, the charge and the cross wind come out about right (the long-range shrapnel some 25–30% high);
**the range wind's effect is about two-thirds of the tables'**. A square-law drag gives too short a time of
flight at the longer ranges, where the real shell is slowed most near the speed of sound; the tables'
ballistic wind is also weighted towards the top of the trajectory, where it blows harder than the uniform
"wind aloft" here. Left as it is: changing the field guns' drag law would change every range table, fuze and
time of flight in the demonstration.

## Checked in the app

See the report of 14 Dec 2026 (the figures measured by the debug hooks): on the downs (18-pr) and at Verdun
(75), with the wind steady, each change of wind, temperature and barometer moved the bursts of a gun laid
without corrections by the amount the line predicted, and with corrections on brought them back on the
point the table puts them.

## Not done

- The 1917 telegram's wind by time of flight (7 to 50 s) and the French ballistic wind by maximum ordinate:
  the wind here is one wind aloft for every trajectory.
- The shell's weight (the 75's crosses, the British shell weights) and each lot's powder: not modelled.
- The powder's own temperature, apart from the air's (in the limbers, in the sun, in a dugout).
- With corrections off, "short" and "over" are of the table's point, not of the target; the observers'
  corrections (src/ops.js, src/fireplan.js) still bring the rounds on, as a registration did.

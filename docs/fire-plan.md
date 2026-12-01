# The fire plan: notes, sources and assumptions

The *Fire plan* panel (src/fireplan.js) puts every battery on the line on one board, the brigade's four and
the corps' two heavy batteries, each with its own target, shell and rate of fire. Built 1 Dec 2026, after a
review of the demonstration as a whole: the controls had been built round one gun, and the line could not
be engaged at once, every battery on its own target.

What is from a source and what is assumed:

## The orders

- **"Battery fire, n seconds"** and **"Gun fire"** are the fire orders of *Field Artillery Training* (1914):
  in battery fire the guns fire in turn from the right at the interval ordered; in gun fire each gun fires as
  fast as it can be served, independently. Already used for the field batteries (README, *Fire*).
- **The intervals offered** (field: 30 s or 5 s; 4.5-in: 1 min or 10 s; heavies: 2 min or 20 s) are ASSUMED,
  chosen for the demonstration. A battery can fire no faster than its detachments load and lay, which the
  drill sets (src/piece.js; src/heavy/drill6.js, drill60.js).

## The map table

Redrawn the same day after the user found the first map "basic, difficult to understand and cheap" and the
row of forms per battery unfriendly: the map is now drawn as a trench map (below) and fills most of the
screen, and the batteries are a short list beside it, with the controls only for the one chosen.

- **Woods, houses, roads, railways:** from the ground itself (src/landscape.js's field layout, the village's
  own houses in src/village.js, the rear's light railway and track in src/maps.js), so the map shows what
  the scene shows.
- **Traverses** on the fire trenches and the **communication trenches** follow the conventions of the
  British sheets; their exact courses are the scene's own.

- **The enemy's trenches in red, our own in blue:** as British trench maps of 1915–17 printed them (later
  sheets often left our own trenches off for security). The colours of the batteries are the
  demonstration's own.
- **1,000-yd squares:** the trench maps' squares were 1,000 yds, numbered 1 to 36 within lettered 6,000-yd
  squares. The numbering is drawn; the lettering is left off (the sheet and its letters would be invented).
- **Contours** every 5 m (2 m on the flat farmland), from the ground itself (src/ground.js).

## The fall of shot and the correction

The mean of the battery's last four rounds against its target, along its line of fire from the battery's
centre: over or short, left or right, and the correction an observer would send (add or drop, right or left).
It is the same rule the observation posts use (src/main.js, *correction*): shrapnel is meant to burst 50 to
100 yds short of the target, so about 70 yds short counts as on it. On the board the fall is plotted from
where the rounds really fell; it does not model what an observer could or could not see (the observation
posts do: the lie of the ground, mist, haze and dust).

## What the fire has done

All ASSUMED: chosen so that the effect builds visibly over a few dozen rounds. None of the thresholds is
from a source.

- **Wire** is counted cut by shrapnel bursting low (under about 14 m) and up to about 100 m short of the belt,
  within 70 m of the target's point along it; the percentage is 1 − e^(−score/40). The principle is from the
  practice of 1916, when the 18-pounders cut wire with shrapnel and H.E. did little to it until the
  instantaneous fuze (No. 106) of 1917; the figure is not.
- **The hostile battery** is counted silenced when the H.E. falling within 30 m of its guns, weighted by the
  shell (18-pr 0.3, 4.5-in 0.55, 60-pr 0.8, 6-in 1.2), reaches 8. "Silenced" meant the enemy's guns stopped
  firing, not necessarily destroyed.
- **Trenches and the machine-gun post:** rounds of H.E. within 12 m, or shrapnel bursting within 40 m.
- **The infantry company:** the men hit, from src/infantry.js as before.
- **The village:** the share of its houses still standing (whole or with the roof holed). A shell bursting
  among them may knock a house down a stage (roof holed; roof gone and walls broken; rubble), more likely
  the heavier the shell and the nearer: the odds are ASSUMED. The church stays as it is.

## The fire plans

Four plans of the kind a corps or division ordered in 1916: the tasks are typical, not a particular day.

- **Bombardment:** in the bombardment before an attack, the 18-pounders cut the wire with shrapnel, the
  howitzers (field and heavy) broke in the trenches and strong points, and the heavy guns fought the
  enemy's batteries. That division of the work is the practice of 1916 (*Military Operations, France and
  Belgium, 1916*, Vol. I, the Official History, on the Somme bombardment); which battery takes which target
  here is the demonstration's.
- **Zero hour:** the creeping barrage (already modelled, src/barrage.js) with the 4.5s on the support
  trench beyond it, the 6-in on the second line and the 60-pounders on the hostile battery, to keep it from
  firing on the attack. Howitzers firing on trenches beyond the barrage, and counter-battery fire during the
  assault, are from the same practice; the allotment is ASSUMED.
- **Counter-battery:** the heavies (and D Battery) on the hostile battery.
- **Harassing fire:** slow fire by night on the places the enemy must use, the track his reliefs and
  rations come up, the village, the camp and the railhead. The tasks are typical; the rates are ASSUMED.

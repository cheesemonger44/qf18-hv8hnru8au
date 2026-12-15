# The 75's drill and doctrine: how it differed from the 18-pr's

What the French detachment did at the 75 in 1916, set against the 18-pr's drill as the project already
models it (src/crew.js, src/piece.js; docs/fire-plan.md), and what of it is built. Source keys are those of
docs/french-artillery-sources.md, plus one:

| Key | Source | Grade | What it gave |
|---|---|---|---|
| WFR-75 | Wikipédia, "Canon de 75 mm modèle 1897": [fr.wikipedia.org](https://fr.wikipedia.org/wiki/Canon_de_75_mm_mod%C3%A8le_1897) | D | The posts: tireur seated right, pointeur seated left, chargeur behind the pointeur, the caisson on the left of the gun, tipped up, with the déboucheur and two pourvoyeurs behind it; 20 rounds a minute possible, about 6 sustained |

The French drill book itself (the *Règlement de manœuvre de l'artillerie de campagne* and the *Manuel* for
the matériel de 75) was **not read** (Gallica refuses automated access). GONDRY-1918, written by a French
instructor teaching the 75 to the Americans, stands in for it, with the 1917 *Instruction sur le tir*
in its US translation (AF-1918). Every estimate is marked **ASSUMED**.

## The differences, point by point

1. **The detachment and its names.** Chef de pièce and six: pointeur, tireur, chargeur, déboucheur, two
   pourvoyeurs (GONDRY-1918 p. 58; MUSEE-75 p. 2). The 18-pr has a No. 1 and Nos. 2 to 6. The model keeps
   six men at every gun, so the 75 has **one pourvoyeur**, not two.
2. **Two layers, both seated.** The pointeur sits on the left axle seat and lays for line and angle of site
   with the collimator; the tireur sits on the right seat, lays for range on the range drum, opens and closes
   the breech and fires ("enfourcher le siège de droite", GONDRY-1918 p. 59; HOA-1920 pp. 86, 90; WFR-75).
   On the 18-pr the layer (No. 3) kneels on the left and fires the gun, and No. 2 stands at the breech.
3. **The loader stands, left and rear of the breech,** and is handed each round by the man at the
   débouchoir, who stands beside him (GONDRY-1918 pp. 59–60, quoting the US *Provisional Drill and Service
   Regulations* for the 75, vol. III §915; WFR-75). On the 18-pr No. 5 sets the fuze and No. 4 carries the
   round in from the wagon.
4. **The caisson tipped up as a shield,** on the gun's left, its lids up and its rounds lying flat to the
   men behind it, the débouchoir between its two compartments; 72 rounds (ENG-1915 pp. 9–12; GONDRY-1918
   pp. 46, 48; MUSEE-75; WFR-75). The model's 18-pr takes its rounds from the ammunition on the gun's right.
5. **The débouchoir,** a fuze setter on the caisson: the range set on its dial, the round pushed nose-down
   into a cup, and a lever pressed "brusquement et à fond" to punch the fuze's powder ring (ENG-1915
   pp. 10–11; GONDRY-1918 pp. 46–47). The orders name its **correcteur** with the range (AF-1918 par. 197).
   The 18-pr's No. 5 turns the fuze by hand with a fuze key to the length called.
6. **Four-gun batteries, groupes of three** (MUSEE-75; CHARENTE, D). The British battery of the model has
   four guns too, in brigades of four batteries (src/positions.js).
7. **Rafales.** Volleys of 2 or 3 rounds a gun, battery salvos at 5-second intervals (AF-1918 pars. 207,
   212). On test the gun fired 30 rounds a minute (HOA-1920 p. 80), 20 in theory and much less in practice
   (MUSEE-75 p. 2); 6 a minute advisable in US service (TM9-305 par. 4b). The 18-pr's fire orders are
   battery fire at an interval, or gun fire (docs/fire-plan.md).
8. **Fauchage (sweeping).** Traversing the carriage along its axle a set number of turns of the handwheel
   between rounds, to spread the fire across the target: "Par trois — Fauchez!", "Fauchez double", "Tir
   progressif" (GONDRY-1918 p. 61; AF-1918 glossary). The 1917 zone fire: 80 rounds a hectare for the 75,
   range bounds of 25 m (AF-1918 pars. 257–262).
9. **Millièmes and the goniomètre.** Angles in millièmes (6° ≈ 100 French millièmes, KELLY-1920 ch. VI;
   HOA-1920 p. 90), laid from the battery's goniomètre-boussole (AF-1918 pars. 145–146). The 18-pr lays in
   degrees and minutes with a dial sight.
10. **The words of command.** The sight set by plate and drum: "Plateau 0, tambour 100, pointez!"; the
    order with the corrector: "Correcteur 18 — Par la droite — Par batterie — 3.000"; corrections by the
    range alone, "3.200"; "Feu!"; "Abattez" (GONDRY-1918 pp. 60–61). Range in metres, written with a point.
    No. 1 of the 18-pr gives "Ready" and signals with his arm before "Fire".
11. **No reduced charge in 1916.** The 75's reduced-charge round came only in March 1917; Malandrin discs
    under the fuze curved the trajectory instead (GASCOUIN-1920 pp. 113, 118–119, 145, 194).

## What is built

- **Dress**: docs/uniform-notes-french.md.
- **Names**: the detachment is named and captioned by its French titles (`roleNames('fr75')` in
  src/crew.js); the 18-pr and howitzer keep Nos. 1 to 6.
- **Pointeur** seated on the left seat, his eye at the collimator, his right hand on the traversing or
  angle-of-site handwheel, his left on his thigh (point 2).
- **Tireur** seated on the right seat, turned in towards the breech: the range handle, the breech lever
  (open and close), and the firing pull, his hand out to the right of the hammer, where a lanyard would be
  (point 2). **ASSUMED**: the firing by a lanyard pull from the seat (TM9-305 describes a lanyard for the
  US gun); the lanyard itself is not drawn.
- **Chargeur and déboucheur**: in rapid fire ("Keep firing") the déboucheur brings the next round up while
  the gun is still recoiling and hands it to the chargeur, who stands left and rear of the breech and
  loads it as the breech opens (point 3). A round every **4.9 s** in the browser, about **12 a minute**, the
  18-pr's 9–10 s unchanged. Spec field `handOff` in src/guns/fr75.js; `fetchRound()` and the quick
  `carryIn` in src/piece.js. **ASSUMED**: the timings, and that the chef de pièce lets the loaded gun wait
  open, not closed, between orders.
- **Words**: the chef de pièce gives the ammunition and range in French ("Obus explosifs — 3.200 !"), the
  corrections as the range alone, and "Feu !", spoken with a French voice; no arm signal, no "Ready". The
  men do not answer. **ASSUMED**: the gas shell's word ("Obus spéciaux"), the chef de pièce's post (the
  18-pr No. 1's place), and that the detachment works in silence.
- **Not yet French**: the command post, O.P., telephonist and brigade staff still speak English; the
  ammunition still comes from the British wagon on the gun's right; the angles are in degrees.

## Worth building next, ranked

| # | What | Size | Why |
|---|---|---|---|
| 1 | The caisson tipped up on the gun's left, with the débouchoir; the déboucheur and pourvoyeur working behind it and the round coming from the left (points 4, 5). **Changed (15 Dec 2026):** the caisson was built on the gun's left, then moved back behind the pit, as at a position held for weeks the rounds were kept in niches (src/emplacements.js); the gun's left is the drill for open warfare (`buildCaisson75`, src/fr75.js: body, armoured floor to the front, doors open, 72 rounds in two compartments, the débouchoir on the partition; every size **ASSUMED** from photographs); the detachment still takes its rounds from the ready-use row on the right | medium–large: a new model (no sourced dimensions: **ASSUMED** from photographs), ammunition slots on the left, and the carry path moved | The single most visible difference at the gun, and the reason the 75's service is fast |
| 2 | Rafales and fauchage as fire orders: "Par trois", "Fauchez", with the pointeur turning the handwheel between rounds (points 7, 8) | medium: a French fire-order list in fireplan.js and a deflection step per round | The point of the chapter: how a 75 battery put its fire on an area |
| 3 | Millièmes: `fmtAngle`'s second system, the collimator's drum and the orders in millièmes (point 9) | medium: the angle helpers and the laying panel (docs/nation-survey.md) | Every French order and correction is in millièmes |
| 4 | French words for the command post, O.P., telephonist and groupe, and French battery and groupe names (points 6, 10) | small–medium: text tables per nation | Removes the English that is left on the French map |
| 5 | A seventh man, the second pourvoyeur (point 1) | medium: the detachment is six everywhere | Completes the detachment |
| 6 | A visible lanyard from the hammer to the tireur's hand | small | Shows how he fires from the seat |
| 7 | The goniomètre-boussole laying the battery parallel (point 9) | medium | The French counterpart of the director tour |

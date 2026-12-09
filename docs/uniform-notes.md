# The gunners' uniforms, 1916–17: notes and sources

Working notes for the dress of the Royal Field Artillery's men in `src/soldier.js` (the figure) and
`src/crew.js` (`KINDS`: who wears what). For each detail: where it came from. Anything not found in a
source is marked **ASSUMED**.

Source quality, best first: (A) museum objects; (B) period orders and newspapers, as reported; (C) secondary
summaries, collectors' and re-enactors' pages and forum discussion, used where they agree with each other.
No clothing regulation or War Office pattern was found online, so most of what follows rests on (C).

## Sources

| Key | Source | Grade | Used for |
|---|---|---|---|
| GAV | Garrison Artillery Volunteers, "WW1" (<https://thegarrison.website/ww1-section>) | C | the R.F.A. "classed as mounted troops", equipped as the cavalry and R.H.A.: riding breeches, puttees, boots; the 1903 bandolier |
| FFW | "1902 Pattern Service Dress Uniform (Other Ranks)", Football and the First World War (<https://footballandthefirstworldwar.org/?p=18000>) | C | the tunic: stand-and-fall collar, five brass buttons, pleated breast pockets with buttoned flaps, two skirt pockets with flaps, reinforced patches over each shoulder; the 1914 simplified pattern (no pocket pleats, no shoulder patches); mounted units' breeches "lined on the inside leg and tightly-laced below the knee" |
| PUT | Wikipedia, "Puttee", and Great War Forum, "Up or down?" and "Puttees for RGA mountain batteries" | C | mounted troops wound puttees from the knee to the ankle and tied the tapes there (a tie at the knee is worked loose by the saddle); dismounted troops from the ankle up, tied below the knee |
| AWM | Australian War Memorial, "Mounted Service pattern khaki breeches: Bombardier Klu, 1 Division Ammunition Column AIF" (C165097) and other mounted breeches in the collection | A | breeches for the artillery's mounted men; reinforcing panels inside the legs (in suede on some, the cloth itself on others) |
| WS | Wikipedia, "Wound stripe"; *The Spectator*, 15 July 1916 | B/C | the wound stripe, authorised in July 1916 (the order number is disputed), a vertical strip on the left forearm, one for each wound; gold braid at first, brass later |
| GC | Wikipedia, "Good Conduct stripe"; Great War Forum, "Inverted chevron left arm" | C | good-conduct badges: inverted chevrons (point up) on the lower left sleeve, worn only by corporals (bombardiers) and below |
| SGT | Great War Forum, "Artillery sergeants badges", with the collection notes it cites | C | the Royal Artillery sergeant's gun badge, worn above his three chevrons; in brass from October 1906 |
| LAN | Great War Forum, "Lanyard on left", "Soldiers' lanyards" | C | the gunner's white lanyard, worn on the left shoulder in the Great War (moved to the right later; when is disputed) |

## Modelled

- **Breeches** for the men (`mounted`, the default): flared over the thigh below the tunic's skirt, the
  cloth doubled inside the knee, tight below it under the puttees (GAV, FFW, AWM). Trousers and infantry
  puttees remain for any figure given `mounted: false`. **ASSUMED**: the flare (at mid-thigh up to 3 cm further out
  at the side than the trousers were), and the doubling in the breeches' own cloth rather than suede.
- **Puttees** wound from the knee down, each turn overlapping the one above, so its upper edge stands
  proud; the tapes wound twice round the ankle and tied on the outside (PUT).
- **The 1902 tunic**: rifle patches doubled over the front of each shoulder, stitched round; box-pleated
  breast pockets (FFW). **The 1914 tunic** on some men: plain pockets, no patches (FFW). **ASSUMED**: the
  patches' outline (from the collar out to the arm and about 7 cm down the chest), and which men wear which
  pattern (Nos. 2 and 5 and the brigade signaller the 1914 one).
- **Buttons**: the front buttons about 21 mm across, the pockets' and shoulder straps' about 15–17 mm.
  **ASSUMED** (the earlier model's were smaller and hardly showed).
- **Collar badges**: the grenade as a ball with its flames above. **ASSUMED**: the shape, simplified (no
  scroll), about 2½ cm high.
- **The sergeant (No. 1)**: three chevrons point down, half way up the right arm (the earlier model's
  pointed up), and the brass gun above them (SGT); spurs, as a mounted N.C.O. **ASSUMED**: the chevrons on
  the right arm only (the sources found disagree whether they were worn on both), their size and spacing;
  the gun badge drawn as barrel, wheel and trail; the spurs (a steel band round the heel, a neck and its
  rowel, no strap).
- **Good-conduct chevrons** on the left forearm: No. 3 and No. 6 one each (GC). **ASSUMED**: who.
- **Wound stripes**: brass, upright, 5 cm, on the left forearm below any good-conduct chevrons; No. 4
  and the telephonist one each, on the spring and Palestine maps only (the summer map's day, 1 July 1916,
  is before they were authorised) (WS). **ASSUMED**: who.
- **Lanyard**: white cotton, soiled, round the left shoulder under the shoulder strap and down into the
  left breast pocket (LAN); Nos. 3, 4 and 6 and the brigade signaller, in tunics only. **ASSUMED**: who,
  and its course (the clasp knife on its end, in the pocket, is not shown).
- **Officers' spurs**: the battery officer, the majors and the colonel. **ASSUMED**.
- **Wear** (all **ASSUMED**): the cloth faded and greyed where it faces the sky, most across the
  shoulders; the ground of the map splashed up the boots and puttees and caked on the knee each man kneels
  on at his station (less on the other): dry brown dust on the summer map, grey chalky mud on the spring
  map, pale dust in Palestine. The officer's boots are kept cleaner.

## Not modelled

- Rank of the other men: the detachment's bombardier (two chevrons) is not identified.
- Overseas service chevrons (from late 1917, on the right forearm) and divisional or battle patches.
- The rear belt hooks of the 1902 tunic (under the belt), and the field dressing pocket inside it.
- The cloth's weave (Bedford cord breeches, serge tunic) beyond the shared cloth texture.

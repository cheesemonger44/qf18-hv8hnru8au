# French field gunners' dress, summer 1916: notes and sources

The dress of the 75's detachment and the battery staff on `?map=verdun`. It is switched on by
`NATION.id === 'french'` in `src/soldier.js` (`FR`), and the dress per man is set in `KINDS_FR` in
`src/crew.js`, so the British maps are unchanged. Same rules as docs/uniform-notes.md: every claim has
its source; every estimate is marked **ASSUMED**. Grades as in docs/french-artillery-sources.md: (A)
regulation or period handbook, (B) period book, (C) modern specialist work, (D) web summary, leads only.

The regulations themselves (the 1915 *descriptions d'uniformes*, the *Notice descriptive des nouveaux
uniformes* of 12 October 1916) were **not read**: Gallica refuses automated access. Read them first
when they can be opened by hand, with L. Vauvillier, "1915-1918 : la nouvelle tenue de l'artillerie
française", *Militaria Magazine*.

## Sources

| Key | Source | Grade | What it gave |
|---|---|---|---|
| LFV-H | *Les Français à Verdun 1916*, "L'uniforme : l'habit": [lesfrancaisaverdun-1916.fr/uniforme-habit.htm](http://www.lesfrancaisaverdun-1916.fr/uniforme-habit.htm) | C | The vareuse 1914 (9 Dec 1914: five buttons, two pockets with flaps) and 1915 (10 Oct 1915: lined, the pockets inside, no flap buttons); collar patches; the culotte under puttees; molletières wound up from the ankle and tied with a cloth tape; officers in leather leggings, boots or shaped puttees; the officer's light-blue tie, his tunic cut "à l'anglaise" and his baudrier; the linen *bourgeron*, much worn in the artillery |
| LFV-E | *Les Français à Verdun 1916*, "L'évolution de l'uniforme": [lesfrancaisaverdun-1916.fr/uniforme-evolution.htm](http://www.lesfrancaisaverdun-1916.fr/uniforme-evolution.htm) | C | Collar patches jonquille from 9 Dec 1914, light blue from 16 Apr 1915; the artillery officer's scarlet collar patches; the Adrian helmet adopted 21 May 1915, issued from mid-August, in all armies by 23 Dec 1915; the helmet cover given up on 3 Jun 1916 for matt paint, the repainting from Sept 1916; *chevrons de présence* (an upturned V in the colour of the galon) on the upper left arm, wound chevrons on the upper right; the M2 mask in its tin box |
| MA-U | Musée de l'Armée, fiche objet "Uniformes 1914-1918": [musee-armee.fr … MA_fiche-objet-uniformes-14-18.pdf](https://www.musee-armee.fr/fileadmin/user_upload/Documents/Support-Visite-Fiches-Objets/Fiches-1914-1918/MA_fiche-objet-uniformes-14-18.pdf) | C | Horizon blue adopted Aug 1915 and general by autumn 1916; molletières of 2.60 m in place of leather gaiters; the infantry belt with three pouches |
| SHD-A | Ministère des Armées, "Les uniformes de la Grande Guerre IV (artillerie)": [archives.defense.gouv.fr … IV (artillerie).pdf](https://archives.defense.gouv.fr/content/download/476501/7634003/file/Les%20uniformes%20de%20la%20Grande%20Guerre%20IV%20(artillerie).pdf) | D (read only as a search summary) | A gunner of the 47e RA in puttees, not the cavalry *jambières* |
| PM | Passion Militaria forum, "équipement artilleur": [passionmilitaria.com/t260727-equipement-artilleur](https://www.passionmilitaria.com/t260727-equipement-artilleur) | D (search summary) | The artillery badge on the Adrian helmet: crossed cannons with a flaming grenade |

## Modelled

- **Horizon blue** tunic (vareuse) and breeches for the chef de pièce, tireur and pointeur, the officers
  and the staff (LFV-H, MA-U). The 1915 tunic: no breast pockets, hip pockets with plain flaps, five
  buttons (LFV-H). **ASSUMED**: the shade (a dull grey-blue, faded), plain cloth shoulder straps, the
  buttons as dull metal.
- **The bourgeron** (linen fatigue smock, LFV-H) on the chargeur and the pourvoyeur in summer, and
  shirtsleeves on the déboucheur. **ASSUMED**: who wears which, and the bourgeron's shade (an
  unbleached, dirty linen); it reuses the tunic's geometry, with no collar patches, straps or
  chevrons.
- **Collar patches**: horizon blue with the regiment's number in scarlet for the men (LFV-E: light-blue
  patches from 16 Apr 1915); scarlet for the officers (LFV-E). **ASSUMED**: the number's colour on the
  men's patches, and the officer's patch shape.
- **Puttees** (molletières) for the men (MA-U, SHD-A); **leather leggings** for the chef de pièce and the
  officers (LFV-H). **ASSUMED**: that this chef de pièce, a mounted NCO, wears leggings.
- **Adrian helmet** for every man, painted matt (the cover was given up in June 1916, LFV-E), with the
  artillery badge (PM) and the crest. **ASSUMED**: everyone in a helmet at the gun; the paint's shade;
  the badge simplified to two crossed barrels, a ball and a flame; the crest's height and the brim's
  profile, drawn from photographs of surviving helmets.
- **Rank**: the maréchal des logis (chef de pièce) with a slanting gold galon on each forearm; officers
  with gold rings on the cuff, two for the lieutenant, three for the chef d'escadron, at most three
  shown for the colonel. **ASSUMED**: the NCO galon's place and slant, and the officers' ring spacing
  (the regulation was not read).
- **Chevrons de présence** on the upper left arm and **wound chevrons** on the upper right (LFV-E), gold
  for the NCO and dark blue for the men. **ASSUMED**: who has how many, and the colours.
- **Gas mask**: the M2 in its tin box, carried on the left hip on a strap (LFV-E). **ASSUMED**: the
  tin's size and where it is carried.
- **Equipment**: two leather belt pouches for the telephonist and the signaller in place of the British
  bandolier; the water bottle (bidon) in a blue cloth cover. **ASSUMED**: two pouches (MA-U gives three
  for the infantry), and the bidon's cover.
- **Officer**: light-blue tie and blue-grey shirt (LFV-H). **ASSUMED**: the shades.

## Not modelled

- The baudrier, the officer's sword and the mousqueton (the gunner's carbine).
- The capote (greatcoat), the bonnet de police and the béret: summer only.
- Fourragères and unit insignia beyond the collar number.
- Hair and moustaches: the British faces are used.

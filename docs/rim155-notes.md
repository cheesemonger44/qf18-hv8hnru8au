# The 155 C Rimailho mle 1904 TR (Verdun map)

The second French heavy piece: a battery of four on the Verdun map (`?map=verdun`, the **R** row in the gun
map), by the held fort. Built in `src/heavy/rim155.js`, served by `src/heavy/drillrim.js` and
`src/heavy/crewrim.js`, typed `rim155` in `src/heavies.js`. The case for it: the first quick-firing heavy
howitzer in any army (1904), with a recoil brake and a breech that opened itself, beside the de Bange of 1877
that ran back on its wheels: two answers to the same problem, side by side at Verdun.

Keys are those of [french-artillery-sources.md](french-artillery-sources.md); the ones new here:

| Key | Source | What it gave |
|---|---|---|
| P1418 | Forum Pages 14-18, "Obusier de 155 C Rimailho" ([forum.pages14-18.com/viewtopic.php?t=73112](https://forum.pages14-18.com/viewtopic.php?t=73112)): posts by Guy François and others | The piece team of nine (from the *Règlement provisoire de manœuvre de l'artillerie lourde, 155 C*, 1922, for the Schneider); the drill of 4 Aug 1913 for this piece exists; 112 built, 104 in 26 batteries in 1914, 33 at the end of 1917, 23 on 11 Nov 1918; 16 caissons a battery; the breakdowns of 1914 (the 2e RAL: 5 of 12 broken after firing too long at "charge 0", sometimes 6 rounds a minute; the fragile *linguet*) and of 1916 (the 106e RAL's 30th and 31st batteries by Fort Souville, the breech and the *tiges* failing more and more); a camouflaged Rimailho in battery at Belleville-sur-Meuse, June 1916; horse-drawn throughout |
| GUD-HFH | B. Gudmundsson, *Tactical Notebook*, "Heavy Field Howitzers (IX)", after Linnenkohl p. 92 and SHD 26N1075–1080 | The full charge risked breaking the recoil or breech gear, so the range in practice fell from 6,300 m to 4,000 m |
| PH-RIM | Photographs: the Rimailho in the Brussels army museum (Fortif'Séré's pages: front three-quarter, breech close-up engraved "N°19 F.B. 1905", right side); the *cours*'s side drawing and breech plan; Wikimedia Commons: Ribécourt 1915, Reims, the Somme 1916, "Un Rimailho en action" | The form of the piece: below |

## What is built

| Item | Value | Source |
|---|---|---|
| Barrel | The de Bange 155 C barrel of 1881, hooped, swelling at the muzzle; 2.4 m, 15.5 calibres | FS-RIM; W-RIM |
| What recoils | The barrel with its brake and sleeve, 1,175 kg | FS-RIM |
| Recoil | 1.40 m level, 0.90 m at the greatest elevation, the brake changing it by itself; taken as straight in between | FS-RIM (the straight line ASSUMED) |
| Breech | A screw with two threaded and two plain sectors in a carrier (*volet*) on two parallel rods (*tiges*). On recoil the rods go back with the barrel; a catch (*arrêtoir*) holds them as it runs out, a rack and pinion turn the screw a quarter, and the barrel goes on into battery, leaving the screw and the spent case behind with the loading tray (*planchette*) between. Closed by a handwheel driving a rack on the right rod: the case, hooked on the screw's face, pushes the shell into the bore, and the end of the travel screws it home | FS-RIM (the *cours* and its breech plan) |
| Cradle | A long box under the barrel enclosing the brake's cylinder, a lug at its front | PH-RIM |
| Brake | The cylinder recoils with the barrel (in the sleeve); its piston rod is made fast in the cradle's front lug and does not move, so the cylinder slides back over it. The sleeve's slides ride on the guides along the top of the cradle's sides | PH-RIM (the *cours*'s drawing); FS-RIM (all 1,175 kg recoils) |
| Elevation | A great toothed arc on the right of the cradle, its pinion turned by a bronze handwheel beside the range drum; 0° to +41° | PH-RIM; W-RIM (fr.wikipedia gives +43°) |
| Equilibrator | Compressed air, under the cradle | FS-RIM |
| Sight | Independent of the gun (*hausse indépendante*), correcting for drift; on the left, the pointeur seated at it | FS-RIM; PH-RIM ("Un Rimailho en action") |
| Traverse | 100 millièmes, by sliding the carriage along its axle | FS-RIM (drawn as a turn of the cradle) |
| Carriage | Side plates peaking at the trunnion bearings, a riveted box trail falling straight to a broad spade; no shield | PH-RIM |
| Dimensions | Trunnions 1.5 m up; track 1.47 m, axle 1.88 m; 4.75 m long | FS-RIM. The model measures 4.75 m on the Compare page |
| Shell | Obus allongé mle 1890, 43 kg, 10.3 kg of melinite (the de Bange's model, `buildShell155`) | FS-RIM |
| Charge | Poudre B, 0.9 or 1.1 kg, in a brass case; the 1.1 kg gives 291 m/s and 6,280 m | FS-RIM |
| Ballistics | Both charges with the same drag constant (the same shell), fitted to 6,280 m at 41° with the 60-pr's drag law; the 0.9 kg charge's 263 m/s ASSUMED (as the square root of the charge) | FS-RIM; GUD-HFH (4,000 m in practice) |
| Rate | 5 rounds a minute; 6 at most | FS-RIM; W-RIM; P1418 |
| Paint | The camouflage of 1916: patches of ochre, green and brown edged in black | P1418 (the photograph of June 1916); the gun beside the Brussels Rimailho |
| Battery | Four pieces, 22 yds apart, on the reverse slope by the held fort, laid on the German support line (about 2.7 km) | 4 a battery: W-RIM, P1418; Fort Souville: P1418. The place ASSUMED |

## ASSUMED (no source found or read)

- **The drawing to scale.** None found: the wheels (1.5 m), the barrel's outline, the cradle's and the trail's
  sections, the trunnions 0.18 m behind the axle, the bore 0.16 m above them, the arc's radius (0.6 m), the
  sight's bracket and the seat.
- **The brake's piston** 0.4 m behind the trunnions, so it is still in the cylinder at the longest recoil
  (1.40 m); the rod's thickness. (Until 14 Dec 2026 the rod's end was drawn on the recoiling parts, 5 cm short
  of the lug, so it ran back with the barrel and nothing tied the brake to the cradle; and the sleeve's slides
  sat 1.5 cm down inside the guides.)
- **How far the rods are held back** (0.88 m, a little under the shortest recoil, so the catch takes them at
  every elevation), and the tray: where it goes when the breech is closed (it drops below and is hidden).
- **The case**: its length (0.17 m) and form.
- **The drill.** The *Dispositions spéciales … 155 C mle 1904 TR* of 4 August 1913 has not been read. The nine
  men are the 1922 drill's for the 155 C Schneider (P1418). Their duties and posts here, the order of the work
  and every time in it are ASSUMED, sized to 5 rounds a minute: the order and the shot about 1.9 s, the recoil
  and run-out 1.9 s, then the spent case off and thrown clear, a fuzed shell brought by the two pourvoyeurs and
  laid on the tray, a fresh case hooked on, the breech closed by the tireur at its handwheel, the line checked
  at the sight: about 11.5 s a round. Fired by a lanyard (*tire-feu*), as the 75: not found for this piece.
  Between rounds the artificier kneels at the stack fuzing the next shell; the auxiliaire who issues the cases
  goes down on a knee to the open box; the pourvoyeurs hold the shell out from their bodies. An enthusiast's
  description of the piece (militaria.british-classic-motorcycles.co.uk, "Canon de 155 C Mle 1904 TR",
  unsourced, read 2026) agrees with what is built in the parts it covers: two men laying, the one on the left
  at the sight for line, the one on the right for the elevation; the shell laid on the loading tray
  (*planchette de chargement*) with the case behind it, the breech handwheel on the right winding the rods
  forward to drive the round home and lock the screw; fired by a short lanyard; the breech opened by the
  recoil. It gives no crew size and no posts.
- **Where the shell and the cases stand**: the shell at the right rear, the cases at the left.
- **The position**: sandbags round the front and a roof of thatch and branches on poles, after the
  photographs at Ribécourt (1915) and "Un Rimailho en action"; its size.
- **The burst and crater**: the de Bange's, the same shell.

## What the demonstration shows by it

- A breech that does part of the loader's work: it opens on the recoil and holds the spent case out on the
  screw; one handwheel closes it and seats the round. Compare the de Bange beside it, where every round the
  detachment heaves the whole piece back into battery, opens the screw by hand, rams the shell and the bag.
- Why it was not enough: a short barrel (6,280 m), and a mechanism that broke down under hard firing, so it
  was kept to the lesser charge and about 4,000 m (GUD-HFH; P1418). Of 104 in 1914, 23 were left in 1918.

## Not done

- No tour of its own; the field gun's laying steps are shown, as for the de Bange.
- Shrapnel (W-RIM lists it) is not modelled. Gas shell (*obus spécial n° 5*) is, for the later part of 1916:
  `docs/fr75-notes.md`, "Gas shell".
- The traverse is drawn as a turn of the cradle on the carriage, not the carriage sliding on its axle.
- The carriage does not shift on firing (the brake holds it); so its wheels turn only if it is moved.

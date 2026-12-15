# The 155 L de Bange mle 1877 (Verdun map)

The first French heavy gun: a battery of four on the Verdun map (`?map=verdun`, the **L** row in the gun map),
built in `src/heavy/bange155.js` and served by the heavy guns' code (`src/heavies.js`, type `bange155`).
Every sourced figure is in [french-artillery-sources.md](french-artillery-sources.md), "The 155 L de Bange
mle 1877" (FS-155L, W-155L, BASART, GASCOUIN-1920). The case for it: a gun of 1877 with no recoil mechanism,
still in great numbers at Verdun beside the 75 (GASCOUIN-1920 pp. 193–195), which shows what the 75 changed.

## What is built

| Item | Value | Source |
|---|---|---|
| Barrel | 4.2 m, hooped, 440 mm across the reinforce, 222 mm at the chase; chamber 160 × 700 mm; 48 grooves; trunnions 1,370 mm in front of the breech face | FS-155L |
| Breech | De Bange interrupted screw, threaded in three sixths, in a counterbored rim; its collar carried by a console hinged on the left; in front the obturator (plastic pad between split brass rings, domed mushroom head); behind, a loop handle round the vent and a lever below. Turned a sixth, drawn back, swung out to the left | FS-155L (screw and obturator); PH-155 (form); the motions ASSUMED |
| Handle | The lifting handle (anse) over the trunnions: a stirrup of flat bar, flat-topped with rounded shoulders, standing fore-and-aft on a saddle plate riveted round its edge; broad discs (rimbases) where the trunnions leave the barrel | PH-155; its size ASSUMED (about 0.3 × 0.17 m) |
| Sight | Tangent sight (hausse) on the right of the breech, its brass bar graduated so each mark stands at the tangent of the angle times the 1.66 m to the foresight | PH-155 (place); the graduation in degrees ASSUMED |
| Carriage | Siege-and-fortress carriage mle 1877, riveted plate cheeks peaking over the trunnions and sweeping down in a hollow curve to a trail beam of even depth (about 0.42 m) with a rounded end, the travelling trunnion beds on their tops (two seats between three horns), the elevating handwheel outside the right cheek, drag chains behind the axle: trunnions 1.945 m up; track 1.465 m; axle 2.036 m; 6 m muzzle to trail end, 3.785 m front of wheels to trail end; −12° to +28° | FS-155L |
| Wheel belts | Bonagente plates round the tyres, no platform; the piece 6,500 kg | W-155L |
| Ballistics | Normal charge 470 m/s, 9,000 m at 28°; the 1915 stronger charge 561 m/s, 11,900 m (9,000 + 2,900) | FS-155L; W-155L. Drag: the 60-pr's law, its constant fitted to each range |
| Shell | Obus allongé mle 1890, 43 kg, 10.3 kg of melinite; percussion fuze mle 1899/15 | FS-155L; BASART |
| Charge | Poudre B, 3.2 kg for 470 m/s, in a cloth bag 127 mm across with a black-powder primer, filling the chamber from the obturator's head to the shell's base (610 mm) | FS-155L; FS-ART; the length ASSUMED |
| Rate | About a minute a round ("1 round a minute at most") | FS-155L |

PH-155: the photographs of the 155 L and its breech in *Matériel de l'artillerie* (album, p. 20–21; Wikimedia
Commons, "Matériel de l'artillerie-p20-Canon de 155.jpg" and "-p21-culasse canon de 155.jpg").

The wheels roll as the piece runs back and is run up (on every gun: `rollWheels` in src/util.js).

## The recoil: the whole piece runs back

The carriage has no recoil mechanism. On a platform its run back was checked by friction and the 1883
hydraulic brake (0.9–1.1 m), with wooden ramps (*coins de retour en batterie*) behind the wheels (FS-155L;
W-155L). How it was checked on the wheel belts, with no platform to anchor the brake to, has not been found.
**ASSUMED**: the ramps alone, the piece running back about 1.25 m at the stronger charge (less at the normal,
as the square of its speed: 0.82 m) and up the ramps about 8 cm, its trail jumping and ploughing a groove.
The detachment heaves it up into battery again (3–11 s after the shot) and relays it from scratch: it comes
back a little out of line each time (up to about a third of a degree, taken out in the relaying).

## The detachment

A chef de pièce and nine servants (src/heavy/crewbange.js), served by the 60-pounder's machinery
(src/heavy/crew60.js) with this gun's posts and duties. The regulation, the *Règlement provisoire de
manœuvre des batteries armées du matériel de 155 L mle 1877–1914* (Ministère de la Guerre, May 1916), is
cited in secondary sources but has not been found, so **all of it is ASSUMED**: the number of men, by the
60-pounder's ten; the duties, by what the gun asks:

- Chef de pièce: commands ("1re pièce !", "Chargez !", "En batterie !", "Feu !") from the left of the piece,
  forward of the shell-bearers' way up the trail; uncaps the fuze.
- Servant 1: the breech screw, the friction tube and the tire-feu; fires; at the right wheel's spokes as the
  piece is run down its ramps into battery.
- Pointeur: lays with the hausse, standing on an iron step bracketed out from the right cheek (the breech
  stands 1.95 m up; the step is ASSUMED, 0.62 m up); pushes at the right wheel's tyre for the run-up.
- Servant 2: the elevating handwheel (outside the right cheek); then climbs onto the trail behind the breech,
  standing on its top, about 0.85 m up, and from there takes the shell, places it, rams it (his hands well
  along the 2.4-m rammer, so that he stays on the trail) and puts in the charge; guides the trail's end with a
  handspike from behind as the piece runs up.
- Servants 3 and 5: the 43-kg shell carried by the two of them between them, crosswise, and lifted up to
  Servant 2 on the trail; the one who did not take it from the stack first pushes at the left wheel for the
  run-up, and afterwards brings the rammer and helps at its middle. Both heave the trail across with
  handspikes for the relaying, the handspikes' feet against the trail's end.
- Servant 4 brings the charge; Servant 6 issues the charges; Servants 7 and 8 fuze the shell, Servant 8
  leaving the fuzes to push at the left wheel's tyre for the run-up.

A source for the handspikes, the trail shifted round "using wooden poles for leverage", and for the
handwheels on the carriage: an enthusiast's description of the gun (militaria.british-classic-motorcycles.co.uk,
"Canon de 155 L Mle 1877", unsourced, read 2026). The handspikes here are 1.8 m (**ASSUMED**), lying either
side of the trail when nobody has them. Everything else in this list is **ASSUMED**: two men at each wheel
for 6½ tonnes; the two-man carry of the shell (as the Rimailho's pourvoyeurs, whose drill gives two); Servant 2
on the trail's top to load a breech at 1.95 m. No photograph of a 155 L being loaded has been found to
check it against. The men walk up onto the trail and the step (each man's floor follows what is under his
feet: the trail's top between the cheeks, the step, else the ground; src/heavy/crew60.js, `boardAt`).
Before the first round nobody runs the piece up or heaves the trail across: it has not run back.

Their dress is the 75's detachment's (docs/uniform-notes-french.md); the chef de pièce's leggings and spurs
are a field battery's, carried over. Servant 8 has no galons (the British No. 10 he is built from is a
bombardier).

## Assumed

- The wheels (1.6 m), the cheeks' outline and riveting (from PH-155's photograph), the elevating gearing, the screw's length, the belts' plates
  (twelve a wheel, 0.42 × 0.30 m), the ramps (1.6 m long, 15 cm high) and the sights' form.
- The service's timings (52 s a round) and the loading at 0°: no French drill for the gun has been found.
- The shell's proportions: a tangent ogive of 4 calibres' radius, the fuze's brass cone, the copper band; its burst and crater, scaled from the 6-in's
  by the cube root of the filling.
- The position: a low wall of sandbags round the front, the shell at the left rear, the charges at the right.
- Where the battery stands: about 1,500 m behind the 75s, laid on the hostile battery at 5,800 m.
- The scatter (no French figures found).

## Not yet

- Its own tour; the Compare page; shrapnel (obus à balles mle 1879) and the 1915 cast-steel shell. (Gas shell, the *obus
  spécial n° 5*, is modelled for the later part of 1916: `docs/fr75-notes.md`, "Gas shell".)
- The Rimailho 155 CTR mle 1904.

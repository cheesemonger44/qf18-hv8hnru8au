# QF 4.5-inch howitzer: breech, cradle and recoil gear — notes and sources

Working notes for the model of the **Ordnance, Q.F. 4.5-in. Howitzer Mk I on Carriage, Field, 4.5-in.
How. Mk I** (`src/howitzer.js`, `src/guns/how45.js`). For each part: where it came from, and how it was
used. Anything not found in a source is marked **ASSUMED**, with the reasoning.

Source quality, best first: (A) the War Office handbook and its scale plates; (B) museum objects and
photographs of surviving howitzers; (C) secondary summaries (Wikipedia and similar), used as leads or
where they agree with (A).

## Sources

| Key | Source | Grade | Where | Used for |
|---|---|---|---|---|
| H45 | *Handbook for the 4.5-inch Q.F. Howitzer (Land Service)*, War Office, 1915 | A | archive.org item `4.5-inch-howitzer-hdbk-1915` (<https://archive.org/details/4.5-inch-howitzer-hdbk-1915>); the OCR text is poor, so the dimension table (leaf n46) and the plates (leaves n58–n64) were read from the page images | the description of the howitzer, the breech mechanism, the cradle, buffer and springs, the cut-off gear, the elevating and traversing gear; dimensions |
| AWM | Australian War Memorial, REL46223, 4.5-inch howitzer Mk II (C.O.W. 1918, No. 3233) | B | <https://www.awm.gov.au/collection/C1300573> | the markings impressed on the block and the jacket top (SAFE), the instruction plate on the buffer ("keeping the line on the end of the piston rod nut vertical") |
| FP | Photographs of the Mk I at the Royal Artillery Museum (Firepower), Woolwich: "QF4.5inchHowitzerFirepower.jpg", "…BreechFirepower.jpg", "…BarrelFirepower.jpg", Rob Langham, 30 Jan 2008, CC BY-SA 2.0; and davehighbury's Flickr photographs 181, 182, 183 and 222 of the same museum | B | Wikimedia Commons, Category:QF 4.5 inch Howitzer | the breech end's shape, the engraving on the jacket top ("7-3-5 / Q.F. 4.5. INCH HOWR MARK I. / R.G.F. 1916 / No 1225"), the lever and handle, the cradle and front cap |
| ES | "Obús de artillería de campaña 11,4 cm-1917. Vista trasera.jpg" (a 4.5-in howitzer in a Spanish museum, from behind) | B | Wikimedia Commons | the rear face of the breech, open in a C to the left |
| IWM | "4.5 inch howitzer, British, dated 1914" (Flickr 16858628179), and "45-линейная гаубица.JPG" | B | Wikimedia Commons | general arrangement, shield, sight side |
| W45 | Wikipedia, "QF 4.5-inch howitzer" | C | en.wikipedia.org | leads only: its recoil figures (43.5 in / 15.2 in) differ from the handbook's, and the handbook's are used |
| ML | militaria.british-classic-motorcycles.co.uk (?p=1497) and the RNZA history page on the howitzer | C | web | cross-checks only |

## The howitzer (H45 text and Plates I–III)

- Nickel steel: an A tube in a jacket, with a B hoop ahead of it. **Length 70 in.** Calibre 4.5 in.
  32 grooves, polygroove, plain section; twist increasing from 1 in 41.2 calibres at the breech to 1 in
  14.78, uniform for the last 54.7 in. Firing mechanism: "percussion, trip action".
  Used: `latheZ` profile of jacket, B hoop and tapering A tube; `buildBore` with 32 grooves.
- Profile measured from Plate I (inches → m): jacket radius about 4.9 in to 24.5 in from the rear; B hoop
  24.5–32.6 in from the rear, radius about 5.1 in; A tube tapering from 4.25 in (0.108 m) to 3.17 in
  (0.0805 m) at the muzzle.
- The jacket runs on at the rear into the **breech end**, square with rounded corners (half-side about
  5.0 in, 0.127 m), cut right through by a mortise for the block. Its rear wall is open in a C round the
  bore and out to the left (Plate IV and ES). Used: a front part round the chamber, bridges above and
  below the mortise, and a rear wall with the C opening; bright faces where the block bears.
  - Corner radius (0.07 m), the mortise's height (±0.085 m) and the C opening's radius and slot: **ASSUMED**,
    read off the plates and photographs, not dimensioned.
- **Slides**: bearing strips along the lower sides of the howitzer, one pair on the jacket and one under
  the A tube near the muzzle (Plate I). Their exact lengths: **ASSUMED** from the plate.
- **Lug** under the breech end, a figure-8 outline round the rear of the buffer cylinder, its eye about
  9.5 in below the bore axis (Plate III). The cylinder's nut, the retaining plunger, and the filling and
  emptying plugs in the rear plug of the buffer (H45; AWM's plate: "fill through upper hole in rear of
  buffer").
- Markings on the top of the jacket as on the Firepower Mk I (FP): weight 7-3-5 (cwt-qr-lb), mark, maker
  and year, number. SAFE and FIRE by the safety stop (AWM shows SAFE impressed on the jacket top).

## The breech mechanism (H45 text; Plates II and IV)

- A **square sliding block**, drawn out to the right. Its left end stands out of the jacket's left side
  when closed (Plate II).
- **Breech mechanism lever** B, about 9.2 in long, lying fore and aft along the right side of the jacket
  on a vertical pivot pin C at its rear, with a catch D at its front that springs into a lug on the
  jacket. One pull swings the lever out and back, and a stud on its cam plate, running in a groove across
  the top of the block, draws the block out; one thrust closes it. Plate IV shows its upright handle
  standing a little above the jacket.
  - The lever's swing (100°), the stud's offset from the pin, and the shape of the groove: **ASSUMED**,
    worked out so the stud stays in the block and the block's travel follows the lever smoothly.
  - **Block travel 0.222 m (8¾ in): ASSUMED**, the least that clears the loading way for the cartridge's
    rim. The block's thickness (about 5.6 in) and its front face (about 9.9 in from the rear face) are
    from Plate I and the bore length.
- **Striker and mainspring** in the block, on the bore axis; a firing lever beside it, tripped through
  the trigger bolt R. The striker is cocked as the block opens. Their sizes: **ASSUMED**.
- **Trigger lever** Q on top of the jacket, pivoting on the trigger bolt and pointing forward and to the
  left at about 40° to the axis (Plate II), with an **aluminium handgrip** and a **lanyard** with a wooden
  toggle. **Safety stop** M beside it, between SAFE and FIRE.
  - **ASSUMED**: the layer fires (the tutorial's No. 3), and he draws the lanyard forward and to the left,
    towards him at the sight; the handbook's plan shows the lanyard but not the direction of the pull.
    The old model's "firing lever" on the carriage has gone: nothing like it appears in the handbook.
- **One extractor** (not two), on a vertical pin at the right of the chamber mouth, its arms on the
  case's rim and its thumb piece standing out of the right side; projections on the front of the block's
  left end kick it at the end of the travel, and it throws the case out to the rear.

## The cradle and recoil gear (H45 text and plates)

- **Cradle**: a hollow U-shaped steel trough under the howitzer, from about 1 in behind the muzzle back to
  the breech; top guides about 5.5 in below the bore axis, the buffer's axis about 9.5 in below, the
  bottom about 13.5 in below; about 9.0 in wide; rounded bottom (Plate III). Brackets rise from its
  sides to the **trunnions**. Front cap (detachable) and a rear ring with a gunmetal bush and leather
  rings for the buffer cylinder.
  - The hook guides stop short of the breech end, which sits down between the walls: **ASSUMED**, needed
    so the square breech can run back over them.
- **Buffer**: the cylinder is fixed to the howitzer by the lug and recoils with it; the piston and its
  rod stay put, the rod held by the coupling on the cradle's front cap. Oil passes through ports in the
  piston, controlled by a recoil valve (H45).
- **Running-out springs**: **three**, in series, of rectangular-section wire, two wound left-handed and
  one right, separated by parting plates. They ring the buffer cylinder, in initial compression between a
  bronze compressor head screwed on the cylinder's front end and the cradle's rear ring; the recoil presses
  them up and they run the howitzer out (H45). Outer radius 3.25 in, inner 1.8 in (measured from the plates).
  - Wire thickness (12 mm) and 12 turns each: **ASSUMED**.
- **Variable recoil (cut-off gear)**: a cam groove JJ in a bracket on the right capsquare guides a roller
  on a vertical bar KK on the cradle; as the cradle elevates, the bar is drawn down and, through a lever
  LL, turns a rod MM along the upper right inside of the cradle; a toothed arc on the rod's front end turns
  a toothed collar on the piston-rod coupling, so the rod and its valves turn and the ports close sooner.
  A degree scale on the front cap, with an index on the coupling, shows the setting (H45 and its plates).
  Recoil **40 in level, 20 in at 45°** (H45, Plate III); the model interpolates linearly between them.
  - The cam's throw (30 mm), the crank and arc radii, and so the coupling's turn (about 59° at 45°):
    **ASSUMED**.

## The elevating and traversing gear (H45 text and plates)

- **Two toothed arcs** pivoted on the trunnions, worked by two pinions on a cross shaft, which a worm and
  wormwheel turn from a **handwheel on the left**; locking gear with spring plungers holds the arcs to the
  cradle (it lets the cradle be dropped for quick loading; that is not modelled). Elevation −5° to +45°.
  - Arc radius (0.335 m), pinion size and position, and the bevel pair and shaft run from the handwheel
    to the worm: **ASSUMED**, placed so the cross shaft clears the cradle at every elevation and the
    shaft clears the trail's cheeks at full traverse.
- **Traverse 3° each way**: the saddle pivots at its front on the trail, by screw and nut.
  - Pivot position, the saddle's outline and the traversing screw's position: **ASSUMED**.

## The carriage

- **Bore 3 ft 9 in** above the ground (Plate III: 45.0 in); wheels **4 ft 8 in** (axle 28 in up);
  **track 5 ft 3 in**; the trunnions about over the axle, the bore 1.3 in above them, 40.2 in behind the
  muzzle. The dial sight's eyepiece about **4 ft 8 in** up.
- **ASSUMED: the axle-tree is cranked down between the trail's cheeks.** With the trunnions over the axle
  and a cradle bottom 13.5 in below the bore, a straight axle at 28 in would stop the cradle well short of
  45°. Nothing in the sources shows the axle's shape between the cheeks.
- At 45° and the full 20 in of recoil, the rear of the buffer passes within about 2 cm of level ground.
  This follows from the handbook's own figures (bore 45 in up, 29.8 in of howitzer behind the trunnions,
  the buffer 9.5 in below the bore), and it is why the trail is open between its cheeks.
- The box trail, spade, wheels and shield are as before (see the README).
- The length overall comes out at about 4.15 m in the comparison. A secondary source (ML) gives 12 ft 3 in
  (3.73 m) and Wikipedia's infobox 9 ft; neither says what it measures, so the trail has not been
  changed to match.

## How it moves

- `breechT` 0 → 1: the lever swings out (smoothstep), the block follows it on the cam (starting after the
  lever has turned an eighth of its swing), and the extractor is kicked over the last part of the travel.
  `ejectAt` 0.9 in `how45.js`.
- `leverPull` (the drill's "pull"): the trigger lever turns on its bolt and the lanyard's toggle is drawn
  forward and to the left; the layer's right hand follows the toggle (`firingLever`, its knob at
  (0, 0.165, 0), as `src/crew.js` expects).
- `recoilPos`: the howitzer, the buffer cylinder and the compressor head run back; the springs shorten
  between the compressor head and the rear ring, their parting plates kept evenly between them.
- `elevDeg`: arcs, pinions, wormwheel and handwheel turn together; the cut-off bar, crank, rod, arc,
  coupling and piston all turn with the elevation, and the arrow on the front cap reads it in degrees.

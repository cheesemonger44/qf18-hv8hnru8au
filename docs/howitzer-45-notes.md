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
| H45 | *Handbook for the 4.5-inch Q.F. Howitzer (Land Service)*, War Office, 1915 | A | archive.org item `4.5-inch-howitzer-hdbk-1915` (<https://archive.org/details/4.5-inch-howitzer-hdbk-1915>); the OCR text is poor, so the dimension table (leaf n46) and the plates (leaves n58–n64) were read from the page images | the description of the howitzer, the breech mechanism, the cradle, buffer and springs, the cut-off gear, the elevating and traversing gear; dimensions; the carriage's side and rear elevations (Plates III and IV, scale 1/12: the trail, spade and axletree); the elevating, traversing and cradle locking gears from the left (Plate VII, leaf n64, scale 1/8) |
| AWM | Australian War Memorial, REL46223, 4.5-inch howitzer Mk II (C.O.W. 1918, No. 3233) | B | <https://www.awm.gov.au/collection/C1300573> | the markings impressed on the block and the jacket top (SAFE), the instruction plate on the buffer ("keeping the line on the end of the piston rod nut vertical") |
| FP | Photographs of the Mk I at the Royal Artillery Museum (Firepower), Woolwich: "QF4.5inchHowitzerFirepower.jpg", "…BreechFirepower.jpg", "…BarrelFirepower.jpg", Rob Langham, 30 Jan 2008, CC BY-SA 2.0; and davehighbury's Flickr photographs 181, 182, 183 and 222 of the same museum | B | Wikimedia Commons, Category:QF 4.5 inch Howitzer | the breech end's shape, the engraving on the jacket top ("7-3-5 / Q.F. 4.5. INCH HOWR MARK I. / R.G.F. 1916 / No 1225"), the lever and handle, the cradle and front cap; the shield's window (QF4.5inchHowitzerFirepower.jpg, from the front left) |
| ES | "Obús de artillería de campaña 11,4 cm-1917. Vista trasera.jpg" and "…Vista delantera.jpg" (a 4.5-in howitzer in a Spanish museum, from behind and from the front left) | B | Wikimedia Commons | the rear face of the breech, open in a C to the left; the shield's outline, hinge, window, hood and sliding bolts |
| AK | "QF 4.5 inch howitzer Auckland War Memorial Museum.jpg" (almost square from the front) | B | Wikimedia Commons | the shield's front: the opening round the barrel, the hood, the window frame, the stays |
| Q4413 | IWM Q 4413, "The Battle of the Somme, July–November 1916": a 4.5-in howitzer in its pit | B | Wikimedia Commons | the shield as used in 1916: upper part up, window and hood as in the museums |
| MP | A museum photograph from the front left, sent by the user | B | — | the shield's lean and window; the leather case low on the face |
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
  - Where the toggle hangs at rest (left of and behind the trigger grip, outboard of the block's left
    end, so the cord does not run through it): **ASSUMED**.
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
  cradle. Elevation −5° to +45°.
  - Arc radius (0.335 m), pinion size and position, and the bevel pair and shaft run from the handwheel
    to the worm: **ASSUMED**, placed so the cross shaft clears the cradle at every elevation and the
    shaft clears the trail at full traverse.
- **Quick-loading gear** (H45): a hand lever draws the plungers out of the arcs, and the cradle can then be
  brought down to the loading position, horizontal, without disturbing the sights or the elevating gear;
  after loading it is raised until the plungers spring back into the arcs at the elevation laid. ML puts
  the lever on the right. Modelled: the arcs and the sight carrier stay laid while the cradle, the
  howitzer and the cut-off gear come down; the plungers sit in housings on the cradle's sides.
  - The model uses it for every round, at every elevation, because the handbook gives the loading position;
    how often the detachments really did so is not recorded in the sources found. It is not needed for
    clearance: with the trail as Plates III and IV draw it, the block opened at the laid elevation clears
    the trail by about 5 cm at 45° and 12 cm at 36°. (An earlier, too-high trail made it seem so.)
  - **ASSUMED**: the hand lever's shape and swing (about 29°) and position under the cradle; the plungers'
    travel (22 mm); the times (1.6 s to bring the cradle down and open, 1.3 s to close and raise it).
- **Traverse 3° each way**: the saddle pivots at its front on the trail. H45: "by a nut and a screw
  actuated by a handwheel on the left side of the carriage. The nut is swivelled to a bracket on the
  saddle, and the screw to a bracket fixed to the trail"; a pointer on a degree scale shows the angle.
  - Plate VII (from the left, scale 1/8): the traversing handwheel (R), about 8 in across, faces the
    side on a pivot bearing bracket (P) on the trail's left side, behind and below the trunnions, with
    the degree scale and pointer (S) on the trail behind it.
  - Modelled: the screw across the trail 0.37 m behind the axle and 0.70 m up, from the bracket on the
    trail's left side to the nut under the saddle (0.27 m left of the centre line, swivelled on a
    vertical pin), and the handwheel 0.21 m across on its outer end, 0.53 m left of the centre line, by
    the layer's left knee. It turns about 0.85 times a degree. **ASSUMED**: the pivot's position, the
    saddle's outline, the screw's lead (½ in), the brackets' shapes, and the screw's exact height and
    place fore and aft (read roughly off the plate). (The earlier model had the screw in front of the
    shield, where the layer's hand passed through the shield's foot.) The degree scale is not modelled.
  - Plate VII draws the elevating handwheel (L) differently from the model: on the rear end of a worm
    spindle (H) running fore and aft along the left of the cradle, about 22 in behind and 12 in below
    the trunnions and facing rearward. The model's is turned through a bevel pair and faces the side,
    0.16 m behind the axle. Not changed.

## The carriage

- **Bore 3 ft 9 in** above the ground (Plate III: 45.0 in); wheels **4 ft 8 in** (axle 28 in up);
  **track 5 ft 3 in**; the trunnions about over the axle, the bore 1.3 in above them, 40.2 in behind the
  muzzle. The dial sight's head about **61 in** up (Plate III; see the dial sight, below).
- **The axle-tree is a cranked forging**, the trail's front end fitting within its cranked portion and
  bolted to it (H45). The rear elevation, Plate IV, shows the crank dropping about 8 in between the
  wheels, to about 20 in up; the model's, its middle 0.53 m (21 in) up, agrees within the reading. Its exact shape: **ASSUMED**.
- At 45° and the full 20 in of recoil, the rear of the buffer passes within about 2 cm of level ground.
  This follows from the handbook's own figures (bore 45 in up, 29.8 in of howitzer behind the trunnions,
  the buffer 9.5 in below the bore); Plate III draws the recoiled breech at 45° dashed, down between and
  below the trail's sides, inches off the ground.
- **Trail** (H45 text; Plates III and IV): flanged steel sides joined by transoms, a tie bolt and cover
  plates; gunmetal bearing strips on the sides' upper surfaces as the saddle's sliding bed, and a bronze
  guide on each side clipping the saddle's rear shoe; a crosshead in front of the axletree for the
  saddle's pivot; at the rear a trail eye, spade, lifting handles, a folding traversing lever and a
  compartment with a hinged lid for the sight carrier.
  - Profile, measured off Plate III (scale 1/12, by the 4 ft 8 in wheel): the top about 23 in up at the
    axle, 21.8 in at 17 in behind it, 20.0 in at 33 in, 16.0 in at 48 in, 13.0 in at 60 in, 7.7 in at 83 in;
    the sides 6 to 8 in deep, their lower edge running down at about 12° to the ground some 87 in back.
    The trail ends **93½ in (2.37 m) behind the axle**, its spade a wedge, upright face behind, about 6 in
    into the ground (7–8 in on Plate IV) and about 28 in wide (Plate IV). Readings good to about ½ in.
  - Widths, read off the rear elevation, Plate IV: at the front the sides lie under the saddle's side
    plates (their inner faces 7.2 in either side of the centre line), spreading to about 10 in inside and 12¾ in over the flanges by some 4 ft
    back, then closing in to the end. Only the trail's outline shows from behind, so these are good to
    about an inch: the model's inner faces (0.19 m at the front, 0.20 at 0.43 m back, 0.236 at 0.83 m,
    0.255–0.258 from 1.2 to 1.5 m, 0.135 at the end) are **ASSUMED** within that.
  - Clearances, checked in the model at −5° to 45°, traversed ±3°, in and out of recoil and through the
    breech's whole cycle: nothing of the howitzer, cradle or arcs touches the trail. Closest: the block
    opened at the laid 45° clears the right side's top by 5.3 cm.
  - The trail's lightening holes (Plate III) are not modelled; the saddle's foot was lowered 2 cm onto
    the bearing strips.
  - Before this, the model's trail stood about 0.3 m too high at the axle (its top 0.87 m against the
    plate's 0.59 m) and ran 0.5 m too long; that is what the open block ran into at high elevation.
- The wheels are as before (see the README).
- **Length**: Plate III gives about 12 ft (3.66 m) from the muzzle to the lifting handles at the trail end,
  which fits ML's 12 ft 3 in (3.73 m); with the traversing lever raised as the plate draws it, about 13 ft
  3 in. The comparison measures the model, lever and all, at 4.09 m.

## The shield (H45 text; Plates III and IV; ES, AK, Q4413, MP)

- H45: fixed in front of the axletree and secured to it by four brackets (the two outer ones at the pipe
  boxes, with dust excluders), supported by stays fitting in sockets in brackets on the front of the
  trail. The upper portion is hinged to fold, held up or down by sliding bolts, and is lowered for
  travelling. A hood protects the dial sight and its carrier, and a shutter covers the opening used with
  the bar sight. Leather cases and fittings on it carry the dial sight, clinometer, spare-parts case,
  breech and muzzle covers and drag ropes. It does not traverse with the saddle.
- Plate III (side; scale 12.86 px/in on the scan): the lower part stands upright about 3½ in in front of
  the axle from the axletree to about 47 in, then leans back at about 45°; the hinge is about 56 in up,
  and the upper part goes on at the same slope to about 17½ in behind the axle. The stays run from
  sockets about 14 in in front of the axle and 26 in up to the shield's face at about 48 in.
- Plate IV (rear; 19.8 px/in, from the 5 ft 9 in dimension and the 5 ft 3 in track): 5 ft 9 in to the top,
  about 55 in wide (±27½ in), rounded top corners, the top dipping about 2½ in over the middle 14 in
  (which is why the side view shows the top at about 66½ in); the hinge line about 57 in up, with two
  hinges (about 1½ in left and 10½ in right of the centre line) and the sliding bolts near the edges; the
  window in the upper part from about 5 in to 16½ in left of the centre line, from the hinge to 2 in below
  the top, its upper corners about 1½ in round; below it, the hood's riveted outline, narrowing downwards.
- The photographs agree: one wide plate leaning back between the wheels, the window and the hood on the
  left, the opening round the cradle from the foot to just above the barrel (AK), and the shield as used
  on the Somme in 1916 (Q4413). AK, ES and FP show more of the window than the plate draws: its upper
  inner corner swept round in a long curve under the dip in the top, the outer corner tighter, and its
  edge framed, the frame's depth showing through the opening.
- Modelled: as above, 1.40 m wide, the foot 0.83 m up (at the axletree's top, as AK shows; hidden behind
  it in Plate IV), the upright part 0.088 m in front of the axle, the bend at 1.19 m, the hinge at 1.43 m,
  the top 1.753 m. **ASSUMED**:
  - the opening for the cradle, saddle and arcs (±0.245 m at the foot, arched to 0.17 m up the slope
    over the barrel), fitted with 2–4 cm to spare to the model's moving parts at −5° to 45° and ±3°;
  - the hood's shape. Plate IV draws only its riveted outline, narrowing downwards, and Plate III its
    top at about 57 in; AK (from the front), ES and FP (from the front left) show a cowl of thin plate,
    its front turned round into its sides, deepest at the top and narrowing to a rounded foot. The
    model's: 0.295 m across (x −0.445 to −0.15 m) from 1.225 m up, narrowing below that to its foot at
    1.14 m; in plan a superellipse (exponent 2.6); in profile the earlier hood's front, so 7 cm deep at
    the bend and 0.29 m at the top, where the shield leans away behind it; open at the top, with a bead
    round its rim, for the dial sight's socket and for the sight as it tilts forward on its carrier (see
    below); riveted to the shield along a 2 cm flange, with two rows of rivets on its face where it
    turns into its sides (AK). The sloping part behind it is open across its width from 1.225 m up to
    the hinge. (The earlier hood was a box: flat sides, a flat front with rounded edges, and a 4 cm lip
    over the front of the top.);
  - the window's left edge 0.46 m from the centre line (Plate IV: about 16½ in, 0.42 m), so that the
    layer's helmet passes it;
  - the window's corners, from AK, ES and FP: the inner one 8½ cm across and 12 cm up the slope, the
    outer one 3½ cm by 5 cm (Plate IV's 1½ in is about 4 cm); its frame, a plate 2 cm deep round the
    edge on the back, with the rivets round the window following it;
  - the notch at the foot for the elevating worm (Plate III draws its housing in front of the shield);
  - the brackets' and stays' sections, the inner brackets' positions (±0.50 m) and the stays' feet (±0.27 m);
  - the spare-parts case's place, from MP; the other cases, the drag ropes, the covers and the bar-sight
    shutter are not modelled.
- Checked: nothing that moves touches it in 198 states (−5° to 45°, ±3°, in and out of recoil, through
  the breech cycle), nor do the wheels; nor the dial sight and its carrier with the drum set up to 50°
  ahead of or behind the elevation (48 states, ±3°), nor through recoil and the breech cycle (60 states).
  Rechecked with the rounded hood: 84 states (−5° to 45°, ±3°, in and out of recoil, the breech half
  and fully open) and the 48 drum states, all clear; the check does find the sight in the hood when the
  drum is set 90° ahead, which it cannot be.

## The dial sight and its carrier (H45 text; Plates III and IV)

- H45: the No. 7 dial sight fits in the No. 1 carrier, which is attached to the left side of the cradle and
  clamped to a supporting bracket on the carriage. The carrier is a reciprocating bracket, an elevating
  arc bracket (pivoted to allow 8° of cross-level), and an elevating bracket on two trunnion screws,
  worked by a worm on the elevation scale drum, with the sight clinometer on its left and a vertical
  pivot at its front end for the deflection and sight socket brackets. "The dial sight may foul the upper
  portion of the shield under certain conditions but not in any possible firing position."
- Plate III (side, the howitzer level): the sight stands just above the hood's roof and in front of the
  upper part of the shield, its head about 60½–62½ in up and centred about 5½ in behind the axle, its
  base about 57½ in up; the carrier's brackets under it, behind the sloping part of the shield, about
  49–55 in up. Plate IV (rear): the sight about 11 in left of the centre line, in the middle of the
  window, its head 3½–6½ in above the hinge line, as in Plate III.
- Modelled at 0°: the sight's base 1.455 m up, 0.15 m behind the axle and 0.285 m left of the centre
  line, its head's centre 1.555 m up (61¼ in). The sight itself is the shared No. 7 model (`optics.js`),
  a little taller between its dial and head than the plate draws it, so the head was matched and the
  base sits about 2 in lower. The carrier's pivot is 0.14 m below the base. **ASSUMED**: the fixed
  bracket from the left arc's bearing up to the carrier, and the carrier's shapes. The carrier rides on
  the left arc, so the sight swings down and back with the elevation: at 45° its head is about 1.32 m
  up and 0.42 m behind the axle, behind the plate. (The earlier model had the head 4 in lower and
  further forward, which put the layer's head through the shield.)
- The layer (No. 3, `src/crew.js`) stands with his face in the window and his right eye at the
  eyepiece, his head turned a little to the left so his helmet clears the window's edges; the
  elevating handwheel is by his left hip and the traversing handwheel by his left knee, so his left
  hand lays and his right takes the lanyard. While the
  drum is set ahead of the elevation he watches the clinometer, his eye where the sight will come back
  to. Checked through a drill and at −5° to 45°, laid on the middle of the traverse, with his hand on
  either wheel: his eye within 1.5 cm of the eyepiece, no man through the shield's upper part, its
  window or the window's frame, and none through the hood. **ASSUMED**: which hand works the wheels,
  and the turn of his head.
- Known issue: his helmet fills the window, with a few millimetres to spare at each edge. Traversed,
  the sight moves with the saddle (about 2 cm at 3°) and the window stays with the shield, so his helmet
  touches the window's edges at −5° and 0° with 1° of traverse, and at the full 3° goes about 2½ cm
  through the inner edge one way and 1 cm through the outer edge the other. With his hand on the traversing wheel and the gun traversed 3°, his feet are held
  clear of the trail and his eye falls 4–10 cm short of the eyepiece, his helmet about 6 cm through the
  window's outer edge. Not fixed.
- At 36° and above the sight, low behind the plate, looks forward into the hood's side and front, so
  the view through it then shows the hood (the earlier, lower sight did the same).

## How it moves

- `breechT` 0 → 0.5 (`QUICK_LOAD`): the hand lever draws the plungers, then the cradle comes down from the
  laid elevation to the horizontal (`cradleDeg`); the arcs, pinions and sight carrier stay laid.
  0.5 → 1: the breech lever swings out (smoothstep), the block follows it on the cam (starting after the
  lever has turned an eighth of its swing), and the extractor is kicked over the last part of the travel.
  `ejectAt` 0.95 in `how45.js`. Closing runs the same way back. `src/piece.js` reads `quickLoad`,
  `breechOpenS` and `breechCloseS` from the gun's spec; the 18-pounder has none of them and is unchanged.
- `leverPull` (the drill's "pull"): the trigger lever turns on its bolt and the lanyard's toggle is drawn
  forward and to the left; the layer's right hand follows the toggle (`firingLever`, its knob at
  (0, 0.165, 0), as `src/crew.js` expects).
- `recoilPos`: the howitzer, the buffer cylinder and the compressor head run back; the springs shorten
  between the compressor head and the rear ring, their parting plates kept evenly between them.
- `elevDeg`: arcs, pinions, wormwheel and handwheel turn together; the cut-off bar, crank, rod, arc,
  coupling and piston all turn with the cradle's elevation (`cradleDeg`, the same except when loading), and the arrow on the front cap reads it in degrees.

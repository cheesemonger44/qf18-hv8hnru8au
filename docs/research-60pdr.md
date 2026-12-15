# BL 60-pounder Mk I gun on Mk I carriage: research for the model

Research notes for modelling the B.L. 60-pr. Mark I gun on the Mark I field carriage as in service 1916–17
(Western Front and Palestine), to the standard of the 6-in 26-cwt (docs/heavy-artillery-notes.md).
Same grading: (A) period War Office handbooks, range tables, drill books; (B) official histories and
period manuals; (C) Hogg & Thurston, Farndale, Clarke; (D) web summaries, leads only.
Anything not found in a source is marked **ASSUMED** or **NOT FOUND**. "p." is the book page; "PDF n" the
page of the downloaded file. Downloads are in the session scratchpad, `scratchpad/sources60/` (full path:
`/private/tmp/claude-501/-Users-jwb-Library-Application-Support-Claude-scratch-workspaces-4d883a66-c1cc-4a74-b72f-043785b17ea3-cbdad07c-a9a3-4888-9eb3-11a2025fbc99-scratch-2026-11-18-3d22a8/a6422f4c-148b-45cd-87fa-346e6e00019b/scratchpad/sources60/`).
That folder can be cleared by the system: copy anything to keep into the project.

## Sources consulted

| Key | Full title | Grade | Where / URL | Used for |
|---|---|---|---|---|
| H60-1909 | *Handbook for the 60-pr. B.L. Gun, Mark I (Land Service)*, War Office 1909 (corrected to March 1909; amendment slip 31 Dec 1909; bound with "Extracts…" 1911), 24 plates | A | State Library Victoria, handle 10381/107916 (viewer entity IE5390114); access PDF `h60-1907-slv.pdf` (118 pp, OCR) and 300-dpi master TIFFs of the plates `slv1909/img064–084.tif` | **The key source for the Mk I carriage as built**: Plate I (gun, fully dimensioned, 1/24), Plate III (carriage elevation and plan, 1/24, 300 dpi), sights, wheels, firing shoes, dimension and weight table p. 14 |
| H60-1921 | *Handbook of the B.L. 60-pr. Marks I to I\*\* Guns on Marks I and III Field Carriages (Land Service)*, War Office 1921 (corrected to Oct 1921), 40/W.O./6794, 34 plates | A | archive.org item `60-pr-mk-i-on-mk-1-3-carriage-hdbk-1921` (`h60-1921.pdf`, `h60-1921.txt`). Book page = PDF page − 7 | Gun table, breech, carriage, buffer and presses, recoil figures, dimension/weight table pp. 44–45 (PDF 51–52), ammunition table p. 54 (PDF 61), shells, cartridges |
| GD60-1915 | *60-pr. B.L. Gun. Section Gun Drill. 1912 (Reprinted with Amendments 1915)*, 40/W.O./1640 | A | archive.org `60-pr-section-gun-drill-1912` (`gd60-1912.pdf`, 14 pp) | Detachment, duties, posts, loading, laying, firing, shifting the gun between travelling and firing positions |
| FSM60-1916 | *Field Service Manual, Heavy Artillery (B.L. 60-pr.) Battery and Ammunition Column (Expeditionary Force), 1916*, 40/W.O./2887 (based on War Establishments for New Armies 1915) | A | archive.org `60-pr-field-service-manual-1916` (`fsm60-1916.pdf`) | War establishment (4 guns), horses, transport, ammunition per gun, stores |
| RT60-AWM | Bound volume "60-pr. B.L. gun": range tables and fuze scales 1916–18, Australian Corps Heavy Artillery copies | A | AWM2023.9.12, https://s3-ap-southeast-2.amazonaws.com/awm-media/collection/AWM2023.9.12/bundled/AWM2023.9.12.pdf (`rt60-1916-awm.pdf`, 103 images; tables extracted to `rt/`) | MV, charges, elevation/range rows for 2-c.r.h. and 8-c.r.h. shell, full and reduced charge |
| FAT-1914 | *Field Artillery Training 1914* (Harrison & Sons) | A/B | archive.org `fieldartillerytr0000grea_g6n2` (`fat1914.txt`) | Heavy battery intervals and frontage; "unprovided with shields"; team of eight; cover for flash |
| TOA-1915 | *Treatise on Ammunition*, 10th ed., 1915 | A | `sources2/toa1915.pdf` (already held) | 1915 cartridge (9 lb 12 oz Mk II), common lyddite Mk III (2-c.r.h.), shrapnel Mk I; Plates V (PDF 79) and XXXIII (PDF 243) |
| MARK-1918 | *Explanatory List of Service Markings*, 1918 | A | `sources2/markings1918.pdf` | Cartridge markings, reduced charge blue band, 60-pr. symbol (Plate I, PDF 59) |
| USHA-1920 | *Handbook of Artillery*, US Ordnance Dept, May 1920, pp. 189–204 | A/B | `sources/us-handbook-artillery-1920.pdf` (PDF 197–212) | Mk I gun on **Mk II** carriage (in US service): weights, MV, range, track, tractor wheels, sighting practice; photographs |
| W-60 | Wikipedia, "BL 60-pounder gun" (fetched 30 Nov 2026) | D | en.wikipedia.org | Leads only: carriage Marks and dates, 6-gun batteries from June 1916, Palestine count. Cites War Office 1907/1921, Hogg & Thurston 1972 p. 116, Farndale 1986 pp. 85, 355–362 |
| COMMONS | Wikimedia Commons "Category:BL 60 pounder gun" (IWM and AWM photographs with their captions) | D (captions are IWM/AWM's) | commons.wikimedia.org | Period photographs list; thumbnails saved in `photos/` |
| AWM-photo | AWM H03857, J06536, EZ0071 records | B (captions) | awm.gov.au | Sinai sand wheels, 24-horse team, desert position, 10-horse team in France |
| EEF | Wikipedia "Structure of the Egyptian Expeditionary Force" | D | en.wikipedia.org | Palestine heavy batteries (leads) |

Not obtained: the 1913/1915 edition of the handbook ("60-pr. B.L. Land Service, 1913, reprinted 1915", listed in the
1915 book lists) – the 1909 and 1921 editions bracket it; *Allenby's Gunners* (Alan Smith, 2017), the best lead for
Palestine; any 60-pr. drill of 1916–18 later than the 1915 reprint.

**Caveat on date.** The Mk I carriage described in 1909 and 1921 is the same design (trail, saddle, run-back
body); the differences found are noted in place (wheel No. 10 → No. 12; obsolete oscillating sight → No. 6
carrier; friction-tube firing → percussion lock). For 1916–17 the 1909 plates give the shape and the 1915 drill
and 1916 range tables give the practice. **In 1916–17 many 60-prs on the Western Front were on the Mk II carriage**
(no run-back, steel 5 ft × 12 in tractor wheels): see "Carriage Marks" below.

## The gun

From H60-1921 p. 5 (PDF 12) and H60-1909 p. 3 (PDF 4); Plate I of each.

| Item | Value | Source |
|---|---|---|
| Material | Steel, wire construction: (inner A tube), A tube, steel wire, jacket, breech ring, breech bush | H60-1921 p. 5 |
| Weight (with breech mechanism) | **39 cwt** (4,368 lb) | both handbooks |
| Length, total | **168.05 in** | both |
| Calibre | 5 in | both |
| Bore | 160 in = 32 calibres | both |
| Chamber | 6 in largest, 5.3 in smallest diameter, 21.926 in long, 618.75 cu in | both |
| Rifling | polygroove, modified plain section, 24 grooves, 0.436 in wide, 0.05 in deep, uniform 1 turn in 30 cal., rifled length 135.968 in | both |
| Centre of gravity | 57.5 in from breech face with mechanism (59.7 without) | H60-1921 p. 5 |
| Marks | Mk I with inner A tube; Mk I\* and I\*\* thicker A tube, no inner A tube (simplified; W-60 dates them Feb 1915). Outwardly the same | H60-1921 p. 6 |

**External profile, measured from H60-1909 Plate I** (scale 1/24, 300 dpi scan = 12.50 px/in exactly;
checked on the five dimensioned lengths, which add to 168.05). Dimensioned values (D) are printed on the
plate; measured values (M) are read off the outline, ±0.3 in.

| From breech face (in) | From muzzle (in) | Diameter (in) | Part |
|---|---|---|---|
| 0 – 9.1 | 168.05 – 158.95 | **15.9** (D) | breech ring; lugs above it for the buffer piston rod and the two running-out rods (drawn as the tall block over the rear 3 in) |
| 19.4 | 148.65 | **14.75** (D) | jacket at the end of the 10.3-in length (D) ahead of the ring |
| 19.4 → 121.55 | 148.65 → 46.5 | tapers 14.75 → ≈10.4 (M) | jacket, nearly conical; length 102.15 (D) |
| 121.55 | 46.5 | step down to **8.6** (D) | shoulder at the front of the jacket |
| 121.55 → 158.0 | 46.5 → 10.05 | tapers 8.6 → **7.4** (D) | chase, 36.45 long (D) |
| 158.0 → 168.05 | 10.05 → 0 | flares 7.4 → **8.55** (D) | muzzle swell, 10.05 long (D) |

- Guide ribs: "longitudinal projections on each side of the jacket form guides for the gun" in the cradle
  (both handbooks); the 1921 book marks the **left guide rib** with a recoil scale 45–60 in and a brass strip at 57.
  Rib section and length **NOT FOUND** (not on Plate I, which is a section).
- Clinometer planes on top of the guide projections at the front (H60-1921 p. 6); a second clinometer plane on
  the rear top of the cradle (p. 14).
- Axis lines cut at muzzle and breech.
- The 1921 Plate I (PDF 85) is a low-resolution copy of the same drawing with no dimensions: use the 1909 plate.

## The breech

H60-1909 pp. 4–6 (PDF 5–7), Plate II; H60-1921 pp. 6–9 (PDF 13–16), Plates II–V; GD60-1915 p. 5.
- **"Single motion breech mechanism"**: parallel (not stepped) steel screw with **four** thread portions removed,
  each 1/8 of the circumference; pushed home and locked by **1/8 turn**.
- Carrier hinged by a bolt and bronze bush on the **right** of the breech ring (lateral play in the hinge).
  Lever on the carrier: **one pull** unlocks and swings screw and carrier to the loading position; **one thrust**
  closes and locks. US description: "one pull of the breech lever from left to right" (USHA-1920 p. 193).
- Drill: No. 2 (right of the breech) "takes hold of the lever with his left hand (pressing the spring with his
  fingers) and draws it towards him as far as it will go"; to close, "swings the breech screw smartly round into
  its position" (GD60-1915 p. 5). Lever held shut by a plunger (1921) or flat spring (1909).
- Shot guide: bronze guide block hinged under the breech, raised automatically when the breech opens (both).
- Obturation: de Bange-type asbestos pad with copper discs on a mushroom-headed axial vent, "slow coned".
- Firing: 1909 – **friction T tube**, lanyard pulled from the right, safety shutter. By 1921 – percussion
  "Tube, S.A. cartridge" in a **"V" slide box with "P.H." lock**, fired by the **No. 33 lanyard** (steel wedge
  fork) – the same lock as the 6-in 26-cwt. Which was fitted in 1916–17: **NOT FOUND**. The 1915 drill
  speaks of hooking the lanyard to "the tube", a "tube pocket" and "lowering the block retaining tube" on a misfire,
  which matches the **friction-tube** gear of 1909; **ASSUMED: friction T tube and lanyard in 1916–17**.
- Swing angle of the carrier: **NOT FOUND** (Plate II, 1909 and 1921, show it closed and in section only).
  Plates rendered: 1909 Plate II (`h60-1909_slv-img065…`), 1921 Plates II–V (`h60-1921_pdf086…089`).

## The carriage and recoil (Mark I)

H60-1909 pp. 7–9 (PDF 8–10), Plates III–VI; H60-1921 pp. 11–17 (PDF 18–24), Plates VI–IX.
- "Long recoil" carriage: **21° 30′ elevation, 5° depression**.
- **Trail**: two parallel side brackets joined by transoms, top and bottom plates; angle-steel stays outside;
  manganese-bronze brackets carry the axletree. Rear: locking plates, lifting handles, sole plate, **trail eye**,
  **fixed spade**. Transverse sockets for handspikes; clamping arrangement and removable **gun rest** for the
  travelling position; steps each side at the front and on the left at the centre ("front" and "rear sighting
  steps", Plate III D and C); a **chequered footboard with battens "on which the loading numbers stand"** inside
  the trail; brackets under the axletree for the No. 2 lifting jack (1921 p. 12). Box trail, parallel-sided in
  plan, about **32 in wide** (M, Plate III plan).
- **Saddle** (bronze 1909; front and rear slides joined by side bars 1921): clips over the flanged tops of the
  trail sides and **slides along the trail**. Locked in the firing position by a tapered locking bolt each side (E),
  held in the travelling position by **housing stops** (B). Pivot plate for the carriage body left of centre.
- **Carriage body**: two forged (1921; "triangular frames" 1909) side pieces with transoms; trunnion bearings with
  sliding capsquares; pivoted at the front to the saddle **left of the trail centre** "to give clearance on recoil
  to the lug of the breech mechanism hinge bolt, which projects … on the right" (1921 p. 14); rear end traverses on
  the saddle's rear slide; **bollards** each side for the drag rope when shifting (E on 1921 Plate VI).
- **Traversing**: top traverse **4° right and 4° left**, handwheel on a tubular nut in a swivel bearing at the
  **left rear of the saddle**; **limited to 3° each way above 16½°** elevation (stops) so the gun clears the trail
  sides on recoil; pointer and scale on the rear transom.
- **Elevating**: bracket on the rear of the **left** side piece; handwheel on the rear of a short **longitudinal**
  spindle → worm → worm-wheel → spur pinion → **elevating arc bolted to the left of the cradle** (rear end).
  Roller lock against run-down on recoil. Elevation limited by the cradle meeting the carriage body transom.
  Turns per degree: **NOT FOUND**.
- **Cradle** (bronze 1909, M.B. casting 1921): front and rear **collars joined by side pieces**; each collar has
  four openings: **the gun below, the hydraulic buffer above in the centre, a running-out (spring) press each side
  of the buffer**. Trunnions cast on the **front** collar. A semicircular brass sheet cover over the gun between the
  collars. Sight brackets both sides. Weight 15 cwt 2 qr (1921 table).
- **Recoil system – the 60-pr.'s distinctive look: three cylinders above the barrel.** Hydraulic buffer (oil,
  ~5 quarts; Mk I one valve key, Mk II two) in the centre; piston rod nutted to the lug on top of the breech ring.
  Two **spring presses** (each two banks of four springs, inner and outer) in steel cases either side; rods linked
  to the breech-ring lug. **Bullet-proof shields in two parts over the exposed parts of the spring cases** (1921
  p. 16). Gun slides on its guide ribs in the collars' guideways. A later "Mat, protecting running out presses"
  lashed to eyes on the cradle (1921).
- **Recoil length**: 1909: max **60 in**, average working **44.6 in**; Plate III "length of recoil 5′ 0″".
  1921: average working **55 in**, metal to metal **60.775 in**, safe limit **57 in**. USHA-1920 (Mk II carriage):
  "practically a constant length … approximately 57 inches". **Constant with elevation** (no cut-off gear).
  Recoil/run-out times: **NOT FOUND**.
- Brakes: swinging channel-steel arm each side, cast-iron block on the tyre, screwed rod and **leather-rimmed
  handwheel** at the front, bearing in the axletree bracket (1921 p. 13, Plate VII; 1909 Plate VI).
- Draught link at the centre of the axletree for travelling in series (engine draught).
- **No shield** for the detachment: FAT-1914 §143 says heavy guns "are unprovided with shields"; none in the
  1909 or 1921 text or plates (only the small shields over the spring cases).

### Measured from H60-1909 Plate III (scale 1/24, 12.5 px/in, ±1 in)
Origin at the axle centre; x + to the rear, y + up; z + to the gun's right. Gridded copies:
`plates/h60-1909_PlateIII_elevation_GRID_6in_origin-axle.png` (origin pixel 1800, 912 of the elevation crop)
and `plates/h60-1909_PlateIII_plan_GRID_6in_origin-axle-gunaxis.png` (origin pixel 1800, 2184 of the whole plate).
The plate shows the wheels standing on **firing shoes**, so its ground line is 1.6 in below the tyre: heights
below are given above the axle; add 30 in for height above ground with the wheels on the ground.

| Point | x (in) | y above axle (in) | Note |
|---|---|---|---|
| Muzzle face | −122.5 | +21.6 | bore axis; table: axis 4 ft 4.4 in = 52.4 in above ground (+22.4) |
| Chase/jacket shoulder | −76 | | (Plate I: 46.5 in from muzzle) |
| Front of the recoil-cylinder group (front caps) | −59.5 | top +35.5, underside ≈ +27 | three cylinders over the barrel |
| Trunnion | ≈ −10 | ≈ +22.5 | on the cradle's front collar, ≈1 in above the bore axis |
| Cradle rear collar | +22 to +31 | | elevating arc on its left side |
| Breech face (firing position) | +45.5 | +21.6 | = muzzle + 168.05 |
| Traversing handwheel (left), face-on, ≈12.7 in dia | +37.5 | ≈ 0 | |
| Elevating handwheel (left, on longitudinal spindle) | ≈ +45 | ≈ +6.5 | seen edge-on; position approximate |
| Trail underside reaches ground | ≈ +97 | −30 | |
| Spade blade tip | +116.4 | 9.7 in below ground | |
| Trail eye (tip) | +135.5 | ≈ −24 (7.6 in above ground) | 1909 dims: length trail on ground with gun 21 ft 7 in – checks (258 vs 259 in) |
| Width over hub caps (plan) | | | 78.6 in (table 6 ft 6.5 in) |
| Tyre centre planes (plan, at top of wheels) | | | z +30.7 (right), −27.7 (left) → 58.4 in apart; **table track 5 ft 2 in (62 in): unresolved, see below** |
| Gun axis vs trail centre (plan) | | | gun ≈ 1.5–2.7 in **left** of the trail centre (matches the left-hand pivot) |
| Cylinder group width (plan) | | | ≈ 22 in overall |

## Wheels and track

- 1909: 1st class "B" **No. 10**, 5 ft dia, **14 spokes**, manganese-bronze nave of two flanges and 14 bolts,
  removable pipe box, **6-in steel tyre with rounded edges**; roller scotch 4¾ in on chains (p. 12).
- 1921 (Mk I carriage): 1st class "B" **No. 12**, 5 ft, **14 oak spokes, 7 ash felloes, 6 × ¾-in steel ring tyre**,
  14 nave bolts nutted back and front alternately, spoke shoes, 14 countersunk tyre bolts (2 per felloe)
  (p. 12, PDF 19). This is the wheel of the 6-in 26-cwt (whose model already exists) – weight 4 cwt 0 qr 24 lb each.
  Limber: No. 10 wheels, 5 ft, 14 spokes.
- Axletree 1st class "B" No. 3, tubular, dust excluders; draught link at its centre.
- **Track 5 ft 2 in** (1909 p. 14 and 1921 p. 44); USHA-1920 for the Mk II carriage: 63.5 in centre to centre.
  The 1909 plan shows the tyres 58.4 in apart while matching the 6 ft 6.5 in overall width; **the cause of the
  3½-in difference is NOT FOUND** (dish/set of the axle arms not stated). Recommend the table's 62 in at the
  ground and the plan's hub length (≈10 in from tyre centre to cap tip).
- **Firing brake shoes** (1909 p. 9): grooved steel plates with loops and guides, slung from the axletree and
  tied to the trail by wire ropes; carried in the trail. **Struck out of the drill by the amendment of 31 Dec
  1909** (H60-1909 amendment slip, PDF 26–28). Not in the 1915 drill: **not used 1916–17 (ASSUMED from that)**.
- Girdles/pedrails for the 60-pr.: **NOT FOUND** for the Mk I on the Western Front. In Sinai, AWM H03857
  (c. 1917, El Arish) shows a 60-pr. on wide "special wheels designed to give traction in the sand" (caption)
  with a **24-horse** team. The FSM-1916 lists "Planks, moving guns, special, 9 ft × 15 in" (2 carried).
- Mk II carriage (USHA-1920 p. 195): "tractor type" wheels, 60 in dia, **12-in tyres with diagonal cleats**,
  internal brake shoe on a brake ring.

## Sights and laying

- **1909 / 1916 fit (Mk I carriage)**: **oscillating sight** (rocking-bar type) at the **left rear** of the
  cradle with telescope No. 5 on a telescope carrier (later the **No. 7 dial sight on carrier No. 3**: FSM-1916
  stores "Carrier, No. 7 dial sight, No. 3"; 1921 Plate VI note "oscillating sight with No. 3 carrier will be
  replaced by the No. 6 carrier"); a separate **dial sight** socket at the front of the cradle (right or left);
  **tangent sight and fore sight on the right** (fore sight over the right trunnion). Oscillating sight set 2° 20′
  left of vertical for drift; tangent sight bracket bored 1° 30′ to the vertical; range scales to 10,400 yds.
- 1921: No. 6 carrier with **No. 7 dial sight on the left**; tangent, fore sight and **No. 1 dial sight on the right**.
- USHA-1920 (Mk II carriage, as used 1917–18): "oscillating sight being used for laying in elevation and the dial
  sight for direction" (left); tangent and fore sight (right) for direct laying.
- Heights (1909 table p. 14): dial-sight line right 5 ft 10.3 in, left 5 ft 11.3 in; **oscillating sight line
  6 ft 0.5 in**; fore/tangent sight line 5 ft 6.9 in; carriage without sights 5 ft 8 in. 1921: dial sight line
  6 ft 5.9 in. Positions in plan and side: 1909 **Plates VII and VIII** ("arrangement of oscillating and dial
  sights", 300 dpi) – rendered, not yet measured.
- Laying (GD60-1915 pp. 6–9): **No. 3 lays** (stands on the laying step, levels the sight, sets elevation and
  deflection, directs No. 4 "Elevate – Halt", "Trail right – Halt"); **No. 4 works the elevating and traversing
  gears**. Aiming posts about 50 yds in front, in line with the **rocking-bar sight**. On a side slope the
  traversing gear is set so the breech is 1–2° towards the higher wheel. Trail shifted with a drag rope on the trail
  handles, No. 1 watching from behind the trail. Field clinometer Mk III or IV carried (FSM-1916).

## Elevation, traverse, recoil figures

| Item | Value | Source |
|---|---|---|
| Elevation / depression on the carriage | 21° 30′ / 5° | H60-1909 p. 7; H60-1921 p. 11 |
| Elevation in the range tables | 2-c.r.h. table to 34° 48′; reduced charge "extended to elevation 35°" (Minute 27581) | RT60-AWM: implies the trail dug in; Q 8654 (1918) shows "the hasty excavation for the trail" |
| Top traverse | 4° R and L; 3° each way above 16½° | both handbooks |
| Recoil | constant, ≈55–57 in working, 60–60.8 in max | see above |
| Upsetting angle (carriage / limber) | 33° / 43° | 1909 and 1921 tables |

## Weights

| Item | cwt qr lb | lb | Source |
|---|---|---|---|
| Gun with breech mechanism | 39 0 0 | 4,368 | both |
| Carriage with wheels, gun and 2 firing shoes | 91 3 7 | 10,283 | H60-1909 p. 14 (W-60's "4 tons 11 cwt 3 qr 7 lb") |
| Carriage with gun, fully packed (Mk I) | 88 0 1 | 9,857 | H60-1921 p. 45 (PDF 52) |
| Carriage and gun with limber | 108 1 7 (1909); 104 2 1 (1921) | 12,131 / 11,705 | |
| Limber, packed (without 2 projectiles) | 16 2 0 | 1,848 | both |
| On fore (limber) / hind (gun) wheels, **gun travelling** | 41 3 0 / 66 2 7 (1909); 39 3 10 / 64 2 19 (1921) | | |
| On fore / hind wheels, **gun in firing position, limbered** | 20 2 3 / 87 3 4 (1909); 20 0 1 / 84 2 0 (1921) | | why the gun is run back to travel |
| Pressure of trail on ground, firing | 4 3 4 | 536 | 1921 |
| Mk II carriage + Mk I gun (US) | | 12,096 (carriage 7,238) | USHA-1920 p. 192 |
| Mk III carriage + gun | 100 0 21 | 11,221 | 1921 |

## Ammunition and ballistics

**Muzzle velocity and charges** (RT60-AWM; H60-1909; TOA-1915; H60-1921 table p. 54, PDF 61):

| Charge | Propellant | MV | Source and date |
|---|---|---|---|
| Full, Mk I cartridge | 9 lb 7 oz cordite M.D. size 16, silk bag with 4 braid hoops, igniter both ends (~16 dr), ≤17.0 in long, ≤4.3 in dia | (2,080 f.s.) | H60-1909 p. 24, Plate XVIII |
| Full, Mk II | 9 lb 12 oz cordite M.D. size 16 | | TOA-1915 p. 67, Plate V |
| Full (range tables) | 9 7/16 lb cordite M.D. size 16 (amended in ink to 15) or 10 5/16 lb N.C.T. 22 | **2,080 f.s.** | RT 40/W.O./6040 (6/18) and 6465 (5/18) |
| Full, Mk III (1921) | 9 lb 7 oz M.D. or R.D.B. size 15, sticks 17.25 in | | H60-1921 p. 55 |
| Reduced 1916–18 | **4 lb 15 oz 6 dr cordite M.D. size 11** | **1,550 f.s.** | RT 40/W.O./5998 ("based on practice of 10th May 1916") and 5587/6512; marked with a **blue band** (MARK-1918 p. 58) |
| Reduced 1921 | 6 lb 6 oz M.D. or R.D.B. size 11, red band | | H60-1921 p. 55 |

Cartridges packed 12 in a "Case, powder, metal-lined, whole" (1909), 10 full or 12 reduced (1921). Bag charge,
no case; fired by a tube in the axial vent.

**Shell, all 60 lb** (filled and fuzed):

| Nature | Head | Length | Body / band dia | Filling | Fuzes | Source |
|---|---|---|---|---|---|---|
| Common lyddite Mk I | ogival | 15.48 in | 4.97 / 5.125 | lyddite | No. 17 D.A. (1915) | H60-1909 Plate XIX |
| Common lyddite Mk II / III | **2 c.r.h.** (11.16-in radius drawn) | **19.05 in** | 4.97 / 5.125 | lyddite, 1-in G.S. fuze hole | No. 17 | H60-1909 Plate XX; TOA-1915 p. 207, Plate XXXIII ("nearly 4 calibres long") |
| Shrapnel Mk I | 2 c.r.h. | 15.28 in | 4.97 / 5.125 | ~990 bullets (35–37/lb) in resin, 4½ oz powder burster | T. & P. No. 83 (later 82, 88, 94) | H60-1909 Plate XXI; TOA-1915 p. 178 |
| H.E. Mk IXc / Xc (1917 on) | **8 c.r.h.** | 18.93 / 18.84 in | 4.99 / 5.21 max | H.E. 6 lb 2 oz / 6 lb 0 oz 8 dr | No. 106/106E, 101E with gaine No. 2 | H60-1921 p. 56, Plate XXV |
| Shrapnel Mk IVc | 8 c.r.h. | 16.x in (OCR) | 4.90 / 5.21 | 681 bullets, 4 oz burster | T. & P. No. 88 | H60-1921 p. 57, Plate XXVII |
| Gas Mk Vc | 8 c.r.h. | as H.E. IXc | | chemical | No. 106 | H60-1921 Plate XXVI |
| S.K. (lachrymatory) | 3 c.r.h. | | | | No. 100 | RT 40/W.O./3198 (provisional, 7/16) |

- **Correction to the brief**: the 1917 streamlined shell was **8 c.r.h.**, not 4 c.r.h.: full-charge table
  40/W.O./6465 "Projectiles H.E. with No. 100 fuze, Shrapnel; C.R.H. 8 … based on practice of 26.4.17".
- 1914 scale of issue 70% shrapnel / 30% H.E. (W-60, grade D). Lyddite "not intended … against personnel in the
  open" (FAT-1914 §109).
- Fuze for 1916 H.E.: No. 100 (reduced table 5998); No. 101 with gaine; No. 106 from 1917 (handbook 1921).

**Range table extracts** (RT60-AWM; elevation ° ′; TOF s; standard conditions):

| Range yds | 2 c.r.h., full 2,080 f.s. (40/W.O./6040) elev / TOF / descent / rem. vel. | 8 c.r.h., full 2,080 f.s. (6465) elev / TOF | 2 c.r.h., reduced 1,550 f.s. (5998) elev / TOF |
|---|---|---|---|
| 1,000 | 0 43 / 1.57 / 0 49 / 1,779 | 0 41 / 1.51 | 1 17 / 2.09 |
| 2,000 | 1 36 / 3.39 / 1 59 / 1,516 | 1 28 / 3.16 | 2 52 / 4.51 |
| 3,000 | 2 42 / 5.54 / 3 42 / 1,302 | | 4 46 / 7.25 |
| 4,000 | 4 04 / 8.03 / 6 05 / 1,141 | 3 24 / 7.09 (desc. 4 47, 1,329) | 6 59 / 10.24 |
| 5,000 | 5 46 / 10.81 / 9 07 / 1,038 | 4 37 / 9.39 (6 58, 1,208) | 9 29 / 13.47 |
| 6,000 | 7 45 / 13.88 / 12 40 / 977 | ≈6 04 / 11.96 | 12 20 / 16.97 |
| 7,000 | 10 02 / 17.16 / 16 41 / 932 | 7 47 / 14.79 (12 39, 1,064) | 15 35 / 20.79 |
| 8,000 | 12 36 / 20.69 / 21 03 / 897 | | 19 19 / 25.06 |
| 9,000 | 15 27 / 24.45 / 25 43 / 875 | 12 00 / 21.10 (19 38, 993) | 23 42 / 29.91 |
| 10,000 | 18 34 / 28.47 / 30 35 / 866 | 14 31 / 24.60 (23 32, 970) | 29 22 / 36.00 |
| 11,000 | 22 03 / 32.81 / 35 34 / 862 | 17 21 / 28.39 | — |
| 12,000 | 26 18 / 37.81 / 40 38 / 869 | 20 33 / 32.48 (32 09, 952) | — |
| 13,000 | 31 17 / 43.79 / 46 20 / 882 | | — |
| Last row | 13,600: 34 48 / 48.01 | 15,000: 33 18 / 47.99 (47 22, 995) | 10,700: 35 15 / 42.18 |
| **At 21° 30′ (carriage limit)** | **≈10,850 yds** (10,800 = 21 18) | **≈12,280 yds** (12,300 = 21 35; USHA-1920: 12,280) | **≈8,520 yds** (8,500 = 21 24) |

50% zones (2 c.r.h. full): 31.9 × 0.4 yds at 1,000; 39.3 × 4.4 at 5,000; 88.0 × 15.4 at 10,000. Drift 0° 39′ L
at 10,000. Temperature correction 12.3 f.s. per 10 °F (M.D.). The 8-c.r.h. "descent / remaining velocity"
figures were read from the facing page, whose rows sit half a line lower: check against `plates/rt60…pdf054–060`
if used. W-60's "10,300 yds early" is not borne out by the 1918 printing of the 2-c.r.h. table (it supersedes
40/W.O./3272, which was not found).

## Detachment and drill (GD60-1915)

- **Ten men**, No. 1 in command (p. 3). Duties (pp. 4–6): **1** commands, checks buffer before leaving the
  park, uncaps the fuze; **2** breech, opens and closes it, tube and lanyard, fires; near-side brake on the march;
  **3** lays; off-side brake on the march; **4** elevates and traverses, **loads and rams**, laying steps, aiming
  posts; **5 and 7** alternately bring shell and the rammer; **6** brings cartridges; **8** issues cartridges;
  **9 and 10** fix/set fuzes and issue shell. 6 and 7 handle the coupling block.
- **Posts in action** (p. 8): 1 where he can superintend; **2 close to the breech, right**; **3 close to the
  breech, left**; **4 in rear of 3**; 5 and 7 at the wagon for projectiles; 6 at the wagon for cartridges; 8
  issues cartridges; 9 and 10 issue projectiles. Handspikes laid one yard clear, 2 and 3 in line with the wheels,
  4 and 5 in line with the trail handles (p. 7).
- **To load** (p. 8, PDF 8): 5 or 7 brings the shell "point to the right, on the left of the trail" and hands it
  to 4; **"4 stands on the loading platform, left side to the breech, turns to his right and receives the shell
  point to the left, and places it just inside the bore and rams it hard home"**; 1 uncaps the fuze; 8 → 6 →
  cartridge to 4, who places it in the bore and steps clear; **2 closes the breech**.
- **To fire** (p. 9): 1 gives the gun's number; 2 hooks the lanyard to the tube and steps clear of the wheel,
  lanyard in the right hand; 3 and 4 step clear; 1 "Fire"; 2 jerks the lanyard. After the round 4 brings the gun
  to a convenient position for loading, 2 opens the breech and puts in a fresh tube, 3 relays.
- Misfire: wait 10 s, change the tube; if it goes on, 3 minutes before opening the breech (p. 9).
- **Rate of fire: NOT FOUND** in any grade A or B source.

## Organisation and use 1916–17, including Palestine

- **Establishment (FSM-1916, PDF 18–21)**: heavy battery of **four 60-pr. guns** with ammunition column:
  battery 5 officers, 162 all ranks; 86 heavy draught horses; total with column 205 all ranks, 162 horses.
  Transport: **4 gun carriages with limbers, 16 drivers, 32 heavy draught horses (8 per gun)**; 8 ammunition
  wagons with limbers (32 HD horses, 4 each) in the battery, 4 more with the column. FAT-1914 p. 107: "the normal
  team of eight"; extra horses on the limber outriggers. Photographs show 10 (AWM EZ0071, France June 1916) and
  24 (AWM H03857, Sinai). 12 spare heavy draught horses per battery.
- **Six guns from 30 June 1916** for the Western Front (W-60 citing Farndale, grade D/C); **ASSUMED** most still
  had four on 1 July 1916.
- **Ammunition**: 2 rounds on the gun limber (only with the gun in the firing position, in trays behind the limber
  boxes – they balance the limber), wagons 2 per gun, column and G.S. wagons 40 + 40; 160 with field units, 500
  per gun in the field (FSM-1916 p. 59). Mk II wagon: 6 H.E. + 6 shrapnel, 12 cartridge cylinders; wagon limber
  8 + 8, 16 cartridges; H.E. compartments painted yellow (1921 pp. 25–27).
- **Intervals** (FAT-1914 §127–128): heavy battery **25 yds** muzzle to muzzle at full interval (12 half,
  6 close); frontage of a heavy battery 75 yds. Cover to hide flash about 20 ft for heavy guns.
- **Holt tractors**: the Mk II carriage's steel wheels "requiring Holt 75 tractors" (W-60, grade D). The Mk I
  limber has draught joints for an "engine draught connector" and series towing (both handbooks).
- **Palestine (EEF)**: April 1917 "XCVI Heavy Artillery Group (four 4-gun 60-pdr, one siege battery)"; March
  1917 an ad hoc 60-pr. battery of six guns (EEF, grade D, citing Preston 1921). 109th Heavy Battery with 96th
  Bde RGA, 4 × 60-pr. (wartimememoriesproject, D). Seven 60-pr. batteries in Palestine at the end of the war
  (W-60 citing *Statistics of the Military Effort*, 1922, p. 451). Sun helmets and shorts, open desert positions
  (AWM J06536). **Batteries at Third Gaza and their carriages: NOT FOUND**; lead: *Allenby's Gunners*.

## Travelling vs firing position (confirmed)

H60-1909 p. 7; H60-1921 pp. 11–12, 22; GD60-1915 pp. 6–7, 11.
- For the march the **saddle, carriage body, cradle and gun together are run back along the trail** "to ensure
  an equitable distribution of the load between the limber and carriage wheels"; held by the housing stops (B);
  the gun is **elevated until the breech ring rests on the gun rest/supporting plate** (D) at the rear of the trail
  and clamped (A) with a **holding-down strap**; the gun rest must be removed for firing.
- To shift (drill): "Prepare to shift the gun" – handspikes out, holding-down strap released, housing stops
  lowered, a drag rope hooked to each side of the carriage body (round the **bollards**), the detachment on the
  ropes, "**extra men are required … if no extra men are available, tackles may be used**"; "Heave", "Halt";
  2 and 3 fix the locking bolts (E). Usually done in the "preliminary position". The trail must not be unlimbered
  with the gun forward unless the locking bolts are in.
- Travel distance: from Plate III, breech face +45.5 in (firing) to ≈ +98 in (travelling, dashed outline at the
  gun rest), i.e. **≈52 in back (M, ±3 in)**; the travelling gun lies sloped, breech down on the rest. Lengths
  with limber: 23 ft 6 in (travelling, no pole) vs 28 ft 6 in (gun forward).
- Mk II carriage: no run-back (gun travels forward over the carriage wheels, held by a travelling lock).
  Mk III: only the gun is pulled back, with a crosshead and drag ropes (1921 p. 19).

### Carriage Marks in 1916–17
- **Mk I** (1904–05; 1909 handbook): as described here. Western Front 1916 photographs Q 563/Q 564 (May 1916)
  show wooden-wheeled carriages.
- **Mk II** (wartime): no run-back; steel tractor wheels 5 ft × 12 in; about 1 ton heavier (W-60, D;
  USHA-1920, A/B). IWM captions/Commons notes put it at **Bazentin-le-Petit, Oct 1916 (Q 4365)** and
  **Feuchy Chapel, Apr 1917 (Q 5211)**. "Obsolete" by 1921.
- **Mk III** (after June 1916 per W-60): simplified run-back of the gun only, wooden wheels; 1921 Plates X–XI.

## Period photographs

| Key | Photograph | What it shows |
|---|---|---|
| Q 563, Q 564 | IWM, "A 60 pounder gun of the RGA in action. Dainville, 12th May 1916" | Mk I carriage, wooden wheels, gun at high elevation; emplacement walled with **wattle hurdles**, overhead **screen of branches/foliage** on poles; logs and planks under the wheels and trail; men in shirtsleeves and caps; a man kneeling with a shell; the loading footboard and spade end visible from the rear (Q 564) |
| Q 831 | IWM, "60-pounder guns of the RGA in action at Contalmaison, July 1916" | Battery in the open, each gun under a **camouflage net spread on a timber goalpost frame** |
| EZ0071 | AWM, "France c. June 1916 … ten horses pulling a 60 pounder" | Gun **in the travelling position** (barrel run back) on its limber, 10-horse team, dusty road, light railway |
| Q 917, Q 1461 | IWM, Sept 1916 | Gun moving up, Becourt Wood; horse-drawn on the Albert–Fricourt road (not viewed) |
| Q 4364–4366 | IWM, Oct 1916, Bazentin-le-Petit | Hauling through mud; Q 4365 on a **Mk II carriage** (steel wheels) |
| Q 5211 | IWM, "Battery of 60 pounders firing in the open at Feuchy Chapel", Apr 1917 | Mk II carriages, open position, timber and debris strewn, ammunition boxes stacked by the guns |
| Q 3019, Q 3020 | IWM, Wieltje, 5 Sept 1917 | Gun hauled out of its emplacement under a scrim net; steel helmets |
| Q 3140 | IWM, Langemarck, 12 Oct 1917 | Guns in waterlogged shell-ground, boards and boxes |
| Q 6345 | IWM, north of Ypres, 3 Aug 1917 | Getting a gun into position (not viewed) |
| Loading60PdrGun | Commons, source not stated | Loading at high elevation; the three cylinders over the barrel, dial sight high on the left |
| H03857 | AWM, El Arish c. 1917 | 60-pr. and limber on broad sand wheels, 24 horses (caption) |
| J06536 | AWM, Sinai | Battery firing in open desert, high elevation; detachment in sun helmets and shorts |
| "94th Heavies" | Commons, "Capture of Jerusalem 1917" | 60-prs of 94th Heavy Battery parked in line in a tented camp |
Thumbnails in `photos/`. Colour (paint) of the gun: **NOT FOUND**; photographs show a plain dark finish.

## Rendered plates (`scratchpad/sources60/plates/`)

| File | Shows | Scale / use |
|---|---|---|
| `h60-1909_slv-img064_PlateI_gun_dimensioned.png` (+ `_ROTATED_breech-left`) | Gun in section with all diameters and lengths | 1/24, 300 dpi = **12.50 px/in**; best gun source |
| `h60-1909_slv-img065_PlateII_breech_mech.png` | Breech mechanism end view and section | 1/8 |
| `h60-1909_slv-img066_PlateIII_carriage_MkI_elevation_plan.png` | **Mk I carriage, elevation and plan**, travelling position dashed, firing shoes | 1/24, 12.5 px/in; grid copies `h60-1909_PlateIII_*GRID*` |
| `h60-1909_slv-img067/068_PlateIV/V` | Hydraulic buffer; running-out springs (very wide folded plates) | 1/4 |
| `h60-1909_slv-img069_PlateVI_brake_gear_draught.png` | Brake gear and draught connector, plan | scale bar on plate |
| `h60-1909_slv-img070/071_PlateVII/VIII` | Arrangement of oscillating and dial sights, side and plan | to measure sight positions |
| `h60-1909_slv-img072–075_PlateIX–XII` | Oscillating sight; dial sight No. 2 (photographs) | scale bars |
| `h60-1909_slv-img076/077_PlateXIII/XIV` | Carriage limber, side and plan, dimensioned | |
| `h60-1909_slv-img078/079_PlateXV/XVI` | Ammunition wagon and limber (photographs) | |
| `h60-1909_slv-img081–084_PlateXVIII–XXI` | Cartridge 9 lb 7 oz; lyddite Mk I, Mk II; shrapnel Mk I, dimensioned | 1/3 |
| `h60-1921_pdf085…118_Plate*` | All 34 plates of the 1921 book (I–XXXIV) | Plates VIII, IX, X, XI high-res (X–XI = Mk III carriage, 1/16); the rest low-res |
| `h60-1921_pdf090_PlateVI_carriage_MkI_side_rot.png` | Mk I carriage side, 1921 | **distorted scan – do not measure** (lengths ≈10–20% short) |
| `toa1915_pdf079.png`, `toa1915_pdf243.png` | Cartridge 9 lb 12 oz Mk II; common lyddite Mk III (colour) | |
| `markings1918_pdf059_PlateI_60pr_cartridge_markings.png` | Cartridge bag markings | |
| `USHA1920_pdf197…202_*` | Photographs of a Mk I gun on the Mk II carriage (in battery, travelling, limbered, rear right) | |
| `rt60-AWM2023.9.12_pdf0xx.png` | Range-table title, notes and table pages | |

## ASSUMED / NOT FOUND

- **Firing lock in 1916–17**: ASSUMED friction T tube (1909 fit, 1915 drill wording); the P.H. lock of 1921 may
  have been fitted earlier.
- **Breech carrier swing angle**, breech-screw length: NOT FOUND (measure from Plate II if needed).
- **Guide-rib section**, cradle cover outline, spring-case and buffer diameters individually: not dimensioned;
  only the envelope measured (±1 in).
- **Track**: table 62 in vs plan 58.4 in – unresolved.
- **Turns of the handwheels per degree**: NOT FOUND.
- **Recoil and run-out times**: NOT FOUND.
- **Rate of fire**: NOT FOUND.
- **Paint colour**: NOT FOUND.
- **Platforms**: none described in the handbooks or drill; photographs show planks/logs under wheels and trail
  (Q 563/564). Platform form ASSUMED from photographs.
- **Which 1916–17 batteries had Mk I vs Mk II carriages**: NOT FOUND (photographs only).
- **Gun interval in 1916–17**: FAT-1914 gives 25 yds; wartime practice not found.
- **Palestine**: batteries and carriage marks at Third Gaza NOT FOUND; sand wheels' design NOT FOUND (H03857 only).
- **Range table 40/W.O./3272** (the 1916 2-c.r.h. full-charge table) not found; the 1918 reprint (6040) used.
- The 8-c.r.h. right-hand-page values (remaining velocity, descent) are read with a possible one-row offset.

## How the 60-pounder was modelled (src/heavy/gun60.js, drill60.js, crew60.js, tutorial60.js; src/heavies.js)

**The model** follows H60-1909 Plates I, III and VII, read on a 6-in grid from the axle, and the dimension table.
- Gun profile from Plate I as tabulated above; bore 5 in, 24 grooves, 1 turn in 30 calibres; chamber 21.9 in.
  **ASSUMED:** breech screw 5½ in long (not given); guide ribs 1.6 × 1.2 in (section not given).
- Bore axis 52.4 in above the ground (table); trunnions 0.6 in above the bore, 10 in ahead of the axle (Plate III);
  muzzle 122.5 in ahead of the axle and breech face 45.5 in behind it, run out.
- Recoil cylinders from Plate III elevation and plan: spring cases 8½ in across, 7.1 in either side of the bore's
  vertical plane, their axes 9.55 in above the bore; the buffer 5 in across between and above them; the group
  from 59.5 in ahead of the axle back to the rear collar at 26–31 in behind it. The crosshead on the breech ring
  carries the three rods, which draw out of the cylinders as the gun recoils (55 in, constant). The springs are
  drawn as two helices in each case (inner and outer banks, 1921 p. 16), seen in the cutaway.
  Checked 14 Dec 2026: the rods were 70 in long and came 1 in out of the cylinders at full recoil, leaving the
  gun joined to its recoil system by nothing; and the springs were compressed from their rear ends. Now each
  running-out rod runs forward to a head at the front of its springs and draws them back against the case's
  rear end, and the buffer's rod to a piston just behind the buffer's front gland; at full recoil the heads
  stop 29 in and the piston 7 in short of the cylinders' rear ends. **ASSUMED:** the heads' and the piston's sizes, and that the rods take
  the springs at their front ends (the usual arrangement of a spring press; not read in the handbooks).
- The gun stands 2.2 in left of the carriage's centre (Plate III plan: 1.5–2.9 in), the carriage body pivoted
  there; track 62 in (the table; the plan's 58.4 in is unresolved).
- Trail from Plate III: 38.7 in high at the front, falling about 15° to the ground 96 in behind the axle, a sole
  to the spade (116.4 in, 9.7 in deep) and the eye at 133.5 in. Open over its middle back to the rear top plate
  at 100 in. **Checked:** at 21° 30′ and full recoil the breech passes 3 in above the trail's bottom plate and
  clears the rear transom; this needs the gun rest taken off, as the 1921 handbook says it must be to fire.
  **ASSUMED:** spade width 24 in; the chequered footboard 30–50 in behind the axle (plan).
- Wheels: the No. 12 wheel of the 1921 handbook, the same pattern as the 6-in howitzer's (that model reused).
- Sights: the oscillating sight on the left of the cradle's rear collar (Plate VII, its line 6 ft 0.5 in), the
  No. 7 dial sight on its carrier at the bar's rear end. **ASSUMED:** where on the bar the 1916 carrier held the
  dial sight (no plate of the 1916 fit found). The front dial-sight socket is drawn empty. Fore and tangent
  sights on the right.
- Breech: single-motion, carrier hinged on the right. **ASSUMED:** the carrier's swing, 105° (not given); the
  lever's shape and the friction tube for 1916–17 (see above).
- Handwheels: traversing 12.7 in across on the saddle's left rear (Plate III); elevating on a longitudinal
  spindle at the left rear of the carriage body, 9 in across (**ASSUMED**: seen edge-on).

**Ballistics.** The range tables (RT60-AWM) are matched by a drag law, not by the plain square law the field guns
use: the G1 drag curve with Mach number, half as much again above Mach 1 (fitted), and a constant for each charge
so that 21° 30′ gives 10,850 yds (full) and 8,520 yds (reduced). Against the tables (elevation, time of flight):

| Range | Full, table | Full, model | Reduced, table | Reduced, model |
|---|---|---|---|---|
| 2,000 | 1° 36′, 3.4 s | 1° 32′, 3.4 s | 2° 52′, 4.5 s | 2° 52′, 4.6 s |
| 4,000 | 4° 04′, 8.0 s | 3° 59′, 7.9 s | 6° 59′, 10.2 s | 7° 07′, 10.3 s |
| 6,000 | 7° 45′, 13.9 s | 7° 35′, 13.6 s | 12° 20′, 17.0 s | 12° 32′, 17.0 s |
| 8,000 | 12° 36′, 20.7 s | 12° 20′, 20.2 s | 19° 19′, 25.1 s | 19° 22′, 24.8 s |
| 10,000 | 18° 34′, 28.5 s | 18° 23′, 27.8 s | — | — |

- Scatter from the full-charge table's 50% zones at 5,000 yds (39.3 yds in range, 4.4 in line): about 0.058° in
  elevation and 0.038° in line, one standard deviation.
- Shrapnel: the time fuze set from the table, fuzed by the same rule as the 18-pr's (burst short of and above the
  target); about one round in ten grazes first. ~990 bullets (Mk I).
- **ASSUMED:** the lyddite shell's burst and crater, scaled from the 4.5-in's by the cube root of the 1917 H.E.
  filling (6 lb 2 oz; the lyddite filling not found); run-out 1.6 s (not found); the spade bedding in over the
  first rounds, as the 6-in's drill describes (not described for the 60-pr). The 8-c.r.h. shell of 1917 is not
  modelled.

**The drill** (GD60-1915; drill60.js, crew60.js): the order of the work is the drill's; the times (about 18½ s a
round) are **ASSUMED** (no rate of fire found). No. 4 brings the gun down to load if it is laid high: the drill
says "a convenient position for loading"; **ASSUMED** 5° when laid above 8°. The shell stands at the left rear and
comes up "on the left of the trail"; the cartridges at the right rear (**ASSUMED**). The layer stands on the rear
sighting step (C) to the sight. The rammer's length (8 ft) and the friction-tube lanyard's form are **ASSUMED**.

**On the maps.** A heavy battery of four 60-pounders, 25 yds apart (FAT-1914), stands to the right of the siege
battery and a little further back, about 1,375 yds behind A Battery, on all three maps. **ASSUMED:** where it
stood (no rule found), and four guns (six from mid-1916 rests on a secondary source). The position as the
Dainville photographs of May 1916 show it: wattle hurdles round the flanks, a screen of branches on poles
overhead, planks under the wheels and logs under the trail; in Palestine, in the open (AWM J06536). The aiming
posts 25 and 50 yds out in front, 10° left (the angle **ASSUMED**). The siting in Palestine is **ASSUMED** as for
the 6-in: seven 60-pr batteries served there by 1918 (W-60, citing *Statistics of the Military Effort*).

## Corrections (1 Dec 2026, after the user's review)

- **The shells' heads.** The first model spread each 2-c.r.h. head over more length than its radius can span, and
  filled the rest with a thin neck under the fuze. Redrawn from Plates XX and XXI (1/3): the lyddite shell's head
  struck with the plate's 11.16-in radius, tangent 13.47 in up and cut flat at the fuze-hole bush (2.0 in across)
  at 19.05 in; the shrapnel's from 10.32 in, flat at 2.6 in across. The driving band 0.6–2.1 in up. The 6-in
  howitzer's shell had the same fault and is redrawn from its Plate XXXIII (H6-1919): tangent at about 15 in, flat
  at the fuze hole 2.45 in across. The fuzes (not on the plates) stay **ASSUMED** in their proportions: the No. 83
  time fuze from the Royal Laboratory's drawing the user supplied.

## The report and the sense of power (sound design and effect, 1 Dec 2026)

- Each gun's report is built from its charge and muzzle velocity: the shell's own shock wave only above the speed
  of sound (the 18-pr and 60-pr crack; the 6-in only faintly at its full charge; the 4.5-in never), a blast louder,
  lower and longer the bigger the charge (the 6-in's 4 lb 11¾ oz and the 60-pr's 9 lb 7 oz from the handbooks;
  the 18-pr's and 4.5-in's **ASSUMED** about 1¾ and 2 lb), a howitzer softer on a low charge, a long rumble after
  a heavy gun, and the ears dulled for a moment right beside one. Sound design on those principles, not recordings.
- The camera shakes harder and further off for a heavier gun, with a slower shudder near the heavies; the heavies'
  carriages jolt up about the spade and kick back on firing, then settle in a few bounces (0.35° for the 6-in, 0.45°
  for the 60-pr at low elevation: **ASSUMED**, no source measures them); the blast throws up more dust round them.

- **Revised the same day, after the user's second review ("you still don't really hear or feel the difference").**
  The differences had been mostly in the deep bass (30–90 Hz), which laptop speakers and most headphones barely
  play, and the compressor that holds sixteen guns together squashed every report to about the same level. Now
  the heavies' reports go past the compressor (into the limiter only), so they are genuinely louder; their thump
  is driven through a saturating curve so that its harmonics, which small speakers can play, carry the low note;
  and the report rolls back off the country in a train of echoes for several seconds (six for the 60-pr, four for
  the 6-in). The field guns: the 18-pr a sharp bark, the 4.5-in a duller whump. Firing near you, a heavy gun now
  punches the view in for an instant, throws the light of its flash over the picture, and shakes the view harder
  and from further off.

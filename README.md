# QF 18-Pounder and QF 4.5-inch Howitzer

Interactive 3D models of two British WWI field pieces, built with three.js: the **Ordnance, Q.F. 18-pr. Mk II on Carriage, Field, Mk I** and the **Ordnance, Q.F. 4.5-in. Howitzer Mk I**. Everything — geometry, textures, smoke and sound — is generated in code; there are no asset files.

**What this is.** A demonstration of how British field artillery was meant to be set up and worked in the middle years of the First World War, about 1916–17: a brigade of the Royal Field Artillery, its guns, detachments, observation posts and chain of command, and what lay behind and in front of it. The guns, their drill, their ballistics and shellfire, and the distances between things are as accurate as I can make them. The setting is not. The maps are typical of the Western Front and of Palestine rather than any real place or day, and the targets downrange are there to show how the gunnery and targeting worked, not as working models of a German position. Where the demonstration simplifies, it says so (see *What is simplified, and why*).

## Run it

ES modules need to be served over HTTP (opening `index.html` directly from disk won't work):

```bash
python3 serve.py
```

Then open <http://localhost:8123>. Choose any of the sixteen guns under **Your gun** (key `2`); the address remembers it (`?gun=B3`, say), and `?gun=how45` still opens No. 1 of the howitzer battery. Choose the ground under **Map**, below that: flat open farmland in summer (the default), rolling chalk downs in spring (`?map=downs`), or dry hills in Palestine in the autumn of 1917 (`?map=hills`). Changing the map reloads the page, keeping your gun. (`npm start` runs the same command.) `serve.py` is a plain static server with browser caching turned off, so edits to the source always load on refresh. An internet connection is needed the first time, for three.js from jsDelivr and the Google Fonts.

**Start here.** The page opens on the battery at work, the camera drifting slowly, with five ways in: the laying tutorial, a fire mission, the ammunition, the guns at night, or the creeping barrage. *Explore on your own* (or `Esc`) goes straight to your gun. It can be turned off from the start screen, and **Learn** in the dock brings it back. (`?nostart` in the address skips it once.)

## What works: the 18-pounder

- **Load → fire → eject cycle.** A round lifts off the ready-use row on the tarpaulin, swings in line with the bore while its fuze is set, and is rammed into the open breech. The single-motion breech closes (lever lifts, the interrupted screw turns to lock, the carrier swings home), the firing lever is pulled, and the gun fires.
- **Recoil system (Mk I carriage, hydro-spring).** The recoil gear sits *above* the barrel, in a long spring case fixed into the cradle, rope-wound at the front, with a rounded front cap carrying the piston-rod nut. The barrel hangs below in guides in the cradle. On firing the barrel runs back 41 in.; the buffer cylinder, hung from a lug on top of the breech ring, and the inner spring case telescope back out of the spring case, compressing the inner and outer running-out springs, which then return the gun. Toggle **Cutaway** to see the springs, piston rod and inner case through the spring case; the cutaway also takes the shield away so nothing hides the mechanism. The cutaway also sections the barrel, breech ring and breech block along the bore, removing the top half. That shows the round in the chamber and the rifling. It also shows the breech mechanism: the interrupted screw (three threaded sectors in the ring engaging three on the block, freed by a sixth of a turn), the firing pin and mainspring inside the block, and the extractor that throws the empty case out as the carrier swings clear.
- **Breech opening and extraction.** After firing, the breech opens and the spent brass case is thrown out to the rear, tumbles, and comes to rest on the grass, still smoking.
- **Laying, with the independent line of sight.** As on the real gun, laying is split between two men. The sights (open sights, a telescope and the No. 7 dial sight) ride on a rocking bar pivoted on the left trunnion. The layer's elevating handwheel on the left sets the **angle of sight** and tilts the gun and the sights together. The range handwheel on the right turns a **range drum** figured in hundreds of yards and raises the gun *relative to* the sights, so the sight picture doesn't move when the range changes. Deflection (4½° each side) is on the traversing handwheel. The drum's scale comes from a drag-calibrated trajectory model: 16° gives 6,525 yds. The principle (a bar pivoted on the trunnion axis, tilted only by the angle of sight; the range gear moving the gun alone) follows the sources; the exact linkages and shapes are a reconstruction.
- **Laying tutorial.** "How the gun is laid" in the Gun panel shows the drill rather than describing it, in ten steps: the detachment, two-man laying, the rocking-bar sight, the aiming posts, laying for line, after every round, angle of sight, setting the range, the independent line of sight, and one round from fuze to firing.
  - **The narration strip** runs along the foot of the screen while the tutorial is open, in place of a panel. On the left: the step number, its title and a line on what it is about. In the middle, in large type: the caption, what is happening now. On the right: **Continue**, **Back** and **Again**. A brass bar along its top edge shows how far through the tutorial you are. The firing controls and panels are put away until you close it.
  - **Nothing moves on until you are ready.** Each step plays in beats: a caption, then what goes with it (the camera, the gun, the labels, the lines). The next beat waits until you press **Continue**, which glows when it is waiting for you. When the step is over it becomes **Next step** (**Finish** on the last). Keys: `Space`, `Enter` or `→` for Continue; `←` for Back.
  - Each step moves the camera round the gun and the men, works the gun, and looks through the sights when that shows it better.
  - **Part labels show only when they are being talked about:** each beat names the parts (or the men) its caption mentions, and only those. Names over the map (batteries, posts, the rear) are hidden in the tutorial, except the target being fired at.
  - **Lines drawn on the gun**, live as it is laid, from the trunnions (carried a little out to the left so they clear the gun): the **horizontal** (dashed), the **line of sight** (the way the rocking bar or sight points) and the **axis of the bore**, with the angles between them, figured in degrees and minutes: the **angle of sight**, the **elevation for the range** and the **quadrant elevation**, which is the two added together. When the line of sight is level it shares one label with the horizontal. On the ground, for laying for line: the battery's **zero line**, the gun's **line of fire** and the switch between them. These steps are seen broadside on, from as far out as the emplacement allows, with a wider lens.
  - **The trajectory** is shown to scale from behind and above the battery: the 18-pounder's flat path, never much over 300 ft up at 3,500 yds, and the howitzer's at 45°, over 3,000 ft up and coming down steeply.
  - Close-ups of the sights and the mechanism (the sights, the range drum or elevation drum, the left side, the side, the high-angle view and the broadside views for the lines) switch to the cutaway, with the detachment, the shield and the wheels taken away, so the working parts can be seen with nothing in the way. Any other view puts them back. So does leaving the step, which also restores the Cutaway setting to however you had it.
  - The detachment step visits each man in turn, from wherever best shows his front.
  - **Laying by the aiming posts** takes three steps, with a live plan from above beside the sight picture. The plan shows the gun, its line of fire, the zero line, the posts, the dial sight's line to them and the angle between them as the dial reads it.
    1. **Aiming posts.** What the posts are, and why they stand off to the front-left, not straight ahead, where they'd be in the gun's blast and smoke. Through the dial sight the near post hides the far one, and the dial reads the angle between the posts and the line of fire, about 30° here.
    2. **Laying for line.** An order comes: *Right 2½°*. The layer turns his dial by that much the other way, and the posts swing off his cross-hair. He traverses the gun until they're back on it. The gun has turned 2½° and the posts never moved. This is how the guns are switched from target to target, every gun on its own posts.
    3. **After every round.** A round jolts the gun aside, and the posts stand apart in the sight. On the plan the shift is drawn ten times larger. The gun is run back into its place and they close up again.
  - The last step follows one round through the drill: its whole path, then closer, side-on to where it bursts or lands. **Follow a round** fires another and rides with the shell.
  - **Again** replays a step. Leaving a step puts back anything it changed.
- **Ammunition.** H.E. bursts on impact. Shrapnel is fuzed to burst at the period "angle of height of burst" of about 15 minutes of arc, roughly 80 yds short of the target at 2,000 yds (50 yds at 6,000), and about one round in ten reaches the ground first and bursts on graze. Each of the 375 balls is flown with gravity and drag; the resulting beaten zone is about 28 yds wide at the target and about 200–250 yds deep. Each nature has its own range table, as the real tables had separate columns: shrapnel is laid by the range of the target it bursts short of and above, H.E. by its point of impact, so both land on the ordered range. Fired off the shrapnel table, H.E. would fall about 60–75 yds over on the flat 18-pr trajectory and about 40–60 yds short on the howitzer's steep one. The 18-pr's range drum stays graduated for shrapnel, so with H.E. it reads a little off the ordered range, as the correction was applied on the real gun. Turn on **Follow the shell** to ride alongside it over the fields, with a readout of time, range, height and speed. While the shell is faster than sound (about 1,115 ft/s) its speed is shown in amber, with its Mach number. The amber fades as it slows through the transonic band, about Mach 1.2 to 0.8, and the readout is plain once the shell is subsonic. The 18-pr's shell leaves the muzzle at about Mach 1.4 and comes down subsonic at longer ranges. Scroll (or `−` / `=`) to zoom out for a wider view of the flight, where a bright dot marks the shell. The camera then pulls back to watch the burst.
- **Trajectory overlay.** Its labels (burst, impact, vertex) stand off their marks with a leader line down to each, so the mark itself stays in view. Tick **Show the trajectory** (or press `T`) to draw the arc the next round would fly from where the barrel points now, with the same muzzle velocity, drag and fuze setting the real shells use. It follows the barrel as you lay it and changes with the ammunition and (on the howitzer) the charge. For shrapnel it marks the burst point, its height and fuze, with a dashed line on to where the shell would graze if the fuze failed. For H.E. it marks the impact, the time of flight and the angle of descent. The highest point of the arc (the vertex) is marked too. Real rounds land on it, apart from the small fuze scatter of shrapnel.
- **Finish.** The service paint is matt with a soft sheen where it catches the sun; the machined steel (screws, pins, the working surfaces) is bright and brushed; the brass is polished; the wheels' steel tyres are worn bright. In the reflections the ground is grass on the green maps and sand on the dry one.
- **Close-ups of the mechanism** (the tutorial's views of the sights, the drums and the side of the gun) have a soft fill light from over your shoulder, as a photographer would light them, since the gun otherwise sits dark in the shadow of its pit. The paint has a faint sheen where it turns away from you, as worn, handled paint has, which picks out the edges and rounded forms.
- **Effects.** Muzzle flash and light, cordite smoke drifting downwind, then a faint pale wisp still leaking from the muzzle for some seconds as the hot gas left in the bore rises out of it (drawn harder once the breech is opened, and more from a steeply laid howitzer; its amount and timing ASSUMED from film), a thin pall that hangs for a minute or two after (so a battery that keeps firing stands in its own haze), dust kicked up from the ground, a pressure wave flattening the grass, the carriage kicking on its spade, camera shake, and sound (on unless turned off with `M` or in Settings; it starts with your first click or key press).
- **Sound.** All of it is synthesised in the browser, and every sound is placed where it happens:
  - **Distance:** sound arrives late by the distance over the speed of sound, so a burst 2,000 yds off is seen six seconds before it is heard. It also falls off with distance and loses its top in the air: a gun beside you cracks, one across the field booms, and the far bursts are a dull thud and a rumble.
  - **Direction and echo:** each sound is panned in 3D round the camera, and echoes off the tree lines and rolls on across the fields.
  - **The guns:** the report is a muzzle-blast shock, a roar and a deep boom; the howitzer has less crack and more boom. Close to, you hear the gun run back onto its buffer and clank back into battery.
  - **The mechanism:** the 18-pounder's breech unlatches, its screw turns and the carrier swings round; the howitzer's block slides across. Then come the round being rammed, the extractor throwing out the empty case, the case landing in the grass, and the pawl of the laying gear and fuze key.
  - **Bursts:** H.E. gives a crack, a crump and earth coming down, heavier for the howitzer. Shrapnel bursting in the air gives a sharp crack, then the patter of its balls striking the ground. A gas shell gives a dull, hollow pop and a short hiss.
  - **Shells in flight:** each has its own rush of air and whine, rising with speed and shifted by Doppler. A shell still faster than sound arrives unheard and cracks as it passes. Following one with the shell camera, you ride in the rush.
  - **Behind it all:** the wind round your ears and in the grass, rising with the gusts; skylarks singing high over the fields; the rumble of guns along the rest of the front; and now and then a machine gun on the front line a mile off.
  - **Telephones and voices:** the field telephone's buzzer (the D Mk III called with a buzzer, not a bell) at a post or a command post when an order goes down the line. With *Words of command* on, the words over the men's heads are spoken aloud by the browser's own speech (a British voice where it has one), when you are close enough to hear them. A short order is dropped if someone is already speaking; the fire mission's orders wait their turn. Speech can't be placed in 3D, so it is only heard close by, quieter with distance.
  - **Slow motion** stretches the gaps between sounds with everything else.

## What works: the 4.5-inch howitzer

Everything above works for the howitzer too (cutaway, labels, slow motion, shell cam, sound), with the differences that make it a howitzer:

- **Separate loading and charges.** The 35 lb shell is lifted, its fuze set, and rammed until the driving band bites the rifling. Then the short brass cartridge goes in behind it. The cartridge holds a core charge and four increments; pick **Charge 1–5** in the Laying panel and the unwanted increments are lifted out and dropped by the trail before loading. Muzzle velocities and maximum ranges per charge come from the range table (550–1,000 ft/s, 2,700–6,600 yds); drag is calibrated per charge so 45° reaches the tabulated maximum.
- **Gas shell.** The howitzers alone can fire gas: pick **Gas** in the Laying panel (it shows only when a howitzer battery is ordered; the 18-prs keep the shrapnel or H.E. they have). Gas shells were fired mainly by howitzers, whose bigger shell carried more of the filling and whose steep fall put it into battery positions and hollows. Their chief use was against hostile batteries, to force the gunners into their respirators and slow their fire. The 18-pr's gas shell came later and is not modelled here. The gas shell is the H.E. shell's case with a liquid filling (phosgene or chloropicrin) and a small burster down its centre. It flies off the H.E. range table with the same percussion fuze. It is painted grey with a green band and the red ring of a filled shell. That paint scheme is approximate, because British gas-shell markings changed during the war. It lands with a dull pop rather than a crash, throws up a puff of white mist and a little earth, and leaves only a shallow crater. The spilled liquid then goes on giving off vapour for about 40 seconds. It makes a low, pale cloud that spreads, lies on the ground and drifts with the surface wind for a minute or more. The orders are "Gas shell! Charge 3! 3,000!", never "Gas!" alone, which was the gas alarm. No. 5 calls "Gas shell, percussion!". The observation post logs these rounds as gas. The gas does not affect the infantry or the enemy batteries.
- **Sliding-block breech.** The breech lever on the right swings out and back and draws a rectangular block 8 in. across the ring to the right. The firing pin and mainspring are in the block, and two extractors kick the empty case out at the end of the block's travel.
- **High angle and variable recoil.** Elevation runs from −5° to +45°. The trunnions are set well back and the box trail is open between its cheeks, so at high angles the breech recoils down between them. A cut-off gear in the buffer, turned by the elevation, shortens the recoil from 40 in. level to 20 in. at 45°. In the cutaway you can see the buffer, the cut-off rod turning, and the recuperator, a hydro-spring system like the 18-pounder's: two nested columns of running-out springs round the piston rod, pressed up against the rear cover as the barrel recoils and then pushing it back into battery. Their length and number of turns are estimated, sized so the coils just stay clear of each other at the full 40 in. of recoil.
- **Shield.** From museum photographs (a 1914 gun at the IWM, and Auckland War Memorial Museum): a vertical lower part with its wings angled back, an upper part inclined steeply back, a slot up the middle so the barrel can elevate to 45°, and the dial-sight window on the left across the fold. Its foot is at the axle, with no lower shield. Panel sizes and angles are estimated.
- **One-man laying.** Sights and controls are all on the left. The No. 7 dial sight sits on a reciprocating carrier: the layer sets the elevation in degrees on its drum, which tilts the sight off the aiming point, then elevates the howitzer until the sight is back on. You can watch this happen through the dial sight when you change the range. A sight clinometer carries the angle of sight. Traverse is 3° each side. The tutorial shows all of it in eleven steps, the same way as the 18-pounder's. It includes the same three steps on laying by the aiming posts, the sight picture jumping off the aiming point and coming back as the elevation is laid on, a round fired at over 40° in slow motion to show the short recoil, and one round loaded shell and cartridge and fired.

## The brigade

The page shows a whole Royal Field Artillery brigade as reorganised in May 1916: **A, B and C Batteries of four 18-pounders each, and D (Howitzer) Battery of four 4.5-inch howitzers**, sixteen pieces in all. (From early 1917 batteries went up to six guns each.)

- **Any gun is yours.** The *Your gun* panel shows the gun you are with, in its battery's colour, then a row of the batteries (A, B, C, the howitzers of D, and the heavies where the map has them) and the guns of the one you are in, numbered from the right as they stand facing the enemy. Below that are your battery's **orders**: target, shell, charge (howitzers), and the interval for battery fire. Under them, always in view, are the range, Q.E., fuze and rounds fired. **Lay by hand** opens the range, angle of sight and deflection sliders (choosing a target lays the guns for you, so they stay folded until wanted). **At the gun** has the breech, cutaway, part labels, slow motion and camouflage nets, with links to the step-by-step pieces. Pick a gun (or click one in the scene, or press `[` `]`) and the panel, labels, look-through views, cutaway, tutorial and close-up grass move to it; the camera keeps its place relative to the gun. The close-up grass grows in tufts, mostly green with here and there a dry, straw-coloured blade; further off the few blades left take the field's darker tone, so the patch round the gun doesn't sparkle from a distance. Every gun is the same complete model running the same drill, with the full row of ready-use rounds on its tarpaulin, so there is no difference between the one you pick and the others.
- **Positions.** In each battery the guns stand 20 yds apart. B and C Batteries are about 330 yds either side of A, and D Battery about 440 yds behind. These distances are illustrative: real positions depended on the ground and cover.
- **Who fires.** The fire bar gives orders to your own gun: **Gun** (a single ranging round) or **Battery** (its four guns). To engage the whole line at once, every battery on its own target, use the **Fire plan** (below). The target, range, angle of sight, deflection and ammunition (and, for D Battery, the charge) set in *Your gun* go to your battery. Each piece lays from its own range table, and a howitzer battery ordered beyond the reach of its charge goes up to the smallest charge that reaches.
- **Targets.** Choose a *Target* and each battery ordered lays on it from its own position: the trails are shifted round onto the new line (you can watch the guns swing), the range is read off the map, and the ammunition is chosen to suit (shrapnel for wire and men in the open, H.E. for the rest). Laid from four positions on one point, the brigade's fire converges on it; within a battery the four guns stay parallel, so their rounds spread across the battery's own front. The exception is a narrow target, the infantry column, where each gun's line is converged on it. The range and deflection sliders still work afterwards, as corrections.
- **Fire.** *Fire* (or `F`) fires your gun or your battery. In each battery the guns fire in turn from the right, No. 1 first, at the interval ordered: "Battery fire, 5 seconds" (or 2 or 10, under *Battery fire* in *Your gun*), with the officer at the command post giving the order. No gun keeps perfect time, so each varies by a fraction of a second. *Keep firing* repeats the order; each gun replenishes its tarpaulin when it has used its ready rounds. With **Follow the shell** on, the camera rides your own gun's shell, or the first shell fired if your battery isn't firing.
- **Views.** *How far off* steps out from your gun: *Gun*, *Battery* (your battery's four guns from behind), *Line* (all the battery positions from high up, with each battery labelled and the targets named. *Target* goes to the target your battery is laid on (or where its rounds will fall), seen from a little short of it, as an observer would watch the fall of shot. **Downrange** (under *Look through*) is field glasses (×6; scroll to zoom, drag to look round) from an observation ladder 10 m up behind your gun. From the gun itself, on flat country, a trench 2,000 yds off is a hair-line on the horizon, which is why batteries observed from ladders, trees and high ground. On the Artois downs it is from the observation post on the crest in front of the guns. **Balloon** puts you beside the two observers in the basket of the kite balloon about 3 miles behind the British front and 3,300 ft up: one at his field glasses, one on the telephone down the cable to the ground. Kite balloons were above all for artillery observation, finding the enemy's guns; the R.F.C. flew them, and from the end of 1916 an artillery officer went up in each. Beside the basket a readout gives its height, the cable's lean and the wind up there. Press `G` there (or the readout's *Field glasses* button) to look through the observer's field glasses (×6; scroll to zoom, drag to look round; `G` again steps back out beside the basket), on the hostile battery about 7,500 yds off: from 3,000 ft most of the line of sight is above the haze near the ground, so it looks through about half as much (ASSUMED). Two balloons fly behind each side's lines (the German ones a few pixels on the skyline from the guns), the Drachen type on the 1916 map and the British Caquot on the 1917 maps.

## The fire plan

**Fire plan** (`1`) opens a map table: the whole line on one map, with the batteries listed beside it. The brigade's four batteries and the corps' two heavy batteries can each have their own target, shell and rate of fire, all firing at once. The orders of the time are used: *Battery fire, n seconds* (the guns firing in turn from the right at that interval, over and over until stopped) and *Gun fire* (each gun as fast as its detachment can load and lay it) (*Field Artillery Training*, 1914). The intervals behind *Slow* and *Battery fire* are choices for the demonstration. `Z`, or *Stop: all cease firing*, stops every battery. Sources and every assumption are in [docs/fire-plan.md](docs/fire-plan.md).

- **The map** is drawn as the British trench maps of 1916–17 drew the ground: the enemy's trenches in red and ours in blue, with their traverses and communication trenches; the wire as crosses; woods; the village house by house (in outline once a house is a ruin) and its church; roads as double lines, the light railway and the wagons' track behind our lines; contours, hill shading and the wrecked ground about the lines; and 1,000-yd squares, numbered as on the trench maps. On it, each battery's guns and its badge in its own colour, its line of fire to its target (dashes running along it while it fires), and the fall of its shot, fading over a minute. The chosen battery's range is ringed, and the ground beyond it shaded. Scroll or `+` `−` to zoom, drag to move; `⤢` shows the whole map, out to the railhead.
- **To give orders:** choose a battery (in the list or on the map), click its target on the map (or the target's name in the scene), then choose how fast it fires: *Stand by*, *Slow*, *Battery fire* or *Gun fire*. Its card shows the target and range, the shell, and, once a few rounds have fallen, where they are falling (over or short, left or right, as an observer would report it) with the correction he would send: click it to send it. (Shrapnel is meant to burst 50 to 100 yds short, so about 70 yds short counts as on the target.) *Go to its guns* takes you there; *Watch the target* flies to a point a little short of it.
- **What the fire has done.** Each target keeps a rough record, shown on its card and when you point at it: how much of the wire is cut, how many rounds have come down close to the hostile battery's guns and whether it is silenced, how many on a trench or strong point, how many of the infantry company are hit, and how much of the village is still standing. The village's houses are knocked down a stage at a time as heavy shell falls among them, in the scene and on the map. The thresholds are not from a source (ASSUMED; see the notes).
- **Fire plans.** Four of the kind a corps or division ordered in 1916, typical tasks rather than a particular day: *Bombardment*, *Zero hour* (with the creeping barrage), *Counter-battery* and *Harassing fire*. The barrage's own lifts and timetable are folded away under the list.

## The ground

The farmland is laid out in long strips, as the open-field country of Picardy and Artois was: each strip its own crop and shade, with the passes of the seed drill showing faintly along it, grass balks with poppies between the crops on the summer map, and in July half the hay meadows cut and the hay lying in windrows. Round each battery position the grass is trodden thin and crossed by footpaths where the men walk (pit to dug-out, pit to store, the dump to the stores, out to the latrine), and the wagons' track runs back from it to the lane behind the guns: ammunition came up by night, and tracks like these were what most often gave a battery away in air photographs, so each is kept short and the traffic stays on the lane. In front of each gun is its blast mark, a fan of scorched and flattened grass that darkens as the gun fires; the other sign, in the air photographs, that a battery was in action. Beside each track, about 30 yds behind the guns, is the battery's ammunition, about a day's ordinary firing: rounds in their cane shell baskets, one round to a basket, the cartridge base showing at the wide end, in three piles on timber bearers under tarpaulins, one half uncovered and in use; and beyond them the empties for salvage, a heap of fired cases and a heap of empty baskets. The heavies' stores are different: their shells stand fuzed on planks in covered blocks, their cartridges (bagged charges, no brass case) are kept apart in boxes or metal-lined cases, and their empties are the emptied boxes and cases. In the shelled belt the chalk shows through the churned brown, the craters are of every size and age (fresh ones raw with their spoil thrown out round them, old ones grown over and worn down, many running into one another), water lies in some of the shell holes, and close round the camera the ground is littered with clods, chalk, splintered timber, old stakes and scraps of iron. Sources and assumptions: [docs/ground-notes.md](docs/ground-notes.md).

## The battery positions

Each battery is dug in, as a battery expecting to stay more than a day or two dug itself in by the middle of the war. The earthworks are fixed to the ground and the gun turns inside them.

- **Emplacements.** Each gun stands in a horseshoe parapet of earth and sandbags about 3 ft high, round its front and sides and open at the back for the trail, the ammunition and the detachment. It is built up from the ground rather than dug down, as was usual on wet ground, so the gun and its men stand as before. It is wide enough for the gun to be swung 35° either way onto a new line; the targets here need up to 23°.
- **Platforms.** Planks are laid across under the wheels, so the gun didn't sink and lose its laying.
- **Ammunition.** There are recesses for ready-use rounds in the side walls of each pit, and a small sandbagged ammunition store between each pair of guns.
- **Dug-outs.** Between the guns there is a sandbagged dug-out for each detachment. Duckboards run behind the guns to the command post, with a short run of them up to each pit.
- **Wear.** The ground is worn bare round each pit: dusty in summer, muddy in spring, with wheel and boot marks. There's a heap of empty cases at the left rear of each pit, and a broken box or two. Old shell holes from the enemy's counter-battery fire lie about each position. Footpaths run between the pits, dug-outs, stores and command post, and each gun has its blast mark in front.
- **Living there.** By each dug-out a petrol tin of water, mess tins, a pick or a shovel, and a blanket or greatcoat airing on the roof; a cooking place with a dixie on cold ashes and ration boxes; a stack of filled sandbags; and the latrine behind a screen of sacking out behind a flank. What they are is general to the period; how many and where are ASSUMED.
- **Aiming posts.** Each gun has two red-and-white posts, out to its front-left, one beyond the other, about 25 and 50 yds off. The guns couldn't see their target, so the layer laid for line on the posts. He set the deflection he was given on his dial sight and traversed until the near post covered the far one. The gun shifted as it fired, so after every round he laid back on to them; if the posts no longer lined up, the gun itself had moved. They stand off to the front-left, where the layer can see them clear of the gun's blast. Their direction doesn't matter, because the dial sight turns right round and reads the angle from them to the line of fire. Both tutorials show how they're used through the dial sight and on a plan from above: the angle the dial reads, a switch to a new line, and a gun jolted off its place.
- **Camouflage nets.** **Camouflage nets** (Gun panel) puts a net on poles over each pit, thickly garnished with strips of scrim. It is flat over the gun and slopes to the ground at the sides, so it throws no hard-edged shadow for an observer in the air. They are off by default, because they hide the guns from you as they did from the air.

## The gun detachments

Every gun has its detachment of six, built in code (`src/soldier.js`, `src/crew.js`): a skeleton of 21 bones under a body skinned to it, so knees, elbows, hips and shoulders bend smoothly. The joints keep their shape:
- At the shoulders, elbows and knees, a helper bone turns half as far as the limb, and the skin round the joint follows it. A bent elbow or knee stays round instead of thinning, and the top of the sleeve doesn't collapse when the arm goes up.
- As the arm rises past about 35°, the collarbone lifts and brings the shoulder up with it, and a man reaching forward brings his shoulder forward. The sergeant's arm raised at "Ready" lifts the shoulder, as a real one does.
- The skirt of the tunic, and the seat of the trousers, are drawn up by the thighs. A kneeling man's front thigh lifts the skirt instead of passing through it, and the pockets and the gas satchel go with it.

- **Uniform.** The uniform is that of 1916–17. The 1902-pattern service-dress tunic has a stand-and-fall collar with the Royal Artillery's grenade badges; five brass buttons; box-pleated breast pockets with pointed, buttoned flaps and larger skirt pockets, all standing proud of the cloth; and shoulder straps with brass "R.F.A." titles. Below the tunic are trousers and puttees, the windings in relief and tied off with tape at the top. The ankle boots are laced, with a toecap and a sole and heel shaped to the foot. The steel helmet is painted a gritty matt khaki-green, with its liner and a leather chin strap under the chin, and each man wears it at his own angle. The No. 1 is a sergeant, with three chevrons and a soft trench cap. On the summer map the men doing the heavy work are in grey-back flannel shirts tucked into their trousers, with the sleeves rolled up and braces crossed behind and buttoned to the waistband with leather ends; on the spring map everyone is in a tunic.
- **Equipment.** The men in tunics wear a brown leather waist belt with a brass buckle. No. 2 and the telephonist carry the 1903-pattern leather bandolier over the left shoulder, with four pouches in front and one behind. The No. 1 and No. 6 carry a water bottle in its felt cover and leather carrier on the right hip, slung from the left shoulder. The straps lie on the body and follow it as the men move.
- **The officer.** The officer's tunic has an open collar over a khaki shirt and tie, and rank braid on the cuffs. He wears a Sam Browne belt with its brace over the right shoulder, breeches that flare over the thigh, and brown leather field boots. His service dress cap is fitted to his head: a stiffened crown with a piped edge, standing out over the band; a brown leather peak sloping down; a brown leather chin strap buttoned at each side; and the Royal Artillery's badge in bronze (the gun on its wheel, the crown above, the scroll beneath). The sergeant wears the soft trench cap, its crown sagging at the sides, with a stitched cloth peak and a brass badge.
- **Gas.** Every man carries protection against gas as he would have at the guns. The summer map shows the earlier kit: the PH helmet in its satchel on the left hip, slung from the right shoulder. The spring map shows the later: the small box respirator's haversack, worn on the chest at the "alert" with its sling round the neck. (The box respirator replaced the PH helmet during the second half of 1916.)
- **Cloth, leather and metal.** The cloth is a woven serge, with the ribs of the twill in relief and the soft sheen wool has in a low light. Webbing and canvas have a coarser weave. Leather has a fine grain and a little polish, and the buttons, badges and buckles are brass. Sleeves crease at the inside of the elbow, and trousers behind the knee and at the hip. The skin has fine pores. Shadow is baked into the creases (armpits, between the legs, under the chin), and the helmet's brim shades the eyes.
- **Faces and hands.** Each head is modelled into a skull and face, with its detail concentrated where the features are. The face has an upright profile with a brow ridge, cheekbones, a jaw and a chin. The nose has a narrow bridge, a rounded tip and the wings of the nostrils. The lips have a bow, with the groove above them. The eyes are real eyeballs under the lids, which part in an almond shape. Each eye has a blue-grey or brown iris and a pupil, with lashes along the upper lid. Brows lie on the brow ridge. The ears have a rolled rim, a hollow and a lobe. The hair is cut short back and sides, in colours from near-black to sandy. The cheeks and noses are weather-beaten, and some men have a moustache or a day's stubble. Hands have four fingers and a thumb, and close round what they hold.
- **Expressions.** The men blink: the upper lid closes over the eye. When the gun fires they flinch, screw up their eyes (the brows come down and the cheeks rise), draw back the corners of the mouth and open it, showing the upper teeth.

No man plays a recorded animation. Each moment he is told where his hands must be, where his eye must be, what to look at and where to stand or kneel. His arms and legs are then solved to fit, elbows and knees bending the natural way. So the men follow the drill as it happens, and they move like men:

- **Reaching and lifting.** To lift a round from the ground a man bends his knees and his back, and stands with his feet wider and one forward. He turns his shoulders towards what his hands are on, and leans to anything out in front of him. However the reasons to bend add up, he bends no further than a deep bow, about 85° (before this limit a kneeling fuze-setter could fold over to 140°, his head upside down); No. 5 kneels close enough behind the row of rounds to reach them without it. (Measured over 30 s of battery fire, 2 Dec 2026: planted feet slide less than 2 mm/s in 99 frames of 100, and no knee turns faster than 6 rad/s, so there is no popping.)
- **Walking.** His feet step when his body has moved away from them. Walking, his arms swing against his legs, his body rises and falls twice a stride, and he leans into it. A kneeling man who has to shift more than a short way gets up, steps across and kneels again; a short way, he shuffles on his knees.
- **Smooth, not sudden.** Every movement (his body, his turns, his hands) follows a critically damped spring: it starts gently, moves, and settles without overshoot. When what he is following is itself moving (the round he carries, a turning handwheel, his own head), his hands move with it, and the spring only takes up the difference. So nothing jumps from one place to the next. No man moves faster than 2 m/s.
- **Hands that hold things.** A hand turns to what it holds: palms up under a round, a palm against its base to ram it, fingers round the barrels of the field glasses, palms over the ears.
- **Standing still.** He breathes, harder after heavy work, and his weight shifts slowly from leg to leg. His eyes and head are never quite still. A man with nothing to do glances about him.

The drill, man by man:

- **No. 1** stands to the left rear, hands behind his back, watching his gun. He raises his arm at "Ready" and drops it to fire, then raises his field glasses and watches downrange for the burst.
- **No. 2** kneels on the right, behind the wheel, with his hand on the range handwheel, turning it as the gun is laid. After each round, once the barrel has run back into battery, he gets up, steps in behind the breech and opens it, his left hand pulling the lever across, then kneels again at the range wheel. (The lever's handle swings right across the back of the breech, so it is worked from behind it.)
- **No. 3**, the layer, is on the left with his eye at the dial sight, his helmet pushed back clear of it. At the 18-pr he kneels; the howitzer's sight stands higher, and he stoops to it standing. He is placed so that his eye meets the eyepiece wherever the gun is laid, his shoulders square to the sight. The handwheels are by his right hip: his right hand works whichever is turning (the elevating wheel, or the traversing wheel while the line is laid) and fires the gun with the firing lever; his left rests on his knee.
- **No. 5** kneels at the row of rounds, working along it to the next one to be fuzed. Between rounds he steadies the next one, turns its fuze to the setting with a fuze key, checks it, and pauses. He calls the fuze as the loader lifts the round.
- **No. 4**, the loader, picks the round up himself:
  1. He kneels beside it in the row and, once his hands are under it (the right at the base, the left towards the nose), lifts it to his waist as he rises, holding it across his front with its nose to his left.
  2. He turns to face the gun and steps across behind the breech with it.
  3. He swings its nose round into line with the bore.
  4. He pushes it home with the flat of his right hand, stepping in behind it, while his left hand goes to the breech lever.
  5. He closes the breech. The detachment then stands clear of the recoil before the gun is fired.

  At the howitzer he does the same with the shell, and then with the cartridge, which he takes up standing on end with a hand either side of it.
- **No. 6** kneels behind the open ammunition box. He takes out a round (at the howitzer, a cartridge), wipes it and looks it over, and puts it back.

From "Ready" until just after the shot, the men not at the gun's controls turn away and cover their ears. A man with nothing to do glances about him: at the gun, downrange, at his mates. Each man has a soft contact shadow where the sun's shadow map doesn't reach.

**How they move.** No man plays a recorded animation. Each frame he is given where his hands must be, where his eye must be, what he looks at and where he stands or kneels, and his limbs are solved to fit. Some rules make the result look like a man rather than a puppet:

- **Kneeling and getting up are one movement.** As a man goes down on one knee, his legs blend from standing into kneeling with his hips. The leg that will kneel steps back, lifting its foot. Getting up, he rises first and only then moves off, stepping from where his kneeling feet were.
- **He reaches with his body.** If what his hand must hold is further than a comfortable arm's length, he shifts his hips over towards it and leans, rather than locking his arm straight.
- **He lifts with his legs.** He squats to a round on the ground, knees well bent and back no more than half way to level, rather than folding at the waist with straight legs.
- **His feet stay planted.** A foot stays where it is until the body has moved too far from it. A foot the leg can no longer reach without dragging steps at once, however short the way.
- **He looks up mostly with his eyes.** He tips his head back only a little.

The men are weathered from months outdoors, browner than pink and darker in Palestine, with fine pores rather than blotches.

**Development tools.** With `?dev` in the address, the browser's console has three tools for checking the men, which a single still picture cannot do:

- `__dev.measure(secs)` runs the drill and measures, for each man of your gun's detachment, frame by frame: how far each planted foot slid, how deep a foot or knee went into the ground, how often an arm was at full stretch, how far a hand was from what it should hold, and what he was doing at the worst moment of each.
- `__dev.filmstrip({ frames, every, cams })` renders the drill as a grid of frames from several cameras at once.
- `__dev.portraits({ full })` shows each man head-and-shoulders, or whole, side by side.

**The command post.** Behind each battery, beside its command post, are a telephonist and the officer at the guns (a subaltern, in field boots and Sam Browne belt). Orders reached the guns by telephone from the observation post. When the battery's orders change, the telephonist repeats the order from the O.P. ("From the O.P.: target, German wire!"). The officer gives it out to the guns, pointing to them ("A Battery! Shrapnel! 1,825!"), and each No. 1 repeats it in turn to his detachment. A correction sent from an observation post comes down the same way, as the change: "From the O.P.: add 25! Right 10 minutes!", then the officer, then each No. 1 with the new range. With Part labels on, both are labelled with their part and what they are doing.

**Working together.** No. 5 has the next round fuzed and calls its fuze as No. 4 picks it up. At the howitzer, No. 6 takes out the increments the charge does not need before No. 4 takes up the cartridge, and calls the charge. No. 6 brings up the rounds one at a time when the row runs low. Whoever speaks, the men who can spare a glance look at him.

**Words of command.** Close to your gun, the men's words appear over their heads, so you can follow how the detachment works together. The No. 1 calls the ammunition and range ("Shrapnel! 1,825!"; in the barrage, "Lift!"). No. 2 answers "Set!" when the range is on. No. 5 calls the fuze ("Fuze 3¾!"); at the howitzer No. 6 calls the charge. No. 4 calls "Loaded!", the layer reports "Ready!", and the No. 1 orders "Fire!". The words are simplified from the drill of the period. **Words of command** (`N`, or Settings) turns them off.

**Labels.** Labels never pile up. Those nearest the middle of the screen are placed first, the men's before the parts', and any that would overlap one already placed are left out until you turn towards them. Only the few nearest the middle show their second line. Each choice is held for a moment, and a label already showing keeps its place against a small overlap. So labels on men who are breathing and turning their heads don't flicker on and off, and a label faded out (your gun's, when you are far from it) takes no room. **Part labels** (Gun panel) name the parts of the gun. **Who's who** (Settings, or `J`) labels the people, with rounder, greener labels: each man is labelled with his number and his part, and what he is doing at that moment: "lifts the round", "pushes the round home", "sets the fuze on the next round", "covers his ears". The tutorial now begins with the detachment.

The duties follow the 18-pr drill of the period in outline; they varied in detail with the drill book and the battery. The howitzer's detachment is laid out the same way, round its one-man laying on the left and its separate shell and cartridge.

**Gun crews** (`K`, or Settings) turns them on or off. Men within 120 m are posed every frame; further off they are posed less often, and beyond 700 m they are not drawn. When you look through your gun's sights or down its bore, its own detachment is hidden, since the layer's head would be where your eye is.

## Observation posts

A battery seldom saw what it was shooting at. Its fire was watched from an observation post (OP) wherever there was a view of the enemy, often well forward of the guns, and corrected by telephone. Each map has its OPs, built on the ground and labelled when you are far off. A telephone line runs over the ground from each one back to the command post (a small sandbagged dug-out) of each battery it observes for.

- **Open farmland.** On flat country an observer needs height. *Farm OP* (A and B Batteries) is in the barn loft at the farm, looking out through the gable. *Tree OP* (C and D) is a platform 50 ft up a shell-stripped elm, reached by a ladder. The *Forward observer* is in the British front line with the infantry, using a periscope, and observes for the whole brigade.
- **Chalk downs.** *Crest OP* (A and B) is built up of sandbags under a roof of timber, earth and scrim on the brow in front of the guns. *Knoll OP* (C) looks across the valley obliquely from the knoll on the right. *Hill OP* (D) is on the round hill to the left, high above the valley. The *Forward observer* is in the British front line in the valley bottom. From there he sees the German front system well, and nothing beyond the far slope.
- **The battery commanders.** Each battery was commanded by a major, and in action his place was his observation post, not the guns. There he could see the target and his rounds falling, and telephone his orders and corrections to the command post. Each major is at the first post that serves his battery, with a signaller keeping the line, and both majors are there where a post serves two batteries.
  - In a dug-in post, the first major is at the battery commander's telescope. He stoops to it on the lower hill posts. The second watches through the slit with field glasses.
  - Up the elm, both majors are on the platform with field glasses. The signaller kneels with the telephone at the foot of the ladder.
  - In the farm loft, the majors are inside, out of sight behind the gable; only their labels show. Their signaller is below at the foot of the gable.
  - A major raises his glasses, or keeps his eye at the telescope, from the moment his guns fire until about 30 seconds later, while his rounds arrive. Otherwise he searches the enemy line now and then.
  - When his battery's orders change he gives them ("D Battery: Add 50!") and the signaller sends them down the line.
  - Field officers wear a third row of rank braid on the cuff. The majors wear steel helmets, as officers at a post under fire usually did by 1916.
- **The brigade commander.** The lieutenant-colonel commanding the brigade is at brigade headquarters (named *Brigade H.Q.* on the map; click the name to go there): a sandbagged dug-out, its way in at the back, behind the middle of the gun line. Its exchange is wired to each battery's command post. He stands at a trestle table outside it, studying the map, and now and then turns to look towards the front. His signaller kneels at the exchange. When the whole brigade is turned on to one target at once, the order comes from him: "The brigade will engage the wire!", then "To all batteries: target, German wire!". The batteries' telephonists and the posts' signallers then pass it on as "From Brigade:" instead of "From the O.P.:". Only a brigade-wide target change comes from him; corrections and single-battery orders still come from the majors at the posts.
- **Labels and words.** With Who's who on, each man at a post or at headquarters is labelled with his rank or job and what he is doing, when you are within about 150 yds of him. His words show when you are within about 90 yds.
- **Looking from an OP.** In the Views panel, under *Observation posts*, each button (or `O`, or clicking a post's name in the scene) puts you behind the observer's field glasses (×6; scroll to zoom, drag to look round). **Naked eye** (or `G`) switches to the wide view a man has without them, to show how small the targets are and why the glasses were needed. *Downrange* has the same switch. The glasses are on the target of the battery the post observes for, or on the barrage while it is firing.
- **What the observer reports.** Every round from the post's batteries is logged as it bursts: air burst (with its height), graze or H.E., how far short or over the target, and how far left or right of the gun's own line, in degrees and minutes. Each gun is judged against its own point: in a parallel sheaf that is as far to the side of the target as the gun is to the side of its battery's centre. A round the observer cannot see is logged as unobserved, hidden by the lie of the ground or lost in mist. At night a burst is seen by its flash.
- **Corrections.** After a series of four rounds (one, if you fire your gun alone) the post offers the correction it would telephone back, for example "Add 25, Right 0°10′", taken from the mean of the series. For shrapnel the aim is bursts about 50–100 yds short of the target, so the correction allows for that. Click it to send it: the battery's range and deflection change by that much.

## A fire mission

**A fire mission, from the observation post** (Learn, or the Your gun panel) follows a battery commander through one target, in the tutorial's narration strip, beat by beat. It runs for your gun's battery, from the post that serves it and can see the target, a machine-gun post in the enemy's front line.

1. **The target.** Through the major's glasses, with the target named. He measures its range and line from his battery on the map. That first range and line carry an error, chosen at random (a few hundred yards and a quarter of a degree or so), because a map range was seldom right on the day. That is why he ranges.
2. **The order.** The signaller buzzes the battery on the field telephone. The telephonist takes the order down: target, H.E., the charge (howitzers), the angle of sight, the switch from the zero line, the range and "No. 1, one round". The officer at the command post calls it out, and all four guns are laid on the target, their lines converged on it.
3. **Ranging.** The battery's right-hand gun fires single rounds. Every round is fired by the simulation, and what the major says of it (over or short, left or right in minutes, or unobserved) is what the post saw of that burst. He steps 400 yds until the target is between two rounds, then halves the bracket (200, 100) and corrects the line as he goes: "Drop 400, Right 10 minutes", "Add 200". A round on the target ends it at once.
4. **Fire for effect.** At the middle of the 100-yard bracket: "Battery fire, 5 seconds, two rounds", watched from the post. The target is then registered.

## The ammunition, cut in half

**The ammunition, cut in half** (Learn, or the Your gun panel) lays the rounds out on a trestle table beside your gun, sectioned down their length, and names every part, with a leader line to each.

- **The 18-pounder.** A round of shrapnel, case and shell: the cordite sticks and primer in the brass case; in the shell, 375 lead-antimony bullets set in resin round a central tube, the black-powder burster under a steel disc, the copper driving band; the No. 80 time-and-percussion fuze with its two time rings, its magazine and its percussion pellet. An H.E. shell beside it (amatol, the exploder, a percussion fuze), and a whole round.
- **The fuze key.** On the whole round, the time ring carries its scale, 0 to 22, against an index mark on the fuze body. The fuze key's jaw slides on over the nose and grips the ring; No. 5 turns it until the ordered setting (6¾) stands at the mark, and slides it off.
- **Fuze timing.** Laid for 3,000 yds with shrapnel, seen broadside on: one round with the fuze set right (it bursts about 80 yds short and 30 ft up), one set a second short (it bursts high and well short), one set too long (it grazes). The trajectory overlay marks each burst.
- **The burst, slowed down.** Close beside a shrapnel shell near the end of its flight, the camera keeping pace with it, slowed eighty times: the shell spinning from the rifling; the fuze fires, the head is blown off ahead, and the bullets leave the nose about 250 ft/s faster than the shell, spreading into a narrow cone once clear of it; the empty case flies on, still spinning. The bullets are drawn about two and a half times their size, or they could not be seen.
- **The howitzer.** An H.E. shell and a gas shell sectioned (the liquid round a small burster), and the cartridge: the short brass case with the core charge and four increments, each a silk bag of cordite. The increments are taken out one by one; then the trajectories for all five charges at one elevation (30°), and for one target (2,500 yds) reached on each charge, with the elevation, the time of flight and the angle of descent of each.

The shapes follow drawings of the period closely enough to show how each round worked; the exact contours are a reconstruction.

## A shell's journey

**A shell's journey** (Learn, or the Your gun panel) follows one shell from the lorries to the gun. The camera follows the way it came, and an amber line on the ground grows stage by stage to show it. Nothing on the roads moves.

1. **From the railhead.** By ship and train to a railhead several miles back, off the map, and on by Army Service Corps lorry up the main road to the light railway's yard. The lorries came no closer than about two miles to the front.
2. **By light railway.** Onto the 60 cm trucks at the loading platform and forward to the dump, hauled by petrol tractors or mules, the line kept out of the enemy's sight. Light railways were built up fast from the end of 1916; before that more went forward by road.
3. **The dump.** Stacks between sandbag traverses, where the horse-drawn wagons filled up: the divisional ammunition column's, and the batteries' own.
4. **Up by night.** Forward of the dump the roads are in the enemy's view, so the wagons go up after dark. Shown in the evening light so the roads can still be seen, with the screens of hessian where a road the traffic uses can be seen from his side.
5. **The battery's track.** Off the lane, only as far as the guns, to the store about 30 yds behind them: the rounds in their cane baskets.
6. **To the gun.** Carried up by hand, and the gun fires.

## At night: the SOS

**At night: the SOS** (Learn, or the Your gun panel) shows how a battery stood ready in the dark.

1. **SOS lines.** By day, from above the brigade: each battery's SOS line drawn in red, a stretch of no man's land straight in front of it and just short of the enemy's wire, where an attack would form up and cross, as wide as its guns are spread. The four lie side by side along the front.
2. **Night lines.** Every battery is laid on the middle of its own line, its guns in a parallel sheaf, with rounds fuzed for it, the detachments asleep by their guns and a sentry awake. Flares go up along the front.
3. **Laying in the dark.** Shaded lamps on the aiming posts, the near one low, the far one high, each hung a little to the side of its post so both show in the dial sight, one above the other.
4. **SOS.** The infantry's SOS rocket goes up from the front line, red over green. Each battery turns out (15–25 seconds) and every gun fires as fast as it can be loaded; the tour times it from the rocket to the first round.
5. **On the SOS line.** Shrapnel bursts along the line (drawn again), a curtain across the ground the attack must cross.

The signal colours changed from time to time; red over green stands for whatever combination was in force.

## The creeping barrage

The **Barrage** panel fires the brigade's twelve 18-pounders (A, B and C Batteries) in a creeping barrage. The howitzers take no part, as in the period.

- **The timetable.** At zero the shrapnel comes down on the German front trench. After the interval it lifts and creeps forward a lift at a time, until it reaches its final line. It stands there for one more interval, then stops and the guns go back to their own orders. Lifts can be 50 or 100 yds, every 2, 3 or 4 minutes. 100 yds every 4 minutes is roughly the pace used at Arras in April 1917; earlier barrages varied, and some moved faster. Ten lifts take the barrage 1,000 yds beyond the German front line.
- **The guns.** Each gun has its own lane, about 25 yds of front, so the twelve guns cover about 300 yds. Each is laid on its own point from where it stands, re-laid at every lift, and fires about four rounds a minute. The figures for lane width and rate of fire are typical but varied from one attack to another.
- **The infantry.** Two waves of British infantry in extended order, a few paces apart, wait in their front trench. At zero they climb out and walk forward behind the barrage, the leading wave keeping 150 yds back from the line the guns are laid on. Shrapnel bursts short of that line, so this puts the men about 50–100 yds behind the bursts, close enough to be into each trench before its garrison is up from the dug-outs. Their legs move as they walk. They are not hit by the barrage.
- **On the ground.** While the barrage fires, an amber line shows the line the guns are laid on, a dashed line shows the next lift, and a blue dashed line shows where the leading wave keeps. The label gives the time from zero and the time to the next lift.
- **Following the shells.** With *Follow the shell* on (`Y`), the camera rides each shell from your gun in turn, or from any gun in the barrage if yours is not in it.
- **Time runs ×1, ×4 or ×10.** Fast forward runs everything faster: guns, shells, smoke and infantry alike. **Watch it**, or *Barrage* in the Views panel (or `V`), looks over the infantry's shoulders at the barrage.

**Fire along the front** (Settings, on by default) shows the war going on in the sectors either side of the brigade's: smoke going up from places burning on the enemy's side, leaning with the wind, and every few seconds a shell bursting on the trenches, now and then in a salvo of three, mostly on the enemy's line and some on the British. None of it is in the brigade's own sector, which is taken as the width of its targets with about 500 yds either side. The brigade's own fire sets nothing alight, and an observer must never take these bursts for his own rounds. They are only seen and heard.

## Time of day and weather

The **Sky** panel sets the time of day and the weather.

- **Shadows** cover a square round what you are looking at, sized to the view: about 14 m across for a close look at the gun, so the sights and the men's hands shadow cleanly, out to about 600 m for the battery or the landscape, so the other guns, the men, the emplacements, the houses, the hedges near the guns and the trees all cast theirs. The square grows and shrinks in steps, so the shadows are not redrawn for every small move of the camera. Beyond that square, a second, coarse shadow map of the whole landscape (about 3 m a texel), drawn again only when the sun moves, lays the shadows of the woods, trees, hedges and houses on the ground out to the horizon.
- **Contact shading (ambient occlusion).** Where surfaces meet, less of the sky's light reaches: under a wheel, round a man's boots, at the foot of a parapet, in the joints of the sandbags and the corners of a trench. It is worked out on the screen from the depth of each pixel's neighbours, a few tens of centimetres round it close to and a few metres far off, and fades out in the distance.
- **Haze lies in the low ground.** The haze thins with height (a scale height of about 220 m), so the valleys on the downs and the plain below the ridge in Palestine lie in it, the hills beyond stand out above it, and from high up the distance is clearer.
- **Smoke and dust** are lit as rounded masses: bright on the side towards the sun, in their own shade on the far side, darker in the folds, and glowing at their thin edges when the sun is behind them. Each puff is one of four billowing shapes. They soften where they meet the ground instead of ending in a straight line, and thin out when the camera is inside one.
- **Trees close to** (near the guns, along the line of fire and at the targets) have leaves: sprays of leaves on cards set over the crown's masses, over a darker core, lit as one rounded mass, with the sky showing through the gaps. Further off a crown is a lumpy mass, as it looks at that distance.
- **Surface relief.** The sandbags, spoil, timber, the gun's wood and paint, and the houses' brick and render take their own textures as bump maps, so a low sun picks out sacking, grain, chips and joints. The ground's texture is sampled twice at offsets chosen by a slow noise and blended, so its repeat never shows from above.
- **Tone mapping** is AgX, which keeps bright skies, flashes and fires from turning yellow or cyan as they brighten; the final grade puts back the contrast and colour it takes out.
- **The clouds** are lit by the sun: a part of a cloud with more cloud between it and the sun lies in that cloud's shadow, so the sunward sides are bright and the bases darker, the thick cores darker than the thin edges, and looking towards the sun the thin edges glow. Their edges curl.
- **The ground** has relief in its lighting: each surface works out a small height, and the surface is tilted to it for the light, so a low sun picks out the plough's furrows and clods, the tussocks of the pasture, wheel ruts in the roads and farm tracks, and the hollows and lips of the painted craters in the shelled ground. Within a field the grass or crop varies, damper and drier stretches a shade apart; the pasture is mottled, the stubble catches the light in its rows. Buttercups and daisies grow in the hay meadows, a few daisies in the pastures, and poppies on the fallow, where the ground had been left. Some blocks of strips have a farm track along one end, two ruts with grass between. On the dry hills the ground is gritty and uneven, scattered with pebbles of pale limestone and dark flint. Every detail fades out with distance, before it can shimmer.
- **The trees'** crowns are built of several masses of foliage, not a single ball, so their outlines against the sky are irregular; the poplars become lumpy columns. On the dry hills the date palms have full crowns of arching fronds.

- **The sun** is placed for northern France: at midsummer on the open farmland, in early spring on the downs. Clocks were on summer time, an hour ahead of Greenwich, so the clock reads an hour ahead of the sun's own time, less the few minutes France lies east of Greenwich. Its light warms and reddens towards sunrise and sunset, and the shadows follow it. **Clock** can stand still, run with the simulation, or run fast at an hour a minute to watch the sun cross the sky.
- **At dusk** the haze dims with the light on the ground, so the distant hills stand dark against the afterglow, not pale against a dark foreground.
- **The page opens at dawn.** On the summer farmland it starts at 6.15 a.m., with the sun about 12° up over the enemy's lines, for long shadows and a warm, low light. On the spring downs 7.30 a.m. is already as low a sun, so it starts then.
- **At night** there are stars and a moon, the light is faint moonlight, and the view is brightened as the eye adapts. Muzzle flashes and bursts light the ground round them. The moon is not placed for any real night.
- **Flares.** Off unless **Flares at night** is turned on in Settings (with *Fire along the front*), or the night tour shows them. At night flares go up all along the line every second or few, as the sentries on both sides watched no man's land: mostly from the German trenches, some from the British. Very lights climb to about 250 ft, arc over and burn for 8–11 seconds; about one German flare in four is on a parachute and hangs, drifting down slowly for half a minute. Each is a hard white star with its glare and a thin trail of smoke, and the brightest one in the sky lights the ground beneath it, throwing the wire pickets' shadows across no man's land.
- **Weather.** *Clear*, *Fair* (the default), *Overcast* (no shadows, a flat grey light), *Rain* (falling rain, poor visibility and wet, darker ground), *Mist* (thick haze; observers cannot see their targets, and rounds are logged as lost in the mist) and *Snow* (falling snow, some lying on the ground). The weather changes the cloud cover, the sun's strength, the haze, the colour of the sky and the light reflected off everything.
- **Zero hour** sets a time and weather for the attack: 7.30 a.m. on a clear summer morning on the open farmland, and 5.30 a.m., before sunrise in sleet and snow, on the downs.

## The air and the wind

The **Air and wind** section of the Sky panel sets the air's temperature and barometer, and the wind's strength, direction and gustiness (*Steady*, *Usual* or *Gusty*). Choosing a weather sets all of them for the map's season and the time of day (coldest about dawn, warmest about three in the afternoon); move a slider to try other values, and choose a weather again to hand them back.

- **The range tables are for a standard day**, 60°F and a 30-in barometer, as the British tables were. On any other day the shells fly differently:
  - **The air's density.** Cold air, or a high barometer, is denser; a shell loses speed faster in it and falls short. Hot air, or a low barometer, carries it further. Drag goes with density.
  - **The charge's temperature.** A cold charge burns more slowly: about 1¼ ft/s less muzzle velocity for each °F below 60 with the 18-pr. The charges are taken to be at the air's temperature.
  - Together they put an 18-pr round at about 2,000 yds some 150 yds short on a hard frosty morning (15°F), and as far over at 105°F. The panel says what the day's air would do to an uncorrected round from your gun at its present range.
- **Corrections of the moment.** On (the default), the guns are laid to allow for the wind, the air and each gun's own muzzle velocity, from the latest weather report, as batteries did from about 1917. Turn it off to see the rounds fall where the table alone would put them.
- **The smoke** answers the air: in cold, still air it hangs low and lasts (an inversion); in heat it rises faster and thins sooner.

## Behind the guns

The British side has its own rear, mirroring what lies behind the German front. All of it is named on the map in green-edged labels. Click a name to go there. The same layout is used on both maps.

- **The support trench**, about 175 yds behind the British front line, with its own belt of wire. The communication trenches run back through it. It is part of the British front system, like the German support trench about 200 yds behind theirs. It is not the counterpart of the German second position 3,350 yds back, which was a separate, complete trench system; nothing like that is shown on the British side.
- **An advanced dressing station** of the R.A.M.C., on the left about 1½ miles behind the front, where the wounded brought back from the regimental aid posts in the line were dressed and sent on. It has a dressing marquee and an evacuation tent, bell tents, a red cross flag, horsed ambulance wagons, and sandbagged shelters. (The aid posts themselves were dug-outs in or just behind the trenches, and aren't shown.)
- **The ammunition dump**, about 1,000–1,300 yds behind the batteries, on the left. Shell and cartridge boxes are stacked under tarpaulins, with sandbag traverses between the stacks so that one hit doesn't set off the rest. Trucks are being unloaded at the end of the light railway.
- **The light railway**, 60 cm gauge, running about 1½ miles from its yard forward to the dump, with trucks and a petrol tractor on it. Light railways were still few behind the British front in 1916 and spread fast in 1917.
- **The wagon lines** of the brigade, about 1½ miles behind the guns, where the horses and vehicles were kept out of shell range.
  - A horse line for each battery: a rope between posts with a row of horses on each side, heads to the rope, some grazing at the hay. The howitzer battery's horses are a little heavier.
  - The limbers, ammunition wagons and G.S. wagons parked behind each line.
  - The drivers' bivouacs, water troughs, forage stacks and the forge.
  - A track runs up from them to the lane behind the guns.
- **A reserve battalion's camp**, at the edge of a wood: bell tents on the summer map, Nissen huts on the spring map. Both have a cookhouse, an orderly room and a large marquee (a Y.M.C.A. marquee in summer, a dining hall in spring).
- **The light railway's yard**, about 2 miles behind the guns, where ammunition and stores brought up by lorry and by rail were made up into light-railway trains. It has three sidings, two trains of loaded bogie trucks behind small tank engines, lorries unloading by a corrugated-iron stores shed, a water tower for the engines, and long rows of dumps between traverses. The standard-gauge railhead that fed it was normally five miles or more behind the front, out of reach of all but the heaviest guns, so it is off the map.

### Roads

The roads are built as solid things on the ground, not painted on it: each a cambered carriageway with its shoulders, ditches and banks. They are also drawn on the map. Sources and assumptions: [docs/roads-and-supply-notes.md](docs/roads-and-supply-notes.md).

- **The country's roads, used by the army:** a main road up from the rear, its crown paved with setts; the lateral road behind the front line, with its telegraph poles; a lane behind the batteries, lined with poplars; and a second lateral road further back. All are metalled and ditched, with two wheel ruts worn in, and heaps of road metal along the verges for the repairs that never stopped.
- **What the army added:** made roads of rubble (chalk on the downs) to the light railway's yard, the camp, the dressing station and the dump; an earth track from the dump to the lane; the wagons' track from the wagon lines. Where roads cross, the lesser runs over the greater's filled ditch.
- **Each battery's track** runs back only as far as the lane, so its traffic stays on a road the enemy already knows instead of tracks converging on the guns.
- **The shelled crossroads**, where the main road meets the lateral road: holes filled with rubble, craters on the verges, a wrecked wagon in the ditch.
- **Screens of hessian** on poles, some bays torn away, where a road the traffic uses can be seen from the enemy's side: the main road forward of the lane, the lateral road by the crossroads, and the lane where a battery's track turns off. Only a few places were screened; long stretches were impractical.
- **Direction boards** at the main road's turnings, painted on planks with an arrow (the wording is assumed).
- **The old road to the village** is cut where each trench crosses it and lost in no man's land.
- **On the downs (April 1917)** the roads are muddy and the made roads chalk. The main road's last 550 m to the crossroads is a **plank road** laid over the broken old road: 10-ft planks across five sleepers, half-round edging along each side, some planks missing or sprung, water in the holes beside it.
- **On the dry hills (Palestine)** they are made tracks of beaten earth, the stones thrown to the sides.

The roads are merged in 500 m tiles, so what is off the screen is not drawn. In the brigade view they add about 100,000 triangles and don't measurably change the frame rate.

To make room, the detailed ground and the hedgerows now run back past the light railway's yard. The rear area adds about 90,000 triangles in one merged mesh, and in the brigade view render time doesn't measurably change.

## Downrange

There are two maps, picked under **Map**. Both have the same targets, listed in three groups in the Target box:

- **Their front system:** the German wire, front-line trench, machine-gun post and support trench.
- **Behind their front:** the company in the open, the village and the hostile battery.
- **Their second line and beyond:** the second-line wire and trench, reserve hutments and a railhead.

The deep targets show why field batteries stood only about 1,500–2,000 yds behind their own front line. The 18-pr reaches 6,525 yds and the howitzer 6,625 yds on its top charge.

- **The German second position** is about 3,300 yds behind their front line, with its own wire belt and short communication trenches back to its dug-outs. It is about 5,200–5,300 yds from the 18-pounders, within reach, with about 1,200 yds to spare.
- **The reserve hutments**, a battalion's tarred huts at the edge of a wood, are about 5,800–6,000 yds from the 18-pounders and 6,200–6,500 yds from the howitzers. This is close to the limit for both, more so uphill on the downs, where the howitzers need nearly all their reach.
- **The railhead and dumps**, at the end of a light railway, are about 7,200 yds off. This is beyond every gun in the brigade, so the rounds fall short.

Under the Target box the panel gives the range on the map against how far the guns can reach. It warns when the target is out of range: to engage it, the guns would have to move forward. If the batteries stood 1,000 yds further back, the reserve camp would also be out of reach, and the second line nearly so.

### The fields

Both Western Front maps lie in Picardy and Artois, which was **open-field country**. There were no hedges between the fields. Each field was a long, narrow strip, here 15 to 85 yds wide and a few hundred yards long, the result of land being divided again and again by inheritance. Strips lie side by side in irregular blocks, and each block's strips run their own way, partly following the lie of the land. Between neighbouring strips there is only a furrow. Grass headlands, and here and there a farm track, run along the ends of the blocks. The crops vary strip by strip, which gives the striped look of the period's air photographs. The woods are copses with straight edges, cut out of the same blocks. The hedges are round the villages, each standing in a ring of small grass closes and orchards behind its houses, and round the farms. Near the front the fields had not been worked since 1914, and more of them have run to weeds the nearer they are to the line. (Flanders, round Ypres, was different: smaller, irregular fields edged with hedges, ditches and willows.)

### The shelled ground

- **No man's land and the trench lines** (the shelled belt, about 600 yds deep on the farmland) are churned mud, painted with overlapping craters at three sizes. About 680 **old craters** are real hollows in the ground across it, from field-gun to heavy-shell size (up to 10 m across and 2½ m deep), thickest in no man's land and over both sides' trench lines, with water standing in about a third. They are kept off the trench lines and the brigade's targets, so those still show. They are kept apart from the craters your own guns make, which never recycle them.
- **Beyond the belt** the ground is wrecked for a long way back on both sides, fading out over about 750 yds behind the German lines and 550 yds behind the British (well short of the guns): the crops gone to rank grass and weeds, the field pattern all but lost, old shell holes scattered over it, the hedges broken up.
- **The trees there are shell-stripped**: bare, splintered trunks with a few broken limbs, or stumps, weathered grey or charred. The nearer the front, the more of them, until a wood there is nothing but snags. Stumps of the old hedgerow trees and orchards stand in no man's land itself.

### Out to the horizon

Past the landscape modelled field by field, from about 2½ to 8 miles off, there are woods, lines of hedgerow trees and poplars, and villages, each a church tower with roofs round it, so the horizon is not a bare band. The haze turns them to faint grey-blue shapes, as distant country looks.

### The trenches, the wire and the village

- **Trenches dug into the ground.** Each trench is a real cut below the ground. The ground is drawn first. Then each opening is marked in the stencil buffer where it can actually be seen, and the inside of the trench is drawn there. So you look down into a trench, and a hill in front of one stays solid. The shell craters now work the same way.
- **The fire trenches** follow the manuals:
  - about 6 ft deep, 6 ft wide at the top and 3 ft at the bottom
  - a fire step on the side towards the enemy, and a sandbagged front wall
  - duckboards along the floor, and the back wall revetted with corrugated iron on stakes
  - the spoil thrown up as a parapet in front (sandbagged on its inner face) and a lower parados behind
- **Bays and traverses.** The trench runs in 8 m fire bays. Between each pair it steps back 5 m round a traverse, a solid block of earth faced with sandbags about 3.5 m across, so a burst in one bay can't sweep the next. The manuals called for bays of 6–10 yds and traverses of 3–4 yds.
- **Communication trenches** are narrower, with no fire step, and low banks of spoil either side. Ours run back from the front line through the support and reserve lines to the lateral road, where the infantry went in, each with a signboard at its entrance (the 1916 *Notes for Infantry Officers on Trench Warfare*). The **reserve line** is 500 yds behind the front line on the farmland (the manual's 400–600 yds), 270 yds on the downs, short of the road.
- **The wire** is built strand by strand on its pickets, in the patterns of the 1916 manual and of the German belts:
  - **Ours:** a belt from about 20 to 30 yds in front of the trench, 2 ft 6 in to 3 ft high: staggered fences of long posts with five wires each, crossed diagonals and a trip wire between them, aprons down to short pickets each side, iron screw pickets and wooden stakes. Here and there a second belt out to 45 yds; lighter belts in front of the support and reserve lines. Patrol lanes slant through the front belt, a knife-rest lying ready by each to close it.
  - **Theirs:** two belts, each about 30 yds deep and 15 yds apart, 4 ft high: a grid of iron pickets with wires along every row and crossed three ways between rows, loose wire thrown over the top.
  - **In every state:** stretches intact; stretches cut by shellfire, pickets leaning, down or gone, wires slack on the ground or broken and curled; stretches patched at night with fresh wire, a knife-rest dropped into the gap, a concertina run out along the front, gooseberries thrown out.
  - **Drawn by distance:** close to, each strand is twisted wire with its barbs; out to 350 m, fine lines on real pickets; beyond that, the grey haze a belt is from far off. It is built in 300 m chunks as the camera comes near, and dropped as it leaves.
  - In Palestine, thin belts of two rows in front of the redoubts and the outposts.
- **Between the guns and the front line** the ground is no longer farmland untouched:
  - Shelling thickest by the front line, thinning out to nothing about 300 yds in front of the guns: about 1,150 old shell holes of every size and age behind our line, in clusters, some holding water; the crops gone to rank grass and weeds, patches of earth turned up, hedges and trees broken.
  - The lateral road is shelled to pieces: holes right through it about every 15 m, spoil heaped round them, mud over the surface. Its telegraph line is wrecked, the poles leaning, snapped with their tops lying beside them, or splintered stumps, the wires sagging only where two poles still stand and lying in loops along the verge. Most of its poplars are shattered.
  - A battalion headquarters dug into a bank by one trench entrance, a forward dump of wire, pickets, knife-rests, ammunition and sandbags by another, old trenches of earlier fighting filled in and grown over, a plough and a harrow left in the fields.
  - Sources and assumptions: [docs/wire-and-ruin-notes.md](docs/wire-and-ruin-notes.md).
- **The machine-gun post** is a concrete emplacement built into the German parapet. It has board-marked, stained and chipped concrete, a wide splayed loophole, sandbags round the front, earth heaped over the roof and sides, and a way in from the trench behind.
- **Sandbag walls.** The O.P.s, command posts and brigade H.Q. have textured sandbag walls, mounded earth roofs and timbered doorways.
- **The village** is a street village of the chalk country.
  - Houses stand close along the street, brick or whitewashed plaster, under red pantiles or slate, with shuttered windows.
  - Garden walls with gateways run between the houses. Barns stand on a back lane, and orchards behind.
  - The church is on a small square where the track comes in.
  - About a mile behind the German front, it has been shelled. About a third of the houses are whole and a third have their roofs holed to the rafters. The rest are broken down to ragged walls over rubble, or to heaps of it. The church's nave roof is holed, and its tower has lost its spire and stands broken off.
  - The damage is fixed. The craters of your own rounds are added as they fall.

### Open farmland, summer

Flat, open farmland in summer, of the kind fought over in 1916. The British front line is about 1,600 yds ahead of A Battery, with its wire in front. No man's land is about 250 yds wide and heavily cratered. Beyond it are the German front line, with a deep wire belt and a concrete machine-gun post, and their support line 200 yds behind; communication trenches zig-zag between the lines. Behind the support line, about 2,700 yds from A Battery, a company of German infantry is caught in the open, moving up the track in column, four abreast. Further back are the village (about 3,100 yds) and a German field battery of four guns in pits under camouflage nets at the edge of a wood (about 4,400 yds). All of this is illustrative, not a particular place.

### Dry hills, Palestine

Dry, stony hill country in southern Palestine in late October 1917, at the time of the third battle of Gaza. Like the other maps it is typical rather than a particular place. The front is laid out like the one facing **Beersheba**, the open eastern end of the Ottoman line, not like Gaza, where both sides were entrenched. The enemy is the Ottoman army, named "Turkish" as the British of the day named them; their infantry wear khaki-drab and the cloth-wrapped *kabalak*. The war here did not look like the Western Front, and the map shows the differences:

- **An open front.** Neither side holds a continuous line.
- **Ottoman redoubts on low rises.** Each is a closed work dug round a low rise, so it could be held all round: a front face towards the British (bowed forward on some), the sides bent back to a rear trench, a communication trench up the middle. Each is shaped differently. They stand a mile and more apart, with the open plain between them covered by fire. The brigade's targets are in the middle one: its front face is the "front-line trench", with the machine-gun post on it, and its rear trench is the "support trench".
- **British outposts, not a trench line.** The British hold only outposts on the lower slopes of the ridge, about 650 yds short of the redoubts and some 650 yds apart: a short fire trench each for a section or a platoon, a little wire in front, and a trench back up the slope. The forward observation officer is in one of them, and the infantry of the creeping barrage go forward from them. At Beersheba itself there was no British line at all: the infantry came up by night marches to attack the works west and south-west of the town, while the mounted divisions went round to the east.
- **Shelled only round the works.** The guns shelled the redoubts, not the empty ground between them, so the cratered, churned ground lies round each redoubt and fades out a couple of hundred yards beyond it. The plain between is untouched.
- **Thin wire.** A single belt of a couple of rows of pickets in front of each redoubt, and a little in front of each outpost, nothing like the deep belts in France.
- **No concrete.** The Ottoman army had almost none. The machine-gun post is a **stone sangar**: unmortared stones piled into a horseshoe about 3 ft thick in front of the trench, a low slot left for the gun, roofed with timber and brushwood under earth and more stones. On rocky ground where digging was hard, both sides built up like this.
- **Under canvas.** The Ottoman reserve battalion is in bell tents beside an olive grove, not in huts.
- **Gardens and prickly pear.** The village stands among small walled-in gardens, watered from its wells: beds of vegetables and green crops, or dug over and bare, with fig and olive trees, each hedged with **prickly pear**, as the gardens round Gaza were. The cactus hedges were obstacles in their own right in the fighting there.
- **The heat haze** (below).
- **The guns** stand on the brow of a ridge, the ground falling away in front of them. Firing down at targets this far below, the barrel is laid near the horizontal, or below it for the nearer targets, so a crest in front of the guns would stop the shells: guns that had to fire down onto low ground were sited forward like this.
- **The observation post** is not on the brow itself but some 300 yds forward and below it, on what gunners called the *military crest*. The slope below the brow bulges, and from the top it hides the foot of the ridge and the near edge of the plain; from the forward slope the whole fall of the ground to the plain can be seen.
- **The ground falls** about 500 ft from the ridge, cut by dry gullies, to a plain where the front lines run. Out on the plain: the village (flat-roofed, limewashed houses round a mosque with its minaret, shelled like the rest), an old mound (a tell), and hills far beyond.
- **The lesson of this ground is the angle of sight.** Every target is well below the guns: about −5° for the front lines and the machine-gun post, −3½° for the village, −2° for the hostile battery.
- **The heat.** The air is thin and the charges warm, about 75°F through the day and over 80°F at its warmest, so the guns would shoot long uncorrected.
- **The country.** No fields and no hedges outside the village: bare ground, sand and dust in broad sweeps, patches of grey-olive scrub, stone showing through, bare rock on the steeper slopes and boulders scattered over them; olive groves; date palms round the village and in clumps out on the plain; dark cypresses round the mosque. The houses are mud-plastered or limewashed, flat-roofed, some under a low dome. Far off, more villages with their minarets.
- **The clock** is Egyptian time, which the army in Palestine kept (two hours ahead of Greenwich): the sun rises a little after six and sets before five.
- **The British gunners** wear khaki drill, much paler than serge, and the Wolseley sun helmet in place of the steel helmet, with the small box respirator of 1917; the grass round the guns is thin, wiry and burnt to straw.

**Dust.** The ground here is fine, dry, powdery soil, and the bombardment raises it in clouds, as it did at Beersheba.

- **The bursts.** An H.E. burst throws up a tall column of brown dust, with only a little dark smoke in it, much more of it than earth and smoke in France, and slower to fall and clear. Shrapnel bursting in the air still gives its white smoke, but every ball that strikes the ground kicks up dust of its own.
- **The pall.** What a burst raises does not all fall back. Some of it hangs low over the ground, spreads and drifts with the wind, and with every round on the same target the pall builds. A salvo or two from a battery leaves the target in a brown cloud; a few minutes' fire from the brigade hides it completely.
- **The observers lose the fall of shot.** Once the dust over the target is heavy, some bursts are lost in it; once it is thick, nearly all. The observation post's log records them as "hidden by the dust over the target", and while you watch from a post it says how thick the dust is over each battery's target, with "cease fire and let it settle" when nothing can be seen. In a fire mission the major has the round repeated. At Beersheba, about an hour into the bombardment on 31 October 1917, the guns had to stop for most of an hour so that the dust could settle and the observers see their targets again.
- **It settles.** Stop firing and the dust thins and drifts off. Here it is about half gone in two minutes and clear in five or six: far quicker than the real thing, so that the pause can be seen without waiting most of an hour.
- **At the guns.** Every round throws a cloud of dust out from under the muzzle, browner, bigger and slower to clear than on the green maps, and a little of it hangs round the battery. On this ground a battery firing gave its position away.

**The heat haze.** Over the plain, once the sun is well up, the hot ground sets the air above it shimmering and thickens it with dust. It builds from about nine in the morning, is at its worst from ten until two, and lasts well into the afternoon, since the ground goes on giving off its heat after noon; by four it has gone. It is clear weather's: less in fair weather, little under cloud. The Sky panel says how bad it is at the time.

- **You can see it.** Anything far off wavers, in small cells of air rising and boiling, and the plain turns pale and flat. Nothing near the camera moves. The waver is a fixed angle, so through field glasses, which magnify it six times, the trench lines ripple and a distant burst dances.
- **It costs the observers bursts.** At its worst, from an observation post some bursts are lost from about 1,200 yds, half at about 1,600 and nearly all beyond 2,000. The post's log records them as "lost in the heat haze", and in a fire mission the major has to have the round repeated, as he does for one hidden by the ground. Ranging went slowly or not at all in the middle of the day, so batteries did their registration and observed shooting early in the morning or towards evening. Try the fire mission at 7:30 and again at noon.

### Chalk downs, spring

Rolling chalk downland in spring, of the kind fought over in 1917, though not a particular place. The heights are from the ground at A Battery:

- **The guns** stand in a fold just behind a low brow, each battery on a levelled position. The ground falls away in front into a valley about 90 m deep, so the enemy cannot see the guns, and the guns cannot see their targets.
- **The observation post** is on the brow, 600 yds in front of the guns. **Downrange** looks through field glasses from there, not from a ladder at the gun.
- **The front lines.** Beyond the brow the ground drops to a road along the valley bottom. The British front line is on the lower slope opposite. The German front line, its wire and the machine-gun post are about 1,850 yds out, a little below the guns, and their support line is level with them.
- **The infantry column** comes down the track behind the German lines, in a fold of the hill, about 50 m above the guns.
- **The village** sits on the ridge, 3,250 yds off and about 160 m up.
- **The hostile battery** is about 4,500 yds off at the edge of a wood, about 210 m up on the higher ridge behind the village.
- **Round about** are round hills, a spur, a hollow in the far ridge and high ground on both flanks. The steeper banks show paler, thinner turf over the chalk.

Firing over hills brings in what the flat map leaves out:

- **Angle of sight.** Choosing a target sets the angle of sight from the battery to it. Moving the **Range** slider by hand sets it to the ground at the new range along each battery's line, as the battery commander would take it off the map. Without that, on ground that falls away from the guns, the shell would fly on over the low ground and its fuze, set for the range, would burst it far too high: on the dry hills, 600 ft up at 3,000 yds. The Angle of sight control still overrides it until the range is moved again. It is negative for the German front line and about +3° for the village and the hostile battery. The **Angle of sight** control now goes to ±10°.
  - For H.E. it includes what the range tables called the complementary angle of sight, found from the trajectory itself, so the shell comes down on the target and not on the slope in front of it.
  - Shrapnel is laid by the angle of sight alone. Its fuze is set for the range, as on the real guns, so it still bursts short of and above the target.
- **Crest clearance.** Shells can strike the ground they cross. The brow in front of the guns is low enough to clear at every target, but only just at the nearest. A gun laid low on the near slope will hit it.

**Scatter and wind.** No two rounds fall in the same place. Each one leaves with a slightly different muzzle velocity (charge weight, how the shell seated, its weight) and a little jump in elevation and line. A single gun's rounds fall in a long, narrow pattern along the line of fire. For the 18-pr at 2,000 yds, the strip holding half its rounds (the period range tables' "50 per cent zone") is about 15 yds long and 2 yds wide; the howitzer's is longer. Each gun also has its own fixed muzzle velocity, within ±0.8% of the standard, because no two guns shot quite alike. It doesn't change as the gun fires.

**The wind** is in the background. It is a westerly, the prevailing wind on the Western Front, of about 11 mph, and it wanders gently: strength over a few minutes (typically ±3 mph), direction over several (typically ±17°), with gusts of a few seconds on top. It carries the shells in flight, drifts the smoke, and moves the grass (gusts sweep across the field downwind), the hedges and the trees, which bend from the ground up. The guns are laid to allow for it, and for each gun's own muzzle velocity, as batteries did from about 1917. The allowance comes from a weather report every two and a half minutes, so it is always slightly out of date and never quite exact. Hover over **wind** in the Laying heading for the current wind.

**Infantry in the open.** The company is three platoons of 64 men with their officers, 196 in all. Every shrapnel ball is flown through them, and a man struck by a ball still moving fast enough to disable (about 60 ft-lb, the period's figure) falls. H.E. bursting among them hits men within about 15 yds (more for the howitzer's bigger shell). The men not hit stay on their feet. The panel shows how many have been hit; **Fresh company** puts a new one on the track, standing. Because a column is a narrow target, a battery ordered onto it converges its four guns on it, each laying from where it stands, instead of firing on parallel lines.

**Craters.** Every round that strikes the ground leaves a crater, kept for the rest of the session (up to 900; after that the oldest are reused). Each is a real hollow below the ground, with a lip of thrown-up earth and a scatter of spoil round it. Sizes follow the shell:

| Round | Crater |
| --- | --- |
| 4.5-in howitzer H.E. (35 lb shell, 4.3 lb of amatol) | about 3 m across and 1 m deep |
| 18-pr H.E. (18½ lb shell, under a pound of filling) | about 1.8 m across and 0.45 m deep |
| 4.5-in howitzer gas shell (a small burster) | about 1.1 m across, a shallow pit |
| Shrapnel bursting on graze (a small powder charge) | a shallow scrape, 0.8–0.9 m across |
| Shrapnel bursting in the air | none: the balls only kick up dust |

The figures are approximate, and each crater varies a little in size and shape. The old craters of the shelled ground (see *The shelled ground*) are kept apart from these and never reused; the smallest of them are painted onto the ground rather than modelled.

## The heavy artillery (in progress)

Behind the brigade, on every map, stand two batteries of the corps heavy artillery, Royal Garrison Artillery: a **siege battery of four 6-inch 26-cwt howitzers** and a **heavy battery of four 60-pounder guns**. Any of their guns can be yours (*Your gun*, or click it in the scene), the *Fire plan* sets them to work beside the field guns, and *Compare* in the dock puts all the guns side by side at true scale. The brigade can't order them: the heavies worked to the corps' fire plan, on trenches, strong points, the enemy's batteries, roads and railways, while the field guns cut the wire and fired the barrage. Click *Siege battery, R.G.A.* on the map to go there.

- **How many.** On 1 July 1916 the British had 427 heavy guns and howitzers on 25,000 yds of front, about one to every 58½ yds (Official History). On our 750 yds that is about 13. In the proportions of the day that makes a battery each of 60-pounders and 6-inch howitzers and a section each of 8-inch and 9.2-inch howitzers: twelve pieces. The 6-inch howitzers are the first in place; the others follow.
- **The howitzer** is built from the War Office handbook of the B.L. 6-inch 26-cwt Mk I howitzer on its Mk I travelling carriage (1919), from its dimension tables, descriptions and scale drawings:
  - a howitzer 87.55 in long (13.3 calibres of bore), firing a 100-lb shell
  - a deep cradle, narrowing to a rounded keel, that carries it at full recoil (54 in level, cut down to 24 in at 45°)
  - a saddle traversing 4° either way on a box trail with a spade
  - 5-ft wheels with fourteen spokes and 6-in tyres
  - the No. 7 dial sight on the left and the No. 1 on the right
  - no shield
- **The position** follows a photograph of a 6-inch howitzer in action on the Somme in September 1916: no deep pit, a low wall of sandbags, planks and timber underfoot, and the shells stood on their bases beside the trail. There are no empty cases: the charges were in silk bags.
- **Where.** No rule for siting siege batteries has been found. They stand about 1,100 yds behind A Battery, in front of a wood, laid on the hostile battery at 5,600 yds, well within their 9,500-yd reach.
- **Any of the four howitzers can be your gun.** Choose it in the gun map (the **S** row, behind the brigade), click it in the scene or the siege battery's name on the map, use `[` `]`, or open the page with `?gun=S1`. The page turns to it:
  - **The title.**
  - **Orders:** its target (it reaches the railhead at about 8,300 yds, which the field guns can't), the range, Q.E. (with the angle of sight on the hilly maps) and time of flight, rounds fired, the charge (1 to 4, or the smallest that reaches), H.E. or gas, and battery fire at 10, 20 or 30 seconds. With *Corrections of the moment* on, the howitzers are laid for the day's wind and air, like the field guns. Waiting for orders, the howitzer stands laid at its elevation, unloaded with the breech open; on the order it is dropped to 7½° to load.
  - **The fire bar:** *Gun* fires your howitzer, *Battery* the siege battery. Each howitzer fires when its detachment has it loaded and laid. *Keep firing* goes on round after round, and *Follow the shell* rides with the next one.
  - **Views:** overview, breech, side, muzzle and sights round the howitzer, the siege battery from behind, and its target.
  - **Part labels:** with the handbook's names.
  - **Its own tutorial** (*How the gun is laid*, or *The siege howitzer* in Learn): the detachment, the two layers, aiming posts and the dial sight, laying for line and elevation, and the loading, held at each stage.
  - **The cutaway, the bore view and the breech by hand**, as for the field guns.
- Every figure, its source, and what is assumed: [docs/heavy-artillery-notes.md](docs/heavy-artillery-notes.md).

- **The detachments**: ten men at each howitzer, working the drill of the General Staff's *Gun Drill for the 6-inch B.L. 26-cwt Howitzer* (1920):
  - **No. 1** commands, lays for elevation, checks the charge, and gives "Load", "Home", "Ready" and "Fire".
  - **No. 2** works the quick-loading gear and the breech, and fires by lanyard, standing clear of the wheel.
  - **No. 3** lays for line at the dial sight.
  - **Nos. 4 and 5** lift the loading tray, with the shell in it, from the trail onto the cradle behind the breech, and ram the shell home together on the rammer.
  - **No. 5** uncaps the fuze and pushes the shell into the chamber.
  - **No. 9** issues the 100-lb shells, and **Nos. 7 and 8** carry them to the tray, turn about.
  - **No. 10** prepares the cartridges, and **No. 6** shows each one to No. 1 and loads it.
  - A round takes about 25 seconds. The drill book gives the order of the work, not its times, so the times are a reconstruction.
  - *Who's who* labels them, and their words are shown and spoken as the field detachments' are.

### The 60-pounders

The heavy battery's **B.L. 60-pounder Mk I on its Mk I carriage** is built from the War Office handbooks of 1909 (its dimensioned plates of the gun and carriage, read at 1/24) and 1921, worked to the *Section Gun Drill* of 1915, and fired by the range tables of 1916–18. Every figure, its source and what is assumed: [docs/research-60pdr.md](docs/research-60pdr.md).
- **The gun:** 168 in long, a 5-in bore of 32 calibres, a 60-lb shell. Over the barrel, its recoil system: a hydraulic buffer between two spring cases, three cylinders in the cradle's collars, the rods drawing out as it recoils about 55 in at every elevation. A box trail, open over its middle for the breech at full elevation (21° 30′), a footboard inside, a fixed spade; the oscillating sight and No. 7 dial sight on the left; no shield.
- **Ballistics:** full charge 2,080 ft/s and reduced 1,550 ft/s, to 10,850 and 8,520 yds. A drag law that changes with the shell's speed (it starts well above the speed of sound) matches the range tables to within a quarter of a degree.
- **Shrapnel and lyddite**, the shrapnel's time fuze set by the table to burst short of the target and above it.
- **The detachment:** ten men; No. 4 brings the gun down to load, loads and rams from the footboard, and turns the handwheels as No. 3 directs from the rear sighting step; No. 1 uncaps the fuze; No. 2 works the breech and fires by lanyard. About 18½ seconds a round (the times are a reconstruction).
- **The position** as photographs of 1916 show: wattle hurdles and a screen of branches on poles, planks and logs underfoot; in the open in Palestine.
- **Its own tutorial** (*The 60-pounder* in Learn).

Not yet done: the 8-inch and 9.2-inch howitzers.

## What is simplified, and why

The guns, the drill, the ballistics and the distances aim to be right. Some other things are deliberately simplified, to keep the guns and their work clear, or because the rest of the scene is setting, not subject.

- **One brigade, on its own.** The scene shows 16 guns on about 750 yds of front. Before a big attack there was far more artillery than that: on a major attack front, roughly one gun for every 20 yds, counting the heavies. There would be other field brigades on both flanks, and heavy batteries (60-pounders and 6-, 8- and 9.2-inch howitzers) behind. One brigade is shown so that each gun, man and telephone line can be followed.
- **Four guns to a battery.** This is the organisation from May 1916. During the winter of 1916–17 field batteries went up to six guns each, so a brigade later in the period would have 24 guns. Both maps use four.
- **Camouflage nets off.** By this stage of the war, batteries were hidden under camouflage nets, as the German battery downrange is. Ours are dug in (see *The battery positions*), but the nets are off unless you turn them on, so you can see the guns and the men working them.
- **Aiming posts for show.** The aiming posts stand where they would, but the laying is worked out directly; the layer doesn't actually lay on them.
- **A thin rear.** Behind the guns there is one of each thing: one dump, one camp, one set of wagon lines. The real ground was crowded with many units. The horse lines are also short of horses: about two dozen per battery, where a battery had well over a hundred for its guns, wagons and officers. And nothing back there moves.
- **Illustrative targets.** The German position is there to give the gunnery something to work on, not as a model of a real one. In particular, a company marching up in close column in daylight 800 yds behind their front line would have been most unusual: troops moved up at night, or through the communication trenches. It is a target for showing what shrapnel does.
- **Tidy country.** The hedges, poplars, telegraph wires and farm stand almost undamaged a few hundred yards behind the British front line, and the fields include stubble and stooks whatever the season. Close to the front the real country was more knocked about, especially later in the war, and in spring or early summer the harvest would not yet have been in.
- **Off the map.** The standard-gauge railhead, normally five miles or more behind the front, and the casualty clearing stations behind it, are off the map. The regimental aid posts in the trenches aren't shown.
- **The day.** The two maps' dates, zero hours and weather are typical, not those of any particular attack.

## How accurate is the 18-pounder?

An earlier version had the recoil gear in a cradle *under* the barrel. That was wrong, and it has been rebuilt from the sources below. Status of each part:

| Part | Status | Basis |
| --- | --- | --- |
| Spring case above the barrel; cradle round the barrel's rear; buffer on a lug on the breech ring; telescoping on recoil; 41 in. recoil | Sourced | Mk I carriage sectional drawing; Wikipedia; British Classic Motorcycles militaria article |
| Rope winding and the rounded front cap with its piston-rod nut | Sourced | Mk I carriage drawing; wartime and museum photographs |
| Round breech ring with a lug on top whose eye carries the buffer cylinder, standing clear behind the cradle in battery (the cradle ends ahead of it); round carrier hinged on the right; breech lever lying across the lower rear face with its handle on the left, ending about 0.18 m left of the bore; safety catch right of the centre between SAFE and FIRE | Sourced | "Ordnance, Q.F. 18 Pr., general arrangement of breech mechanism" (¼ scale; end view, parts C, D, K); AWM H15448 (an 18-pounder in action from the left rear) |
| Height: bore 1.03 m above the ground, level with the trunnions; breech ring 0.23 m across | Measured from the Mk I carriage rear elevation (1/12), whose 63 in. track and 4 ft 8 in. wheels agree on the scale to about 1% | About ±2 cm. A post-war data sheet gives 3 ft (0.91 m) trunnion height for the later carriages |
| Spring case ~1.4 m long with its axis ~0.18 m above the bore; breech face 0.67 m behind the trunnions | Scaled from the ¼-scale buffer and spring case drawing, using the ring diameter above for its scale | The two drawings put the spring case axis 0.16–0.20 m above the bore; ±5% on lengths |
| Trail profile: the trail head hangs below the axle-tree and the trail runs low and nearly straight, so the breech recoiling at the full 16° only just clears it (4 cm) | Arrangement from photographs and Wikipedia ("constrained downward motion of the breech, and thus limited the gun's range"); exact profile estimated | No side elevation of the Mk I carriage found |
| Barrel length 8 ft 1 in., 3.3 in. bore, 18 grooves; wheels 4 ft 8 in.; −5° to +16°; 4½° traverse; single-motion breech | Sourced | Wikipedia; militaria article |
| Double-ended elevating screw on the left; range drum on the right; traverse handwheel on the left | Sourced arrangement, estimated shapes | Militaria article |
| Rocking-bar sight on the left trunnion; No. 7 dial sight beside it; independent line of sight | Sourced arrangement, estimated shapes | Militaria article; Wikipedia |
| Tubular pole trail fixed to the axle-tree; brakes acting on the rear of the wheels | Sourced arrangement, estimated sizes | Militaria article; Wikipedia |
| Shield: flat centre panel, side panels angled back with turned-back edges, arched opening for spring case and barrel, dial-sight window with shutter, lower shield hung on hinges to ~4 in. off the ground; ~1.4 m wide | Arrangement sourced, panel sizes and angles estimated | Mk I carriage rear elevation (1/12 scale); Canadian War Museum and museum photographs |
| Where the trunnions sit relative to the axle; saddle plates; striker guide block; the safety catch's exact shape; extractor; thread pitch; the brackets carrying the elevating screw's pivot and the firing lever back from the cradle | Estimated | No drawing used |
| Spring and buffer internal dimensions, and how far the inner case moves | Estimated | Arrangement from the text; motion simplified |
| Not modelled | — | The 1.5° tilt of the left trunnion (spin-drift correction); axle-tree seats (no source found) |

## Controls

The scene has the screen. Three things sit over it, and all of them can be hidden with `H`:

- **The title**, top left, with a line under it giving your gun, its battery, what it is laid on, the time and the weather.
- **The dock**, bottom left, opens one panel at a time above it (or press `1`–`5`; press again, `Esc` or × to close):
  - **Fire plan** (`1`): every battery on the line, its target, shell and rate of fire, on the map board; ready-made fire plans; and the creeping barrage. See *The fire plan*, above.
  - **Your gun** (`2`): choose your gun (any of the sixteen, or the heavies' eight), then its battery's orders: the target, ammunition and (for howitzers) charge, the battery-fire interval, the laying controls (range, angle of sight, deflection) with the Q.E., fuze setting and rounds fired; then the tutorial, the fire mission, the ammunition, the night tour, and the mechanism (breech, cutaway, part labels, slow motion). The Q.E. and fuze are as your gun is actually laid, wind allowance included. The 18-pr elevates no more than 16° in all, angle of sight included (the howitzer 45°). If the range and angle of sight together ask for more, the gun stops at its limit. The Q.E. then shows what is left for the range, and a note gives the range that reaches. Hover over **Fuze** for who set it.
  - **Views** (`3`): *How far off* (gun, battery, line, target, barrage), cameras round the gun, the look-through views, the observation posts, the free camera and the cinematic orbit.
  - **Weather** (`4`): the time of day, the weather, and the air and the wind.
  - **Settings** (`5`): trajectory, sound, gun crews, words of command, map labels (every name over the map, the barrage's included), who's who (the labels on the men), fire along the front, flares at night, period film, units, and the map. **Period film** (off by default) is a filter over the whole picture: much less colour, warm highlights and cool shadows, faded blacks, a heavier vignette and coarser grain, like a tinted period photograph. **Units** chooses imperial (yards, feet, feet per second, miles an hour, as the Royal Artillery used, and the default) or metric. The orders and range tables stay in yards inside the program, and the gun's own range drum is still figured in yards, as it was on the real gun.
  - **Learn**: the start screen again, with the tutorials and guided pieces.
- **The fire bar**, bottom right: who fires (your gun alone or its battery), the **Fire** button, *Keep firing* and *Follow the shell*.

**In the scene:** click a gun to make it yours (the pointer changes over one). Click a target's name to lay your battery on it (or, with the Fire plan open, the battery chosen there), a battery's name to go to it, or an observation post's name to look from it. Double-click the ground to swing the camera round to look at that spot.

**Sound** is on unless you turn it off (`M`, or Settings). A browser lets a page make sound only after the first click or key press, so it starts then. Sound, gun crews, map labels, who's who, fire along the front, flares at night, period film, units and the start screen's setting are remembered in your browser.

Press `?` for all the keys:

| Input | Action |
| --- | --- |
| Left-drag / right-drag / scroll | Orbit / pan / zoom |
| `W` `A` `S` `D` (`Shift` faster, `Q`/`E` down/up) | Walk the camera over the field: at a walking pace close to a gun, faster the further back you stand |
| Click / double-click | Make a gun yours, lay on a target, look from a post / look at that spot |
| `F` · `Shift`+`F` | Fire the order · keep firing on or off |
| `Y` · `T` | Follow the shell · show its trajectory |
| `B` · `X` | Open or close the breech · slow motion |
| `1`–`6` · `?` · `H` · `Esc` | Open a panel · keys and mouse · hide all controls · close the panel or leave a view |
| `V` (`Shift`+`V` back) | Next view: overview, battery, brigade, target, barrage |
| `O` (`Shift`+`O` back) | Next observation post |
| `G` | Naked eye or field glasses (at a post, or Downrange) |
| `[` `]` | The gun to the left or right of yours |
| `C` · `R` | Free camera (drag to look; `W` `A` `S` `D` or the arrow keys to move where you look; `Q` `E` down and up; `Shift` ×3; double-click the ground to glide there; scroll or `−` `=` to set the speed, which also rises as you climb, from about 10 m/s near the ground to over 100 m/s a few hundred metres up; it gathers way and slows to a stop smoothly) · cinematic orbit |
| `,` `.` | Time of day back or on a quarter of an hour |
| `K` · `L` · `J` · `M` · `P` | Gun crews · map labels · who's who (the labels on the men) · sound · frame-rate readout |
| Scroll, or `−` / `=` | Zoom the field glasses, or the shell camera while following a shell |

Views: Overview, Breech, Side profile, Muzzle, Sights (the rocking bar), Range drum (Sight carrier on the howitzer), Battery, Brigade, Target and Cinematic (slow auto-orbit). **Look through** puts your eye at the gun: the No. 7 dial sight, the telescope (crosswires and range marks), the open sights (foresight in the backsight's U notch), or down the rifled bore from the open breech to the daylight at the muzzle; or **Downrange** through field glasses. The howitzer has no telescope or open sights. **Slow motion** runs everything at one-fifth speed, which is the best way to watch the recoil and extraction.

## Performance

Sixteen complete guns, with everything else, are drawn in about 290 draw calls (the earlier version, with fifteen simplified guns, needed about 1,100). What makes that possible, without changing how anything looks:

- **Baking and instancing** (`src/bake.js`). Each gun's fixed parts are merged into one mesh per material on the part they ride on, with exactly the original geometry and materials. Every build of a piece is identical, so the twelve 18-pounders are drawn together as instances of one model, and so are the four howitzers. Each instance follows its own gun's moving parts, and only guns that have moved are updated. The same goes for the rounds on the tarpaulins, the spent cases, the ammunition boxes and the trampled ground round each gun. The gun in cutaway switches to its own meshes, whose materials are sectioned.
- **The rifled bore is drawn only within 30 m of the camera.** It is a third of the 18-pounder's triangles and nearly two-thirds of the howitzer's, and from further off you cannot see into it.
- **No second pass over the whole scene.** The spirit-level vials used a "transmission" glass material, which makes three.js redraw every opaque object a second time each frame to show through it. For glass a few millimetres across, ordinary transparency looks the same.
- **The shadow map is redrawn only when it needs to be**: when what you are looking at changes, or something near it moves.
- **Leaner post-processing.** The scene alone is multisampled, not the full-screen passes after it. The clamp on over-bright values is done where they are read, and the output and film grade share one pass.
- **Culling.** Trees and hedges are split into map tiles, and the close-up grass into sectors, so whatever is out of view is skipped. The grass isn't drawn at all from far off, where its blades have shrunk to nothing.
- **No garbage during a volley.** Smoke particles live in one flat array, sorted back-to-front in linear time, so a brigade volley of some 9,000 particles makes no garbage to collect. Clods of earth are instanced. Screen labels update only the labels themselves, not the whole scene.

The renderer still steps its resolution down if frames become slow, but never below 1×. Press `P` to see the frame rate on your machine.

## Files

- `src/gun.js` — the 18-pounder: gun, carriage, breech mechanism, ammunition and ready-use row; also the shared building helpers (wheels, springs, handwheels)
- `src/howitzer.js` — the 4.5-inch howitzer: carriage with box trail, sliding-block breech, variable-recoil cradle, reciprocating sight carrier, shell, cartridge and ready-use row
- `src/guns/qf18.js`, `src/guns/how45.js` — what the app needs to know about each piece: ballistics and charges, labels, camera views, look-through views and the tutorial
- `src/environment.js` — sky (dimmed at night and greyed under cloud), sun and moonlight, haze, ground (wet or with snow lying), two rings of instanced grass round the gun you drill (wind, blast response, sunlight through the blades), clouds
- `src/landscape.js` — the countryside: open fields in strips (laid out identically in the ground shader and in JavaScript, so woods and haystacks fall where the shader paints them), hedged closes round the village and farm, copses, haystacks, a road with telegraph poles, a farm, and the orchards round the village (built in `src/village.js`) about 3,100 yds downrange (the hedges are kept below the layer's eye and no trees stand in the line to the village, so you can see the church from the sights)
- `src/effects.js` — particle smoke/flash, the shrapnel balls in flight, falling cases and clods, exterior ballistics
- `src/audio.js` — Web Audio synthesis, all positional (delay at the speed of sound, air absorption, 3D panning, outdoor echo): reports, mechanism, bursts, shells in flight, wind, larks and the distant front
- `src/wind.js` — the wandering, gusting wind, and the sway of hedges and trees
- `src/optics.js` — the telescope, No. 7 dial sight, open sights and the 18-groove rifled bore, with coated-lens glass
- `src/textures.js` — procedural canvas textures and materials
- `src/brigade.js` — the brigade: battery positions, the sixteen pieces, and the instanced ammunition, spent cases and earthworks round them
- `src/piece.js` — one piece and its detachment's drill (lay, load, fire, eject), the same for every gun
- `src/bake.js` — merging each gun's fixed parts and drawing identical guns as instances
- `src/maps.js` — the two maps: front lines, roads, village, column, hostile battery, second position, hutments and railhead, and, for the downs, the shape of the ground
- `src/units.js` — imperial or metric for everything shown on screen
- `src/ground.js` — the height of the ground anywhere (zero on the open farmland), read back exactly as the 10 m terrain grid is drawn, so shells, balls, men, craters, grass, trees and buildings all sit on it; and the terrain meshes
- `src/positions.js` — the battery positions (shared by the brigade and the levelled gun positions)
- `src/front.js`, `src/targets.js` — the front lines, the shelled belt, the wrecked ground beyond it (`ruinAt`) and the targets downrange
- `src/rear.js` — the British rear: dressing station, ammunition dump, light railway and its yard, wagon lines and reserve camp
- `src/infantry.js` — the company in the open: the figures, who each ball strikes, and H.E. blast
- `src/craters.js` — shell craters: a hole cut in the ground with the stencil buffer, a bowl beneath, a lip and spoil, all instanced
- `src/trenches.js` — the trenches dug into the ground (and the stencil holes they share with the craters), the wire's tangle, the concrete machine-gun post, and the sandbag and spoil textures
- `src/village.js` — the village: houses, barns, garden walls and church, and the shell damage
- `src/tutorial.js` — the tutorial steps both guns share (the detachment, the aiming posts); each step's script uses the helpers in `director()` in `main.js`
- `src/air.js` — the air the shells fly through: density and the charges' temperature against the standard day; the weather's air for a season and time of day
- `src/ammunition.js` — the rounds cut in half on the table, and the ammunition tours (the fuze and its timing; the howitzer's charges)
- `src/night.js` — the night tour: SOS lines, lamps on the aiming posts, the SOS rocket and the answer
- `src/firemission.js` — the fire mission's four steps: the target, the order, ranging by bracket from what the post saw of each round, and fire for effect
- `src/emplacements.js` — the battery positions dug in: emplacements, platforms, recesses, dug-outs, duckboards, wear, empty cases, old shell holes, aiming posts and camouflage nets
- `src/soldier.js` — a gunner: skeleton, body skinned to it, uniform and equipment (straps and pockets laid on the body's surface), face and expressions (blend shapes)
- `lineup.html` — the detachment, officer and telephonist standing in a row, for looking at the uniforms close to (summer or spring kit, front, side or back)
- `src/crew.js` — the gun detachments: two-bone IK for arms and legs, stepping, stooping, looking, and each man's part in the drill; the command posts, the majors at the observation posts, and the colonel at brigade headquarters
- `src/sky.js` — the sun for a date, time and latitude; the light, haze and exposure for each sun height and weather; stars, moon, rain and snow
- `src/ops.js` — the observation posts: where they stand, the posts themselves, command posts, brigade headquarters and telephone lines, and whether the observer can see a point
- `src/barrage.js` — the creeping barrage: lanes, timetable, rate of fire and the lines drawn on the ground
- `src/assault.js` — the British infantry following the barrage, with walking legs
- `src/ballistics.js` — range tables and trajectories for each piece and charge, shared by the gun you drill and the brigade
- `src/main.js` — renderer, post-processing (bloom and a film grade), camera modes, orders, choosing your gun, and UI wiring
- `serve.py` — the no-cache local server


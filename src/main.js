import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

import { buildMaterials } from './textures.js';
import { buildEnvironment, WIND } from './environment.js';
import { buildEffects, Shells } from './effects.js';
import { ballisticsFor, chargeOf, fuzeText } from './ballistics.js';
import { brigadeLayout, buildBrigade, BATTERIES, BATTERY_IDS } from './brigade.js';
import { buildTargets, TARGETS } from './targets.js';
import { buildRear } from './rear.js';
import { buildRoads } from './roads.js';
import { buildForward } from './forward.js';
import { buildTrenchLife } from './trenchlife.js';
import { buildCorn } from './corn.js';
import { buildHeavies, heavySites, TYPES as HTYPES } from './heavies.js';
import { buildVerdun } from './verdun.js';
import { harassSpots } from './harass.js';
import { buildHeavyCrews } from './heavy/crew6.js';
import { heavySteps6 } from './heavy/tutorial6.js';
import { heavySteps60 } from './heavy/tutorial60.js';
import { buildVillage, VILLAGE_C as VILLAGE } from './village.js';
import { buildEmplacements } from './emplacements.js';
import { buildCraters } from './craters.js';
import { soil } from './soil.js';
import { buildTrenchDamage } from './trenchdamage.js';
import { buildDebris } from './debris.js';
import { buildBatteryStores, buildHeavyStores } from './batterystore.js';
import { buildInfantry } from './infantry.js';
import { Wind } from './wind.js';
import { Audio } from './audio.js';
import { MAP, MAPS, MAP_IDS, ENEMY } from './maps.js';
import { H, crest } from './ground.js';
import { units, fmtRange, fmtDist, fmtHeight, fmtSpeed, fmtWind, localize, fmtAngle, PER_M, RANGE } from './units.js';
import { NATION } from './nation.js';
// a battery's name, without the note in brackets ('4e batterie (next groupe)'), and a piece in it as its army named it
const btyName = (b) => BATTERIES[b].name.replace(/ \(.*\)$/, '');
const isHowBty = (b) => /how/.test(BATTERIES[b].type);
const pieceIn = (b, no) => `${NATION.piece(no, isHowBty(b))}, ${btyName(b)}`;
import { sunAt, clockText, compass, WEATHER, WEATHER_IDS } from './sky.js';
import { OPS, buildOPs, sightLine, BRIGADE_HQ } from './ops.js';
import { buildBarrage, LANE_YDS, ROUNDS_PER_MIN } from './barrage.js';
import { buildCrews, roleNames, ROLE_IDS, CP_NAMES } from './crew.js';
import { fireMissionSteps } from './firemission.js';
import { buildAmmoDisplay, ammunitionSteps, buildBurstDemo } from './ammunition.js';
import { nightSteps } from './night.js';
import { buildSupplyRoute, supplySteps } from './supply.js';
import { zBritish, zGerman, zSupport, nearTrench, worksMask, shelledBehind, inRear, EDGE } from './front.js';
import { buildStoves } from './stoves.js';
import { buildOldLine, OLD_NML, OLD_X0, OLD_X1, nearOldLine } from './oldline.js';
import { MINES } from './mines.js';
import { nearRoad } from './roadplan.js';
import { AIR, STD, setAir, weatherAir } from './air.js';
import { buildFirePlan, COLOURS as FP_COLOURS } from './fireplan.js';
import { buildWear } from './wear.js';
import { buildBalloons } from './balloons.js';
import { buildLitter } from './litter.js';
import { lcg } from './util.js';
import { clearance } from './camclear.js';

const $ = (id) => document.getElementById(id);
// Each piece of ordnance supplies its model, ballistics, labels, views and tutorial (src/guns/*.js).
const GUNS = { qf18: () => import('./guns/qf18.js'), how45: () => import('./guns/how45.js'), fr75: () => import('./guns/fr75.js') };

// Fit the page's text and controls to the gun you are drilling.
function setupPage(spec, p) {
  document.title = `The Field Battery · ${spec.docTitle} · ${NATION.id === 'british' ? `${p.battery} Bty No. ${p.no}` : pieceIn(p.battery, p.no)}`;
  document.querySelector('#title .t1').textContent = spec.title[0];
  const sub = NATION.id === 'british' ? `“${'ABCD'[p.no - 1]}” Sub-section, ${BATTERIES[p.battery].name}` : pieceIn(p.battery, p.no);
  document.querySelector('#title .t2').textContent = `${spec.title[1].split(' · ')[0]} · ${sub}, ${NATION.field.arm}`;
  document.querySelectorAll('[data-view]').forEach((b) => {
    if (!b.dataset.name) b.dataset.name = b.innerHTML;
    // (a sight the gun does not have is not offered)
    b.hidden = (spec.hideEyes || []).includes(b.dataset.view) || (['sight', 'scope', 'open'].includes(b.dataset.view) && !spec.eyes[b.dataset.view]);
    b.innerHTML = (spec.viewNames || {})[b.dataset.view] || b.dataset.name;
  });
  $('hint-range').textContent = `(${spec.rangeHint})`;
  $('hint-aos').textContent = `(${spec.aosHint})`;
  $('sl-trav').min = String(-spec.travMax); $('sl-trav').max = String(spec.travMax);
  document.querySelectorAll('[data-pick]').forEach((b) => b.classList.toggle('on', b.dataset.pick === p.id));
  $('pick-note').textContent = spec.name;
}
const loaderFill = $('loader-fill'), loaderMsg = $('loader-msg');
const step = async (pct, msg) => {
  loaderFill.style.width = pct + '%';
  loaderMsg.textContent = msg;
  await new Promise((r) => setTimeout(r, 16));
};

// ---------------- simulation-time scheduler (so slow motion slows everything) ----------------
const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
};
class Sched {
  constructor() { this.t = 0; this.waits = []; this.tweens = []; }
  wait(s) { return new Promise((r) => this.waits.push({ t: this.t + s, r })); }
  tween(d, fn, e = ease.inOut) { return new Promise((r) => this.tweens.push({ t0: this.t, d, fn, e, r })); }
  update(dt) {
    this.t += dt;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      const k = Math.min(1, (this.t - tw.t0) / tw.d);
      tw.fn(tw.e(k), k);
      if (k >= 1) { this.tweens.splice(i, 1); tw.r(); }
    }
    for (let i = this.waits.length - 1; i >= 0; i--) {
      if (this.t >= this.waits[i].t) { this.waits[i].r(); this.waits.splice(i, 1); }
    }
  }
}

// Screen labels. Like three's CSS2DRenderer, but it only visits the labels themselves (not the whole
// scene every frame), hides a label whose part is hidden, and only touches the DOM when something changed.
class LabelLayer {
  constructor(parent) {
    this.dom = document.createElement('div');
    Object.assign(this.dom.style, { position: 'absolute', top: '0', left: '0', width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden' });
    parent.appendChild(this.dom);
    this.list = new Set();
    this.vp = new THREE.Matrix4(); this.v = new THREE.Vector3();
    this.w = 1; this.h = 1;
  }
  add(o) { this.list.add(o); o.userData.shown = null; return o; }
  remove(o) { this.list.delete(o); if (o.parent) o.parent.remove(o); o.element.remove(); }
  setSize(w, h) { this.w = w; this.h = h; }
  render(camera) {
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const order = [];
    for (const o of this.list) {
      let vis = o.visible && !!o.parent;
      if (vis) for (let p = o.parent; p; p = p.parent) if (!p.visible) { vis = false; break; }
      if (vis) { this.v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(this.vp); vis = this.v.z >= -1 && this.v.z <= 1; }
      const el = o.element;
      if (vis !== o.userData.shown) { el.style.display = vis ? '' : 'none'; o.userData.shown = vis; }
      if (!vis) continue;
      if (el.parentNode !== this.dom) this.dom.appendChild(el);
      const x = Math.round((this.v.x * 0.5 + 0.5) * this.w * 2) / 2, y = Math.round((-this.v.y * 0.5 + 0.5) * this.h * 2) / 2;
      const tx = `translate(-50%,-50%) translate(${x}px,${y}px)`;
      if (tx !== o.userData.tx) { el.style.transform = tx; o.userData.tx = tx; }
      order.push(o);
    }
    if (order.length > 1) {
      const cp = camera.position;
      for (const o of order) o.userData.d = cp.distanceToSquared(this.v.setFromMatrixPosition(o.matrixWorld));
      order.sort((a, b) => b.userData.d - a.userData.d);
      order.forEach((o, i) => { if (o.userData.z !== i) { o.element.style.zIndex = String(i); o.userData.z = i; } });
    }
    this.declutter(order);
  }
  // Labels never pile up: those nearest the middle of the screen (what you are looking at) are placed
  // first, and any that would overlap one already placed are left out until you turn towards them. Only
  // the few nearest the middle show their second line. Labels on the men move a little all the time (they
  // breathe, turn their heads), so each decision is held: a label that is showing keeps its place against
  // a small overlap and a small change in rank, a hidden one needs a clear margin to come back, and none
  // changes again for a moment after it has changed. Otherwise two labels that just touch would flicker.
  declutter(order) {
    this.frame = (this.frame || 0) + 1;
    const f = this.frame, HOLD = 24;
    // (a label faded right out, as your gun's are when you are far from it, takes no room)
    const cand = order.filter((o) => o.element.classList.contains('plabel') && o.element.style.opacity !== '0');
    const cx = this.w / 2, cy = this.h / 2;
    for (const o of cand) {
      const u = o.userData, m = /translate\(([-\d.]+)px,([-\d.]+)px\)/.exec(u.tx || '');
      u.sx = m ? +m[1] : 0; u.sy = m ? +m[2] : 0;
      u.prio = Math.hypot(u.sx - cx, (u.sy - cy) * 1.4) * (o.element.classList.contains('crew') ? 0.6 : 1);   // the men first
      if (u.placedAt !== undefined && !u.hid) u.prio = u.prio * 0.8 - 30;   // what is showing stays ahead
    }
    cand.sort((a, b) => a.userData.prio - b.userData.prio);
    const placed = [];
    cand.forEach((o, i) => {
      const el = o.element, u = o.userData;
      const held = u.changedAt !== undefined && f - u.changedAt < HOLD;
      let brief = i >= 4;
      if (held && u.brief !== undefined) brief = u.brief;
      if (brief !== u.brief) { el.classList.toggle('brief', brief); u.brief = brief; u.size = null; u.changedAt = f; }
      if (!u.size || f % 20 === 0) u.size = [el.offsetWidth, el.offsetHeight];
      // showing: may overlap by a few pixels before it gives way; hidden: needs a few pixels clear
      const pad = u.hid ? 6 : -4;
      const [w, h] = u.size, x0 = u.sx - w / 2 - pad, y0 = u.sy - h / 2 - pad, x1 = u.sx + w / 2 + pad, y1 = u.sy + h / 2 + pad;
      let hid = placed.some((r) => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]);
      if (held && u.hid !== undefined) hid = u.hid;
      if (hid !== u.hid) { u.changedAt = f; u.hid = hid; }
      u.placedAt = f;
      const vis = hid ? 'hidden' : '';
      if (el.style.visibility !== vis) el.style.visibility = vis;
      if (!hid) placed.push([u.sx - w / 2 - 3, u.sy - h / 2 - 3, u.sx + w / 2 + 3, u.sy + h / 2 + 3]);
    });
  }
}

// the map picker: choosing another map reloads the page on it, keeping your gun
{
  const sel = $('sel-map');
  for (const id of MAP_IDS) { const o = document.createElement('option'); o.value = id; o.textContent = MAPS[id].name; sel.append(o); }
  sel.value = MAP.id;
  $('map-sub').textContent = MAP.sub;
  document.querySelector('.loader-sub').textContent = `${NATION.tagline} · ${MAP.name}`;
  // the page's words for the army on this map: the start, the battery picker, the barrage, the readouts
  const fr = NATION.id === 'french', q$ = (s) => document.querySelector(s);
  if (fr) {
    q$('[data-start="ammo"]').hidden = true;   // (no ammunition tour until the 75's own is written)
    q$('[data-start="lay"] b').textContent = 'The 75 and how it is laid';
    q$('[data-start="lay"] small').textContent = 'At one 75: its long recoil, the spades, the sights and the range drum, the breech and the fuze setter, step by step.';
    q$('[data-start="barrage"] small').textContent = 'Three batteries of 75s lay a curtain of shrapnel and lift it forward, a hundred metres at a time, ahead of the infantry.';
    $('ammo-gas').title = 'Obus spécial n° 5: phosgene with tin tetrachloride (collongite), fired by the 75s from February 1916; a small burster, percussion fuze';
  }
  for (const b of ['A', 'B', 'C', 'D']) {
    const B = BATTERIES[b], e = q$(`[data-pickbty="${b}"]`);
    e.innerHTML = `<b>${B.mark}</b><small>${B.short}</small>`;
    e.title = `${btyName(b)}, ${NATION.field.arm}: ${B.sub}`;
    document.querySelectorAll(`[data-pick^="${b}"]`).forEach((g) => { g.title = pieceIn(b, +g.dataset.pick[1]); });
  }
  for (const T of Object.values(HTYPES)) {
    document.querySelectorAll(`[data-pick^="${T.prefix}"]`).forEach((g) => { g.title = `${NATION.piece(+g.dataset.pick[1], T.piece === 'howitzer')}, the ${T.unitLc}`; });
  }
  q$('#barrage-sec h3 small').textContent = ['A', 'B', 'C'].map((b) => BATTERIES[b].mark).join(', ').replace(/, (\S+)$/, ' and $1') + (fr ? ' batteries' : ' Batteries');
  q$('#barrage-sec .scope-note').innerHTML = `At zero the ${fr ? '75s' : '18-pounders'}' shrapnel comes down on the enemy's front trench, then lifts and creeps forward to a timetable. The infantry follow close behind it, and are into each trench before the defenders are up out of their dug-outs. Each gun fires on its own lane. (Or choose <b>The attack</b> above: the barrage, with the howitzers and heavies on their own tasks.)`;
  document.querySelectorAll('[data-lift]').forEach((b) => { b.textContent = `${b.dataset.lift} ${RANGE.abbr}`; });
  $('k-qe').textContent = NATION.qe[0]; $('k-qe-tip').title = NATION.qe[1]; $('btn-correct').textContent = NATION.corr;
  $('units-imperial').title = NATION.imperialTip;
  sel.addEventListener('change', () => {
    const url = new URL(location.href);
    if (sel.value === 'plain') url.searchParams.delete('map'); else url.searchParams.set('map', sel.value);
    location.href = url.toString();
  });
}

async function main() {
  // every piece in the brigade is needed, since you can drill any gun in it (and the 18-pr's drag sets the shells')
  const specs = {};
  for (const t of new Set(['qf18', 'how45', ...Object.values(BATTERIES).map((b) => b.type)])) specs[t] = (await GUNS[t]()).default;
  const layout = brigadeLayout();
  const q = new URLSearchParams(location.search).get('gun') || '';
  const startId = /^[A-D][1-4]$/i.test(q) ? q.toUpperCase() : q === 'how45' ? 'D1' : 'A1';
  const startHeavy = /^[SHLR][1-4]$/i.test(q) ? q.toUpperCase() : null;
  // ---------------- renderer ----------------
  const app = $('app');
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;       // redrawn only when something near the focus moves
  // AgX: bright skies, flashes and fire roll off to white without the hues skewing (the filmic curve
  // turned orange flashes yellow and blue sky cyan); it is flatter, so the grade below puts back contrast
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 0.58;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;   // used by the cutaway section through the barrel and breech
  renderer.info.autoReset = false;        // counted over the whole frame (all passes) for the P readout
  app.appendChild(renderer.domElement);

  const labels = new LabelLayer(app);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 40000);
  camera.position.set(-4.9, 1.85, -2.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.1, 0.8, 0.45);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 0.6;
  controls.maxDistance = 2000;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotateSpeed = 0.35;

  await step(10, 'Mixing the service colour…');
  const { m, tex } = buildMaterials();

  await step(30, 'Sowing the field…');
  // lines of sight from each battery to each target, kept clear of trees so you can watch the fall of shot
  const corridors = [];
  // on a hilly map your gun's "Downrange" view is from the post on the crest in front of it
  const OP = MAP.op ? (() => { const c = crest(MAP.op.x, -250, -1000); return new THREE.Vector3(MAP.op.x, c.h, c.z); })() : null;
  for (const c of [...Object.values(layout.centres), ...OPS.map((o) => o.pos)]) for (const t of TARGETS) {
    if (t.mine) continue;
    const d = Math.hypot(t.x - c.x, t.z - c.z), k = Math.max(0, (d - 110) / d);
    corridors.push({ ax: c.x, az: c.z, bx: c.x + (t.x - c.x) * k, bz: c.z + (t.z - c.z) * k });
  }
  const env = buildEnvironment(renderer, scene, tex, {
    sites: [...layout.sites, ...heavySites()], corridors, detail: TARGETS.filter((t) => !t.mine).map((t) => ({ x: t.x, z: t.z, r: 450 })),
  });
  const targetWorks = buildTargets(scene);   // (its wire is built near the camera as it comes: src/wire.js)
  const trenchLife = buildTrenchLife(scene, targetWorks.trenchLines);   // what is in each trench, near the camera (src/trenchlife.js)
  const trenchDamage = buildTrenchDamage(scene, targetWorks.trenches);   // H.E. knocking the trenches about (src/trenchdamage.js)
  const corn = buildCorn(scene, env.fields, env);   // the standing corn round the camera, on the summer map (src/corn.js)
  const rear = buildRear(scene);
  const roads = buildRoads(scene, { groundMat: env.ground.material });   // the roads behind the line, and the old one across it (src/roads.js)
  buildOldLine(scene, { groundMat: env.ground.material });   // old lines of trenches far behind the guns (src/oldline.js)
  const forward = buildForward(scene, { groundMat: env.ground.material });   // between the guns and the front line: trench boards, headquarters, dumps, old trenches (src/forward.js)
  const village = buildVillage(scene);   // the village behind the enemy's line, shelled and billeted (src/village.js)
  const verdun = buildVerdun(scene);   // the Meuse, the forts and the town, on the Verdun map (src/verdun.js)
  // smoke from the dug-outs' stoves and the trenches' braziers at dawn and dusk, from the cookhouses in the
  // camps behind, and from the stovepipes of the enemy's billets in the village (src/stoves.js; the
  // cookhouses' places ASSUMED)
  const stoves = buildStoves(scene, [
    ...roads.stoves, ...(forward.userData.stoves || []), ...village.stoves,
    ...['camp', 'wagons', 'camels'].filter((k) => MAP.rear && MAP.rear[k]).flatMap((k, i) => [0, 1].map((n) => {
      const s = MAP.rear[k], x = s.x + (n ? 40 : -30) + i * 7, z = s.z + (n ? 25 : -20);
      return { x, y: H(x, z) + 3, z, k: 1 };
    })),
  ]);
  const supplyRoute = buildSupplyRoute(scene);   // the way a shell comes up to the guns, for the supply tour (src/supply.js)
  const heavies = buildHeavies(scene, m, TARGETS);   // the corps heavy artillery behind the brigade (src/heavies.js)
  buildHeavyStores(scene, heavies, m);   // and their ammunition, by their wagons' tracks (src/batterystore.js)
  const emp = buildEmplacements(scene);
  buildBatteryStores(scene, layout);   // each battery's ammunition, by the wagons' track (src/batterystore.js)
  buildOPs(scene);
  soil.rain = () => env.sky.W.wet || 0;   // (rain makes the ground wet: src/soil.js)
  const craters = buildCraters(scene, env.ground);
  craters.trenchAt = trenchDamage.near;
  // (a shell bursting on or beside a trench blows its own hole in it: the earthworks, the insides, what lies in
  // them and the debris of bays blown in before and since are cut away inside the crater; src/trenchdamage.js
  // does the rest)
  for (const m of targetWorks.trenches.children) if (m.material.isMeshStandardMaterial) { craters.cutMaterial(m.material); m.customDepthMaterial = craters.cutDepth; }
  for (const mat of [...trenchLife.materials, trenchDamage.material]) craters.cutMaterial(mat);
  trenchLife.depth = trenchDamage.mesh.customDepthMaterial = craters.cutDepth;
  emp.seedCraters(craters);   // the enemy's counter-battery fire, from before you arrived
  for (const c of village.craterSpots) craters.add(new THREE.Vector3(c.x, H(c.x, c.z), c.z), { r: c.r, d: c.r * 0.45 }, { old: true, age: c.age });   // (the village's gardens and yards)
  for (const c of roads.craterSpots) craters.add(new THREE.Vector3(c.x, H(c.x, c.z), c.z), { r: c.r, d: c.r * 0.45 }, { old: true, age: c.age });   // (round the shelled crossroads)
  for (const c of harassSpots(700)) craters.add(new THREE.Vector3(c.x, H(c.x, c.z), c.z), { r: c.r, d: c.r * 0.4 }, { old: true, age: c.age });   // (the map shelled all over: src/harass.js)
  for (const c of targetWorks.lineHoles) craters.add(new THREE.Vector3(c.x, H(c.x, c.z), c.z), { r: c.r, d: c.r * 0.5 }, { old: true, age: c.age });   // (the front held from shell holes: src/targets.js)
  for (const c of verdun.craterSpots) craters.add(new THREE.Vector3(c.x, H(c.x, c.z), c.z), { r: c.r, d: c.r * 0.45 }, { old: true, age: c.age, water: c.age > 0.5 && c.r > 3 });   // (the forts, src/verdun.js)
  // The old craters of the shelled ground, months of it: thickest in no man's land, many over both
  // sides' trench lines, of every size from the field guns' to the heavies' (with water standing in
  // some). Kept off the trench lines themselves and the brigade's targets, so both still show.
  {
    const rand = lcg(1916);
    const mx = layout.mid.x;
    // Sizes run from the field guns' to the heavies' with every size between (charges, fuzes and ground all
    // differ), most of them small; shells fall where others fell, so many lie in clusters, their lips
    // running into one another; and they are of every age, from last night's to months old and grown over.
    const recent = [];
    for (let tries = 0, placed = 0; tries < 12000 && placed < 680; tries++) {
      let x, z;
      if (recent.length && rand() < 0.35) {
        const o = recent[Math.floor(rand() * recent.length)], a = rand() * Math.PI * 2, d = o.r * (1.3 + rand() * 1.2);
        x = o.x + Math.cos(a) * d; z = o.z + Math.sin(a) * d;
      } else {
        x = mx + (rand() - 0.5) * 3800; const zb = zBritish(x), zg = zGerman(x), u = rand();
        // (where the map is shelled all over, the holes thin out beyond the lines raggedly, reaching further
        // back where the belt does, EDGE, and not stopping at a line)
        const far = () => MAP.harassed ? Math.min(900, 260 * Math.max(0.25, 1 + EDGE(x, zg - 300) / 220) * -Math.log(1 - rand() * 0.98)) : rand() * 330;
        const near = () => MAP.harassed ? Math.min(650, 190 * Math.max(0.25, 1 - EDGE(x, zb + 200) / 220) * -Math.log(1 - rand() * 0.98)) : rand() * 260;
        z = u < 0.6 ? zg + (zb - zg) * rand() : u < 0.85 ? zg - far() : zb + near();
      }
      if (nearTrench(x, z, 6) || TARGETS.some((t) => Math.hypot(t.x - x, t.z - z) < 14)) continue;
      if (rand() > worksMask(x, z)) continue;   // (on an open front, only round the works)
      const r = 1.2 * Math.exp(Math.pow(rand(), 2.2) * Math.log(4.6)), age = Math.pow(rand(), 0.7);
      craters.add(new THREE.Vector3(x, H(x, z), z), { r, d: r * (0.42 + 0.1 * rand()) }, { old: true, age, water: rand() < 0.15 + 0.25 * age });
      recent.push({ x, z, r }); if (recent.length > 40) recent.shift();
      placed++;
    }
  }

  // Behind our line: the enemy's shelling of the ground between the front line and the guns, thickest by the
  // line and thinning out towards the guns (src/front.js, shelledBehind), in clusters where shells fell
  // together; off the trenches, the roads (their holes are src/roads.js's) and the battery positions.
  {
    const rand = lcg(1918);
    const mx = layout.mid.x, recent = [];
    for (let tries = 0, placed = 0; tries < 24000 && placed < 1150; tries++) {
      let x, z;
      if (recent.length && rand() < 0.3) {
        const o = recent[Math.floor(rand() * recent.length)], a = rand() * Math.PI * 2, d = o.r * (1.4 + rand() * 1.4);
        x = o.x + Math.cos(a) * d; z = o.z + Math.sin(a) * d;
      } else { x = mx + (rand() - 0.5) * 5600; z = zBritish(x) + 30 + Math.pow(rand(), 1.3) * 1050; }
      if (rand() > shelledBehind(x, z)) continue;
      if (nearTrench(x, z, 6) || nearRoad(x, z) < 1 || layout.sites.some((s) => Math.hypot(s.x - x, s.z - z) < s.r)) continue;
      const r = 1.1 * Math.exp(Math.pow(rand(), 2.4) * Math.log(4.2)), age = Math.pow(rand(), 0.6);
      craters.add(new THREE.Vector3(x, H(x, z), z), { r, d: r * (0.4 + 0.1 * rand()) }, { old: true, age, water: rand() < 0.08 + 0.2 * age });
      recent.push({ x, z, r }); if (recent.length > 30) recent.shift();
      placed++;
    }
  }

  // The old no man's land of 1915 behind the guns, on the downs (src/oldline.js): the shell holes of the French
  // offensive's bombardment and of the months of trench war before it, two years grown over, softened to green
  // hollows, thickest by the old lines. Off the roads, the rear's sites and the batteries. How many: ASSUMED.
  if (OLD_NML) {
    const rand = lcg(1915);
    const sites = [...layout.sites, ...heavySites()], recent = [];
    for (let tries = 0, placed = 0; tries < 20000 && placed < 850; tries++) {
      let x, z;
      if (recent.length && rand() < 0.4) {   // (shells fall where others fell: in clusters, their lips running together)
        const o = recent[Math.floor(rand() * recent.length)], ang = rand() * Math.PI * 2, d = o.r * (1.4 + rand() * 1.4);
        x = o.x + Math.cos(ang) * d; z = o.z + Math.sin(ang) * d;
      } else {
        x = OLD_X0 + 40 + rand() * (OLD_X1 - OLD_X0 - 80);
        const a = OLD_NML.near(x), b = OLD_NML.far(x), u = rand();
        z = u < 0.75 ? a + (b - a) * (0.08 + 0.84 * rand()) : u < 0.88 ? a - 10 - rand() * 60 : b + 10 + rand() * 60;
      }
      if (nearOldLine(x, z) < 5 || nearRoad(x, z) < 3 || inRear(x, z) || sites.some((st) => Math.hypot(st.x - x, st.z - z) < (st.r || 40) + 10)) continue;
      if (MINES.some((m) => Math.hypot(m.x - x, m.z - z) < m.r * 1.9)) continue;
      const r = 1.3 * Math.exp(Math.pow(rand(), 2) * Math.log(4.5));
      craters.add(new THREE.Vector3(x, H(x, z), z), { r, d: r * (0.3 + 0.08 * rand()) }, { old: true, age: 0.9 + 0.1 * rand(), water: rand() < 0.06, turf: true });
      recent.push({ x, z, r }); if (recent.length > 30) recent.shift();
      placed++;
    }
  }
  // Palestine: the scrapes of an attack in April, stopped short of the redoubts (src/maps.js): each a man's
  // scrape, about 6 ft by 2, half filled since with blown dust, lying front to back as the man lay, in a ragged line by sections,
  // with gaps; weathered to the colour of the dust. Sizes and spacing ASSUMED.
  if (MAP.scrapes) {
    const rand = lcg(1917);
    const { x0, x1, short } = MAP.scrapes;
    for (let x = x0; x < x1; x += 3.5 + rand() * 4) {
      if (rand() < 0.12) { x += 15 + rand() * 25; continue; }   // (a gap between sections)
      const z = zGerman(x) + short + 18 * Math.sin(x / 90) + 7 * Math.sin(x / 23 + 1) + (rand() - 0.5) * 12;
      if (nearTrench(x, z, 4)) continue;
      craters.add(new THREE.Vector3(x, H(x, z), z), { r: 0.42, d: 0.12 + 0.06 * rand() }, { old: true, age: 0.85 + 0.15 * rand(), stretch: 2.0 + rand() * 0.4, yaw: Math.PI / 2 + (rand() - 0.5) * 0.5 });   // (long front to back, as a man lay)
    }
  }
  // the mine craters (src/mines.js): a second, small set of craters, their lips of white chalk
  const mineCraters = MINES.length ? buildCraters(scene, env.ground, { chalk: true, cap: MINES.length }) : null;
  for (const mc of MINES) mineCraters.add(new THREE.Vector3(mc.x, H(mc.x, mc.z), mc.z), { r: mc.r, d: mc.d }, { old: true, age: mc.age, water: mc.water, turf: mc.turf });

  // the litter of the shelled ground, close round the camera (src/debris.js)
  const debris = buildDebris(scene, { holes: () => (mineCraters ? [...craters.holes, ...mineCraters.holes] : craters.holes) });

  const audio = new Audio();
  const fx = buildEffects(scene, tex, scene.fog, audio);
  env.particleMats.push(fx.smoke.mat, fx.fire.mat);
  // the company in the open: every shrapnel ball is flown through it
  const infantry = buildInfantry(scene);
  fx.targets = infantry;
  await step(45, 'Calibrating the range tables…');
  Object.values(specs).forEach(ballisticsFor);   // calibrates the drag for each charge
  const shells = new Shells(scene, specs.qf18.charges[0].k);
  // The weather, in the background. The wind (src/wind.js) wanders gently round a westerly, the prevailing
  // wind on the Western Front, and gusts. The shells fly through it as it is; the guns are laid from the
  // last weather report, which comes every few minutes, so the allowance is always a little out of date.
  // Each gun's own muzzle velocity (from calibration) is allowed for too.
  const wind = new Wind({ mph: 11, from: 250 });
  const cond = { wind: shells.wind, reported: wind.aloft.clone(), correct: true, reportT: 0, airReported: { rho: 1, mvF: 1 } };
  shells.wind.copy(wind.aloft);
  WIND.copy(wind.surface);

  // ---------------- post-processing ----------------
  // (with its depth kept as a texture, for the heat shimmer in the output pass)
  const depthTex = new THREE.DepthTexture(window.innerWidth, window.innerHeight, THREE.UnsignedInt248Type);
  depthTex.format = THREE.DepthStencilFormat;
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true, depthTexture: depthTex });   // stencil: the holes of shell craters
  const composer = new EffectComposer(renderer, rt);
  // only the scene itself needs multisampling; the full-screen passes after it don't
  composer.renderTarget2.dispose();
  composer.renderTarget2 = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType });
  // The scene is drawn into the read buffer, the bloom is added onto it in place and the output pass
  // draws to the screen: no pass swaps buffers, so the multisampled target is always the one drawn into.
  composer.readBuffer = composer.renderTarget1; composer.writeBuffer = composer.renderTarget2;
  composer.setPixelRatio(pixelRatio);
  composer.addPass(new RenderPass(scene, camera));
  // Over-range and invalid HDR values (the sun disc can overflow half floats) are clamped where they are
  // read, in the bloom's bright-pass and in the output pass, rather than in a full-screen pass of their own.
  const SAFE = (v) => `if (${v}.r != ${v}.r || ${v}.g != ${v}.g || ${v}.b != ${v}.b) ${v} = vec4(0.0, 0.0, 0.0, 1.0); ${v}.rgb = clamp(${v}.rgb, 0.0, 40.0);`;
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.45, 9.0);
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader
    .replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); ' + SAFE('texel'));
  bloom.materialHighPassFilter.needsUpdate = true;
  composer.addPass(bloom);
  // Tone mapping and sRGB output, then the final grade (soft S-curve, warm highlights / cool shadows,
  // slight desaturation, vignette, grain), in one full-screen pass rather than two.
  const _v2 = new THREE.Vector2();
  const output = new OutputPass();
  output.uniforms.uTime = { value: 0 }; output.uniforms.uAspect = { value: 1 };
  output.uniforms.tDepth = { value: depthTex }; output.uniforms.uHaze = { value: 0 }; output.uniforms.uZoom = { value: 1 };
  output.uniforms.uNear = { value: 0.05 }; output.uniforms.uFar = { value: 40000 };
  output.uniforms.uProj = { value: new THREE.Vector2(1, 1) }; output.uniforms.uAO = { value: 1 }; output.uniforms.uTexel = { value: new THREE.Vector2(1 / 1024, 1 / 1024) };
  {
    let fs = output.material.fragmentShader;
    fs = fs.replace(/void\s+main\s*\(\s*\)\s*\{/, `uniform float uTime; uniform float uAspect;
      uniform sampler2D tDepth; uniform float uHaze; uniform float uZoom; uniform float uNear; uniform float uFar;
      uniform vec2 uProj; uniform float uAO; uniform vec2 uTexel;
      // the point seen at uv, in the camera's frame (metres), from the depth
      vec3 viewAt(vec2 uv) {
        float dd = texture2D(tDepth, uv).x;
        float z = (uNear * uFar) / (uFar - dd * (uFar - uNear));
        return vec3((uv * 2.0 - 1.0) * z / uProj, -z);
      }
      float rnd(vec2 co){ return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
      float hnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(rnd(i), rnd(i + vec2(1.0, 0.0)), f.x), mix(rnd(i + vec2(0.0, 1.0)), rnd(i + 1.0), f.x), f.y); }
      void main() {`);
    // The heat shimmer: the image of anything far off wavers, the air over the hot ground bending the light
    // this way and that, in small cells rising and boiling. Nothing near is touched (from the depth); the
    // wobble is a fixed angle, so through field glasses, which magnify it, a distant burst dances.
    fs = fs.replace('gl_FragColor = texture2D( tDiffuse, vUv );', `vec2 suv = vUv;
      if (uHaze > 0.002) {
        float dd = texture2D(tDepth, vUv).x;
        float dist = (uNear * uFar) / (uFar - dd * (uFar - uNear));
        float m = smoothstep(200.0, 1400.0, dist) * (dd > 0.99999 ? 0.45 : 1.0);
        vec2 a = (vUv - 0.5) * vec2(uAspect, 1.0) / uZoom;
        vec2 g = a * vec2(380.0, 820.0) + vec2(0.0, -uTime * 5.0);
        float n1 = hnoise(g) - 0.5, n2 = hnoise(g * 1.9 + vec2(17.0 + uTime * 1.7, 3.0)) - 0.5;
        suv += vec2(n1 * 0.4 + n2 * 0.3, n1 + n2 * 0.6) * 0.0008 * uHaze * m * uZoom * vec2(1.0 / uAspect, 1.0);
      }
      gl_FragColor = texture2D( tDiffuse, suv );
      // Ambient occlusion: how much of the open sky each point sees, from the depth of its neighbours on
      // the screen. Where surfaces meet (a wheel on the ground, a man's boots, the foot of a parapet, the
      // corners of a trench, under eaves) less light reaches, and the shading there settles things onto the
      // ground. Eight samples in a disc that scales with distance (a few tens of centimetres close to, a few
      // metres far off), turned a different way at each pixel; faded out far away, where the depth is coarse.
      if (uAO > 0.5) {
        float d0 = texture2D(tDepth, vUv).x;
        vec3 p = viewAt(vUv);
        // (none right up close, where on a face it is only noise, nor far off: no samples taken there)
        if (d0 < 0.99999 && -p.z > 1.5 && -p.z < 700.0) {
          // (the surface's facing from the two neighbouring pixels, whichever side is nearer, so edges stay clean)
          vec3 px1 = viewAt(vUv + vec2(uTexel.x, 0.0)) - p, px0 = p - viewAt(vUv - vec2(uTexel.x, 0.0));
          vec3 py1 = viewAt(vUv + vec2(0.0, uTexel.y)) - p, py0 = p - viewAt(vUv - vec2(0.0, uTexel.y));
          vec3 n = normalize(cross(abs(px1.z) < abs(px0.z) ? px1 : px0, abs(py1.z) < abs(py0.z) ? py1 : py0));
          float R = clamp(-p.z * 0.04, 0.22, 4.0);
          vec2 rUv = R * uProj / -p.z * 0.5;
          // (the disc turned by a fixed 4 × 4 pattern, not at random: an even, fine texture rather than grain)
          vec2 fc = floor(mod(gl_FragCoord.xy, 4.0));
          float spin = (mod(fc.x * 4.0 + fc.y * 7.0, 16.0) / 16.0) * 6.2832, sum = 0.0;
          for (int i = 0; i < 8; i++) {
            float fi = float(i), ang = fi * 2.39996 + spin, rr = (fi + 0.5) / 8.0;
            vec3 v = viewAt(vUv + vec2(cos(ang), sin(ang)) * rr * rUv) - p;
            float vv = dot(v, v);
            sum += max(0.0, dot(v, n) - 0.015 - 0.006 * -p.z) / (vv + 0.05 * R * R) * R * (1.0 - smoothstep(R * R, 4.0 * R * R, vv));
          }
          float ao = pow(clamp(1.0 - 2.0 * sum / 8.0, 0.0, 1.0), 1.2);
          ao = mix(1.0, ao, 0.9 * smoothstep(1.5, 3.5, -p.z) * (1.0 - smoothstep(250.0, 700.0, -p.z)));
          gl_FragColor.rgb *= ao;
        }
      }
      ` + SAFE('gl_FragColor'));
    const k = fs.lastIndexOf('}');
    fs = fs.slice(0, k) + `
      vec3 col = gl_FragColor.rgb;
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.3);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = max(vec3(0.0), mix(vec3(l), col, 1.22));   // (AgX leaves colour muted: some of it back)
      col *= mix(vec3(0.97, 1.0, 1.04), vec3(1.035, 1.0, 0.95), smoothstep(0.15, 0.85, l));
      col = mix(vec3(l), col, 0.97);
      vec2 d = vUv - 0.5; d.x *= uAspect;
      col *= 1.0 - 0.26 * smoothstep(0.42, 1.0, length(d));
      col += (rnd(vUv * 731.0 + fract(uTime * 7.31) * 113.0) - 0.5) * 0.022;
      gl_FragColor = vec4(col, 1.0);
    ` + fs.slice(k);
    output.material.fragmentShader = fs;
    output.material.needsUpdate = true;
  }
  output.needsSwap = false;
  composer.addPass(output);

  // ---------------- state ----------------
  const sched = new Sched();
  // the fire mission (src/firemission.js): running or not, the observation post it is run from, and
  // the target the major has found, which his glasses stay on
  const mission = { on: false, op: null, look: null };
  const state = {
    timeScale: 1, camMode: 'orbit', shellCam: false, followed: null, lastBurst: null,
    blast: null, labels: false, rounds: 0,
    followZoom: 1, followZoomCur: 1,   // shell camera distance, as a multiple of the close-up distance
    glass: { yaw: 0, pitch: 0, fov: 6.5, naked: false },   // field glasses: look offsets, field of view; or the naked eye
    mapLabels: (() => { try { return localStorage.getItem('qf.mapLabels') !== 'off'; } catch (e) { return true; } })(),
    war: (() => { try { return localStorage.getItem('qf.war') !== 'off'; } catch (e) { return true; } })(),   // the war along the rest of the front
    flares: (() => { try { return localStorage.getItem('qf.flares') === 'on'; } catch (e) { return false; } })(),   // flares over the lines at night (off unless chosen)
    // who's who: the labels over the men (gun detachments, command posts, observation posts, brigade H.Q.)
    people: (() => { try { return localStorage.getItem('qf.people') === 'on'; } catch (e) { return false; } })(),
    slow: false, ff: 1,                       // slow motion; fast forward (the barrage's timetable)
    tod: 7.5, todRate: 0, weather: MAP.weather || 'fair',    // the clock (hours), how fast it runs, and the weather
    op: null,                                 // the observation post you are looking from
    crews: (() => { try { return localStorage.getItem('qf.crews') !== 'off'; } catch (e) { return true; } })(),
    speech: (() => { try { return localStorage.getItem('qf.speech') !== 'off'; } catch (e) { return true; } })(),
    interval: 5,   // seconds between guns in battery fire
  };
  const setTimeScale = () => { state.timeScale = (state.slow ? 0.2 : 1) * state.ff; };
  let barrage = null;
  let fplan = null;   // the fire plan: every battery's target and rate of fire (src/fireplan.js)
  let clockT = 0;

  // ---------------- the brigade ----------------
  await step(55, 'Bringing up the brigade…');
  let P = null, gun = null, spec = null;      // the piece you are drilling, its model and its spec
  let HV = null;                              // or the siege howitzer you are with (src/heavies.js), if you chose one
  const heavyLabels = [];                     // (its part labels)
  let shake = () => {};
  const camDist = (p) => camera.position.distanceTo(p);
  let captionTimer = 0;
  const caption = (text, secs = 2.2) => {
    const el = $('caption');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => el.classList.remove('show'), secs * 1000);
  };
  let wear = null;   // the blast marks and footpaths (src/wear.js), once the guns stand
  const brigade = buildBrigade({
    scene, m, tex, specs, layout, sched, ease, fx, shells, audio, camera, fuzeText, craters, cond,
    hooks: {
      caption: (p, text, secs) => { if (p === P) caption(text, secs); },
      onShell: (s, p) => {
        if (!state.shellCam) return;
        if (state.awaitOwn && p === P) { state.awaitOwn = false; state.followPending = false; state.lastBurst = null; followShell(s); }
        else if (state.followPending && !state.awaitOwn) { state.followPending = false; state.lastBurst = null; followShell(s); }
        // in the barrage the guns fire by themselves: ride with the next shell from your gun (or, if your gun
        // isn't in it, from any of them) once the last one has burst
        else if (barrage.has(p.battery) && state.camMode !== 'shell' && !EYES[state.camMode] && (p === P || !barrage.has(P.battery))) { state.lastBurst = null; followShell(s); }
      },
      onBurst: (bp, s) => {
        if (s === state.followed) state.lastBurst = bp;
        // the infantry: H.E. bursting among them (shrapnel balls are flown through them in effects.js)
        if (s.nature === 'he') infantry.blast(bp, s.piece ? s.piece.spec.heBurst || 1 : 1);
        observe(bp, s);
        if (fplan && s.piece) fplan.burst(bp, s.nature, s.piece.battery);
        if (s.nature === 'he' && bp.y - H(bp.x, bp.z) < 2 && Math.hypot(bp.x - VILLAGE.x, bp.z - VILLAGE.y) < 320) village.hit(bp.x, bp.z, s.piece && s.piece.type === 'how45' ? 0.55 : 0.3);
        if (s.nature === 'he' && bp.y - H(bp.x, bp.z) < 2 && trenchDamage(bp, s.piece ? s.piece.spec.heBurst || 1 : 1, craters.last)) craters.changed = true;
      },
      onFire: (p, pos) => {
        if (nightDemo.armed && nightDemo.first === null) nightDemo.first = sched.t;
        crew.fired(p);
        if (wear) wear.fired(p.id);
        if (fplan) fplan.fired(p.battery);
        state.rounds++; $('v-rounds').textContent = state.rounds;
        state.blast = { pos: pos.clone(), time: clockT };
        { const dd = camDist(pos); shake(Math.min(1.2, 9 / (dd + 2)) * (p.type === 'how45' ? 1.05 : 1)); feel(p.type === 'how45' ? 1.06 : 1, dd); }
      },
      onBusy: (p, busy) => { if (p === P) btnFire.classList.toggle('busy', busy); },
      rapid: () => $('chk-rapid').checked,   // (the 75's rafale fetches the next round while the gun fires: src/piece.js cycle)
      onBreech: (p) => { if (p === P) updateBreechButton(); },
    },
  });
  const btnFire = $('btn-fire');
  // the gun detachments (src/crew.js)
  await step(70, 'Falling in the detachments…');
  const crew = buildCrews(scene, brigade, { visible: state.crews });
  // the siege battery's detachments (src/heavy/crew6.js)
  const heavyCrew = heavies ? buildHeavyCrews(scene, heavies) : null;
  if (heavyCrew) heavyCrew.setVisible(state.crews);

  // battery orders: range, angle of sight, deflection, ammunition, (howitzers) charge, and the line
  // the trails are laid on (bearing, radians; 0 = straight ahead, −z)
  const typeOf = (b) => BATTERIES[b].type;
  const hasGas = (b) => (specs[typeOf(b)].natures || []).includes('gas');   // (whether its pieces fire gas shell)
  const balOf = (b) => ballisticsFor(specs[typeOf(b)]);
  const orders = {};
  for (const b of BATTERY_IDS) {
    const how = typeOf(b) === 'how45';
    orders[b] = { yds: how ? 3000 : 2175, aos: 0, defl: 0, ammo: 'shrapnel', charge: how ? 2 : 0, bearing: 0, target: '' };
  }
  for (const b of BATTERY_IDS) brigade.lay(b, orders[b], true);
  emp.placePosts(brigade.pieces);   // (in line with each gun's dial sight, as it stands on its zero line)
  wear = buildWear(scene, { brigade, heavies, craters });
  buildLitter(scene, { heavies, latrines: wear.latrines });   // what men leave lying about a position (src/litter.js)
  const balloons = buildBalloons(scene);   // kite balloons behind both lines (src/balloons.js)
  // Who fires: your gun alone (a ranging round), your battery, or the brigade (any of its four
  // batteries). Orders from the panel go to the batteries that fire; your gun takes its battery's.
  state.scope = 'battery';
  state.bde = { A: true, B: true, C: true, D: true };
  const unitBats = () => {
    if (state.scope !== 'brigade') return [P.battery];
    const on = BATTERY_IDS.filter((b) => state.bde[b]);
    return on.length ? on : [P.battery];
  };

  // ---------------- labels ----------------
  const mkLabel = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; const o = new CSS2DObject(d); o.visible = false; return labels.add(o); };
  let partLabels = [], cutLabelObjs = [], labelByKey = {}, crewLabels = [], sayLabels = {};
  // words of command: a bubble over the man who speaks, at your own gun, when you are close enough to hear
  const _vp = new THREE.Vector3();
  crew.onSay = (owner, role, text, secs, lang) => {
    if (!state.speech) return;
    // your own gun's detachment, and the command post of its battery
    const o = owner === P ? sayLabels[role] : owner === crew.cpOf(P.battery) ? sayLabels['cp:' + role] : null;
    if (!o) return;
    // spoken aloud, when you are close enough to hear it
    const m = owner === P ? crew.of(P).roles[role] : owner.roles && owner.roles[role];
    if (m) audio.say(text, m.mesh.getWorldPosition(_vp), { maxD: 30, ...(lang ? { lang } : {}) });
    o.element.textContent = text;
    o.userData.until = clockT + secs;
  };
  const crewLabelText = () => {
    for (const o of [...crewLabels, ...farLabels]) {
      if (!o.visible) continue;
      const [no, part] = o.userData.name, m = o.userData.man;
      const html = `<b>${no}</b> ${part}<small>${m.task || ''}</small>`;
      if (html !== o.userData.html) { o.element.innerHTML = html; o.userData.html = html; o.userData.size = null; }   // (measured again for the declutter)
    }
  };
  const ammoLabel = mkLabel('plabel', '');
  // the gun you drill gets the part labels
  function buildPartLabels() {
    for (const o of [...partLabels, ...cutLabelObjs, ...Object.values(sayLabels)]) if (o !== ammoLabel) labels.remove(o);
    partLabels = []; cutLabelObjs = []; labelByKey = {}; crewLabels = []; sayLabels = {};
    for (const [key, [title, sub]] of Object.entries(spec.labels)) {
      const o = mkLabel('plabel', title + (sub ? `<small>${sub}</small>` : ''));
      gun.anchors[key].add(o);
      partLabels.push(o); labelByKey[key] = o;
    }
    for (const [key, [title, sub]] of Object.entries(spec.cutLabels)) {
      const o = mkLabel('plabel', `${title}<small>${sub}</small>`);
      gun.cutAnchors[key].add(o);
      cutLabelObjs.push(o); labelByKey[key] = o;
    }
    // the detachment: each man's number and part, and what he is doing now (crewLabelText, every few frames)
    const det = crew.of(P), names = roleNames(P.type);
    ROLE_IDS.forEach((r) => {
      const m = det.roles[r];
      const o = mkLabel('plabel crew', '');
      o.position.set(0, 0.32, 0);
      m.b.head.add(o);
      o.userData.man = m; o.userData.name = names[r];
      partLabels.push(o); labelByKey[r] = o; crewLabels.push(o);
      const sb = mkLabel('say', '');
      sb.position.set(0.1, 0.5, 0);
      m.b.head.add(sb);
      sb.userData.until = -1;
      sayLabels[r] = sb;
    });
    // the command post of your battery: the officer and the telephonist
    const cp = crew.cpOf(P.battery);
    if (cp) for (const r of ['off', 'tel']) {
      const m = cp.roles[r];
      const o = mkLabel('plabel crew', '');
      o.position.set(0, 0.32, 0);
      m.b.head.add(o);
      o.userData.man = m; o.userData.name = CP_NAMES[r];
      partLabels.push(o); crewLabels.push(o);
      const sb = mkLabel('say', '');
      sb.position.set(0.1, 0.5, 0);
      m.b.head.add(sb);
      sb.userData.until = -1;
      sayLabels['cp:' + r] = sb;
    }
    ammoLabel.element.innerHTML = `${spec.ammoLabel[0]}<small>${spec.ammoLabel[1]}</small>`;
    ammoLabel.position.set(...spec.ammoLabel[2]);
    P.site.add(ammoLabel);
    partLabels.push(ammoLabel); labelByKey.ammo = ammoLabel;
    P.touched = true;
  }
  const refreshLabels = () => {
    if (!tut.open) partLabels.forEach((o) => (o.visible = o.userData.man ? state.people && state.crews : state.labels && !HV));
    if (!tut.open) heavyLabels.forEach((o) => (o.visible = state.labels && HV === o.userData.heavyPiece));
    cutLabelObjs.forEach((o) => (o.visible = state.labels && gun.cutaway && !tut.open));
  };
  // a label over each battery and each target (shown by themselves whenever the camera is far off)
  const batteryLabels = BATTERY_IDS.map((b) => {
    const o = mkLabel('plabel battery', '');
    o.position.copy(layout.centres[b]).setY(layout.centres[b].y + 8);
    scene.add(o);
    o.userData.battery = b;
    return o;
  });
  const targetLabels = TARGETS.map((t) => {
    const o = mkLabel('plabel target', `${t.name}<small>${localize(t.sub)}</small>`);
    o.position.set(t.x, t.y + (t.id === 'village' ? 36 : 9), t.z);
    scene.add(o);
    o.userData.target = t;
    return o;
  });
  const opLabels = OPS.map((op) => {
    const o = mkLabel('plabel op', `${op.name}<small>observing for ${op.serves.length === 4 ? 'the brigade' : op.serves.join(', ') + (op.serves.length > 1 ? ' Btys' : ' Bty')}</small>`);
    o.position.copy(op.eye).setY(op.eye.y + 5);
    scene.add(o);
    return o;
  });
  // the British rear (src/rear.js): named on the map like the targets downrange, in British colours
  const rearLabels = [...(rear ? rear.sites : []), ...heavySites()].map((st) => {
    const o = mkLabel('plabel rear', `${st.name}<small>${st.sub}</small>`);
    o.position.set(st.x, st.y + 9, st.z);
    scene.add(o);
    o.userData.site = st;
    return o;
  });
  // brigade headquarters, named on the map like the posts
  const hqLabel = OPS.length ? mkLabel('plabel op', `${NATION.field.hq}<small>the lieutenant-colonel commanding · wired to the four batteries</small>`) : null;
  if (hqLabel) { hqLabel.position.copy(BRIGADE_HQ).setY(BRIGADE_HQ.y + 3.3); scene.add(hqLabel); }
  // the men away from the guns: the majors and their signallers at the observation posts, the colonel and
  // his signaller at brigade headquarters. Each is labelled, and his words shown, when you are near him.
  const farSay = new Map();
  const farLabels = [...(crew.farMen || []), ...(heavyCrew ? heavyCrew.men : [])].map(([m, name]) => {
    const o = mkLabel('plabel crew', '');
    o.position.set(0, 0.32, 0);
    m.b.head.add(o);
    o.userData.man = m; o.userData.name = name;
    const sb = mkLabel('say', '');
    sb.position.set(0.1, 0.5, 0);
    m.b.head.add(sb);
    sb.userData.until = -1; sb.userData.man = m;
    farSay.set(m, sb);
    return o;
  });
  crew.onSayMan = (m, text, secs) => {
    const o = farSay.get(m);
    if (!o || !state.speech) return;
    audio.say(text, m.mesh.getWorldPosition(_fm), { maxD: 40, queue: !!mission.on });
    o.element.textContent = text;
    o.userData.until = clockT + secs;
  };
  if (heavyCrew) heavyCrew.onSay = (m, text, secs) => crew.onSayMan(m, text, secs);
  const _fm = new THREE.Vector3();
  const showFarLabels = (glasses) => {
    for (const o of farLabels) {
      const m = o.userData.man, d = camera.position.distanceTo(m.mesh.getWorldPosition(_fm));
      o.visible = state.people && state.crews && !glasses && d < 140 && d > 1.2;
    }
    for (const o of farSay.values()) {
      const d = camera.position.distanceTo(o.userData.man.mesh.getWorldPosition(_fm));
      o.visible = state.speech && state.crews && d < 80 && clockT < o.userData.until;
    }
  };
  // Fire on my position: the ground under you at the moment you choose it is marked, and stays there as you
  // move on; chosen again, the mark moves to where you are then, and every battery already on it is laid on
  // it again. Not within 200 yds of the guns that are to fire on it (ASSUMED: a margin for the
  // demonstration, so that a battery is never ordered onto its own position). centres: [{ x, z, name }]
  const MINE = TARGETS.find((t) => t.mine), mineLabel = targetLabels.find((o) => o.userData.target === MINE);
  const youDir = new THREE.Vector3();
  const markMine = (centres) => {
    const p = camera.position;
    const close = centres.map((c) => ({ ...c, yds: Math.hypot(c.x - p.x, c.z - p.z) * PER_M })).filter((c) => c.yds < 200);
    if (close.length) {
      caption(`Too close: you are ${Math.round(close[0].yds / 10) * 10} ${RANGE.abbr} from ${close[0].name}. Move at least 200 ${RANGE.abbr} from the guns to call fire on your position`, 4);
      return false;
    }
    MINE.x = p.x; MINE.z = p.z; MINE.y = H(p.x, p.z); MINE.marked = true;
    mineLabel.position.set(MINE.x, MINE.y + 9, MINE.z);
    if (fplan) fplan.forget(MINE.id);
    for (const b of BATTERY_IDS) if (orders[b].target === MINE.id) applyTo(b, { target: MINE.id });
    if (heavies) for (const bat of heavies.batteries) if (bat.target === MINE) heavies.lay(bat, MINE);
    return true;
  };
  const infLabel = targetLabels.find((o) => o.userData.target.id === 'infantry');
  const infNote = () => {
    const c = infantry.casualties, n = infantry.total;
    return c ? `${c} of ${n} hit` : `${n} men, none hit`;
  };
  infantry.onChange = () => {
    const t = infLabel.userData.target;
    infLabel.element.innerHTML = `${t.name}<small>${localize(t.sub)} · ${infNote()}</small>`;
    $('inf-note').textContent = `The company: ${infNote()}`;
  };
  infantry.onChange();
  const refreshBigLabels = () => {
    for (const o of batteryLabels) {
      const b = o.userData.battery, t = TARGETS.find((x) => x.id === orders[b].target);
      o.element.innerHTML = `${BATTERIES[b].name}<small>${BATTERIES[b].sub}${b === P.battery ? ' · yours' : ''}${t ? ' · on ' + t.name.toLowerCase() : ''}</small>`;
    }
    const lead = orders[leadBattery()];
    for (const o of targetLabels) o.element.classList.toggle('on', o.userData.target.id === lead.target);
  };

  // ---------------- ballistics for the gun you drill ----------------
  const trajectory = (elevDeg, ci = P.charge, dt = 0.005) => P.bal.trajectory(elevDeg, ci, dt);
  const table = (ci = P.charge, nature = P.ammo) => P.bal.table(ci, nature);
  const rangeMax = () => P.bal.rangeMax(P.charge, P.ammo);
  const fmtYds = fmtRange;   // ranges are kept in yards; shown in the chosen units
  const fmtDeg = (d, signed = true) => `${signed ? (d >= 0 ? '+' : '−') : ''}${Math.abs(d).toFixed(1)}°`;
  const fmtDefl = (t) => Math.abs(t) < 0.05 ? '0.0°' : `${t > 0 ? 'R' : 'L'} ${Math.abs(t).toFixed(1)}°`;

  // ---------------- orders ----------------
  // The panel shows the orders of the selected battery (for the brigade, your own battery's).
  const leadBattery = () => (unitBats().includes(P.battery) ? P.battery : unitBats()[0]);
  const syncPanel = () => {
    const lead = leadBattery(), o = orders[lead], bb = balOf(lead), how = typeOf(lead) === 'how45';
    const ci = how ? o.charge : 0;
    $('sl-range').max = String(Math.max(...unitBats().map((b) => balOf(b).rangeMax(typeOf(b) === 'how45' ? specs.how45.charges.length - 1 : 0, orders[b].ammo))));
    $('sl-range').value = String(o.yds);
    $('sl-aos').value = String(o.aos);
    $('sl-trav').value = String(o.defl);
    const qe = bb.yardsToQE(o.yds, ci, o.ammo);
    document.querySelectorAll('[data-v=range]').forEach((e) => { e.textContent = fmtYds(o.yds); });
    // The Q.E. and fuze as the gun is actually laid: your own gun's (with its wind allowance) if it is in
    // this battery. The gun elevates only so far in all, angle of sight included; beyond that the Q.E. for
    // the range cannot be given, and the shell (and the fuze set for it) follow the elevation it reaches.
    const S = specs[typeOf(lead)], lo = S.elevMin - o.aos, hi = S.elevMax - o.aos;
    const laid = THREE.MathUtils.clamp(P.battery === lead ? P.gun.qeTarget : qe, lo, hi);
    const capped = qe > hi + 1e-3 || qe < lo - 1e-3;
    $('v-fuze').textContent = o.ammo !== 'shrapnel' ? 'Percussion' : fuzeText(bb.trajectory(laid, ci).burstT);
    $('v-elev').textContent = fmtDeg(laid);
    $('v-elev').classList.toggle('warn', capped);
    $('elev-note').hidden = !capped;
    if (capped) {
      const top = qe > hi, reached = bb.qeToYards(top ? hi : lo, ci, o.ammo);
      $('elev-note').innerHTML = `Elevation limit: the ${how ? 'howitzer' : '18-pr'} elevates ${top ? `no more than ${S.elevMax}°` : `no lower than ${S.elevMin}°`} in all. `
        + `With <span>${fmtDeg(o.aos)}</span> angle of sight that leaves <span>${fmtDeg(top ? hi : lo)}</span> for the range, about <span>${fmtYds(reached)}</span>`
        + `, so the rounds fall ${top ? 'short of' : 'beyond'} the <span>${fmtYds(o.yds)}</span> ordered.`;
    }
    $('v-aos').textContent = fmtDeg(o.aos);
    $('v-trav').textContent = fmtDefl(o.defl);
    $('v-line').textContent = Math.abs(o.bearing) < 1e-4 ? 'straight ahead' : `trails ${o.bearing > 0 ? 'left' : 'right'} ${Math.abs(THREE.MathUtils.radToDeg(o.bearing)).toFixed(1)}°`;
    // how far the target is, against how far the guns can reach: deep targets need the guns well forward
    {
      const el = $('range-note'), on = unitBats().filter((b) => orders[b].target && orders[b].mapYds);
      const out = on.filter((b) => orders[b].mapYds > reach(b));
      el.hidden = !on.length;
      el.classList.toggle('warn', out.length > 0);
      const what = (b) => (typeOf(b) === 'how45' ? 'the howitzers reach' : 'the 18-pr reaches');
      if (out.length) {
        const b = out[0], k = orders[b];
        const reaches = [...new Map(out.map((x) => [typeOf(x), `${what(x)} <span>${fmtYds(reach(x))}</span>`])).values()].join(', ');
        el.innerHTML = `Out of range: <span>${fmtYds(k.mapYds)}</span> from ${out.length === 4 ? 'the brigade' : out.map((x) => BATTERIES[x].name).join(', ')}; ${reaches}. The rounds fall short: the guns would have to move forward.`;
      } else if (on.length) {
        const b = on.includes(P.battery) ? P.battery : on[0], k = orders[b], left = reach(b) - k.mapYds;
        el.innerHTML = `Range on the map: <span>${fmtYds(k.mapYds)}</span>; ${what(b)} <span>${fmtYds(reach(b))}</span>`
          + (left < 1200 ? `, only <span>${fmtYds(left)}</span> more.` : '.');
      }
    }
    // (with the howitzers on gas, the shrapnel or H.E. shown is the 18-prs' firing alongside them)
    const shown = o.ammo === 'gas' ? (orders[unitBats().find((b) => orders[b].ammo !== 'gas')] || o).ammo : o.ammo;
    $('ammo-shrapnel').classList.toggle('on', shown === 'shrapnel');
    $('ammo-he').classList.toggle('on', shown === 'he');
    const withHow = unitBats().some((b) => typeOf(b) === 'how45'), withGas = unitBats().some(hasGas);
    // gas shell: among the British field pieces the howitzers' alone; the French 75 had its own (obus spécial n° 5)
    $('ammo-gas').hidden = !withGas;
    $('ammo-seg').classList.toggle('with-gas', withGas);
    $('ammo-gas').classList.toggle('on', unitBats().some((b) => hasGas(b) && orders[b].ammo === 'gas'));
    $('charge-seg').hidden = !withHow; $('charge-row').hidden = !withHow;
    document.querySelectorAll('#charge-seg button').forEach((b) => b.classList.toggle('on', withHow && +b.dataset.charge === orders.D.charge));
    // who fires, and what that means
    const bats = unitBats(), nGuns = state.scope === 'gun' ? 1 : bats.length * 4;
    document.querySelectorAll('[data-scope]').forEach((b) => { const on = b.dataset.scope === state.scope; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    $('scope-gun').textContent = NATION.id === 'british' ? `${P.id} only` : `${NATION.piece(P.no)} only`;
    $('scope-bty').textContent = `${BATTERIES[P.battery].mark} · 4 ${isHowBty(P.battery) ? 'hows' : 'guns'}`;
    $('scope-all-k').textContent = NATION.field.group[0].toUpperCase() + NATION.field.group.slice(1);
    $('scope-all').textContent = `${BATTERY_IDS.length} batteries`;
    $('lay-for').textContent = state.scope === 'brigade' && bats.length > 1 ? `for ${bats.length === 4 ? 'the ' + NATION.field.group : bats.map(btyName).join(', ')}` : `for ${btyName(bats[0])}`;
    document.querySelectorAll('[data-pick]').forEach((b) => b.classList.toggle('fires',
      state.scope === 'gun' ? b.dataset.pick === P.id : bats.includes(b.dataset.pick[0])));
    // the target box speaks for every battery being ordered: if they are on different targets it says so,
    // so choosing one (even the one a battery already has) lays them all on it
    const tset = new Set(unitBats().map((b) => orders[b].target || ''));
    const mixedOpt = $('sel-target').querySelector('option[value="mixed"]');
    mixedOpt.hidden = tset.size < 2;
    $('sel-target').value = tset.size > 1 ? 'mixed' : [...tset][0];
    $('inf-row').hidden = !unitBats().some((b) => orders[b].target === 'infantry');
    $('fire-label').textContent = state.scope === 'gun' ? (NATION.id === 'british' ? `Fire ${P.id}` : `Fire the ${NATION.piece(P.no)}`) : state.scope === 'battery' ? NATION.fire(btyName(P.battery))
      : bats.length === 4 ? `Fire the ${NATION.field.group}` : `Fire ${bats.map((b) => BATTERIES[b].mark).join(', ')}`;
    refreshBigLabels();
    if (HV) syncHeavy();
    syncMoment();
    syncArm();
    syncPick();
    refreshStatus();
  };
  // Orders to one battery. Choosing a target lays the battery on it from its own position: the trails
  // are shifted onto the new line, the range is read off the map, and the ammunition suits the target.
  // A howitzer battery ordered beyond its charge's reach goes up to the smallest charge that gets there.
  // The angle of sight to a target dh metres above the guns, D metres off. Laid at the elevation for the
  // range plus the angle of sight, the trajectory is tipped up or down as if it were rigid; that is close
  // enough for shrapnel, which bursts short of the target anyway. For H.E. (exact: true), the angle is
  // found from the trajectory itself so that the shell comes down on the target: the angle of sight
  // with what the range tables called the complementary angle of sight added.
  const sightAngle = (b, exact, dh, D, yds, ci, nature) => {
    const rigid = Math.atan2(dh, D) * 180 / Math.PI;
    if (!exact) return rigid;
    const S = specs[typeOf(b)], { mv, k } = chargeOf(S, ci, nature), qe = balOf(b).yardsToQE(yds, ci, nature);
    const heightAt = (eDeg) => {   // the shell's height (from the ground at the gun) where it passes D
      const e = eDeg * Math.PI / 180, dt = 0.005;
      let vy = mv * Math.sin(e), vz = mv * Math.cos(e), y = S.muzzleH, z = 0, py = y, pz = 0, tt = 0;
      while (z < D && tt < 150) {
        const v = Math.hypot(vy, vz);
        vy += (-k * v * vy - 9.81) * dt; vz += (-k * v * vz) * dt;
        py = y; pz = z; y += vy * dt; z += vz * dt; tt += dt;
        if (vy < 0 && y < dh - 400) break;
      }
      return z >= D ? py + (y - py) * (D - pz) / (z - pz) : -1e4;
    };
    let e = qe + rigid;
    for (let i = 0; i < 5; i++) {
      const f = heightAt(e) - dh, f2 = heightAt(e + 0.02) - dh;
      if (Math.abs(f2 - f) < 1e-6) break;
      e -= f * 0.02 / (f2 - f);
    }
    return Number.isFinite(e) ? e - qe : rigid;
  };
  // the furthest a battery can shoot with the ammunition it is ordered (howitzers on their top charge)
  const reach = (b) => balOf(b).rangeMax(typeOf(b) === 'how45' ? specs.how45.charges.length - 1 : 0, orders[b].ammo);
  const applyTo = (b, patch) => {
    const o = orders[b], how = typeOf(b) === 'how45', bb = balOf(b), S = specs[typeOf(b)];
    if (patch.target !== undefined) {
      o.target = patch.target;
      o.converge = null; o.mapYds = 0;
      const t = TARGETS.find((x) => x.id === patch.target);
      if (t) {
        const c = layout.centres[b], dx = t.x - c.x, dz = t.z - c.z;
        o.bearing = Math.atan2(-dx, -dz);
        o.mapYds = Math.round(Math.hypot(dx, dz) * PER_M);   // the range on the map, before the gun's reach caps it
        o.yds = Math.round(Math.hypot(dx, dz) * PER_M / 25) * 25;
        // the angle of sight: how far the target stands above (or below) the guns, seen from the battery;
        // for H.E. with the complementary angle added (sightAngle)
        const aos = sightAngle(b, t.ammo !== 'shrapnel', t.y - c.y, Math.hypot(dx, dz), o.yds, how ? bb.chargeFor(o.yds, t.ammo) : 0, t.ammo);
        o.defl = 0; o.aos = THREE.MathUtils.clamp(aos, -10, 10); o.ammo = t.ammo;
        o.converge = t.converge ? { x: t.x, z: t.z, cx: c.x, cz: c.z } : null;
        if (how) o.charge = bb.chargeFor(o.yds, o.ammo);
      }
    }
    if (patch.ammo && (patch.ammo !== 'gas' || hasGas(b))) o.ammo = patch.ammo;   // the 18-prs have no gas shell
    if (patch.aos !== undefined) o.aos = patch.aos;
    if (patch.defl !== undefined) o.defl = THREE.MathUtils.clamp(patch.defl, -S.travMax, S.travMax);
    if (patch.charge !== undefined && how) o.charge = patch.charge;
    if (patch.yds !== undefined) { o.yds = patch.yds; if (how && o.yds > bb.rangeMax(o.charge, o.ammo)) o.charge = bb.chargeFor(o.yds, o.ammo); }
    o.yds = Math.min(o.yds, bb.rangeMax(how ? o.charge : 0, o.ammo));
    // a new range by hand (patch.ground): the angle of sight to the ground at that range along the battery's
    // line, as the battery commander would take it off the map. Without it, on ground falling away from the
    // guns the shell would fly on over the low ground and its fuze, set for the range, burst far too high.
    if (patch.ground && patch.yds !== undefined && patch.aos === undefined) {
      const c = layout.centres[b], yaw = (o.bearing || 0) - THREE.MathUtils.degToRad(o.defl || 0), r = o.yds / PER_M;
      const x = c.x - Math.sin(yaw) * r, z = c.z - Math.cos(yaw) * r;
      o.aos = THREE.MathUtils.clamp(sightAngle(b, o.ammo !== 'shrapnel', H(x, z) - c.y, r, o.yds, how ? o.charge : 0, o.ammo), -10, 10);
    }
    if (!(barrage && barrage.has(b))) brigade.lay(b, o);   // in the barrage, each gun is laid on its own lane
  };
  const applyOrders = (patch) => { for (const b of unitBats()) applyTo(b, patch); syncPanel(); };
  // for the tutorial: your own battery
  const setRange = (yds) => { applyTo(P.battery, { yds }); syncPanel(); };
  const setAOS = (deg) => { applyTo(P.battery, { aos: deg }); syncPanel(); };
  const setDefl = (deg) => { applyTo(P.battery, { defl: deg }); syncPanel(); };
  const setCharge = (ci) => { applyTo(P.battery, { charge: ci }); syncPanel(); };

  // ---------------- predicted trajectory (optional overlay) ----------------
  // Flies the shell from where the barrel points now, with the same muzzle velocity, drag and fuze
  // timing the real shells use, and draws the arc. Rebuilt only when the gun or the round changes.
  const arc = { on: false, key: '' };
  const arcGroup = new THREE.Group();
  arcGroup.visible = false;
  scene.add(arcGroup);
  const lineMat = (opts) => { const mt = new LineMaterial({ linewidth: 2.5, transparent: true, depthWrite: false, ...opts }); mt.fog = false; return mt; };
  const arcMat = lineMat({ color: 0xf2b54e, opacity: 0.95 });
  const arcMatAfter = lineMat({ color: 0xf2b54e, opacity: 0.45, dashed: true, dashSize: 40, gapSize: 28 });
  let arcLine = null, arcAfter = null;
  const markMat = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf2b54e, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const burstMark = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), markMat);
  const impactMark = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 48).rotateX(-Math.PI / 2), ringMat);
  const vertexMark = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), markMat);
  arcGroup.add(burstMark, impactMark, vertexMark);
  const arcLabel = (cls) => { const o = mkLabel('tlabel ' + cls, ''); arcGroup.add(o); return o; };
  const burstLabel = arcLabel('burst'), impactLabel = arcLabel('impact'), vertexLabel = arcLabel('vertex');
  const yds = fmtDist;
  const setLine = (old, pts, mat) => {
    if (old) { arcGroup.remove(old); old.geometry.dispose(); }
    if (pts.length < 2) return null;
    const g = new LineGeometry();
    g.setPositions(pts.flatMap((p) => [p.x, p.y, p.z]));
    const l = new Line2(g, mat);
    l.computeLineDistances();
    l.frustumCulled = false;
    arcGroup.add(l);
    return l;
  };
  const boreWorld = () => {
    if (HV) {
      // the siege howitzer: from its muzzle, along the line it is laid on, at the elevation it is laid at
      // (not the loading angle it is dropped to between rounds)
      const g = HV.gun; g.root.updateMatrixWorld(true);
      const e = THREE.MathUtils.degToRad(HV.drill.qeTarget), tr = -THREE.MathUtils.degToRad(g.travDeg || 0);
      const dir = new THREE.Vector3(0, Math.sin(e), -Math.cos(e)).applyAxisAngle(new THREE.Vector3(0, 1, 0), tr).applyQuaternion(g.root.getWorldQuaternion(new THREE.Quaternion()));
      return { pos: g.muzzle.getWorldPosition(new THREE.Vector3()), dir };
    }
    P.site.updateMatrixWorld(true);
    const pos = gun.muzzle.getWorldPosition(new THREE.Vector3());
    const q2 = gun.recoil.getWorldQuaternion(new THREE.Quaternion());
    return { pos, dir: new THREE.Vector3(0, 0, -1).applyQuaternion(q2), q: q2 };
  };
  function buildArc() {
    const { pos, dir } = boreWorld();
    const ch = HV ? heavies.chargeOf(hbat) : chargeOf(spec, P.charge, P.ammo);
    const p = pos.clone().addScaledVector(dir, 0.4), v = dir.clone().multiplyScalar(ch.mv * (HV ? 1 : P.mv) * AIR.mvF);   // this gun's own muzzle velocity, and the day's charge
    const w = shells.wind, K = ch.k * AIR.rho;   // (and the day's air)
    const burstT = HV ? (hbat.ammo === 'shrapnel' && hbat.fuzeT ? hbat.fuzeT : Infinity) : P.ammo !== 'shrapnel' ? Infinity : trajectory(P.fuzeElev()).burstT + (P.fuzeAdj || 0);   // the fuze is set for the range, without the angle of sight
    const before = [p.clone()], after = [];
    let t = 0, n = 0, burst = null, apex = p.clone(), apexT = 0;
    const dt = 0.005;
    while (t < 150) {
      const rx = v.x - w.x, rz = v.z - w.z, sp = Math.hypot(rx, v.y, rz);   // through the moving air
      const Kv = HV && hbat.TY.spec.law ? K * hbat.TY.spec.law(sp) : K;   // (the 60-pounder's drag changes with speed)
      v.x += -Kv * sp * rx * dt; v.y += (-Kv * sp * v.y - 9.81) * dt; v.z += -Kv * sp * rz * dt;
      const prevY = p.y - H(p.x, p.z);
      p.addScaledVector(v, dt); t += dt; n++;
      if (p.y > apex.y) { apex.copy(p); apexT = t; }
      if (!burst && t >= burstT) { burst = { p: p.clone(), t }; before.push(p.clone()); after.push(p.clone()); }
      const above = p.y - H(p.x, p.z);
      if (above <= 0) {   // land exactly on the ground
        const f = prevY / (prevY - above);
        p.addScaledVector(v, -dt * (1 - f)); p.y = H(p.x, p.z); t -= dt * (1 - f);
        (burst ? after : before).push(p.clone());
        break;
      }
      if (n % 8 === 0) (burst ? after : before).push(p.clone());
    }
    const muzzle = pos.clone().setY(0);
    const range = (qq) => qq.clone().setY(0).distanceTo(muzzle);
    arcLine = setLine(arcLine, before, arcMat);
    arcAfter = setLine(arcAfter, after, arcMatAfter);
    impactMark.position.copy(p).setY(p.y + 0.3);
    impactLabel.position.copy(p).setY(p.y + 2);
    impactLabel.element.innerHTML = burst
      ? `Would graze <b>${yds(range(p))}</b><small>if the fuze failed · ${t.toFixed(1)} s</small>`
      : `Impact <b>${yds(range(p))}</b><small>${t.toFixed(1)} s · lands at ${Math.round(Math.atan2(-v.y, Math.hypot(v.x, v.z)) * 180 / Math.PI)}° · ${fmtSpeed(v.length())}</small>`;
    impactLabel.element.classList.toggle('dim', !!burst);
    burstMark.visible = burstLabel.visible = !!burst;
    if (burst) {
      burstMark.position.copy(burst.p);
      burstLabel.position.copy(burst.p);
      burstLabel.element.innerHTML = `Burst <b>${yds(range(burst.p))}</b><small>${fmtHeight(burst.p.y - H(burst.p.x, burst.p.z))} up · fuze ${fuzeText(burst.t)} · ${burst.t.toFixed(1)} s</small>`;
    }
    // the vertex, unless the burst comes before it (very short ranges)
    const showVertex = !burst || burst.t > apexT;
    vertexMark.visible = vertexLabel.visible = showVertex && apex.y > pos.y + 2;
    vertexMark.position.copy(apex);
    vertexLabel.position.copy(apex);
    vertexLabel.element.innerHTML = `Vertex <b>${fmtHeight(apex.y - H(pos.x, pos.z))} up</b><small>${yds(range(apex))} out · ${apexT.toFixed(1)} s</small>`;
  }
  function updateArc() {
    if (!arc.on) return;
    if (HV) {
      const g = HV.gun, key = ['hv', HV.id, hbat.ammo, HV.drill.qeTarget.toFixed(3), g.root.rotation.y.toFixed(4), (g.travDeg || 0).toFixed(3), shells.wind.x.toFixed(0), shells.wind.z.toFixed(0), AIR.rho.toFixed(4), AIR.mvF.toFixed(4), hbat.charge ?? ''].join('|');
      if (key !== arc.key) { arc.key = key; buildArc(); }
      for (const mk of [burstMark, impactMark, vertexMark]) mk.scale.setScalar(Math.max(0.5, camera.position.distanceTo(mk.position) * 0.008));
      return;
    }
    const key = [gun.elevDeg, gun.travDeg, gun.recoilPos, gun.jumpAngle, P.yaw].map((x) => x.toFixed(4)).join('|') + '|' + [shells.wind.x, shells.wind.z].map((x) => x.toFixed(0)).join('|') + P.charge + P.ammo + P.id + '|' + (P.fuzeAdj || 0) + '|' + AIR.rho.toFixed(4) + AIR.mvF.toFixed(4);
    if (key !== arc.key) { arc.key = key; buildArc(); }
    // keep the markers a steady size on screen
    for (const mk of [burstMark, impactMark, vertexMark]) mk.scale.setScalar(Math.max(0.5, camera.position.distanceTo(mk.position) * 0.008));
  }
  const setArc = (on) => {
    arc.on = on; arc.key = '';
    arcGroup.visible = on;
    impactLabel.visible = on;
    if (!on) burstLabel.visible = vertexLabel.visible = false;
    $('chk-arc').checked = on;
    $('btn-arc').classList.toggle('on', on);
    updateArc();
  };

  // ---------------- lines drawn on the gun, for the tutorial ----------------
  // The angles of laying, drawn where they are: from the trunnions (a little outboard on the left, clear of
  // the gun) the horizontal, the line of sight (the way the sights point) and the axis of the bore, with
  // an arc and its value between each pair. The angle of sight is between the horizontal and the line of
  // sight; the elevation for the range between the line of sight and the bore; the two together are the
  // quadrant elevation, between the horizontal and the bore. On the ground: the zero line and the line of
  // fire, and the angle between (the line). Drawn over everything, so the gun can't hide them.
  const ann = (() => {
    const group = new THREE.Group(); group.visible = false; scene.add(group);
    const mats = [];
    const mk = (color, dashed = false, width = 3) => { const mt = new LineMaterial({ color, linewidth: width, transparent: true, depthTest: false, depthWrite: false, dashed, dashSize: 0.18, gapSize: 0.12 }); mt.fog = false; mt.resolution.set(innerWidth, innerHeight); mats.push(mt); return mt; };
    const C = { horizon: mk(0xefe6cf, true, 2), sight: mk(0x8fc1ee), bore: mk(0xf2b54e), aos: mk(0x8fc1ee, false, 2), range: mk(0xe08a5a, false, 2), qe: mk(0xf2b54e, false, 2), zero: mk(0xefe6cf, true, 2), line: mk(0xf2b54e), lineArc: mk(0xf2b54e, false, 2) };
    const lines = {}, labels = {};
    for (const k of Object.keys(C)) {
      const g = new LineGeometry(); g.setPositions([0, 0, 0, 0, 0, 1]);
      const l = new Line2(g, C[k]); l.frustumCulled = false; l.renderOrder = 20; l.visible = false;
      group.add(l); lines[k] = l;
    }
    for (const k of ['horizon', 'sight', 'bore', 'aos', 'range', 'qe', 'line']) { const o = mkLabel('tlabel ann ann-' + k, ''); group.add(o); labels[k] = o; }
    let on = new Set();
    const set = (k, pts) => { const l = lines[k]; l.geometry.setPositions(pts.flatMap((p) => [p.x, p.y, p.z])); l.computeLineDistances(); };
    const arcPts = (o, a, b, r, n = 24) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, d = a.clone().lerp(b, t).normalize(); pts.push(o.clone().addScaledVector(d, r)); } return pts; };
    const deg = (rad) => fmtAngle(rad * 180 / Math.PI);
    const _q = new THREE.Quaternion(), O = new THREE.Vector3();
    const update = () => {
      if (!on.size) return;
      P.site.updateMatrixWorld(true);
      // the origin: the trunnions, carried out 0.7 m to the left
      gun.elev.getWorldPosition(O);
      gun.trav.getWorldQuaternion(_q);
      const left = new THREE.Vector3(-1, 0, 0).applyQuaternion(_q); left.y = 0; left.normalize();
      const o = O.clone().addScaledVector(left, 0.7);
      const fwdFlat = new THREE.Vector3(0, 0, -1).applyQuaternion(_q); fwdFlat.y = 0; fwdFlat.normalize();
      const sightQ = (gun.rbar || gun.sightAim).getWorldQuaternion(new THREE.Quaternion());
      const sDir = new THREE.Vector3(0, 0, -1).applyQuaternion(sightQ).normalize();
      const bDir = new THREE.Vector3(0, 0, -1).applyQuaternion(gun.recoil.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const L = 3.6;
      set('horizon', [o, o.clone().addScaledVector(fwdFlat, L)]);
      set('sight', [o, o.clone().addScaledVector(sDir, L)]);
      set('bore', [o, o.clone().addScaledVector(bDir, L)]);
      const aos = Math.asin(THREE.MathUtils.clamp(sDir.y, -1, 1)), qe = Math.asin(THREE.MathUtils.clamp(bDir.y, -1, 1));
      set('aos', arcPts(o, fwdFlat, sDir, 1.5));
      set('range', arcPts(o, sDir, bDir, 2.2));
      set('qe', arcPts(o, fwdFlat, bDir, 2.9));
      const at = (lab, a, b, r, text) => { const d = a.clone().lerp(b, 0.5).normalize(); labels[lab].position.copy(o).addScaledVector(d, r).addScaledVector(left, 0.05); labels[lab].element.innerHTML = text; };
      at('aos', fwdFlat, sDir, 1.5, `Angle of sight <b>${aos >= 0 ? '+' : '−'}${deg(aos)}</b>`);
      at('range', sDir, bDir, 2.2, `Elevation for the range <b>${deg(qe - aos)}</b>`);
      at('qe', fwdFlat, bDir, 2.9, `Quadrant elevation <b>${qe >= 0 ? '' : '−'}${deg(qe)}</b>`);
      // (on level ground the line of sight is the horizontal: one label for the two)
      const level = Math.abs(aos) < 0.0003 && on.has('sight');
      labels.horizon.position.copy(o).addScaledVector(fwdFlat, L); labels.horizon.element.textContent = level ? '' : 'horizontal';
      labels.sight.position.copy(o).addScaledVector(sDir, L); labels.sight.element.textContent = level && on.has('horizon') ? 'line of sight = horizontal' : 'line of sight';
      labels.bore.position.copy(o).addScaledVector(bDir, L); labels.bore.element.textContent = 'axis of the bore';
      // on the ground: the zero line, the line of fire and the angle between
      const g = P.site.position.clone(); g.y = H(g.x, g.z) + 0.05;
      const z0 = new THREE.Vector3(0, 0, -1), lf = fwdFlat.clone();
      set('zero', [g, g.clone().addScaledVector(z0, 16)]);
      set('line', [g, g.clone().addScaledVector(lf, 16)]);
      set('lineArc', arcPts(g, z0, lf, 9));
      const yaw = Math.atan2(-lf.x, -lf.z);
      labels.line.position.copy(g).addScaledVector(z0.clone().lerp(lf, 0.5).normalize(), 10).setY(g.y + 0.3);
      labels.line.element.innerHTML = Math.abs(yaw) < 0.0015 ? 'Line of fire: on the zero line' : `Line: <b>${deg(yaw)} ${yaw > 0 ? 'left' : 'right'}</b> of the zero line`;
    };
    const SHOW = { horizon: ['horizon'], sight: ['sight'], bore: ['bore'], aos: ['aos'], range: ['range'], qe: ['qe'], line: ['zero', 'line', 'lineArc'] };
    return {
      mats, update,
      // keys: any of horizon, sight, bore, aos, range, qe, line
      show(keys) {
        on = new Set(keys);
        group.visible = on.size > 0;
        for (const k of Object.keys(lines)) lines[k].visible = false;
        for (const k of Object.keys(labels)) labels[k].visible = false;
        for (const k of on) { for (const l of SHOW[k] || []) lines[l].visible = true; if (labels[k]) labels[k].visible = true; }
        update();
      },
    };
  })();

  // ---------------- the creeping barrage (A, B and C Batteries) ----------------
  // each gun laid on its own point: the range and line from where it stands, shrapnel, the angle of sight
  const layOn = (p, x, z) => {
    const dx = x - p.x, dz = z - p.z, D = Math.hypot(dx, dz), yds = D * PER_M;
    const aos = THREE.MathUtils.clamp(sightAngle(p.battery, false, H(x, z) - p.site.position.y, D, yds, 0, 'shrapnel'), -10, 10);
    p.lay({ yds, aos, defl: 0, ammo: 'shrapnel', charge: 0, bearing: Math.atan2(-dx, -dz), target: 'barrage', aimPt: new THREE.Vector3(x, H(x, z), z) });
  };
  barrage = buildBarrage({
    scene, brigade, layOn, lineMat,
    mkLabel: (cls, html) => { const o = mkLabel(cls, html); o.visible = true; return o; },
    onLift: (B) => { caption(B.n < B.lifts ? `The barrage lifts: ${fmtYds(B.n * B.lift)} beyond the ${ENEMY} front trench` : 'The barrage reaches its final line', 2.6); syncBarrage(); },
    onEnd: () => { relayBarrageGuns(); caption('The barrage has ceased. The guns go back to their own orders.', 3.5); syncBarrage(); },
  });
  const relayBarrageGuns = () => { for (const b of barrage.batteries) brigade.lay(b, orders[b]); };
  const mmss = (sec) => { const m = Math.floor(sec / 60), ss = Math.floor(sec % 60); return `${m}:${String(ss).padStart(2, '0')}`; };
  const syncBarrage = () => {
    const B = barrage;
    refreshStatus();
    $('btn-barrage').textContent = B.on ? 'Stop the barrage' : B.started ? 'Start it again' : 'Open the barrage';
    $('btn-barrage').classList.toggle('primary', !B.on);
    document.querySelectorAll('[data-lift]').forEach((b) => { b.classList.toggle('on', +b.dataset.lift === B.lift); b.disabled = B.on; });
    document.querySelectorAll('[data-every]').forEach((b) => { b.classList.toggle('on', +b.dataset.every === B.every); b.disabled = B.on; });
    document.querySelectorAll('[data-ff]').forEach((b) => b.classList.toggle('on', +b.dataset.ff === state.ff));
    $('barrage-status').innerHTML = !B.started ? `Not started. ${B.lifts} lifts of <span>${fmtYds(B.lift)}</span>, every ${B.every / 60} minutes: <span>${fmtYds(B.lift * B.lifts)}</span> beyond the ${ENEMY} front trench in ${B.every * (B.lifts + 1) / 60} minutes.`
      : B.ended ? 'The barrage is over. The infantry are on their final objective.'
        : `${B.label()} · next ${B.n < B.lifts ? 'lift' : 'it stops'} in <span>${mmss(Math.max(0, B.nextIn()))}</span>`;
  };

  // ---------------- observation posts ----------------
  // Every round from a battery is watched from its OPs: where it burst against the target, whether it
  // could be seen at all, and the correction the observer would telephone back.
  const OP_SERIES = 4;   // rounds to watch before correcting
  for (const op of OPS) op.series = {};
  const minutes = (deg) => fmtAngle(deg, 5, '');
  // the point a gun is laid on: its own lane in the barrage, its battery's target, or its range and line
  const aimOf = (p) => {
    const o = p.orders || orders[p.battery];
    if (o.aimPt) return o.aimPt;
    const t = TARGETS.find((x) => x.id === o.target);
    if (!t) return p.fallPoint(o);
    // converged on a narrow target, every gun is laid on it; otherwise their lines are parallel, each on
    // its own point as far to the side of the target as the gun is to the side of the battery's centre
    if (o.converge) return new THREE.Vector3(t.x, t.y, t.z);
    const c = layout.centres[p.battery], x = t.x + (p.x - c.x), z = t.z + (p.z - c.z);
    return new THREE.Vector3(x, H(x, z), z);
  };
  // a script waiting for what a post saw of a round from a given gun (the fire mission)
  const obsWait = [];
  function observe(bp, s) {
    const p = s.piece;
    if (!p || !OPS.length) return;
    const aim = aimOf(p);
    const ux = aim.x - p.x, uz = aim.z - p.z, L = Math.hypot(ux, uz) || 1;
    const along = ((bp.x - aim.x) * ux + (bp.z - aim.z) * uz) / L;   // metres over (+) or short (−)
    const a0 = Math.atan2(-ux, -uz), a1 = Math.atan2(-(bp.x - p.x), -(bp.z - p.z));
    const lineDeg = THREE.MathUtils.radToDeg(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));   // left (+) or right (−)
    const up = bp.y - H(bp.x, bp.z);
    const kind = s.nature !== 'shrapnel' ? s.nature : up > 1.5 ? 'air' : 'graze';
    const inBarrage = !!(barrage && barrage.has(p.battery));
    for (const op of OPS) {
      if (!op.serves.includes(p.battery)) continue;
      // an air burst is seen where it bursts; the smoke of a ground burst rises above it
      const seen = bp.clone(); if (kind !== 'air') seen.y += 5;
      let why = sightLine(op.eye, seen, env.opticalDepth, env.sky.haze);
      // in dry country, the dust of the bombardment hanging over the target (effects.js)
      if (!why && fx.dustAt) { const D = fx.dustAt(bp.x, bp.z), t = THREE.MathUtils.clamp((D - 3) / 6, 0, 1); if (Math.random() < t * t * (3 - 2 * t)) why = 'dust'; }
      const rec = { id: p.id, b: p.battery, kind, along, lineDeg, up, why, wx: env.mistLow > 0.05 && !['rain', 'snow'].includes(state.weather) ? 'mist' : state.weather, barrage: inBarrage, night: env.sky.L.day < 0.25 };
      op.log.unshift(rec);
      if (op.log.length > 7) op.log.pop();
      const w = obsWait.find((x) => x.p === p && x.op === op);
      if (w) { obsWait.splice(obsWait.indexOf(w), 1); w.res(rec); }
      if (!why && !inBarrage) (op.series[p.battery] = op.series[p.battery] || []).push(rec);
    }
    if (state.camMode === 'op') renderOpLog();
  }
  const describe = (r) => {
    if (r.why === 'ground') return '<i>unobserved: hidden by the lie of the ground</i>';
    if (r.why === 'mist') return `<i>unobserved: lost in the ${{ rain: 'rain', snow: 'falling snow', mist: 'mist' }[r.wx] || 'haze'}</i>`;
    if (r.why === 'haze') return '<i>unobserved: lost in the heat haze</i>';
    if (r.why === 'dust') return '<i>unobserved: hidden by the dust over the target</i>';
    const kind = r.kind === 'he' ? 'H.E.' : r.kind === 'gas' ? 'gas' : r.kind === 'air' ? `air burst, <span>${fmtHeight(r.up)}</span> up` : 'graze';
    const yds = Math.abs(r.along * PER_M);
    const range = yds < 15 ? 'on the range' : `<span>${fmtYds(yds)}</span> ${r.along > 0 ? 'over' : 'short'}`;
    const line = Math.abs(r.lineDeg) * 60 < 5 ? 'on the line' : `${minutes(r.lineDeg)} ${r.lineDeg > 0 ? 'left' : 'right'}`;
    return `${kind}, ${range}, ${line}${r.night ? ' <i>(seen by its flash)</i>' : ''}${r.barrage ? ' <i>(barrage)</i>' : ''}`;
  };
  // The observer's correction from a series of rounds: the mean of where they burst against where they
  // should. Shrapnel is meant to burst short of the target and a little above it, about 50–100 yds short.
  const correction = (op, b) => {
    const list = op.series[b] || [];
    if (list.length < Math.min(OP_SERIES, state.scope === 'gun' ? 1 : OP_SERIES)) return null;
    const mean = (f) => list.reduce((a, r) => a + f(r), 0) / list.length;
    const shrap = list.filter((r) => r.kind === 'air').length > list.length / 2;
    const errYds = mean((r) => r.along) * PER_M + (shrap ? 70 : 0);
    const add = -Math.round(errYds / 25) * 25;
    const line = mean((r) => r.lineDeg);
    const lineOk = Math.abs(line) * 60 < 5;
    const text = add === 0 && lineOk ? 'Repeat: on the target'
      : [add ? `${add > 0 ? 'Add' : 'Drop'} ${Math.abs(add)}` : '', lineOk ? '' : `${line > 0 ? 'Right' : 'Left'} ${minutes(line)}`].filter(Boolean).join(', ');
    return { b, add, line: lineOk ? 0 : line, n: list.length, text, shrap };
  };
  function renderOpLog() {
    const op = state.op, el = $('op-log');
    if (!op || state.camMode !== 'op') return;
    const bats = op.serves.map((b) => BATTERIES[b].name.replace(' Battery', '').replace(' (Howitzer)', '')).join(', ');
    const rows = op.log.map((r) => `<div class="${r.why ? 'unseen' : ''}"><b>${r.id}</b> ${describe(r)}</div>`).join('')
      || `<div class="dim">Waiting for rounds from ${bats} ${op.serves.length > 1 ? 'Batteries' : 'Battery'}. Fire, and watch for the bursts.</div>`;
    const corr = op.serves.map((b) => {
      const c = correction(op, b);
      if (!c) { const n = (op.series[b] || []).length; return n ? `<div class="dim">${BATTERIES[b].name}: ${n} of ${OP_SERIES} rounds seen</div>` : ''; }
      return `<button data-corr="${b}" title="Telephone the correction to the battery: its range and line are changed by it">${BATTERIES[b].name}: <b>${c.text}</b>${c.shrap ? ' <small>(bursts aimed 50–100 yds short)</small>' : ''}</button>`;
    }).join('');
    // the dust over each battery's target (dry country): when it is thick the observer can see nothing,
    // and the only thing to do is stop firing and let it settle
    const dust = MAP.dry ? op.serves.map((b) => {
      const p = brigade.of(b)[0]; if (!p) return '';
      // (where the rounds are falling: along the line of fire either side of the target)
      const a = aimOf(p), L = Math.hypot(a.x - p.x, a.z - p.z) || 1, ux = (a.x - p.x) / L, uz = (a.z - p.z) / L;
      const D = Math.max(...[-60, -30, 0, 30, 60, 90].map((k) => fx.dustAt(a.x + ux * k, a.z + uz * k)));
      return D < 1.5 ? '' : `<div class="${D > 6 ? 'unseen' : 'dim'}">Dust over ${BATTERIES[b].name}'s target: <b>${D > 6 ? 'thick' : D > 3 ? 'heavy' : 'rising'}</b>${D > 6 ? '. Nothing can be seen through it: cease fire and let it settle.' : D > 3 ? '. Some bursts will be lost in it.' : '.'}</div>`;
    }).join('') : '';
    el.innerHTML = `<h4>${op.name} <small>${op.note} · observing for ${bats}</small></h4>${dust}${rows}${corr ? `<div class="corr">${corr}</div>` : ''}`;
  }
  $('op-log').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-corr]');
    if (!btn || !state.op) return;
    const b = btn.dataset.corr, c = correction(state.op, b);
    if (!c) return;
    if (barrage.has(b)) { caption('In the barrage the guns follow the timetable', 2.4); return; }
    const o = orders[b];
    applyTo(b, { yds: o.yds + c.add, defl: o.defl + c.line });
    syncPanel();
    for (const op of OPS) op.series[b] = [];
    caption(`Telephoned to ${BATTERIES[b].name}: “${c.text}”`, 3);
    renderOpLog();
  });

  // ---------------- the time of day and the weather ----------------
  let skyAt = -99, airHook = null, airNoteHook = null;
  const applySky = () => {
    const sun = sunAt(state.tod, MAP.date);
    env.setSky({ elev: sun.elev, az: sun.az, weather: state.weather });
    fx.night = 1 - env.sky.L.day;   // a burst's flash lights the ground round it far more by night
    skyAt = state.tod;
    if (airHook) airHook();   // (the air follows the time of day, below)
    $('v-tod').textContent = clockText(state.tod);
    $('sl-tod').value = String(state.tod);
    refreshStatus();
    // the heat haze (dry country): how bad it is now, and what it does to observation
    if (MAP.dry) {
      const h = env.sky.haze || 0, el = $('haze-note');
      el.hidden = false;
      el.textContent = h < 0.12 ? 'Heat haze: none yet. The air over the plain is still: the best time for observing.'
        : h < 0.6 ? 'Heat haze: rising. Distant bursts begin to waver in the glasses, and some are lost.'
          : 'Heat haze: heavy. Over the plain, bursts begin to be lost from about 1,200 yds, and beyond 2,000 nearly all. Observers did their shooting early in the morning or towards evening.';
    }
    $('sky-sun').textContent = sun.elev > 0.5 ? `sun ${sun.elev.toFixed(0)}° up in the ${compass(sun.az)}` : sun.elev > -6 ? 'twilight' : 'night';
  };
  const syncSky = () => {
    document.querySelectorAll('[data-rate]').forEach((b) => { const on = +b.dataset.rate === state.todRate; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('on', b.dataset.weather === state.weather));
    $('weather-note').textContent = `${WEATHER[state.weather].note}.`;
  };

  // ---------------- firing ----------------
  // A fire order to the selected battery or the whole brigade. "Battery fire, 5 seconds": in each battery
  // the guns fire in turn from the right (No. 1 first), at the interval ordered. Ordered to the brigade,
  // the batteries do not fire together: the order reaches each by telephone, and each lays, loads and
  // fires when it is ready, a few seconds apart. And no gun keeps perfect time: each varies a little.
  async function fireOrder() {
    if (HV) return heavyFire();
    if (state.scope === 'gun') {   // a single round from your own gun
      state.awaitOwn = true; state.followPending = false;
      return P.cycle();
    }
    const bats = unitBats();
    state.awaitOwn = bats.includes(P.battery);
    state.followPending = !state.awaitOwn;
    const jobs = [], gap = state.interval;
    // each battery acts on the order after its own delay (whichever is quickest fires at once, the others
    // up to about four seconds later)
    const raw = bats.map(() => Math.random() * 4), first = Math.min(...raw);
    bats.forEach((b, i) => {
      const delay = bats.length > 1 ? raw[i] - first : 0;
      const cp = crew.cpOf(b);
      if (cp) sched.wait(delay).then(() => cp.say('off', `${b} Battery fire, ${gap} seconds!`, 1.8));
      for (const p of brigade.of(b)) {
        const jitter = (Math.random() - 0.5) * Math.min(0.8, gap * 0.25);
        jobs.push(sched.wait(Math.max(0, delay + (p.no - 1) * gap + (p.no > 1 ? jitter : 0))).then(() => p.cycle()));
      }
    });
    await Promise.all(jobs);
  }
  async function sectionFire() {
    while ($('chk-rapid').checked) {
      await fireOrder();
      await sched.wait(0.6);
    }
  }

  // ---------------- camera ----------------
  let shakeAmt = 0;
  const shakeOff = new THREE.Vector3();
  // a: the quick jitter of the blast; low: a heavy gun's slower shudder through the ground, which lasts
  // longer (the bigger the gun, the more of it)
  let shakeLow = 0, shakeLowT = 0;
  shake = (a, low = 0) => { shakeAmt = Math.max(shakeAmt, a); if (low > shakeLow) { shakeLow = low; shakeLowT = 0; } };
  // The blast felt as well as seen: the view punched in for an instant and the light of the flash over the
  // whole picture, more for a bigger gun and the nearer you are (S: the gun's size, as the report's in
  // src/audio.js; d: metres)
  let kickAmt = 0, flashAmt = 0;
  const blastEl = document.createElement('div'); blastEl.id = 'blastflash'; document.body.appendChild(blastEl);
  const feel = (S, d) => {
    kickAmt = Math.max(kickAmt, Math.min(0.06, 0.5 * S * S / (d + 6)));
    flashAmt = Math.max(flashAmt, Math.min(0.32, 3.2 * S / (d + 12)));
  };

  // The near plane, moved out as far as the view allows. The depth buffer's precision falls off with the
  // square of the distance and rises with the near plane: with it at 5 cm, two surfaces 10 m apart at
  // 3,000 yds can't be told apart, and roofs, walls and the insides of trenches flicker. So it stays close
  // only when something is close: a quarter of the camera's height above the ground, or of its distance
  // from what it orbits (or the shell it rides with), and never in the look-through views, which set
  // their own.
  const fitNear = () => {
    if (EYES[state.camMode]) return;
    const p = camera.position;
    let d = Math.max(0.05, p.y - H(p.x, p.z));
    if (state.camMode === 'orbit') d = Math.min(d, p.distanceTo(controls.target));
    if (state.camMode === 'shell' && state.followed) d = Math.min(d, p.distanceTo(state.followed.pos));
    d = Math.min(d, balloons.clearance(p));   // (up beside a kite balloon, its envelope and basket are close)
    let near = THREE.MathUtils.clamp(d * 0.25, 0.05, 40);
    // beside the gun, in to half the distance to its nearest surface (a sight or lever is not cut away)
    const cl = state.camMode === 'orbit' || state.camMode === 'free' ? state.camClear : 2;
    if (cl < 2) near = Math.min(near, Math.max(0.006, cl * 0.5));
    if (Math.abs(near - camera.near) > camera.near * 0.1) { camera.near = near; camera.updateProjectionMatrix(); }
  };
  // the camera may come within 2 cm of the gun you are with, not into it: a move that would take it closer
  // is undone (src/camclear.js)
  const camGuard = () => {
    const root = HV ? HV.gun.root : gun && gun.root;
    const cl = state.camClear = clearance(root, camera.position);
    if (cl < 0.02 && !camTween && state.camOk && state.camOk.distanceTo(camera.position) < 1) {   // (a flight between views passes)
      const back = state.camOk.clone().sub(camera.position);
      camera.position.add(back); if (state.camMode === 'free') state.fly.vel.set(0, 0, 0);
      state.camClear = clearance(root, camera.position);
    } else (state.camOk || (state.camOk = new THREE.Vector3())).copy(camera.position);
  };
  let camTween = null;
  const flyTo = (pos, target, dur = 1.4, fov = 42) => {   // (fov: the orbit camera's lens at the end; 42 but for a few close views)
    camTween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), k: 0, dur, f0: camera.fov, f1: fov };
  };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mid = layout.mid;
  // where the gun you drill is laid to: its battery's target, or the fall of shot on its present line
  const aimPoint = (out = new THREE.Vector3()) => {
    const t = TARGETS.find((x) => x.id === orders[P.battery].target);
    return t ? out.set(t.x, t.y, t.z) : P.fallPoint(orders[P.battery], out);
  };
  // what an observation post is watching: the barrage, if it observes for the 18-pounders firing it; else
  // the target of the battery it observes for (yours, if it is one of them)
  const opBattery = (op) => (op.serves.includes(P.battery) ? P.battery : op.serves.find((b) => orders[b].target) || op.serves[0]);
  const opOnBarrage = (op) => barrage.started && op.serves.some((b) => barrage.batteries.includes(b)) && (barrage.on || !orders[opBattery(op)].target);
  const opAim = (op, out) => {
    if (mission.look && op === mission.op) return out.copy(mission.look);   // (the fire mission: the target he has found)
    if (opOnBarrage(op)) return barrage.centre(out);
    const b = opBattery(op), t = TARGETS.find((x) => x.id === orders[b].target);
    return t ? out.set(t.x, t.y, t.z) : brigade.of(b)[0].fallPoint(orders[b], out);
  };
  const opAimName = (op) => {
    if (opOnBarrage(op)) return 'the barrage';
    const b = opBattery(op), t = TARGETS.find((x) => x.id === orders[b].target);
    return t ? `${t.name.toLowerCase()} (${BATTERIES[b].name})` : `where ${BATTERIES[b].name}'s rounds will fall`;
  };
  const VIEWS = {
    // beside the observers in the basket of the kite balloon behind the brigade
    balloon: () => balloons.view(),
    // a gun's own views are in its own frame, so they follow it wherever it stands and whichever way it is laid
    ...Object.fromEntries(Object.values(specs).flatMap((s) => Object.keys(s.views)).map((k) => [k, () => {
      const v = (spec.views[k] || spec.views.overview)();
      return v.map((p) => P.site.localToWorld(p.clone()));
    }])),
    // behind your own battery and above it, from the left: the four emplacements, their aiming posts and
    // the detachments at work, with the ground towards the enemy beyond
    battery: () => {
      const c = layout.centres[P.battery], rot = new THREE.Matrix4().makeRotationY(P.yaw);
      return [c.clone().add(V3(-32, 11, 43).applyMatrix4(rot)), c.clone().add(V3(-3, 0, -7).applyMatrix4(rot))];
    },
    // the opening shot, behind the start screen: the battery high in the picture, clear of the card
    // (k: 0 to 1, the camera drifting slowly to the right)
    establish: (k = 0) => {
      const c = layout.centres[P.battery], rot = new THREE.Matrix4().makeRotationY(P.yaw);
      return [c.clone().add(V3(-36 + 18 * k, 16 - 2 * k, 52 + 4 * k).applyMatrix4(rot)), c.clone().add(V3(-14 + 8 * k, -2, 22).applyMatrix4(rot))];
    },
    // the whole brigade, high and from behind: at this scale guns are specks, so the batteries are labelled
    brigade: () => [V3(mid.x + 150, mid.y + 700, mid.z + 700), V3(mid.x + 150, mid.y, mid.z - 20)],   // off-centre to clear the panel
    // over the target, from a little short of it and to one side, as an observer would see the fall of shot
    target: () => {
      const T = aimPoint(), from = P.site.position;
      const t = TARGETS.find((x) => x.id === orders[P.battery].target);
      const look = t ? t.look : 70;
      const back = V3(from.x - T.x, 0, from.z - T.z).normalize(), side = V3(-back.z, 0, back.x);
      const eye = T.clone().addScaledVector(back, look * 3.0).addScaledVector(side, look * 1.3);
      return [eye.setY(Math.max(T.y, H(eye.x, eye.z)) + look * 0.85), T.clone().setY(T.y + 2)];
    },
    // the creeping barrage, from above and behind the infantry following it
    barrage: () => {
      const c = barrage.centre(), zi = barrage.infantryZ(c.x), x = c.x - 55, z = zi + 95;
      return [V3(x, Math.max(H(x, z), H(c.x, zi)) + 26, z), c.clone().setY(c.y + 4)];
    },
  };
  // Look-through views: the camera sits at an eye point on the gun and looks where its parent points.
  let EYES = {};
  const glassEye = new THREE.Object3D();
  // The dial sight, as it is used with aiming posts: its head turns right round, independently of the
  // gun, and its dial reads the angle it is turned through. Its line of sight is the gun's line turned by
  // that reading. So: with the posts on the cross-hair, the reading is the angle between the posts and the
  // gun's line of fire; to lay on a new line the layer changes the reading, and traverses the gun until the
  // posts are back on the cross-hair. (dial.r: radians, + to the left, as three.js turns.)
  const dial = { r: 0, pitch: 0, set: false };   // (set: turned onto the posts in this step)
  const postAim = new THREE.PerspectiveCamera();   // (a camera looks along its −z)
  scene.add(postAim);
  const _hd = new THREE.Vector3(), _hq = new THREE.Quaternion();
  // the gun being laid: your field gun, or your siege howitzer (its own posts, sight and frame)
  const layable = () => HV
    ? { posts: heavies.postsFor(HV.id), eye: HV.gun.anchors.sightEye, root: HV.gun.root, gun: HV.gun, x: HV.gun.root.position.x, z: HV.gun.root.position.z, zero: hbat.yaw, off: null }
    : { posts: emp.postsFor(P.id), eye: gun.sightEye, root: P.site, gun, x: P.x, z: P.z, zero: 0, off: P.offset };
  const gunHeading = () => { (HV ? HV.gun : gun).recoil.getWorldQuaternion(_hq); _hd.set(0, 0, -1).applyQuaternion(_hq); return Math.atan2(-_hd.x, -_hd.z); };
  const yawTo = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z));
  // turn the dial so the sight is on the far post (as the layer does when the posts are planted)
  const aimPosts = () => {
    const L = layable(), pp = L.posts; if (!pp) return;
    L.root.updateMatrixWorld(true);
    const eye = L.eye.getWorldPosition(new THREE.Vector3());
    dial.r = yawTo(eye, pp.far) - gunHeading();
    dial.pitch = Math.atan2(pp.far.y + 0.9 - eye.y, Math.hypot(pp.far.x - eye.x, pp.far.z - eye.z));
    dial.set = true;
  };
  const sightOnPosts = () => {
    layable().eye.getWorldPosition(postAim.position);
    postAim.rotation.set(dial.pitch, gunHeading() + dial.r, 0, 'YXZ');
    postAim.updateMatrixWorld(true);
    return postAim;
  };
  const buildEyes = () => {
    EYES = {};
    for (const [k, e] of Object.entries(spec.eyes)) EYES[k] = { ...e, eye: () => e.eye(gun), aim: () => e.aim(gun) };
    // field glasses from an observation ladder just behind the gun: from the ground, on flat country, a
    // trench 2,000 yds off is a hair-line on the horizon, which is why batteries observed from ladders,
    // trees and high ground
    if (OP) {
      // on a hilly map: from the observation post on the crest, standing in its trench
      EYES.downrange = { fov: state.glass.fov, near: 2, note: MAP.op.note, glasses: true };
      scene.add(glassEye);
      glassEye.position.copy(OP).setY(OP.y + 1.9);
      glassEye.updateMatrixWorld(true);
    } else {
      EYES.downrange = { fov: state.glass.fov, near: 2, note: 'Field glasses ×6, from a ladder 10 m up behind your gun · drag to look round · scroll to zoom', glasses: true };
      P.site.add(glassEye);
      glassEye.position.set(2.2, 10, 7);
    }
    // from one of the observation posts (state.op)
    // (field glasses look far off: the near plane well out, for the precision there; see fitNear)
    EYES.op = { fov: state.glass.fov, near: 2, note: '', glasses: true };
    // from the basket of the kite balloon behind the brigade, at the observer's field glasses
    EYES.balloonglass = { fov: state.glass.fov, near: 2, note: '', glasses: true };
    // the dial sight turned onto the gun's aiming posts (the tutorial): its direction is fixed when it is
    // turned on them (aimPosts), so that if the gun is shoved aside, the posts move in the picture
    // (the near plane a metre out: the dial sight's head stood above the shield, which in this model would
    // otherwise cut across a view turned this far round)
    EYES.posts = { eye: () => gun.sightEye, aim: sightOnPosts, fov: 10, near: 1.0, note: 'No. 7 Dial Sight, turned onto the aiming posts', kind: 'sight' };
  };
  const glassMode = () => state.camMode === 'downrange' || state.camMode === 'op' || state.camMode === 'balloonglass';
  // An observer looks with the naked eye (a wide view, as a man sees the ground) or through field glasses
  // (×6: a narrow view, the target brought six times nearer).
  const NAKED_FOV = 50;
  const glassFov = () => (state.glass.naked ? NAKED_FOV : state.glass.fov);
  const syncEyeButton = () => { $('btn-eye').innerHTML = (state.camMode === 'balloonglass' ? 'Back to the basket' : state.camMode === 'free' ? 'Lower the glasses' : state.glass.naked ? 'Field glasses' : 'Naked eye') + ' <kbd>G</kbd>'; };
  const setNaked = (naked) => {
    state.glass.naked = naked;
    syncEyeButton();
    if (!glassMode()) return;
    $('sightview').dataset.kind = naked ? 'open' : 'glasses';
    camera.fov = glassFov(); camera.updateProjectionMatrix();
    state.glassNote = '';
  };
  const eyeWord = () => (state.glass.naked ? 'naked eye' : `field glasses ×${(39 / state.glass.fov).toFixed(0)}`);
  function setCamMode(mode) {
    if (EYES[state.camMode] && !EYES[mode]) {
      camera.fov = 42; camera.near = 0.05; camera.updateProjectionMatrix();
      $('sightview').hidden = true;
      if (state.eyeBack) { camera.position.copy(state.eyeBack.pos); controls.target.copy(state.eyeBack.target); }
      state.eyeBack = null;
    }
    if (state.camMode === 'free' && mode !== 'free') {
      // hand back to the orbit camera, pivoting on a point a little ahead (the field glasses put away)
      if (state.fly.glass) { state.fly.glass = false; $('sightview').hidden = true; camera.fov = 42; camera.updateProjectionMatrix(); }
      $('freehud').hidden = true;
      $('btn-free').classList.remove('on');
      document.body.classList.remove('flying');
      const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(15).add(camera.position);
      ahead.y = Math.max(H(ahead.x, ahead.z) + 0.3, Math.min(ahead.y, camera.position.y));
      controls.target.copy(ahead);
    }
    if (state.camMode === 'shell' && mode !== 'shell') {
      shellMark.visible = false;
      camera.fov = 42; camera.updateProjectionMatrix();
      $('shellhud').hidden = true;
    }
    state.camMode = mode;
    // looking through the sights (or down the bore), the men at your own gun would be in the way
    crew.hidden.clear();
    if ((EYES[mode] && !EYES[mode].glasses) || tutFocus) crew.hide(P, true);
    $('op-log').hidden = mode !== 'op';
    document.querySelectorAll('[data-op]').forEach((b) => b.classList.toggle('on', mode === 'op' && !!state.op && b.dataset.op === state.op.id));
    if (mode === 'op') renderOpLog();
    if (mode === 'shell') {
      camera.fov = 58; camera.updateProjectionMatrix();
      $('shellhud').hidden = false;
    }
    if (mode === 'free') {
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      state.fly = { yaw: e.y, pitch: e.x, speed: state.fly ? state.fly.speed : 10, vel: new THREE.Vector3(), glide: null, shown: '', glass: false };
      $('freehud').hidden = false;
      $('btn-free').classList.add('on');
      document.body.classList.add('flying');
      controls.autoRotate = false; $('btn-cinema').classList.remove('on');
      freeHud();
    }
    controls.enabled = mode === 'orbit';
    document.querySelectorAll('[data-view]').forEach((b) => { if (b.dataset.view !== 'cinema') b.classList.toggle('on', b.dataset.view === mode); });
    if (EYES[mode]) {
      const e = EYES[mode];
      if (!state.eyeBack) state.eyeBack = { pos: camera.position.clone(), target: controls.target.clone() };
      $('sightview').hidden = false;
      $('sightview').dataset.kind = e.glasses ? (state.glass.naked ? 'open' : 'glasses') : (e.kind || mode);
      $('sight-name').textContent = e.note;
      if (e.glasses) { state.glass.yaw = state.glass.pitch = 0; state.glassNote = ''; }
      camera.fov = e.glasses ? glassFov() : e.fov; camera.near = e.near; camera.updateProjectionMatrix();
    }
    $('btn-eye').hidden = !(EYES[mode] && EYES[mode].glasses);
    syncEyeButton();
  }
  // Field glasses in the free camera (G): ×6 to begin with, as the observers' were, the view narrowed to
  // the glasses' field and turned more finely as you drag; scroll to zoom them. G or Esc lowers them.
  function freeGlass(on) {
    const f = state.fly;
    if (!f || state.camMode !== 'free') return;
    f.glass = on;
    $('sightview').hidden = !on;
    $('freehud').hidden = on;
    $('btn-eye').hidden = !on;
    if (on) $('sightview').dataset.kind = 'glasses';
    camera.fov = on ? state.glass.fov : 42; camera.updateProjectionMatrix();
    syncEyeButton();
    f.shown = '';
    freeHud();
  }
  // the camera's previous mode is left before entering a new eye view
  async function lookThrough(mode) {
    if (mode === 'bore') {
      if (P.live || P.spentCase) caption('A round is in the chamber — the case base blocks the bore', 3);
      else if (gun.breechT < 0.99 && !P.busy) { caption('Opening the breech', 1.6); P.toggleBreech(); }
    }
    setCamMode(mode);
  }
  function followShell(s) {
    state.followed = s;
    state.followKind = s.kindLabel || 'Shell';
    state.followGraze = !!s.graze;
    state.followFrom = s.from || new THREE.Vector3();
    state.followBack = { pos: camera.position.clone(), target: controls.target.clone() };
    setCamMode('shell');
    state.followT = 0;
  }

  // ---------------- choosing the gun you drill ----------------
  const sitesNear = (p) => brigade.pieces.filter((q2) => Math.hypot(q2.x - p.x, q2.z - p.z) < 135).map((q2) => ({ x: q2.x, z: q2.z, yaw: q2.yaw }));
  const placeGrass = () => env.placeGrass(P.x, P.z, P.yaw, sitesNear(P));
  let STEPS = [], LAY_STEPS = [];   // the steps showing: the laying tutorial's, or the fire mission's
  function selectPiece(id, { fly = true } = {}) {
    const np = brigade.byId(id);
    if (!np) return;
    if (np === P) {   // (back from the siege battery to the gun you were with)
      if (HV) { leaveHeavy(); syncPanel(); placeGrass(); if (fly) flyTo(...VIEWS.overview(), 1.8); caption(`You are now with ${NATION.id === 'british' ? '' : 'the '}${pieceIn(P.battery, P.no)}`, 2.4); const url = new URL(location.href); url.searchParams.set('gun', P.id); history.replaceState(null, '', url); }
      return;
    }
    const fromHeavy = !!HV;
    leaveHeavy();
    if (tut.open) closeTutorial();
    if (state.camMode !== 'orbit') setCamMode('orbit');
    let rel = null;
    if (P) {
      if (gun.cutaway) { gun.setCutaway(false); brigade.setOwnMeshes(P, false); $('btn-cutaway').classList.remove('on'); }
      // keep the camera in the same place relative to the gun, if it is near enough to be looking at it
      if (fly && !fromHeavy && camera.position.distanceTo(P.site.position) < 60) {
        rel = { pos: P.site.worldToLocal(camera.position.clone()), tgt: P.site.worldToLocal(controls.target.clone()) };
      }
    }
    const first = !P;
    P = np; gun = P.gun; spec = P.spec;
    setupPage(spec, P);
    buildPartLabels();
    refreshLabels();
    buildEyes();
    LAY_STEPS = spec.steps({ setDefl, setAOS, setRange, setCharge, rangeMax, waitLaid, sched, tut, closeTutorial: () => closeTutorial(), fireWithCam });
    document.querySelector('[data-start="lay"] span').textContent = `${LAY_STEPS.length} steps`;
    STEPS = LAY_STEPS;
    placeGrass();
    syncPanel();
    if (airNoteHook) airNoteHook();
    updateBreechButton();
    arc.key = '';
    if (rel) flyTo(P.site.localToWorld(rel.pos), P.site.localToWorld(rel.tgt), 1.6);
    else if (fly && !first) flyTo(...VIEWS.overview(), 1.8);
    if (!first) caption(`You are now with ${NATION.id === 'british' ? '' : 'the '}${pieceIn(P.battery, P.no)}`, 2.4);
    const url = new URL(location.href); url.searchParams.set('gun', P.id); history.replaceState(null, '', url);
  }

  // ---------------- UI ----------------
  btnFire.addEventListener('click', () => fireOrder());
  $('chk-rapid').addEventListener('change', (e) => { if (e.target.checked) sectionFire(); });
  $('ammo-shrapnel').addEventListener('click', () => applyOrders({ ammo: 'shrapnel' }));
  $('ammo-he').addEventListener('click', () => applyOrders({ ammo: 'he' }));
  $('ammo-gas').addEventListener('click', () => applyOrders({ ammo: 'gas' }));
  $('sl-range').addEventListener('input', (e) => applyOrders({ yds: parseFloat(e.target.value), ground: true }));
  $('sl-aos').addEventListener('input', (e) => applyOrders({ aos: parseFloat(e.target.value) }));
  $('sl-trav').addEventListener('input', (e) => applyOrders({ defl: parseFloat(e.target.value) }));
  {
    const sel = $('sel-target');
    const groups = {};
    for (const t of TARGETS) {
      if (!groups[t.group]) { groups[t.group] = document.createElement('optgroup'); groups[t.group].label = t.group; sel.appendChild(groups[t.group]); }
      const o = document.createElement('option'); o.value = t.id; o.textContent = t.pick || t.name; groups[t.group].appendChild(o);
    }
    const mixed = document.createElement('option'); mixed.value = 'mixed'; mixed.textContent = 'Batteries on different targets'; mixed.hidden = true;
    sel.prepend(mixed);
    sel.addEventListener('change', () => {
      if (sel.value === 'mixed') { syncPanel(); return; }
      if (sel.value === 'mine' && !markMine(unitBats().map((b) => ({ x: layout.centres[b].x, z: layout.centres[b].z, name: BATTERIES[b].name })))) { syncPanel(); return; }
      applyOrders({ target: sel.value });
      const t = TARGETS.find((x) => x.id === sel.value);
      if (t) {
        const out = unitBats().filter((b) => orders[b].mapYds > reach(b));
        caption(`${state.scope === 'brigade' ? 'Brigade' : BATTERIES[P.battery].name}: target ${t.name.toLowerCase()} — ${t.ammo === 'he' ? 'H.E.' : 'shrapnel'}`
          + (out.length ? ` · out of range for ${out.map((b) => BATTERIES[b].name).join(', ')}` : ''), out.length ? 4.5 : 3);
      }
    });
  }
  {
    const seg = $('charge-seg');
    specs.how45.charges.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = c.name;
      b.dataset.charge = String(i);
      const title = () => { b.title = `Charge ${c.name}: ${fmtSpeed(c.mv)}, up to ${fmtRange(c.maxYds)}`; };
      title(); units.onChange(title);
      b.addEventListener('click', () => applyOrders({ charge: i }));
      seg.appendChild(b);
    });
  }
  // the fire bar folds down to its Fire button (remembered)
  const foldFire = (on) => {
    $('firebar').classList.toggle('folded', on);
    const b = $('fb-fold'); b.textContent = on ? '▴' : '▾'; b.setAttribute('aria-expanded', String(!on));
    b.title = on ? 'Open the fire controls: battery, gun, who fires' : 'Fold the fire controls down to the Fire button';
    try { localStorage.setItem('qf.firebar', on ? 'folded' : 'open'); } catch (e) { /* storage unavailable */ }
  };
  $('fb-fold').addEventListener('click', () => foldFire(!$('firebar').classList.contains('folded')));
  try { if (localStorage.getItem('qf.firebar') === 'folded') foldFire(true); } catch (e) { /* storage unavailable */ }
  document.querySelectorAll('[data-scope]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.scope === 'brigade' && HV) selectPiece(P.id, { fly: false });   // (the brigade is the field batteries)
    state.scope = b.dataset.scope; syncPanel();
  }));
  // the interval for battery fire
  const syncInterval = () => document.querySelectorAll('[data-interval]').forEach((b) => { const on = +b.dataset.interval === state.interval; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  document.querySelectorAll('[data-interval]').forEach((b) => b.addEventListener('click', () => { state.interval = +b.dataset.interval; syncInterval(); syncPanel(); }));
  syncInterval();
  document.querySelectorAll('[data-bde]').forEach((b) => b.addEventListener('click', () => {
    state.bde[b.dataset.bde] = !state.bde[b.dataset.bde];
    if (!BATTERY_IDS.some((x) => state.bde[x])) state.bde[b.dataset.bde] = true;   // at least one
    syncPanel();
  }));
  // the one place a gun, a battery or the whole brigade is chosen: the fire bar. Choosing there (or a battery
  // on the fire plan) carries the camera along only while you are at the gun.
  document.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => selectAny(b.dataset.pick, { fly: where === 'gun' })));

  const updateBreechButton = () => { $('btn-breech').innerHTML = ((HV ? HV.gun.breechT > 0.5 : gun.breechT > 0.5) ? 'Close breech' : 'Open breech') + ' <kbd>B</kbd>'; };
  // the breech of your gun, or of your siege howitzer (between rounds: while it is loading, No. 2 works it)
  const toggleBreech = () => {
    if (!HV) { P.toggleBreech(); return; }
    const d = HV.drill;
    if (d.waiting) { caption('Unloaded, the breech open. Order a round, and the detachment will load it', 2.8); return; }
    if (!d.ready) { caption('The detachment is loading: No. 2 works the breech', 2.4); return; }
    d.manualOpen = !d.manualOpen; d.sfx(d.manualOpen ? 'breechOpen' : 'breechClose');
    caption(d.manualOpen ? 'Breech open. It is loaded: the cartridge fills the chamber, its red igniter towards you, the shell rammed home beyond it' : 'Breech closed', 3.2);
    updateBreechButton();
  };
  $('btn-breech').addEventListener('click', toggleBreech);
  const tog = (id, fn) => $(id).addEventListener('click', (e) => { const on = !e.currentTarget.classList.contains('on'); e.currentTarget.classList.toggle('on', on); fn(on); });
  // the gun in cutaway is drawn from its own meshes, whose materials are sectioned
  tog('btn-cutaway', (on) => {
    if (HV) {
      if (!HV.gun.setCutaway) { $('btn-cutaway').classList.remove('on'); return; }
      hbat.instancer.setOwn(hbat.pieces.indexOf(HV), on); HV.gun.setCutaway(on); heavies.moved(HV); return;
    }
    brigade.setOwnMeshes(P, on); gun.setCutaway(on); P.touched = true; refreshLabels();
  });
  tog('btn-labels', (on) => { state.labels = on; refreshLabels(); });
  tog('btn-slow', (on) => { state.slow = on; setTimeScale(); });
  tog('btn-cinema', (on) => { controls.autoRotate = on; if (on) setCamMode('orbit'); });
  // Sound is on unless turned off (remembered in this browser). A browser lets a page make sound only
  // after the first click or key press, so it starts then.
  state.sound = (() => { try { return localStorage.getItem('qf.sound') !== 'off'; } catch (e) { return true; } })();
  const setSound = async (on) => {
    state.sound = on;
    try { localStorage.setItem('qf.sound', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
    $('btn-sound').classList.toggle('on', on);
    if (on) await audio.enable(); else audio.disable();
  };
  $('btn-sound').addEventListener('click', () => setSound(!state.sound));
  $('btn-sound').classList.toggle('on', state.sound);
  {
    const first = () => { window.removeEventListener('pointerdown', first, true); window.removeEventListener('keydown', first, true); if (state.sound) audio.enable(); };
    window.addEventListener('pointerdown', first, true); window.addEventListener('keydown', first, true);
  }
  $('chk-shellcam').addEventListener('change', (e) => { state.shellCam = e.target.checked; });
  // units: imperial (yards, feet, ft/s, mph) or metric, kept in this browser
  {
    const show = () => document.querySelectorAll('[data-units]').forEach((b) => { const on = (b.dataset.units === 'metric') === units.metric; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    document.querySelectorAll('[data-units]').forEach((b) => b.addEventListener('click', () => units.set(b.dataset.units === 'metric')));
    units.onChange(() => {
      show();
      for (const o of targetLabels) { const tt = o.userData.target; o.element.innerHTML = `${tt.name}<small>${localize(tt.sub)}</small>`; }
      infantry.onChange();
      arc.key = ''; if (arc.on) updateArc();
      if (state.camMode === 'free') freeHud();
      syncPanel();
    });
    show();
  }
  // the creeping barrage
  $('btn-barrage').addEventListener('click', () => {
    if (barrage.on) { barrage.stop(); relayBarrageGuns(); caption('Barrage stopped. The guns go back to their own orders.', 3); }
    else {
      barrage.start();
      caption(`Zero: the barrage comes down on the ${ENEMY} front trench · ${ROUNDS_PER_MIN} rounds a minute from each 18-pr, each on ${LANE_YDS} yds of front`, 4.5);
    }
    syncBarrage();
  });
  $('btn-barrage-reset').addEventListener('click', () => { const was = barrage.on; barrage.reset(); if (was) relayBarrageGuns(); syncBarrage(); });
  $('btn-barrage-view').addEventListener('click', () => { setCamMode('orbit'); flyTo(...VIEWS.barrage(), 2.2); });
  document.querySelectorAll('[data-lift]').forEach((b) => b.addEventListener('click', () => { barrage.lift = +b.dataset.lift; syncBarrage(); }));
  document.querySelectorAll('[data-every]').forEach((b) => b.addEventListener('click', () => { barrage.every = +b.dataset.every; syncBarrage(); }));
  document.querySelectorAll('[data-ff]').forEach((b) => b.addEventListener('click', () => { state.ff = +b.dataset.ff; setTimeScale(); syncBarrage(); }));
  // the observation posts
  {
    const box = $('op-pick');
    for (const op of OPS) {
      const b = document.createElement('button');
      b.textContent = op.name; b.title = `${op.name}: ${op.note}`; b.dataset.op = op.id;
      b.addEventListener('click', () => { state.op = op; setCamMode('op'); document.querySelectorAll('[data-op]').forEach((x) => x.classList.toggle('on', x === b)); });
      box.appendChild(b);
    }
    $('op-sec').hidden = !OPS.length;
  }
  // the time of day and the weather
  {
    state.tod = MAP.startClock || 7.5;
    $('sky-date').textContent = MAP.date.label;
    $('sl-tod').addEventListener('input', (e) => { state.tod = parseFloat(e.target.value); applySky(); });
    document.querySelectorAll('[data-rate]').forEach((b) => b.addEventListener('click', () => { state.todRate = +b.dataset.rate; syncSky(); }));
    const wp = $('weather-pick');
    for (const id of WEATHER_IDS) {
      const b = document.createElement('button');
      b.textContent = WEATHER[id].name; b.dataset.weather = id; b.title = WEATHER[id].note;
      b.addEventListener('click', () => { state.weather = id; applySky(); syncSky(); });
      wp.appendChild(b);
    }
    applySky(); syncSky();
  }
  // ---------------- the air and the wind ----------------
  // The weather sets them for the map's season and the time of day (src/air.js), until you move one of
  // the sliders; choosing a weather again hands them back. The air's density and the charges'
  // temperature change how far the shells go; the guns allow for them, as for the wind, from the
  // weather reports (Corrections of the moment). Cold, still air also holds the smoke low and long.
  const CLIMATE = MAP.climate || (MAP.summer ? { tempF: 63, swing: 9 } : { tempF: 44, swing: 7 });
  const fmtTemp = (f) => (units.metric ? `${Math.round((f - 32) * 5 / 9)}°C` : `${Math.round(f)}°F`);
  const fmtBaro = (inHg) => (!units.metric ? `${inHg.toFixed(2)} in` : NATION.id === 'french' ? `${Math.round(inHg * 25.4)} mm` : `${Math.round(inHg * 33.8639)} mb`);   // (the French barometer in millimetres)
  const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const airState = { manual: false, tempKey: null };
  const airNote = () => {
    if (!P) return;
    // what the day does to an uncorrected round from your gun, at its present range (or 3,000 yds)
    const o = P.orders || orders[P.battery], ci = P.type === 'how45' ? o.charge : 0, nat = o.ammo === 'shrapnel' ? 'shrapnel' : 'he';
    const yds = Math.min(o.yds > 500 ? o.yds : 3000, P.bal.rangeMax(ci, nat) - 50), qe = P.bal.yardsToQE(yds, ci, nat);
    const T = P.bal.fly(qe, ci, 0), A = P.bal.fly(qe, ci, 0, AIR.mvF, 0, 0, 0.02, AIR.rho);
    const d = (Math.hypot(A.x, A.z) - Math.hypot(T.x, T.z)) * PER_M, dmv = (AIR.mvF - 1) * P.spec.charges[ci].mv;
    const dens = Math.round((AIR.rho - 1) * 100);
    $('air-note').innerHTML = `The air is ${dens === 0 ? 'at the standard density' : `${Math.abs(dens)}% ${dens > 0 ? 'denser' : 'thinner'} than standard`}, and the charges ${Math.abs(dmv) < 1 ? 'burn as standard' : `give ${fmtSpeed(Math.abs(dmv))} ${dmv < 0 ? 'less' : 'more'}`}. `
      + `Uncorrected, for the air alone, a round from ${P.id} at ${fmtYds(yds)} would fall <span>${Math.abs(d) < 12 ? 'about right' : `${fmtYds(Math.abs(d)).replace(/^0 /, '')} ${d < 0 ? 'short' : 'over'}`}</span>`
      + `${cond.correct ? '; the guns are laid to allow for it.' : '. <b>Corrections are off</b>: the guns are laid by the table as it stands.'}`;
    syncMoment();
  };
  const syncAirUI = () => {
    $('sl-temp').value = String(AIR.tempF); $('v-temp').textContent = fmtTemp(AIR.tempF);
    $('sl-baro').value = String(AIR.inHg); $('v-baro').textContent = fmtBaro(AIR.inHg);
    $('sl-wspd').value = String(Math.round(wind.meanMph)); $('v-wspd').textContent = wind.meanMph < 1 ? 'calm' : fmtWind(wind.meanMph);
    $('sl-wdir').value = String(wind.meanFrom); $('v-wdir').textContent = COMPASS[Math.round((((wind.meanFrom % 360) + 360) % 360) / 22.5) % 16];
    document.querySelectorAll('[data-gusty]').forEach((b) => { const on = +b.dataset.gusty === wind.gusty; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    $('btn-correct').classList.toggle('on', cond.correct);
    airNote();
  };
  // the air has changed: the shells fly through it at once; the guns are re-laid for it (the report)
  const applyAir = (tempF, inHg) => {
    setAir(tempF, inHg);
    cond.airReported = { rho: AIR.rho, mvF: AIR.mvF };
    // smoke: cold, still air holds it low and long (an inversion); heat lifts and thins it
    const still = wind.meanMph < 5 && tempF < 50 ? 0.7 : 1;
    fx.smoke.rise = THREE.MathUtils.clamp(0.55 + (tempF - 30) / 80, 0.5, 1.5) * still;
    fx.smoke.ageing = THREE.MathUtils.clamp(1 - (55 - tempF) / 140, 0.7, 1.3);
    brigade.relayAll(); if (heavies) heavies.relay();
    syncAirUI();
  };
  // from the weather, unless you have set it yourself (and only when the rounded temperature changes)
  const airFromWeather = (force = false) => {
    if (airState.manual && !force) return;
    const w = weatherAir(state.weather, CLIMATE, state.tod);
    const key = `${w.tempF}|${w.inHg}`;
    if (force) { airState.manual = false; wind.set(w.mph, wind.meanFrom); }
    if (key !== airState.tempKey || force) { airState.tempKey = key; applyAir(w.tempF, w.inHg); }
  };
  $('sl-temp').addEventListener('input', (e) => { airState.manual = true; applyAir(+e.target.value, AIR.inHg); });
  $('sl-baro').addEventListener('input', (e) => { airState.manual = true; applyAir(AIR.tempF, +e.target.value); });
  $('sl-wspd').addEventListener('input', (e) => { wind.set(+e.target.value, wind.meanFrom); cond.reported.copy(wind.aloft); brigade.relayAll(); if (heavies) heavies.relay(); applyAir(AIR.tempF, AIR.inHg); });
  $('sl-wdir').addEventListener('input', (e) => { wind.set(wind.meanMph, +e.target.value); cond.reported.copy(wind.aloft); brigade.relayAll(); if (heavies) heavies.relay(); syncAirUI(); });
  document.querySelectorAll('[data-gusty]').forEach((b) => b.addEventListener('click', () => { wind.gusty = +b.dataset.gusty; syncAirUI(); }));
  $('btn-correct').addEventListener('click', () => {
    cond.correct = !cond.correct; brigade.relayAll(); if (heavies) heavies.relay(); syncAirUI();
    caption(cond.correct ? 'Corrections of the moment: the guns allow for the wind and the air' : 'Corrections off: the guns are laid by the range table alone', 2.6);
  });
  document.querySelectorAll('[data-weather]').forEach((b) => b.addEventListener('click', () => airFromWeather(true)));
  units.onChange(syncAirUI);
  airFromWeather(true);
  airHook = () => airFromWeather();
  airNoteHook = airNote;
  syncBarrage();
  $('btn-reform').addEventListener('click', () => { infantry.reform(); caption('A fresh company has come up the track', 2.4); });
  const setCrews = (on, init = false) => {
    state.crews = on; crew.setVisible(on); if (heavyCrew) heavyCrew.setVisible(on);
    if (!init) refreshLabels();
    $('btn-crews').classList.toggle('on', on);
    try { localStorage.setItem('qf.crews', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  };
  $('btn-crews').addEventListener('click', () => setCrews(!state.crews));
  const setSpeech = (on) => {
    state.speech = on;
    $('btn-speech').classList.toggle('on', on);
    try { localStorage.setItem('qf.speech', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  };
  $('btn-speech').addEventListener('click', () => setSpeech(!state.speech));
  setSpeech(state.speech);
  setCrews(state.crews, true);
  $('btn-eye').addEventListener('click', () => (state.camMode === 'balloonglass' ? toBasket() : state.camMode === 'free' ? freeGlass(false) : setNaked(!state.glass.naked)));
  // The kite balloon: beside its basket (the Balloon view), G (or the readout's button) puts you at the
  // observer's field glasses, and G again steps back out beside the basket, wherever it has got to.
  function toBasket() {
    setCamMode('orbit');
    const [p, t] = balloons.view();
    camera.position.copy(p); controls.target.copy(t); controls.update();
  }
  const nearBasket = () => state.camMode === 'orbit' && balloons.status(camera.position).near < 60;
  $('balloonhud').addEventListener('click', (e) => { if (e.target.closest('button')) { state.glass.naked = false; lookThrough('balloonglass'); } });
  const setMapLabels = (on) => {
    state.mapLabels = on;
    $('btn-maplabels').classList.toggle('on', on);
    try { localStorage.setItem('qf.mapLabels', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  };
  $('btn-maplabels').addEventListener('click', () => setMapLabels(!state.mapLabels));
  setMapLabels(state.mapLabels);
  // The war along the rest of the front, in the sectors either side of the brigade's: smoke going up
  // from places burning on the enemy's side, and now and then a shell bursting on the trenches, from
  // other batteries (and the enemy's). Nothing here is the brigade's doing, so none of it is in its
  // sector, the width of its targets and a margin either side: the brigade's own fire leaves no fires
  // burning, and an observer must never take these bursts for his own rounds. They are only seen and heard.
  const SECTOR = (() => {
    const xs = TARGETS.map((t) => t.x);
    return { x0: Math.min(...xs) - 450, x1: Math.max(...xs) + 450 };
  })();
  // a point on the front beyond the sector: side −1 (left) or +1 (right), out: metres past its edge
  const beyondSector = (side, out) => THREE.MathUtils.clamp(side < 0 ? SECTOR.x0 - out : SECTOR.x1 + out, -3300, 3300);
  const PLUMES = (() => {
    const pts = [], at = (x, z) => new THREE.Vector3(x, H(x, z), z);
    for (const [side, out, line] of [[-1, 150, zGerman], [-1, 700, zSupport], [-1, 1300, zGerman], [1, 250, zGerman], [1, 850, zSupport], [1, 1400, zGerman]]) {
      const x = beyondSector(side, out); pts.push(at(x, line(x) - 30 - Math.random() * 120));
    }
    return pts;
  })();
  let warT = 6, flareT = 1, dustLogT = 0, farCollected = false;
  const warElsewhere = (dt) => {
    // at night, flares go up all along the line: the sentries on both sides watching no man's land
    // (most from the enemy's trenches, some on parachutes). Off unless chosen in Settings, or shown in
    // the night tour.
    if (((state.flares && state.war) || nightDemo.flares) && env.sky.L.day < 0.3) {
      flareT -= dt;
      if (flareT <= 0) {
        flareT = 0.8 + Math.random() * 3.5;
        const x = layout.mid.x + (Math.random() - 0.5) * 4400, theirs = Math.random() < 0.7;
        const z = theirs ? zGerman(x) + 3 : zBritish(x) - 3, toward = theirs ? 1 : -1;
        fx.flare(new THREE.Vector3(x, H(x, z) + 1.5, z), new THREE.Vector3((Math.random() - 0.5) * 6, 44 + Math.random() * 12, toward * (7 + Math.random() * 8)), theirs && Math.random() < 0.25);
      }
    }
    if (!state.war) return;
    warT -= dt;
    if (warT > 0) return;
    warT = 3 + Math.random() * Math.random() * 16;
    const side = Math.random() < 0.5 ? -1 : 1, x = beyondSector(side, 100 + Math.random() * 1100);
    // most on the enemy's trenches; some on the British line, the enemy's guns answering
    const theirs = Math.random() < 0.7;
    const z = theirs ? zGerman(x) - Math.random() * 500 : zBritish(x) + Math.random() * 220;
    const pos = new THREE.Vector3(x, H(x, z), z), big = Math.random() < 0.25;
    fx.groundBurst(pos, big ? 1.2 : 0.7, true);
    audio.burst(pos, big ? 'he45' : 'he18');
    // (now and then a salvo: two or three more close by, a second or two apart)
    if (Math.random() < 0.3) for (let i = 1; i <= 2; i++) sched.wait(i * (1 + Math.random())).then(() => { const q = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 60, 0, (Math.random() - 0.5) * 60)); q.y = H(q.x, q.z); fx.groundBurst(q, 0.7, true); audio.burst(q, 'he18'); });
  };
  const setWar = (on) => {
    state.war = on;
    fx.setPlumes(on ? [...PLUMES, ...verdun.plumes] : []);   // (and the town burning: src/town.js)
    $('btn-war').classList.toggle('on', on);
    try { localStorage.setItem('qf.war', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  };
  $('btn-war').addEventListener('click', () => setWar(!state.war));
  setWar(state.war);
  const setFlares = (on) => {
    state.flares = on;
    $('btn-flares').classList.toggle('on', on);
    try { localStorage.setItem('qf.flares', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  };
  $('btn-flares').addEventListener('click', () => setFlares(!state.flares));
  setFlares(state.flares);
  const setPeople = (on, init = false) => {
    state.people = on;
    if (!init) refreshLabels();
    $('btn-people').classList.toggle('on', on);
    try { localStorage.setItem('qf.people', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  };
  $('btn-people').addEventListener('click', () => { setPeople(!state.people); });
  setPeople(state.people, true);
  $('chk-arc').addEventListener('change', (e) => setArc(e.target.checked));
  document.querySelectorAll('[data-view]').forEach((b) => {
    const v = b.dataset.view;
    if (v === 'cinema') return;
    b.addEventListener('click', () => {
      if (HV) {
        const hv = heavyView(v); if (hv) { setCamMode('orbit'); flyTo(...hv, v === 'target' ? 2.2 : 1.4, HVIEWS[v] ? 36 : 42); return; }
        if (v === 'bore') {
          const d = HV.drill;
          if (d.ready && !d.manualOpen) { toggleBreech(); }
          else if (!d.ready && HV.gun.breechT < 0.5) caption('The breech is shut: the detachment is loading', 2.4);
          setCamMode('bore'); return;
        }
      }
      if (EYES[v]) { lookThrough(v); return; }
      setCamMode('orbit');
      flyTo(...VIEWS[v](), v === 'target' || v === 'brigade' || v === 'barrage' || v === 'balloon' ? 2.2 : 1.4);
    });
  });
  // ---------------- the controls ----------------
  // The scene has the screen. The dock at the foot says where you are looking from (at your gun, observing
  // from away, or the free camera) and opens one panel at a time (keys 1–5); the fire bar stays at hand; the
  // Menu, top right, holds what is seldom wanted and a finder for any control. H hides all of it.
  const PANELS = { gun: 'Your gun', observe: 'Observe', plan: 'Fire plan', sky: 'Time and weather' };
  const DOCK_KEYS = ['gun', 'observe', 'free', 'plan', 'sky'];
  let openPane = null;
  const showPanel = (t) => {
    openPane = t && t !== openPane ? t : null;
    $('panel').hidden = !openPane;
    $('panel').classList.toggle('wide', openPane === 'plan');
    document.body.classList.toggle('plan-open', openPane === 'plan');
    if (openPane === 'plan' && fplan) requestAnimationFrame(() => fplan.draw());
    document.querySelectorAll('[data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === openPane); b.setAttribute('aria-expanded', String(b.dataset.tab === openPane)); });
    document.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== openPane; });
    if (openPane) $('pop-title').textContent = PANELS[openPane];
  };
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.tab)));
  $('pop-close').addEventListener('click', () => showPanel(null));
  // where you are looking from, marked on the dock: at the gun (close to it, or through its sights), observing
  // (the battery, the line, the target, a post, the balloon), or the free camera. A panel for the one you
  // left gives way to the one for where you are.
  let where = '';
  const syncWhere = () => {
    const m = state.camMode, root = HV ? HV.gun.root.position : P && P.site.position;
    const w = m === 'free' ? 'free' : m === 'op' || m === 'downrange' ? 'observe' : EYES[m] || m === 'bore' ? 'gun'
      : m === 'shell' ? where : root && controls.target.distanceTo(root) < 45 && camera.position.distanceTo(root) < 60 ? 'gun' : 'observe';
    if (w === where) return;
    where = w;
    document.querySelectorAll('[data-where]').forEach((b) => b.classList.toggle('here', b.dataset.where === w));
    if ((openPane === 'gun' && w === 'observe') || (openPane === 'observe' && w === 'gun')) showPanel(w);
  };
  setInterval(syncWhere, 250);
  // the Menu: the guided tours, Compare, keys, the map, units and sound, and a finder for every control
  const menu = $('menu');
  const showMenu = (on) => {
    menu.hidden = !on; $('btn-menu').setAttribute('aria-expanded', String(on)); $('btn-menu').classList.toggle('on', on);
    if (on) { $('find').value = ''; findControls(''); setTimeout(() => $('find').focus(), 0); }
  };
  $('btn-menu').addEventListener('click', () => showMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('.menu-item')) showMenu(false); });
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('#menu-wrap')) showMenu(false); });
  // Find a control: every button and choice in the panels, the fire bar and the menu, by its name or its
  // tooltip; choosing one opens its panel and points to it (it is not pressed for you)
  const placeOf = (el) => {
    if (el.classList.contains('tour')) return { where: 'Menu · Guided tours' };
    const pane = el.closest('[data-pane]');
    return pane ? { pane: pane.dataset.pane, where: PANELS[pane.dataset.pane] } : el.closest('#firebar') ? { where: 'Fire bar (bottom right)' } : el.closest('#dock') ? { where: 'Dock' } : { where: 'Menu' };
  };
  const nameOf = (el) => {
    if (el.tagName === 'SELECT' || el.type === 'range') { const lab = el.closest('.yg-row, .slider, section'); const k = lab && lab.querySelector('.k, .slabel span, h3'); return (k ? k.textContent : el.getAttribute('aria-label') || '').trim(); }
    if (el.type === 'checkbox') return el.closest('label').textContent.trim();
    const c = el.cloneNode(true); c.querySelectorAll(el.classList.contains('tour') ? 'kbd, small, span' : 'kbd, small').forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const usable = (el) => {
    if (el.closest('.hidden-chk, #menu .menu-body ~ *')) return false;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.dataset && n.dataset.pane) break;
      if (n.hidden || n.id === 'find-results') return false;
    }
    const heavy = document.body.classList.contains('heavy-mode');
    return !(heavy ? el.closest('[data-field]') : el.closest('[data-heavy]'));
  };
  function findControls(q) {
    const box = $('find-results'); box.innerHTML = '';
    q = q.trim().toLowerCase(); menu.classList.toggle('finding', !!q);
    if (!q) return;
    const els = [...document.querySelectorAll('#panel button, #panel select, #panel input, #firebar button, #firebar input, #dock button, #menu .menu-body button, #menu select')]
      .filter((el) => el.id !== 'pop-close' && usable(el));
    const hits = [];
    for (const el of els) {
      const name = nameOf(el); if (!/[a-z]/i.test(name)) continue;
      const hay = `${name} ${el.title || ''} ${el.closest('[aria-label]')?.getAttribute('aria-label') || ''} ${el.closest('section')?.querySelector('h3')?.textContent || ''}`.toLowerCase();
      const at = name.toLowerCase().indexOf(q);
      if (at < 0 && !hay.includes(q)) continue;
      hits.push({ el, name, score: at === 0 ? 0 : at > 0 ? 1 : 2 });
    }
    hits.sort((a, b) => a.score - b.score);
    for (const h of hits.slice(0, 8)) {
      const p = placeOf(h.el), b = document.createElement('button');
      b.className = 'find-hit'; b.setAttribute('role', 'option');
      b.innerHTML = `<b></b><small></small>`; b.querySelector('b').textContent = h.name; b.querySelector('small').textContent = p.where;
      b.addEventListener('click', () => {
        if (p.pane) { showMenu(false); if (openPane !== p.pane) showPanel(p.pane); }
        else if (p.where !== 'Menu') showMenu(false);
        requestAnimationFrame(() => {
          h.el.scrollIntoView({ block: 'nearest' });
          const d = h.el.closest('details'); if (d) d.open = true;
          h.el.classList.add('found'); h.el.focus({ preventScroll: true });
          setTimeout(() => h.el.classList.remove('found'), 2500);
        });
      });
      box.appendChild(b);
    }
    if (!hits.length) box.innerHTML = '<p class="find-none">Nothing by that name.</p>';
  }
  $('find').addEventListener('input', (e) => findControls(e.target.value));
  $('find').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const b = $('find-results').querySelector('.find-hit'); if (b) b.click(); }
    else if (e.key === 'Escape') showMenu(false);
    else if (e.key === 'ArrowDown') { e.preventDefault(); const b = $('find-results').querySelector('.find-hit'); if (b) b.focus(); }
  });
  const showHelp = (on) => { $('helpbox').hidden = !on; };
  $('btn-help').addEventListener('click', () => showHelp($('helpbox').hidden));
  $('help-close').addEventListener('click', () => showHelp(false));
  const setClean = (on) => {
    document.body.classList.toggle('clean', on);
    if (on) caption('Controls hidden: press H to bring them back', 2.5);
  };
  $('btn-arc').addEventListener('click', () => setArc(!arc.on));
  const setFollow = (on) => { state.shellCam = on; $('chk-shellcam').checked = on; };
  // the line under the title: your gun, what it is laid on, the time and the weather
  function refreshStatus() {
    if (!P || !barrage) return;
    const t = TARGETS.find((x) => x.id === orders[P.battery].target);
    const W = WEATHER[state.weather];
    if (HV) { $('status').innerHTML = `<b>${NATION.id === 'british' ? HV.id : `${NATION.piece(HV.no)}, ${HV.TY.short}`}</b> · ${hbat.target.name} · ${clockText(state.tod)} · ${W.name.toLowerCase()}`; return; }
    $('status').innerHTML = `<b>${NATION.id === 'british' ? P.id : pieceIn(P.battery, P.no)}</b>${barrage.has(P.battery) ? ' · in the barrage' : ` · ${t ? t.name : 'by range and line'}`} · ${clockText(state.tod)} · ${W.name.toLowerCase()}`;
  }

  // ---------------- clicking in the scene ----------------
  // the names over targets, batteries and observation posts can be clicked
  for (const o of targetLabels) {
    o.element.title = 'Click to lay on this target';
    o.element.addEventListener('click', () => {
      // with the fire plan open, the battery chosen on it; otherwise your own battery
      if (openPane === 'plan') { fplan.setTarget(fplan.selected.id, o.userData.target.id); caption(`${fplan.selected.name}: target ${o.userData.target.name.toLowerCase()}`, 2.2); return; }
      if (HV) { const sel = $('sel-heavy-target'); sel.value = o.userData.target.id; sel.dispatchEvent(new Event('change')); return; }
      const sel = $('sel-target'); sel.value = o.userData.target.id; sel.dispatchEvent(new Event('change'));
    });
  }
  for (const o of batteryLabels) {
    o.element.title = 'Click to go to this battery';
    o.element.addEventListener('click', () => selectPiece(o.userData.battery + P.no));
  }
  for (const o of rearLabels) {
    const st = o.userData.site;
    o.element.title = `Click to go to the ${st.name.toLowerCase()}`;
    const hb = heavies && heavies.batteries.find((b) => b.id === st.id);
    if (hb) o.element.title = `Click to go to the ${hb.TY.unitLc}: its No. 1 ${hb.TY.piece} becomes your gun`;
    o.element.addEventListener('click', () => {
      if (hb) { selectAny(hb.pieces[0].id); return; }
      if (state.camMode !== 'orbit') setCamMode('orbit');
      flyTo(new THREE.Vector3(st.x + st.view[0], st.y + st.view[1], st.z + st.view[2]), new THREE.Vector3(st.x, st.y + 1, st.z), 2.0);
    });
  }
  // ---------------- the siege battery (src/heavies.js): a siege howitzer as your gun ----------------
  // Choose one (in the gun map, in the scene, with [ and ], or from its name on the map) and the page turns
  // to it: the title, the Orders panel (its target, range, elevation, time of flight, battery fire), the
  // fire bar (that howitzer, or the siege battery), the views round it and its part labels. The field
  // guns' own controls are put away meanwhile (body.heavy-mode; style.css).
  let hbat = heavies ? heavies.batteries[0] : null;   // (the battery of the heavy piece you are with)
  if (heavies) {
    heavies.ctx = {
      shells, fx, audio, craters, sched, ease, cond,
      hooks: {
        onShell: (s) => { if (state.shellCam && state.camMode !== 'shell') { state.lastBurst = null; followShell(s); } },
        onBurst: (bp, s) => { if (s === state.followed) state.lastBurst = bp; infantry.blast(bp, 2.0); if (fplan) fplan.burst(bp, s.nature, s.unit);
          if (s.nature === 'he' && Math.hypot(bp.x - VILLAGE.x, bp.z - VILLAGE.y) < 320) village.hit(bp.x, bp.z, s.unit === 'S' ? 1 : 0.6);
          if (s.nature === 'he' && trenchDamage(bp, s.unit === 'S' ? 2.0 : 1.6, craters.last)) craters.changed = true; },   // (the 6-in's burst and the 60-pr's: src/heavies.js)
        onFire: (pos, p) => {
          // a heavy gun shakes you harder, and further off: the 60-pr most (its 9½ lb of cordite), then the 6-in
          const S = { gun60: 1.77, bange155: 1.8, rim155: 1.5 }[p.type] || 1.41, dd = camDist(pos);
          // (felt further off than a field gun: the ground carries a heavy gun's shock a long way)
          state.blast = { pos: pos.clone(), time: clockT }; shake(Math.min(3.0, 10 * S * S / (dd + 3)), Math.min(3.0, 22 * (S - 1) * S / (dd + 8))); feel(S, dd);
          state.hRounds = (state.hRounds || 0) + 1; $('hv-rounds').textContent = state.hRounds;
          if (fplan) fplan.fired(p.TY.prefix);
          if (wear) wear.fired(p.id);
        },
      },
    };
    state.hInterval = 10;
    const has = (id) => heavies.batteries.some((b) => b.TY.id === id);
    if (has('how6')) document.querySelectorAll('[data-siege]').forEach((e) => { e.hidden = false; });
    if (has('bange155')) document.querySelectorAll('[data-bange]').forEach((e) => { e.hidden = false; });
    if (has('rim155')) document.querySelectorAll('[data-rim]').forEach((e) => { e.hidden = false; });
    document.querySelector('.gunmap').classList.add('with-siege');
    if (heavies.batteries.some((b) => b.TY.id === 'gun60')) { document.querySelectorAll('[data-heavy60]').forEach((e) => { e.hidden = false; }); document.querySelector('.gunmap').classList.add('with-heavy60'); }
    const sel = $('sel-heavy-target');
    const groups = {};
    for (const t of TARGETS) {
      if (!groups[t.group]) { groups[t.group] = document.createElement('optgroup'); groups[t.group].label = t.group; sel.appendChild(groups[t.group]); }
      const o = document.createElement('option'); o.value = t.id; o.textContent = t.pick || t.name; groups[t.group].appendChild(o);
    }
    sel.addEventListener('change', () => {
      const t = TARGETS.find((x) => x.id === sel.value);
      if (!t) { heavies.layRange(hbat, hbat.rangeYds); syncPanel(); return; }
      if (t.mine && !markMine([{ x: hbat.centre.x, z: hbat.centre.z, name: hbat.TY.unit }])) { syncPanel(); return; }
      heavies.lay(hbat, t);
      caption(`${hbat.TY.unit}: target ${t.name.toLowerCase()} — ${hbat.TY.label(hbat.ammo || 'he')}` + (hbat.rangeYds > hbat.maxYds ? ' · out of range' : ''), 3);
      syncPanel();
    });
    document.querySelectorAll('[data-hinterval]').forEach((bt) => bt.addEventListener('click', () => { state.hInterval = +bt.dataset.hinterval; syncPanel(); }));
    $('sl-hv-range').addEventListener('input', (e) => { heavies.layRange(hbat, +e.target.value); syncPanel(); });
    document.querySelectorAll('#hv-ammo-seg button').forEach((bt) => bt.addEventListener('click', () => {
      if (!bt.dataset.hammo) return;
      hbat.ammo = bt.dataset.hammo;
      // (shrapnel is laid by its own table, so the battery is laid again)
      heavies.lay(hbat, hbat.target);
      caption(`${hbat.TY.unit}: ${hbat.TY.label(hbat.ammo).toLowerCase()}, from the next round loaded`, 2.4); syncPanel();
    }));
    document.querySelectorAll('[data-hcharge]').forEach((bt) => bt.addEventListener('click', () => {
      hbat.chargeFixed = bt.dataset.hcharge === 'auto' ? null : +bt.dataset.hcharge;
      heavies.lay(hbat, hbat.target);
      const cn = (i) => hui().charges[i] || String(i + 1);
      if (hbat.chargeFixed !== null && hbat.charge !== hbat.chargeFixed) caption(`The ${cn(hbat.chargeFixed).toLowerCase()} charge does not reach ${Math.round(hbat.rangeYds / 25) * 25} ${RANGE.abbr}: the battery stays on the ${cn(hbat.charge).toLowerCase()}`, 3.2);
      syncPanel();
    }));
    $('sl-hv-defl').addEventListener('input', (e) => { heavies.setDefl(hbat, +e.target.value); syncPanel(); });
    heavies.relay();
    // part labels, with the handbook's names
    const PARTS = [
      ['barrel', 'Howitzer', '6-in, wire-wound · 87.55 in long, 13.3 calibres of bore'],
      ['breech', 'Breech', 'Welin screw on a carrier hinged on the right · one lever'],
      ['cradle', 'Cradle', 'carries the howitzer at full recoil: 54 in level, 24 in at 45°'],
      ['frontCap', 'Front cradle cap', 'the buffer’s piston rod and the recuperator’s ram are fixed to it'],
      ['body', 'Buffer and recuperator', 'hydraulic buffer, hydro-pneumatic recuperator: recoil with the howitzer'],
      ['ql', 'Quick-loading gear', 'drops the howitzer to 7½° to load, and back to the laid elevation'],
      ['saddle', 'Saddle', 'pivoted at its front on the trail: 4° either way'],
      ['elevWheel', 'Elevating handwheel', '1° a turn · 0° to 45°'],
      ['travWheel', 'Traversing handwheel', '¼° a turn'],
      ['dial7', 'No. 7 dial sight', 'on the rocking-bar sight, moved by a parallel motion'],
      ['dial1', 'No. 1 dial sight', 'on a pillar on the right'],
      ['clino', 'Sight clinometer', 'No. 1 sets the angle of sight and elevation on it, and lays its bubble'],
      ['trail', 'Trail', 'two side brackets; open in front of the top plate for the recoiling breech'],
      ['spade', 'Spade', 'buried 13½ in'],
      ['wheel', 'Wheel', '5 ft · 14 oak spokes · 6-in tyre'],
      ['brake', 'Brake', 'a swinging arm on each wheel'],
    ];
    // the de Bange's (docs/french-artillery-sources.md)
    const PARTS155 = [
      ['barrel', 'Canon de 155 L mle 1877', 'steel, hooped · 4.2 m, 27 calibres · 2,530 kg'],
      ['handle', 'Handle', 'the anse over the trunnions, to lift the barrel on and off its carriage'],
      ['screw', 'De Bange breech', 'an interrupted screw: a sixth of a turn, drawn back, swung out · the obturator seals it'],
      ['hausse', 'Tangent sight', 'the hausse, in its socket on the breech; a foresight on the reinforce'],
      ['clino', 'Quadrant seat', 'elevation laid with a quadrant level on the breech'],
      ['elevWheel', 'Elevating handwheel', 'right cheek; a screw under the breech · −12° to +28°'],
      ['cheek', 'Siege carriage', 'affût de siège et place mle 1877 · the trunnions 1.95 m up, to fire over a parapet'],
      ['trail', 'Trail', 'no spade: the whole piece runs back when it fires'],
      ['cingoli', 'Wheel belts', 'Bonagente plates round the tyres, from 1914: no platform to build'],
      ['wheel', 'Wheel', 'behind it, the ramps it runs back up'],
    ];
    // the Rimailho's (docs/rim155-notes.md)
    const PARTS_RIM = [
      ['barrel', 'Obusier de 155 C mle 1904 TR', 'the de Bange 155 C barrel of 1881 · 2.4 m, 15.5 calibres · with its brake and sleeve 1,175 kg, all recoiling'],
      ['screw', 'Breech screw', 'two threaded and two plain sectors · opened by the recoil itself, the spent case still hooked on its face'],
      ['volet', 'Volet', 'the screw\u2019s carrier, on two rods: held back by the catch as the barrel runs out'],
      ['rods', 'Rods', 'the tiges: a rack on the right one closes the breech · fragile: the breakdowns of 1914–16'],
      ['tray', 'Loading tray', 'the planchette: rises into line with the bore as the barrel runs out'],
      ['closeWheel', 'Closing handwheel', 'the tireur: drives the rods forward, the case pushing the shell home, the screw turned shut'],
      ['brake', 'Recoil brake', 'hydropneumatic · 1.40 m level, 0.90 m at 41°, changing with the elevation by itself'],
      ['cradle', 'Cradle', 'the barrel and brake slide back in it'],
      ['arc', 'Elevating arc', 'toothed, on the right · 0° to +41°'],
      ['elevWheel', 'Elevating handwheel', 'the tireur, with the range drum beside it'],
      ['equil', 'Equilibrator', 'compressed air: carries the weight of the barrel as it elevates'],
      ['sight', 'Independent sight', 'on the left, the pointeur seated at it; corrects for drift'],
      ['trail', 'Trail', 'traversed by sliding the carriage along its axle: 100 millièmes in all'],
      ['wheel', 'Wheel', 'wood · about 1.5 m · no shield'],
    ];
    // the 60-pounder's (docs/research-60pdr.md)
    const PARTS60 = [
      ['barrel', 'Gun', '5-in, wire-wound · 168 in long, 32 calibres of bore'],
      ['breech', 'Breech', 'single-motion screw hinged on the right · one pull opens it'],
      ['springs', 'Running-out springs', 'two spring cases, two banks of four springs each'],
      ['buffer', 'Hydraulic buffer', 'between the spring cases · recoil about 55 in at every elevation'],
      ['cradle', 'Cradle', 'front and rear collars: the gun below, the buffer and springs above; trunnions on the front'],
      ['carriage', 'Carriage body', 'pivoted at its front on the saddle, left of the trail’s centre: 4° either way'],
      ['saddle', 'Saddle', 'slides along the trail: back for the march, forward to fire'],
      ['elevWheel', 'Elevating handwheel', 'No. 4 · −5° to +21° 30′'],
      ['travWheel', 'Traversing handwheel', 'No. 4 · on the saddle'],
      ['osc', 'Oscillating sight', 'the elevation set on its drum; laid when its bubble is level'],
      ['dial7', 'No. 7 dial sight', 'on the No. 3 carrier, for line'],
      ['trail', 'Trail', 'a box trail, open over its middle for the recoiling breech'],
      ['footboard', 'Footboard', 'chequered: the loading number stands on it'],
      ['spade', 'Spade', 'fixed · 9.7 in into the ground'],
      ['wheel', 'Wheel', '5 ft · 14 spokes · 6-in tyre'],
      ['brake', 'Brake', 'a swinging arm on each wheel'],
    ];
    for (const hp of heavies.pieces) {
      for (const [k, title, sub] of ({ gun60: PARTS60, bange155: PARTS155, rim155: PARTS_RIM }[hp.type] || PARTS)) {
        const o = mkLabel('plabel', `${title}<small>${sub}</small>`);
        hp.gun.anchors[k].add(o);
        o.userData.heavyPiece = hp; o.userData.key = k;
        o.visible = false;
        heavyLabels.push(o);
      }
    }
  }
  // the views round a siege howitzer, in its own frame (x right, −z to the front)
  const HVIEWS6 = {
    overview: [[-5.6, 2.7, 6.4], [0, 0.9, 0.7]],
    breech: [[1.6, 1.9, 3.4], [0, 1.15, 0.9]],
    breechHigh: [[1.5, 3.0, 3.2], [0, 0.95, 0.7]],
    side: [[-8.5, 1.4, 1.2], [0, 0.95, 1.2]],
    front: [[2.4, 1.1, -5.0], [0, 0.95, -0.6]],
    sights: [[-1.5, 1.8, 1.9], [-0.4, 1.4, 0.75]],
    crew: [[-7.5, 4.2, 9.5], [0, 0.6, 2.2]],
    rearhigh: [[0.6, 7.5, 13], [0, 0, -9]],
    posts: [[4.0, 2.8, 8.0], [-13, 0.6, -3.5]],
  };
  // and round a 60-pounder (the breech face 1.16 m behind the axle; its posts out to the front)
  const HVIEWS60 = {
    overview: [[-6.6, 2.9, 7.4], [0, 1.0, 0.6]],
    breech: [[1.7, 2.0, 3.4], [0, 1.25, 1.1]],
    breechHigh: [[1.6, 3.0, 3.6], [0, 1.1, 1.1]],
    side: [[-9.8, 1.5, 0.4], [0, 1.0, 0.4]],
    front: [[2.8, 1.3, -6.6], [0, 1.15, -1.5]],
    sights: [[-1.9, 2.5, 2.6], [-0.4, 1.8, 0.9]],
    crew: [[-8.5, 4.6, 10.5], [0, 0.6, 2.4]],
    rearhigh: [[0.6, 7.5, 13], [0, 0, -9]],
    posts: [[1.6, 2.7, 6.0], [-5, 0.8, -26]],
  };
  // and round a de Bange (the breech face 1.1 m behind the axle, 1.9 m up)
  const HVIEWS155 = {
    overview: [[-6.8, 3.2, 6.6], [0, 1.4, 0.2]],
    breech: [[1.9, 2.6, 3.6], [0, 1.85, 1.0]],
    breechHigh: [[1.6, 3.6, 3.8], [0, 1.7, 1.0]],
    side: [[-10.5, 1.9, 0.3], [0, 1.2, 0.3]],
    front: [[3.0, 2.0, -7.0], [0, 1.7, -1.6]],
    sights: [[-1.6, 2.6, 2.4], [-0.13, 2.15, 1.0]],
    crew: [[-8.5, 4.6, 10.5], [0, 0.8, 2.0]],
    rearhigh: [[0.6, 8.0, 13], [0, 0, -9]],
    posts: [[1.6, 2.9, 6.0], [-8, 0.8, -28]],
  };
  // and round a Rimailho (the breech face 0.93 m behind the axle, 1.66 m up level)
  const HVIEWS_RIM = {
    overview: [[-5.8, 2.8, 5.6], [0, 1.3, 0.3]],
    breech: [[1.7, 2.3, 3.4], [0, 1.45, 1.2]],
    breechHigh: [[1.5, 3.2, 3.4], [0, 1.25, 1.2]],
    side: [[-9.0, 1.7, 0.6], [0, 1.15, 0.6]],
    front: [[2.6, 1.8, -6.0], [0, 1.5, -1.0]],
    sights: [[-1.6, 2.2, 2.4], [-0.42, 1.5, 0.8]],
    crew: [[-7.5, 4.2, 9.5], [0, 0.7, 2.0]],
    rearhigh: [[0.6, 7.5, 13], [0, 0, -9]],
    posts: [[1.6, 2.7, 6.0], [-8, 0.8, -28]],
  };
  // (whichever the piece you are with)
  const HVIEWS = new Proxy({}, { get: (_, k) => (HV && { gun60: HVIEWS60, bange155: HVIEWS155, rim155: HVIEWS_RIM }[HV.type] || HVIEWS6)[k] });
  // the 155s' gas shell (docs/fr75-notes.md, "Gas shell")
  const GAS155 = 'Obus spécial n° 5: phosgene with tin tetrachloride (collongite) in the steel shell, a small burster, percussion fuze. For the 155s from the second half of 1916';
  // what the page says of each kind of heavy piece
  const HUI = {
    how6: {
      t1: 'Ordnance, B.L. 6-in. 26-cwt. Howitzer Mk I', t2: (no) => `on Carriage, Travelling, Mk I · No. ${no} Howitzer, Siege Battery, ${NATION.heavy.arm}`,
      doc: (no) => `6-inch Howitzer · Siege battery No. ${no}`, pick: () => '6-inch howitzer', bore: 'Down the bore of the 6-inch, from behind the open breech',
      reach: 'the 6-in howitzer', hint: 'The siege battery is laid from its centre, its four howitzers parallel. The corps’ heavy artillery was not under the brigade’s orders; here you direct it as the corps would.',
      // (no shrapnel: a 100-lb shrapnel shell for the 6-in existed, 905 bullets, but nothing found shows the 26-cwt firing it in 1916)
      ammo: [['he', 'H.E., 100 lb', '100-lb H.E. shell, with the No. 101 percussion fuze (1916)'], ['gas', 'Gas', 'Chemical shell Mk VIII, 100 lb, a small burster; which filling was fired in 1916 is not known']],
      charges: ['1', '2', '3', '4'], chargeTip: 'The 1916 cartridge was made up in four portions: charge 1 is the first portion alone, charge 4 the whole. Laid on a target, the battery takes the smallest charge that reaches, unless you choose one',
      rangeMax: 9600,
    },
    gun60: {
      t1: 'Ordnance, B.L. 60-pr. Mk I', t2: (no) => `on Carriage, Field, Mk I · No. ${no} Gun, Heavy Battery, ${NATION.heavy.arm}`,
      doc: (no) => `60-pounder · Heavy battery No. ${no}`, pick: () => '60-pounder', bore: 'Down the bore of the 60-pounder, from behind the open breech',
      reach: 'the 60-pounder', hint: 'The heavy battery is laid from its centre, its four guns parallel. The corps’ heavy artillery was not under the brigade’s orders; here you direct it as the corps would.',
      ammo: [['he', 'Lyddite, 60 lb', 'Common lyddite, 60 lb, 2 c.r.h., percussion fuze (1916)'], ['shrapnel', 'Shrapnel', 'Shrapnel Mk I, 60 lb, about 990 bullets, time and percussion fuze No. 83: set by the range table to burst short of and above the target']],   // (no gas: the 60-pr chemical shell, Mk Vc, 8 c.r.h., came with the 1917 shells; not modelled)
      charges: ['Reduced', 'Full'], chargeTip: 'Full charge 9 lb 7 oz of cordite (2,080 ft/s); reduced charge 4 lb 15 oz (1,550 ft/s). Laid on a target, the battery takes the smaller charge if it reaches, unless you choose one',
      rangeMax: 10850,
    },
    bange155: {
      t1: 'Canon de 155 L mle 1877 (de Bange)', t2: (no) => `on affût de siège et place mle 1877, wheel belts · ${NATION.piece(no)}, batterie de 155 L, ${NATION.heavy.arm}`,
      doc: (no) => `155 L de Bange · ${NATION.piece(no)}`, pick: () => '155 L de Bange', bore: 'Down the bore of the 155 L, from behind the open screw',
      reach: 'the 155 L', hint: 'A gun of 1877 with no recoil mechanism: the whole piece runs back on firing and is run up and relaid every round, about one a minute. Laid from the battery’s centre, its four guns parallel.',
      ammo: [['he', 'Obus allongé', 'Obus allongé mle 1890, 43 kg, 10.3 kg of melinite, percussion fuze mle 1899/15'], ['gas', 'Obus n° 5', GAS155]],
      charges: ['Normale', 'Renforcée'], chargeTip: 'Normal charge, 3.2 kg of Poudre B (470 m/s, 9,000 m); the stronger charge of 1915 (561 m/s, 11,900 m). Laid on a target, the battery takes the normal charge if it reaches, unless you choose one.',
      rangeMax: 11900,
    },
    rim155: {
      t1: 'Obusier de 155 C mle 1904 TR (Rimailho)', t2: (no) => `quick-firing, on its wheels · ${NATION.piece(no)}, batterie de 155 C, ${NATION.heavy.arm}`,
      doc: (no) => `155 C Rimailho · ${NATION.piece(no)}`, pick: () => '155 C Rimailho', bore: 'Down the bore of the Rimailho, from behind the open screw',
      reach: 'the Rimailho', hint: 'The first quick-firing heavy howitzer: a recoil brake, a breech that opens itself as the barrel runs out, five or six rounds a minute. Meant for trenches and shelters, at short range. Laid from the battery\u2019s centre, its four howitzers parallel.',
      ammo: [['he', 'Obus allongé', 'Obus allongé mle 1890, 43 kg, 10.3 kg of melinite, percussion fuze'], ['gas', 'Obus n° 5', GAS155]],
      charges: ['Réduite', 'Normale'], chargeTip: 'The charge in its brass case: 0.9 kg of Poudre B (263 m/s, assumed), or 1.1 kg (291 m/s, 6,280 m). The full charge broke breeches and rods, and was avoided: in practice the range was about 4,000 m. Laid on a target, the battery takes the reduced charge if it reaches, unless you choose one.',
      rangeMax: 6280,
    },
  };
  const hui = () => HUI[HV ? HV.type : 'how6'];
  // the ammunition, charge and range controls for the kind of piece you are with
  function heavyControls() {
    const U = hui();
    // a button for each shell the piece fired; the rest put away
    document.querySelectorAll('#hv-ammo-seg button').forEach((b, i) => {
      const a = U.ammo[i]; b.hidden = !a;
      if (a) { b.textContent = a[1]; b.title = a[2]; b.dataset.hammo = a[0]; } else delete b.dataset.hammo;
    });
    const cb = [...document.querySelectorAll('[data-heavy] .seg.charges [data-hcharge]')].filter((b) => b.dataset.hcharge !== 'auto');
    cb.forEach((b, i) => { b.hidden = i >= U.charges.length; if (i < U.charges.length) b.textContent = U.charges[i]; });
    document.querySelector('[data-heavy] .seg.charges').title = U.chargeTip;
    $('sl-hv-range').max = String(U.rangeMax);
    if ($('hv-hint')) $('hv-hint').textContent = U.hint;
  }
  const heavyView = (v) => {
    const root = HV.gun.root; root.updateMatrixWorld(true);
    if (HVIEWS[v]) return HVIEWS[v].map((a) => root.localToWorld(V3(...a)));
    if (v === 'battery') { const r = new THREE.Matrix4().makeRotationY(root.rotation.y), c = hbat.centre; return [c.clone().add(V3(-34, 12, 40).applyMatrix4(r)), c.clone().add(V3(-2, 0, -6).applyMatrix4(r))]; }
    if (v === 'target') {
      const T = hbat.target, from = hbat.centre, look = T.look || 70, TP = V3(T.x, H(T.x, T.z), T.z);
      const back = V3(from.x - T.x, 0, from.z - T.z).normalize(), side = V3(-back.z, 0, back.x);
      const eye = TP.clone().addScaledVector(back, look * 3.0).addScaledVector(side, look * 1.3);
      return [eye.setY(Math.max(TP.y, H(eye.x, eye.z)) + look * 0.85), TP.clone().setY(TP.y + 2)];
    }
    return null;
  };
  // The corrections of the moment for the orders shown (docs/weather-notes.md): what the last weather
  // report's wind and air do to a round laid by the range table, reversed, in the army's own terms: the
  // British a range in yards and a switch in minutes, the French metres and millièmes (1/6400 of a circle,
  // AF-1918 par. 15). Laid without them (Weather › Air and wind), the rounds fall off by as much.
  function syncMoment() {
    const el = $(HV ? 'hv-corr' : 'corr-note');
    if (!el || !P) return;
    let bal, qe, ci, line, nat;
    if (HV) { bal = hbat.B; qe = hbat.qe0 ?? hbat.qe; ci = hbat.charge; line = hbat.line0 || 0; nat = hbat.ammo; }
    else {
      const b = leadBattery(), o = orders[b];
      bal = balOf(b); ci = typeOf(b) === 'how45' ? o.charge : 0; nat = o.ammo;
      qe = bal.yardsToQE(o.yds, ci, nat) + (o.aos || 0); line = (o.bearing || 0) - (o.defl || 0) * Math.PI / 180;
    }
    const w = cond.reported, RA = cond.airReported, e = bal.dayEffect(qe, ci, line, w.x, w.z, RA.rho, RA.mvF, nat);
    const fr = NATION.id === 'french', num = (v) => Math.round(v).toLocaleString(NATION.locale);
    const ang = (deg) => {   // (deg: + right)
      const m = fr ? Math.round(Math.abs(deg) * 6400 / 360) : Math.round(Math.abs(deg) * 12) * 5;
      return !m ? '' : `${fr ? `${m} millième${m > 1 ? 's' : ''}` : m < 60 ? `${m}′` : fmtAngle(deg, 5, ' ')} ${deg > 0 ? 'right' : 'left'}`;
    };
    const over = Math.round(e.over * PER_M / 25) * 25, right = e.right / Math.max(1, e.range) * 180 / Math.PI;
    const ms = Math.hypot(w.x, w.z), from = (Math.atan2(w.z, w.x) * 180 / Math.PI + 360) % 360;
    const pt = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(from / 22.5) % 16];
    const t = AIR.tempF, C = Math.round((t - 32) * 5 / 9);
    const wx = ms < 0.5 ? 'no wind' : `the wind ${fr ? `${Math.round(ms)} m/s` : fmtWind(ms / 0.447)} from the ${pt}`;
    const air = fr ? `${C}°C, ${Math.round(AIR.inHg * 25.4)} mm (a litre of air ${num(STD.litre * RA.rho)} mg)`
      : units.metric ? `${C}°C, ${Math.round(AIR.inHg * 33.8639)} mb` : `${Math.round(t)}°F, ${AIR.inHg.toFixed(2)} in`;
    const name = NATION.corr;
    if (cond.correct) {
      const c = [over ? `${over < 0 ? '+' : '−'}${num(Math.abs(over))} ${RANGE.abbr}` : '', ang(-right)].filter(Boolean).join(', ') || 'nil';
      el.innerHTML = `${name}: <span>${c}</span>, for ${wx}, ${air}`;
    } else {
      const f = [over ? `${num(Math.abs(over))} ${RANGE.abbr} ${over > 0 ? 'over' : 'short'}` : '', ang(right)].filter(Boolean).join(', ');
      el.innerHTML = `${name} not applied: laid by the table alone, the rounds fall ${f ? `about <span>${f}</span>` : 'about where the table puts them'} (${wx}, ${air})`;
    }
    el.classList.toggle('warn', !cond.correct && !!(over || ang(right)));
    el.title = fr ? 'From the météo, every four hours from the army’s and corps’ meteorological stations: the ballistic wind, and the temperature and barometer as the weight of a litre of air, against the range table’s 15°C, 750 mm (1,208 mg) and no wind; the powder taken at the air’s temperature. The battery adds them to the range (metres) and the deflection (millièmes) it is ordered.'
      : 'From the meteor telegram (the wind and temperature aloft) and the battery’s own barometer, against the range table’s standard day: 60°F, 30 in, no wind; the cordite taken at the air’s temperature. The battery adds them to the range and line it is ordered.';
  }
  function syncHeavy() {
    const b = hbat, t = b.target, fmt = (x) => Math.round(x / 25 * 25).toLocaleString(NATION.locale), TY = b.TY, U = hui();
    const cname = U.charges[b.charge] || String(b.charge + 1);
    $('scope-gun').textContent = NATION.id === 'british' ? `${HV.id} only` : `${NATION.piece(HV.no)} only`; $('scope-bty').textContent = `${NATION.id === 'british' ? TY.mark : TY.short} · 4 ${TY.piece === 'howitzer' ? 'hows' : 'guns'}`;
    const chW = (c) => TY.id === 'how6' ? 'charge ' + c : TY.id === 'bange155' || TY.id === 'rim155' ? 'charge ' + c.toLowerCase() : c.toLowerCase() + ' charge';
    document.querySelectorAll('[data-pick]').forEach((e) => {
      e.classList.toggle('on', e.dataset.pick === HV.id);
      e.classList.toggle('fires', state.scope === 'gun' ? e.dataset.pick === HV.id : e.dataset.pick[0] === HV.id[0]);
    });
    $('fire-label').textContent = state.scope === 'gun' ? (NATION.id === 'british' ? `Fire ${HV.id}` : `Fire the ${NATION.piece(HV.no)}`) : `Fire the ${TY.unitLc}`;
    $('sel-heavy-target').value = t.id || '';
    $('sl-hv-range').value = String(Math.round(b.rangeYds / 25) * 25); $('v-hv-range').textContent = `${fmt(Math.round(b.rangeYds / 25) * 25)} ${RANGE.abbr}`;
    $('sl-hv-defl').value = String(b.defl || 0); $('v-hv-defl').textContent = `${Math.abs(b.defl || 0).toFixed(1)}° ${(b.defl || 0) > 0.05 ? 'right' : (b.defl || 0) < -0.05 ? 'left' : ''}`;
    $('hv-lay-for').textContent = `for the ${TY.unitLc}`;
    $('hv-range').textContent = `${fmt(Math.round(b.rangeYds / 25) * 25)} ${RANGE.abbr}`;
    $('hv-qe').innerHTML = `${b.qe.toFixed(1)}°<small>${chW(cname)}</small>`;
    $('hv-tof').textContent = b.fuzeT ? `${b.tof.toFixed(1)} s, fuze` : `${b.tof.toFixed(0)} s`;
    $('hv-note').textContent = b.rangeYds > b.maxYds ? `Out of range: ${U.reach} reaches about ${fmt(b.maxYds)} ${RANGE.abbr} with its full charge.`
      : `${t.id ? `Laid on the ${t.name.toLowerCase()}` : 'Laid by range and line'}, ${Math.round(b.rangeYds / 25) * 25 > 0 ? fmt(Math.round((b.maxYds - b.rangeYds) / 25) * 25) : 0} ${RANGE.abbr} inside its reach.`;   // (the corrections of the moment: syncMoment)
    document.querySelectorAll('[data-hinterval]').forEach((e) => e.classList.toggle('on', +e.dataset.hinterval === state.hInterval));
    document.querySelectorAll('[data-hammo]').forEach((e) => e.classList.toggle('on', e.dataset.hammo === (hbat.ammo || 'he')));
    document.querySelectorAll('[data-hcharge]').forEach((e) => e.classList.toggle('on', e.dataset.hcharge === 'auto' ? hbat.chargeFixed == null : +e.dataset.hcharge === hbat.charge && hbat.chargeFixed != null));
    $('hv-qe').parentElement.title = `Quadrant elevation for the range with the ${chW(cname)}${hbat.chargeFixed == null ? ' (the smallest that reaches)' : ''}`
      + (Math.abs(hbat.aos || 0) >= 0.05 ? `, with ${hbat.aos > 0 ? '+' : '−'}${Math.abs(hbat.aos).toFixed(1)}° angle of sight` : '');
    const d = HV.drill;
    $('hv-drill').textContent = d.waiting ? `${HV.id}: unloaded, the breech open: an order to fire, and the detachment loads it (about ${Math.round(d.T ? d.T.done : 25)} s).` : d.order !== null ? `${HV.id}: “Ready”…` : d.ready ? `${HV.id}: loaded and laid, ready to fire.` : `${HV.id}: loading (${Math.round(d.t)} s since the round).`;
  }
  function selectHeavy(hp, { fly = true } = {}) {
    if (!hp || hp === HV) return;
    if (tut.open) closeTutorial();
    if (state.camMode !== 'orbit') setCamMode('orbit');
    if (gun && gun.cutaway) { gun.setCutaway(false); brigade.setOwnMeshes(P, false); $('btn-cutaway').classList.remove('on'); }
    if (HV && HV.gun.cutaway) { HV.gun.setCutaway(false); hbat.instancer.setOwn(hbat.pieces.indexOf(HV), false); $('btn-cutaway').classList.remove('on'); }
    const cur = HV ? HV.gun.root : P.site;
    const rel = fly && camera.position.distanceTo(cur.position) < 60 ? { pos: cur.worldToLocal(camera.position.clone()), tgt: cur.worldToLocal(controls.target.clone()) } : null;
    HV = hp; hbat = hp.bat; state.lastHeavy = hp.id;
    heavyControls();
    document.body.classList.add('heavy-mode');
    $('btn-cutaway').hidden = !HV.gun.setCutaway;   // (not every heavy piece can be cut open)
    // down the bore, from behind the open breech
    EYES.bore = { eye: () => HV.gun.boreEye, aim: () => HV.gun.recoil, fov: 24, near: 0.004, note: hui().bore };
    // No. 3's No. 7 dial sight, turned onto the howitzer's aiming posts (the tutorial)
    EYES.posts = { eye: () => HV.gun.anchors.sightEye, aim: sightOnPosts, fov: 10, near: 1.2, note: 'No. 7 Dial Sight, turned onto the aiming posts', kind: 'sight' };   // (near: past the layer's own head)
    dial.set = false;
    updateBreechButton();
    if (state.scope === 'brigade') state.scope = 'battery';
    document.title = `The Field Battery · ${hui().doc(hp.no)}`;
    document.querySelector('#title .t1').textContent = hui().t1;
    document.querySelector('#title .t2').textContent = hui().t2(hp.no);
    $('pick-note').textContent = hui().pick(hp.id);
    refreshLabels();
    syncPanel();
    const root = hp.gun.root; root.updateMatrixWorld(true);
    if (rel) flyTo(root.localToWorld(rel.pos), root.localToWorld(rel.tgt), 1.6);
    else if (fly) flyTo(...heavyView('overview'), 1.8);
    caption(`You are now with ${NATION.id === 'british' ? `No. ${hp.no} ${hp.TY.piece}` : `the ${NATION.piece(hp.no)}`}, the ${hp.TY.unitLc}`, 2.4);
    const url = new URL(location.href); url.searchParams.set('gun', hp.id); history.replaceState(null, '', url);
  }
  // the arm: R.F.A. (the field brigade) or R.G.A. (the heavy batteries)
  const syncArm = () => {};
  // Your gun's panel: the battery's row of guns, its badge in the battery's colour, and which batteries fire
  const syncPick = () => {
    const id = HV ? HV.id : P.id, bty = id[0], no = +id[1];
    document.querySelectorAll('.yg-guns .bty').forEach((e) => e.classList.toggle('cur', e.dataset.bty === bty));
    document.querySelectorAll('[data-pickbty]').forEach((e) => {
      const k = e.dataset.pickbty;
      e.classList.toggle('on', k === bty);
      e.classList.toggle('fires', !!document.querySelector(`[data-pick^="${k}"].fires`));
      e.style.setProperty('--c', FP_COLOURS[k]);
    });
    if (fplan) fplan.select(bty);
    const badge = $('yg-badge'); badge.textContent = NATION.badge(bty, no); badge.style.setProperty('--c', FP_COLOURS[bty]);
    $('yg-sub').textContent = HV ? `${NATION.piece(no, HV.TY.piece === 'howitzer')}, the ${HV.TY.unitLc}` : pieceIn(bty, no);
  };
  document.querySelectorAll('[data-pickbty]').forEach((b) => b.addEventListener('click', () => {
    const cur = HV ? HV.id : P.id;
    if (b.dataset.pickbty !== cur[0]) selectAny(b.dataset.pickbty + cur[1], { fly: where === 'gun' });
  }));
  // the panel's folding sections stay as you left them
  document.querySelectorAll('details[data-remember]').forEach((d) => {
    const k = 'qf18.open.' + d.dataset.remember;
    try { d.open = localStorage.getItem(k) === '1'; } catch (e) { /* (no storage) */ }
    d.addEventListener('toggle', () => { try { localStorage.setItem(k, d.open ? '1' : '0'); } catch (e) { /* (no storage) */ } });
  });
  // leave the siege battery for a field gun
  function leaveHeavy() {
    if (!HV) return;
    if (HV.gun.cutaway) { HV.gun.setCutaway(false); hbat.instancer.setOwn(hbat.pieces.indexOf(HV), false); $('btn-cutaway').classList.remove('on'); }
    HV = null;
    buildEyes();
    document.body.classList.remove('heavy-mode');
    $('btn-cutaway').hidden = false;
    setupPage(spec, P);
    refreshLabels();
  }
  // any gun by its id: A1–D4, or S1–S4 (the siege battery)
  function selectAny(id, opts) {
    if (heavies && /^[SHLR][1-4]$/.test(id) && heavies.byId(id)) return selectHeavy(heavies.byId(id), opts);
    return selectPiece(id, opts);
  }
  // fire the siege battery, or your howitzer: each fires when it is loaded and laid; resolves when every
  // howitzer ordered has fired and is loaded again (for Keep firing)
  async function heavyFire() {
    if (hbat.rangeYds > hbat.maxYds) { caption(`Out of range: the ${hbat.target.name.toLowerCase()} is beyond ${hui().reach}'s reach`, 3); return; }
    const list = state.scope === 'gun' ? [HV] : hbat.pieces;
    const before = list.map((p) => p.drill.round);
    for (let i = 0; i < list.length; i++) {
      if (i) await sched.wait(state.hInterval * (0.95 + Math.random() * 0.1));
      list[i].wantFire = true;
    }
    while (list.some((p, i) => p.drill.round === before[i] || !p.drill.ready)) await sched.wait(0.5);
  }
  // ---------------- the fire plan (src/fireplan.js): every battery, its own target and rate ----------------
  {
    const NAT = { qf18: [['shrapnel', 'Shrapnel'], ['he', 'H.E.']], fr75: [['shrapnel', 'Shrapnel'], ['he', 'H.E.'], ['gas', 'Gas']], how45: [['shrapnel', 'Shrapnel'], ['he', 'H.E.'], ['gas', 'Gas']] };
    const field = BATTERY_IDS.map((b) => ({
      id: b, short: BATTERIES[b].mark, chip: BATTERIES[b].mark[0], name: BATTERIES[b].name.replace(' (Howitzer)', ''), sub: BATTERIES[b].sub, kind: typeOf(b) === 'how45' ? 'how45' : 'field',
      pieces: brigade.of(b), centre: layout.centres[b], natures: NAT[typeOf(b)],
      target: () => orders[b].target, setTarget: (id) => applyTo(b, { target: id }),
      ammo: () => orders[b].ammo, setAmmo: (k) => applyTo(b, { ammo: k }),
      inRange: () => !orders[b].target || !orders[b].mapYds || orders[b].mapYds <= reach(b),
      reachYds: () => reach(b), yds: () => orders[b].mapYds || orders[b].yds,
      busy: (p) => p.busy, fire: (p) => p.cycle(), laying: () => brigade.of(b).some((p) => p.laying),
      weight: typeOf(b) === 'how45' ? 0.55 : 0.3,
      correct: (add, line) => applyTo(b, { yds: orders[b].yds + add, defl: orders[b].defl + line }),
      barrage: () => !!(barrage && barrage.has(b)),
      announce: (text) => { const cp = crew.cpOf(b); if (cp) cp.say('off', text, 1.8); },
    }));
    const heavy = heavies ? heavies.batteries.map((bat) => ({
      id: bat.TY.prefix, short: bat.TY.prefix, chip: bat.TY.mark, name: bat.TY.unit, sub: bat.sub.split(' · ')[0], kind: 'heavy',
      pieces: bat.pieces, centre: bat.centre, natures: HUI[bat.TY.id].ammo.filter((a) => a[0]).map(([k, l]) => [k, l]),
      target: () => bat.target.id, setTarget: (id) => { const t = TARGETS.find((x) => x.id === id); if (t) heavies.lay(bat, t); },
      ammo: () => bat.ammo || 'he', setAmmo: (k) => { bat.ammo = k; heavies.lay(bat, bat.target); },
      inRange: () => bat.rangeYds <= bat.maxYds, reachYds: () => bat.maxYds, yds: () => bat.rangeYds,
      busy: (p) => p.wantFire || p.drill.order !== null || (!p.drill.ready && !p.drill.waiting),
      fire: (p) => { p.wantFire = true; }, laying: () => false, barrage: () => false, announce: () => {},
      weight: bat.TY.id === 'how6' ? 1.2 : 0.8,
      // (the target kept, the point laid on moved along the line by the correction)
      correct: (add, line) => { const t = bat.target, c = bat.centre, dx = t.x - c.x, dz = t.z - c.z, L = Math.hypot(dx, dz) || 1, k = (L + add / PER_M) / L; heavies.lay(bat, { ...t, x: c.x + dx * k, z: c.z + dz * k }); heavies.setDefl(bat, (bat.defl || 0) + line); },
    })) : [];
    fplan = buildFirePlan({
      onSelect: (b) => { const cur = HV ? HV.id : P.id; if (b !== cur[0]) selectAny(b + cur[1], { fly: false }); },
      units: [...field, ...heavy], targets: TARGETS, sched, caption,
      // (Fire on my position, chosen in a battery's box: marked where you are now)
      onPick: (tid, u) => tid !== 'mine' || markMine([{ x: u.centre.x, z: u.centre.z, name: u.name }]),
      you: () => {
        const p = camera.position, f = camera.getWorldDirection(youDir);
        return { x: p.x, z: p.z, dx: f.x, dz: f.z, fov: 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect) };
      },
      onChange: () => syncPanel(),
      onGo: (u) => selectAny(u.pieces[0].id),
      startBarrage: () => { if (!barrage.on) $('btn-barrage').click(); },
      isBarrage: () => (barrage && barrage.on ? { x0: barrage.x0, x1: barrage.x1, lineZ: barrage.lineZ } : null),
      extra: { village: () => village.standing(), infantry: () => ({ hit: infantry.casualties, n: infantry.total }) },
      fieldType: env.fields ? env.fields.typeAt : null, houses: village.houses, hq: BRIGADE_HQ,
      // watch a battery's target, from a little short of it and to one side, as an observer would
      onWatch: (u, t) => {
        showPanel(null); setCamMode('orbit');
        if (u.barrage() || !t) { flyTo(...VIEWS.barrage(), 2.2); return; }
        const look = t.look || 70, TP = new THREE.Vector3(t.x, H(t.x, t.z), t.z);
        const back = new THREE.Vector3(u.centre.x - t.x, 0, u.centre.z - t.z).normalize(), side = new THREE.Vector3(-back.z, 0, back.x);
        const eye = TP.clone().addScaledVector(back, look * 3.0).addScaledVector(side, look * 1.3);
        eye.y = Math.max(TP.y, H(eye.x, eye.z)) + look * 0.85;
        flyTo(eye, TP.clone().setY(TP.y + 2), 2.2);
      },
    });
    $('fp-host').replaceWith(fplan.el);
    // the creeping barrage's own settings, folded away under the batteries
    { const d = document.createElement('details'); d.className = 'fp-barrage'; d.innerHTML = '<summary>Creeping barrage: lifts and timetable</summary>'; d.appendChild($('barrage-sec')); fplan.el.side.insertBefore(d, fplan.el.side.querySelector('.fp-cease')); }
  }
  if (hqLabel) {
    hqLabel.element.title = 'Click to go to brigade headquarters';
    hqLabel.element.addEventListener('click', () => {
      if (state.camMode !== 'orbit') setCamMode('orbit');
      flyTo(BRIGADE_HQ.clone().add(new THREE.Vector3(6, 5.5, 12.5)), BRIGADE_HQ.clone().add(new THREE.Vector3(0, 1.0, 1.4)), 1.8);
    });
  }
  opLabels.forEach((o, i) => {
    o.element.title = 'Click to look from this observation post';
    o.element.addEventListener('click', () => { state.op = OPS[i]; setCamMode('op'); });
  });
  {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cp = new THREE.Vector3();
    const rayAt = (e) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray; };
    // the gun under the pointer: the nearest along the ray whose body it passes close to
    const gunAt = (e) => {
      const r = rayAt(e);
      let best = null, bestT = Infinity;
      for (const q2 of [...brigade.pieces, ...(heavies ? heavies.pieces : [])]) {
        cp.set(q2.x, H(q2.x, q2.z) + 0.9, q2.z);
        const t = cp.clone().sub(r.origin).dot(r.direction);
        if (t < 0 || t > 400) continue;
        if (r.distanceSqToPoint(cp) < 1.3 * 1.3 && t < bestT) { best = q2; bestT = t; }
      }
      return best;
    };
    // where the ray meets the ground
    const groundAt = (e) => {
      const r = rayAt(e), p = r.origin.clone();
      let step = 0.5;
      for (let d = 0; d < 20000; d += step) {
        p.copy(r.origin).addScaledVector(r.direction, d);
        if (p.y <= H(p.x, p.z)) return p;
        step = Math.min(50, step * 1.08);
      }
      return null;
    };
    let down = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down || e.button !== 0 || state.camMode !== 'orbit') return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5 || performance.now() - down.t > 400;
      down = null;
      if (moved) return;
      const g = gunAt(e);
      if (g && g !== (HV || P)) selectAny(g.id);
    });
    renderer.domElement.addEventListener('pointermove', (e) => {
      if (state.camMode !== 'orbit' || e.buttons) return;
      renderer.domElement.style.cursor = gunAt(e) ? 'pointer' : '';
    });
    renderer.domElement.addEventListener('dblclick', (e) => {
      if (state.camMode === 'free') {
        // glide towards the spot, stopping short of it, still looking the way you were
        const hit = groundAt(e);
        if (!hit) return;
        const dist = hit.distanceTo(camera.position), dir = hit.clone().sub(camera.position).normalize();
        const to = hit.clone().addScaledVector(dir, -THREE.MathUtils.clamp(dist * 0.18, 6, 150));
        to.y = Math.max(to.y, H(to.x, to.z) + 1.7);
        state.fly.glide = { from: camera.position.clone(), to, k: 0, dur: THREE.MathUtils.clamp(0.5 + Math.log10(dist + 1) * 0.7, 0.8, 3.2) };
        state.fly.vel.set(0, 0, 0);
        return;
      }
      if (state.camMode !== 'orbit') return;
      const hit = groundAt(e);
      if (!hit) return;
      const off = camera.position.clone().sub(controls.target);
      off.setLength(THREE.MathUtils.clamp(off.length(), 8, Math.max(40, hit.distanceTo(camera.position) * 0.4)));
      flyTo(hit.clone().add(off), hit, 1.2);
    });
  }

  // ---------------- laying tutorial ----------------
  const tut = { open: false, i: 0, tok: 0, live() {} };
  const waitLaid = async (tok) => { await sched.wait(0.25); while (P.laying && tok === tut.tok) await sched.wait(0.1); };
  const fireWithCam = () => { closeTutorial(); state.shellCam = true; $('chk-shellcam').checked = true; state.awaitOwn = true; state.followPending = false; P.cycle(); };
  // (a siege howitzer: its shell is followed as soon as it leaves, src/heavies.js ctx.hooks.onShell)
  const fireWithCamHeavy = () => { closeTutorial(); state.shellCam = true; $('chk-shellcam').checked = true; if (HV) HV.wantFire = true; };
  // (the howitzer's steps set the charge)
  tut.live = () => {
    if (plan.on) drawPlan();
    ann.update();
  };
  // The plan: the gun from above, its line of fire, its aiming posts, the dial sight's line to them and
  // the angle between (the dial reading), drawn each frame from the gun as it stands. A shift of the gun
  // off its place can be drawn exaggerated (plan.exag), or it would not show at this scale.
  const plan = { on: false, exag: 1, note: '' };
  const PS = 3.6, PCX = 150, PCY = 236;   // pixels per metre; where the gun's place is drawn
  const fmtAng = (rad) => fmtAngle(rad * 180 / Math.PI);
  const drawPlan = () => {
    const L = layable(), pp = L.posts; if (!pp) return;
    const svg = $('tut-plan'), o = L.off || { dx: 0, dz: 0 };
    const ox = L.x, oz = L.z, k = plan.exag;
    const at = (x, z) => [PCX + (x - ox) * PS, PCY + (z - oz) * PS];
    const eye = L.eye.getWorldPosition(new THREE.Vector3());
    const ex = L.x + (eye.x - L.root.position.x) + o.dx * k, ez = L.z + (eye.z - L.root.position.z) + o.dz * k;
    const gx = L.x + o.dx * k, gz = L.z + o.dz * k, h = gunHeading(), sy = h + dial.r, h0 = h - L.zero;
    const ray = (x, z, yaw, len) => { const [a, b] = at(x, z); return [a, b, a - Math.sin(yaw) * len, b - Math.cos(yaw) * len]; };
    const set = (id, attrs) => { const el = svg.querySelector('#' + id); for (const [n, v] of Object.entries(attrs)) el.setAttribute(n, typeof v === 'number' ? v.toFixed(1) : v); };
    const [x1, y1, x2, y2] = ray(gx, gz, h, 200);
    set('pl-fire', { x1, y1, x2, y2 });
    const [zx, zy, zx2, zy2] = ray(L.x, L.z, L.zero, 200);
    set('pl-zero', { x1: zx, y1: zy, x2: zx2, y2: zy2 });
    const [sx1, sy1, sx2, sy2] = ray(ex, ez, sy, 200);
    set('pl-sight', { x1: sx1, y1: sy1, x2: sx2, y2: sy2 });
    const [nx, ny] = at(pp.near.x, pp.near.z), [fx, fy] = at(pp.far.x, pp.far.z);
    set('pl-near', { cx: nx, cy: ny }); set('pl-far', { cx: fx, cy: fy });
    const [gpx, gpy] = at(gx, gz);
    set('pl-gun', { transform: `translate(${gpx.toFixed(1)} ${gpy.toFixed(1)}) rotate(${(-h * 180 / Math.PI).toFixed(2)})` });
    // the angle the dial reads: an arc from the line of fire round to the sight's line
    const r = 46, a0 = h, a1 = sy, p0 = [gpx - Math.sin(a0) * r, gpy - Math.cos(a0) * r], p1 = [gpx - Math.sin(a1) * r, gpy - Math.cos(a1) * r];
    set('pl-arc', { d: `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A ${r} ${r} 0 0 ${dial.r > 0 ? 0 : 1} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}` });
    const am = (a0 + a1) / 2, [lx, ly] = [gpx - Math.sin(am) * (r + 16), gpy - Math.cos(am) * (r + 16)];
    set('pl-read', { x: lx - 16, y: ly });
    svg.querySelector('#pl-read').textContent = fmtAng(dial.r);
    svg.querySelector('#pl-dial').textContent = `Dial sight: ${fmtAng(dial.r)} ${dial.r >= 0 ? 'left' : 'right'} of the line of fire`;
    const on0 = Math.abs(h0) < 5 / 60 * Math.PI / 180;   // (within 5 minutes: the model's own small offsets)
    svg.querySelector('#pl-line').textContent = on0 ? 'Line of fire: on the zero line' : `Line of fire: ${fmtAng(h0)} ${h0 > 0 ? 'left' : 'right'} of the zero line`;
    svg.querySelector('#pl-note').textContent = plan.note;
  };
  const showOnlyLabels = (keys) => {
    heavyLabels.forEach((o) => (o.visible = !!HV && o.userData.heavyPiece === HV && keys.includes(o.userData.key)));
    partLabels.forEach((o) => (o.visible = false));
    cutLabelObjs.forEach((o) => (o.visible = false));
    keys.forEach((k) => labelByKey[k] && (labelByKey[k].visible = true));
  };
  // The tutorial shows rather than tells: each step's script (its run) moves the camera round the gun and
  // the detachment, works the gun, and changes a one-line caption as it goes. The helpers it is given
  // stop it as soon as the step is left (by throwing STOP).
  const STOP = Symbol('stop');
  // the Continue button: waiting (press to go on), busy (the demonstration is running), or done (next step)
  const gate = { shown: false, waiting: false, done: false };
  const setNext = () => {
    const b = $('tut-next'), last = tut.i === STEPS.length - 1;
    b.textContent = gate.waiting ? 'Continue' : gate.done ? (last ? 'Finish' : 'Next step') : 'Continue';
    b.disabled = !gate.waiting && !gate.done;
    b.classList.toggle('ready', gate.waiting || gate.done);
  };
  let tutSlow = false, tutFocus = false;
  const _fd = new THREE.Vector3(), _fr = new THREE.Vector3();
  // Close up on the sights and the mechanism: the gun drawn from its own model in cutaway, its shield,
  // wheels and detachment taken away, so nothing stands between you and the working parts. The views
  // that are close-ups of the mechanism turn it on; any other view, or a man, turns it off.
  const FOCUS_VIEWS = new Set(['sights', 'drum', 'leftside', 'side', 'highangle', 'angles', 'anglesHigh']);
  // broadside on, from as far out as the pit allows, with a wider lens: the views for the lines drawn on the gun
  const VIEW_FOV = { angles: 64, anglesHigh: 72 };
  // In those close-ups, a soft fill light from over your shoulder, as a photographer would use: the
  // mechanism otherwise sits dark in the shadow of the pit (placed each frame, see the loop)
  const fillLight = new THREE.DirectionalLight(0xfff1dc, 0);
  scene.add(fillLight, fillLight.target);
  const setFocus = (on) => {
    if (tutFocus === on) return;
    tutFocus = on;
    const keep = $('btn-cutaway').classList.contains('on');   // (the cutaway as you had it, outside the tutorial)
    brigade.setOwnMeshes(P, on || keep);
    gun.setCutaway(on || keep);
    gun.wheels.forEach((w) => { w.visible = !on; });
    crew.hide(P, on);
    P.touched = true; P.dirty = true;
  };
  let tutArc = false;
  const tutReset = () => {
    setFocus(false);
    ann.show([]);
    if (tutArc) { tutArc = false; setArc(false); }
    plan.on = false; $('tut-plan').toggleAttribute('hidden', true); dial.set = false;
    if (heavies) for (const hp of heavies.pieces) hp.drill.holdAt = null;   // (a drill held to show it, let go)
    if (P.offset && (P.offset.dx || P.offset.dz)) P.setOffset(0, 0);
    ammoShow(false); chargeArcs([]); showLamps(false); burstShow(false); showSOS(false);
    if (P.fuzeAdj) { P.fuzeAdj = 0; arc.key = ''; }
    if (tutSlow) { tutSlow = false; state.slow = false; $('btn-slow').classList.remove('on'); setTimeScale(); }
    if (EYES[state.camMode] && !EYES[state.camMode].glasses) setCamMode('orbit');
  };
  const director = (tok) => {
    const live = () => { if (tok !== tut.tok) throw STOP; };
    const wait = async (secs) => { await sched.wait(secs); live(); };
    const until = async (cond, max = 30) => { let t = 0; while (!cond() && t < max) { await sched.wait(0.1); live(); t += 0.1; } };
    const local = (v) => P.site.localToWorld(v.clone());
    const d = {
      live, wait, until,
      // the caption: what is happening now. Each new caption waits until you have pressed Continue on the
      // one before (the demonstration never runs on ahead of you)
      async say(html) {
        live();
        if (gate.shown) { gate.waiting = true; setNext(); while (gate.waiting) { await sched.wait(0.05); live(); } setNext(); }
        gate.shown = true;
        const el = $('tut-caption'); el.innerHTML = html; el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh');
      },
      // lines drawn on the gun (see ann above): show these, and only these
      show(...keys) { live(); ann.show(keys); },
      // the trajectory overlay
      arc(on) { live(); tutArc = on; setArc(on); },
      labels(keys) { live(); showOnlyLabels(keys); },
      // fly to one of the gun's views (or [pos, target] in its frame, with its lens), and wait while it gets there
      async cam(view, secs = 2.2, fov = null) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(typeof view === 'string' && FOCUS_VIEWS.has(view));
        const [a, b] = typeof view === 'string' ? VIEWS[view]() : view.map((v) => local(v));
        flyTo(a, b, secs, fov || (typeof view === 'string' && VIEW_FOV[view]) || 42); await wait(secs);
      },
      // close to one of the detachment, from outside the gun, looking at him
      async man(role, secs = 2.0) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        const det = crew.of(P), m = det.roles[role], at = m.cur.root.clone(), ctr = P.site.position;
        // round him, the place that best shows his front, clear of the gun and the other men
        const f = new THREE.Vector3(-Math.sin(m.cur.yaw), 0, -Math.cos(m.cur.yaw));
        let best = null, bestS = -Infinity;
        for (let k = 0; k < 16; k++) {
          const a = k / 16 * Math.PI * 2, dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), c = at.clone().addScaledVector(dir, 2.4);
          let sc = dir.dot(f);
          if (Math.hypot(c.x - ctr.x, c.z - ctr.z) < 2.0) sc -= 3;   // (in the gun)
          for (const o of det.men) if (o !== m && Math.hypot(o.cur.root.x - c.x, o.cur.root.z - c.z) < 0.9) sc -= 2;
          // (nor with the gun between him and the camera)
          const mid = at.clone().lerp(c, 0.5); if (Math.hypot(mid.x - ctr.x, mid.z - ctr.z) < 1.3) sc -= 1.5;
          if (sc > bestS) { bestS = sc; best = c; }
        }
        const h = m.kneel ? 0.75 : 1.15;
        flyTo(best.setY(at.y + h + 0.6), at.clone().setY(at.y + h), secs);
        await wait(secs);
      },
      // look through one of the gun's eyes (its sights), or the dial sight turned onto the aiming posts
      // (the dial is turned onto the posts once in a step, and then keeps whatever reading it is given)
      eye(mode) { live(); if (mode === 'posts' && !dial.set) aimPosts(); setCamMode(mode); },
      setDefl, setAOS, setRange, setCharge, rangeMax,
      laid: async () => { await waitLaid(tok); live(); },
      // fire a round, and wait until it goes (the drill runs as ever: fuze, load, lay, fire)
      async fire() {
        live();
        if (P.busy) await until(() => !P.busy, 20);
        const f0 = P.firedAt || 0;
        P.cycle();
        await until(() => (P.firedAt || 0) !== f0, 40);
      },
      // shove the gun aside (or put it back), over `secs`
      async shift(dx, dz, secs = 0.25) {
        live();
        const o = P.offset || { dx: 0, dz: 0 }, a = { ...o };
        await sched.tween(secs, (k) => P.setOffset(a.dx + (dx - a.dx) * k, a.dz + (dz - a.dz) * k), ease.inOut); live();
      },
      slow(on) { live(); tutSlow = on; state.slow = on; $('btn-slow').classList.toggle('on', on); setTimeScale(); },
      // the dial sight, given an order for line (+ right): to turn the gun right the layer turns the
      // sight's head the other way by as much, so the posts leave his cross-hair until the gun has turned
      async dial(order, secs = 1.5) { live(); const r0 = dial.r, r1 = dial.r + order * Math.PI / 180; await sched.tween(secs, (k) => { dial.r = r0 + (r1 - r0) * k; }, ease.inOut); live(); },
      // the plan from above: shown or hidden; a note under it; how much to exaggerate a shift of the gun
      plan(on, note = '', exag = 1) { live(); if (on && !dial.set) aimPosts(); plan.on = on; plan.note = note; plan.exag = exag; $('tut-plan').toggleAttribute('hidden', !on); if (on) drawPlan(); },   // (an <svg> has no .hidden)
      roles: roleNames(P.type),
      piece: P,

      // lay your battery for a range along its present line, with the angle of sight to the ground at that
      // range (on a hilly map the ground there may be well above or below the guns)
      aimGround(yds) {
        live();
        const b = P.battery, o = orders[b], c = layout.centres[b], how = typeOf(b) === 'how45';
        const yaw = (o.bearing || 0) - THREE.MathUtils.degToRad(o.defl || 0), r = yds / PER_M;
        const x = c.x - Math.sin(yaw) * r, z = c.z - Math.cos(yaw) * r;
        const ci = how ? balOf(b).chargeFor(yds, 'shrapnel') : 0;
        applyTo(b, { yds, aos: THREE.MathUtils.clamp(sightAngle(b, false, H(x, z) - c.y, r, yds, ci, 'shrapnel'), -10, 10) });
        syncPanel();
      },
      // fly to [pos, target] given as world [x, height above the ground, z]
      async camWorld(pos, tgt, secs = 2.4, fov = 42) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        const [a, b] = [pos, tgt].map(([x, h, z]) => new THREE.Vector3(x, H(x, z) + h, z));
        flyTo(a, b, secs, fov); await wait(secs);
      },
      // fly to [pos, target] given across and along your gun's frame, their heights above the ground there
      async camGround(pos, tgt, secs = 2.2, fov = 42) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        const [a, b] = [pos, tgt].map((v) => { const w = P.site.localToWorld(new THREE.Vector3(v.x, 0, v.z)); w.y = H(w.x, w.z) + v.y; return w; });
        flyTo(a, b, secs, fov); await wait(secs);
      },
      // closer to the end of the trajectory (it must be showing): side-on to the burst, or to the impact
      async fallView(dist = 240, secs = 2.4) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        updateArc();
        const pt = (burstMark.visible ? burstMark.position : impactMark.position).clone();
        const { dir } = boreWorld(), f = new THREE.Vector3(dir.x, 0, dir.z).normalize(), left = new THREE.Vector3(f.z, 0, -f.x);
        const pos = pt.clone().addScaledVector(left, dist).addScaledVector(f, -dist * 0.3);
        pos.y = Math.max(pt.y, H(pos.x, pos.z)) + dist * 0.12;
        flyTo(pos, pt.clone().addScaledVector(f, -dist * 0.15), secs, 40); await wait(secs);
      },
      // ---- the ammunition tour (src/ammunition.js) ----
      // fly to a view of the table (and show it)
      async ammo(view, secs = 2.2) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        ammoShow(true);
        const [a, b] = ammo.root.userData.views[view].map((v) => ammo.root.localToWorld(v.clone()));
        flyTo(a, b, secs, 42); await wait(secs);
      },
      ammoLabels(keys) { live(); ammoShow(true); ammoLabels(keys); },
      // the fuze key: slid on over the nose, the time ring turned to a setting, the key slid off again
      async fuzeKey(to, secs = 3) {
        live();
        const fk = ammo.root && ammo.root.userData.fuzeKey;
        if (!fk) return;
        const r0 = fk.ring.rotation.z, r1 = fk.rot(to), at = ammo.root.position;
        fk.key.visible = true; fk.key.rotation.z = r0; fk.key.position.z = -fk.off;
        await sched.tween(0.9, (k) => { fk.key.position.z = -fk.off * (1 - k); }, ease.inOut); live();
        audio.ratchet(at);
        await sched.tween(secs, (k) => { const a = r0 + (r1 - r0) * k; fk.ring.rotation.z = a; fk.key.rotation.z = a; }, ease.inOut); live();
        audio.ratchet(at);
        await sched.wait(0.6); live();
        await sched.tween(0.8, (k) => { fk.key.position.z = -fk.off * k; }, ease.inOut); live();
        fk.key.visible = false;
      },
      // the howitzer's cartridge on the table: n bags left in it (5: the core and four increments)
      bags(n) { live(); const bags = ammo.root && ammo.root.userData.bags; if (bags) bags.forEach((b, i) => { b.visible = i < n; }); },
      burstTime: () => P.bal.trajectory(P.fuzeElev(), P.charge).burstT,
      fuzeAdj(s) { live(); P.fuzeAdj = s; arc.key = ''; },
      async burstSlow(t0, t1, secs) { live(); await burstPlay(t0, t1, secs, live); },
      qeFor: (yds, ci) => (P.bal.rangeMax(ci, 'he') < yds ? null : P.bal.yardsToQE(yds, ci, 'he')),
      chargeArcs(list, same) { live(); chargeArcs(list, same); },

      // ---- at night (src/night.js) ----
      night(tod) { live(); if (nightDemo.tod === null) nightDemo.tod = state.tod; state.tod = tod; applySky(); syncSky(); },
      sosShow(on) { live(); showSOS(on); },
      flares(on) { live(); nightDemo.flares = on; },
      lamps(on) { live(); showLamps(on); },
      sosLines() { live(); sosLines(); },
      sosRocket() {
        live();
        // from the British front line in front of your battery: the rocket climbs and bursts, red over green
        const c = layout.centres[P.battery], x = c.x, z = zBritish(x) - 2, at = new THREE.Vector3(x, H(x, z) + 1, z);
        fx.flare(at, new THREE.Vector3(0.5, 92, -3), false, 'red');
        fx.flare(at, new THREE.Vector3(-0.5, 80, -3), false, 'green');
        audio.burst(at.clone().setY(at.y + 120), 'gas');
      },
      sosFire: () => sosFire(),
      firstShot: () => nightDemo.first,
      now: () => sched.t,

      // ---- the fire mission (src/firemission.js) ----
      m: mission,
      // through the major's glasses at the observation post, on the target
      opView() { live(); state.op = mission.op; setCamMode('op'); },
      // at the battery's command post: the officer and the telephonist, from in front of them
      async cpView(secs = 2.4) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        const cp = crew.cpOf(P.battery), c = cp.c, f = cp.toGuns, side = new THREE.Vector3(-f.z, 0, f.x);
        const pos = c.clone().addScaledVector(f, 6.2).addScaledVector(side, 2.2), tgt = c.clone().addScaledVector(f, 2.2).addScaledVector(side, -0.3);
        pos.y = H(pos.x, pos.z) + 2.1; tgt.y = H(tgt.x, tgt.z) + 1.0;
        flyTo(pos, tgt, secs); await wait(secs);
      },
      // over the battery, from behind and to one side
      async batteryView(secs = 2.4) {
        live();
        if (EYES[state.camMode]) setCamMode('orbit');
        setFocus(false);
        flyTo(...VIEWS.battery(), secs); await wait(secs);
      },
      // the field telephone's buzzer, at the observation post or at the battery
      buzz(where) { live(); const at = where === 'op' ? mission.op.eye : crew.cpOf(P.battery).c; audio.phone(at); },
      // an order to the battery
      order(patch) { live(); applyTo(P.battery, patch); syncPanel(); },
      // the battery's orders as they stand
      get o() { return orders[P.battery]; },
      // the first order onto the mission's target: the range and the line (from the zero line, left +) as
      // measured on the map. Every gun's line is converged on the target (it is a narrow one).
      orderTarget(yds, lineLeft) {
        live();
        const b = P.battery, t = mission.t, c = layout.centres[b];
        applyTo(b, { target: t.id });
        orders[b].converge = { x: t.x, z: t.z, cx: c.x, cz: c.z };
        applyTo(b, { yds, defl: -(lineLeft - mission.switch) });
        syncPanel();
      },
      // the shell's time of flight, in whole seconds, as the gun is laid now
      tof() { const g = brigade.of(P.battery)[0]; return Math.round(g.bal.trajectory(g.totalElev() - g.gun.aosTarget, g.charge).tof); },
      // one round from the battery's No. 1 gun (the right-hand gun ranges for the battery), and what the
      // observation post saw of it: { along (metres over +), lineDeg (left +), why (unseen), kind }
      async rangingRound(onFired) {
        live();
        const g = brigade.of(P.battery)[0];
        await until(() => !g.busy && !g.laying, 30);
        let rec = null;
        obsWait.push({ p: g, op: mission.op, res: (r) => { rec = r; } });
        const f0 = g.firedAt || 0;
        g.cycle();
        await until(() => (g.firedAt || 0) !== f0, 40);
        if (onFired) await onFired();
        await until(() => rec, 60);
        return rec;
      },
      // battery fire: every gun, `rounds` rounds each, `gap` seconds between guns
      async batteryFire(rounds = 2, gap = 5) {
        live();
        const was = { scope: state.scope, interval: state.interval };
        state.scope = 'battery'; state.interval = gap;
        try { for (let i = 0; i < rounds; i++) { await fireOrder(); live(); } } finally { state.scope = was.scope; state.interval = was.interval; }
      },
    };
    // a siege howitzer: its own views, men, laying and drill (src/heavy/tutorial6.js)
    if (HV) {
      const hp = HV, root = hp.gun.root, det = heavyCrew && heavyCrew.dets.find((x) => x.p === hp);
      let travBusy = false;
      Object.assign(d, {
        piece: hp,
        show() { live(); },   // (no lines are drawn on the howitzer)
        labels(keys) { live(); heavyLabels.forEach((o) => { o.visible = o.userData.heavyPiece === hp && keys.includes(o.userData.key); }); },
        async cam(view, secs = 2.2, fov = null) {
          live();
          if (EYES[state.camMode]) setCamMode('orbit');
          const [a, b] = typeof view === 'string' ? heavyView(view) : view.map((v) => root.localToWorld(v.clone()));
          flyTo(a, b, secs, fov || 42); await wait(secs);
        },
        async man(role, secs = 2.0) {
          live();
          if (EYES[state.camMode]) setCamMode('orbit');
          if (!det) return;
          const m = det.R[role], at = m.cur.root.clone(), ctr = root.position;
          const f = new THREE.Vector3(-Math.sin(m.cur.yaw), 0, -Math.cos(m.cur.yaw));
          let best = null, bestS = -Infinity;
          for (let k = 0; k < 16; k++) {
            const a = k / 16 * Math.PI * 2, dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), c = at.clone().addScaledVector(dir, 2.8);
            let sc = dir.dot(f);
            if (Math.hypot(c.x - ctr.x, c.z - ctr.z) < 2.6) sc -= 3;   // (in the howitzer)
            for (const o of det.men) if (o !== m && Math.hypot(o.cur.root.x - c.x, o.cur.root.z - c.z) < 0.9) sc -= 2;
            const mid = at.clone().lerp(c, 0.5); if (Math.hypot(mid.x - ctr.x, mid.z - ctr.z) < 1.6) sc -= 1.5;
            if (sc > bestS) { bestS = sc; best = c; }
          }
          const h = m.kneel ? 0.75 : 1.15;
          flyTo(best.setY(at.y + h + 0.6), at.clone().setY(at.y + h), secs);
          await wait(secs);
        },
        setRange(yds) { live(); heavies.layRange(hbat, yds); syncPanel(); },
        setCharge(ci) { live(); hbat.chargeFixed = ci; heavies.lay(hbat, hbat.target); syncPanel(); },
        rangeMax: () => hbat.B.rangeMax(hbat.charge ?? hbat.TY.full, hbat.ammo === 'shrapnel' ? 'shrapnel' : 'he'),
        aos: () => hbat.aos || 0,
        setAmmo(k) { live(); hbat.ammo = k; heavies.lay(hbat, hbat.target); arc.key = ''; syncPanel(); },
        // a switch on the saddle's traverse, the handwheel turned (about 1° a second, ASSUMED)
        setDefl(deg) {
          live();
          const d0 = hbat.defl || 0, secs = Math.max(0.6, Math.abs(deg - d0));
          travBusy = true;
          sched.tween(secs, (k) => { heavies.setDefl(hbat, d0 + (deg - d0) * k); }, ease.inOut).then(() => { travBusy = false; syncPanel(); });
        },
        async laid() { await wait(0.25); while (hp.drill.laying || travBusy) await wait(0.1); },
        // the order to fire: the round goes when it is loaded and laid (and not held: d.to, d.release)
        async fire() {
          live();
          const r0 = hp.drill.round;
          hp.wantFire = true;
          await until(() => hp.drill.round !== r0, 90);
        },
        // run the drill on to a point in its cycle, and hold it there; let it go on
        async to(t) { live(); hp.drill.holdAt = t; await until(() => hp.drill.cycle >= t - 1e-3, 40); },
        release() { live(); hp.drill.holdAt = null; },
        async shift() { live(); },
        roles: null,
      });
    }
    return d;
  };
  // ---- the ammunition, cut in half (src/ammunition.js): a table beside your gun ----
  const ammo = { root: null, type: null, labels: {}, on: false };
  // show these labels: staggered in the order given (left to right along the round): above, below, higher, lower
  const AMMO_TIERS = ['up1', 'down1', 'up2', 'down2'];
  const ammoLabels = (keys) => {
    for (const [k, o] of Object.entries(ammo.labels)) {
      const i = keys.indexOf(k);
      o.visible = i >= 0;
      if (i >= 0) { o.element.classList.remove(...AMMO_TIERS); o.element.classList.add(AMMO_TIERS[i % 4]); }
    }
  };
  const ammoShow = (on) => {
    if (on) {
      if (!ammo.root || ammo.type !== P.type) {
        if (ammo.root) scene.remove(ammo.root);
        ammo.root = buildAmmoDisplay(m, P.type); ammo.type = P.type; ammo.labels = {};
        // (never hidden by the declutter: staggered above and below the round instead, two deep, each
        // with a leader line to its part)
        for (const [k, a] of Object.entries(ammo.root.userData.anchors)) {
          const o = mkLabel('tlabel ammo', `<b>${a.text[0]}</b><small>${a.text[1]}</small>`);
          o.position.copy(a.at); ammo.root.add(o); ammo.labels[k] = o;
        }
        scene.add(ammo.root);
      }
      // behind the gun and to its right, clear of the emplacement
      const at = P.site.localToWorld(new THREE.Vector3(3.4, 0, 6.4)); at.y = H(at.x, at.z);
      ammo.root.position.copy(at); ammo.root.rotation.y = P.yaw; ammo.root.updateMatrixWorld(true);
    }
    ammo.on = on;
    if (ammo.root) ammo.root.visible = on;
    // (the table's close-ups come in nearer than the camera is otherwise allowed)
    if (on && ammo.minD === undefined) { ammo.minD = controls.minDistance; controls.minDistance = 0.06; }
    if (!on && ammo.minD !== undefined) { controls.minDistance = ammo.minD; ammo.minD = undefined; }
    if (!on) ammoLabels([]);
  };
  // ---- a shrapnel shell bursting, slowed down (src/ammunition.js), out near the target, 20 m up ----
  const burst = { demo: null };
  const burstShow = (on) => {
    if (on && !burst.demo) { burst.demo = buildBurstDemo(m); scene.add(burst.demo.group); }
    if (!burst.demo) return;
    burst.demo.group.visible = on;
    if (on) {
      const { dir } = boreWorld(), f = new THREE.Vector3(dir.x, 0, dir.z).normalize();
      const O = P.site.localToWorld(new THREE.Vector3(0, 0, -2450)); O.y = H(O.x, O.z) + 20;
      const fl = f.clone().setY(-0.1).normalize();   // (coming down, a few degrees below the horizontal)
      burst.demo.group.position.copy(O);
      burst.demo.group.lookAt(O.clone().sub(fl));      // (its −z along the flight)
      burst.demo.group.updateMatrixWorld(true);
    }
  };
  // play it from t0 to t1 (seconds of real time) over secs, the camera alongside the case
  const burstPlay = async (t0, t1, secs, live) => {
    burstShow(true);
    const D = burst.demo, G = D.group;
    if (EYES[state.camMode]) setCamMode('orbit');
    setFocus(false); camTween = null;
    const fov0 = camera.fov; camera.fov = 38; camera.updateProjectionMatrix();
    await sched.tween(secs, (k) => {
      const t = t0 + (t1 - t0) * k, c = D.set(t), after = Math.max(0, t);
      const look = c.clone().add(new THREE.Vector3(0, 0, -(0.15 + Math.min(2.4, D.DV * after * 0.55))));
      camera.position.copy(G.localToWorld(look.clone().add(new THREE.Vector3(2.7, 0.55, 0.5))));
      controls.target.copy(G.localToWorld(look));
    }, (k) => k);   // (linear: slowed time runs evenly)
    live();
    camera.fov = fov0; camera.updateProjectionMatrix();
  };
  // ---- the howitzer's charges: a trajectory for each, from the muzzle along the line of fire ----
  const cArcs = { group: new THREE.Group(), items: [], mats: [] };
  scene.add(cArcs.group);
  const CHARGE_COLS = [0x8fc1ee, 0x9ad08a, 0xf2d46e, 0xf2a54e, 0xe0705a];
  const chargeArcs = (list, sameTarget = false) => {
    for (const o of cArcs.items) { cArcs.group.remove(o); if (o.geometry) o.geometry.dispose(); }
    cArcs.items = [];
    if (!list.length) return;
    const { pos, dir } = boreWorld(), h = new THREE.Vector3(dir.x, 0, dir.z).normalize(), dt = 0.02;
    for (const { ci, qe } of list) {
      const ch = chargeOf(spec, ci, P.ammo), K = ch.k * AIR.rho, v0 = ch.mv * P.mv * AIR.mvF, e = THREE.MathUtils.degToRad(qe);
      const p = pos.clone(), v = h.clone().multiplyScalar(v0 * Math.cos(e)).setY(v0 * Math.sin(e)), pts = [p.clone()];
      let t = 0, n = 0;
      while (t < 200) {
        const sp = v.length();
        v.x += -K * sp * v.x * dt; v.y += (-K * sp * v.y - 9.81) * dt; v.z += -K * sp * v.z * dt;
        p.addScaledVector(v, dt); t += dt; n++;
        if (p.y < H(p.x, p.z)) break;
        if (n % 10 === 0) pts.push(p.clone());
      }
      pts.push(p.clone());
      const mt = cArcs.mats[ci] || (cArcs.mats[ci] = lineMat({ color: CHARGE_COLS[ci], opacity: 0.95 }));
      mt.resolution.set(innerWidth, innerHeight);
      const g = new LineGeometry(); g.setPositions(pts.flatMap((q) => [q.x, q.y, q.z]));
      const line = new Line2(g, mt); line.frustumCulled = false; line.renderOrder = 5;
      cArcs.group.add(line); cArcs.items.push(line);
      const range = Math.hypot(p.x - pos.x, p.z - pos.z) * PER_M, desc = Math.round(Math.atan2(-v.y, Math.hypot(v.x, v.z)) * 180 / Math.PI);
      const lab = mkLabel('tlabel burst', `Charge ${ch.name} <b>${sameTarget ? `${qe.toFixed(1)}°` : fmtYds(range)}</b><small>${sameTarget ? `comes down at ${desc}° · ${t.toFixed(0)} s` : `${t.toFixed(0)} s · comes down at ${desc}°`}</small>`);
      // (labelled at its highest point when they all end together, else where it lands)
      const top = pts.reduce((a, q) => (q.y > a.y ? q : a), pts[0]);
      lab.position.copy(sameTarget ? top : p).setY((sameTarget ? top.y : p.y) + 4); lab.visible = true;
      cArcs.group.add(lab); cArcs.items.push(lab);
    }
  };
  // ---- at night (src/night.js): flares forced on, lamps on the aiming posts, the SOS ----
  const nightDemo = { flares: false, first: null, armed: false, tod: null };
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.4), fog: false });
  const lampGeo = new THREE.SphereGeometry(0.05, 10, 8);
  const lamps = new THREE.Group(); lamps.visible = false; scene.add(lamps);
  const showLamps = (on) => {
    lamps.clear();
    if (on) {
      const pp = emp.postsFor(P.id);
      if (pp) {
        // the near lamp low, the far one high, so the two are told apart in the sight; each hung a little to
        // the side of its post (the far one twice as far), so the near post doesn't hide the far lamp and
        // the two still stand in line, one above the other, when the gun is on its line
        const dx = pp.far.x - pp.near.x, dz = pp.far.z - pp.near.z, L = Math.hypot(dx, dz) || 1, sx = -dz / L, sz = dx / L;
        for (const [p, h, off] of [[pp.near, 0.35, 0.09], [pp.far, 1.7, 0.18]]) { const l = new THREE.Mesh(lampGeo, lampMat); l.position.set(p.x + sx * off, p.y + h, p.z + sz * off); lamps.add(l); }
      }
    }
    lamps.visible = on;
  };
  // Every battery's SOS line: a stretch of no man's land straight in front of it, just short of the
  // enemy's wire, where an attack on the infantry it covers would form up and cross; as wide as the
  // battery's guns are spread, and a little more. Each battery is laid on the middle of its own, its
  // guns in a parallel sheaf, so the four lines lie side by side along the front.
  const SOS = (() => {
    const out = {};
    for (const b of BATTERY_IDS) {
      const xs = brigade.of(b).map((p) => p.x), x0 = Math.min(...xs) - 30, x1 = Math.max(...xs) + 30, cx = (x0 + x1) / 2;
      const zAt = (x) => zGerman(x) + 60;
      const pts = []; for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12, z = zAt(x); pts.push(new THREE.Vector3(x, H(x, z) + 0.8, z)); }
      out[b] = { pts, centre: new THREE.Vector3(cx, H(cx, zAt(cx)), zAt(cx)) };
    }
    return out;
  })();
  const sosLines = () => {
    for (const b of BATTERY_IDS) {
      const o = orders[b], c = layout.centres[b], S = SOS[b].centre, dx = S.x - c.x, dz = S.z - c.z, D = Math.hypot(dx, dz);
      const yds = Math.round(D * PER_M / 25) * 25, how = typeOf(b) === 'how45';
      o.target = ''; o.converge = null; o.mapYds = 0; o.defl = 0;
      o.bearing = Math.atan2(-dx, -dz);
      if (how) o.charge = balOf(b).chargeFor(yds, 'shrapnel');
      o.aos = THREE.MathUtils.clamp(sightAngle(b, false, S.y - c.y, D, yds, how ? o.charge : 0, 'shrapnel'), -10, 10);
      applyTo(b, { yds, ammo: 'shrapnel' });
    }
    syncPanel();
  };
  // the SOS lines drawn on the ground, each with its battery's name
  const sosDraw = { group: new THREE.Group(), mat: null };
  sosDraw.group.visible = false; scene.add(sosDraw.group);
  const showSOS = (on) => {
    if (on && !sosDraw.mat) {
      sosDraw.mat = lineMat({ color: 0xe8553e, opacity: 0.95, linewidth: 5 }); cArcs.mats.push(sosDraw.mat);
      for (const b of BATTERY_IDS) {
        const g = new LineGeometry(); g.setPositions(SOS[b].pts.flatMap((q) => [q.x, q.y, q.z]));
        const l = new Line2(g, sosDraw.mat); l.frustumCulled = false; sosDraw.group.add(l);
        // (staggered, left to right along the front, so neighbours' names don't sit on one another)
        const order = BATTERY_IDS.slice().sort((p, q) => SOS[p].centre.x - SOS[q].centre.x).indexOf(b);
        const lab = mkLabel(`tlabel sos${order % 2 ? ' alt' : ''}`, `${BATTERIES[b].name}<small>SOS line</small>`);
        lab.position.copy(SOS[b].centre).setY(SOS[b].centre.y + 2); lab.visible = true; sosDraw.group.add(lab);
      }
    }
    if (sosDraw.mat) sosDraw.mat.resolution.set(innerWidth, innerHeight);
    sosDraw.group.visible = on;
  };
  // the SOS answered: each battery turns out (15–25 s), then every gun fires as fast as it can, for a few rounds
  const sosFire = async () => {
    nightDemo.first = null; nightDemo.armed = true;
    const jobs = [];
    for (const b of BATTERY_IDS) {
      const out = 15 + Math.random() * 10;
      for (const p of brigade.of(b)) jobs.push((async () => {
        await sched.wait(out + Math.random() * 2.5);
        for (let r = 0; r < 4; r++) { await p.cycle(); }
      })());
    }
    await Promise.all(jobs);
    nightDemo.armed = false;
  };
  // Set up a fire mission for your gun's battery: the observation post that serves it and can see the
  // target, and the target (the machine-gun post in the enemy's front line). Returns what the steps need
  // to describe it.
  const startMission = () => {
    const b = P.battery, t = TARGETS.find((x) => x.id === 'mg');
    if (barrage.has(b)) { barrage.stop(); relayBarrageGuns(); syncBarrage(); }
    const look = new THREE.Vector3(t.x, t.y + 1.5, t.z);
    const sees = (op) => !sightLine(op.eye, look.clone().setY(look.y + 4), env.opticalDepth);
    const mine = OPS.filter((o) => o.serves.includes(b));
    const op = mine.find((o) => o.kind !== 'trench' && sees(o)) || mine.find(sees) || mine[0] || OPS[0];
    Object.assign(mission, { on: true, op, look, t, b });
    // the range and line on the map, from the battery's centre
    const c = layout.centres[b], dx = t.x - c.x, dz = t.z - c.z;
    mission.mapYds = Math.round(Math.hypot(dx, dz) * PER_M / 25) * 25;
    mission.switch = THREE.MathUtils.radToDeg(Math.atan2(-dx, -dz));   // from the zero line, left +
    for (const o of OPS) o.series = {};
    return mission;
  };
  function showStep(i) {
    tut.i = i;
    const st = STEPS[i];
    const tok = ++tut.tok;
    tutReset();
    // a step about the detachment needs the men there
    if ((st.crew || (st.labels || []).some((k) => /^no\d$/.test(k))) && !state.crews) setCrews(true);
    $('tut-step').textContent = `${i + 1} of ${STEPS.length}`;
    $('tut-title').textContent = st.title;
    $('tut-body').innerHTML = st.body;
    $('tut-caption').innerHTML = '';
    $('tut-progress').style.width = `${((i + 1) / STEPS.length) * 100}%`;
    $('tut-back').disabled = i === 0;
    Object.assign(gate, { shown: false, waiting: false, done: !st.run });
    setNext();
    $('tut-act').hidden = !st.action;
    if (st.action) $('tut-act').textContent = st.action.label;
    showOnlyLabels(st.labels || []);
    if (st.view === 'sight') setCamMode('sight');
    else if (st.view) { setCamMode('orbit'); controls.autoRotate = false; setFocus(FOCUS_VIEWS.has(st.view)); flyTo(...VIEWS[st.view]()); }
    if (st.run) st.run(director(tok)).then(() => { if (tok === tut.tok) { gate.done = true; setNext(); } }).catch((e) => { tut.ended = e === STOP ? 'stopped' : String(e && e.stack || e); if (e !== STOP) console.error(e); });
  }
  function openTutorial(kind = 'lay') {
    if (P.busy) return;
    if (HV && (HV.type === 'bange155' || HV.type === 'rim155')) selectAny(P.id, { fly: false });   // (the French heavies have no tour yet: the field gun's)
    showPanel(null);
    if (kind === 'mission') { startMission(); STEPS = fireMissionSteps({ BATTERIES, how: P.type === 'how45' }); }
    else if (kind === 'ammo') STEPS = ammunitionSteps(P.type);
    else if (kind === 'night') STEPS = nightSteps();
    else if (kind === 'supply') STEPS = supplySteps(supplyRoute, roads);
    else STEPS = HV && HV.type !== 'bange155' && HV.type !== 'rim155' ? (HV.type === 'gun60' ? heavySteps60 : heavySteps6)({ fireWithCam: fireWithCamHeavy }) : LAY_STEPS;
    tut.open = true;
    document.body.classList.add('touring');
    $('tutorial').hidden = false;
    showStep(0);
  }
  function closeTutorial() {
    tut.open = false;
    tut.tok++;
    if (mission.on) { mission.on = false; mission.look = null; obsWait.length = 0; audio.hush(); }
    // (the night tour: its flares off again, and the clock back where it was)
    nightDemo.flares = false; nightDemo.armed = false;
    supplyRoute.show(0);
    if (nightDemo.tod !== null) { state.tod = nightDemo.tod; nightDemo.tod = null; applySky(); syncSky(); }
    tutReset();
    document.body.classList.remove('touring');
    $('tutorial').hidden = true;
    refreshLabels();
    if (EYES[state.camMode]) setCamMode('orbit');
    // (the wider lens of the views for the lines on the gun goes back to the usual one)
    if (state.camMode === 'orbit' && camera.fov !== 42) { if (camTween) camTween.f1 = 42; camera.fov = 42; camera.updateProjectionMatrix(); }
  }
  $('tut-again').addEventListener('click', () => showStep(tut.i));
  // ---------------- the guided tours (in the Menu) ----------------
  $('menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-start]');
    if (!b) return;
    showMenu(false); showPanel(null); showHelp(false);
    const k = b.dataset.start;
    if (k === 'heavy') { selectAny('S1', { fly: false }); openTutorial('lay'); }
    else if (k === 'heavy60') { selectAny('H1', { fly: false }); openTutorial('lay'); }
    else if (k === 'barrage') {
      if (tut.open) closeTutorial();
      showPanel('plan');
      flyTo(...VIEWS.barrage(), 2.4);
      if (!barrage.on) $('btn-barrage').click();
    } else { if (HV) selectPiece(P.id, { fly: false }); openTutorial(k); }
  });
  // (in Palestine there is no light railway: the shell's journey goes by camel)
  if (MAP.rear && !MAP.rear.light) {
    const sm = document.querySelector('[data-start="supply"] small');
    if (sm) sm.textContent = 'From the camel lines, by camel convoy to the dump, up the tracks by night, to the battery’s store and the gun.';
  }
  $('tut-close').addEventListener('click', closeTutorial);
  $('tut-back').addEventListener('click', () => tut.i > 0 && showStep(tut.i - 1));
  $('tut-next').addEventListener('click', () => {
    if (gate.waiting) { gate.waiting = false; return; }      // on to the next caption
    if (!gate.done) return;                                  // (the demonstration is still running)
    if (tut.i < STEPS.length - 1) showStep(tut.i + 1); else closeTutorial();
  });
  $('tut-act').addEventListener('click', () => STEPS[tut.i].action && STEPS[tut.i].action.fn());

  // when zoomed well out the shell itself is too small to see, so a bright dot marks it
  const shellMark = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  shellMark.visible = false;
  scene.add(shellMark);
  // zooming the shell camera in and out: from right behind the shell to a wide view of the flight
  const zoomFollow = (f) => { state.followZoom = THREE.MathUtils.clamp(state.followZoom * f, 1, 1500); };
  // field glasses: scroll to zoom, drag to look round
  const zoomGlass = (f) => { if (state.glass.naked) return; state.glass.fov = THREE.MathUtils.clamp(state.glass.fov * f, 1.5, 30); camera.fov = state.glass.fov; camera.updateProjectionMatrix(); };
  // Free camera: fly anywhere. Drag to look, W A S D to move where you look, Q / E down and up,
  // Shift for speed, scroll to change the speed.
  // the speed you fly at: the speed set (scroll, or − =), multiplied as you climb, so that low down you can
  // creep round a gun and high up cross the map in a few seconds
  // (with the square root of the height, so that a long climb gathers speed steadily, not headlong)
  const flyBoost = () => THREE.MathUtils.clamp(Math.sqrt(Math.max(0, camera.position.y - H(camera.position.x, camera.position.z)) / 3), 1, 25);
  // (with the height you are above the ground under you; with the glasses up, the glasses' note instead)
  // where the free camera may go: x0, x1, z0, z1, and the most it may climb above the ground (m)
  const FLY_BOX = [-3050, 3050, -6700, 3550, 700];   // (inside the country built field by field: src/landscape.js)
  const freeHud = () => {
    const f = state.fly, now = f.speed * flyBoost(), p = camera.position, up = fmtHeight(Math.max(0, p.y - H(p.x, p.z)));
    if (f.glass) {
      const txt = `Field glasses ×${(39 / state.glass.fov).toFixed(0)} · ${up} above the ground · drag to look round, scroll to zoom`;
      if (txt !== f.shown) { $('sight-name').textContent = txt; f.shown = txt; }
      return;
    }
    // (one quiet line at the top; the keys open under it when the pointer is on it)
    const txt = `<b>Free camera</b><span>${up} up · ${fmtSpeed(now)}${now > f.speed * 1.05 ? ' (faster as you climb)' : ''}${f.edge ? ' · edge of the map' : ''}</span><i>Keys ▾</i>`
      + `<div class="fh-keys">drag to look · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows move · <kbd>Q</kbd><kbd>E</kbd> down / up · <kbd>Shift</kbd> ×3<br><kbd>G</kbd> field glasses · double-click to glide there · scroll or <kbd>−</kbd><kbd>=</kbd> speed · <kbd>Esc</kbd> leave</div>`;
    if (txt !== f.shown) { $('freehud').innerHTML = txt; f.shown = txt; }
  };
  const setFlySpeed = (k) => { state.fly.speed = THREE.MathUtils.clamp(state.fly.speed * k, 0.5, 300); freeHud(); };
  const toggleFree = () => setCamMode(state.camMode === 'free' ? 'orbit' : 'free');
  $('btn-free').addEventListener('click', toggleFree);
  renderer.domElement.addEventListener('wheel', (e) => {
    if (state.camMode === 'free' && state.fly.glass) {
      e.preventDefault();
      state.glass.fov = THREE.MathUtils.clamp(state.glass.fov * Math.exp(THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.002), 1.5, 30);
      camera.fov = state.glass.fov; camera.updateProjectionMatrix(); freeHud();
      return;
    }
    if (state.camMode === 'free') { e.preventDefault(); setFlySpeed(Math.exp(-THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.002)); return; }
    if (state.camMode === 'shell') { e.preventDefault(); zoomFollow(Math.exp(THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.0025)); }
    else if (glassMode()) { e.preventDefault(); zoomGlass(Math.exp(THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.002)); }
  }, { passive: false });
  {
    let drag = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { if (glassMode() || state.camMode === 'free') { drag = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); } });
    renderer.domElement.addEventListener('pointermove', (e) => {
      if (drag && state.camMode === 'free') {
        // (a drag the height of the screen turns about 140°; with the glasses up, about the height of their view)
        const k = 2.4 / renderer.domElement.clientHeight * (state.fly.glass ? camera.fov / 42 : 1);
        state.fly.yaw -= (e.clientX - drag.x) * k;
        state.fly.pitch = THREE.MathUtils.clamp(state.fly.pitch - (e.clientY - drag.y) * k, -1.5, 1.5);
        drag = { x: e.clientX, y: e.clientY };
        return;
      }
      if (!drag || !glassMode()) return;
      const k = THREE.MathUtils.degToRad(camera.fov) / renderer.domElement.clientHeight;
      state.glass.yaw += (e.clientX - drag.x) * k; state.glass.pitch = THREE.MathUtils.clamp(state.glass.pitch + (e.clientY - drag.y) * k, -0.4, 0.4);
      drag = { x: e.clientX, y: e.clientY };
    });
    renderer.domElement.addEventListener('pointerup', () => { drag = null; });
  }
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT' || (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    // the start screen: Escape to explore; the buttons take Enter and Tab as ever
    // in the tutorial: Space, Enter or → to continue, ← to go back a step
    if (tut.open && (k === ' ' || k === 'enter' || k === 'arrowright')) { e.preventDefault(); $('tut-next').click(); return; }
    if (tut.open && k === 'arrowleft') { e.preventDefault(); $('tut-back').click(); return; }
    if (k === 'f' && e.shiftKey) { $('chk-rapid').checked = !$('chk-rapid').checked; $('chk-rapid').dispatchEvent(new Event('change')); caption($('chk-rapid').checked ? 'Keep firing: on' : 'Keep firing: off', 1.5); }
    else if (k === 'f') fireOrder();
    else if (k === 'b') toggleBreech();
    else if (k === 't') setArc(!arc.on);
    else if (k === 'y') { setFollow(!state.shellCam); caption(state.shellCam ? 'Follow the shell: on' : 'Follow the shell: off', 1.5); }
    else if (k === 'c') toggleFree();
    else if (k === 'r') $('btn-cinema').click();
    else if (k === 'x') $('btn-slow').click();
    else if (k === 'g' && state.camMode === 'balloonglass') toBasket();
    else if (k === 'g' && nearBasket()) { state.glass.naked = false; lookThrough('balloonglass'); }
    else if (k === 'g' && glassMode()) setNaked(!state.glass.naked);
    else if (k === 'g' && state.camMode === 'free') freeGlass(!state.fly.glass);
    else if (k === 'l') setMapLabels(!state.mapLabels);
    else if (k === 'j') { setPeople(!state.people); caption(state.people ? 'Who\u2019s who: on' : 'Who\u2019s who: off', 1.5); }
    else if (k === 'k') setCrews(!state.crews);
    else if (k === 'n') { setSpeech(!state.speech); caption(state.speech ? 'Words of command: on' : 'Words of command: off', 1.5); }
    else if (k === 'm') { setSound(!state.sound); caption(state.sound ? 'Sound on' : 'Sound off', 1.2); }
    else if (k === 'h') setClean(!document.body.classList.contains('clean'));
    else if (k === '?') showHelp($('helpbox').hidden);
    else if (k === '/') { e.preventDefault(); showMenu(true); }
    else if (k >= '1' && k <= '5' && !e.shiftKey) { const t = DOCK_KEYS[+k - 1]; if (t === 'free') toggleFree(); else showPanel(t); }
    else if (k === 'z' && state.camMode !== 'free') fplan.cease();
    else if (k === 'v' && state.camMode !== 'free') {
      const seq = ['overview', 'battery', 'brigade', 'target', 'barrage'];
      state.viewI = ((state.viewI ?? 0) + (e.shiftKey ? seq.length - 1 : 1)) % seq.length;
      setCamMode('orbit'); flyTo(...VIEWS[seq[state.viewI]](), 1.8);
      caption(`View: ${seq[state.viewI]}`, 1.2);
    }
    else if (k === 'o' && OPS.length) {
      const i = state.camMode === 'op' && state.op ? OPS.indexOf(state.op) : -1;
      state.op = OPS[(i + (e.shiftKey ? OPS.length - 1 : 1) + OPS.length) % OPS.length];
      setCamMode('op');
    }
    else if (k === '[' || k === ']') {
      const ids = HV ? heavies.pieces.map((q2) => q2.id) : brigade.pieces.map((q2) => q2.id), i = ids.indexOf(HV ? HV.id : P.id);   // (all the heavy pieces, battery after battery)
      selectAny(ids[(i + (k === ']' ? 1 : ids.length - 1)) % ids.length]);
    }
    else if (k === ',' || k === '.') { state.tod = (state.tod + (k === '.' ? 0.25 : -0.25) + 24) % 24; applySky(); }
    else if (k === 'p') { perf.show = !perf.show; $('perfhud').hidden = !perf.show; }
    else if (state.camMode === 'free' && (k === '-' || k === '_')) setFlySpeed(1 / 1.5);
    else if (state.camMode === 'free' && (k === '=' || k === '+')) setFlySpeed(1.5);
    else if (state.camMode === 'shell' && (k === '-' || k === '_')) zoomFollow(1.6);
    else if (state.camMode === 'shell' && (k === '=' || k === '+')) zoomFollow(1 / 1.6);
    else if (glassMode() && (k === '-' || k === '_')) zoomGlass(1.4);
    else if (glassMode() && (k === '=' || k === '+')) zoomGlass(1 / 1.4);
    else if (k === 'escape') {
      if (!menu.hidden) showMenu(false);
      else if (!$('helpbox').hidden) showHelp(false);
      else if (openPane) showPanel(null);
      else if (tut.open) closeTutorial();
      else if (state.camMode === 'free' && state.fly.glass) freeGlass(false);
      else if (state.camMode !== 'orbit') setCamMode('orbit');
      else if (document.body.classList.contains('clean')) setClean(false);
    }
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  let curW = 0, curH = 0;
  const fitToWindow = () => {
    const w = app.clientWidth || window.innerWidth, h = app.clientHeight || window.innerHeight;
    if (!w || !h || (w === curW && h === curH)) return;
    curW = w; curH = h;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h); composer.setSize(w, h); labels.setSize(w, h);
    for (const mt of [arcMat, arcMatAfter, ...barrage.mats, ...ann.mats, ...cArcs.mats]) mt.resolution.set(w, h);
    bloom.setSize(w, h);
  };
  window.addEventListener('resize', fitToWindow);
  new ResizeObserver(fitToWindow).observe(app);

  // Adaptive resolution, as a safety net only: if frames get slow it steps down, never below 1×.
  const maxPR = Math.min(window.devicePixelRatio, 1.5);
  let perfT = 0, perfN = 0;
  const adaptResolution = (frameDt) => {
    perfT += frameDt; perfN++;
    if (perfT < 1.5) return;
    const avg = perfT / perfN;
    perfT = 0; perfN = 0;
    let next = pixelRatio;
    if (avg > 1 / 38 && pixelRatio > 1) next = Math.max(1, pixelRatio - 0.25);
    else if (avg < 1 / 58 && pixelRatio < maxPR) next = Math.min(maxPR, pixelRatio + 0.25);
    if (next !== pixelRatio) {
      pixelRatio = next;
      renderer.setPixelRatio(pixelRatio);
      composer.setPixelRatio(pixelRatio);
      curW = 0; fitToWindow();
    }
  };

  // ---------------- start with the chosen gun ----------------
  selectPiece(startId, { fly: false });
  if (startHeavy && heavies) selectAny(startHeavy, { fly: false });
  {
    const [pos, tgt] = VIEWS.overview();
    camera.position.copy(pos); controls.target.copy(tgt);
  }

  // ---------------- loop ----------------
  await step(95, 'Laying the guns…');
  const clock = new THREE.Clock();
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), tmpV = new THREE.Vector3(), aimV = new THREE.Vector3();
  // The shell's speed in the shell camera's readout: tinted while it is faster than sound, the tint fading
  // through the transonic band (about Mach 1.2 down to 0.8) to plain once it is subsonic.
  const SOUND = 340;   // m/s, near the ground on a mild day
  const speedSpan = (v) => {
    const M = v / SOUND, k = THREE.MathUtils.smoothstep(M, 0.8, 1.2);
    const word = M > 1.2 ? 'supersonic' : M > 0.8 ? 'transonic' : '';
    const c = (a, b) => Math.round(a + (b - a) * k);
    const col = `rgb(${c(239, 255)}, ${c(230, 168)}, ${c(207, 72)})`;
    return `<span class="mach" style="color:${col}" title="Mach ${M.toFixed(2)}">${fmtSpeed(v)}${word ? ` <small style="opacity:${(0.45 + 0.55 * k).toFixed(2)}">${word} · Mach ${M.toFixed(2)}</small>` : ''}</span>`;
  };
  const tmpV2 = new THREE.Vector3(), fpV = new THREE.Vector3(), fpSide = new THREE.Vector3(), fpUp = new THREE.Vector3(), fpOff = new THREE.Vector3();
  // The shell camera: right behind the shell, slowly circling it, with a little buffeting. Writes the
  // camera's position, the point it looks at, and its up (rolled with the shell close up).
  function followPose(s, rdt, pos, look, up) {
    const v = fpV.copy(s.vel).normalize();
    const side = fpSide.set(-v.z, 0, v.x).normalize();
    const u = fpUp.crossVectors(side, v).normalize();
    // three-quarter view from the sunlit (left) side, slowly rising over the top of the shell
    const ang = -1.4 + Math.min(0.8, state.followT * 0.12);
    const offs = fpOff.copy(u).multiplyScalar(Math.cos(ang)).addScaledVector(side, Math.sin(ang));
    const e2 = Math.min(1, state.followT / 0.35);
    // zoom (scroll wheel or − / =) scales the camera's distance from the shell, smoothly
    state.followZoomCur += (state.followZoom - state.followZoomCur) * Math.min(1, rdt * 6);
    const z = state.followZoomCur;
    pos.copy(s.pos).addScaledVector(v, -(0.55 * z + 2.5 * (1 - e2))).addScaledVector(offs, 0.62 * z + 0.4 * (1 - e2));
    pos.y = Math.max(pos.y, H(pos.x, pos.z) + 1.5);
    pos.add(tmpV.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.006));
    // close up the camera rolls with the shell; as it pulls back the roll fades out so the horizon
    // is level by the time you are a few metres off
    const level = THREE.MathUtils.smoothstep(z, 1.5, 6);
    up.copy(u).lerp(Y, level).normalize();
    look.copy(s.pos).addScaledVector(v, 0.8 * (1 - level));
  }
  const Y = new THREE.Vector3(0, 1, 0);
  let hudLast = '';
  const setHud = (html) => { if (html !== hudLast) { $('shellhud').innerHTML = html; hudLast = html; } };
  // frame-rate readout (P): frames per second, the frame's own CPU time, draw calls and triangles
  const perf = { cpu: 0, n: 0, show: false, t0: 0, frames: 0, cpuSpan: 0 };
  const showPerf = (cpu) => {
    const now = performance.now();
    if (!perf.t0) perf.t0 = now;
    perf.frames++; perf.cpuSpan += cpu;
    const span = (now - perf.t0) / 1000;
    if (span < 0.5) return;
    const i = renderer.info.render;
    $('perfhud').textContent = `${Math.round(perf.frames / span)} fps · CPU ${(perf.cpuSpan / perf.frames).toFixed(1)} ms/frame · ${i.calls} draws · ${(i.triangles / 1e6).toFixed(1)}M triangles · ${pixelRatio}× pixels`;
    perf.t0 = now; perf.frames = 0; perf.cpuSpan = 0;
  };

  // what the rain falls on round the ears, for its sound (src/audio.js, #rain): how hard it is raining here,
  // how high the ears are, how much water stands round about, and the two nearest guns (their shields and
  // trails, the steel the drops ping on)
  const rainNear = { k: 0, above: 0, water: 0, metal: [] }, allGuns = [...brigade.pieces, ...(heavies ? heavies.pieces : [])];
  const rainHeard = () => {
    rainNear.k = env.rainNow;
    if (!(rainNear.k > 0)) return null;
    const c = camera.position;
    rainNear.above = c.y - H(c.x, c.z);
    rainNear.water = env.standingWater(c.x, c.z);
    rainNear.metal = allGuns.map((p) => ({ p, d: Math.hypot(p.x - c.x, p.z - c.z) })).filter((o) => o.d < 40).sort((a, b) => a.d - b.d).slice(0, 2)
      .map(({ p }) => ({ id: p.id, x: p.x, y: H(p.x, p.z) + 1, z: p.z }));
    return rainNear;
  };
  // what the wind sounds in round the ears (src/audio.js, #wind): how high they are, the grass and the corn
  // about them (env.groundCover) and the trees and hedges near by (the landscape's foliageNear)
  const windNear = { above: 0, grass: 0, crisp: 0, trees: [], wood: 0, far: 0 };
  const windAround = () => {
    const c = camera.position, g = env.groundCover(c.x, c.z), f = env.landscape.foliageNear(c.x, c.z);
    windNear.above = c.y - H(c.x, c.z);
    windNear.grass = g.grass; windNear.crisp = g.crisp;
    windNear.trees = f.top; windNear.wood = f.wood; windNear.far = f.far;
    return windNear;
  };
  function frame() {
    tick(Math.min(clock.getDelta(), 0.05), true);
    requestAnimationFrame(frame);
  }
  let barStatusT = 0;
  function tick(rdt, adapt) {
    const t0 = performance.now();
    const dt = rdt * state.timeScale;
    clockT += dt;

    sched.update(dt);
    // the clock: the sun moves on, and the light with it
    if (state.todRate) {
      state.tod = (state.tod + dt * state.todRate / 3600) % 24;
      if (Math.abs(state.tod - skyAt) > 0.004) applySky();
    }
    // the barrage's timetable, and the infantry following it
    barrage.update(dt);
    if (fplan) fplan.update();
    debris.update(camera.position);
    craters.update(camera.position); if (mineCraters) mineCraters.update(camera.position);
    barStatusT -= rdt;
    if (barStatusT <= 0 && barrage.started) { barStatusT = 0.5; syncBarrage(); if (state.camMode === 'op') renderOpLog(); }
    // the weather moves on; a new report every two and a half minutes, and the guns are re-laid to it
    wind.update(dt);
    shells.wind.copy(wind.aloft);
    WIND.copy(wind.surface);
    cond.reportT += dt;
    if (cond.reportT > 150) { cond.reportT = 0; cond.reported.copy(wind.aloft); brigade.relayAll(); if (heavies) heavies.relay(); syncMoment(); }
    // the sun's shadow map covers a few metres round whatever you are looking at
    const sf = state.camMode === 'orbit' ? controls.target
      : state.camMode === 'free' ? tmpV.set(0, 0, -12).applyQuaternion(camera.quaternion).add(camera.position).setY(0).clone()
        : HV ? HV.gun.root.position : P.site.position;
    const nearMoved = brigade.update(dt, sf, camera.position);
    if (heavies) heavies.update(dt, camera.position);
    if (HV && HV.gun.cutaway && HV.gun.updateCut) HV.gun.updateCut();   // (the section planes follow the howitzer, which moves on firing)
    if (heavyCrew) heavyCrew.update(dt, clockT, camera);
    crew.update(dt, clockT, camera, sf);
    // grass round your gun is re-laid once a neighbour's trail has been shifted onto a new line
    let regrass = false;
    for (const p of brigade.pieces) {
      if (!p.siteSettled) continue;
      p.siteSettled = false;
      if (Math.hypot(p.x - P.x, p.z - P.z) < 135) regrass = true;
    }
    if (regrass) placeGrass();

    shells.update(dt);
    warElsewhere(dt);
    fx.update(dt, camera, WIND, rdt);
    stoves.update(dt, state.tod);
    balloons.update(dt, camera, state.camMode === 'orbit' ? controls : null, wind, camTween);
    targetWorks.wire.update(camera.position);
    trenchLife.update(camera.position);
    corn.update(camera.position);
    env.landscape.update(camera.position);
    // beside the balloon's basket: its height, the cable's lean and the wind up there
    {
      const st = balloons.status(camera.position), show = state.camMode === 'orbit' && st.near < 60;
      if ($('balloonhud').hidden === show) $('balloonhud').hidden = !show;
      if (show) {
        const html = `<b>Kite balloon</b><span>${fmtHeight(Math.round(st.alt / 3) * 3)} up</span><i>cable ${st.lean.toFixed(0)}° from the upright · wind ${fmtWind(st.mph)}</i><button>Field glasses <kbd>G</kbd></button>`;
        if (html !== state.balloonHud) { $('balloonhud').innerHTML = html; state.balloonHud = html; }
      }
    }
    // (the dust over the targets thickens and settles between rounds: the post's log shows it as it goes)
    if (MAP.dry && state.camMode === 'op' && (dustLogT -= rdt) <= 0) { dustLogT = 2; renderOpLog(); }
    const menMoved = infantry.update(dt);

    // ---- camera ----
    camera.position.sub(shakeOff);
    if (camTween) {
      camTween.k = Math.min(1, camTween.k + rdt / camTween.dur);
      const k = ease.inOut(camTween.k);
      camera.position.lerpVectors(camTween.p0, camTween.p1, k);
      controls.target.lerpVectors(camTween.t0, camTween.t1, k);
      if (state.camMode === 'orbit' && camera.fov !== camTween.f1) { camera.fov = THREE.MathUtils.lerp(camTween.f0, camTween.f1, k); camera.updateProjectionMatrix(); }
      if (camTween.k >= 1) camTween = null;
    }
    if (state.camMode === 'orbit') {
      // WASD walks the camera and its target together over the ground, faster the further back you stand
      // (close to a gun, a walking pace; looking over the brigade, a gallop)
      if (keys.size) {
        const sp = (keys.has('shift') ? 4 : 1) * THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 0.6, 4, 400) * rdt;
        camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        right.crossVectors(fwd, camera.up).normalize();
        const mv = tmpV.set(0, 0, 0);
        if (keys.has('w')) mv.add(fwd);
        if (keys.has('s')) mv.sub(fwd);
        if (keys.has('d')) mv.add(right);
        if (keys.has('a')) mv.sub(right);
        if (keys.has('q')) mv.y -= 1;
        if (keys.has('e')) mv.y += 1;
        if (mv.lengthSq()) {
          mv.normalize().multiplyScalar(sp);
          camera.position.add(mv); controls.target.add(mv);
          const floor = H(camera.position.x, camera.position.z) + 0.25;
          if (camera.position.y < floor) { const d = floor - camera.position.y; camera.position.y += d; controls.target.y += d; }
        }
      }
      controls.update();
      // never under a hill
      const floor = H(camera.position.x, camera.position.z) + 0.6;
      if (camera.position.y < floor) camera.position.y = floor;
      camGuard();
    } else if (state.camMode === 'free') {
      // fly where you look (real time, so slow motion doesn't slow the camera). The camera gathers way and
      // comes to rest smoothly rather than starting and stopping dead.
      const f = state.fly;
      camera.quaternion.setFromEuler(new THREE.Euler(f.pitch, f.yaw, 0, 'YXZ'));
      const mv = tmpV.set(0, 0, 0), dir = fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      // (the arrow keys too, unless a slider has the keyboard)
      const arrows = !(document.activeElement && document.activeElement.tagName === 'INPUT');
      if (keys.has('w') || (arrows && keys.has('arrowup'))) mv.add(dir);
      if (keys.has('s') || (arrows && keys.has('arrowdown'))) mv.sub(dir);
      if (keys.has('d') || (arrows && keys.has('arrowright'))) mv.add(right);
      if (keys.has('a') || (arrows && keys.has('arrowleft'))) mv.sub(right);
      if (keys.has('e')) mv.y += 1;
      if (keys.has('q')) mv.y -= 1;
      const moving = mv.lengthSq() > 0;
      if (moving) { mv.normalize().multiplyScalar(f.speed * flyBoost() * (keys.has('shift') ? 3 : 1)); f.glide = null; }
      f.vel.lerp(mv, 1 - Math.exp(-(moving ? 5 : 8) * rdt));
      if (f.glide) {
        const g = f.glide;
        g.k = Math.min(1, g.k + rdt / g.dur);
        const k = g.k * g.k * (3 - 2 * g.k);
        camera.position.lerpVectors(g.from, g.to, k);
        if (g.k >= 1) f.glide = null;
      } else if (f.vel.lengthSq() > 1e-6) camera.position.addScaledVector(f.vel, rdt);
      // (kept within the country that is built: FLY_BOX. At its edge the way off is stopped and the camera
      // rests there; the line at the top says so)
      const cp = camera.position, [bx0, bx1, bz0, bz1, top] = FLY_BOX, hg = H(cp.x, cp.z);
      const edge = cp.x < bx0 || cp.x > bx1 || cp.z < bz0 || cp.z > bz1 || cp.y > hg + top;
      if (edge) {
        if (cp.x < bx0 || cp.x > bx1) f.vel.x = 0;
        if (cp.z < bz0 || cp.z > bz1) f.vel.z = 0;
        if (cp.y > hg + top) f.vel.y = Math.min(0, f.vel.y);
        cp.x = THREE.MathUtils.clamp(cp.x, bx0, bx1); cp.z = THREE.MathUtils.clamp(cp.z, bz0, bz1);
        if (f.glide) f.glide = null;
      }
      cp.y = Math.max(H(cp.x, cp.z) + 0.35, Math.min(H(cp.x, cp.z) + top, cp.y));
      const atEdge = edge || cp.x < bx0 + 1 || cp.x > bx1 - 1 || cp.z < bz0 + 1 || cp.z > bz1 - 1 || cp.y > H(cp.x, cp.z) + top - 1;
      if (atEdge !== !!f.edge) { f.edge = atEdge; f.shown = ''; freeHud(); }
      camGuard();
      if (perf.n % 10 === 0) freeHud();
    } else if (state.camMode === 'op' && state.op) {
      // from an observation post: on its batteries' target, or on the barrage
      const op = state.op;
      camera.position.copy(op.eye);
      opAim(op, aimV); aimV.y += 1.2;
      camera.up.set(0, 1, 0);
      camera.lookAt(aimV);
      camera.rotateOnWorldAxis(Y, -state.glass.yaw);
      camera.rotateX(-state.glass.pitch);
      const note = `${op.name}: ${op.note} · ${eyeWord()} · ${fmtYds(Math.hypot(aimV.x - op.x, aimV.z - op.z) * PER_M)} to ${opAimName(op)} · drag to look round${state.glass.naked ? '' : ', scroll to zoom'}`;
      if (note !== state.glassNote) { $('sight-name').textContent = note; state.glassNote = note; }
    } else if (state.camMode === 'downrange') {
      // field glasses on the target (or where the rounds will fall), with the observer's own look round
      P.site.updateMatrixWorld(true);
      glassEye.getWorldPosition(camera.position);
      aimPoint(aimV); aimV.y += 1.2;
      camera.up.set(0, 1, 0);
      camera.lookAt(aimV);
      camera.rotateOnWorldAxis(Y, -state.glass.yaw);
      camera.rotateX(-state.glass.pitch);
      // what you are looking at, in the eyepiece caption
      const t = TARGETS.find((x) => x.id === orders[P.battery].target);
      const note = `${eyeWord()[0].toUpperCase() + eyeWord().slice(1)} ${OP ? 'from the observation post on the crest' : 'from a ladder behind your gun'} · ${t ? t.name : 'where your rounds will fall'}, ${fmtYds(Math.hypot(aimV.x - P.x, aimV.z - P.z) * PER_M)} from the guns · drag to look round${state.glass.naked ? '' : ', scroll to zoom'}`;
      if (note !== state.glassNote) { $('sight-name').textContent = note; state.glassNote = note; }
    } else if (state.camMode === 'balloonglass') {
      // field glasses from the kite balloon's basket: on the hostile battery (finding the enemy's guns was
      // the balloons' chief work), with the observer's own look round
      balloons.eye(camera.position);
      const t = TARGETS.find((x) => x.id === 'battery') || TARGETS[0];
      aimV.set(t.x, H(t.x, t.z) + 1.2, t.z);
      camera.up.set(0, 1, 0);
      camera.lookAt(aimV);
      camera.rotateOnWorldAxis(Y, -state.glass.yaw);
      camera.rotateX(-state.glass.pitch);
      const st = balloons.status(camera.position);
      const note = `${eyeWord()[0].toUpperCase() + eyeWord().slice(1)} from the kite balloon, ${fmtHeight(Math.round(st.alt / 3) * 3)} up · ${t.name}, ${fmtYds(Math.hypot(aimV.x - camera.position.x, aimV.z - camera.position.z) * PER_M)} off · drag to look round, scroll to zoom · G back to the basket`;
      if (note !== state.glassNote) { $('sight-name').textContent = note; state.glassNote = note; }
    } else if (EYES[state.camMode]) {
      const e = EYES[state.camMode];
      P.site.updateMatrixWorld(true);
      e.eye().getWorldPosition(camera.position);
      e.aim().getWorldQuaternion(camera.quaternion);   // sights look where the rocking bar points; the bore where the barrel points
    } else if (state.camMode === 'shell') {
      const s = state.followed;
      state.followT += rdt;
      if (s && shells.list.includes(s) && !s.done) {
        followPose(s, rdt, camera.position, tmpV2, camera.up);
        camera.lookAt(tmpV2);
        camera.up.set(0, 1, 0);
        state.followDir = s.vel.clone().normalize();
        state.followLast = s.pos.clone();
        state.followDone = -1;
        const down = Math.hypot(s.pos.x - state.followFrom.x, s.pos.z - state.followFrom.z);
        const camBack = camera.position.distanceTo(s.pos);
        shellMark.visible = true;
        shellMark.position.copy(s.pos);
        shellMark.scale.setScalar(camBack * 0.006);
        shellMark.material.opacity = THREE.MathUtils.smoothstep(camBack, 6, 25) * 0.9;
        setHud(`<b>${state.followKind}</b> in flight <span>${s.t.toFixed(1)} s</span><span>${fmtDist(down)}</span><span>${fmtHeight(Math.max(0, s.pos.y - H(s.pos.x, s.pos.z)))} up</span>${speedSpan(s.vel.length())}`
          + `<i>camera ${fmtHeight(camBack)} off · scroll or − / = to zoom</i>`);
      } else if (state.followLast) {
        shellMark.visible = false;
        // pull back to watch the burst, then return to the gun
        if (state.followDone < 0) {
          const target = state.lastBurst || state.followLast;
          const back = state.followDir.clone().setY(0).normalize();
          const side = new THREE.Vector3(-back.z, 0, back.x);
          // stand off at least as far as the zoomed-out follow camera was
          const k = Math.max(1, (0.83 * state.followZoomCur) / 85);
          state.holdPos = target.clone().addScaledVector(back, -85 * k).addScaledVector(side, -30 * k);
          state.holdPos.y = Math.max(H(state.holdPos.x, state.holdPos.z) + 34 * k, target.y + 28 * k); // above the hedgerow trees
          state.followDone = 0;
          const down = Math.hypot(target.x - state.followFrom.x, target.z - state.followFrom.z);
          const how = state.followKind.startsWith('H.E.') ? 'burst' : state.followGraze ? 'graze burst' : `air burst <span>${fmtHeight(target.y - H(target.x, target.z))} up</span>`;
          setHud(`<b>${state.followKind}</b> ${how}<span>${fmtDist(down)}</span><span>${(s ? s.t : 0).toFixed(1)} s after firing</span>`);
        }
        state.followDone += rdt;
        camera.position.lerp(state.holdPos, Math.min(1, rdt * 2.5));
        camera.lookAt(state.lastBurst || state.followLast);
        if (state.followDone > 6.5) {
          setCamMode('orbit');
          camera.position.copy(state.followBack.pos);
          controls.target.copy(state.followBack.target);
          state.followLast = null;
        }
      }
    }
    // camera shake (applied after controls, removed before the next update)
    if (shakeAmt > 0.001) {
      shakeOff.set((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(shakeAmt * 0.05);
      shakeAmt *= Math.exp(-rdt * 7);
    } else shakeOff.set(0, 0, 0);
    if (kickAmt > 0.0005 || camera.zoom !== 1) {
      camera.zoom = 1 + kickAmt; camera.updateProjectionMatrix();
      kickAmt = kickAmt > 0.0005 ? kickAmt * Math.exp(-rdt * 12) : 0;
    }
    if (flashAmt > 0.003) { blastEl.style.opacity = flashAmt.toFixed(3); flashAmt *= Math.exp(-rdt * 14); }
    else if (flashAmt) { flashAmt = 0; blastEl.style.opacity = '0'; }
    if (shakeLow > 0.001) {
      shakeLowT += rdt;
      shakeOff.y += Math.sin(shakeLowT * Math.PI * 2 * 6.5) * shakeLow * 0.035;
      shakeOff.x += Math.sin(shakeLowT * Math.PI * 2 * 4.3 + 1) * shakeLow * 0.02;
      shakeLow *= Math.exp(-rdt * 3.2);
    }
    camera.position.add(shakeOff);
    camera.updateMatrixWorld();

    env.update(clockT, state.blast, camera, pixelRatio);
    audio.update(camera, { dt: rdt, timeScale: state.timeScale, wind, shells, rain: rainHeard(), around: windAround() });
    state.blast = null;

    if (tut.open) tut.live();
    if ((crewLabels.length || farLabels.length) && (perf.n % 6 === 0)) crewLabelText();
    {
      const hear = state.speech && state.crews && camera.position.distanceTo(P.site.position) < 70;
      for (const o of Object.values(sayLabels)) o.visible = hear && clockT < o.userData.until;
    }
    // far from your gun: name the batteries and targets, and hide the close-up part labels
    const far = camera.position.distanceTo(P.site.position) > 120;
    const glasses = glassMode() || (state.camMode === 'free' && state.fly.glass);   // (no names over the map in the glasses)
    const named = far && !glasses && state.mapLabels;   // the names over batteries, targets and posts
    const namedHere = named && !tut.open;
    // Map labels (L) governs every name over the map: batteries, targets, posts and the barrage's lines
    for (const o of opLabels) o.visible = namedHere;
    if (hqLabel) hqLabel.visible = namedHere;
    for (const o of rearLabels) o.visible = namedHere;
    showFarLabels(glasses);
    for (const o of batteryLabels) o.visible = named && !tut.open;
    // (in the tutorial, only the target being fired at is named: the rest would only clutter the picture)
    for (const o of targetLabels) o.visible = ((named && (!tut.open || o.element.classList.contains('on')))
      || (mission.on && glasses && o.userData.target === mission.t))   // (the fire mission: the major's target, named in his glasses)
      && (!o.userData.target.mine || o.userData.target.marked);       // (your position: once you have called for fire on it)
    for (const o of barrage.labels) o.visible = state.mapLabels && !tut.open;
    const op = far ? '0' : '';
    for (const o of partLabels) if (o.element.style.opacity !== op) o.element.style.opacity = op;
    // the shadow map is redrawn only when it has moved or something in it has
    const focusMoved = env.shadowFocus(sf, camera.position.distanceTo(sf));
    // the far shadows of the whole landscape: what casts them gathered once, redrawn as the sun moves
    if (!farCollected) {
      env.farShadows.collect(); farCollected = true;
      // Relief for the painted and textured surfaces that have none of their own (sandbags, spoil, timber,
      // the gun's wood and paint, brick and render): each one's own texture taken as a bump map, so the
      // light picks out the weave of the sacking, the grain of the wood, chipped paint and mortar joints.
      // (Not the ground, nor the men's clothes, which have their own; nor anything cut out or see-through.)
      const seen = new Set();
      scene.traverse((o) => {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m || seen.has(m)) continue;
          seen.add(m);
          if (!m.isMeshStandardMaterial || !m.map || m.normalMap || m.bumpMap || m.transparent || m.alphaTest > 0 || m === env.ground.material) continue;
          m.bumpMap = m.map; m.bumpScale = 1.4; m.needsUpdate = true;
        }
      });
    }
    env.farShadows.update();
    // the men near the focus move all the time: their shadows are redrawn every other frame
    renderer.shadowMap.needsUpdate = focusMoved || nearMoved || fx.bodies.moving || craters.changed || menMoved || (crew.moved && (perf.n % 2 === 0));
    craters.changed = false;
    updateArc();
    if (adapt) adaptResolution(rdt);
    output.uniforms.uTime.value = clockT;
    output.uniforms.uAspect.value = camera.aspect;
    output.uniforms.uHaze.value = env.sky.haze || 0;
    output.uniforms.uZoom.value = Math.tan(THREE.MathUtils.degToRad(21)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    output.uniforms.uNear.value = camera.near; output.uniforms.uFar.value = camera.far;
    output.uniforms.uProj.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
    { const sz = renderer.getDrawingBufferSize(_v2); output.uniforms.uTexel.value.set(1 / sz.x, 1 / sz.y); }
    fitNear();
    // (the close-ups' fill light: up and to the left of the camera, onto what it looks at)
    {
      const want = (tutFocus || (ammo.on && tut.open)) && state.camMode === 'orbit' ? 1.6 * (0.35 + 0.65 * env.sky.L.day) : 0;
      fillLight.intensity += (want - fillLight.intensity) * Math.min(1, rdt * 4);
      if (fillLight.intensity > 0.01) {
        camera.getWorldDirection(_fd);
        _fr.crossVectors(_fd, camera.up).normalize();
        fillLight.position.copy(camera.position).addScaledVector(_fr, -2).addScaledVector(camera.up, 2.5);
        fillLight.target.position.copy(controls.target);
      }
    }
    renderer.info.reset();
    // (from the balloon's basket, 3,000 ft up, most of the line of sight runs above the haze that lies close
    // to the ground: the haze it looks through is about half what the same distance along the ground has;
    // ASSUMED, as for the balloons themselves, src/balloons.js)
    const fogKeep = scene.fog.density;
    if (state.camMode === 'balloonglass') scene.fog.density = fogKeep * 0.5;
    composer.render();
    scene.fog.density = fogKeep;
    labels.render(camera);
    const cpu = performance.now() - t0;
    perf.cpu += cpu; perf.n++;
    if (perf.show && adapt) showPerf(cpu);
  }
  // compile shaders before hiding the loader so the first frames are smooth
  fitToWindow();
  renderer.compile(scene, camera);
  await step(100, 'Ready.');
  requestAnimationFrame(frame);
  $('loader').classList.add('done');

  // expose for debugging in the console
  window.__qf = {
    get P() { return P; }, get gun() { return gun; }, get spec() { return spec; },
    specs, scene, camera, controls, state, fx, infantry, shells, craters, emp, heavies, heavyCrew, tut, gate, cond, wind, renderer, composer, bloom, env, audio, perf,
    brigade, layout, orders, applyOrders, applyTo, fireOrder, selectPiece, VIEWS, TARGETS, H, MAP, get fplan() { return fplan; }, village,
    barrage, OPS, applySky, crew, roads, wire: targetWorks.wire, trenchLife, trenchDamage, corn, setTimeScale, get tod() { return state.tod; }, set tod(v) { state.tod = v; applySky(); },
    setRange, setAOS, setDefl, setCharge, trajectory, table, rangeMax, setArc, arc, setCamMode, flyTo,
    tutStep: (i, kind = 'lay') => { if (!tut.open) openTutorial(kind); showStep(i); },
    mission,
    // advance the simulation by hand (useful when the tab is in the background and rAF is paused)
    advance: async (seconds, stepT = 1 / 30) => {
      for (let t = 0; t < seconds; t += stepT) { tick(stepT, false); for (let k = 0; k < 12; k++) await null; }
      clock.getDelta();
    },
  };
  // development tools for the men's movement (src/devtools.js), with ?dev in the address
  if (/[?&]dev\b/.test(location.search)) import('./devtools.js').then((m) => m.installDevtools(window.__qf));

}

main().catch((e) => {
  console.error(e);
  $('loader-msg').textContent = 'Failed to start: ' + e.message;
});

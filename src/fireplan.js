// The fire plan: every battery on the line, the brigade's four and the corps' two heavy batteries behind
// it, each with its own target, shell and rate of fire, set from one map table. The map is drawn as the
// British trench maps of 1916–17 drew the ground: the enemy's trenches in red, our own in blue, wire as
// crosses, woods, the village's houses (ruined ones in outline), roads as double lines, and 1,000-yd squares.
// On it, each battery's guns, its line of fire to its target and the fall of its shot.
//
// The board only gives orders. Each battery is driven through a small adapter that main.js builds round
// its own machinery (src/brigade.js for the field batteries, src/heavies.js for the heavies):
//   { id, short, chip (its mark on the board), name, sub, kind ('field' | 'how45' | 'heavy'), pieces, centre: {x, z}, natures: [[key, label]],
//     target(), setTarget(id), ammo(), setAmmo(key), inRange(), reachYds(), yds(), busy(piece), fire(piece),
//     laying(), barrage(), announce(text), weight, correct(addYds, lineDeg) }
//
// The orders of the time (Field Artillery Training, 1914): "Battery fire, n seconds", the guns firing in
// turn from the right at that interval, over and over until "Stop"; and "Gun fire", each gun firing as fast
// as it can be loaded and laid, without waiting for the others. The intervals offered for each kind of
// battery are choices for the demonstration, not figures from a source. Notes: docs/fire-plan.md.
import { H } from './ground.js';
import { zBritishReserve, GERMAN_MG, zGermanWire, zBritish, zGerman, zSupport, zSecond, SECOND_X0, SECOND_X1, FRONT_X0, FRONT_X1, worksMask, ruinAt } from './front.js';
import { VILLAGE, trackX, FIELD } from './landscape.js';
import { roadPlan, HEAD, TRENCH_HEADS } from './roadplan.js';
import { MAP } from './maps.js';
import { NATION } from './nation.js';
import { RANGE, fromRange, fmtNum, fmtAngle } from './units.js';
import { OPS, CABLE } from './ops.js';
import { OLD_LINES, OLD_X0, OLD_X1 } from './oldline.js';
import { MINES } from './mines.js';

export const COLOURS = { A: '#c8861e', B: '#3f8f4f', C: '#7f5cc0', D: '#c45a2c', S: '#3f77a8', H: '#9a8420', L: '#5a7f9a', R: '#a0506e' };

// the rates: [key, button, the order as given, interval in seconds]
const RATES = {
  field: [['stand', 'Stand by', 'Stand by: laid, not firing'], ['slow', 'Slow', 'Battery fire, 30 seconds', 30], ['bf', 'Battery fire', 'Battery fire, 5 seconds', 5], ['gun', 'Gun fire', 'Gun fire: each gun as fast as it can be loaded and laid']],
  how45: [['stand', 'Stand by', 'Stand by: laid, not firing'], ['slow', 'Slow', 'Battery fire, 1 minute', 60], ['bf', 'Battery fire', 'Battery fire, 10 seconds', 10], ['gun', 'Gun fire', 'Gun fire: each howitzer as fast as it can be loaded and laid']],
  heavy: [['stand', 'Stand by', 'Stand by: laid, not firing'], ['slow', 'Slow', 'Battery fire, 2 minutes', 120], ['bf', 'Battery fire', 'Battery fire, 20 seconds', 20], ['gun', 'Gun fire', 'Gun fire: each piece as fast as it can be loaded and laid']],
};

// Fire plans of the kind a corps or division ordered in 1916. Typical tasks, not a particular day.
export const PLANS = [
  {
    id: 'wire', name: 'Bombardment', note: 'The days before an attack: the 18-pounders cut the wire with shrapnel, the 4.5-in howitzers break in the front trench, the 6-in the machine-gun post, and the 60-pounders keep the hostile battery quiet.',
    orders: { A: ['wire', 'shrapnel', 'bf'], B: ['wire', 'shrapnel', 'bf'], C: ['wire', 'shrapnel', 'slow'], D: ['front', 'he', 'bf'], S: ['mg', 'he', 'bf'], H: ['battery', 'he', 'bf'] },
  },
  {
    id: 'zero', name: 'The attack', barrage: true, note: 'The attack: A, B and C Batteries fire the creeping barrage in front of the infantry; the 4.5s shell the support trench beyond it, the 6-in the second line, and the 60-pounders the hostile battery, so that it cannot fire on the attack.',
    orders: { D: ['support', 'he', 'bf'], S: ['second', 'he', 'bf'], H: ['battery', 'he', 'gun'] },
  },
  {
    id: 'cb', name: 'Counter-battery', note: 'The heavies turn on the enemy’s guns: the 6-in howitzers and the 60-pounders on the hostile battery, with D Battery’s 4.5s helping. The 18-pounders stand by.',
    orders: { A: [null, null, 'stand'], B: [null, null, 'stand'], C: [null, null, 'stand'], D: ['battery', 'he', 'slow'], S: ['battery', 'he', 'bf'], H: ['battery', 'he', 'bf'] },
  },
  {
    id: 'night', name: 'Harassing fire', note: 'By night, slow fire on the places the enemy must use: shrapnel on the track his reliefs and rations come up, H.E. on the village, the camp and the railhead.',
    orders: { A: ['infantry', 'shrapnel', 'slow'], B: [null, null, 'stand'], C: [null, null, 'stand'], D: ['village', 'he', 'slow'], S: ['camp', 'he', 'slow'], H: ['railhead', 'he', 'slow'] },
  },
];
// On a French map: the same tasks, given to the groupe's 75s and the two batteries of 155s behind it
// (L: the de Bange long guns, R: the Rimailho howitzers). The division of tasks is the demonstration's
// choice, on the British pattern (ASSUMED).
const FR = {
  wire: ['The days before an attack: the 75s cut the wire with shrapnel and break in the front trench with H.E., the Rimailhos the machine-gun post, and the 155 L keep the hostile battery quiet.',
    { D: ['front', 'he', 'bf'], R: ['mg', 'he', 'bf'], L: ['battery', 'he', 'bf'] }],
  zero: ['The attack: the 1re, 2e and 3e batteries fire the creeping barrage in front of the infantry; the 4e shells the support trench beyond it, the Rimailhos the lost fort, and the 155 L the hostile battery, so that it cannot fire on the attack.',
    { D: ['support', 'he', 'bf'], R: ['fort', 'he', 'bf'], L: ['battery', 'he', 'gun'] }],
  cb: ['The 155 L turn on the enemy’s guns, with the 4e batterie helping. The hostile battery is beyond the Rimailhos’ working range of about 4 km, so they stand by with the other 75s.',
    { D: ['battery', 'he', 'slow'], R: [null, null, 'stand'], L: ['battery', 'he', 'bf'] }],
  night: ['By night, slow fire on the places the enemy must use: shrapnel on the track his reliefs and rations come up, H.E. on the village and the lost fort, and the 155 L on the railhead.',
    { R: ['fort', 'he', 'slow'], L: ['railhead', 'he', 'slow'] }],
};
if (NATION.id === 'french') for (const p of PLANS) { const [note, o] = FR[p.id]; p.note = note; delete p.orders.S; delete p.orders.H; Object.assign(p.orders, o); }

// What the fire has done to each target, roughly. None of these thresholds is from a source (ASSUMED,
// docs/fire-plan.md): chosen so that the effect builds over a few dozen rounds.
const WIRE = ['wire', 'wire2'], TRENCH = ['front', 'support', 'second', 'mg'];
const YD = fromRange(1);   // metres in the unit of range (src/units.js)
const fmt = (y) => fmtNum(Math.round(y / 25) * 25);
const mins = (d) => fmtAngle(d, 5, '');

// you(): where you are and which way you look, { x, z, dx, dz, fov (the view's width, radians) }, drawn on the
// map as it changes. onPick(targetId, unit): asked before a target chosen in a battery's box is given it
// (false: not given). A target with mine: true (src/targets.js) is shown only once marked.
export function buildFirePlan({ units, targets, sched, caption, onChange, onGo, onWatch, onSelect = null, startBarrage, isBarrage, extra = {}, fieldType = null, houses = [], hq = null, you = null, onPick = null }) {
  const U = Object.fromEntries(units.map((u) => [u.id, u]));
  for (const u of units) Object.assign(u, { rate: 'stand', tok: 0, rounds: 0, running: false, colour: COLOURS[u.id] || '#666', fall: [] });
  let selected = units[0].id;
  const bursts = [];
  const eff = {};
  for (const t of targets) eff[t.id] = { score: 0, hits: 0 };
  const T = (id) => targets.find((x) => x.id === id);

  // ---------------- the firing ----------------
  const rateOf = (u) => RATES[u.kind].find((r) => r[0] === u.rate) || RATES[u.kind][0];
  const stop = (u) => { u.tok++; u.running = false; };
  const start = (u) => {
    stop(u);
    if (u.rate === 'stand' || u.barrage()) return;
    if (!u.inRange()) { caption(`${u.name}: out of range. The target is ${fmt(u.yds())} ${RANGE.abbr} off; it reaches ${fmt(u.reachYds())}`, 3.5); u.rate = 'stand'; sync(); return; }
    const tok = u.tok, [, , order, gap] = rateOf(u);
    u.running = true;
    u.announce(gap ? `${u.short} ${order}!` : `${u.short}, gun fire!`);
    const live = () => u.tok === tok && u.rate !== 'stand' && !u.barrage();
    const ready = async (p) => { let w = 0; while (live() && u.busy(p) && w < 90) { await sched.wait(0.25); w += 0.25; } return live(); };
    if (!gap) {
      u.pieces.forEach(async (p, i) => {
        await sched.wait(i * 0.7 + Math.random() * 0.6);
        while (await ready(p)) { u.fire(p); await sched.wait(0.6); }
      });
      return;
    }
    (async () => {
      for (let i = 0; ; i++) {
        const p = u.pieces[i % u.pieces.length];
        if (!(await ready(p))) break;
        u.fire(p);
        await sched.wait(gap * (0.95 + Math.random() * 0.1));
        if (!live()) break;
      }
      if (u.tok === tok) u.running = false;
    })();
  };
  const setRate = (id, rate) => { const u = U[id]; if (!u) return; u.rate = rate; start(u); sync(); };
  const setTarget = (id, tid) => {
    const u = U[id]; if (!u) return;
    if (u.barrage()) { caption(`${u.name} is firing the barrage: it follows the timetable`, 2.6); return; }
    u.setTarget(tid); u.fall = [];
    if (u.rate !== 'stand') start(u);
    cardKey = '';   // (its box shows what it is on now, even if the order was refused)
    onChange(); sync();
  };
  const cease = () => { for (const u of units) { u.rate = 'stand'; stop(u); } caption('Stop! Every battery ceases firing', 2.2); sync(); };
  let planNote = null;
  const applyPlan = (id) => {
    const plan = PLANS.find((p) => p.id === id); if (!plan) return;
    for (const u of units) { u.rate = 'stand'; stop(u); }
    if (plan.barrage) startBarrage();
    for (const [bid, [tid, ammo, rate]] of Object.entries(plan.orders)) {
      const u = U[bid]; if (!u) continue;
      if (tid) { u.setTarget(tid); u.fall = []; }
      if (ammo && u.natures.some((n) => n[0] === ammo)) u.setAmmo(ammo);
      u.rate = rate;
    }
    onChange();
    let k = 0;
    for (const u of units) if (u.rate !== 'stand') { const uu = u; sched.wait(0.6 + k++ * 1.4 + Math.random()).then(() => { if (uu.rate !== 'stand') start(uu); }); }
    planNote = plan;
    caption(`Fire plan: ${plan.name.toLowerCase()}`, 2.4);
    sync();
  };

  // ---------------- the fall of shot, and what it has done ----------------
  const fallOf = (u) => {
    const t = T(u.target()), list = u.fall.filter((f) => t && f.tid === t.id);
    if (!t || list.length < 2) return null;
    const ux = t.x - u.centre.x, uz = t.z - u.centre.z, L = Math.hypot(ux, uz) || 1, a0 = Math.atan2(-ux, -uz);
    let along = 0, line = 0, air = 0;
    for (const f of list) {
      along += ((f.x - t.x) * ux + (f.z - t.z) * uz) / L;
      const a1 = Math.atan2(-(f.x - u.centre.x), -(f.z - u.centre.z));
      line += Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * 180 / Math.PI;
      if (f.air) air++;
    }
    along /= list.length; line /= list.length;
    // (shrapnel is meant to burst 50 to 100 yds short of its target: 70 yds short counts as on it)
    const shrap = air > list.length / 2, errYds = along / YD + (shrap ? 70 : 0), add = -Math.round(errYds / 25) * 25;
    const lineOk = Math.abs(line) * 60 < 5, ok = add === 0 && lineOk;
    const seen = ok ? 'on the target' : [Math.abs(errYds) < 13 ? '' : `${fmt(Math.abs(errYds))} ${RANGE.abbr} ${errYds > 0 ? 'over' : 'short'}`, lineOk ? '' : `${mins(line)} ${line > 0 ? 'left' : 'right'}`].filter(Boolean).join(', ');
    const order = ok ? '' : [add ? `${add > 0 ? 'Add' : 'Drop'} ${Math.abs(add)}` : '', lineOk ? '' : `${line > 0 ? 'Right' : 'Left'} ${mins(line)}`].filter(Boolean).join(', ');
    return { n: list.length, add, line: lineOk ? 0 : line, ok, seen, order, shrap };
  };
  const effectOf = (t) => {
    const e = eff[t.id];
    if (t.id === 'village' && extra.village) { const k = extra.village(); return { text: `${Math.round(k * 100)}% of the houses still standing`, k: 1 - k }; }
    if (t.id === 'infantry' && extra.infantry) { const r = extra.infantry(); return r && r.hit ? { text: `${r.hit} of ${r.n} men hit`, k: r.hit / r.n } : null; }
    if (!e.hits) return null;
    if (WIRE.includes(t.id)) { const k = 1 - Math.exp(-e.score / 40); return { text: `wire about ${Math.round(k * 100)}% cut`, k }; }
    if (t.id === 'battery') return { text: e.score >= 8 ? `silenced: ${e.hits} rounds close to its guns` : `${e.hits} rounds close to its guns`, k: Math.min(1, e.score / 8) };
    return { text: `${e.hits} ${e.hits === 1 ? 'round' : 'rounds'} on it`, k: Math.min(1, e.hits / 30) };
  };
  const record = (u, x, z, y, nature) => {
    const up = y - H(x, z), air = nature === 'shrapnel' && up > 1.5;
    const t = T(u.target());
    if (t) { u.fall.push({ x, z, air, tid: t.id }); if (u.fall.length > 4) u.fall.shift(); }
    for (const q of targets) {
      const e = eff[q.id], d = Math.hypot(x - q.x, z - q.z);
      if (WIRE.includes(q.id)) {
        const dx = Math.abs(x - q.x), short = z - q.z;
        if (dx > 70 || short < -15 || short > 110) continue;
        if (air && up < 14) { e.score += (1 - dx / 70) * (short < 0 ? 0.4 : 1); e.hits++; }
        else if (nature === 'he' && Math.abs(short) < 10) { e.score += 0.3 * u.weight; e.hits++; }
      } else if (q.id === 'battery') {
        if (nature === 'he' && d < 30) { e.score += u.weight * (1 - d / 30); e.hits++; }
      } else if (TRENCH.includes(q.id)) {
        const line = { front: zGerman, support: zSupport, second: zSecond }[q.id];
        const off = line ? (Math.abs(x - q.x) < 110 ? Math.abs(z - line(x)) : 1e9) : d;
        if ((nature === 'he' && off < 12) || (air && off < 40)) e.hits++;
      } else if (d < (q.look || 60) * 0.6 && nature !== 'gas') e.hits++;
    }
  };

  // ---------------- the table: the map, and beside it the batteries ----------------
  const el = document.createElement('section');
  el.className = 'fp';
  el.innerHTML = `
    <div class="fp-map">
      <canvas aria-label="The map: the batteries, their targets and the fall of shot. Click a target to give it to the chosen battery."></canvas>
      <div class="fp-zoom"><button data-z="in" title="Zoom in">+</button><button data-z="out" title="Zoom out">−</button><button data-z="fit" title="The whole map, or back to the front">⤢</button></div>
      <div class="fp-tip" hidden></div>
      <div class="fp-howto"></div>
    </div>
    <div class="fp-side">
      <div class="fp-plans"><div class="fp-label">Fire plans</div><div class="fp-plan-btns"></div><p class="fp-plan-note"></p></div>
      <div class="fp-label">Batteries</div>
      <ul class="fp-list" role="listbox" aria-label="Batteries"></ul>
      <div class="fp-card"></div>
      <button class="fp-cease" title="Every battery stops firing (Z)">Stop: all cease firing <kbd>Z</kbd></button>
    </div>`;
  const $list = el.querySelector('.fp-list'), $card = el.querySelector('.fp-card'), $howto = el.querySelector('.fp-howto');
  const $planBtns = el.querySelector('.fp-plan-btns'), $planNote = el.querySelector('.fp-plan-note');
  el.side = el.querySelector('.fp-side');
  for (const p of PLANS) {
    const b = document.createElement('button'); b.textContent = p.name; b.title = p.note;
    b.addEventListener('click', () => applyPlan(p.id));
    $planBtns.appendChild(b);
  }
  el.querySelector('.fp-cease').addEventListener('click', cease);
  const items = {};
  // choosing a battery here is the same choice as in the fire bar (main.js keeps the one selection)
  const choose = (id) => { if (onSelect) onSelect(id); else { selected = id; sync(); draw(); } };
  for (const u of units) {
    const li = document.createElement('li');
    li.className = 'fp-item'; li.style.setProperty('--c', u.colour); li.setAttribute('role', 'option'); li.tabIndex = 0;
    li.innerHTML = `<i>${u.chip || u.id}</i><span class="n">${u.name}<small>${u.sub}</small></span><span class="t"></span><span class="s"></span>`;
    li.addEventListener('click', () => choose(u.id));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); } });
    $list.appendChild(li);
    items[u.id] = { li, t: li.querySelector('.t'), s: li.querySelector('.s') };
  }
  const statusOf = (u) => {
    if (u.barrage()) return ['On the barrage', 'fire'];
    if (u.target() && !u.inRange()) return ['Out of range', 'warn'];
    if (u.running) return [rateOf(u)[1], 'fire'];
    if (u.laying()) return ['Laying', 'lay'];
    return [u.target() ? 'Laid' : 'No target', ''];
  };
  // the card for the chosen battery: its target, shell, rate, fall of shot and what it has done
  let cardKey = '';
  function card() {
    const u = U[selected], t = T(u.target()), bar = u.barrage(), c = bar ? null : fallOf(u), e = t ? effectOf(t) : null;
    const key = [u.id, u.target(), u.ammo(), u.rate, bar, c && c.seen + c.order, e && e.text, u.inRange()].join('|');
    if (key === cardKey) return;
    cardKey = key;
    const rates = RATES[u.kind].map(([k, label, order]) => `<button data-rate="${k}" class="${u.rate === k ? 'on' : ''}" title="${order}" ${bar ? 'disabled' : ''}>${label}</button>`).join('');
    const shells = u.natures.map(([k, label]) => `<button data-ammo="${k}" class="${u.ammo() === k ? 'on' : ''}" ${bar ? 'disabled' : ''}>${label}</button>`).join('');
    // (the target: click it on the map, or choose it here)
    let opts = `<option value="" ${t ? '' : 'selected'} disabled>None</option>`, grp = '';
    for (const q of targets) { if (q.group !== grp) { opts += `${grp ? '</optgroup>' : ''}<optgroup label="${q.group}">`; grp = q.group; } opts += `<option value="${q.id}" ${t === q ? 'selected' : ''}>${q.pick || q.name}</option>`; }
    const tgt = bar ? '<b>The creeping barrage</b> <small>its lanes and lifts by the timetable</small>'
      : `<select data-target aria-label="${u.name}: target">${opts}</optgroup></select>${t ? `<small>${fmt(u.yds())} ${RANGE.abbr}${u.inRange() ? '' : ` · <em>out of range: it reaches ${fmt(u.reachYds())}</em>`}</small>` : ''}`;
    $card.style.setProperty('--c', u.colour);
    $card.innerHTML = `
      <div class="fp-card-head"><i>${u.chip || u.id}</i><b>${u.name}</b><small>${u.sub}</small></div>
      <div class="fp-row2"><span class="k">Target</span><span class="v tg">${tgt}</span></div>
      <div class="fp-row2"><span class="k">Shell</span><span class="v seg">${shells}</span></div>
      <div class="fp-row2"><span class="k">Fire</span><span class="v seg rates">${rates}</span></div>
      ${c ? `<div class="fp-obsv"><span>Last ${c.n} rounds: <b>${c.seen}</b>${c.shrap ? ' <small>(shrapnel aimed 70 yds short)</small>' : ''}</span>${c.ok ? '' : `<button data-corr title="Telephone the correction to the battery">${c.order}</button>`}</div>` : ''}
      ${e ? `<div class="fp-eff"><span>${t.name}: ${e.text}</span><span class="bar"><span style="width:${Math.round(e.k * 100)}%"></span></span></div>` : ''}
      <div class="fp-acts"><button data-go>Go to its guns</button><button data-watch ${t || bar ? '' : 'disabled'}>Watch the target</button></div>`;
  }
  $card.addEventListener('change', (ev) => {
    if (!ev.target.matches('[data-target]') || !ev.target.value) return;
    if (onPick && !onPick(ev.target.value, U[selected])) { cardKey = ''; card(); return; }
    setTarget(selected, ev.target.value);
  });
  $card.addEventListener('click', (ev) => {
    const u = U[selected], b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.rate) setRate(u.id, b.dataset.rate);
    else if (b.dataset.ammo) { u.setAmmo(b.dataset.ammo); onChange(); sync(); }
    else if (b.hasAttribute('data-corr')) { const c = fallOf(u); if (c && !c.ok) { u.correct(c.add, c.line); u.fall = []; caption(`${u.name}: “${c.order}”`, 2.6); onChange(); sync(); } }
    else if (b.hasAttribute('data-go')) onGo(u);
    else if (b.hasAttribute('data-watch')) onWatch(u, T(u.target()));
  });
  function sync() {
    for (const u of units) {
      const it = items[u.id], t = T(u.target()), [st, cls] = statusOf(u);
      it.li.classList.toggle('sel', u.id === selected); it.li.setAttribute('aria-selected', String(u.id === selected));
      const tt = u.barrage() ? 'Creeping barrage' : t ? t.name : '—';
      if (it.t.textContent !== tt) it.t.textContent = tt;
      const sh = `${st}${u.rounds ? ` · ${u.rounds}` : ''}`;
      if (it.s.textContent !== sh) { it.s.textContent = sh; it.s.className = 's ' + cls; }
    }
    card();
    // the plan's own note once one is chosen (each button's title says what it does)
    const pn = planNote ? planNote.note : '';
    if ($planNote.textContent !== pn) { $planNote.textContent = pn; $planNote.hidden = !pn; }
    el.querySelectorAll('.fp-plan-btns button').forEach((b, i) => b.classList.toggle('on', planNote === PLANS[i]));
    const u = U[selected];
    const how = `<span>${u.barrage() ? `${u.name} is on the barrage` : `Click a target on the map to give it to <b style="color:${u.colour}">${u.name}</b>`}</span>`;
    if ($howto.innerHTML !== how) $howto.innerHTML = how;
  }

  // ---------------- the map ----------------
  const canvas = el.querySelector('canvas'), ctx = canvas.getContext('2d'), $tip = el.querySelector('.fp-tip');
  const shown = (t) => !t.mine || t.marked;
  const all = [...targets.filter((t) => !t.mine).map((t) => [t.x, t.z]), ...units.map((u) => [u.centre.x, u.centre.z])];
  const B0 = { x0: Math.min(FRONT_X0 - 300, ...all.map((a) => a[0] - 450)), x1: Math.max(FRONT_X1 + 300, ...all.map((a) => a[0] + 450)), z0: Math.min(...all.map((a) => a[1])) - 400, z1: Math.max(...all.map((a) => a[1]), MAP.rear ? MAP.rear.wagons.z : 0) + 300 };
  // first shown: from beyond the hostile battery back to our heavies
  const B1 = { x0: -1300, x1: 1300, z0: Math.min(...targets.filter((t) => !t.mine && t.group !== 'Their second line and beyond').map((t) => t.z)) - 380, z1: Math.max(...units.map((u) => u.centre.z)) + 480 };
  const view = { cx: 0, cz: 0, s: 0.1, fitted: false, whole: false };
  const fit = (b = B1) => {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 500;
    view.fitted = true; view.s = Math.min(w / (b.x1 - b.x0), h / (b.z1 - b.z0)); view.cx = (b.x0 + b.x1) / 2; view.cz = (b.z0 + b.z1) / 2;
  };
  const sx = (x) => (x - view.cx) * view.s + canvas.clientWidth / 2;
  const sz = (z) => (z - view.cz) * view.s + canvas.clientHeight / 2;
  const wx = (px) => (px - canvas.clientWidth / 2) / view.s + view.cx;
  const wz = (py) => (py - canvas.clientHeight / 2) / view.s + view.cz;

  // The ground, drawn once into a picture (built a few rows at a time, so the page doesn't stall): paper,
  // the woods, the wrecked ground about the lines, the hill shading and the contours.
  const R = 9;   // metres a pixel
  const ground = document.createElement('canvas');
  ground.width = Math.ceil((B0.x1 - B0.x0) / R); ground.height = Math.ceil((B0.z1 - B0.z0) / R);
  let groundRow = 0;
  const gctx = ground.getContext('2d');
  const hs = new Float32Array(ground.width * (ground.height + 1));
  const growGround = (budgetMs) => {
    const W = ground.width, Hh = ground.height, t0 = performance.now();
    if (groundRow === 0) { gctx.fillStyle = '#f0e9d6'; gctx.fillRect(0, 0, W, Hh); for (let i = 0; i < W; i++) hs[i] = H(B0.x0 + (i + 0.5) * R, B0.z0 + 0.5 * R); }
    const CI = MAP.flat ? 2.5 : 5;
    while (groundRow < Hh && performance.now() - t0 < budgetMs) {
      const j = groundRow, img = gctx.createImageData(W, 1), z = B0.z0 + (j + 0.5) * R;
      for (let i = 0; i < W; i++) hs[(j + 1) * W + i] = H(B0.x0 + (i + 0.5) * R, z + R);
      for (let i = 0; i < W; i++) {
        const x = B0.x0 + (i + 0.5) * R, h = hs[j * W + i], hx = hs[j * W + Math.min(W - 1, i + 1)] - h, hz = hs[(j + 1) * W + i] - h;
        const shade = Math.max(-1, Math.min(1, (-hx - hz) / R * 5));
        let r = 240, g = 233, b = 214;   // the paper
        const ft = fieldType ? fieldType(x, z) : -1;
        if (ft === FIELD.WOOD) { r = 200; g = 216; b = 170; }
        const ru = ruinAt(x, z);
        if (ru > 0.05) { const k = ru * ((i * 7 + j * 13) % 5 === 0 ? 1 : 0.6); r -= 24 * k; g -= 28 * k; b -= 30 * k; }
        r += shade * 12; g += shade * 11; b += shade * 9;
        const band = Math.floor(h / CI), cE = band !== Math.floor(hs[j * W + Math.min(W - 1, i + 1)] / CI), cS = band !== Math.floor(hs[(j + 1) * W + i] / CI);
        if (cE || cS) { const idx = (band % 5 === 0) ? 1 : 0.55; r -= 70 * idx; g -= 85 * idx; b -= 110 * idx; }
        img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
      }
      gctx.putImageData(img, 0, j);
      groundRow++;
    }
    return groundRow >= Hh;
  };
  // where the woods are, as tree marks over the green (placed once)
  const trees = [];
  if (fieldType) for (let z = B0.z0; z < B0.z1; z += 55) for (let x = B0.x0; x < B0.x1; x += 55) {
    const jx = x + ((x * 13 + z * 7) % 23), jz = z + ((x * 5 + z * 11) % 19);
    if (fieldType(jx, jz) === FIELD.WOOD) trees.push([jx, jz]);
  }

  const lineAlong = (fn, x0, x1, step, mask = false) => {
    ctx.beginPath(); let pen = false;
    for (let x = x0; x <= x1; x += step) {
      const z = fn(x);
      if (mask && worksMask(x, z) < 0.15) { pen = false; continue; }
      if (!pen) { ctx.moveTo(sx(x), sz(z)); pen = true; } else ctx.lineTo(sx(x), sz(z));
    }
    ctx.stroke();
  };
  // a fire trench as the maps drew it: a line with its traverses
  const trench = (fn, x0, x1, face, colour) => {
    const step = view.s > 0.35 ? 6 : view.s > 0.15 ? 12 : 30;
    ctx.strokeStyle = colour; ctx.lineWidth = Math.max(1.8, Math.min(3, view.s * 8)); ctx.lineJoin = 'miter';
    if (view.s > 0.15) {
      ctx.beginPath(); let pen = false;
      for (let x = x0, k = 0; x <= x1; x += step, k++) {
        const z = fn(x);
        if (worksMask(x, z) < 0.15) { pen = false; continue; }
        const off = (k % 2 ? face * 3.5 : 0) / view.s * Math.min(1, view.s * 2);
        if (!pen) { ctx.moveTo(sx(x), sz(z + off)); pen = true; } else { ctx.lineTo(sx(x), sz(z)); ctx.lineTo(sx(x), sz(z + off)); }
      }
      ctx.stroke();
    } else lineAlong(fn, x0, x1, step, true);
  };
  const wire = (fn, x0, x1, colour) => {
    const step = Math.max(14, 8 / view.s), r = 2.3;
    ctx.strokeStyle = colour; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) {
      const z = fn(x); if (worksMask(x, z) < 0.15) continue;
      const X = sx(x), Z = sz(z);
      ctx.moveTo(X - r, Z - r); ctx.lineTo(X + r, Z + r); ctx.moveTo(X + r, Z - r); ctx.lineTo(X - r, Z + r);
    }
    ctx.stroke();
  };
  const zig = (ax, az, bx, bz, colour, amp = 5, step = 14) => {
    const n = Math.max(1, Math.floor(Math.hypot(bx - ax, bz - az) / step));
    ctx.strokeStyle = colour; ctx.lineWidth = 1.1; ctx.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t + (i % 2 ? amp : -amp), z = az + (bz - az) * t; i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)); }
    ctx.stroke();
  };
  const road = (pts) => {
    if (pts.length < 2) return;
    const path = () => { ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)))); };
    ctx.lineJoin = 'round';
    const w = Math.max(3.4, Math.min(7, 9 * view.s));
    path(); ctx.strokeStyle = '#5a4630'; ctx.lineWidth = w; ctx.stroke();
    path(); ctx.strokeStyle = '#f3e4bf'; ctx.lineWidth = w - 1.8; ctx.stroke();
  };
  const sample = (fn, a, b, step, alongX = true) => { const out = []; for (let v = a; v <= b; v += step) out.push(alongX ? [v, fn(v)] : [fn(v), v]); return out; };
  const serif = (size, italic = false) => `${italic ? 'italic ' : ''}${size}px "Old Standard TT", Georgia, serif`;
  // names on the map, kept from overlapping
  let taken = [];
  const free = (x, y, w, h) => { if (taken.some((r) => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1])) return false; taken.push([x, y, w, h]); return true; };
  const placeName = (text, x, y, { size = 12, italic = true, colour = '#3b2b1a', align = 'center' } = {}) => {
    ctx.font = serif(size, italic);
    const w = ctx.measureText(text).width, x0 = align === 'center' ? x - w / 2 : x;
    if (!free(x0 - 2, y - size * 0.8, w + 4, size * 1.1)) return false;
    ctx.strokeStyle = 'rgba(240,233,214,0.92)'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeText(text, x0, y);
    ctx.fillStyle = colour; ctx.fillText(text, x0, y);
    return true;
  };

  let hover = null, last = 0, anim = 0;
  function draw() {
    if (!el.isConnected || !canvas.clientWidth) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = canvas.clientWidth, Ht = canvas.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(Ht * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(Ht * dpr); }
    if (!view.fitted) fit(view.whole ? B0 : B1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.lineCap = 'butt';
    taken = [];
    if (groundRow < ground.height) growGround(14);
    ctx.fillStyle = '#f0e9d6'; ctx.fillRect(0, 0, W, Ht);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(ground, sx(B0.x0), sz(B0.z0), (B0.x1 - B0.x0) * view.s, (B0.z1 - B0.z0) * view.s);
    // trees in the woods
    if (view.s > 0.05) {
      ctx.fillStyle = 'rgba(70,100,50,0.5)';
      const r = Math.max(1.2, Math.min(3, view.s * 9));
      for (const [x, z] of trees) { const X = sx(x), Z = sz(z); if (X < -5 || X > W + 5 || Z < -5 || Z > Ht + 5) continue; ctx.beginPath(); ctx.arc(X, Z, r, 0, Math.PI * 2); ctx.fill(); }
    }
    // the squares: 1,000 yds, numbered within each 6,000-yd square, as on the trench maps
    {
      const sq = 1000 * YD, ox = -3000 * YD, oz = -9000 * YD;
      ctx.strokeStyle = 'rgba(60,90,130,0.25)';
      const i0 = Math.floor((wx(0) - ox) / sq), i1 = Math.ceil((wx(W) - ox) / sq), j0 = Math.floor((wz(0) - oz) / sq), j1 = Math.ceil((wz(Ht) - oz) / sq);
      for (let i = i0; i <= i1; i++) { const X = Math.round(sx(ox + i * sq)) + 0.5; ctx.lineWidth = ((i % 6) + 6) % 6 === 0 ? 2 : 1; ctx.beginPath(); ctx.moveTo(X, 0); ctx.lineTo(X, Ht); ctx.stroke(); }
      for (let j = j0; j <= j1; j++) { const Z = Math.round(sz(oz + j * sq)) + 0.5; ctx.lineWidth = ((j % 6) + 6) % 6 === 0 ? 2 : 1; ctx.beginPath(); ctx.moveTo(0, Z); ctx.lineTo(W, Z); ctx.stroke(); }
      if (sq * view.s > 80) {
        ctx.font = serif(10); ctx.fillStyle = 'rgba(50,80,120,0.4)';
        for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
          const n = (((j % 6) + 6) % 6) * 6 + (((i % 6) + 6) % 6) + 1;
          ctx.fillText(String(n), sx(ox + i * sq) + 3, sz(oz + j * sq) + 11);
        }
      }
    }
    // the old road to the village from our road-head, and the village street; behind our lines the light
    // railway (where there is one), our roads and tracks
    road(sample(trackX, B0.z0, Math.min(B0.z1, HEAD.z), 40, false));
    road([[VILLAGE.x - 260, VILLAGE.y], [VILLAGE.x + 260, VILLAGE.y]]);
    if (MAP.rear) {
      const pts = MAP.rear.light || [];
      ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.6; ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)))); ctx.stroke();
      ctx.lineWidth = 1;
      for (let k = 1; k < pts.length; k++) {
        const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
        for (let d = 0; d < L; d += Math.max(30, 6 / view.s)) { const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L; ctx.beginPath(); ctx.moveTo(sx(x) - nx * 3.5, sz(z) - nz * 3.5); ctx.lineTo(sx(x) + nx * 3.5, sz(z) + nz * 3.5); ctx.stroke(); }
      }
      // our roads (src/roadplan.js): the main road, the lanes and the made roads as roads; the tracks dashed
      for (const r of roadPlan()) if (['main', 'lane', 'made', 'sunken'].includes(r.kind)) road(r.pts);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = '#6b5236'; ctx.lineWidth = 1.4;
      for (const r of roadPlan()) if (r.kind === 'track' || r.kind === 'path') { ctx.beginPath(); r.pts.forEach(([x, z], i) => (i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)))); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    // the trenches: theirs red, ours blue; the communication trenches; the wire
    const RED = '#b3261e', BLUE = '#2456a6';
    trench(zGerman, FRONT_X0, FRONT_X1, -1, RED); trench(zSupport, FRONT_X0, FRONT_X1, -1, RED); trench(zSecond, SECOND_X0, SECOND_X1, -1, RED);
    trench(zBritish, FRONT_X0, FRONT_X1, 1, BLUE); trench((x) => zBritish(x) + 160, FRONT_X0, FRONT_X1, 1, BLUE);
    if (!MAP.open) trench(zBritishReserve, FRONT_X0, FRONT_X1, 1, BLUE);   // (the reserve line)
    // the old lines behind the guns, disused, in grey (src/oldline.js)
    for (const l of OLD_LINES) { trench(l.z, OLD_X0, OLD_X1, -l.s, '#8a8174'); if (view.s > 0.05) placeName(l.name, sx(OLD_X0 + 450), sz(l.z(OLD_X0 + 450)) + 15 * -l.s, { size: 11, colour: '#5d554a' }); }
    // the mine craters, outlined as the trench maps drew them (src/mines.js)
    if (MINES.length && view.s > 0.08) {
      ctx.strokeStyle = '#7a6a55'; ctx.lineWidth = 1.2;
      for (const m of MINES) { ctx.beginPath(); ctx.arc(sx(m.x), sz(m.z), Math.max(2, m.r * view.s), 0, Math.PI * 2); ctx.stroke(); }
      if (view.s > 0.12 && MINES.field) placeName('Craters', sx(MINES.field.x), sz(MINES.field.z) + (MINES.field.label || 34), { size: 10, colour: '#5d554a' });
    }
    // the buried cable (the downs), as the maps of 1917 showed it: a line of dashes and dots, the test points marked
    if (CABLE.route.length > 1) {
      ctx.strokeStyle = BLUE; ctx.lineWidth = 1.3; ctx.setLineDash([7, 3, 1.5, 3]);
      ctx.beginPath(); CABLE.route.forEach(([x, z], i) => (i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)))); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = BLUE; for (const [x, z] of CABLE.tps) ctx.fillRect(sx(x) - 2, sz(z) - 2, 4, 4);
      if (view.s > 0.1) { const [x, z] = CABLE.route[1]; placeName('Buried cable', sx(x) - 10, sz(z) + 14, { size: 10, colour: BLUE }); }
    }
    if (view.s > 0.06) {
      for (const x of MAP.commTrenchesG || []) zig(x, zGerman(x) - 3, x + 40, zSupport(x + 40) + 3, RED);
      if (!MAP.open) (MAP.commTrenchesB || []).forEach((x, i) => { const h = TRENCH_HEADS[i]; if (h) zig(x, zBritish(x) + 3, h.x, h.z, BLUE); });
      for (const x of [-1300, -500, 300, 1100]) zig(x, zSecond(x) - 3, x - 20, zSecond(x - 20) - 140, RED);
    }
    // (their two belts in a saw-tooth, with the lanes opposite the machine guns: src/front.js)
    for (const off of [23.5, 64.5]) {
      let x0 = FRONT_X0;
      for (const g of [...GERMAN_MG, FRONT_X1 + 100]) { if (g - 6.5 > x0) wire((x) => zGermanWire(x) + off, x0, Math.min(FRONT_X1, g - 6.5), RED); x0 = g + 6.5; }
    } wire((x) => zSecond(x) + 28, SECOND_X0, SECOND_X1, RED);
    wire((x) => zBritish(x) - 22, FRONT_X0, FRONT_X1, BLUE);
    // the village: each house (in outline once it is a ruin), the church
    for (const hs of houses) {
      const [, , , w, d] = hs.a, X = sx(hs.cx - w / 2), Z = sz(hs.cz - d / 2), ww = Math.max(1.5, w * view.s), dd = Math.max(1.5, d * view.s);
      if (hs.dmg >= 2) { ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 0.8; ctx.strokeRect(X, Z, ww, dd); }
      else { ctx.fillStyle = hs.dmg ? '#4a3c30' : '#2b2118'; ctx.fillRect(X, Z, ww, dd); }
    }
    { const X = sx(VILLAGE.x), Z = sz(VILLAGE.y + 26), k = Math.max(3, Math.min(8, 14 * view.s)); ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(X, Z - k); ctx.lineTo(X, Z + k); ctx.moveTo(X - k * 0.6, Z - k * 0.3); ctx.lineTo(X + k * 0.6, Z - k * 0.3); ctx.stroke(); }
    // names of the ground
    {
      const nx = -650, nz = (zGerman(nx) + zBritish(nx)) / 2;
      placeName('No Man’s Land', sx(nx), sz(nz) + 4, { size: 13 });
      placeName('German front system', sx(-1750), sz(zSupport(-1750)) - 9, { size: 12, colour: '#7a1c14' });
      placeName(`${NATION.adj} front system`, sx(-1750), sz(zBritish(-1750) + 115), { size: 12, colour: '#1d3f78' });
      placeName('German second position', sx(-1100), sz(zSecond(-1100)) - 12, { size: 12, colour: '#7a1c14' });
    }
    // the creeping barrage
    { const bz = isBarrage(); if (bz) { ctx.strokeStyle = 'rgba(220,130,20,0.85)'; ctx.lineWidth = Math.max(4, 25 * YD * view.s); lineAlong(bz.lineZ, bz.x0, bz.x1, 10); placeName('Creeping barrage', sx((bz.x0 + bz.x1) / 2), sz(bz.lineZ((bz.x0 + bz.x1) / 2)) - 9, { size: 12, italic: false, colour: '#8a4a08' }); } }
    // lines of fire: dashes running towards the target while the battery fires
    anim = performance.now() / 1000;
    for (const u of units) {
      const t = T(u.target());
      if (!t || u.barrage()) continue;
      const ax = sx(u.centre.x), az = sz(u.centre.z), bx = sx(t.x), bz = sz(t.z), sel = u.id === selected;
      ctx.strokeStyle = u.colour; ctx.globalAlpha = u.running ? 0.95 : sel ? 0.8 : 0.45; ctx.lineWidth = u.running ? (sel ? 3 : 2.2) : 1.4;
      ctx.setLineDash(u.running ? [9, 6] : [2, 4]); ctx.lineDashOffset = u.running ? -anim * 30 : 0;
      ctx.beginPath(); ctx.moveTo(ax, az); ctx.lineTo(bx, bz); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L, px = bx - ux * 14, pz = bz - uz * 14;
      ctx.fillStyle = u.colour; ctx.beginPath(); ctx.moveTo(px + ux * 6, pz + uz * 6); ctx.lineTo(px - ux * 3 - uz * 4.5, pz - uz * 3 + ux * 4.5); ctx.lineTo(px - ux * 3 + uz * 4.5, pz - uz * 3 - ux * 4.5); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // the chosen battery's reach: beyond it the map is shaded
    {
      const u = U[selected], r = u.reachYds() * YD * view.s, X = sx(u.centre.x), Z = sz(u.centre.z);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, Ht); ctx.arc(X, Z, r, 0, Math.PI * 2, true); ctx.clip('evenodd');
      ctx.fillStyle = 'rgba(60,40,20,0.12)'; ctx.fillRect(0, 0, W, Ht);
      ctx.restore();
      ctx.strokeStyle = u.colour; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(X, Z, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      const lz = Z - r;
      if (lz > 30) placeName(`${u.name}: its range, ${fmt(u.reachYds())} ${RANGE.abbr}`, X, lz - 6, { size: 11, colour: u.colour, italic: false });
    }
    // observation posts and brigade H.Q.
    for (const o of OPS) {
      const X = sx(o.x), Z = sz(o.z);
      ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(X, Z - 7); ctx.lineTo(X + 6, Z + 4); ctx.lineTo(X - 6, Z + 4); ctx.closePath(); ctx.fill();
      if (view.s > 0.1) placeName('O.P.', X + 8, Z + 4, { size: 10, italic: false, align: 'left', colour: BLUE });
    }
    if (hq) { const X = sx(hq.x), Z = sz(hq.z); ctx.fillStyle = BLUE; ctx.fillRect(X - 4, Z - 4, 8, 8); if (view.s > 0.12) placeName(NATION.field.hqShort, X + 7, Z + 4, { size: 10, italic: false, align: 'left', colour: BLUE }); }
    // the batteries: each gun, and the battery's badge behind them
    for (const u of units) {
      const sel = u.id === selected, hot = hover === u;
      ctx.fillStyle = u.colour;
      for (const p of u.pieces) { const X = sx(p.x), Z = sz(p.z); ctx.beginPath(); ctx.arc(X, Z, Math.max(1.8, Math.min(3.5, view.s * 6)), 0, Math.PI * 2); ctx.fill(); }
      const X = sx(u.centre.x), Z = sz(u.centre.z) + 15;
      if (sel || hot) { ctx.strokeStyle = u.colour; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(anim * 4); ctx.beginPath(); ctx.arc(X, Z, 17, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = u.colour; ctx.strokeStyle = sel ? '#1b160a' : 'rgba(255,255,255,0.95)'; ctx.lineWidth = sel ? 2 : 1.5;
      ctx.beginPath(); ctx.roundRect(X - 11, Z - 10, 22, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(u.chip || u.id, X, Z + 4.5); ctx.textAlign = 'left';
      if (u.running) { ctx.fillStyle = '#ffcf33'; ctx.strokeStyle = '#1b160a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X + 11, Z - 10, 3.5 + Math.sin(anim * 8), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      taken.push([X - 13, Z - 12, 26, 24]);
    }
    for (const u of units) if (view.s > 0.07) { const X = sx(u.centre.x), Z = sz(u.centre.z) + 15; placeName(u.kind === 'heavy' ? u.name : u.name.replace(' Battery', ' Bty'), X + 15, Z + 4, { size: 11, italic: false, align: 'left', colour: '#1b160a' }); }
    // the targets, named, with a chip for each battery on it
    const order = targets.filter(shown).sort((a, b) => (b === hover) - (a === hover) || (units.some((u) => u.target() === b.id) - units.some((u) => u.target() === a.id)));
    for (const t of order) {
      const X = sx(t.x), Z = sz(t.z), on = units.filter((u) => u.target() === t.id && !u.barrage()), hot = hover === t;
      ctx.strokeStyle = '#8f1d14'; ctx.lineWidth = hot ? 2.6 : 1.8; ctx.fillStyle = hot ? 'rgba(255,220,200,0.9)' : 'rgba(255,245,235,0.8)';
      ctx.beginPath(); ctx.arc(X, Z, hot ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X - 12, Z); ctx.lineTo(X - 4, Z); ctx.moveTo(X + 4, Z); ctx.lineTo(X + 12, Z); ctx.moveTo(X, Z - 12); ctx.lineTo(X, Z - 4); ctx.moveTo(X, Z + 4); ctx.lineTo(X, Z + 12); ctx.stroke();
      ctx.font = serif(hot ? 13 : 12, false);
      const label = t.name, w = ctx.measureText(label).width, chips = on.length * 15, lx = X + 15, ly = Z + 4;
      if (free(lx - 3, ly - 12, w + chips + 8, 17) || hot) {
        ctx.fillStyle = 'rgba(250,244,230,0.94)'; ctx.strokeStyle = 'rgba(143,29,20,0.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(lx - 3, ly - 12, w + chips + 8, 17, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5a140e'; ctx.fillText(label, lx + 1, ly);
        on.forEach((u, i) => { const cx = lx + w + 5 + i * 15; ctx.fillStyle = u.colour; ctx.beginPath(); ctx.roundRect(cx, ly - 10, 13, 13, 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 9px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(u.chip || u.id, cx + 6.5, ly); ctx.textAlign = 'left'; ctx.font = serif(12, false); });
      }
    }
    // the fall of shot, in each battery's colour, fading over a minute
    const now = sched.t;
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i], age = now - b.t;
      if (age > 60) { bursts.splice(i, 1); continue; }
      const X = sx(b.x), Z = sz(b.z), k = Math.max(0, 1 - age / 60), r = age < 0.8 ? 12 - age * 8 : 4.5;
      ctx.globalAlpha = k; ctx.strokeStyle = b.c; ctx.lineWidth = 1.8;
      ctx.beginPath(); for (let a = 0; a < 8; a++) { const an = a * Math.PI / 4; ctx.moveTo(X, Z); ctx.lineTo(X + Math.cos(an) * r, Z + Math.sin(an) * r); } ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // where you are, and the width of your view; at the map's edge, pointing to you, if you are off it
    if (you) {
      const y = you(), X = sx(y.x), Z = sz(y.z), m = 14;
      ctx.strokeStyle = '#1b160a'; ctx.fillStyle = '#1b160a';
      if (X < m || X > W - m || Z < m || Z > Ht - m) {
        const ex = Math.min(W - m, Math.max(m, X)), ez = Math.min(Ht - m, Math.max(m, Z)), a = Math.atan2(Z - ez, X - ex);
        ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 9, ez + Math.sin(a) * 9); ctx.lineTo(ex + Math.cos(a + 2.5) * 7, ez + Math.sin(a + 2.5) * 7); ctx.lineTo(ex + Math.cos(a - 2.5) * 7, ez + Math.sin(a - 2.5) * 7); ctx.closePath(); ctx.fill();
        placeName('You', ex - Math.cos(a) * 14, ez - Math.sin(a) * 14 + 4, { size: 12, colour: '#1b160a' });
      } else {
        const a = Math.atan2(y.dz, y.dx), L = 46;
        if (Math.hypot(y.dx, y.dz) > 0.05) {
          ctx.fillStyle = 'rgba(27,22,10,0.16)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(X, Z); ctx.arc(X, Z, L, a - y.fov / 2, a + y.fov / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#1b160a'; ctx.strokeStyle = '#f0e9d6'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(X, Z, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        taken.push([X - 6, Z - 6, 12, 12]);
        placeName('You', X + 9, Z - 8, { size: 12, align: 'left', colour: '#1b160a' }) || placeName('You', X - 9, Z + 16, { size: 12, align: 'center', colour: '#1b160a' });
      }
    }
    // places behind our lines
    if (MAP.rear && view.s > 0.05) {
      const Q = MAP.rear;
      for (const [k, name] of [['dump', 'Ammunition dump'], ['wagons', 'Wagon lines'], ['camp', 'Reserve camp'], ['railhead', 'Light railway yard'], ['ads', 'Dressing station'], ['camels', 'Camel lines'], ['water', 'Water point']]) if (Q[k]) placeName(name, sx(Q[k].x), sz(Q[k].z), { size: 11 });
    }
    // the scale, and which way the enemy is
    const len = 1000 * YD * view.s, yb = Ht - 14;
    ctx.fillStyle = '#2b2118'; ctx.fillRect(12, yb, len, 4); ctx.fillStyle = '#f0e9d6'; ctx.fillRect(12 + len / 2, yb + 1, len / 2 - 1, 2);
    ctx.font = serif(11); ctx.fillStyle = '#2b2118'; ctx.fillText('0', 9, yb - 4); ctx.textAlign = 'right'; ctx.fillText(`${fmtNum(1000)} ${RANGE.abbr}`, 12 + len + 4, yb - 4);
    ctx.font = serif(12, true); ctx.fillText('↑ towards the enemy', W - 12, Ht - 12); ctx.textAlign = 'left';
  }

  const pick = (e) => {
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let best = null, bd = 18;
    for (const u of units) { const d = Math.min(Math.hypot(sx(u.centre.x) - px, sz(u.centre.z) + 15 - py), ...u.pieces.map((p) => Math.hypot(sx(p.x) - px, sz(p.z) - py) + 4)); if (d < bd) { bd = d; best = u; } }
    if (best) return best;
    bd = 16;
    for (const t of targets) { if (!shown(t)) continue; const d = Math.hypot(sx(t.x) - px, sz(t.z) - py); if (d < bd) { bd = d; best = t; } }
    return best;
  };
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: view.cx, cz: view.cz, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
      if (drag.moved) { view.manual = true; view.cx = drag.cx - (e.clientX - drag.x) / view.s; view.cz = drag.cz - (e.clientY - drag.y) / view.s; $tip.hidden = true; draw(); }
      return;
    }
    const h = pick(e);
    if (h !== hover) { hover = h; draw(); }
    canvas.style.cursor = h ? 'pointer' : 'grab';
    if (!h) { $tip.hidden = true; return; }
    const r = el.querySelector('.fp-map').getBoundingClientRect(), u = U[selected];
    $tip.hidden = false;
    $tip.style.left = `${Math.min(e.clientX - r.left + 14, r.width - 250)}px`; $tip.style.top = `${Math.min(e.clientY - r.top + 12, r.height - 90)}px`;
    if (h.pieces) {
      const t = T(h.target());
      $tip.innerHTML = `<b>${h.name}</b> · ${h.sub}<br>${h.barrage() ? 'Firing the creeping barrage' : t ? `${statusOf(h)[0]}: ${t.name.toLowerCase()}` : 'No target'}${h.id === selected ? '' : '<br><i>Click to choose it</i>'}`;
    } else {
      const yds = Math.hypot(h.x - u.centre.x, h.z - u.centre.z) / YD, e2 = effectOf(h), out = yds > u.reachYds();
      $tip.innerHTML = `<b>${h.name}</b><br>${h.sub}${e2 ? `<br><span class="eff">${e2.text}</span>` : ''}<br>${fmt(yds)} ${RANGE.abbr} from ${u.name}${out ? ': <em>out of its range</em>' : `<br><i>Click to give it to ${u.name}</i>`}`;
    }
  });
  canvas.addEventListener('pointerleave', () => { hover = null; $tip.hidden = true; draw(); });
  canvas.addEventListener('pointerup', (e) => {
    const d = drag; drag = null;
    if (!d || d.moved) return;
    const h = pick(e);
    if (!h) return;
    if (h.pieces) { choose(h.id); return; }
    const u = U[selected];
    setTarget(selected, h.id);
    if (!u.barrage()) caption(`${u.name}: target, ${h.name.toLowerCase()}${u.rate === 'stand' ? '. Now choose how fast it fires' : ''}`, 2.8);
    draw();
  });
  const zoom = (f, px = canvas.clientWidth / 2, py = canvas.clientHeight / 2) => {
    const x = wx(px), z = wz(py);
    view.manual = true;
    view.s = Math.min(1.5, Math.max(0.02, view.s * f));
    view.cx = x - (px - canvas.clientWidth / 2) / view.s; view.cz = z - (py - canvas.clientHeight / 2) / view.s;
    draw();
  };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const r = canvas.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  el.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.z === 'fit') { view.whole = !view.whole; view.manual = false; fit(view.whole ? B0 : B1); draw(); } else zoom(b.dataset.z === 'in' ? 1.5 : 1 / 1.5); }));
  // (refitted when the table changes size, until the map has been zoomed or moved by hand)
  let lastWH = '';
  new ResizeObserver(() => { const wh = `${canvas.clientWidth}x${canvas.clientHeight}`; if (canvas.clientWidth && wh !== lastWH) { lastWH = wh; if (!view.manual) fit(view.whole ? B0 : B1); draw(); } }).observe(canvas);

  sync();
  return {
    el, sync, draw, cease, applyPlan, setRate, setTarget,
    get selected() { return U[selected]; },
    select(id) { if (U[id]) { selected = id; sync(); draw(); } },
    units: U,
    fired(id) { const u = U[id]; if (u) u.rounds++; },
    burst(pt, nature, id) {
      bursts.push({ x: pt.x, z: pt.z, c: COLOURS[id] || '#333', t: sched.t }); if (bursts.length > 400) bursts.shift();
      if (U[id]) record(U[id], pt.x, pt.z, pt.y, nature);
    },
    // (a target moved: what was fired at it before no longer counts)
    forget(tid) { if (eff[tid]) eff[tid] = { score: 0, hits: 0 }; for (const u of units) u.fall = u.fall.filter((f) => f.tid !== tid); cardKey = ''; },
    effectText: (tid) => { const t = T(tid), e = t && effectOf(t); return e ? e.text : ''; },
    update() {
      if (!el.isConnected || el.offsetParent === null) return;
      const t = performance.now(); if (t - last < 66) return; last = t;
      sync(); draw();
    },
  };
}

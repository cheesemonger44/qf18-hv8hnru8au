// The heavy artillery behind the brigade: Royal Garrison Artillery batteries of the corps' heavy
// artillery, not under the brigade's orders. On the summer farmland, a siege battery of four 6-inch
// 26-cwt howitzers (src/heavy/how6.js). The 60-pounders and the 8-inch and 9.2-inch howitzers follow.
//
// Sources and every assumption: docs/heavy-artillery-notes.md. In short:
//   · the mix: on 1 July 1916 the heavies stood about one to every 58½ yds of front (Official History);
//     on our 750 yds that is about 13 pieces, which in the proportions of the day is roughly a battery
//     each of 60-pdrs and 6-in howitzers and a section each of 8-in and 9.2-in howitzers
//   · four howitzers to a siege battery in 1916 (six from 1917)
//   · where: no rule has been found. The battery stands about 1,100 yds behind A Battery (≈2,700 yds
//     behind the British front line), from where it reaches the German second position and their
//     batteries with plenty in hand (ASSUMED, from the ranges)
//   · 30 yds between howitzers (ASSUMED: no figure found)
//   · the position as a photograph of a 6-in howitzer in action on the Somme on 15 September 1916 shows
//     one: no deep pit, a low wall of sandbags, planks and timber underfoot, the 100-lb shells stood on
//     their bases beside the trail. No heap of empty cases: the charges were in silk bags.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { H } from './ground.js';
import { mulberry } from './environment.js';
import { strip, faceWay, merge, mergeAll, sandbagTexture, spoilTexture } from './trenches.js';
import { bakeObject, bakeGun, Instancer, Rack } from './bake.js';
import { ballisticsFor } from './ballistics.js';
import { AIR } from './air.js';
import { buildHow6, buildShell6, H6, recoilLength } from './heavy/how6.js';
import { Drill6 } from './heavy/drill6.js';

const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
// The 6-in H.E. burst and crater against the 4.5-in's (4.3 lb of amatol: a crater about 3 m across and
// 1 m deep): 11 lb 5 oz of H.E. (handbook, p. 61). Scaled by the cube root of the filling (ASSUMED: no
// measured 6-in crater has been found): about 4.2 m across and 1.3 m deep.
const BURST6 = 2.0, CRATER6 = { r: 2.1, d: 1.3 };
const PLANK = 0.06;   // the platform's planks, under the wheels
// The carriage on firing: it rocks back about its spade, the wheels lifting a little at low elevations
// (most of the shock going into the ground at high ones), and the spade beds itself in over the first
// rounds, the carriage sliding back a little each time: the drill has No. 3 take the dial sight off "for
// the first two rounds or until the spade is properly embedded". (The amounts are ASSUMED.)
const SPADE_LOCAL = { y: -0.34, z: 3.35 };
function placeRoot(p) {
  const r = p.gun.root, a = p.jumpA || 0, sl = p.slide || 0, yaw = r.rotation.y;
  const Py = SPADE_LOCAL.y, Pz = SPADE_LOCAL.z;
  const oy = Py - (Py * Math.cos(a) - Pz * Math.sin(a)), oz = Pz - (Py * Math.sin(a) + Pz * Math.cos(a)) + sl;
  r.rotation.x = a;
  r.position.set(p.base.x + Math.sin(yaw) * oz, p.base.y + oy, p.base.z + Math.cos(yaw) * oz);
}

const YD = 0.9144;
// The 6-in 26-cwt's ballistics with the 100-lb shell (docs/research-6in-ranges-ammo.md). No WWI range table
// has been found. The full charge's 1,240 ft/s and 10,000 yds are the US Handbook of Ordnance Data's (15 Nov
// 1918, p. 58, "Vickers 6-inch howitzer"); Clarke gives 9,500 yds and Farndale 9,800. In 1916 the cartridge
// was made up in four portions (Explanatory List of Service Markings, 1918, Plate II: a cartridge filled
// 27.10.16), so charges 1 to 4. The lower charges' velocities are not recorded: 690, 880 and 1,020 ft/s are
// ASSUMED (an estimate in proportion to the portions). The drag is fitted to the full charge, so that its
// greatest range, at up to 45°, is 10,000 yds, and the same shell keeps it at every charge.
const MV6 = [690, 880, 1020, 1240].map((f) => f * 0.3048);
const K6 = (() => {
  const reach = (k) => {   // the greatest range (m) at up to 45°, from 1.3 m up
    let best = 0;
    for (let e = 25; e <= 45; e += 0.5) {
      const a = e * Math.PI / 180, dt = 0.01;
      let vy = MV6[3] * Math.sin(a), vz = MV6[3] * Math.cos(a), y = 1.3, z = 0;
      while (y > 0) { const v = Math.hypot(vy, vz); vy += (-k * v * vy - 9.81) * dt; vz += (-k * v * vz) * dt; y += vy * dt; z += vz * dt; }
      best = Math.max(best, z);
    }
    return best;
  };
  let lo = 0, hi = 0.0004;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (reach(mid) > 10000 / 1.0936) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
})();
export const HOW6_SPEC = {
  charges: MV6.map((mv, i) => ({ name: i === 3 ? '4 (full)' : String(i + 1), mv, k: K6 })),
  muzzleH: 1.3, calibH: 1.3, elevMax: 45, tableStep: 0.1,
};
const FULL = 3;

export function heavySites() {
  const Q = MAP.heavies;
  if (!Q) return [];
  return Object.values(Q).map((b) => {
    const cx = b.x - 1.5 * b.interval * YD;
    return { id: b.id, name: b.name, sub: b.sub, x: cx, z: b.z, y: H(cx, b.z), view: [48, 22, 60], r: 80 };
  });
}

export function buildHeavies(scene, m, targets) {
  const Q = MAP.heavies;
  if (!Q) return null;
  const rand = mulberry(1917);
  const out = { batteries: [], pieces: [] };
  for (const bat of Object.values(Q)) {
    // the line the battery is laid on, and the elevation for it
    const t = targets.find((x) => x.id === bat.lay) || targets[0];
    const cx = bat.x - 1.5 * bat.interval * YD;
    const dx = t.x - cx, dz = t.z - bat.z, rangeYds = Math.hypot(dx, dz) * 1.0936;
    const yaw = Math.atan2(-dx, -dz);
    const B = ballisticsFor(HOW6_SPEC);
    const qe = B.yardsToQE(rangeYds, FULL, 'he');
    const pieces = [];
    for (let n = 1; n <= 4; n++) {
      // numbered from the right, as the field batteries are; the line of guns square to the line of fire
      const off = -(n - 1) * bat.interval * YD;
      const x = bat.x + Math.cos(yaw) * off, z = bat.z - Math.sin(yaw) * off;
      const gun = buildHow6(m);
      bakeGun(gun, gun.keep);
      // (on its platform: the wheels stand on the planks, 2½ in thick, not in them)
      gun.root.rotation.order = 'YXZ';
      gun.root.position.set(x, H(x, z) + PLANK, z);
      gun.root.rotation.y = yaw;
      gun.setElev(qe);
      gun.setTrav((rand() - 0.5) * 0.6);
      scene.add(gun.root);
      pieces.push({ gun, x, z, yaw, no: n, id: `S${n}`, heavy: true, base: gun.root.position.clone() });
    }
    out.shellRack = buildPosition(scene, m, pieces, rand).userData.shellRack;
    // the four drawn as instances of a spare build, each following its own howitzer's moving parts
    const template = buildHow6(m);
    bakeGun(template, template.keep);
    template.root.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);
    bat.instancer = new Instancer(scene, template, pieces.map((p) => p.gun));
    const centre = new THREE.Vector3(pieces.reduce((a, p) => a + p.x, 0) / pieces.length, 0, pieces.reduce((a, p) => a + p.z, 0) / pieces.length);
    centre.y = H(centre.x, centre.z);
    pieces.forEach((p) => { p.bat = bat; });
    out.batteries.push(Object.assign(bat, { pieces, target: t, rangeYds, qe, centre, yaw }));
    out.pieces.push(...pieces);
  }
  // ---- laying and firing (main.js gives out.ctx: shells, fx, audio, craters, sched, ease, hooks) ----
  const B = ballisticsFor(HOW6_SPEC);
  out.bal = B;
  out.ctx = null;
  // Lay a battery on a target: the line from the battery's centre, every howitzer parallel to it (their
  // trails shifted round by handspikes for a big switch, the saddle's 4° of traverse for the rest), and
  // the elevation for the range from the range table. Takes a few seconds unless `now`.
  out.lay = (bat, target, now = false) => {
    const c = bat.centre, dx = target.x - c.x, dz = target.z - c.z;
    bat.target = target;
    bat.rangeYds = Math.hypot(dx, dz) * 1.0936;
    // the charge: the smallest that reaches with a little in hand, unless one has been ordered
    const fixed = bat.chargeFixed;
    bat.charge = fixed !== undefined && fixed !== null && B.rangeMax(fixed, 'he') >= bat.rangeYds ? fixed : B.chargeFor(bat.rangeYds, 'he');
    const ci = bat.charge;
    bat.maxYds = B.rangeMax(FULL, 'he');
    // from the range table; then, with "corrections of the moment" on, allowing for the reported wind and
    // the air's temperature and barometer, as the field guns do (src/piece.js, aim)
    const yaw0 = Math.atan2(-dx, -dz), qeTab = B.yardsToQE(bat.rangeYds, ci, 'he');
    bat.line0 = yaw0;   // (the line to the target, before any correction)
    // the angle of sight: the target above or below the battery (the downs, the Judaean hills). The angle
    // to the target was added to the elevation for the range, with a "complementary" angle for the
    // trajectory's not being rigid at a howitzer's steep elevations: here the two together, solved so
    // the descending branch passes through the target's height.
    const D = Math.hypot(dx, dz), dh = (target.y ?? H(target.x, target.z)) - H(c.x, c.z);
    bat.aos = Math.abs(dh) < 2 ? 0 : sightAngle(dh, D, ci, qeTab);
    const qe0 = THREE.MathUtils.clamp(qeTab + bat.aos, 0, 45);
    let qe = qe0, yaw = yaw0;
    const cond = out.ctx && out.ctx.cond;
    if (cond && cond.correct) {
      const w = cond.reported, RA = cond.airReported;
      const R = (p) => Math.hypot(p.x, p.z), ang = (p) => Math.atan2(-p.x, -p.z);
      const T = B.fly(qe0, ci, yaw0), slope = (R(B.fly(qe0 + 0.05, ci, yaw0)) - R(T)) / 0.05;
      for (let i = 0; i < 3; i++) {
        const A = B.fly(qe, ci, yaw, RA.mvF, w.x, w.z, 0.02, RA.rho);
        yaw += ang(T) - ang(A);
        if (Math.abs(slope) > 1e-3) qe += (R(T) - R(A)) / slope;
      }
      qe = THREE.MathUtils.clamp(qe, 0, 45);
    }
    bat.qe = qe; bat.qe0 = qe0;
    bat.tof = B.trajectory(bat.qe, ci).tof;
    for (const p of bat.pieces) {
      const y0 = p.gun.root.rotation.y, q0 = p.gun.qeDeg;
      let dy = yaw - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      // the line: the trail shifted round (handspikes, or the saddle's traverse for a small switch); the
      // elevation is laid by No. 1 at the elevating handwheel, between rounds (src/heavy/drill6.js)
      if (p.drill) p.drill.qeTarget = bat.qe;
      const set = (k) => { p.gun.root.rotation.y = y0 + dy * k; placeRoot(p); if (!p.drill || now) p.gun.setElev(q0 + (bat.qe - q0) * k); p.yaw = p.gun.root.rotation.y; out.moved(p); };
      if (now || !out.ctx) set(1);
      else out.ctx.sched.tween(Math.min(8, 2 + Math.abs(dy) * 20 + Math.abs(bat.qe - q0) * 0.15), set, out.ctx.ease.inOut);
    }
  };
  // the angle of sight, rigid and complementary together: the elevation for which the shell, coming
  // down, passes the target's height dh at distance D, less the elevation for the range on the level
  const sightAngle = (dh, D, ci, qeTab) => {
    const { mv, k } = HOW6_SPEC.charges[ci], rigid = Math.atan2(dh, D) * 180 / Math.PI;
    const heightAt = (eDeg) => {
      const e = eDeg * Math.PI / 180, dt = 0.01;
      let vy = mv * Math.sin(e), vz = mv * Math.cos(e), y = HOW6_SPEC.muzzleH, z = 0, py = y, pz = 0, t = 0;
      while (z < D && t < 150) {
        const v = Math.hypot(vy, vz);
        vy += (-k * v * vy - 9.81) * dt; vz += (-k * v * vz) * dt;
        py = y; pz = z; y += vy * dt; z += vz * dt; t += dt;
        if (vy < 0 && y < dh - 400) break;
      }
      return z >= D ? py + (y - py) * (D - pz) / (z - pz) : -1e4;
    };
    let e = qeTab + rigid;
    for (let i = 0; i < 6; i++) {
      const f = heightAt(e) - dh, f2 = heightAt(e + 0.02) - dh;
      if (Math.abs(f2 - f) < 1e-6) break;
      e -= f * 0.02 / (f2 - f);
    }
    return Number.isFinite(e) ? e - qeTab : rigid;
  };
  const pools = { he: [], gas: [] };
  const projectile = (kind) => pools[kind].pop() || (() => { const g = new THREE.Group(); const sh = buildShell6(m, kind); g.add(sh); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; })();
  // Fire one howitzer: the shell leaves along the bore, with a little scatter, flies through the air of the
  // day and the wind, and bursts on impact; the howitzer recoils and the recuperator runs it back up.
  out.fireOne = (p) => {
    const { shells, fx, audio, craters, sched, ease, hooks = {} } = out.ctx;
    const g = p.gun;
    g.root.updateMatrixWorld(true);
    const pos = g.muzzle.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(g.recoil.getWorldQuaternion(new THREE.Quaternion()));
    const D2R = Math.PI / 180, across = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    // (scatter: the same order as the 4.5-in's, ASSUMED: no 6-in figures found yet)
    dir.applyAxisAngle(across, gauss() * 0.02 * D2R).applyAxisAngle(new THREE.Vector3(0, 1, 0), gauss() * 0.05 * D2R).normalize();
    const kind = (p.drill && p.drill.loadedKind) || (p.bat.ammo === 'gas' ? 'gas' : 'he');
    const proj = projectile(kind);
    const s = shells.launch(proj, pos.clone().addScaledVector(dir, 0.5), dir, {
      speed: out.chargeOf(p.bat).mv * (1 + gauss() * 0.0035) * AIR.mvF, k: K6 * AIR.rho,
      onImpact: (pt) => {
        // H.E.: 11 lb of high explosive; the chemical shell's small burster (6 oz 14 dr, handbook p. 61) only
        // breaks it open and throws out its filling (its crater ASSUMED, as the 4.5-in's)
        if (kind === 'gas') { fx.gasBurst(pt); if (craters) craters.add(pt, { r: 0.6, d: 0.2 }); audio.burst(pt, 'gas'); }
        else { fx.groundBurst(pt, BURST6); if (craters) craters.add(pt, CRATER6); audio.burst(pt, 'he6'); }
        hooks.onBurst && hooks.onBurst(pt, s);
      },
      onDone: () => pools[kind].push(proj),
    });
    s.from = pos.clone(); s.nature = kind; s.heavy = true; s.tofEst = p.bat.tof;
    s.kindLabel = `${kind === 'gas' ? 'Gas shell' : 'H.E.'}, 100-lb · siege battery No. ${p.no}`;
    hooks.onShell && hooks.onShell(s, p);
    fx.muzzleBlast(pos, dir, 1.6);
    audio.gun(pos, 'how6');
    hooks.onFire && hooks.onFire(pos, p);
    // recoil, about 52 in level and less as the elevation rises; the recuperator returns it in about two
    // seconds (ASSUMED: the handbook gives no time)
    return (async () => {
      // the carriage rocks back on its spade and settles; the spade beds in over the first rounds
      // (the rocking is a token: no source describes the wheels lifting; the bedding-in of the spade is the
      // drill's, and the handbook notes that the first round or two recoil short while the gun settles)
      const n = p.drill ? p.drill.round : 9, lift = 0.2 * Math.PI / 180 * Math.cos(g.qeDeg * Math.PI / 180) ** 2;
      const short = n <= 1 ? 0.85 : n === 2 ? 0.93 : 1;
      const bed = n <= 1 ? 0.05 : n === 2 ? 0.025 : 0.003, slide0 = p.slide || 0;
      sched.tween(0.12, (k) => { p.jumpA = lift * k; p.slide = slide0 + bed * 0.7 * k; placeRoot(p); out.moved(p); }, ease.outQuad)
        .then(() => sched.tween(0.45, (k) => { p.jumpA = lift * (1 - k); p.slide = slide0 + bed * (0.7 + 0.3 * k); placeRoot(p); out.moved(p); }, ease.inOut));
      // run-up: no period source times it; about 1.8 s level and 1.2 s at 45° (ASSUMED, from the US
      // "Theory and Design of Recoil Systems", 1921, design run-out velocities; see the research notes)
      const runup = 1.8 - 0.6 * Math.min(1, g.qeDeg / 45);
      await sched.tween(0.09, (k) => { g.setRecoil(k * short); out.moved(p); }, ease.outQuad);
      await sched.wait(0.15);
      await sched.tween(runup, (k) => { g.setRecoil(short * (1 - k)); out.moved(p); }, ease.inOut);
    })();
  };
  // by range and line: a point that far out along the battery's present line (from its centre)
  out.layRange = (bat, yds) => {
    const c = bat.centre, yaw = bat.line0 ?? bat.pieces[0].gun.root.rotation.y, d = yds / 1.0936;
    out.lay(bat, { id: '', name: `by range and line, ${Math.round(yds / 25) * 25} yds`, x: c.x - Math.sin(yaw) * d, z: c.z - Math.cos(yaw) * d, look: 70 });
  };
  // deflection: each howitzer's saddle traversed on its trail (4° either way), right +
  out.setDefl = (bat, deg) => {
    bat.defl = THREE.MathUtils.clamp(deg, -4, 4);
    for (const p of bat.pieces) { p.gun.setTrav(bat.defl); out.moved(p); }
  };
  // lay every battery again on its target (the weather report has changed, or corrections were turned on or off)
  out.relay = () => { for (const b of out.batteries) out.lay(b, b.target); };
  // Battery fire: Nos. 1 to 4 in turn from the right, `interval` seconds apart
  // The order goes to each howitzer in turn; its No. 1 gives "Ready" and "Fire" when it is loaded and laid
  // (src/heavy/drill6.js), so a howitzer still loading fires as soon as it is ready.
  out.fire = async (bat, which = 'battery', interval = 10) => {
    if (!out.ctx) return;
    const list = which === 'battery' ? bat.pieces : [bat.pieces[0]];
    for (let i = 0; i < list.length; i++) {
      if (i) await out.ctx.sched.wait(interval);
      list[i].wantFire = true;
    }
  };

  // each frame (after world matrices are up to date): copy moved howitzers into their instances
  out.byId = (id) => out.pieces.find((p) => p.id === id);
  // the charge a battery is firing (with its drag, fitted by ballistics.js)
  out.chargeOf = (bat) => HOW6_SPEC.charges[bat.charge ?? FULL];
  out.update = (dt, cam) => {
    if (out.ctx) for (const p of out.pieces) p.drill.update(dt);
    if (out.shellRack) out.shellRack.flush();
    for (const b of out.batteries) b.instancer.update(cam);
  };
  out.moved = (piece) => { for (const b of out.batteries) { const k = b.pieces.indexOf(piece); if (k >= 0) b.instancer.dirty[k] = true; } };
  // each howitzer's drill: the service of the piece, round by round, with or without the men drawn
  for (const p of out.pieces) {
    p.drill = new Drill6(p, m, scene, out); p.drill.qeTarget = p.gun.qeDeg;
    // the sounds of the work at the breech (src/audio.js)
    p.drill.sfx = (kind) => { const a = out.ctx && out.ctx.audio; if (a && a.heavy) a.heavy(kind, p.gun.anchors.breech.getWorldPosition(new THREE.Vector3())); };
  }
  for (const b of out.batteries) out.lay(b, b.target, true);
  // The aiming posts: two for each howitzer, red and white in 1 ft bands, planted out to the front-left in
  // line with its No. 7 dial sight, which No. 3 lays on for line. The 1920 drill has the 6-in laid on
  // aiming posts (with crossheads, a later fitting); where they stood is not given. ASSUMED: about 75° left
  // of the line of fire, 13 and 26 yds off. The sight's eye is below the top of the 5-ft wheel, so posts
  // out to the front-left as the field guns have them would be hidden by it; and at this distance they
  // stand in the gap before the next howitzer, out of its line.
  const posts = new Map(), pg = [], eye = new THREE.Vector3();
  for (const p of out.pieces) {
    p.gun.root.updateMatrixWorld(true);
    p.gun.anchors.sightEye.getWorldPosition(eye);
    const h = p.gun.root.rotation.y + 75 * Math.PI / 180;
    const pair = [12, 24].map((d) => { const x = eye.x - Math.sin(h) * d, z = eye.z - Math.cos(h) * d; return new THREE.Vector3(x, H(x, z), z); });
    posts.set(p.id, { near: pair[0], far: pair[1] });
    for (const q of pair) for (let k = 0; k < 6; k++) {
      const seg = new THREE.CylinderGeometry(0.025, 0.025, 0.305, 6).toNonIndexed().translate(q.x, q.y + 0.15 + k * 0.305, q.z);
      const c = k % 2 ? new THREE.Color(0.72, 0.7, 0.66) : new THREE.Color(0.5, 0.06, 0.04);
      const n = seg.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      seg.setAttribute('color', new THREE.BufferAttribute(a, 3));
      seg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      pg.push(seg);
    }
  }
  const pm = new THREE.Mesh(mergeAll(pg), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  pm.castShadow = true; pm.matrixAutoUpdate = false;
  scene.add(pm);
  out.postsFor = (id) => posts.get(id);
  return out;
}

// The position, as on the Somme in 1916: no deep pit; a low sandbag wall round the front and the side
// open to the enemy, planks and baulks of timber underfoot, the trail's end dug in, shells stood up on
// their bases and cartridges in their boxes behind the trail, and a dug-out between the howitzers.
function buildPosition(scene, m, pieces, rand) {
  const lit = (map, color, extra = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: 1, metalness: 0, vertexColors: true, ...extra });
  const off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const sand = sandbagTexture(51), spoil = spoilTexture(52, true);
  for (const t of [sand, spoil]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mats = [lit(sand, 0xc8c0b0, off), lit(spoil, MAP.summer ? 0xb8ae9a : 0x948a7a, off)];
  const geos = [], plainG = [];
  const col = (r, g, b) => new THREE.Color(r, g, b);
  const PLANK = col(0.2, 0.15, 0.1), BAULK = col(0.13, 0.1, 0.07), CRATE = col(0.24, 0.18, 0.11), DARK = col(0.02, 0.018, 0.015);
  const boxAt = (w, h, d, x, y, z, c, ry = 0, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 0.85 + ((i * 7919) % 13) / 45; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    plainG.push(g);
  };
  // shells: 100-lb H.E., stood on their bases (instanced)
  const shellParts = bakeObject(buildShell6(m));
  const shells = new Rack(scene, shellParts, pieces.length * 24);
  let nShell = 0;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  for (const p of pieces) {
    const { x, z, yaw } = p, gy = H(x, z);
    p.stackPoint = () => { const c0 = Math.cos(yaw), s0 = Math.sin(yaw); return new THREE.Vector3(x + c0 * 2.0 + s0 * 2.18, gy, z - s0 * 2.0 + c0 * 2.18); };
    const c = Math.cos(yaw), s = Math.sin(yaw);
    // local (u right, w back) → world
    const W = (u, w) => [x + c * u + s * w, z - s * u + c * w];
    // the sandbag wall: round the front from the right flank to the left, about 2½ ft high, lower at
    // the ends, open behind for the trail, the ammunition and the detachment
    const path = [];
    for (let i = 0; i <= 16; i++) {
      const a = -1.95 + (3.9 * i) / 16;
      path.push(W(Math.sin(a) * 4.6, -Math.cos(a) * 4.6 - 0.6));
    }
    const prof = [[0, 0], [-0.08, 0.72], [-0.5, 0.82], [-1.1, 0.55], [-1.8, 0.15], [-2.2, 0]];
    const hScale = (i) => (i < 2 || i > 14 ? 0.55 : 1);
    const par = strip(path, prof, { mats: [0, 0, 1, 1, 1], lift: 0.005, jitter: 0.1, rand, hScale, uLen: 1.8 });
    geos.push(faceWay(par, prof.length, 2, new THREE.Vector3(0, 1, 0)));
    // planks under each wheel, the middle left open: at high elevation the cradle's end and the recoiling
    // breech come down between the trail's brackets nearly to the ground (ASSUMED: the handbook does not
    // describe a platform); and baulks under the trail
    for (let i = 0; i < 8; i++) for (const side of [-1, 1]) {
      const [px, pz] = W(side * 1.06 + (rand() - 0.5) * 0.04, -0.95 + i * 0.27);
      boxAt(1.15, 0.06, 0.24, px, gy + 0.03, pz, PLANK.clone().multiplyScalar(0.8 + rand() * 0.35), -yaw + (rand() - 0.5) * 0.03);
    }
    for (const u of [-0.32, 0.32]) {
      const [px, pz] = W(u, 2.6);
      boxAt(0.25, 0.14, 2.6, px, gy + 0.07, pz, BAULK, -yaw + (u > 0 ? 0.04 : -0.04));
    }
    // the trail's end dug in: a pit for the spade and the earth thrown up behind it
    {
      const [px, pz] = W(0, H6.spadeZ * 0.0254 + 0.35);
      const mound = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.22, 0.55).translate(px, gy, pz);
      mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, gy);
      geos.push(mound);
    }
    // shells stood on their bases, to the right rear of the trail, in rows (P-SEPT15); two dozen
    for (let i = 0; i < 24; i++) {
      const row = Math.floor(i / 8), k = i % 8;
      const [px, pz] = W(1.4 + k * 0.17 + (row % 2) * 0.08, 2.0 + row * 0.18);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28).multiply(up);
      M.compose(new THREE.Vector3(px, gy + 0.005, pz), q, new THREE.Vector3(1, 1, 1));
      const slot = nShell++;
      shells.set(slot, M);
      (p.stack = p.stack || []).push({ slot, m: M.clone(), pos: new THREE.Vector3(px, gy, pz) });
    }
    // No. 9 takes the shell for each round from the stack, the nearest row first; when it is nearly gone
    // more are brought up from the battery's store (not shown) and it is made up again
    p.stackLeft = p.stack.length;
    p.takeShell = () => {
      if (p.stackLeft <= 4) { for (const st of p.stack) shells.set(st.slot, st.m); p.stackLeft = p.stack.length; }
      const st = p.stack[--p.stackLeft];
      shells.set(st.slot, null); shells.dirty = true;
      return st.pos.clone();
    };
    // cartridges in their boxes, to the left rear (ASSUMED: plain wooden boxes; the 1916 packing has not
    // been found), a box open with two cartridges in it
    for (let k = 0; k < 4; k++) {
      const [px, pz] = W(-1.7 - (k % 2) * 0.62, 2.2 + Math.floor(k / 2) * 0.5);
      boxAt(0.56, 0.3, 0.42, px, gy + 0.15, pz, CRATE.clone().multiplyScalar(0.85 + rand() * 0.25), -yaw + (rand() - 0.5) * 0.2);
    }
    {
      const [px, pz] = W(-1.4, 3.3);
      boxAt(0.56, 0.06, 0.42, px, gy + 0.03, pz, CRATE, -yaw + 0.5);
    }
    // a dug-out between this howitzer and the next (to the left)
    if (p.no < 4) {
      const [px, pz] = W(-13.7, 2.0);
      dugout(px, pz, 3.0, 2.4, 1.3, -yaw);
    }
  }
  function dugout(x, z, w, d, hgt, ry) {
    const g = H(x, z);
    const walls = new THREE.BoxGeometry(w, hgt, d).rotateY(ry).translate(x, g + hgt / 2 - 0.1, z);
    walls.clearGroups(); walls.addGroup(0, walls.index.count, 0); uvBox(walls, g);
    geos.push(walls);
    const mound = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2 + 0.6, 0.6, d / 2 + 0.6).rotateY(ry).translate(x, g + hgt - 0.15, z);
    mound.clearGroups(); mound.addGroup(0, mound.index.count, 1); uvBox(mound, g);
    geos.push(mound);
    const c = Math.cos(ry), s = Math.sin(ry), fx = x + s * (d / 2 + 0.03), fz = z + c * (d / 2 + 0.03);
    boxAt(0.75, 0.95, 0.06, fx, g + 0.45, fz, DARK, ry);
  }
  function uvBox(geo, gy) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv || new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i));
      if (ny > 0.6) uv.setXY(i, x / 2.4, z / 2.4); else uv.setXY(i, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? z : x) / 1.8, y - gy);
    }
    geo.setAttribute('uv', uv);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  }
  const group = new THREE.Group();
  for (const [mi, list] of merge(geos)) {
    const mm = new THREE.Mesh(mergeAll(list), mats[mi < 0 ? 1 : mi]);
    mm.castShadow = mm.receiveShadow = true;
    group.add(mm);
  }
  if (plainG.length) {
    const pm = new THREE.Mesh(mergeAll(plainG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    pm.castShadow = pm.receiveShadow = true;
    group.add(pm);
  }
  shells.flush();
  scene.add(group);
  group.userData.shellRack = shells;
  return group;
}

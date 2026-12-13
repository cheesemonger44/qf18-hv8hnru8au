// The creeping barrage, fired by the brigade's 18-pounders (A, B and C Batteries; the howitzers took no
// part in it). At zero hour it comes down on the German front trench; then, to a timetable, it lifts a
// hundred yards at a time and creeps on across their positions, while the infantry walk forward close
// behind it and are into each trench before its garrison is up out of the dug-outs. The shrapnel burst
// short of the line the guns are laid on and the bullets swept the ground ahead, so the infantry could
// keep within about fifty to a hundred yards of the bursts.
//
// Each gun has its own lane, about 25 yds of front, and fires about four rounds a minute. Every gun is
// laid on its own point (not the battery's), from where it stands.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { H } from './ground.js';
import { zGerman, zBritish, COLUMN } from './front.js';
import { ENEMY } from './maps.js';
import { buildAssault } from './assault.js';
import { fmtRange, PER_M } from './units.js';

const YD = 1 / PER_M;   // (metres in the unit of range: lifts and lanes are given in it)
export const LANE_YDS = 25;
export const ROUNDS_PER_MIN = 4;
// how far behind the line the guns are laid on the leading wave keeps (the bursts are 50–100 yds short of it)
const INFANTRY_BACK_YDS = 150;

// ctx: { scene, brigade, layOn(piece, x, z), lineMat(opts), mkLabel(cls, html), onLift(b), onEnd(b) }
export function buildBarrage(ctx) {
  const { scene, brigade } = ctx;
  // the field guns, right to left as they stand, and their lanes right to left
  const guns = brigade.pieces.filter((p) => p.type !== 'how45').sort((a, b) => b.x - a.x);
  const LANE = LANE_YDS * YD, xc = THREE.MathUtils.clamp(COLUMN.x, -150, 300);
  const laneX = guns.map((_, i) => xc + ((guns.length - 1) / 2 - i) * LANE);
  const x0 = laneX[laneX.length - 1] - LANE / 2, x1 = laneX[0] + LANE / 2;
  const assault = buildAssault(scene, { x0: x0 + 4, x1: x1 - 4, startZ: zBritish });

  const B = {
    on: false, started: false, t: 0, n: 0, lift: 100, every: 240, lifts: 10, ended: false,
    guns, batteries: ['A', 'B', 'C'], assault, x0, x1, xc,
    next: guns.map(() => 0),
  };
  // the line the guns are laid on after n lifts (z for a given x): the German front trench, then on
  const aimZ = (x, n) => zGerman(x) - n * B.lift * YD;
  B.aimZ = aimZ;
  B.lineZ = (x) => aimZ(x, B.n);
  B.has = (b) => B.on && B.batteries.includes(b);
  // the leading wave keeps this far back of the line the guns are laid on
  const infantryZ = (x) => aimZ(x, B.n) + INFANTRY_BACK_YDS * YD;

  // ---- the overlay: the line the guns are laid on now, and the next lift ----
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const matNow = ctx.lineMat({ color: 0xf2b54e, opacity: 0.95, linewidth: 3 });
  const matNext = ctx.lineMat({ color: 0xf2b54e, opacity: 0.5, dashed: true, dashSize: 8, gapSize: 6, linewidth: 2 });
  const matInf = ctx.lineMat({ color: 0x9fc4e8, opacity: 0.7, dashed: true, dashSize: 4, gapSize: 4, linewidth: 2 });
  const lines = {};
  const draw = (key, zf, mat) => {
    const pts = [];
    for (let x = x0; x <= x1 + 0.1; x += 5) { const z = zf(x); pts.push(x, H(x, z) + 2.5, z); }
    if (lines[key]) { group.remove(lines[key]); lines[key].geometry.dispose(); }
    const g = new LineGeometry(); g.setPositions(pts);
    const l = new Line2(g, mat); l.computeLineDistances(); l.frustumCulled = false;
    group.add(l); lines[key] = l;
  };
  const labelNow = ctx.mkLabel('tlabel burst', ''), labelInf = ctx.mkLabel('tlabel impact', '');
  group.add(labelNow, labelInf);
  const mmss = (s) => `${Math.floor(s / 60)} min${s % 60 >= 1 ? ` ${Math.floor(s % 60)} s` : ''}`;
  const redraw = () => {
    draw('now', (x) => aimZ(x, B.n), matNow);
    if (B.n < B.lifts) draw('next', (x) => aimZ(x, B.n + 1), matNext);
    else if (lines.next) lines.next.visible = false;
    draw('inf', infantryZ, matInf);
    const z = aimZ(xc, B.n);
    labelNow.position.set(xc, H(xc, z) + 12, z);
    const zi = infantryZ(xc);
    labelInf.position.set(x0 + 20, H(x0 + 20, zi) + 6, zi);
    labelInf.element.innerHTML = `Leading wave keeps <b>${fmtRange(INFANTRY_BACK_YDS)}</b> behind<small>about ${fmtRange(50)}–${fmtRange(100)} behind the bursts</small>`;
  };
  B.label = () => {
    if (!B.started) return '';
    const zero = Math.floor(B.t / 60);
    return B.ended ? 'Barrage over'
      : B.n === 0 ? `On the ${ENEMY} front trench · Zero + ${zero} min`
        : `${fmtRange(B.n * B.lift)} beyond their front trench · Zero + ${zero} min`;
  };
  B.nextIn = () => (B.n < B.lifts ? (B.n + 1) * B.every - B.t : (B.lifts + 1) * B.every - B.t);
  const refreshLabel = () => {
    const nx = B.nextIn();
    labelNow.element.innerHTML = `Creeping barrage <b>${B.label()}</b><small>${B.n < B.lifts ? `lifts ${fmtRange(B.lift)} in ${mmss(Math.max(0, nx))}` : `the final line: stands for ${mmss(Math.max(0, nx))}, then stops`}</small>`;
  };

  const layAll = () => guns.forEach((p, i) => { const x = laneX[i] + (Math.random() - 0.5) * 4; ctx.layOn(p, x, aimZ(x, B.n)); });

  B.start = () => {
    Object.assign(B, { on: true, started: true, ended: false, t: 0, n: 0 });
    layAll();
    // at zero the whole barrage comes down together
    B.next = guns.map(() => Math.random() * 1.5);
    assault.reset();
    group.visible = true;
    redraw(); refreshLabel();
  };
  // stop: the guns go back to their batteries' orders (the caller re-lays them)
  B.stop = () => {
    B.on = false;
    group.visible = false;
  };
  B.reset = () => {
    B.stop();
    B.started = false; B.ended = false; B.t = 0; B.n = 0;
    assault.hide();
  };
  B.showLines = (on) => { group.visible = on && B.on; };

  let labelT = 0;
  B.update = (dt) => {
    if (B.on) {
      B.t += dt;
      const n = Math.min(B.lifts, Math.floor(B.t / B.every));
      if (n !== B.n) { B.n = n; layAll(); redraw(); ctx.onLift && ctx.onLift(B); }
      if (B.t >= (B.lifts + 1) * B.every) {   // the final line has stood its time: the barrage ceases
        B.ended = true; B.stop(); ctx.onEnd && ctx.onEnd(B);
      } else {
        const gap = 60 / ROUNDS_PER_MIN;
        guns.forEach((p, i) => {
          if (B.t < B.next[i] || p.busy) return;
          p.cycle();
          B.next[i] = B.t + gap * (0.85 + Math.random() * 0.3);
        });
      }
      labelT -= dt;
      if (labelT <= 0) { labelT = 0.5; refreshLabel(); }
    }
    return B.started ? assault.update(dt, infantryZ, B.on || B.ended) : 0;
  };
  B.infantryZ = infantryZ;
  B.centre = (out = new THREE.Vector3()) => { const z = aimZ(xc, B.n); return out.set(xc, H(xc, z), z); };
  B.mats = [matNow, matNext, matInf];
  B.labels = [labelNow, labelInf];
  return B;
}

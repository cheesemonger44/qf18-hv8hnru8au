// Range tables and trajectories for one piece of ordnance, from its spec (src/guns/*.js).
// Shared by the gun you are drilling and the rest of the brigade.
import * as THREE from 'three';
import { calibrateDrag } from './effects.js';
import { PER_M } from './units.js';

// Shrapnel practice (18-pr, c. 1914–16): the fuze was set so the shell burst at an "angle of height
// of burst" of about 15 minutes of arc as seen from the gun, roughly 80 yds short of the target at
// 2,000 yds and 50 yds short at 6,000, so the cone of bullets swept the target.
export const HOB = THREE.MathUtils.degToRad(15 / 60);
export const burstShortYds = (yds) => yds <= 2000 ? Math.min(90, 80 + (2000 - yds) * 0.01)
  : yds <= 3000 ? 80 - (yds - 2000) * 0.01 : Math.max(50, 70 - (yds - 3000) * 20 / 3000);

export const fuzeText = (secs) => {
  const q = Math.round(secs * 4) / 4;
  const whole = Math.floor(q), frac = q - whole;
  return whole + (frac === 0.25 ? '¼' : frac === 0.5 ? '½' : frac === 0.75 ? '¾' : '');
};

const cache = new Map();
// The charge a shell is fired with: its own H.E. velocity where the charge gives one (gas goes as H.E.)
export const chargeOf = (spec, ci, nature) => { const c = spec.charges[ci]; return c.he && nature && nature !== 'shrapnel' ? c.he : c; };

export function ballisticsFor(spec) {
  if (cache.has(spec)) return cache.get(spec);
  // drag calibrated per charge so the tabulated maximum range comes out right
  // (a charge may give the H.E. shell its own velocity and range, c.he: the French 75's lighter H.E. left faster)
  for (const c of spec.charges) for (const x of [c, c.he]) if (x && x.k === undefined) x.k = calibrateDrag(x.calib[0], x.calib[1], x.mv, spec.calibH);

  // (spec.law(v): the drag's change with speed, for a piece whose drag is not the plain square law: see
  // heavies.js, the 60-pounder)
  const law = spec.law || null;
  const trajectory = (elevDeg, ci = 0, dt = 0.005, nature) => {
    const e = THREE.MathUtils.degToRad(elevDeg);
    const { mv, k: K0 } = chargeOf(spec, ci, nature);
    let vy = mv * Math.sin(e), vz = mv * Math.cos(e), y = spec.muzzleH, z = 0, t = 0, burstT = null, burstZ = 0;
    while (y > 0 && t < 120) {
      const v = Math.hypot(vy, vz), K = law ? K0 * law(v) : K0;
      vy += (-K * v * vy - 9.81) * dt; vz += (-K * v * vz) * dt;
      y += vy * dt; z += vz * dt; t += dt;
      if (burstT === null && vy < 0 && y <= z * Math.tan(HOB)) { burstT = t; burstZ = z; }
    }
    if (burstT === null) { burstT = Math.max(0.05, t - 0.02); burstZ = z; }
    const burstYds = burstZ * PER_M;
    const targetYds = burstYds + burstShortYds(burstYds + 80);
    return { range: z, tof: t, burstT, burstZ, targetYds };
  };
  // Range tables: quadrant elevation ↔ range in yards, for each charge and each nature of shell.
  // Shrapnel is tabulated by the range of the target it is fuzed to burst short of and above; H.E. by
  // its point of impact. (With a shrapnel table, H.E. at the same elevation lands well off the target:
  // beyond it on the flat 18-pr trajectory, short of it on the howitzer's steep one.) Each table stops
  // at the elevation for maximum range.
  const tables = { shrapnel: [], he: [] };
  const table = (ci = 0, nature = 'shrapnel') => {
    const nt = nature === 'shrapnel' ? 'shrapnel' : 'he';   // gas: the H.E. shell's case and weight, a percussion fuze
    if (tables[nt][ci]) return tables[nt][ci];
    const T = [];
    for (let qe = 0; qe <= spec.elevMax + 1e-4; qe += spec.tableStep) {
      const tr = trajectory(qe, ci, spec.tableStep > 0.05 ? 0.01 : 0.005, nt);
      const y = nt === 'he' ? tr.range * PER_M : tr.targetYds;
      if (T.length && y < T[T.length - 1][1]) break;
      T.push([qe, y]);
    }
    return (tables[nt][ci] = T);
  };
  const qeToYards = (qe, ci = 0, nature) => {
    const T = table(ci, nature);
    if (qe <= 0) return T[0][1] * Math.max(0, 1 + qe / 2);
    for (let i = 1; i < T.length; i++) {
      const [q1, y1] = T[i];
      if (qe <= q1) { const [q0, y0] = T[i - 1]; return y0 + (y1 - y0) * (qe - q0) / (q1 - q0); }
    }
    return T[T.length - 1][1];
  };
  const yardsToQE = (yds, ci = 0, nature) => {
    const T = table(ci, nature);
    for (let i = 1; i < T.length; i++) {
      const [q1, y1] = T[i];
      if (yds <= y1) { const [q0, y0] = T[i - 1]; return q0 + (q1 - q0) * (yds - y0) / (y1 - y0); }
    }
    return T[T.length - 1][0];
  };
  const rangeMax = (ci = 0, nature) => { const T = table(ci, nature); return Math.floor(T[T.length - 1][1] / 25) * 25; };
  // the smallest charge that reaches a range with a little in hand (howitzer)
  const chargeFor = (yds, nature) => { for (let i = 0; i < spec.charges.length; i++) if (rangeMax(i, nature) >= yds + 150) return i; return spec.charges.length - 1; };
  // A shell flown in three dimensions, through a wind, from a gun whose muzzle velocity may be down on
  // the standard (a worn barrel). line: the bearing it is fired on (radians, 0 = straight ahead, −z).
  // rho: the air's density against the standard (src/air.js); mvFactor includes the charge's temperature.
  // Returns where it lands, relative to the gun (metres, x right, z back) and when.
  const fly = (elevDeg, ci = 0, line = 0, mvFactor = 1, wx = 0, wz = 0, dt = 0.02, rho = 1, nature) => {
    const e = THREE.MathUtils.degToRad(elevDeg), ch = chargeOf(spec, ci, nature), mv = ch.mv, K0 = ch.k * rho, v0 = mv * mvFactor;
    const hx = -Math.sin(line), hz = -Math.cos(line);
    let vx = v0 * Math.cos(e) * hx, vz = v0 * Math.cos(e) * hz, vy = v0 * Math.sin(e);
    let x = 0, y = spec.muzzleH, z = 0, t = 0, px = 0, py = y, pz = 0;
    while (y > 0 && t < 150) {
      const rx = vx - wx, rz = vz - wz, r = Math.hypot(rx, vy, rz), K = law ? K0 * law(r) : K0;   // drag acts on the shell's speed through the air
      vx += -K * r * rx * dt; vy += (-K * r * vy - 9.81) * dt; vz += -K * r * rz * dt;
      px = x; py = y; pz = z;
      x += vx * dt; y += vy * dt; z += vz * dt; t += dt;
    }
    const f = py / (py - y || 1);
    return { x: px + (x - px) * f, z: pz + (z - pz) * f, t };
  };
  // What a day's wind (m/s, x and z), air (density against the table's standard) and charge (its muzzle
  // velocity factor) do to a round laid by the table: metres over (+) or short, right (+) or left, and the
  // range. Reversed, these are the corrections of the moment (src/main.js, syncMoment).
  const dayEffect = (qe, ci, line, wx, wz, rho, mvF, nature) => {
    const T = fly(qe, ci, line, 1, 0, 0, 0.02, 1, nature), A = fly(qe, ci, line, mvF, wx, wz, 0.02, rho, nature);
    const fx = -Math.sin(line), fz = -Math.cos(line), dx = A.x - T.x, dz = A.z - T.z;
    return { over: dx * fx + dz * fz, right: -dx * fz + dz * fx, range: Math.hypot(T.x, T.z) };
  };
  const b = { trajectory, table, qeToYards, yardsToQE, rangeMax, chargeFor, fly, dayEffect };
  cache.set(spec, b);
  return b;
}

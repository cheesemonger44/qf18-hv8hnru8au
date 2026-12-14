// Small helpers shared by many modules (no imports, so any module can use them).

// Seeded random numbers, 0 to 1. Each module keeps its own seeds, so things land in the same places on
// every load. mulberry: a fast 32-bit generator; lcg: the Park–Miller "minimal standard" one.
export function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lcg = (seed) => { let k = seed; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; };

// smoothstep for plain numbers: 0 below a, 1 above b, eased between
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The recoil and the run-out of every gun (docs/recoil-notes.md).
// freeRecoil: how fast the recoiling parts start back (m/s), from the shell's momentum and the powder gases'
// (taken as leaving at 4,700 ft/s, a rule of the ordnance texts; ASSUMED) over the weight that recoils.
// R = { kg, shell, cord }: the recoiling parts, the shell and the full charge's cordite (kg); a smaller
// charge is taken in proportion to the square of its velocity, as src/audio.js does.
// The wheels roll as the carriage moves on the ground: d metres back, and dYaw radians of turn about the
// axle's centre (a switch of the trail), each wheel by how far its own rim travels. gun.wheels, gun.wheelR;
// a gun whose update also turns its wheels (the 75's traverse) adds gun.roll there itself (gun.rollOwn).
export function rollWheels(gun, d, dYaw = 0) {
  const W = gun && gun.wheels, R = gun && gun.wheelR;
  if (!W || !R || (!d && !dYaw)) return;
  gun.roll = gun.roll || W.map(() => 0);
  W.forEach((w, i) => { gun.roll[i] += (d - w.position.x * dYaw) / R; if (!gun.rollOwn) w.rotation.x = gun.roll[i]; });
  if (gun.rollOwn) gun.update(0);
}
export const freeRecoil = (R, mv, full) => (R.shell * mv + R.cord * Math.min(1, (mv / full) ** 2) * 1433) / R.kg;
// recoilCycle: the buffer stops the stroke L (m) at a nearly even pull, so it takes 2L/v; the run-out
// starts at once, picks up in about 0.12 s to a steady speed (3.5 ft/s level, 2.5 at 45°: US design figures
// of 1921), and is eased home over the last 4 in (the pick-up and the 4 in ASSUMED). at(t): the fraction of
// the full recoil t seconds after the shot; tR: the stroke; T: the whole, back in the firing position.
export function recoilCycle(L, v, deg) {
  const tR = 2 * L / v, vc = (3.5 - Math.min(1, Math.max(0, deg) / 45)) * 0.3048, k = Math.min(1, L / 0.4);
  const ta = 0.12 * k, da = vc * ta / 2, de = 0.1 * k, te = 2 * de / vc, tc = (L - da - de) / vc, T = tR + ta + tc + te;
  const home = (t) => t < ta ? vc / ta * t * t / 2 : t < ta + tc ? da + vc * (t - ta) : L - vc / te / 2 * (T - tR - t) ** 2;
  return { tR, T, at: (t) => t < tR ? 1 - (1 - t / tR) ** 2 : t >= T ? 0 : 1 - home(t - tR) / L };
}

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

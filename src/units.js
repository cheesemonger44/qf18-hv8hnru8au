// Units of measurement for everything shown on screen: imperial, as the Royal Artillery used (ranges in
// yards, heights in feet, velocities in feet per second, wind in miles an hour), or metric. The choice
// is kept in this browser. Inside the program everything is in metres and seconds, and orders and range
// tables in the army's own unit of range (src/nation.js: yards for the British); only what is shown changes.
import { NATION } from './nation.js';

// (kept for each army: an army that measured in metres starts in metres)
const KEY = NATION.id === 'british' ? 'qf.units' : `qf.units.${NATION.id}`;
let metric = NATION.range.unit === 'm';
try { const v = localStorage.getItem(KEY); if (v) metric = v === 'metric'; } catch (e) { /* storage unavailable */ }
const listeners = [];
export const units = {
  get metric() { return metric; },
  set(m) {
    metric = !!m;
    try { localStorage.setItem(KEY, metric ? 'metric' : 'imperial'); } catch (e) { /* storage unavailable */ }
    for (const f of listeners) f(metric);
  },
  onChange(f) { listeners.push(f); },
};

// the army's unit of range (orders, range tables, sights, the map board): how many to the metre, and its words
export const RANGE = NATION.range;
export const PER_M = RANGE.perMetre;
export const toRange = (m) => m * PER_M;     // metres to the unit of range
export const fromRange = (r) => r / PER_M;   // the unit of range to metres

// a whole number as the army wrote it ("2,175")
export const fmtNum = (v) => Math.round(v).toLocaleString(NATION.locale);
const n = fmtNum;
const YD = 1.0936, FT = 3.28084;
// a range given in the unit of range (orders and range tables), to the nearest 25 in the units shown
export const fmtRange = (r) => (RANGE.unit === 'yd'
  ? (metric ? `${n(Math.round(r / YD / 25) * 25)} m` : `${n(Math.round(r / 25) * 25)} yds`)
  : (metric ? `${n(Math.round(r / 25) * 25)} m` : `${n(Math.round(r * YD / 25) * 25)} yds`));
// a distance given in metres, exactly
export const fmtDist = (m) => (metric ? `${n(m)} m` : `${n(m * YD)} yds`);
// a height or a short distance given in metres
export const fmtHeight = (m) => (metric ? `${Math.abs(m) < 10 ? m.toFixed(1) : n(m)} m` : `${n(m * FT)} ft`);
// a speed given in metres per second
export const fmtSpeed = (ms) => (metric ? `${n(ms)} m/s` : `${n(ms * FT)} ft/s`);
// the wind, given in miles an hour
export const fmtWind = (mph) => (metric ? `${n(mph * 1.609)} km/h` : `${n(mph)} mph`);
// text written in yards, converted to metres when metric ("200 yds" becomes "180 m")
export const localize = (s) => (metric ? s.replace(/(\d[\d,]*) yds/g, (_, v) => `${n(Math.round(+v.replace(/,/g, '') / YD / 10) * 10)} m`) : s);

// An angle of line, deflection or correction, given in degrees, as the army gave it (NATION.angle). The
// British: degrees and minutes ("1° 05′"), to the nearest `step` minutes, with `sep` between the two.
export const fmtAngle = (deg, step = 1, sep = ' ') => {
  const m = Math.round(Math.abs(deg) * 60 / step) * step;
  return `${Math.floor(m / 60)}°${sep}${String(m % 60).padStart(2, '0')}′`;
};

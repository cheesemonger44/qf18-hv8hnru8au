// Units of measurement for everything shown on screen: imperial, as the Royal Artillery used (ranges in
// yards, heights in feet, velocities in feet per second, wind in miles an hour), or metric. The choice
// is kept in this browser. Inside the program everything is in metres and seconds, and orders and range
// tables in yards, as before; only what is shown changes.
const KEY = 'qf.units';
let metric = false;
try { metric = localStorage.getItem(KEY) === 'metric'; } catch (e) { /* storage unavailable */ }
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

const n = (v) => Math.round(v).toLocaleString('en-GB');
const YD = 1.0936, FT = 3.28084;
// a range given in yards (orders and range tables are in yards), to the nearest 25
export const fmtRange = (yds) => (metric ? `${n(Math.round(yds / YD / 25) * 25)} m` : `${n(Math.round(yds / 25) * 25)} yds`);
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

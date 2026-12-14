import { MAP } from './maps.js';
// Battery positions, shared by the brigade and the shape of the ground (each battery stands on a
// levelled position).
export const GUN_INTERVAL = 18.3;   // 20 yds between guns in a battery
// Battery positions (metres; −z is towards the enemy). Batteries a few hundred yards apart, the
// howitzers further back where their high-angle fire lets them hide behind more cover.
export const BATTERIES = {
  // (mark: the battery's button in the panel; short: what it has, under the mark)
  A: { type: 'qf18', x: 0, z: 0, name: 'A Battery', sub: '4 × 18-pr', mark: 'A', short: '18-pr' },
  B: { type: 'qf18', x: -330, z: 45, name: 'B Battery', sub: '4 × 18-pr', mark: 'B', short: '18-pr' },
  C: { type: 'qf18', x: 300, z: 30, name: 'C Battery', sub: '4 × 18-pr', mark: 'C', short: '18-pr' },
  D: { type: 'how45', x: -140, z: 400, name: 'D (Howitzer) Battery', sub: '4 × 4.5-in howitzers', mark: 'D', short: '4.5 how' },
};
// On a French map, a groupe of three batteries of 75s, and a fourth battery of 75s from the next groupe
// where the British have their howitzers (ASSUMED: until the French howitzers are built). ?field=fr75 arms
// the British maps' field batteries with 75s, to compare them on the same ground.
if (MAP.nation === 'french') {
  const N = { A: '1re batterie', B: '2e batterie', C: '3e batterie', D: '4e batterie (next groupe)' }, M = { A: '1re', B: '2e', C: '3e', D: '4e' };
  for (const b of ['A', 'B', 'C', 'D']) Object.assign(BATTERIES[b], { type: 'fr75', name: N[b], sub: '4 × 75 mm', mark: M[b], short: '75' });
} else if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('field') === 'fr75') {
  for (const b of ['A', 'B', 'C']) Object.assign(BATTERIES[b], { type: 'fr75', sub: '4 × 75 mm', short: '75' });
}
export const BATTERY_IDS = Object.keys(BATTERIES);
export const GUNS_PER_BATTERY = 4;


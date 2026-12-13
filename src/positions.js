// Battery positions, shared by the brigade and the shape of the ground (each battery stands on a
// levelled position).
export const GUN_INTERVAL = 18.3;   // 20 yds between guns in a battery
// Battery positions (metres; −z is towards the enemy). Batteries a few hundred yards apart, the
// howitzers further back where their high-angle fire lets them hide behind more cover.
export const BATTERIES = {
  A: { type: 'qf18', x: 0, z: 0, name: 'A Battery', sub: '4 × 18-pr' },
  B: { type: 'qf18', x: -330, z: 45, name: 'B Battery', sub: '4 × 18-pr' },
  C: { type: 'qf18', x: 300, z: 30, name: 'C Battery', sub: '4 × 18-pr' },
  D: { type: 'how45', x: -140, z: 400, name: 'D (Howitzer) Battery', sub: '4 × 4.5-in howitzers' },
};
// (?field=fr75: the field batteries armed with the French 75 instead, to try the gun before its own map is built)
if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('field') === 'fr75') {
  for (const b of ['A', 'B', 'C']) Object.assign(BATTERIES[b], { type: 'fr75', sub: '4 × 75 mm' });
}
export const BATTERY_IDS = Object.keys(BATTERIES);
export const GUNS_PER_BATTERY = 4;


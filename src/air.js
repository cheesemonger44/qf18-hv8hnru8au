// The air the shells fly through, and the charges that fire them (docs/weather-notes.md).
//
// The range tables were made for a standard day, each army's own: the British 60°F and a barometer at
// 30 in (BA-METEOR); the French 15°C and 750 mm, when a litre of air weighs 1.208 g (AF-1918 par. 43).
// On any other day the shells fly differently, and two things matter most:
//   · the density of the air: cold air, or a high barometer, is denser, so a shell loses speed faster and
//     falls short; hot air, or a low barometer, carries it further. Drag goes with density.
//   · the temperature of the charge: a cold charge burns more slowly and gives a lower muzzle velocity.
//     The French took a thousandth of the velocity for each °C from 15° (AF-1918 par. 47; NORDMANN-1917);
//     the British 60-pr's 1918 table 12.3 f.s. for each 10°F on its 2,080 f.s. (RT60-AWM), about the same.
//     The 18-pr's and 4.5-in's own figures were not found: the 60-pr's is taken for them (ASSUMED).
// Both together put an 18-pr round at 2,000 yds about 100 yds short on a hard frosty morning (15°F), and
// about as much over in the heat of the plains (105°F). Batteries corrected for them, with the wind, from
// the weather reports: the British from 1916 (the meteor telegram), the French from the army's and
// corps' meteorological stations every four hours (AF-1918 App. 4): "the corrections of the moment".
// Here the charges are taken to be at the temperature of the air (ASSUMED: the French and British took
// the powder's own temperature where they could, AF-1918 par. 190).
import { NATION } from './nation.js';

export const STD = NATION.id === 'french' ? { tempF: 59, inHg: 750 / 25.4, litre: 1208 } : { tempF: 60, inHg: 30 };
const MV_PER_F = NATION.id === 'french' ? 0.001 / 1.8 : 12.3 / 10 / 2080;   // the fraction of muzzle velocity gained (or lost) per °F of the charge

export const AIR = { tempF: STD.tempF, inHg: STD.inHg, rho: 1, mvF: 1 };

// density ratio to the standard: proportional to pressure, inversely to absolute temperature
export const densityRatio = (tempF, inHg) => (inHg / STD.inHg) * ((STD.tempF + 459.67) / (tempF + 459.67));
export const mvFactor = (tempF) => 1 + (tempF - STD.tempF) * MV_PER_F;

export function setAir(tempF, inHg) {
  AIR.tempF = tempF; AIR.inHg = inHg;
  AIR.rho = densityRatio(tempF, inHg);
  AIR.mvF = mvFactor(tempF);
  return AIR;
}

// The weather's air, for a map's season and a time of day: the temperature (°F) and barometer (in), and
// the mean wind (mph). Coldest about dawn, warmest about three in the afternoon.
const WX = {
  clear: { dT: 3, inHg: 30.25, mph: 8 },
  fair: { dT: 0, inHg: 30.05, mph: 11 },
  overcast: { dT: -3, inHg: 29.85, mph: 13 },
  rain: { dT: -7, inHg: 29.5, mph: 17 },
  mist: { dT: -6, inHg: 30.15, mph: 3 },
  snow: { dT: -16, inHg: 29.7, mph: 15, max: 31 },
};
export function weatherAir(weather, climate, tod) {
  const w = WX[weather] || WX.fair;
  const day = Math.sin(((tod - 9) / 24) * Math.PI * 2);   // −1 about 3 a.m. … +1 about 3 p.m.
  let tempF = climate.tempF + w.dT + (climate.swing ?? 8) * day;
  if (w.max !== undefined) tempF = Math.min(tempF, w.max);
  return { tempF: Math.round(tempF), inHg: w.inHg + (climate.inHg ?? 0), mph: w.mph * (climate.windK ?? 1) };
}

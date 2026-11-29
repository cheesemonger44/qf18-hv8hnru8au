// The air the shells fly through, and the charges that fire them.
//
// The range tables were made for a standard day: 60°F and a barometer at 30 in. On any other day the
// shells fly differently, and two things matter most:
//   · the density of the air: cold air, or a high barometer, is denser, so a shell loses speed faster and
//     falls short; hot air, or a low barometer, carries it further. Drag goes with density.
//   · the temperature of the cordite: a cold charge burns more slowly and gives a lower muzzle velocity,
//     about 1¼ ft/s for each °F with the 18-pr. On a winter morning that is 50–60 ft/s down.
// Both together put an 18-pr round at 2,000 yds about 150 yds short on a hard frosty morning (15°F), and
// as much over in the heat of the plains (105°F). From 1917 batteries corrected for them, with the wind, from the weather reports
// ("corrections of the moment"). Here the charges are taken to be at the temperature of the air.
export const STD = { tempF: 60, inHg: 30 };
const MV_PER_F = 0.00075;   // the fraction of muzzle velocity lost (or gained) per °F of charge temperature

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

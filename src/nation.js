// Whose guns these are. Each map names its army (MAP.nation); what that army measured ranges and angles in,
// how it wrote numbers, the voice of its words of command and the names of its arms and units are read from
// here, so that another army's map can change them in one place (docs/nation-survey.md lists what still
// assumes the British).
//
// A nation:
//   adj       the army's adjective: "the British front system"
//   range     the unit orders, range tables, sights and the map board give ranges in: unit 'yd' or 'm';
//             perMetre (that unit in one metre); abbr, word, one (as written: "2,175 yds", "yards", "a 100-yard
//             bracket")
//   angle     how line, deflection, angle of sight and corrections are given: 'degrees' (degrees and minutes)
//   locale    for numbers ("2,175") and the language of the voice that speaks the words of command
//   field     the field artillery: its arm, and its group of batteries ("brigade"), with that group's
//             headquarters as labelled in the scene and on the map board, and as the telephonist says it
//   heavy     the heavy artillery's arm
//   tagline   the loading screen's line, before the map's name
import { MAP } from './maps.js';

const british = {
  id: 'british',
  adj: 'British',
  range: { unit: 'yd', perMetre: 1.0936, abbr: 'yds', word: 'yards', one: 'yard' },
  angle: 'degrees',
  locale: 'en-GB',
  field: { arm: 'Royal Field Artillery', group: 'brigade', hq: 'Brigade H.Q.', hqShort: 'Bde H.Q.', from: 'From Brigade' },
  heavy: { arm: 'Royal Garrison Artillery' },
  tagline: 'British artillery at work, 1916–17',
};

// The French (docs/french-artillery-sources.md): ranges in metres; angles still in degrees until the
// millième is sourced (docs/nation-survey.md); the words of command still English until the French drill
// is built with the crews.
const french = {
  id: 'french',
  adj: 'French',
  range: { unit: 'm', perMetre: 1, abbr: 'm', word: 'metres', one: 'metre' },
  angle: 'degrees',
  locale: 'en-GB',
  field: { arm: 'French field artillery', group: 'groupe', hq: 'Groupe H.Q.', hqShort: 'Gpe H.Q.', from: 'From the groupe' },
  heavy: { arm: 'French heavy artillery' },
  tagline: 'French artillery at work, 1916',
};

export const NATIONS = { british, french };
export const NATION = NATIONS[MAP.nation] || british;

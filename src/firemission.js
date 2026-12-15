// A fire mission, as a battery of the middle years of the war would run one on a target that turned up:
// the battery commander finds it from his observation post, orders his guns onto it from the map, ranges
// on it with one gun until he has it bracketed, then fires for effect with the whole battery.
//
// It plays in the tutorial's narration strip, beat by beat, and nothing is staged: every round is fired
// by the simulation, and what the major sees of it (over or short, left or right, or unseen) is what the
// observation post saw of that burst. Only his first range and line, taken off the map, carry an error
// chosen at random, because a map range was seldom right on the day: the battery's own place on the
// map, the wind and the weather, the warmth of the charges and the wear of the guns all counted. That is
// why he ranges. See director() in main.js for the helpers (d.rangingRound, d.batteryFire …).
import { RANGE, PER_M, fmtNum } from './units.js';

const STEP = 400;    // the first step in range, to be sure of getting the target between two rounds
const ENOUGH = 100;  // fire for effect once it is bracketed this closely

const yds = (y) => fmtNum(y);
// an angle in degrees and minutes, to the nearest 5 minutes
const ang = (deg) => {
  const m = Math.round(Math.abs(deg) * 60 / 5) * 5, D = Math.floor(m / 60), M = m % 60;
  return D ? `${D}°${M ? ` ${String(M).padStart(2, '0')}′` : ''}` : `${M} minutes`;
};
const sideWord = (deg) => (deg > 0 ? 'Left' : 'Right');

export function fireMissionSteps({ BATTERIES, how }) {
  const st = {};   // shared between the steps: the range and line ordered, and the bracket
  return [
    {
      title: 'The target',
      body: '<p>A fire mission: find the target, put the guns on it from the map, range on it, then fire for effect.</p>',
      run: async (d) => {
        const m = d.m, bn = BATTERIES[m.b].name;
        d.labels([]);
        d.opView();
        await d.say(`At the <b>${m.op.name}</b> the commander of ${bn}, a major, watches the enemy’s line through his glasses. He has found a target: a <b>${m.t.name.toLowerCase()}</b> in their front line.`);
        // his measurement off the map: near enough to start with, but not right
        st.yds = Math.round((m.mapYds + (Math.random() < 0.5 ? -1 : 1) * (175 + Math.random() * 150)) / 25) * 25;
        st.line = m.switch + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14) / 60;
        await d.say(`He finds it on his map and measures the range and line from his battery: about <b>${yds(st.yds)} ${RANGE.word}</b>, <b>${ang(st.line)} ${sideWord(st.line).toLowerCase()}</b> of the battery’s zero line.`);
        await d.say('A map range is seldom right on the day: the battery’s own place on the map, the wind and the weather, the warmth of the charges and the wear of the guns all count. So he will not fire for effect straight away. First he will <b>range</b>: find the target with single rounds from one gun.');
      },
    },
    {
      title: 'The order',
      body: '<p>From the observation post to the guns, by telephone.</p>',
      run: async (d) => {
        const m = d.m, bn = BATTERIES[m.b].name;
        d.opView();
        await d.say('He gives his orders to his signaller, who calls the battery on the field telephone and passes them down the line.');
        d.buzz('op');
        await d.wait(1.2);
        d.orderTarget(st.yds, st.line);
        const o = d.o, aos = o.aos * 60;
        const aosTxt = Math.abs(aos) < 2.5 ? 'Angle of sight zero' : `Angle of sight ${ang(o.aos)} ${aos > 0 ? 'elevation' : 'depression'}`;
        const chg = how ? ` Charge ${d.piece.spec.charges[o.charge].name}.` : '';
        st.order = `${m.b} Battery: Target, ${m.t.name.toLowerCase()}. H.E.${chg} ${aosTxt}. ${sideWord(st.line)} ${ang(st.line)}. ${yds(st.yds)}. No. 1, one round.`;
        await d.say(`At the battery the telephonist takes it down: <i>“${st.order}”</i>`);
        d.buzz('cp');
        await d.cpView();
        await d.say(`The officer at the command post calls it out to the guns, and each No. 1 repeats it to his detachment. ${how ? 'All four howitzers' : 'All four guns'} are laid on the target, but only No. 1, on the right, will fire for now.`);
        await d.batteryView(); await d.laid();
      },
    },
    {
      title: 'Ranging',
      body: '<p>One gun, a round at a time, until the target is bracketed.</p>',
      run: async (d) => {
        st.lo = null; st.hi = null;
        let r = st.yds, n = 0, msg = '';
        await d.say(`No. 1 fires. The shell takes about <b>${d.tof()} seconds</b> to get there. Back at the observation post, the major watches for the burst. He will see it at once and hear it only seconds later, sound taking about ${RANGE.unit === 'yd' ? 'five seconds to the mile' : 'three seconds to the kilometre'}: by timing a gun’s report at a line of microphones, and taking bearings on its flash, each side found the other’s batteries.`);
        d.labels([]);
        await d.batteryView(1.2);
        let first = true;
        while (n < 10) {
          n++;
          const rec = await d.rangingRound(async () => { if (first) await d.wait(1.0); d.opView(); });
          first = false;
          if (rec.why) {
            msg = `<b>Unobserved</b>: the burst was ${rec.why === 'mist' ? 'hidden in the mist' : rec.why === 'haze' ? 'lost in the heat haze, the plain shimmering in his glasses' : rec.why === 'dust' ? 'hidden in the dust the bursts have raised over the target' : 'hidden by the lie of the ground'}. He orders the round <b>repeated</b>.`;
            await d.say(msg); d.buzz('op'); await d.wait(0.8);
            continue;
          }
          const over = rec.along > 0, onIt = Math.abs(rec.along) * PER_M < 15;
          const lineMin = Math.round(rec.lineDeg * 60 / 5) * 5;   // left +
          const seen = onIt ? '<b>Target!</b> The round burst right on it' : `<b>${over ? 'Over' : 'Short'}</b>${lineMin ? `, and ${ang(Math.abs(lineMin) / 60)} ${lineMin > 0 ? 'left' : 'right'}` : ', and on the line'}`;
          const lineOrder = lineMin ? `, ${lineMin > 0 ? 'Right' : 'Left'} ${ang(Math.abs(lineMin) / 60)}` : '';
          if (onIt) { st.lo = st.hi = r; await d.say(`${seen}. No need to bracket it more closely.`); break; }
          if (over) st.hi = r; else st.lo = r;
          let next, why;
          if (st.lo === null || st.hi === null) {
            next = over ? r - STEP : r + STEP;
            why = n === 1 ? 'a long step, to be sure the next round falls on the other side of the target' : `still ${over ? 'over' : 'short'}, so another long step`;
          } else {
            const w = st.hi - st.lo;
            if (w <= ENOUGH) {
              await d.say(`${seen}. The target lies between ${yds(st.lo)} and ${yds(st.hi)}: a <b>${w}-${RANGE.one} bracket</b>. Close enough to fire for effect.`);
              break;
            }
            next = st.lo + w / 2;
            why = `the target lies between ${yds(st.lo)} and ${yds(st.hi)}, a <b>${w}-${RANGE.one} bracket</b>, so he splits it`;
          }
          const step = next - r;
          await d.say(`${seen}. He orders <b>“${step > 0 ? 'Add' : 'Drop'} ${Math.abs(step)}${lineOrder}”</b>: ${why}.`);
          d.buzz('op');
          d.order({ yds: next, defl: d.o.defl + lineMin / 60 });
          r = next;
        }
        st.r = r;
      },
    },
    {
      title: 'Fire for effect',
      body: '<p>Now the whole battery.</p>',
      run: async (d) => {
        const mid = st.lo === st.hi ? st.lo : (st.lo + st.hi) / 2, step = mid - st.r;
        const chg = step ? `${step > 0 ? 'Add' : 'Drop'} ${Math.abs(step)}. ` : '';
        await d.say(`${st.lo === st.hi ? 'At that range' : 'To the middle of the bracket'}, with every gun: <b>“${chg}Battery fire, 5 seconds, two rounds.”</b> The guns fire in turn from the right.`);
        d.buzz('op'); d.order({ yds: mid });
        await d.batteryView(); await d.laid();
        const firing = d.batteryFire(2, 5);
        await d.wait(2.5); d.opView();
        await firing; await d.wait(d.tof() + 2);
        await d.say('The rounds fall about the target. The major keeps watching, and corrects again if they drift: the wind changes, and the guns warm up as they fire.');
        await d.say('At the battery the range and line are written down: the target is now <b>registered</b>. If it opens fire again, even at night, the guns can be put straight back on it.');
      },
    },
  ];
}

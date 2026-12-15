// Sound, synthesised in the browser (nothing is loaded from files).
//
// Every sound is placed where it happens and heard from where the camera is: light comes at once, sound at
// its own speed (#far), so a burst 2,000 yds off is seen some five seconds before it is heard, a gun's
// flash long before its report, and at the guns the far bursts come late,
// it is quieter with distance, and the air takes the top off it, so far guns and bursts reach you as a
// duller thud and a rumble. The guns and bursts stay plainly heard a mile or two off, as they were (see #place). Each goes through 3D panning and an outdoor echo: a few reflections off tree
// lines and a long roll across the fields.
//
// Shells in flight each have a voice: the rush of air and the whine of the driving band, pitched by
// their speed and by Doppler. A shell still faster than sound arrives unheard, with a crack as it goes by.
// In rain: the drops on the earth and the grass, on the water standing round about and on the guns' steel, and
// the hiss of the rain over the country (#rain).
// Behind it all: the wind (#wind): a soft rush over the country round about, the grass and the corn about
// you, the leaves of the trees and hedges heard from where they stand, and, in a stiff breeze or high up,
// the buffeting round your ears. It swells and fades slowly, never fast (a fast flutter on a low rumble
// sounded like a metal sheet being shaken). No skylarks (synthesised, they sounded false) and no unseen guns
// or machine guns: what is heard is what is fired here, and the bursts of Fire along the front (in Settings).
// Close by: the buzz of the field telephones, the words of command, spoken aloud, and the clank and
// groan of the 6-in howitzers' loading drill.
//
// The AudioContext starts on the first click of "Sound".
import { windUniforms } from './wind.js';
import { NATION } from './nation.js';
import { AIR } from './air.js';

// The speed of sound in the air: 331.3 m/s at 0°C, and about 0.6 m/s more for each °C, from the map's
// air (Time & weather): 330 m/s on a frosty morning, 343 at 20°C (docs/wind-notes.md, "The delay of sound")
const soundSpeed = () => 331.3 + 0.606 * (AIR.tempF - 32) * 5 / 9;
const LOOK = 0.2;     // a far sound is built this many seconds before it reaches the ears
const PENDING = 64;   // and no more than this many wait on the way at once (the farthest give way)
// The 6-in howitzer's loading drill (Audio.heavy): how loud each sound is close by (ref, in metres, as
// #place takes it) and a level to balance it against the others (g), how far off it can still be heard,
// how much of it goes to the echo, and roughly how long it lasts (for heavyDemo).
const HEAVY = {
  shellLift: { ref: 1.6, g: 1.25, maxD: 60, wet: 0.08, len: 0.5 },
  shellTray: { ref: 2, g: 0.8, maxD: 80, wet: 0.1, len: 0.8 },
  trayOnCradle: { ref: 2, g: 0.85, maxD: 85, wet: 0.12, len: 1.0 },
  trayBack: { ref: 1.6, g: 1.3, maxD: 70, wet: 0.1, len: 0.6 },
  push: { ref: 1.8, g: 0.55, maxD: 70, wet: 0.1, len: 1.5 },
  ram: { ref: 2.4, g: 1.2, maxD: 90, wet: 0.15, len: 1.4 },
  cartIn: { ref: 1.4, g: 0.55, maxD: 50, wet: 0.06, len: 0.6 },
  breechOpen: { ref: 2, g: 0.85, maxD: 90, wet: 0.12, len: 1.6 },
  breechClose: { ref: 2, g: 0.85, maxD: 90, wet: 0.12, len: 1.3 },
  qlDown: { ref: 2, g: 0.7, maxD: 80, wet: 0.1, len: 1.7 },
  qlUp: { ref: 2, g: 0.75, maxD: 80, wet: 0.1, len: 1.7 },
  lock: { ref: 1.2, g: 1.4, maxD: 40, wet: 0.05, len: 0.5 },
  spade: { ref: 3, g: 1, maxD: 110, wet: 0.3, len: 1.1 },
};

export class Audio {
  constructor() {
    this.enabled = false; this.ctx = null;
    this.timeScale = 1;
    this.lis = { x: 0, y: 2, z: 0 }; this.lisVel = { x: 0, y: 0, z: 0 };
    this.voices = new Map();
    this.c = soundSpeed(); this.due = [];
  }

  async enable() {
    if (!this.ctx) this.#init();
    await this.ctx.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.1);
    this.punch.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.1);
  }
  disable() {
    this.enabled = false;
    this.hush();
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    this.punch.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    for (const v of this.voices.values()) this.#endVoice(v);
    this.voices.clear(); this.due.length = 0;
  }

  // ---------------- set-up ----------------
  #init() {
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    // a compressor to hold sixteen guns together, and a limiter behind it
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.35;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
    // and a soft saturation at the very end, so a crack that gets past the limiter rounds off like an
    // overloaded microphone instead of clipping harshly
    const soft = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) { const x = (i / 1024 - 1) * 2; curve[i] = Math.tanh(x * 1.1) / Math.tanh(2.2); }
    soft.curve = curve; soft.oversample = '4x';
    const pre = ctx.createGain(); pre.gain.value = 0.5;   // ±2 into the curve's input range of ±1
    // (a low-pass after it all, wide open: it closes for a moment when a heavy gun fires right beside you, the
    // ears dulled by the blast, and opens again over a couple of seconds)
    this.dull = ctx.createBiquadFilter(); this.dull.type = 'lowpass'; this.dull.frequency.value = 20000; this.dull.Q.value = 0.5;
    this.master.connect(comp).connect(lim).connect(this.dull).connect(pre).connect(soft).connect(ctx.destination);
    // A second way in for the heavy guns' reports, past the compressor (which would squash them to the level
    // of the field guns') and into the limiter only: so a 60-pounder is really louder than an 18-pounder.
    this.punch = ctx.createGain(); this.punch.gain.value = 0;
    this.punch.connect(lim);
    // (and a saturating curve, to give a big gun's thump harmonics that small speakers can play: the ear
    // hears the low note from them even where the speaker can't make it)
    this.sat = new Float32Array(1025);
    for (let i = 0; i < this.sat.length; i++) { const x = (i / 512 - 1) * 3; this.sat[i] = Math.tanh(x) * 0.9; }
    this.out = soft;

    this.white = this.#noise(4, false);
    this.brown = this.#noise(4, true);
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.#outdoorIR(5.5);
    const wet = ctx.createGain(); wet.gain.value = 0.8;
    this.verb.connect(wet).connect(this.master);

    this.#windSetup();
  }
  #noise(sec, brown) {
    const ctx = this.ctx, b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  // The open air: the ground reflection at once, echoes off tree lines and woods between a quarter of a
  // second and three seconds (each smeared and darker than the last), and a long roll that dies away.
  #outdoorIR(sec) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec), sr = ctx.sampleRate;
    const b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const a = 0.25 + 0.7 * Math.min(1, t / 2.5);          // darker as it goes on
        lp = lp * a + (Math.random() * 2 - 1) * (1 - a);
        d[i] = lp * 0.35 * Math.exp(-t / 1.25) * Math.min(1, t / 0.03);
      }
      const echoes = 9;
      for (let e = 0; e < echoes; e++) {
        const at = 0.25 + Math.pow(Math.random(), 1.4) * 2.8, g = 0.9 * Math.exp(-at / 1.4) * (0.5 + Math.random() * 0.5);
        const smear = Math.floor(sr * (0.02 + at * 0.03)), start = Math.floor(at * sr);
        let l2 = 0;
        for (let k = 0; k < smear && start + k < len; k++) {
          l2 = l2 * 0.8 + (Math.random() * 2 - 1) * 0.2;
          d[start + k] += l2 * g * Math.sin(Math.PI * k / smear);
        }
      }
      d[0] = 1;   // the direct sound's ground reflection, folded in
    }
    return b;
  }

  // a looped noise through a filter, at a level (0 to begin with): returns the level's gain node
  #loop(buf, type, freq, q) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true; src.loopStart = Math.random();
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(this.master);
    src.start();
    return g;
  }

  // ---------------- placing a sound ----------------
  // A chain from a point in the world to the ears: delay for the distance, the air's filtering, the fall
  // in level, 3D panning and a send to the echo (more of it the further off). Returns { input, t, d }, or
  // null if it is too far off to hear. gainOverride: a fixed level instead of falling off with distance.
  // loud: a gun's report or a shell's burst. The pressure of a sound falls as 1/distance, so a field gun is
  // some 50 dB quieter 2,000 yds off than beside it: still a loud, sharp bang to the ear, for it is very loud
  // close to (heard for miles: guns on the Western Front were heard across the Channel in England), but far
  // more than speakers can span between a gun beside you and one heard from the dressing station. So loud
  // sounds fall as 1/distance out to 40 m and more gently beyond (as distance^-0.4), keeping a brigade firing
  // 2,000 yds off plainly heard over the wind. The curve is ASSUMED, a compromise, not a measurement.
  #place(pos, { ref = 5, maxD = 30000, wet = 0.3, gainOverride, bus = null, loud = false } = {}) {
    if (!this.enabled) return null;
    const ctx = this.ctx, L = this.lis;
    const dx = pos.x - L.x, dy = pos.y - L.y, dz = pos.z - L.z, d = Math.hypot(dx, dy, dz);
    if (d > maxD) return null;
    const t = this._at ?? ctx.currentTime + 0.005 + d / this.c / Math.max(0.05, this.timeScale);
    const input = ctx.createGain();
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.Q.value = 0.5;
    // (the air's absorption: over 2,000 yds about 7 dB off at 1 kHz, 18 dB at 2 kHz and far more above, by the
    // ISO 9613-1 tables for 10°C and 70% humidity)
    air.frequency.value = Math.max(140, Math.min(18000, 18000 / (1 + d / 110)));
    const D0 = 40;
    const level = gainOverride ?? (loud && d > D0 ? (ref / Math.max(D0, ref)) * Math.pow(D0 / d, 0.4) : ref / Math.max(d, ref));
    const g = ctx.createGain(); g.gain.value = level * (1 - 0.4 * Math.min(1, d / 2000));   // far off, more of it echo
    const pan = new PannerNode(ctx, {
      panningModel: d < 80 ? 'HRTF' : 'equalpower', distanceModel: 'linear', rolloffFactor: 0,
      positionX: pos.x, positionY: pos.y, positionZ: pos.z,
    });
    input.connect(air).connect(g).connect(pan).connect(bus || this.master);
    const send = ctx.createGain(); send.gain.value = level * wet * (0.5 + 0.9 * Math.min(1, d / 400));
    air.connect(send).connect(this.verb);
    return { input, t, d };
  }
  // seconds of simulation as seconds of sound (slow motion stretches the gaps between parts of a sound)
  #s(sec) { return sec / Math.max(0.05, this.timeScale); }
  // A loud sound far off waits for its wave to reach the ears: each frame the wave goes c·dt further out
  // (#arrivals), and once it is due within LOOK the sound is built and timed on the AudioContext's clock
  // to the moment it arrives where the camera is then (it may have moved, or cut to an OP, since). True if
  // the sound waits (or is too far off to hear at all); play(p) builds it, at p, when it is due.
  #far(pos, play, maxD = 30000) {
    if (!this.enabled) return true;
    if (this._at !== undefined) return false;   // (arriving now)
    const L = this.lis, dist = (e) => Math.hypot(e.x - L.x, e.y - L.y, e.z - L.z), d = dist(pos);
    if (d > maxD) return true;
    if (d / this.c < LOOK * Math.max(0.05, this.timeScale)) return false;
    if (this.due.length >= PENDING) {
      let k = 0;
      this.due.forEach((e, i) => { if (dist(e) > dist(this.due[k])) k = i; });
      if (dist(this.due[k]) < d) return true;
      this.due.splice(k, 1);
    }
    this.due.push({ x: pos.x, y: pos.y, z: pos.z, r: null, maxD, play });
    return true;
  }
  #arrivals(dt) {
    const L = this.lis, now = this.ctx.currentTime, v = this.c * Math.max(0.05, this.timeScale);
    for (let i = this.due.length - 1; i >= 0; i--) {
      const e = this.due[i];
      e.r = e.r === null ? 0 : e.r + v * dt;   // (it set off during this frame)
      const left = (Math.hypot(e.x - L.x, e.y - L.y, e.z - L.z) - e.r) / v;
      if (left > LOOK && e.r < e.maxD) continue;
      this.due.splice(i, 1);
      if (left < -0.1 || e.r >= e.maxD) continue;   // (the wave went by while the camera jumped past it)
      this._at = now + Math.max(0.005, left);
      try { e.play(e); } finally { this._at = undefined; }
    }
  }

  // ---------------- building blocks ----------------
  #env(param, t, attack, peak, dur, curve = 'exp') {
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    if (curve === 'exp') param.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    else param.linearRampToValueAtTime(0, t + attack + dur);
  }
  #nz(out, t, { buf = this.white, dur = 0.3, type = 'lowpass', f0 = 2000, f1 = f0, q = 0.7, peak = 0.5, attack = 0.002 }) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + attack + dur);
    const g = ctx.createGain();
    this.#env(g.gain, t, attack, peak, dur);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * (buf.duration - dur - attack - 0.1 > 0 ? buf.duration - dur - attack - 0.1 : 0));
    src.stop(t + attack + dur + 0.05);
  }
  #tone(out, t, { f0 = 60, f1 = f0, dur = 0.5, peak = 0.5, type = 'sine', attack = 0.004 }) {
    const ctx = this.ctx, o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    this.#env(g.gain, t, attack, peak, dur);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + attack + dur + 0.05);
  }
  // Heavy steel striking steel: a few milliseconds of noise rung through a handful of low-Q resonances
  // (the parts are big, bolted together and damped, so they clack and thud rather than ring), with the
  // thud of the mass and a little click of the contact. freqs: the main resonances, lowest first.
  #clank(out, t, { freqs = [300, 620, 1100], q = 7, peak = 0.3, ring = 0.03, thud = 0.2, thudF = 240, click = 0.25 } = {}) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.white;
    const ex = ctx.createGain();
    this.#env(ex.gain, t, 0.0004, 1, 0.004 + ring);
    src.connect(ex);
    const sum = ctx.createGain(); sum.gain.value = peak;
    freqs.forEach((f, i) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      bp.frequency.value = f * (0.96 + Math.random() * 0.08);
      const g = ctx.createGain(); g.gain.value = Math.sqrt(q) / (1 + i * 0.6);
      ex.connect(bp).connect(g).connect(sum);
    });
    sum.connect(out);
    src.start(t, Math.random() * 3); src.stop(t + ring + 0.25);
    if (thud) this.#nz(out, t, { buf: this.brown, dur: 0.09 + ring, type: 'lowpass', f0: thudF, f1: thudF * 0.6, peak: thud, attack: 0.001 });
    if (click) this.#nz(out, t, { dur: 0.006, type: 'highpass', f0: 2800, peak: peak * click, attack: 0.0003 });
  }
  // Brass: the cartridge case, lighter and livelier than the steel, but still a short, noisy ring.
  #brass(out, t, peak, ring = 0.06) {
    this.#clank(out, t, { freqs: [1050, 2150, 3050], q: 14, peak, ring, thud: peak * 0.6, thudF: 400, click: 0.5 });
  }
  // A shock wave: the sharp N-shaped pressure pulse of a blast or a passing shell, the "crack".
  #crack(out, t, peak, width = 0.003) {
    const ctx = this.ctx, sr = ctx.sampleRate, n = Math.max(8, Math.floor(width * sr));
    const b = ctx.createBuffer(1, n + 64, sr), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = 1 - 2 * (i / n);
    const src = ctx.createBufferSource(); src.buffer = b;
    const g = ctx.createGain(); g.gain.value = peak;
    src.connect(g).connect(out);
    src.start(t);
  }
  // A held noise: a scrape, a slide or a grind, kept up for dur with an uneven level (it wavers about rate
  // times a second, by up to jitter of the level) through a filter swept from f0 to f1.
  #bed(out, t, { buf = this.white, dur = 0.5, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, peak = 0.1, attack = 0.03, release = 0.08, rate = 20, jitter = 0.5 }) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const D = Math.max(dur, attack + release + 0.01), end = t + D - release;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + D);
    const g = ctx.createGain(), p = g.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + attack);
    for (let x = t + attack + 1 / rate; x < end; x += (0.6 + Math.random() * 0.8) / rate) p.linearRampToValueAtTime(peak * (1 - jitter * Math.random()), x);
    p.linearRampToValueAtTime(peak * (1 - jitter * 0.5), end);
    p.linearRampToValueAtTime(0, t + D);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * (buf.duration - 0.1)); src.stop(t + D + 0.05);
  }
  // Friction under load: two surfaces sticking and slipping, each slip a tiny knock that rings the parts
  // for a moment. A train of slips at an uneven rate (rate0 slips a second, going to rate1), each a
  // decaying ring at the given resonances (bent by the factor bend by the end); the creak of a hinge, the
  // groan of a heavy cradle turning on its bearings. Written straight into a buffer, since every slip is
  // a little different.
  #creak(out, t, { dur = 0.8, rate0 = 30, rate1 = rate0, freqs = [300, 700], decay = 0.012, peak = 0.05, attack = 0.1, release = 0.1, wobble = 0.4, bend = 1 }) {
    const ctx = this.ctx, sr = ctx.sampleRate, tail = decay * 6;
    const n = Math.floor(sr * (dur + tail)), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const norm = freqs.reduce((a, _, k) => a + 1 / (1 + k * 0.7), 0), ring = Math.floor(tail * sr), dk = Math.exp(-1 / (decay * sr));
    let x = Math.random() * 0.5 / rate0;
    while (x < dur) {
      const u = x / dur, env = Math.max(0, Math.min(1, x / Math.max(attack, 1e-3), (dur - x) / Math.max(release, 1e-3)));
      const a = env * (1 - wobble * Math.random()) / norm, i0 = Math.floor(x * sr), len = Math.min(n - i0, ring);
      freqs.forEach((f, k) => {
        const w = 2 * Math.PI * f * (1 + (bend - 1) * u) * (0.98 + Math.random() * 0.04) / sr, ph = Math.random() * 6.28;
        let amp = a / (1 + k * 0.7);
        for (let i = 0; i < len; i++, amp *= dk) d[i0 + i] += amp * Math.sin(ph + w * i);
      });
      x += (0.55 + Math.random() * 0.9) / Math.max(1, rate0 + (rate1 - rate0) * u);
    }
    const src = ctx.createBufferSource(); src.buffer = b;
    const g = ctx.createGain(); g.gain.value = peak;
    src.connect(g).connect(out);
    src.start(t);
  }

  // ---------------- the guns ----------------
  // The report, built from what sets one gun's sound apart from another's (sound design on those
  // principles, not a recording):
  //   · the shell's own crack: a shock wave only if it leaves faster than sound (343 m/s at 20°C): the 18-pr
  //     (492 m/s) and above all the 60-pr (634 m/s) crack sharply; the 6-in howitzer only faintly, at its full
  //     charge (378 m/s); the 4.5-in howitzer never (its full charge is subsonic). Stronger the faster, and
  //     longer for a bigger shell
  //   · the muzzle blast: its loudness grows with the charge, and its length with the cube root of the
  //     charge, so that a bigger gun's report is lower and longer (S, the "size" below); a howitzer on a low
  //     charge gives a softer thud
  //   · a heavy gun's report rolls on afterwards, longer the bigger it is
  //   · close by, the gun itself: recoiling, the buffer taking it up, running out (each its own: see below)
  // o.mv: the round's muzzle velocity (m/s); o.full: the full charge's (so a lower charge is a smaller blast)
  gun(pos, type = 'qf18', o = {}) {
    if (this.#far(pos, (p) => this.gun(p, type, o))) return;
    // the full charge (lb of cordite) and muzzle velocity of each: the 6-in's 4 lb 11¾ oz (1919 handbook) and
    // the 60-pr's 9 lb 7 oz (1909 handbook); the 18-pr's and the 4.5-in's are not in the notes (ASSUMED about
    // 1¾ and 2 lb). A lower charge is taken as smaller in proportion to the square of its velocity.
    const G = { qf18: { lb: 1.7, mv: 492 }, how45: { lb: 2.0, mv: 305 }, how6: { lb: 4.73, mv: 378 }, gun60: { lb: 9.44, mv: 634 }, bange155: { lb: 10.1, mv: 561 }, rim155: { lb: 2.4, mv: 291 } }[type] || { lb: 1.7, mv: 492 };
    const mv = o.mv || G.mv, full = o.full || G.mv;
    const m = G.lb / 1.7 * Math.min(1, (mv / full) ** 2), S = Math.cbrt(m), mach = mv / this.c;
    const heavy = S > 1.25;
    // (a heavy gun's report goes in past the compressor: see the set-up)
    const v = this.#place(pos, { ref: 5 * Math.pow(m, 0.5), wet: 0.5 + 0.12 * S, bus: heavy ? this.punch : null, loud: true });
    if (!v) return;
    const { input: out, t, d } = v, s = (x) => t + this.#s(x);
    // the shell's crack, a hair before the blast (it travels ahead with the shell): stronger the faster, and
    // longer for a bigger shell
    if (mach > 1.02) this.#crack(out, t, 1.1 + 3.2 * Math.min(1, mach - 1) * Math.sqrt(S), 0.0011 + 0.002 * (mach - 1) * S);
    // the blast's own shock
    this.#crack(out, t + 0.0008, 1.1 + 0.6 * S, 0.0018 * S);
    if (!heavy) {
      // a field gun: a sharp bark, a short boom
      const how = type === 'how45';
      this.#nz(out, t, { dur: how ? 0.18 : 0.14, type: 'highpass', f0: how ? 700 : 1300, f1: 300, peak: how ? 0.6 : 1.0, attack: 0.0007 });     // the bark (the 18-pr's sharper)
      this.#nz(out, t, { dur: how ? 0.28 : 0.2, type: 'bandpass', f0: how ? 320 : 520, f1: how ? 180 : 260, q: 0.9, peak: how ? 1.3 : 1.0, attack: 0.002 });   // body (the howitzer's a duller whump)
      this.#nz(out, t, { buf: this.brown, dur: how ? 1.3 : 0.95, type: 'lowpass', f0: how ? 1100 : 1600, f1: 70, peak: 1.15, attack: 0.002 });
      this.#tone(out, t, { f0: how ? 80 : 92, f1: 34, dur: how ? 0.8 : 0.6, peak: 1.0 });
    } else {
      // a heavy gun: a deep thump driven hard enough to give harmonics a small speaker can play, a long boom,
      // and the report rolling back off the country round about for several seconds
      const ctx = this.ctx, src = ctx.createBufferSource(); src.buffer = this.brown;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170 / S; lp.Q.value = 1.2;
      const drive = ctx.createGain(); this.#env(drive.gain, t, 0.004, 9, 0.28 + 0.12 * S);
      const sh = ctx.createWaveShaper(); sh.curve = this.sat;
      const post = ctx.createBiquadFilter(); post.type = 'lowpass'; post.frequency.value = 900;
      const lvl = ctx.createGain(); lvl.gain.value = 0.55 + 0.25 * S;
      src.connect(lp).connect(drive).connect(sh).connect(post).connect(lvl).connect(out);
      src.start(t, Math.random() * 2); src.stop(t + 1.2);
      this.#nz(out, t, { dur: 0.22, type: 'highpass', f0: 900, f1: 220, peak: 0.6 + 0.4 * S, attack: 0.0006 });
      this.#nz(out, t, { dur: 0.45 + 0.1 * S, type: 'bandpass', f0: 260 / Math.sqrt(S), f1: 110, q: 0.8, peak: 1.3 + 0.4 * S, attack: 0.003 });   // the chest of it
      this.#nz(out, t, { buf: this.brown, dur: 1.4 + 0.9 * S, type: 'lowpass', f0: 1300 / S, f1: 50, peak: 1.4 + 0.5 * S, attack: 0.003 });
      this.#tone(out, t, { f0: 70 / S, f1: 26, dur: 0.9 + 0.5 * S, peak: 1.2 + 0.4 * S });
      // the echoes: off woods, hills and buildings, each later, lower and duller (a 60-pr's more of them)
      const n = type === 'gun60' || type === 'bange155' ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const at = 0.35 + i * (0.45 + Math.random() * 0.35), k = Math.pow(0.72, i);
        this.#nz(out, s(at), { buf: this.brown, dur: 0.6 + 0.25 * S + i * 0.15, type: 'lowpass', f0: 420 - i * 45, f1: 60, peak: (0.55 + 0.2 * S) * k, attack: 0.03 + i * 0.02 });
      }
    }
    // right beside a heavy gun the blast dulls your ears for a moment
    if (heavy && d < 40) {
      const f = this.dull.frequency, k = 1 - d / 40, now = this.ctx.currentTime;
      f.cancelScheduledValues(now); f.setValueAtTime(f.value, now);
      f.linearRampToValueAtTime(Math.max(500, 20000 * (1 - k) + (2400 - 900 * (S - 1.25)) * k), t + 0.03);
      f.exponentialRampToValueAtTime(20000, t + 0.8 + 2.2 * k);
      this.#tone(out, s(0.3), { f0: 3900, dur: 1.5 + 2 * k, peak: 0.015 * k, attack: 0.25 });   // a faint ringing
    }
    if (d >= 120) return;
    // close by, the gun's own movement, timed by its recoil (o.stop: the end of the stroke; o.home: back in
    // the firing position; src/util.js recoilCycle)
    const stop = o.stop ?? 0.2, home = o.home ?? 1.4, run = Math.max(0.3, home - stop - 0.1);
    if (type === 'bange155') {
      // no recoil mechanism: the whole piece rolls back on its wheel belts, the plates clattering, the trail
      // scraping, and brings up against the ramps
      this.#nz(out, s(0.02), { buf: this.brown, dur: stop + 0.1, type: 'bandpass', f0: 380, f1: 160, q: 1.2, peak: 0.3 });
      for (let i = 0; i < 4; i++) this.#clank(out, s(0.05 + i * stop / 4), { freqs: [140, 300, 610], q: 5, peak: 0.16, ring: 0.03, thud: 0.3, thudF: 120 });
      this.#clank(out, s(stop), { freqs: [70, 150, 300], q: 3, peak: 0.34, ring: 0.05, thud: 0.9, thudF: 90 });
    } else if (type === 'gun60') {
      this.#nz(out, s(0.015), { dur: stop + 0.05, type: 'bandpass', f0: 900, f1: 500, q: 1.1, peak: 0.18 });             // back along the cradle
      this.#clank(out, s(stop), { freqs: [95, 200, 410], q: 4, peak: 0.32, ring: 0.07, thud: 0.6, thudF: 140 });         // the buffer takes it up
      this.#nz(out, s(stop + 0.05), { buf: this.brown, dur: run, type: 'bandpass', f0: 420, f1: 260, q: 1.6, peak: 0.08 });   // the springs
      this.#clank(out, s(0.25), { freqs: [60, 130, 260], q: 3, peak: 0.3, ring: 0.05, thud: 0.8, thudF: 110 });          // the carriage settling on its wheels and spade
      this.#clank(out, s(home), { freqs: [130, 280, 560], q: 5, peak: 0.3, ring: 0.05, thud: 0.5, thudF: 170 });         // run out
    } else if (type === 'how6' || type === 'rim155') {
      this.#nz(out, s(0.02), { dur: stop, type: 'bandpass', f0: 800, f1: 450, q: 1.1, peak: 0.18 });
      this.#clank(out, s(stop), { freqs: [80, 170, 350], q: 4, peak: 0.3, ring: 0.08, thud: 0.6, thudF: 120 });
      this.#clank(out, s(0.22), { freqs: [70, 150, 300], q: 3, peak: 0.3, ring: 0.05, thud: 0.85, thudF: 100 });          // the spade driven into the ground
      this.#clank(out, s(home), { freqs: [110, 240, 480], q: 5, peak: 0.3, ring: 0.06, thud: 0.5, thudF: 150 });         // back into the firing position
    } else {
      this.#nz(out, s(0.015), { dur: stop, type: 'bandpass', f0: 1100, f1: 600, q: 1.1, peak: 0.16 });                  // the slide back in its guides
      this.#clank(out, s(stop), { freqs: [110, 230, 460], q: 4, peak: 0.25, ring: 0.06, thud: 0.5, thudF: 160 });       // the buffer takes it up
      this.#nz(out, s(stop + 0.05), { buf: this.brown, dur: run, type: 'bandpass', f0: 500, f1: 300, q: 1.5, peak: 0.05 });   // springs / recuperator
      this.#clank(out, s(home), { freqs: [150, 320, 640], q: 5, peak: 0.28, ring: 0.05, thud: 0.45, thudF: 190 });      // back into battery
    }
  }

  // Breech: the 18-pr's single-motion breech (lever, the screw turning out, the carrier swinging round and
  // stopping), or the howitzer's sliding block (the lever swung, the block sliding across and stopping).
  breech(pos, open = true, type = 'qf18') {
    const v = this.#place(pos, { ref: 1.5, maxD: 90, wet: 0.12 });
    if (!v) return;
    const { input: o, t } = v, s = (x) => t + this.#s(x);
    if (type === 'how45') {
      this.#clank(o, t, { freqs: [700, 1500], q: 6, peak: 0.12, thud: 0.06, click: 0.4 });          // the lever swung
      this.#nz(o, s(0.08), { dur: this.#s(0.65), type: 'bandpass', f0: 1300, f1: 900, q: 1.4, peak: 0.07, attack: 0.05 });
      this.#clank(o, s(open ? 0.9 : 0.62), { freqs: [240, 470, 900], q: 6, peak: 0.3, ring: 0.04, thud: 0.4, thudF: 220 });   // the block stops
    } else if (open) {
      this.#clank(o, t, { freqs: [900, 1900], q: 6, peak: 0.12, thud: 0.05, click: 0.5 });           // lever unlatches
      this.#nz(o, s(0.05), { dur: this.#s(0.2), type: 'bandpass', f0: 1900, f1: 1500, q: 2, peak: 0.09, attack: 0.02 });   // the screw turns out
      this.#nz(o, s(0.3), { dur: this.#s(0.4), type: 'bandpass', f0: 700, q: 1, peak: 0.04, attack: 0.05 });               // carrier swings
      this.#clank(o, s(0.82), { freqs: [280, 560, 1050], q: 6, peak: 0.28, ring: 0.035, thud: 0.35, thudF: 230 });   // stops against the ring
    } else {
      this.#nz(o, t, { dur: this.#s(0.4), type: 'bandpass', f0: 700, q: 1, peak: 0.04, attack: 0.05 });
      this.#clank(o, s(0.48), { freqs: [260, 520, 980], q: 6, peak: 0.3, ring: 0.03, thud: 0.4, thudF: 220 });       // block enters the ring
      this.#nz(o, s(0.52), { dur: this.#s(0.12), type: 'bandpass', f0: 2000, q: 2.5, peak: 0.08 });   // the screw turns home
      this.#clank(o, s(0.66), { freqs: [600, 1300], q: 7, peak: 0.16, thud: 0.15, click: 0.4 });     // and locks
    }
  }
  // the round slid in and rammed home: a scrape of brass on steel and the thunk of the band seating
  ram(pos, type = 'qf18') {
    const v = this.#place(pos, { ref: 1.5, maxD: 70, wet: 0.12 });
    if (!v) return;
    const { input: o, t } = v;
    this.#nz(o, t, { dur: 0.07, type: 'bandpass', f0: 1600, f1: 900, q: 1.5, peak: 0.06 });          // sliding in
    this.#clank(o, t, { freqs: type === 'how45' ? [170, 340, 700] : [200, 410, 820], q: 4.5, peak: 0.26, ring: 0.03, thud: 0.55, thudF: 200 });   // seated
    if (type !== 'how45') this.#brass(o, t + 0.003, 0.05, 0.04);                                      // the case's rim against the breech
  }
  // the empty case thrown out by the extractor
  caseOut(pos) {
    const v = this.#place(pos, { ref: 1.5, maxD: 60, wet: 0.1 });
    if (!v) return;
    this.#clank(v.input, v.t, { freqs: [1200, 2400], q: 6, peak: 0.08, thud: 0.04, click: 0.6 });     // the extractor kicks
    this.#brass(v.input, v.t + 0.008, 0.09, 0.09);
  }
  // a spent case landing in the grass: brass, but damped by the turf
  clink(pos, strength = 0.5) {
    const v = this.#place(pos, { ref: 1.5, maxD: 50, wet: 0.08 });
    if (!v) return;
    // turf deadens it: mostly a thud, with a little of the brass
    this.#brass(v.input, v.t, 0.06 * strength, 0.02);
    this.#nz(v.input, v.t, { buf: this.brown, dur: 0.06, type: 'lowpass', f0: 350, peak: 0.18 * strength });
  }
  // the laying gear's pawl, or the fuze key
  ratchet(pos) {
    const v = this.#place(pos, { ref: 1.2, maxD: 30, wet: 0.05 });
    if (!v) return;
    this.#nz(v.input, v.t, { dur: 0.018, type: 'bandpass', f0: 3600, q: 4, peak: 0.12, attack: 0.0005 });
    this.#clank(v.input, v.t, { freqs: [2200, 3900], q: 5, peak: 0.03, thud: 0, click: 0.3 });
  }

  // ---------------- the 6-in howitzer's drill ----------------
  // The loading drill of the BL 6-inch 26-cwt howitzer: a 100 lb shell lifted off the planks and laid on
  // the steel loading tray, the tray set on the cradle, the shell pushed in and rammed home with the
  // rammer, the silk cordite charge put in behind it, the breech closed and the tube put in. Everything
  // here is heavy (the gun is over three and a half tons, the cradle and barrel alone a ton and a quarter),
  // so the parts thud and groan more than they ring. Only heard near the gun.
  // kind: one of the keys of HEAVY (above). pos: where it happens. opts: { gain: a level to scale it by
  // (1), dur: seconds for the slow part of 'push', 'breechOpen', 'breechClose', 'qlDown' and 'qlUp' }.
  // Each sound starts when it is called; the comment on each says when its main event falls. No two are
  // quite the same: the pitches, levels and timings vary a little each time.
  heavy(kind, pos, opts = {}) {
    const H = HEAVY[kind];
    if (!H || !pos) return;
    const v = this.#place(pos, { ref: H.ref, maxD: H.maxD, wet: H.wet });
    if (!v) return;
    const ctx = this.ctx, t = v.t;
    const o = ctx.createGain();
    o.gain.value = H.g * Math.max(0, opts.gain ?? 1);
    o.connect(v.input);
    const S = (x) => this.#s(x), s = (x) => t + this.#s(x);
    const j = (x, k = 0.08) => x * (1 + (Math.random() * 2 - 1) * k);     // a little variation
    const R = (r) => r * Math.max(0.05, this.timeScale);                   // a creak's rate, slowed with the sound
    // a struck steel part's own ring: a few inharmonic tones, faint, fading over a fraction of a second
    const ringOut = (at, parts) => { for (const [f, p, d] of parts) this.#tone(o, at, { f0: j(f, 0.04), dur: d, peak: j(p, 0.2), attack: 0.0015 }); };
    switch (kind) {
      case 'shellLift': {
        // A 100 lb shell lifted off the planks where the ammunition is laid out: a gritty scuff as hands get
        // under it and it rocks on the wood, then the dull knock of the plank springing back against its
        // bearer as the weight comes off it. Now and then it touches its neighbour: a dull clink of steel.
        // The knock falls at about 0.2 s.
        this.#bed(o, t, { buf: this.brown, dur: S(j(0.22)), type: 'bandpass', f0: j(650), f1: 420, q: 0.9, peak: j(0.5), attack: S(0.04), release: S(0.08), rate: 25, jitter: 0.6 });
        this.#bed(o, t, { dur: S(j(0.18)), type: 'bandpass', f0: j(2300), f1: 1500, q: 0.8, peak: j(0.025), attack: S(0.03), release: S(0.06), rate: 40, jitter: 0.8 });
        const k = s(j(0.2, 0.15));
        this.#clank(o, k, { freqs: [j(115), j(265), j(590)], q: 3, peak: j(0.5), ring: 0.012, thud: j(0.5), thudF: j(170), click: 0.05 });
        this.#tone(o, k, { f0: j(92), f1: 68, dur: 0.12, peak: j(0.05) });
        if (Math.random() < 0.45) this.#clank(o, s(j(0.09, 0.4)), { freqs: [j(520), j(1250), j(2400)], q: 9, peak: j(0.12), ring: 0.05, thud: 0.03, thudF: 300, click: 0.15 });
        break;
      }
      case 'shellTray': {
        // The shell laid across the steel loading tray: the heavy, dull thud of its weight on the pressed steel
        // (the tray booms a little under it), a short roll across the tray, and a clank as it drops into the
        // trough and settles, rocking once. The thud falls at once; it settles at about 0.4 s.
        this.#clank(o, t, { freqs: [j(140), j(310), j(690), j(1350)], q: 5, peak: j(0.7), ring: 0.05, thud: j(0.9), thudF: j(150), click: 0.08 });
        this.#tone(o, t, { f0: j(82), f1: 58, dur: 0.22, peak: j(0.09) });
        ringOut(t, [[430, 0.012, 0.35], [1180, 0.008, 0.25], [2050, 0.004, 0.18]]);
        const end = j(0.34, 0.15);
        for (let x = 0.06; x < end; x += 0.014 + Math.random() * 0.016) {   // rolling over the tray's pressed ribs
          this.#nz(o, s(x), { buf: this.brown, dur: 0.02 + Math.random() * 0.02, type: 'bandpass', f0: 250 + Math.random() * 350, q: 1.5, peak: 0.25 + Math.random() * 0.25, attack: 0.002 });
        }
        this.#bed(o, s(0.05), { buf: this.brown, dur: S(end - 0.03), type: 'lowpass', f0: 260, f1: 180, peak: j(0.5), attack: S(0.03), release: S(0.05), rate: 25, jitter: 0.5 });
        this.#bed(o, s(0.05), { dur: S(end - 0.03), type: 'bandpass', f0: j(1500), f1: 1200, q: 3, peak: j(0.012), attack: S(0.03), release: S(0.05), rate: 30, jitter: 0.6 });
        this.#clank(o, s(end + 0.02), { freqs: [j(170), j(380), j(820), j(1600)], q: 6, peak: j(0.6), ring: 0.04, thud: j(0.7), thudF: 160, click: 0.15 });
        this.#clank(o, s(end + j(0.1, 0.2)), { freqs: [j(190), j(420), j(900)], q: 5, peak: j(0.15), ring: 0.02, thud: 0.18, thudF: 170, click: 0.05 });
        break;
      }
      case 'trayOnCradle': {
        // The loaded tray, more than a hundredweight of shell and steel, set down on the cradle's slides: one
        // end lands and then the other, a heavy metal-on-metal clank, the tray and slides ringing after it, and
        // a short scrape as it is pushed up against its stops. The first clank falls at once.
        const g2 = j(0.055, 0.3);
        this.#clank(o, t, { freqs: [j(150), j(360), j(790), j(1650)], q: 8, peak: j(0.6), ring: 0.09, thud: j(0.8), thudF: 140, click: 0.25 });
        this.#tone(o, t, { f0: j(75), f1: 55, dur: 0.25, peak: j(0.08) });
        this.#clank(o, s(g2), { freqs: [j(170), j(410), j(880), j(1900)], q: 8, peak: j(0.5), ring: 0.08, thud: j(0.6), thudF: 150, click: 0.25 });
        ringOut(s(g2), [[620, 0.012, 0.4], [1270, 0.014, 0.5], [2230, 0.008, 0.35], [3410, 0.004, 0.25]]);
        const sc = g2 + j(0.14, 0.2);
        this.#bed(o, s(sc), { dur: S(j(0.16)), type: 'bandpass', f0: j(2600), f1: 2000, q: 2.5, peak: j(0.03), attack: S(0.02), release: S(0.05), rate: 35, jitter: 0.7 });
        this.#bed(o, s(sc), { buf: this.brown, dur: S(0.16), type: 'lowpass', f0: 300, peak: j(0.2), attack: S(0.02), release: S(0.05), rate: 20, jitter: 0.5 });
        this.#clank(o, s(sc + 0.17), { freqs: [j(260), j(600), j(1300)], q: 7, peak: j(0.2), ring: 0.03, thud: 0.25, thudF: 180, click: 0.2 });
        break;
      }
      case 'trayBack': {
        // The empty tray put back on the trail's steel top plate: a lighter clank, the pressed steel ringing
        // more than it thuds, and sometimes a bounce. At once.
        this.#clank(o, t, { freqs: [j(260), j(640), j(1420), j(2700)], q: 9, peak: j(0.45), ring: 0.06, thud: j(0.3), thudF: 200, click: 0.3 });
        ringOut(t, [[980, 0.01, 0.35], [2050, 0.006, 0.25], [3300, 0.003, 0.2]]);
        if (Math.random() < 0.5) this.#clank(o, s(j(0.065, 0.25)), { freqs: [j(300), j(700), j(1500)], q: 8, peak: j(0.15), ring: 0.03, thud: 0.1, thudF: 220, click: 0.2 });
        break;
      }
      case 'push': {
        // The shell slid by hand along the tray and into the chamber: a long scrape of steel and copper on
        // steel, uneven with the men's pushes, the hundredweight rumbling as it goes, its tone growing hollow
        // as the shell enters the bore, and a soft, dull stop as the driving band meets the start of the
        // rifling. The slide lasts dur (1.2 s); the stop falls just after it.
        const D = opts.dur ?? j(1.2, 0.1), Ds = S(D);
        this.#bed(o, t, { dur: Ds, type: 'bandpass', f0: j(3200), f1: 2100, q: 2.2, peak: j(0.05), attack: S(0.08), release: S(0.15), rate: 30, jitter: 0.75 });
        this.#creak(o, t, { dur: Ds, rate0: R(j(90)), rate1: R(55), freqs: [j(1650), j(2900)], decay: 0.004, peak: j(0.03), attack: S(0.1), release: S(0.15), wobble: 0.7, bend: 0.94 });
        this.#bed(o, t, { buf: this.brown, dur: Ds, type: 'lowpass', f0: 320, f1: 200, q: 0.8, peak: j(0.45), attack: S(0.1), release: S(0.12), rate: 12, jitter: 0.6 });
        this.#bed(o, t, { dur: Ds, type: 'bandpass', f0: j(700), f1: 520, q: 1.4, peak: j(0.03), attack: S(0.1), release: S(0.12), rate: 14, jitter: 0.5 });
        this.#bed(o, s(D * 0.45), { dur: S(D * 0.55), type: 'bandpass', f0: j(480), f1: j(380), q: 7, peak: j(0.05), attack: S(D * 0.3), release: S(0.1), rate: 15, jitter: 0.4 });   // inside the bore
        const e = s(D + 0.02);
        this.#clank(o, e, { freqs: [j(150), j(330), j(700)], q: 3.5, peak: j(0.35), ring: 0.02, thud: j(0.5), thudF: 130, click: 0.04 });
        this.#tone(o, e, { f0: j(70), f1: 55, dur: 0.15, peak: j(0.05) });
        break;
      }
      case 'ram': {
        // Ramming home: two men drive the rammer, its elm head thumps into the shell's base, and the copper
        // driving band is forced into the rifling, which the drill book says "should be distinctly heard":
        // a sharp, ringing metallic clunk with the weight of the shell and the gun behind it (a low body
        // resonance from the barrel and cradle taking the blow), and then the barrel rings down for a moment
        // and the staff judders in the men's hands. The blow falls at once.
        this.#clank(o, t, { freqs: [j(190), j(460), j(980)], q: 2.5, peak: j(0.6), ring: 0.008, thud: j(1.0), thudF: j(230), click: 0.06 });   // the elm head
        this.#nz(o, t, { buf: this.brown, dur: 0.06, type: 'bandpass', f0: j(600), q: 1.2, peak: j(0.5) });
        const b = t + this.#s(j(0.012, 0.3));
        this.#clank(o, b, { freqs: [j(230), j(510), j(1130), j(2350)], q: 10, peak: j(1.0), ring: 0.07, thud: j(1.2), thudF: j(120), click: 0.6 });   // the band biting
        this.#crack(o, b, j(0.12, 0.2), 0.0008);
        this.#tone(o, b, { f0: j(66), f1: 52, dur: 0.45, peak: j(0.14), attack: 0.002 });
        this.#tone(o, b, { f0: j(131), f1: 118, dur: 0.25, peak: j(0.06), attack: 0.002 });
        // the barrel's own tones, two of them beating slowly
        const f1 = j(347, 0.03), f2 = j(921, 0.03);
        ringOut(b, [[f1, 0.02, 0.9], [f1 + 1.3, 0.012, 0.9], [f2, 0.016, 0.7], [f2 + 2.1, 0.01, 0.6], [1693, 0.012, 0.55], [2612, 0.007, 0.4], [3790, 0.004, 0.3]]);
        this.#nz(o, b + this.#s(0.01), { buf: this.brown, dur: 0.12, type: 'bandpass', f0: j(260), q: 2, peak: j(0.15) });   // the staff
        break;
      }
      case 'cartIn': {
        // The silk cordite cartridge pushed in behind the shell: a soft, muffled slide of cloth on steel, the
        // cordite sticks shifting faintly in the bag, and a cushioned thump as it comes up against the shell's
        // base, with no ring at all. The thump falls at about 0.35 s.
        const D = j(0.32, 0.15);
        this.#bed(o, t, { dur: S(D), type: 'bandpass', f0: j(1800), f1: 900, q: 0.7, peak: j(0.03), attack: S(0.06), release: S(0.08), rate: 18, jitter: 0.6 });
        this.#bed(o, t, { buf: this.brown, dur: S(D), type: 'lowpass', f0: 420, f1: 260, peak: j(0.25), attack: S(0.06), release: S(0.08), rate: 10, jitter: 0.5 });
        for (let i = 0; i < 5; i++) this.#nz(o, s(Math.random() * D), { dur: 0.006, type: 'bandpass', f0: 2500 + Math.random() * 2000, q: 3, peak: 0.02 + Math.random() * 0.02, attack: 0.001 });
        this.#nz(o, s(D + 0.02), { buf: this.brown, dur: 0.11, type: 'lowpass', f0: j(260), f1: 140, peak: j(0.6), attack: 0.006 });
        this.#tone(o, s(D + 0.02), { f0: j(90), f1: 70, dur: 0.09, peak: j(0.03), attack: 0.006 });
        break;
      }
      case 'breechOpen': {
        // Opening the breech: the lever pulled (its latch clicks free), the interrupted screw turned to unlock
        // (a heavy grinding clunk as its threads come clear of the breech ring's), then the screw and carrier
        // swung out on the hinge (bronze on steel: a creak and a low whirr), stopping against the stop with a
        // clank and a small rebound. The swing lasts dur (0.8 s); the stop falls at about 1.2 s.
        const Dw = opts.dur ?? j(0.8, 0.1);
        this.#clank(o, t, { freqs: [j(1300), j(2600), j(4100)], q: 8, peak: j(0.16), ring: 0.01, thud: 0.04, thudF: 400, click: 0.7 });   // latch
        this.#clank(o, s(j(0.04)), { freqs: [j(700), j(1500)], q: 6, peak: j(0.12), ring: 0.01, thud: 0.06, thudF: 300, click: 0.3 });  // lever on its pivot
        const u0 = j(0.12), u1 = u0 + j(0.2);
        this.#bed(o, s(u0), { dur: S(u1 - u0), type: 'bandpass', f0: j(1100), f1: 750, q: 2, peak: j(0.06), attack: S(0.03), release: S(0.03), rate: 45, jitter: 0.7 });
        this.#bed(o, s(u0), { buf: this.brown, dur: S(u1 - u0), type: 'lowpass', f0: 300, peak: j(0.4), attack: S(0.03), release: S(0.03), rate: 30, jitter: 0.6 });
        this.#creak(o, s(u0), { dur: S(u1 - u0), rate0: R(j(60)), rate1: R(40), freqs: [j(620), j(1450)], decay: 0.006, peak: j(0.06), attack: S(0.03), release: S(0.03) });
        this.#clank(o, s(u1), { freqs: [j(160), j(390), j(840), j(1700)], q: 6, peak: j(0.65), ring: 0.05, thud: j(0.75), thudF: 140, click: 0.2 });   // the screw comes free
        this.#tone(o, s(u1), { f0: j(80), f1: 60, dur: 0.18, peak: j(0.06) });
        const w0 = u1 + 0.06;
        this.#creak(o, s(w0), { dur: S(Dw), rate0: R(j(22)), rate1: R(j(38)), freqs: [j(380), j(910), j(1730)], decay: 0.01, peak: j(0.05), attack: S(0.15), release: S(0.2), bend: 1.06 });
        this.#bed(o, s(w0), { dur: S(Dw), type: 'bandpass', f0: j(600), f1: j(820), q: 1.3, peak: j(0.03), attack: S(Dw * 0.4), release: S(Dw * 0.3), rate: 12, jitter: 0.3 });   // whirr, quickening
        this.#bed(o, s(w0), { buf: this.brown, dur: S(Dw), type: 'lowpass', f0: 220, peak: j(0.25), attack: S(Dw * 0.3), release: S(Dw * 0.3), rate: 10, jitter: 0.4 });
        const e = s(w0 + Dw);
        this.#clank(o, e, { freqs: [j(140), j(330), j(760), j(1520)], q: 7, peak: j(0.8), ring: 0.07, thud: j(0.9), thudF: 130, click: 0.25 });   // against the stop
        this.#tone(o, e, { f0: j(72), f1: 55, dur: 0.3, peak: j(0.08) });
        ringOut(e, [[540, 0.008, 0.3], [1390, 0.006, 0.25]]);
        this.#clank(o, e + this.#s(j(0.075, 0.2)), { freqs: [j(170), j(380), j(800)], q: 5, peak: j(0.18), ring: 0.02, thud: 0.2, thudF: 160, click: 0.08 });
        break;
      }
      case 'breechClose': {
        // Closing it: the carrier swung in (the same bronze-on-steel whirr, slowing as it arrives), the screw
        // entering the breech ring with a heavy clunk, turned to lock with a grinding clunk heavier than the
        // opening's, and the lever's catch snapping home. The swing lasts dur (0.6 s); locked at about 0.95 s.
        const Dw = opts.dur ?? j(0.6, 0.1);
        this.#creak(o, t, { dur: S(Dw), rate0: R(j(36)), rate1: R(j(20)), freqs: [j(380), j(910), j(1730)], decay: 0.01, peak: j(0.05), attack: S(0.1), release: S(0.12), bend: 0.95 });
        this.#bed(o, t, { dur: S(Dw), type: 'bandpass', f0: j(820), f1: j(560), q: 1.3, peak: j(0.03), attack: S(0.08), release: S(Dw * 0.4), rate: 12, jitter: 0.3 });
        this.#bed(o, t, { buf: this.brown, dur: S(Dw), type: 'lowpass', f0: 220, peak: j(0.25), attack: S(0.1), release: S(0.15), rate: 10, jitter: 0.4 });
        this.#clank(o, s(Dw), { freqs: [j(150), j(360), j(780), j(1580)], q: 6, peak: j(0.7), ring: 0.05, thud: j(0.8), thudF: 140, click: 0.2 });   // the screw enters
        this.#tone(o, s(Dw), { f0: j(70), f1: 55, dur: 0.22, peak: j(0.07) });
        const g0 = Dw + j(0.06), g1 = g0 + j(0.2);
        this.#bed(o, s(g0), { dur: S(g1 - g0), type: 'bandpass', f0: j(950), f1: 700, q: 2, peak: j(0.06), attack: S(0.03), release: S(0.03), rate: 45, jitter: 0.7 });
        this.#bed(o, s(g0), { buf: this.brown, dur: S(g1 - g0), type: 'lowpass', f0: 280, peak: j(0.45), attack: S(0.03), release: S(0.03), rate: 30, jitter: 0.6 });
        this.#creak(o, s(g0), { dur: S(g1 - g0), rate0: R(j(55)), rate1: R(35), freqs: [j(560), j(1300)], decay: 0.006, peak: j(0.06), attack: S(0.03), release: S(0.03) });
        this.#clank(o, s(g1), { freqs: [j(130), j(300), j(680), j(1400)], q: 6, peak: j(0.85), ring: 0.06, thud: j(1.0), thudF: 125, click: 0.25 });   // locked
        this.#tone(o, s(g1), { f0: j(62), f1: 48, dur: 0.3, peak: j(0.09) });
        ringOut(s(g1), [[500, 0.008, 0.3], [1310, 0.006, 0.25]]);
        this.#clank(o, s(g1 + j(0.09, 0.2)), { freqs: [j(1500), j(2900), j(4300)], q: 9, peak: j(0.25), ring: 0.012, thud: 0.08, thudF: 400, click: 0.8 });   // the catch
        break;
      }
      case 'qlDown':
      case 'qlUp': {
        // The quick-loading gear: the plunger pulled from its recess (a sharp clack), the cradle and barrel, a
        // ton and a quarter, swung a few degrees on the trunnions' roller bearings (a low creak and groan, the
        // rumble of the rollers, a higher creak of steel on bronze), the cradle settling, and the plunger
        // snapping into its other recess. qlDown brings the gun to the loading position, its weight helping
        // (the groan sinks and it lands a little harder); qlUp takes it back to the elevation laid, against
        // its weight (slower, rising). The movement lasts dur (1.3 s); the plunger snaps in at about 1.5 s.
        const down = kind === 'qlDown', Dm = opts.dur ?? j(1.3, 0.1);
        this.#clank(o, t, { freqs: [j(1100), j(2300), j(3600)], q: 8, peak: j(0.25), ring: 0.012, thud: 0.1, thudF: 350, click: 0.8 });
        this.#clank(o, s(0.015), { freqs: [j(520), j(1150)], q: 6, peak: j(0.12), ring: 0.01, thud: 0.12, thudF: 300, click: 0.2 });
        const m0 = j(0.1);
        this.#creak(o, s(m0), { dur: S(Dm), rate0: R(down ? j(30) : j(18)), rate1: R(down ? j(16) : j(26)), freqs: [j(95), j(210), j(470)], decay: 0.03, peak: j(0.12), attack: S(0.25), release: S(0.3), bend: down ? 0.92 : 1.08, wobble: 0.5 });
        this.#bed(o, s(m0), { buf: this.brown, dur: S(Dm), type: 'lowpass', f0: down ? 180 : 140, f1: down ? 130 : 190, peak: j(0.45), attack: S(0.3), release: S(0.25), rate: 18, jitter: 0.55 });
        this.#creak(o, s(m0 + 0.1), { dur: S(Dm * 0.7), rate0: R(j(45)), rate1: R(j(35)), freqs: [j(720), j(1580)], decay: 0.006, peak: j(0.03), attack: S(0.15), release: S(0.2), wobble: 0.6 });
        const e = m0 + Dm;
        this.#clank(o, s(e), { freqs: [j(120), j(280), j(600)], q: 4, peak: j(down ? 0.5 : 0.35), ring: 0.04, thud: j(down ? 0.7 : 0.5), thudF: 120, click: 0.08 });
        this.#tone(o, s(e), { f0: j(64), f1: 50, dur: 0.25, peak: j(down ? 0.07 : 0.05) });
        this.#clank(o, s(e + j(0.08)), { freqs: [j(1250), j(2500), j(3900)], q: 8, peak: j(0.3), ring: 0.015, thud: 0.12, thudF: 400, click: 0.9 });   // the plunger snaps in
        break;
      }
      case 'lock': {
        // The tube and the lock: the brass percussion tube slipped into the vent (a small, sharp snick), and
        // the lock's slide closed over it, snicking home, with the faint click of its spring. Locked at about
        // 0.25 s.
        this.#nz(o, t, { dur: 0.03, type: 'bandpass', f0: j(3400), q: 2, peak: j(0.03), attack: 0.004 });
        this.#brass(o, s(j(0.03)), j(0.1), 0.02);
        this.#nz(o, s(j(0.19)), { dur: 0.04, type: 'bandpass', f0: j(2600), q: 2, peak: j(0.03), attack: 0.006 });
        this.#clank(o, s(j(0.25)), { freqs: [j(1900), j(3300), j(5200)], q: 9, peak: j(0.2), ring: 0.01, thud: 0.04, thudF: 500, click: 0.9 });
        this.#clank(o, s(j(0.29)), { freqs: [j(2600), j(4400)], q: 8, peak: j(0.08), ring: 0.006, thud: 0, click: 0.8 });
        break;
      }
      case 'spade': {
        // The spade and trail taking up the recoil: the trail driven back against the earth behind the spade
        // (a deep, earthy thud), the creak and groan of the trail's steel flexing, a knock from the spade's
        // fittings, and loose earth falling. Call it just after the report; the thud falls at once.
        this.#nz(o, t, { buf: this.brown, dur: j(0.5), type: 'lowpass', f0: j(160), f1: 45, peak: j(1.6), attack: 0.006 });
        this.#tone(o, t, { f0: j(44), f1: 26, dur: 0.5, peak: j(0.25), attack: 0.006 });
        this.#tone(o, t, { f0: j(88), f1: 60, dur: 0.18, peak: j(0.08), attack: 0.004 });
        this.#clank(o, s(j(0.015)), { freqs: [j(110), j(250), j(530)], q: 4, peak: j(0.5), ring: 0.05, thud: j(0.6), thudF: 110, click: 0.08 });
        this.#creak(o, s(0.03), { dur: S(j(0.45)), rate0: R(j(35)), rate1: R(j(14)), freqs: [j(180), j(420), j(950)], decay: 0.02, peak: j(0.1), attack: S(0.02), release: S(0.2), bend: 0.93, wobble: 0.5 });
        this.#bed(o, s(0.08), { buf: this.brown, dur: S(j(0.5)), type: 'bandpass', f0: 700, f1: 400, q: 0.8, peak: j(0.15), attack: S(0.05), release: S(0.3), rate: 20, jitter: 0.7 });
        const n = 10 + Math.floor(Math.random() * 7);
        for (let i = 0; i < n; i++) this.#nz(o, s(0.08 + Math.pow(Math.random(), 0.8) * 0.7), { buf: this.brown, dur: 0.02 + Math.random() * 0.05, type: 'lowpass', f0: 250 + Math.random() * 400, peak: 0.1 + Math.random() * 0.15 });
        break;
      }
    }
  }
  // Plays every kind of heavy() in turn, a pace from the listener, naming each in the console, so they can
  // be heard one after another: __qf.audio.heavyDemo() in the console, with the sound on. kinds: some of
  // them instead of all; gap: seconds of quiet between them. Returns the kinds it will play.
  heavyDemo(kinds = Object.keys(HEAVY), gap = 0.9) {
    if (!this.enabled) { console.warn('heavyDemo: turn the sound on first'); return []; }
    kinds = kinds.filter((k) => HEAVY[k]);
    let at = 0;
    for (const k of kinds) {
      setTimeout(() => {
        if (!this.enabled) return;
        const L = this.lis;
        console.log('heavy:', k);
        this.heavy(k, { x: L.x + 1.2, y: L.y - 0.6, z: L.z + 0.8 });
      }, at * 1000);
      at += this.#s(HEAVY[k].len) + gap;
    }
    return kinds;
  }

  // ---------------- the field telephone ----------------
  // The Field Telephone D Mk III called the other end with a buzzer, not a bell: a harsh, reedy buzz, sent
  // in short bursts by a key. Two bursts, heard from wherever the instrument is.
  phone(pos, bursts = 2) {
    const v = this.#place(pos, { ref: 2.5, maxD: 120, wet: 0.08 });
    if (!v) return;
    const ctx = this.ctx;
    for (let i = 0; i < bursts; i++) {
      const t = v.t + i * 0.42, dur = 0.26;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 480 + Math.random() * 30;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.9;
      // the reed's rattle: the buzz chopped at about 90 Hz
      const am = ctx.createOscillator(); am.type = 'square'; am.frequency.value = 88;
      const amg = ctx.createGain(); amg.gain.value = 0.5;
      const g = ctx.createGain(); g.gain.value = 0;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.01);
      g.gain.setValueAtTime(0.16, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.02);
      am.connect(amg).connect(g.gain);
      o.connect(bp).connect(g).connect(v.input);
      o.start(t); am.start(t); o.stop(t + dur + 0.05); am.stop(t + dur + 0.05);
    }
  }

  // ---------------- voices ----------------
  // Words of command spoken aloud, by the browser's own speech (a British voice where there is one). It
  // can't be placed in 3D, so it is only heard close by, and quieter with distance. A short order is
  // dropped if someone is already speaking; queue: true waits its turn (the fire mission's orders).
  // (lang: the language of these words, where it is not the nation's: the French drill's words at the 75)
  say(text, pos, { maxD = 45, ref = 6, queue = false, rate = 1.08, pitch = 1, lang = NATION.locale } = {}) {
    if (!this.enabled || !('speechSynthesis' in window)) return;
    const ss = window.speechSynthesis, L = this.lis;
    const d = pos ? Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z) : 0;
    if (d > maxD) return;
    if (!queue && (ss.speaking || ss.pending)) return;
    const words = String(text).replace(/<[^>]+>/g, '').replace(/H\.E\./g, 'H E').replace(/No\. ?(\d)/g, 'Number $1')
      .replace(/(\d+)°\s*(\d+)′/g, '$1 degrees $2 minutes').replace(/(\d+)°/g, '$1 degrees').replace(/(\d+)′/g, '$1 minutes')
      .replace(/[“”"]/g, '');
    const u = new SpeechSynthesisUtterance(words);
    this.voices = this.voices || {};
    if (this.voices[lang] === undefined) {
      const vs = ss.getVoices();
      this.voices[lang] = vs.find((x) => x.lang === lang && /Daniel|Arthur|George|Thomas|Male/i.test(x.name)) || vs.find((x) => x.lang === lang) || null;
      if (!vs.length) this.voices[lang] = undefined;   // (the list loads late in some browsers: look again next time)
    }
    if (this.voices[lang]) u.voice = this.voices[lang];
    u.lang = lang; u.rate = rate; u.pitch = pitch;
    u.volume = Math.max(0.12, Math.min(1, ref / Math.max(d, ref)));
    ss.speak(u);
  }
  hush() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }

  // ---------------- bursts ----------------
  // kind: 'he45' (the howitzer's 35 lb shell), 'he18', 'shrapnel' (in the air), 'graze' or 'gas'
  burst(pos, kind) {
    if (this.#far(pos, (p) => this.burst(p, kind))) return;
    const v = this.#place(pos, { ref: 8, wet: 0.65, loud: true });
    if (!v) return;
    const { input: o, t, d } = v;
    const P = {
      he6: { crack: 2.8, w: 0.006, boomF: 600, boomEnd: 35, boomDur: 3.0, boom: 2.3, sub: [34, 14, 2.0, 1.8] },
      he60: { crack: 2.6, w: 0.005, boomF: 680, boomEnd: 40, boomDur: 2.6, boom: 2.1, sub: [38, 16, 1.7, 1.6] },
      he45: { crack: 2.4, w: 0.0045, boomF: 750, boomEnd: 45, boomDur: 2.3, boom: 1.9, sub: [42, 18, 1.5, 1.4] },
      he18: { crack: 1.9, w: 0.0032, boomF: 1100, boomEnd: 60, boomDur: 1.6, boom: 1.4, sub: [52, 24, 1.0, 1.0] },
      shrapnel: { crack: 1.7, w: 0.0022, boomF: 2200, boomEnd: 160, boomDur: 0.8, boom: 0.8, sub: null },
      graze: { crack: 1.4, w: 0.0028, boomF: 1300, boomEnd: 90, boomDur: 1.1, boom: 0.9, sub: [60, 30, 0.6, 0.5] },
      gas: { crack: 0.45, w: 0.004, boomF: 500, boomEnd: 120, boomDur: 0.5, boom: 0.45, sub: null },
    }[kind] || {};
    this.#crack(o, t, P.crack, P.w);
    this.#nz(o, t, { buf: this.brown, dur: P.boomDur, type: 'lowpass', f0: P.boomF, f1: P.boomEnd, peak: P.boom, attack: 0.003 });
    this.#nz(o, t, { dur: 0.15, type: 'highpass', f0: 1200, f1: 500, peak: P.crack * 0.35, attack: 0.001 });
    if (P.sub) this.#tone(o, t, { f0: P.sub[0], f1: P.sub[1], dur: P.sub[2], peak: P.sub[3] });
    const s = (x) => t + this.#s(x);
    if (kind === 'gas') {
      // the gas shell's dull "plop": a hollow, low pop, then the liquid hissing out as it is thrown about
      this.#tone(o, t, { f0: 140, f1: 60, dur: 0.22, peak: 0.55 });
      if (d < 300) this.#nz(o, s(0.05), { dur: 1.4, type: 'bandpass', f0: 2600, f1: 1400, q: 0.8, peak: 0.05, attack: 0.08 });
    }
    if ((kind === 'he6' || kind === 'he60' || kind === 'he45' || kind === 'he18' || kind === 'graze') && d < 260) {
      // earth and stones coming down
      const n = kind === 'he45' ? 34 : 20;
      for (let i = 0; i < n; i++) this.#nz(o, s(0.5 + Math.pow(Math.random(), 0.7) * 2.2), { buf: this.brown, dur: 0.03 + Math.random() * 0.06, type: 'lowpass', f0: 300 + Math.random() * 500, peak: 0.05 + Math.random() * 0.08 });
    }
    if ((kind === 'shrapnel' || kind === 'graze') && d < 450) {
      // the balls striking the ground ahead of the burst: a hiss of patter
      for (let i = 0; i < 40; i++) this.#nz(o, s(0.25 + Math.random() * 1.1), { dur: 0.012 + Math.random() * 0.02, type: 'bandpass', f0: 1500 + Math.random() * 2500, q: 1.2, peak: 0.03 + Math.random() * 0.04, attack: 0.001 });
    }
  }

  // ---------------- every frame ----------------
  // camera: the listener. opts: { dt (real seconds), timeScale, wind (src/wind.js), shells (src/effects.js) }
  update(camera, { dt = 1 / 60, timeScale = 1, wind, shells, rain, around } = {}) {
    if (!this.ctx) return;
    this.timeScale = timeScale; this.c = soundSpeed();
    const ctx = this.ctx, now = ctx.currentTime, L = ctx.listener, p = camera.position;
    const k = dt > 0 ? 1 / dt : 0;
    this.lisVel = { x: (p.x - this.lis.x) * k, y: (p.y - this.lis.y) * k, z: (p.z - this.lis.z) * k };
    if (Math.hypot(this.lisVel.x, this.lisVel.y, this.lisVel.z) > 2000) this.lisVel = { x: 0, y: 0, z: 0 };   // a cut, not a move
    this.lis = { x: p.x, y: p.y, z: p.z };
    const f = camera.getWorldDirection(this._f || (this._f = p.clone())), u = camera.up;
    if (L.positionX) {
      L.positionX.setValueAtTime(p.x, now); L.positionY.setValueAtTime(p.y, now); L.positionZ.setValueAtTime(p.z, now);
      L.forwardX.setValueAtTime(f.x, now); L.forwardY.setValueAtTime(f.y, now); L.forwardZ.setValueAtTime(f.z, now);
      L.upX.setValueAtTime(u.x, now); L.upY.setValueAtTime(u.y, now); L.upZ.setValueAtTime(u.z, now);
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
    if (!this.enabled) return;

    this.#arrivals(dt);
    if (wind) this.#wind(now, wind, around, camera);
    if (shells) this.#shellVoices(shells, wind);
    this.#rain(now, rain);
  }

  // ---------------- the wind ----------------
  // Out in the open the wind has almost nothing to sound in. What is heard is the soft rush of it over the
  // country round about (the hedges, copses and crops for a few hundred yards, all at once: a broad, dull
  // "shhh" that swells and dies with the gusts), the grass and corn close about you, and the leaves of any
  // tree or hedge near by, heard from where it stands. Round your ears it is heard only in a strong wind
  // (or high up, where the wind is stronger): a soft roar, not a rumble. Four parts:
  //  · the country: pink noise (its power falling evenly up the scale, as the rush of air through
  //    vegetation does), between about 200 Hz and 1.4 kHz, as much as there are trees and hedges within
  //    about 250 m and crops round you; duller and quieter as you go up;
  //  · the grass and the corn round you: a softer, higher hiss, crisper in the ripening corn and the dry
  //    grass of the hills, none on bare mud or where snow lies; still heard from above, duller, until
  //    about 300 m up;
  //  · the leaves: the three loudest clumps of trees or hedge near by, each heard from where it stands (a
  //    crackle of thousands of tiny ticks, the leaves touching and fluttering, over the soughing of the
  //    crown: broad leaves; the poplars' brighter patter; the palms' dry clatter; the cypresses' sigh), and
  //    the rest of a wood all round you when you are in one;
  //  · round your ears: the air going past your head, from a stiff breeze on: a broad, soft roar, louder
  //    and reaching higher as the wind freshens (its pressure as the square of the wind's speed, its pitch
  //    with the speed: see docs/wind-notes.md), louder on the side the wind comes from.
  // All of it swells and fades over seconds as the gusts come over, the grass and the trees as each gust
  // reaches them, in step with how they are seen to sway (src/wind.js). Nothing in it flutters faster than
  // about once a second: fast, deep wobbles in a low noise are what a theatre's thunder sheet sounds like.
  // The levels are ASSUMED, by ear and
  // against the rain and the guns.
  // around: { above: the ears' height above the ground (m), grass, crisp (env.groundCover), trees:
  // [{ x, y, z, w, k }], wood and far (the landscape's foliageNear) }
  #windSetup() {
    const ctx = this.ctx, sr = ctx.sampleRate, R = Math.random;
    // a smooth random wobble, -1 to 1: a value every 0.1 s at rate 1, eased between, 17 s long (so it does
    // not beat with the noise loops); played slowly, for the slow swells
    {
      const LEN = 17, b = ctx.createBuffer(1, sr * LEN, sr), d = b.getChannelData(0), step = Math.floor(sr * 0.1);
      const pts = Array.from({ length: Math.ceil(d.length / step) + 1 }, () => R() * 2 - 1);
      pts[pts.length - 1] = pts[0];
      for (let i = 0; i < d.length; i++) { const u = i / step, j = Math.floor(u), f = u - j, e = f * f * (3 - 2 * f); d[i] = pts[j] + (pts[j + 1] - pts[j]) * e; }
      this.wobble = b;
    }
    // pink noise, 7 s (P. Kellet's filter of white noise): equal power in each octave
    {
      const b = ctx.createBuffer(1, sr * 7, sr), d = b.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < d.length; i++) {
        const w = R() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
      this.pink = b;
    }
    // leaves: a dense crackle of tiny ticks (each a leaf touching another or snapping on its stalk: a
    // millisecond or two of noise, sharp at the start), about 900 a second at random levels, over a faint
    // hiss; 6 s, made once. Played faster for the poplars' patter and the palms' clatter, slower for the
    // cypress.
    {
      const b = ctx.createBuffer(1, sr * 6, sr), d = b.getChannelData(0), N = d.length;
      for (let i = 0; i < N; i++) d[i] = (R() * 2 - 1) * 0.12;
      for (let n = 900 * 6; n > 0; n--) {
        const i0 = Math.floor(R() * N), len = Math.floor(sr * (0.0006 + R() * 0.0025)), amp = Math.exp((R() + R() + R() - 1.5) * 1.1);
        let y = 0;
        for (let i = 0; i < len; i++) { const w = R() * 2 - 1; y = w - 0.6 * y; d[(i0 + i) % N] += y * amp * Math.exp(-i / (len * 0.35)); }
      }
      let ss = 0; for (let i = 0; i < N; i++) ss += d[i] * d[i];
      const k = 0.3 / Math.sqrt(ss / N); for (let i = 0; i < N; i++) d[i] *= k;
      this.leaves = b;
    }
    const W = (this.windBus = {});
    const src = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, R() * buf.duration); return s; };
    const filt = (type, f, q) => new BiquadFilterNode(ctx, { type, frequency: f, Q: q });
    // a level that swells: base (the gain's own value) plus depth × the wobble, played at its rate
    const wobbled = (rate) => {
      const g = ctx.createGain(); g.gain.value = 0;
      const depth = ctx.createGain(); depth.gain.value = 0;
      const w = src(this.wobble, rate); w.connect(depth).connect(g.gain);
      return { g, depth, w };
    };
    // a bed in stereo: two loops of buf at different places, one to each ear (so it is all round you, not in
    // the middle of your head), each through filters made by mk, each with its own gain (for leaning it to
    // one side); its level swelling slowly
    const bed = (buf, mk, rate) => {
      const lv = wobbled(rate), m = ctx.createChannelMerger(2), fs = [], side = [];
      for (let c = 0; c < 2; c++) {
        const chain = mk(), sg = ctx.createGain();
        src(buf, 0.97 + 0.06 * c).connect(chain[0]); chain[chain.length - 1].connect(sg).connect(m, 0, c);
        fs.push(chain); side.push(sg);
      }
      m.connect(lv.g).connect(this.master);
      return { ...lv, fs, side };
    };
    W.country = bed(this.pink, () => { const h = filt('highpass', 200, 0.5), l = filt('lowpass', 1400, 0.5); h.connect(l); return [h, l]; }, 0.08);
    W.grass = bed(this.white, () => { const a = filt('bandpass', 2400, 0.4), l = filt('lowpass', 9000, 0.5); a.connect(l); return [a, l]; }, 0.15);
    W.wood = bed(this.leaves, () => [filt('bandpass', 2800, 0.45)], 0.12);
    // (the ears' buffeting kept above about 110 Hz: below that the noise flickers fast, and a small loudspeaker
    // pushed hard down there buzzes and rattles)
    W.ear = bed(this.pink, () => { const h = filt('highpass', 110, 0.7), l = filt('lowpass', 400, 0.5); h.connect(l); return [h, l]; }, 0.2);
    // the three clumps of leaves, each where it stands: the crackle of its leaves, and the crown's sough
    W.trees = [0, 1, 2].map(() => {
      const lv = wobbled(0.15 + R() * 0.1), hi = filt('bandpass', 3000, 0.5), lo = filt('bandpass', 600, 0.6), loG = ctx.createGain(); loG.gain.value = 0.6;
      const pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 8, rolloffFactor: 1, maxDistance: 10000 });
      const leaf = src(this.leaves);
      leaf.connect(hi).connect(lv.g); src(this.pink).connect(lo).connect(loG).connect(lv.g);
      lv.g.connect(pan).connect(this.master);
      return { ...lv, hi, lo, leaf, pan, at: null };
    });
  }
  // The wind's speed (m/s) h metres above open farmland, for a wind of mph aloft: the logarithmic profile
  // u(h) ∝ ln(h / z0), with z0 = 3 cm (short grass and crops), which gives two-fifths of the wind aloft at
  // 2 m, as src/wind.js takes it near the ground, and the whole of it about 1,000 m up.
  #windAt(mph, h) { return mph * 0.447 * Math.min(1, 0.4 * Math.log(Math.max(h, 0.3) / 0.03) / Math.log(2 / 0.03)); }
  // how hard a gust is pushing at (x, z) just now, 0.55 to 1, as the grass and trees are seen to lean there
  #swayAt(x, z) {
    const d = windUniforms.uWindDir.value;
    return 0.55 + 0.45 * (Math.sin(windUniforms.uGustPhase.value - (x * d.x + z * d.y) * 0.045) * 0.5 + 0.5);
  }
  #wind(now, wind, A, camera) {
    if (!this.windBus) return;
    const W = this.windBus, p = camera.position, gust = Math.max(0, 1 + wind.gust);
    const set = (prm, v, tc = 0.4) => prm.setTargetAtTime(v, now, tc);
    // a level and its swell (depth: how much of the level swells)
    const level = (o, v, depth, tc) => { set(o.g.gain, v, tc); set(o.depth.gain, v * depth, tc); };
    const REF = 12 * 0.447 * 0.4;                 // (a 12 mph wind's speed at 2 m: the levels' unit)
    const above = A ? Math.max(0.3, A.above) : 2;
    // the leaves and the grass begin to sound in a light air
    const onset = (u) => Math.min(1, Math.max(0, (u - 0.3) / 1.2));
    // (the wind comes from the side: uWindDir is the way it blows; the camera's right, on the ground)
    const d = windUniforms.uWindDir.value, f = camera.getWorldDirection(this._wf || (this._wf = p.clone()));
    const rl = Math.hypot(f.x, f.z) || 1, fromRight = -(d.x * -f.z + d.y * f.x) / rl;
    // the country round about
    {
      const u = this.#windAt(wind.mph, 10) * gust * this.#swayAt(p.x, p.z);
      const veg = A ? 0.25 + A.far + 0.5 * A.grass : 0.5;
      level(W.country, 0.009 * veg * (u / REF) ** 2 * onset(u) / (1 + above / 150), 0.3, 1.2);
      for (const [, l] of W.country.fs) set(l.frequency, 1400 / (1 + above / 200), 1);
    }
    // the grass and the corn
    {
      const u = this.#windAt(wind.mph, 1) * gust * this.#swayAt(p.x, p.z);
      // (the field heard from above: a plane of sound falls off only slowly with height, as the logarithm)
      const hf = Math.max(0, Math.log(300 / Math.max(1.5, above)) / Math.log(300 / 1.5));
      const g = A ? A.grass : 0, crisp = A ? A.crisp : 0;
      level(W.grass, 0.02 * g * (u / REF) ** 2 * onset(u) * hf, 0.25, 0.8);
      for (const [a, l] of W.grass.fs) { set(a.frequency, 2200 + 1800 * crisp, 1); set(l.frequency, 9000 / (1 + above / 20), 0.5); }
    }
    // the leaves
    const KIND = [[3000, 600, 1], [3800, 800, 1.3], [4200, 900, 1.15], [1500, 420, 0.7]];   // crackle, sough (Hz), how fast the crackle
    // (each slot keeps its clump while that is still among the three; a new one takes a free slot)
    const want = (A && A.trees ? A.trees : []).slice();
    for (const sl of W.trees) { const i = want.indexOf(sl.at); if (i >= 0) want[i] = null; }
    const fresh = want.filter(Boolean);
    W.trees.forEach((sl) => {
      const c = sl.at && A && A.trees && A.trees.includes(sl.at) ? sl.at : fresh.shift();
      if (!c) { level(sl, 0, 0, 0.5); sl.at = null; return; }
      if (sl.at !== c) {   // (another clump: the slot comes up afresh there)
        if (sl.at) { for (const prm of [sl.g.gain, sl.depth.gain]) { prm.cancelScheduledValues(now); prm.setValueAtTime(0, now); } }
        sl.pan.positionX.setValueAtTime(c.x, now); sl.pan.positionY.setValueAtTime(c.y, now); sl.pan.positionZ.setValueAtTime(c.z, now);
        let fh = 0, fl = 0, fr = 0;
        for (let k = 0; k < 4; k++) { const s = c.k[k] / c.w; fh += KIND[k][0] * s; fl += KIND[k][1] * s; fr += KIND[k][2] * s; }
        sl.hi.frequency.setValueAtTime(fh, now); sl.lo.frequency.setValueAtTime(fl, now); sl.leaf.playbackRate.setValueAtTime(fr, now);
        sl.at = c;
      }
      const u = this.#windAt(wind.mph, Math.max(2, c.y - (p.y - above))) * gust * this.#swayAt(c.x, c.z);
      level(sl, 0.012 * Math.min(2.5, c.w) * (u / REF) ** 2 * onset(u), 0.3, 0.8);
    });
    // a wood all round you
    {
      const u = this.#windAt(wind.mph, 10) * gust * this.#swayAt(p.x, p.z);
      level(W.wood, 0.01 * (A ? A.wood : 0) * (u / REF) ** 2 * onset(u), 0.3, 1);
    }
    // round your ears: from a stiff breeze on (about 3 m/s at the head, full by about 7)
    {
      const u = this.#windAt(wind.mph, above + 1.6) * gust;
      const on = Math.min(1, Math.max(0, (u - 3) / 4));
      level(W.ear, Math.min(0.03, 0.0025 * (u / REF) ** 2 * on), 0.3, 0.8);
      for (const [, l] of W.ear.fs) set(l.frequency, 250 + 60 * u, 1);
      set(W.ear.side[0].gain, 1 - 0.35 * fromRight, 0.5); set(W.ear.side[1].gain, 1 + 0.35 * fromRight, 0.5);
    }
  }

  // ---------------- the rain ----------------
  // Heard close to, rain is not one hiss but thousands of drops, each landing on something: a soft tick on
  // the wet earth and a crisper one on the grass; on standing water a wet patter, with the faint, very high
  // fizz of the tiny bubbles small drops trap (Minnaert's note, about 14 kHz for those) and now and then the
  // lower "plink" of a big drop's bubble; and on a gun's shield and trail, a short, dull tink. Behind them, the hiss of the rain over the country round about. Each kind is a few seconds
  // of drops worked out once (in two densities, the second added as a shower grows heavy) and looped: the
  // earth and the water round you on every side, as much water as there is standing near you; the steel at
  // the nearest guns, placed there. The drops are heard only near the ground; from high up only the hiss.
  // (Sources: docs/water-notes.md. The levels are ASSUMED, set by ear against the wind and the guns.)
  // rain: { k: how hard it is raining (0 to 1), above: the ears' height above the ground (m), water: how
  // much standing water there is round about (0 to 1), metal: the nearest guns [{ id, x, y, z }] }
  #rain(now, rain) {
    const k = rain ? rain.k : 0;
    if (!this.rainBus) { if (k <= 0) return; this.#rainSetup(); }
    if (!this.rainBus.slots) return;   // (still being made)
    // (all of it a little under the levels first set, 0.8: about 2 dB quieter, by ear, 15 Dec 2026)
    const R = this.rainBus, set = (g, v, tc = 0.8) => g.gain.setTargetAtTime(v * 0.8, now, tc);
    const near = k > 0 ? 1 / (1 + Math.max(0, rain.above - 2.5) / 5) : 0;
    const heavy = Math.min(1, Math.max(0, (k - 0.6) / 0.35)), on = k > 0 ? 1 : 0;
    const water = k > 0 ? Math.min(1, rain.water) : 0;
    set(R.mud[0], on * 0.12 * near * (1 - 0.5 * water)); set(R.mud[1], 0.12 * near * heavy * (1 - 0.5 * water));
    set(R.water[0], on * 0.15 * near * water); set(R.water[1], 0.15 * near * heavy * water);
    set(R.hiss, 0.016 * k); set(R.roar, 0.012 * k * k);
    const metal = k > 0 && rain.metal ? rain.metal : [];
    R.slots.forEach((sl, i) => {
      const m = metal[i];
      if (!m) { set(sl.g[0], 0, 0.3); set(sl.g[1], 0, 0.3); sl.id = null; return; }
      if (sl.id !== m.id) {   // (another gun is nearest now: the ping moves to it and comes up there)
        for (const g of sl.g) { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(0, now); }
        sl.id = m.id;
      }
      sl.pan.positionX.setValueAtTime(m.x, now); sl.pan.positionY.setValueAtTime(m.y, now); sl.pan.positionZ.setValueAtTime(m.z, now);
      set(sl.g[0], 0.055 * on, 0.5); set(sl.g[1], 0.055 * heavy, 0.5);
    });
  }
  #rainSetup() {
    const ctx = this.ctx, sr = ctx.sampleRate, LEN = 5, N = sr * LEN, R = Math.random;
    const lognorm = (s) => Math.exp((R() + R() + R() - 1.5) * s);
    // a drop on wet earth (a dull tick with a little thud) or on a blade of grass (a crisper, shorter one)
    const tick = () => {
      const grass = R() < 0.45, len = Math.floor(sr * (grass ? 0.004 : 0.009)), g = new Float32Array(len);
      const fc = grass ? 3500 + R() * 4000 : 900 + R() * 1800, a = 1 - Math.exp(-2 * Math.PI * fc / sr), tau = sr * (grass ? 0.0007 : 0.0015);
      const w = 2 * Math.PI * (140 + R() * 160) / sr;
      let y = 0;
      for (let i = 0; i < len; i++) {
        y += a * ((R() * 2 - 1) - y);
        g[i] = y * Math.exp(-i / tau) * (grass ? 1.6 : 2.2) + (grass ? 0 : 0.3 * Math.sin(w * i) * Math.exp(-i / (sr * 0.004)));
      }
      return g;
    };
    // A drop on water: mostly a wet patter, a short splat of noise with a soft, low plop under it as the
    // little crater it makes closes. Many small drops trap a tiny bubble that rings very high (about 14 kHz
    // for drops about a millimetre across) and very briefly: together a faint fizz over the water, not a
    // note. Only now and then does a big drop trap a larger bubble that rings lower, the "plink", its pitch
    // rising as it rings (MINNAERT, PROSPERETTI, PHILLIPS in docs/water-notes.md). (Rare and quiet: given to
    // many drops, over the puddled ground by the guns it is a constant squeaking.)
    const ring = (g, d0, f0, rise, tau, amp) => {
      let ph = 0;
      for (let i = d0; i < g.length; i++) {
        const t = (i - d0) / sr;
        ph += 2 * Math.PI * f0 * (1 + (rise - 1) * Math.min(1, t / (tau * 3))) / sr;
        g[i] += amp * Math.sin(ph) * Math.exp(-t / tau) * (1 - Math.exp(-t / 0.0003));
      }
    };
    const drop = () => {
      const plink = R() < 0.04, fizz = !plink && R() < 0.3;
      const len = Math.floor(sr * (plink ? 0.04 : 0.014)), g = new Float32Array(len);
      // the splat: noise through a soft band round 1.5 to 4 kHz, a few milliseconds
      const fc = 1500 + R() * 2500, k = 1 - Math.exp(-2 * Math.PI * fc / sr), tauS = sr * (0.0008 + R() * 0.0012);
      let y = 0, lo = 0;
      for (let i = 0; i < Math.min(len, sr * 0.008); i++) { y += k * ((R() * 2 - 1) - y); lo += 0.15 * (y - lo); g[i] += (y - lo) * Math.exp(-i / tauS) * 2.4; }
      // the plop: a soft low knock as the crater closes
      const w = 2 * Math.PI * (220 + R() * 260) / sr, d1 = Math.floor(sr * (0.002 + R() * 0.003));
      for (let i = d1; i < len; i++) g[i] += 0.18 * Math.sin(w * (i - d1)) * Math.exp(-(i - d1) / (sr * 0.004));
      if (fizz) ring(g, Math.floor(sr * (0.0005 + R() * 0.0015)), Math.min(sr * 0.42, 12000 + R() * 4000), 1.1, 0.0015 + R() * 0.002, 0.18);
      if (plink) ring(g, Math.floor(sr * (0.001 + R() * 0.003)), 1400 + R() * 2200, 1.2 + R() * 0.3, 0.003 + R() * 0.004, 0.3);
      return g;
    };
    // a drop on the guns' steel: a click and the plate ringing briefly at a few of its modes (where the drop
    // lands decides which, and their pitch). A shield is thick, painted plate, wet and filmed with water, so
    // it is a short, dull tink, not a bright ping (the ring and its level set by ear)
    const ping = () => {
      const f1 = 600 + R() * 1000, tau = 0.012 + R() * 0.02, len = Math.floor(sr * tau * 3), g = new Float32Array(len);
      for (let i = 0, n = Math.floor(sr * 0.001); i < n; i++) g[i] = (R() * 2 - 1) * Math.exp(-i / (sr * 0.0002));
      // (each mode a decaying sine, worked by its recurrence: y[n] = 2r·cos w·y[n−1] − r²·y[n−2])
      for (const [ratio, amp] of [[1, 1], [1.47, 0.6], [2.09, 0.45], [2.56, 0.3], [3.9, 0.2]]) {
        const w = 2 * Math.PI * f1 * ratio * (0.96 + R() * 0.08) / sr, r = Math.exp(-Math.sqrt(ratio) / (sr * tau)), a = 0.5 * amp * (0.5 + R()), ph = R() * 6.28;
        const c1 = 2 * r * Math.cos(w), c2 = r * r;
        let y2 = a * Math.sin(ph - w) / r, y1 = a * Math.sin(ph);
        g[0] += y1;
        for (let i = 1; i < len; i++) { const y = c1 * y1 - c2 * y2; g[i] += y; y2 = y1; y1 = y; }
      }
      return g;
    };
    // perSec drops at random through LEN seconds (wrapping round, so the loop has no seam), each at its own
    // level and, in stereo, from its own side; the whole set to rms (louder for more drops)
    const make = (stereo, perSec, grain, rms) => {
      const b = ctx.createBuffer(stereo ? 2 : 1, N, sr), ch = stereo ? [b.getChannelData(0), b.getChannelData(1)] : [b.getChannelData(0)];
      for (let n = Math.round(perSec * LEN); n > 0; n--) {
        const g = grain(), i0 = Math.floor(R() * N), amp = lognorm(0.9), pan = R() * Math.PI / 2;
        const gs = stereo ? [Math.cos(pan) * amp, Math.sin(pan) * amp] : [amp];
        for (let c = 0; c < ch.length; c++) { const d = ch[c], k = gs[c]; for (let i = 0; i < g.length; i++) d[(i0 + i) % N] += g[i] * k; }
      }
      let ss = 0;
      for (const d of ch) for (let i = 0; i < N; i++) ss += d[i] * d[i];
      const k = rms / Math.sqrt(ss / (N * ch.length) + 1e-12);
      for (const d of ch) for (let i = 0; i < N; i++) d[i] *= k;
      return b;
    };
    const play = (b, out) => {
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(g).connect(out); src.start(0, R() * LEN);
      return g;
    };
    // (made one at a time, a task each, so as not to hold up the picture; the rain is heard once all are made)
    const jobs = [[true, 120, tick, 0.1], [true, 300, tick, 0.16], [true, 50, drop, 0.1], [true, 130, drop, 0.16], [false, 15, ping, 0.1], [false, 40, ping, 0.16]];
    const bufs = [];
    this.rainBus = {};
    const next = () => {
      const j = jobs[bufs.length];
      if (j) { bufs.push(make(...j)); setTimeout(next, 0); return; }
      Object.assign(this.rainBus, {
        mud: bufs.slice(0, 2).map((b) => play(b, this.master)),
        water: bufs.slice(2, 4).map((b) => play(b, this.master)),
        hiss: this.#loop(this.white, 'bandpass', 3800, 0.35),
        roar: this.#loop(this.brown, 'lowpass', 600, 0.5),
        slots: [0, 1].map(() => {
          const pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.5, rolloffFactor: 1.1, maxDistance: 80 });
          pan.connect(this.master);
          return { pan, id: null, g: bufs.slice(4, 6).map((b) => play(b, pan)) };
        }),
      });
    };
    setTimeout(next, 0);
  }

  // Shells in flight. The rush of air round the shell, and the whine of the driving band and fuze, rise
  // with its speed through the air; Doppler raises them as it comes and drops them as it goes. While a
  // shell is faster than sound and coming towards you there is nothing to hear; as it passes, or bursts
  // near you still that fast, its shock wave cracks (#boom), and at the target end of a fast gun's shot
  // that crack comes before the gun's own report, which is still on its way.
  #shellVoices(shells, wind) {
    const ctx = this.ctx, now = ctx.currentTime, L = this.lis, seen = new Set(), C = this.c;
    for (const s of shells.list) {
      seen.add(s);
      const dx = L.x - s.pos.x, dy = L.y - s.pos.y, dz = L.z - s.pos.z, d = Math.hypot(dx, dy, dz) || 0.01;
      let v = this.voices.get(s);
      if (!v) { if (d > 700) continue; v = this.#startVoice(s); this.voices.set(s, v); }
      const wx = wind ? wind.aloft.x : 0, wz = wind ? wind.aloft.z : 0;
      const speed = Math.hypot(s.vel.x - wx, s.vel.y, s.vel.z - wz);
      // speeds towards the listener: of the shell, and of the listener towards the shell
      const nx = dx / d, ny = dy / d, nz = dz / d;
      const vs = s.vel.x * nx + s.vel.y * ny + s.vel.z * nz, vl = -(this.lisVel.x * nx + this.lisVel.y * ny + this.lisVel.z * nz);
      const doppler = Math.min(2.2, Math.max(0.45, (C + vl) / Math.max(C * 0.45, C - vs)));
      const incomingSupersonic = vs > C * 0.98 && speed > C;
      const level = incomingSupersonic ? 0 : Math.min(1, 3 / Math.max(d, 1)) * Math.min(1.4, Math.pow(speed / 420, 2));
      v.bp.frequency.setTargetAtTime((380 + speed * 1.7) * doppler, now, 0.03);
      v.osc.frequency.setTargetAtTime((170 + speed * 0.6) * doppler, now, 0.03);
      v.out.gain.setTargetAtTime(level * 0.5, now, 0.04);
      v.air.frequency.setTargetAtTime(Math.max(300, Math.min(16000, 16000 / (1 + d / 60))), now, 0.05);
      v.pan.positionX.setValueAtTime(s.pos.x, now); v.pan.positionY.setValueAtTime(s.pos.y, now); v.pan.positionZ.setValueAtTime(s.pos.z, now);
      // the crack of a supersonic shell going by
      // (not in its first half second: the gun's report has its crack)
      if (v.lastD !== undefined && d > v.lastD && !v.cracked && s.t > 0.5) { v.cracked = true; this.#boom(s.pos, s.vel, speed); }
      v.lastD = d; v.last = s.t > 0.5 && !v.cracked && { pos: s.pos.clone(), vel: s.vel.clone(), speed };
      if (d > 900) { this.#endVoice(v); this.voices.delete(s); }
    }
    for (const [s, v] of this.voices) if (!seen.has(s)) { if (v.last) this.#boom(v.last.pos, v.last.vel, v.last.speed); this.#endVoice(v); this.voices.delete(s); }
  }
  // The crack of a shell's shock wave, where it reaches the ears. Faster than sound (Mach M), the shell
  // trails a cone of half-angle asin(1/M); taking its path as straight over the last few hundred metres, a
  // listener b off the path and s ahead of where the shell is now (p) lies behind the cone, and hears it,
  // if s < b/√(M²−1), the wave having left the path q = b/√(M²−1) − s behind p. Just past the nearest point
  // that is b·√(M²−1)/v from now; for a shell that bursts as it comes, a moment before the burst's own sound.
  #boom(p, vel, speed) {
    const C = this.c, M = speed / C, L = this.lis;
    if (M <= 1.01) return;
    const k = Math.sqrt(M * M - 1), V = Math.hypot(vel.x, vel.y, vel.z) || 1;
    const X = { x: L.x - p.x, y: L.y - p.y, z: L.z - p.z }, s = (X.x * vel.x + X.y * vel.y + X.z * vel.z) / V;
    const b = Math.max(6, Math.sqrt(Math.max(0, X.x * X.x + X.y * X.y + X.z * X.z - s * s)));
    if (b > 300 || s >= b / k) return;
    const q = b / k - s, g = Math.min(1, (25 / b) ** 0.75);   // (a shock weakens as b^-3/4: ASSUMED)
    this._at = this.ctx.currentTime + 0.002 + this.#s(Math.max(0, Math.hypot(b, b / k) / C - q / speed));
    const c = this.#place(p, { ref: 6, wet: 0.35 });
    this._at = undefined;
    if (c) { this.#crack(c.input, c.t, 2.2 * g, 0.0016); this.#nz(c.input, c.t, { dur: 0.15, type: 'highpass', f0: 1500, peak: 0.5 * g }); }
  }
  #startVoice() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.white; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.8;
    const osc = ctx.createOscillator(); osc.type = 'triangle';
    const og = ctx.createGain(); og.gain.value = 0.18;
    const vib = ctx.createOscillator(); vib.frequency.value = 7 + Math.random() * 5;
    const vg = ctx.createGain(); vg.gain.value = 6;
    vib.connect(vg).connect(osc.frequency);
    const out = ctx.createGain(); out.gain.value = 0;
    const air = ctx.createBiquadFilter(); air.type = 'lowpass';
    const pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'linear', rolloffFactor: 0 });
    src.connect(bp).connect(out); osc.connect(og).connect(out);
    out.connect(air).connect(pan).connect(this.master);
    src.start(0, Math.random() * 3); osc.start(); vib.start();
    return { src, osc, vib, out, bp, air, pan };
  }
  #endVoice(v) {
    const n = this.ctx.currentTime;
    v.out.gain.cancelScheduledValues(n);
    v.out.gain.setTargetAtTime(0, n, 0.03);
    for (const x of [v.src, v.osc, v.vib]) x.stop(n + 0.2);
  }
}

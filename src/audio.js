// Sound, synthesised in the browser (nothing is loaded from files).
//
// Every sound is placed where it happens and heard from where the camera is: it arrives late by the
// distance over the speed of sound (so a burst 2,000 yds off is seen six seconds before it is heard),
// it is quieter with distance, and the air takes the top off it, so far guns and bursts reach you as a
// dull thud and a rumble. Each goes through 3D panning and an outdoor echo: a few reflections off tree
// lines and a long roll across the fields.
//
// Shells in flight each have a voice: the rush of air and the whine of the driving band, pitched by
// their speed and by Doppler. A shell still faster than sound arrives unheard, with a crack as it goes by.
// Behind it all: the wind in the grass, skylarks, and the guns and machine guns along the rest of the front.
// Close by: the buzz of the field telephones, the words of command, spoken aloud, and the clank and
// groan of the 6-in howitzers' loading drill.
//
// The AudioContext starts on the first click of "Sound".
const C = 343;                 // speed of sound, m/s
const D2R = Math.PI / 180;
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
    this.voices.clear();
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

    // the wind: a low roar round the ears, and the rustle of grass and leaves
    this.windRoar = this.#loop(this.brown, 'lowpass', 260, 0.5);
    this.windRustle = this.#loop(this.white, 'bandpass', 3200, 0.6);
    this.windRustle2 = this.#loop(this.white, 'highpass', 6500, 0.5);
    this.lark = { next: ctx.currentTime + 4 + Math.random() * 10, song: null };
    this.front = { next: ctx.currentTime + 2, mg: ctx.currentTime + 12 + Math.random() * 20 };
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
  #place(pos, { ref = 5, maxD = 30000, wet = 0.3, gainOverride, bus = null } = {}) {
    if (!this.enabled) return null;
    const ctx = this.ctx, L = this.lis;
    const dx = pos.x - L.x, dy = pos.y - L.y, dz = pos.z - L.z, d = Math.hypot(dx, dy, dz);
    if (d > maxD) return null;
    const t = ctx.currentTime + 0.005 + d / C / Math.max(0.05, this.timeScale);
    const input = ctx.createGain();
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.Q.value = 0.5;
    air.frequency.value = Math.max(140, Math.min(18000, 18000 / (1 + d / 60)));
    const level = gainOverride ?? ref / Math.max(d, ref);
    const g = ctx.createGain(); g.gain.value = level * (1 - 0.55 * Math.min(1, d / 2000));   // far off, mostly echo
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
  //   · the shell's own crack: a shock wave only if it leaves faster than sound (343 m/s): the 18-pr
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
    // the full charge (lb of cordite) and muzzle velocity of each: the 6-in's 4 lb 11¾ oz (1919 handbook) and
    // the 60-pr's 9 lb 7 oz (1909 handbook); the 18-pr's and the 4.5-in's are not in the notes (ASSUMED about
    // 1¾ and 2 lb). A lower charge is taken as smaller in proportion to the square of its velocity.
    const G = { qf18: { lb: 1.7, mv: 492 }, how45: { lb: 2.0, mv: 305 }, how6: { lb: 4.73, mv: 378 }, gun60: { lb: 9.44, mv: 634 } }[type] || { lb: 1.7, mv: 492 };
    const mv = o.mv || G.mv, full = o.full || G.mv;
    const m = G.lb / 1.7 * Math.min(1, (mv / full) ** 2), S = Math.cbrt(m), mach = mv / 343;
    const heavy = S > 1.25;
    // (a heavy gun's report goes in past the compressor: see the set-up)
    const v = this.#place(pos, { ref: 5 * Math.pow(m, 0.5), wet: 0.5 + 0.12 * S, bus: heavy ? this.punch : null });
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
      const n = type === 'gun60' ? 6 : 4;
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
    // close by, the gun's own movement
    if (type === 'gun60') {
      this.#nz(out, s(0.015), { dur: 0.18, type: 'bandpass', f0: 900, f1: 500, q: 1.1, peak: 0.18 });                     // back along the cradle
      this.#clank(out, s(0.14), { freqs: [95, 200, 410], q: 4, peak: 0.32, ring: 0.07, thud: 0.6, thudF: 140 });         // the buffer takes it up
      this.#nz(out, s(0.3), { buf: this.brown, dur: 1.3, type: 'bandpass', f0: 420, f1: 260, q: 1.6, peak: 0.08 });     // the springs
      this.#clank(out, s(0.25), { freqs: [60, 130, 260], q: 3, peak: 0.3, ring: 0.05, thud: 0.8, thudF: 110 });          // the carriage settling on its wheels and spade
      this.#clank(out, s(1.7), { freqs: [130, 280, 560], q: 5, peak: 0.3, ring: 0.05, thud: 0.5, thudF: 170 });          // run out
    } else if (type === 'how6') {
      this.#nz(out, s(0.02), { dur: 0.14, type: 'bandpass', f0: 800, f1: 450, q: 1.1, peak: 0.18 });
      this.#clank(out, s(0.12), { freqs: [80, 170, 350], q: 4, peak: 0.3, ring: 0.08, thud: 0.6, thudF: 120 });
      this.#clank(out, s(0.22), { freqs: [70, 150, 300], q: 3, peak: 0.3, ring: 0.05, thud: 0.85, thudF: 100 });          // the spade driven into the ground
      this.#clank(out, s(2.2), { freqs: [110, 240, 480], q: 5, peak: 0.3, ring: 0.06, thud: 0.5, thudF: 150 });         // back into the firing position
    } else {
      const how = type === 'how45';
      this.#nz(out, s(0.015), { dur: 0.1, type: 'bandpass', f0: 1100, f1: 600, q: 1.1, peak: 0.16 });                   // the slide back in its guides
      this.#clank(out, s(0.09), { freqs: [110, 230, 460], q: 4, peak: 0.25, ring: 0.06, thud: 0.5, thudF: 160 });       // the buffer takes it up
      this.#nz(out, s(0.25), { buf: this.brown, dur: 1.1, type: 'bandpass', f0: 500, f1: 300, q: 1.5, peak: 0.05 });     // springs / recuperator
      this.#clank(out, s(how ? 1.45 : 1.6), { freqs: [150, 320, 640], q: 5, peak: 0.28, ring: 0.05, thud: 0.45, thudF: 190 });   // back into battery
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
  say(text, pos, { maxD = 45, ref = 6, queue = false, rate = 1.08, pitch = 1 } = {}) {
    if (!this.enabled || !('speechSynthesis' in window)) return;
    const ss = window.speechSynthesis, L = this.lis;
    const d = pos ? Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z) : 0;
    if (d > maxD) return;
    if (!queue && (ss.speaking || ss.pending)) return;
    const words = String(text).replace(/<[^>]+>/g, '').replace(/H\.E\./g, 'H E').replace(/No\. ?(\d)/g, 'Number $1')
      .replace(/(\d+)°\s*(\d+)′/g, '$1 degrees $2 minutes').replace(/(\d+)°/g, '$1 degrees').replace(/(\d+)′/g, '$1 minutes')
      .replace(/[“”"]/g, '');
    const u = new SpeechSynthesisUtterance(words);
    if (this.voice === undefined) {
      const vs = ss.getVoices();
      this.voice = vs.find((x) => x.lang === 'en-GB' && /Daniel|Arthur|George|Male/i.test(x.name)) || vs.find((x) => x.lang === 'en-GB') || null;
      if (!vs.length) this.voice = undefined;   // (the list loads late in some browsers: look again next time)
    }
    if (this.voice) u.voice = this.voice;
    u.lang = 'en-GB'; u.rate = rate; u.pitch = pitch;
    u.volume = Math.max(0.12, Math.min(1, ref / Math.max(d, ref)));
    ss.speak(u);
  }
  hush() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }

  // ---------------- bursts ----------------
  // kind: 'he45' (the howitzer's 35 lb shell), 'he18', 'shrapnel' (in the air), 'graze' or 'gas'
  burst(pos, kind) {
    const v = this.#place(pos, { ref: 8, wet: 0.65 });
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
  update(camera, { dt = 1 / 60, timeScale = 1, wind, shells } = {}) {
    if (!this.ctx) return;
    this.timeScale = timeScale;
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

    // the wind round your ears: stronger and with more rustle as it freshens and gusts; quieter high up
    if (wind) {
      const w = (wind.mph / 12) * Math.max(0, 1 + wind.gust), ground = 1 / (1 + Math.max(0, p.y - 3) / 40);
      this.windRoar.gain.setTargetAtTime(0.011 * Math.pow(w, 1.5), now, 0.6);
      this.windRustle.gain.setTargetAtTime(0.0055 * w * w * ground, now, 0.5);
      this.windRustle2.gain.setTargetAtTime(0.0018 * w * w * ground, now, 0.5);
    }
    if (shells) this.#shellVoices(shells, wind);
    this.#ambience(now);
  }

  // Shells in flight. The rush of air round the shell, and the whine of the driving band and fuze, rise
  // with its speed through the air; Doppler raises them as it comes and drops them as it goes. While a
  // shell is faster than sound and coming towards you there is nothing to hear; as it passes, its shock
  // wave cracks.
  #shellVoices(shells, wind) {
    const ctx = this.ctx, now = ctx.currentTime, L = this.lis, seen = new Set();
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
      if (v.lastD !== undefined && d > v.lastD && !v.cracked && speed > C && v.lastD < 150) {
        v.cracked = true;
        const c = this.#place(s.pos, { ref: 6, wet: 0.35 });
        if (c) { this.#crack(c.input, ctx.currentTime + 0.002, 2.2 * Math.min(1, 25 / Math.max(v.lastD, 6)), 0.0016); this.#nz(c.input, ctx.currentTime + 0.002, { dur: 0.15, type: 'highpass', f0: 1500, peak: 0.5 * Math.min(1, 25 / Math.max(v.lastD, 6)) }); }
      }
      v.lastD = d;
      if (d > 900) { this.#endVoice(v); this.voices.delete(s); }
    }
    for (const [s, v] of this.voices) if (!seen.has(s)) { this.#endVoice(v); this.voices.delete(s); }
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

  // Behind everything: skylarks high over the fields, and the war along the rest of the front, the rumble
  // of other guns and now and then a machine gun far off.
  #ambience(now) {
    const L = this.lis;
    if (now > this.lark.next && !this.lark.song) {
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 120;
      this.lark.song = { pos: { x: L.x + Math.cos(a) * r, y: 35 + Math.random() * 40, z: L.z + Math.sin(a) * r }, until: now + 15 + Math.random() * 30, t: now };
    }
    const song = this.lark.song;
    if (song && song.t < now + 0.3) {
      // a skylark's song: a long tumble of quick warbled notes, trills and slurs, high and without a break
      const v = this.#place(song.pos, { ref: 14, maxD: 600, wet: 0.2 });
      if (v) {
        let t = Math.max(song.t, now + 0.05);
        const end = Math.min(song.until, now + 1.0);
        while (t < end) {
          const dur = 0.035 + Math.random() * 0.08, f0 = 2400 + Math.random() * 3200, f1 = f0 * (0.8 + Math.random() * 0.5);
          this.#tone(v.input, t, { f0, f1, dur, peak: 0.05 + Math.random() * 0.05, type: 'sine', attack: 0.006 });
          if (Math.random() < 0.15) for (let i = 0; i < 5; i++) this.#tone(v.input, t + dur + i * 0.022, { f0: f0 * 1.1, dur: 0.016, peak: 0.04, attack: 0.003 });
          t += dur + 0.012 + Math.random() * 0.03 + (Math.random() < 0.15 ? 0.12 : 0);
        }
        song.t = t;
      }
    }
    if (song && now > song.until) { this.lark.song = null; this.lark.next = now + 6 + Math.random() * 25; }
    // guns along the front, miles off to the north and south and beyond the lines: low thuds and rolls
    if (now > this.front.next) {
      this.front.next = now + 0.8 + Math.random() * Math.random() * 9;
      const a = (-60 + Math.random() * 120 - 90) * D2R, r = 2000;            // eastward, broadly
      const pos = { x: L.x + Math.cos(a) * r * 0.6, y: 50, z: L.z + Math.sin(a) * r };
      const v = this.#place(pos, { gainOverride: 0.025 + Math.random() * 0.05, wet: 1.4, maxD: 1e9 });
      if (v) {
        const t = this.ctx.currentTime + 0.05;
        this.#nz(v.input, t, { buf: this.brown, dur: 1.5 + Math.random() * 2, type: 'lowpass', f0: 220, f1: 40, peak: 1, attack: 0.02 });
        if (Math.random() < 0.4) this.#nz(v.input, t + 0.3 + Math.random(), { buf: this.brown, dur: 1.5, type: 'lowpass', f0: 160, f1: 40, peak: 0.6, attack: 0.05 });
      }
    }
    // a machine gun on the front line, a mile off: a burst of a few seconds, the reports blurred together
    if (now > this.front.mg) {
      this.front.mg = now + 15 + Math.random() * 45;
      const pos = { x: -900 + Math.random() * 1800, y: 1, z: -1740 };
      const v = this.#place(pos, { gainOverride: 0.035, wet: 1.0, maxD: 1e9 });
      if (v) {
        const n = 10 + Math.floor(Math.random() * 25), rate = 1 / (7.5 + Math.random() * 1.5);
        for (let i = 0; i < n; i++) this.#nz(v.input, v.t + i * rate * (0.95 + Math.random() * 0.1), { dur: 0.05, type: 'bandpass', f0: 900, q: 1.2, peak: 0.8, attack: 0.001 });
      }
    }
  }
}

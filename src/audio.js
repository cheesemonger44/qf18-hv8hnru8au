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
// Close by: the buzz of the field telephones, and the words of command, spoken aloud.
//
// The AudioContext starts on the first click of "Sound".
const C = 343;                 // speed of sound, m/s
const D2R = Math.PI / 180;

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
  }
  disable() {
    this.enabled = false;
    this.hush();
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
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
    this.master.connect(comp).connect(lim).connect(pre).connect(soft).connect(ctx.destination);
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
  #place(pos, { ref = 5, maxD = 30000, wet = 0.3, gainOverride } = {}) {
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
    input.connect(air).connect(g).connect(pan).connect(this.master);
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

  // ---------------- the guns ----------------
  // The report: the shock of the muzzle blast, a broadband roar, the deep boom of the gas, and from
  // close by the gun itself running back and out again. The howitzer's lower velocity gives less crack
  // and more boom.
  gun(pos, type = 'qf18') {
    const v = this.#place(pos, { ref: 6, wet: 0.55 });
    if (!v) return;
    const { input: o, t, d } = v, how = type === 'how45', six = type === 'how6';
    if (six) {
      // the 6-in howitzer: a deeper, heavier report than the 4.5-in's, longer in its rumble (sound design,
      // not a measurement)
      this.#crack(o, t, 1.9, 0.0065);
      this.#nz(o, t, { dur: 0.3, type: 'highpass', f0: 700, f1: 220, peak: 0.9, attack: 0.001 });
      this.#nz(o, t, { buf: this.brown, dur: 2.4, type: 'lowpass', f0: 650, f1: 40, peak: 2.1, attack: 0.003 });
      this.#tone(o, t, { f0: 46, f1: 18, dur: 1.4, peak: 1.9 });
      if (d < 120) {
        const s = (x) => t + this.#s(x);
        this.#nz(o, s(0.02), { dur: 0.14, type: 'bandpass', f0: 800, f1: 450, q: 1.1, peak: 0.18 });
        this.#clank(o, s(0.12), { freqs: [80, 170, 350], q: 4, peak: 0.3, ring: 0.08, thud: 0.6, thudF: 120 });
        this.#clank(o, s(2.2), { freqs: [110, 240, 480], q: 5, peak: 0.3, ring: 0.06, thud: 0.5, thudF: 150 });   // back into the firing position
      }
      return;
    }
    this.#crack(o, t, how ? 1.5 : 2.2, how ? 0.0045 : 0.0028);
    this.#nz(o, t, { dur: 0.22, type: 'highpass', f0: 900, f1: 300, peak: how ? 0.8 : 1.2, attack: 0.0008 });
    this.#nz(o, t, { buf: this.brown, dur: how ? 1.7 : 1.25, type: 'lowpass', f0: how ? 900 : 1500, f1: 60, peak: how ? 1.7 : 1.35, attack: 0.002 });
    this.#tone(o, t, { f0: how ? 62 : 78, f1: how ? 24 : 30, dur: how ? 1.0 : 0.75, peak: how ? 1.5 : 1.15 });
    if (d < 120) {
      const s = (x) => t + this.#s(x);
      this.#nz(o, s(0.015), { dur: 0.1, type: 'bandpass', f0: 1100, f1: 600, q: 1.1, peak: 0.16 });   // the slide back in its guides
      this.#clank(o, s(0.09), { freqs: [110, 230, 460], q: 4, peak: 0.25, ring: 0.06, thud: 0.5, thudF: 160 });   // the buffer takes it up
      this.#nz(o, s(0.25), { buf: this.brown, dur: 1.1, type: 'bandpass', f0: 500, f1: 300, q: 1.5, peak: 0.05 });   // springs / recuperator
      this.#clank(o, s(how ? 1.45 : 1.6), { freqs: [150, 320, 640], q: 5, peak: 0.28, ring: 0.05, thud: 0.45, thudF: 190 });   // back into battery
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
    if ((kind === 'he6' || kind === 'he45' || kind === 'he18' || kind === 'graze') && d < 260) {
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

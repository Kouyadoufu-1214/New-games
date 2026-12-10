/* エフェクター・ラボ — Web Audio エンジン
   実機の音そのものではなく、各エフェクトの仕組みをWeb Audioで再現した「イメージ音」です。 */
window.EFL = window.EFL || {};
(function (E) {
  'use strict';
  const A = E.audio = {};
  let ctx = null;
  let input, master, limiter, analyser, dryAnalyser, drumBus, loopBus, capture;
  const buses = {};
  let board = { pedals: [] };
  let audition = null;
  let bypassAll = false;
  let outMode = 'auto';
  let instr = 'electric';
  const live = new Map();
  let chain = [];
  let outStage = null;

  /* ---------- 基本ヘルパー ---------- */
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  function biquad(type, f, Q, g) {
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f;
    if (Q != null) b.Q.value = Q; if (g != null) b.gain.value = g; return b;
  }
  function osc(freq, type) { const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq; o.start(); return o; }
  function curve(fn, n) { n = n || 2048; const c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = fn(x); } return c; }
  function shaper(c) { const s = ctx.createWaveShaper(); s.curve = c; s.oversample = '4x'; return s; }
  const smooth = (p, v) => { p.setTargetAtTime(v, ctx.currentTime, 0.015); };
  const chainNodes = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };

  /* ---------- 合成ギター（Karplus-Strong） ---------- */
  const cache = new Map();
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function pluck(note, kind, mute) {
    const key = kind + ':' + note + (mute ? 'm' : '');
    if (cache.has(key)) return cache.get(key);
    const sr = ctx.sampleRate, f = hz(note);
    const T60 = mute ? 0.22 : kind === 'bass' ? 2.4 : kind === 'acoustic' ? 3.0 : 3.6;
    const dur = mute ? 0.4 : Math.min(T60 * 0.95, 3.4);
    const len = Math.floor(dur * sr);
    const out = new Float32Array(len);
    const D = sr / f - 0.5;
    const N = Math.max(2, Math.floor(D - 0.1));
    const frac = D - N;
    const C = (1 - frac) / (1 + frac);
    const line = new Float32Array(N);
    const bright = mute ? 0.18 : kind === 'bass' ? 0.3 : kind === 'acoustic' ? 0.85 : 0.55;
    let lp = 0, mean = 0;
    for (let i = 0; i < N; i++) { lp += bright * ((Math.random() * 2 - 1) - lp); line[i] = lp; mean += lp; }
    mean /= N; for (let i = 0; i < N; i++) line[i] -= mean;
    const decay = Math.pow(0.001, 1 / (f * T60));
    let idx = 0, prev = 0, apIn = 0, apOut = 0;
    for (let n = 0; n < len; n++) {
      const x = line[idx];
      const avg = 0.5 * (x + prev); prev = x;
      const ap = C * avg + apIn - C * apOut; apIn = avg; apOut = ap;
      const y = decay * ap; line[idx] = y; out[n] = y;
      idx++; if (idx >= N) idx = 0;
    }
    // ピックアップ位置（エレキ・ベースは櫛形フィルター）
    if (kind !== 'acoustic') {
      const off = Math.max(1, Math.round(N * (kind === 'bass' ? 0.24 : 0.16)));
      for (let n = len - 1; n >= off; n--) out[n] = out[n] - 0.9 * out[n - off];
    }
    let peak = 0; for (let n = 0; n < len; n++) peak = Math.max(peak, Math.abs(out[n]));
    const norm = (mute ? 0.3 : 0.38) / (peak || 1);
    const fade = Math.floor(0.02 * sr);
    for (let n = 0; n < len; n++) { out[n] *= norm; if (n > len - fade) out[n] *= (len - n) / fade; }
    const buf = ctx.createBuffer(1, len, sr); buf.copyToChannel(out, 0);
    cache.set(key, buf);
    return buf;
  }

  /* ---------- フレーズ ---------- */
  // [拍, [MIDIノート], 長さ(拍), ミュート, ストラム間隔ms]
  const E2 = [40, 47, 52], G2 = [43, 50, 55], A2 = [45, 52, 57], C3 = [48, 55, 60], D3 = [50, 57, 62];
  const PH = {
    riff: { len: 8, ev: [[0, E2, .5, 1], [.5, E2, .5, 1], [1, E2, .5, 1], [1.5, E2, .5, 1], [2, G2, 1, 0, 6], [3, A2, .5, 0, 6], [3.5, C3, .5, 0, 6],
      [4, E2, .5, 1], [4.5, E2, .5, 1], [5, E2, .5, 1], [5.5, E2, .5, 1], [6, D3, 1, 0, 6], [7, A2, 1, 0, 6]] },
    clean: { len: 8, ev: [[0, [48], 2], [.5, [55], 2], [1, [62], 2], [1.5, [67], 2], [2, [64], 2], [2.5, [62], 2], [3, [55], 2], [3.5, [62], 2],
      [4, [40], 2], [4.5, [47], 2], [5, [52], 2], [5.5, [55], 2], [6, [62], 2], [6.5, [67], 2], [7, [62], 1.5], [7.5, [55], 1.5]] },
    lead: { len: 8, ev: [[0, [69], .5], [.5, [72], .5], [1, [74], .5], [1.5, [76], 1.5], [3, [74], .5], [3.5, [72], .5], [4, [69], .5], [4.5, [67], .5], [5, [69], 2.5]] },
    single: { len: 8, ev: [[0, [40, 47, 52, 56, 59, 64], 4, 0, 22], [4, [64], 3.5]] },
    strum: { len: 8, ev: (function () {
      const G = [43, 47, 50, 55, 59, 67], C = [48, 52, 55, 60, 64], D = [50, 57, 62, 66];
      return [[0, G, 1, 0, 14], [1, G, .5, 0, 10], [1.5, G, .5, 0, -10], [2, C, 1, 0, 14], [3, C, .5, 0, 10], [3.5, C, .5, 0, -10],
        [4, D, 1, 0, 14], [5, D, .5, 0, 10], [5.5, D, .5, 0, -10], [6, G, 2, 0, 18]];
    })() },
    bass: { len: 8, ev: [[0, [28], .7], [.75, [28], .25], [1, [40], .45], [1.5, [28], .45], [2, [31], .45], [2.5, [33], .45], [3, [35], .45], [3.5, [38], .45],
      [4, [33], .7], [4.75, [33], .25], [5, [45], .45], [5.5, [33], .45], [6, [35], .9], [7, [28], .9]] }
  };

  let playing = null;
  function schedulePhrase(id, t0, kind, bpm) {
    const ph = PH[id], spb = 60 / bpm, list = [];
    const bus = buses[kind];
    ph.ev.forEach(ev => {
      const notes = ev[1], strum = (ev[4] || 0) / 1000;
      const ord = strum < 0 ? notes.slice().reverse() : notes;
      ord.forEach((n, i) => {
        const t = t0 + ev[0] * spb + i * Math.abs(strum);
        const d = ev[2] * spb;
        const src = ctx.createBufferSource(); src.buffer = pluck(n, kind, !!ev[3]);
        const env = gain(0);
        env.gain.setValueAtTime(strum < 0 ? 0.75 : 1, t);
        env.gain.setValueAtTime(strum < 0 ? 0.75 : 1, t + d);
        env.gain.linearRampToValueAtTime(0, t + d + 0.07);
        src.connect(env).connect(bus);
        src.start(t); src.stop(t + d + 0.1);
        list.push(src);
      });
    });
    return { list: list, end: t0 + ph.len * spb };
  }

  A.play = function (id, opts) {
    A.init();
    opts = opts || {};
    A.stop(true);
    const kind = opts.instr || (E.PHRASES[id] && E.PHRASES[id].instr) || instr;
    const bpm = opts.bpm || (E.PHRASES[id] && E.PHRASES[id].bpm) || 100;
    if (kind !== instr) { instr = kind; rebuild(); }
    const st = { id: id, kind: kind, bpm: bpm, loop: opts.loop !== false, srcs: [], timer: 0 };
    playing = st;
    const run = t0 => {
      const r = schedulePhrase(id, t0, kind, bpm);
      st.srcs = st.srcs.filter(s => s._t > ctx.currentTime - 5).concat(r.list.map(s => { s._t = r.end; return s; }));
      if (rhythm.on) rhythmStart(t0, bpm);
      if (st.loop) st.timer = setTimeout(() => { if (playing === st) run(r.end); }, Math.max(50, (r.end - ctx.currentTime - 0.25) * 1000));
      else st.timer = setTimeout(() => { if (playing === st) { playing = null; if (A.onstate) A.onstate(); } }, (r.end - ctx.currentTime + 0.5) * 1000);
    };
    run(ctx.currentTime + 0.06);
    if (A.onstate) A.onstate();
  };
  A.stop = function (quiet) {
    if (playing) {
      clearTimeout(playing.timer);
      const now = ctx.currentTime;
      playing.srcs.forEach(s => { try { s.stop(now + 0.02); } catch (e) { /* 終了済み */ } });
      playing = null;
    }
    if (!quiet && rhythm.on && !rhythm.free) rhythmStop();
    if (!quiet && A.onstate) A.onstate();
  };
  A.isPlaying = () => !!playing;
  A.pluckNote = function (note, kind) {
    A.init();
    const k = kind || instr;
    const src = ctx.createBufferSource(); src.buffer = pluck(note, k, false);
    src.connect(buses[k]); src.start();
  };

  /* ---------- エフェクト ---------- */
  function driveCurve(kind, amt) {
    switch (kind) {
      case 'boost': { const k = 1 + amt * 2; return curve(x => Math.tanh(k * x) / Math.tanh(k)); }
      case 'trans': { const k = 1.5 + amt * 10; return curve(x => Math.tanh(k * x) / Math.tanh(k)); }
      case 'od': { const k = 2 + amt * 30; return curve(x => (x >= 0 ? Math.tanh(k * x) : Math.tanh(k * 0.8 * x) * 0.95)); }
      case 'blues': { const k = 1.5 + amt * 18; return curve(x => Math.tanh(k * x) / Math.tanh(k)); }
      case 'bass': { const k = 2 + amt * 30; return curve(x => Math.tanh(k * x)); }
      case 'dist': { const k = 8 + amt * 120; return curve(x => Math.max(-1, Math.min(1, (1 + k) * x / (1 + k * Math.abs(x))))); }
      case 'metal': { const k = 30 + amt * 300; return curve(x => Math.tanh(k * x)); }
      case 'fuzz': { const k = 20 + amt * 200; return curve(x => (x > 0 ? Math.min(1, k * x) : -Math.min(0.85, k * 0.55 * -x))); }
      case 'germ': { const k = 8 + amt * 60; return curve(x => (x > 0 ? Math.tanh(k * x) : Math.tanh(k * 0.45 * x) * 0.9)); }
      case 'oct': { const k = 10 + amt * 120; return curve(x => 0.65 * Math.tanh(k * Math.abs(x)) + 0.35 * Math.tanh(k * x)); }
      default: return curve(x => x);
    }
  }
  const FXB = {};
  FXB.drive = function (o) {
    const kind = o.kind;
    const input = gain(1), output = gain(1);
    const pre = biquad('highpass', { bass: 30, fuzz: 60, germ: 60, od: 380, metal: 160 }[kind] || 110, 0.7);
    const mid = biquad('peaking', 850, 0.9, { od: 6, metal: -4, dist: 2, blues: 2 }[kind] || 0);
    const sh = shaper(curve(x => x));
    const tone = biquad('lowpass', 4000, 0.7);
    const post = biquad('highpass', kind === 'bass' ? 30 : 70, 0.7);
    const lvl = gain(0.5);
    chainNodes(input, pre, mid, sh, tone, post, lvl, output);
    let blend = null;
    if (kind === 'bass' || kind === 'trans') {
      blend = gain(kind === 'bass' ? 0.8 : 0.3);
      const lowp = biquad('lowpass', kind === 'bass' ? 220 : 9000, 0.7);
      chainNodes(input, lowp, blend, output);
    }
    let lastDrive = -1;
    return {
      input, output,
      apply(v) {
        if (Math.abs(v.drive - lastDrive) > 0.004) { sh.curve = driveCurve(kind, v.drive); lastDrive = v.drive; }
        smooth(tone.frequency, 700 * Math.pow(2, v.tone * 4.2));
        const comp = { boost: 1.5, trans: 0.9, blues: 0.9 }[kind] || 0.6;
        smooth(lvl.gain, v.level * comp * 1.2);
      }
    };
  };
  const VOICE = {
    clean: { k: [1, 3], hp: 90, pre: 0 }, tclean: { k: [1, 1.6], hp: 80, pre: 0 },
    crunch: { k: [2, 28], hp: 100, pre: 3 }, lead: { k: [5, 60], hp: 110, pre: 4 },
    metal: { k: [12, 160], hp: 190, pre: 2 }, bass: { k: [1, 9], hp: 32, pre: 0, cab: 'bass' },
    bpre: { k: [1, 5], hp: 30, pre: 2, cab: 'none' }, di: { k: [1, 1.6], hp: 25, pre: 0, cab: 'none' },
    aco: { k: [1, 1.5], hp: 70, pre: 0, cab: 'none' }
  };
  function cab(tier, type) {
    const input = gain(1); let out;
    if (type === 'none') { out = chainNodes(input, biquad('lowpass', 9500, 0.7)); return { input, output: out }; }
    if (type === 'bass') { out = chainNodes(input, biquad('highpass', 38, 0.7), biquad('peaking', 85, 1.1, 3), biquad('peaking', 600, 1, -2), biquad('lowpass', 3600, 0.9)); return { input, output: out }; }
    if (tier === 'classic' || tier === 'none') {
      out = chainNodes(input, biquad('highpass', 85, 0.7), biquad('peaking', 1600, 1, 2), biquad('lowpass', 4200, 0.9));
      return { input, output: out };
    }
    // Multi-Layer IR / フラッグシップ / DNA: 共鳴を増やした多段キャビ＋短い初期反射
    out = chainNodes(input, biquad('highpass', 75, 0.8), biquad('peaking', 115, 1.3, 3.5), biquad('peaking', 420, 1, -3),
      biquad('peaking', 2400, 1.4, 4), biquad('lowpass', 5400, 1.1), biquad('lowpass', 7500, 0.7));
    const er = ctx.createConvolver(); er.buffer = irBuffer('early', tier === 'flagship' ? 0.6 : 0.4);
    const erG = gain(tier === 'flagship' ? 0.2 : 0.13), sum = gain(1);
    out.connect(sum); out.connect(er); er.connect(erG).connect(sum);
    return { input, output: sum };
  }
  FXB.amp = function (o, tier) {
    const vc = VOICE[o.voice] || VOICE.clean;
    const input = gain(1), output = gain(1);
    const hp = biquad('highpass', vc.hp, 0.7), pk = biquad('peaking', 800, 0.8, vc.pre);
    const sh1 = shaper(curve(x => x));
    const low = biquad('lowshelf', 120), midf = biquad('peaking', 650, 0.8), high = biquad('highshelf', 2800);
    const sh2 = shaper(curve(x => Math.tanh(1.4 * x) / Math.tanh(1.4)));
    const lvl = gain(0.5);
    chainNodes(input, hp, pk, sh1, low, midf, high);
    let tail = high;
    if (o.voice === 'metal') tail = chainNodes(high, biquad('peaking', 500, 0.9, -5));
    tail = chainNodes(tail, gain(0.9), sh2);
    if (tier === 'dna') {
      // ニューラル系: 入力の強弱でサチュレーションが変わる「サグ」
      const sag = ctx.createDynamicsCompressor();
      sag.threshold.value = -20; sag.ratio.value = 3; sag.attack.value = 0.012; sag.release.value = 0.18; sag.knee.value = 12;
      tail = chainNodes(tail, sag);
    }
    const c = cab(tier, vc.cab);
    chainNodes(tail, c.input); chainNodes(c.output, lvl, output);
    let lastG = -1;
    return {
      input, output,
      apply(v) {
        if (Math.abs(v.gain - lastG) > 0.004) {
          const k = vc.k[0] + (vc.k[1] - vc.k[0]) * Math.pow(v.gain, 1.4);
          const asym = tier === 'dna' ? 0.85 : 1;
          sh1.curve = curve(x => (x >= 0 ? Math.tanh(k * x) : Math.tanh(k * asym * x)) / Math.tanh(k));
          lastG = v.gain;
        }
        smooth(low.gain, (v.bass - 0.5) * 20);
        smooth(midf.gain, (v.mid - 0.5) * 16);
        smooth(high.gain, (v.treble - 0.5) * 18);
        const hot = { metal: 0.5, lead: 0.6, crunch: 0.75 }[o.voice] || 0.95;
        smooth(lvl.gain, v.level * hot * 1.1);
      }
    };
  };
  FXB.comp = function (o) {
    const input = gain(1), output = gain(1), dc = ctx.createDynamicsCompressor(), mk = gain(1);
    chainNodes(input, dc, mk, output);
    return {
      input, output,
      apply(v) {
        dc.threshold.value = -8 - v.sustain * 40;
        dc.ratio.value = o.limit ? 20 : o.soft ? 3 : 3 + v.sustain * 9;
        dc.attack.value = o.limit ? 0.001 : o.soft ? 0.02 : 0.004;
        dc.release.value = o.soft ? 0.45 : 0.2;
        dc.knee.value = o.limit ? 0 : o.soft ? 24 : 8;
        smooth(mk.gain, v.level * 1.3);
      }
    };
  };
  FXB.vol = function () {
    const input = gain(1), output = gain(1);
    input.connect(output);
    return { input, output, apply(v) { smooth(output.gain, v.pos * v.pos); } };
  };
  FXB.eq = function () {
    const input = gain(1), lo = biquad('lowshelf', 120), mi = biquad('peaking', 900, 0.9), hi = biquad('highshelf', 3500);
    const output = chainNodes(input, lo, mi, hi, gain(1));
    return { input, output, apply(v) { smooth(lo.gain, (v.low - 0.5) * 24); smooth(mi.gain, (v.mid - 0.5) * 24); smooth(hi.gain, (v.high - 0.5) * 24); } };
  };
  FXB.wah = function () {
    const input = gain(1), output = gain(1), bp = biquad('bandpass', 800, 4.5), g = gain(3.2), dry = gain(0.12);
    chainNodes(input, bp, g, output); chainNodes(input, dry, output);
    return { input, output, apply(v) { smooth(bp.frequency, 340 * Math.pow(2, v.pos * 2.7)); } };
  };
  FXB.autowah = function () {
    const input = gain(1), output = gain(1), bp = biquad('bandpass', 280, 5), g = gain(4.5), dry = gain(0.1);
    chainNodes(input, bp, g, output); chainNodes(input, dry, output);
    const rect = shaper(curve(x => Math.abs(x))), lp = biquad('lowpass', 7, 0.7), eg = gain(3000);
    chainNodes(input, rect, lp, eg, bp.frequency);
    return { input, output, apply(v) { smooth(eg.gain, 1200 + v.sens * 7000); smooth(bp.Q, 1.5 + v.reso * 9); } };
  };
  FXB.stepf = function () {
    const input = gain(1), lp = biquad('lowpass', 1500, 6), output = chainNodes(input, lp, gain(1.4));
    const n = 8, sr = ctx.sampleRate, len = Math.floor(sr * 1);
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const steps = [0.1, 0.8, 0.35, 1, 0.2, 0.6, 0.05, 0.9];
    for (let i = 0; i < len; i++) d[i] = steps[Math.floor(i / len * n)];
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const sg = gain(2600); chainNodes(s, sg, lp.frequency); s.start();
    lp.frequency.value = 250;
    return { input, output, stops: [s], apply(v) { s.playbackRate.value = 0.25 + v.rate * 1.5; smooth(lp.Q, 1 + v.reso * 14); } };
  };
  FXB.chorus = function (o) {
    const input = gain(1), output = gain(1), dry = gain(1), wet = gain(0.5);
    const lfo = osc(0.8);
    const mk = (pan, sign) => {
      const d = ctx.createDelay(0.1); d.delayTime.value = o.base;
      const dg = gain(0); lfo.connect(dg).connect(d.delayTime);
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      chainNodes(input, d, p, wet);
      return { dg, sign };
    };
    const vs = [mk(-0.8, 1), mk(0.8, -1)];
    chainNodes(input, dry, output); wet.connect(output);
    return {
      input, output, stops: [lfo],
      apply(v) {
        smooth(lfo.frequency, 0.1 * Math.pow(2, v.rate * 5));
        vs.forEach(x => smooth(x.dg.gain, x.sign * v.depth * 0.0045));
        smooth(dry.gain, 1 - v.mix * 0.45); smooth(wet.gain, v.mix * 0.9);
      }
    };
  };
  FXB.vibrato = function () {
    const input = gain(1), output = gain(1), d = ctx.createDelay(0.05); d.delayTime.value = 0.006;
    const lfo = osc(5), dg = gain(0); chainNodes(lfo, dg, d.delayTime);
    chainNodes(input, d, output);
    return { input, output, stops: [lfo], apply(v) { smooth(lfo.frequency, 1 + v.rate * 8); smooth(dg.gain, v.depth * 0.003); } };
  };
  FXB.flanger = function () {
    const input = gain(1), output = gain(1), dry = gain(0.7), wet = gain(0.7);
    const d = ctx.createDelay(0.05); d.delayTime.value = 0.0035;
    const fb = gain(0.5), lfo = osc(0.3), dg = gain(0.002);
    chainNodes(lfo, dg, d.delayTime);
    chainNodes(input, d, wet, output); chainNodes(d, fb, d); chainNodes(input, dry, output);
    return { input, output, stops: [lfo], apply(v) { smooth(lfo.frequency, 0.05 + v.rate * 1.6); smooth(dg.gain, v.depth * 0.0028); smooth(fb.gain, v.fb * 0.88); } };
  };
  FXB.phaser = function () {
    const input = gain(1), output = gain(1), dry = gain(0.65), wet = gain(0.65);
    const lfo = osc(0.5), dg = gain(500);
    const aps = [0, 1, 2, 3, 4, 5].map(() => biquad('allpass', 800, 0.6));
    chainNodes(input, ...aps, wet, output); chainNodes(input, dry, output);
    lfo.connect(dg); aps.forEach(a => dg.connect(a.frequency));
    return { input, output, stops: [lfo], apply(v) { smooth(lfo.frequency, 0.08 + v.rate * 3); smooth(dg.gain, 150 + v.depth * 650); } };
  };
  FXB.tremolo = function () {
    const input = gain(1), vca = gain(0.6), output = gain(1), lfo = osc(5), dg = gain(0.4);
    chainNodes(lfo, dg, vca.gain); chainNodes(input, vca, output);
    return { input, output, stops: [lfo], apply(v) { smooth(lfo.frequency, 1 + v.rate * 11); smooth(dg.gain, v.depth / 2); smooth(vca.gain, 1 - v.depth / 2); } };
  };
  FXB.ringmod = function () {
    const input = gain(1), output = gain(1), vca = gain(0), dry = gain(0.4), wet = gain(0.6), lfo = osc(300);
    lfo.connect(vca.gain); chainNodes(input, vca, wet, output); chainNodes(input, dry, output);
    return { input, output, stops: [lfo], apply(v) { smooth(lfo.frequency, 50 * Math.pow(2, v.freq * 5)); smooth(wet.gain, v.mix * 1.7); smooth(dry.gain, 1 - v.mix); } };
  };
  FXB.bitcrush = function () {
    const input = gain(1), output = gain(1), sh = shaper(curve(x => x)), wet = gain(0.7), dry = gain(0.3);
    chainNodes(input, sh, biquad('lowpass', 7000, 0.7), wet, output); chainNodes(input, dry, output);
    let last = -1;
    return {
      input, output,
      apply(v) {
        if (Math.abs(v.bits - last) > 0.01) { const L = Math.pow(2, 1 + v.bits * 7); sh.curve = curve(x => Math.round(x * L) / L, 4096); sh.oversample = 'none'; last = v.bits; }
        smooth(wet.gain, v.mix); smooth(dry.gain, 1 - v.mix);
      }
    };
  };
  function shifter(semis) {
    const sr = ctx.sampleRate, T = 0.1, ratio = Math.pow(2, semis / 12);
    const depth = Math.abs(1 - ratio) * T, n = Math.floor(T * sr);
    const ramp = ctx.createBuffer(1, n, sr), win = ctx.createBuffer(1, n, sr);
    const r = ramp.getChannelData(0), w = win.getChannelData(0);
    for (let i = 0; i < n; i++) { const ph = i / n; r[i] = ratio < 1 ? ph : 1 - ph; w[i] = Math.pow(Math.sin(Math.PI * ph), 2); }
    const input = gain(1), output = gain(1), t0 = ctx.currentTime + 0.02, srcs = [];
    [0, T / 2].forEach(off => {
      const d = ctx.createDelay(1); d.delayTime.value = 0.003;
      const g = gain(0), m = ctx.createBufferSource(), f = ctx.createBufferSource();
      m.buffer = ramp; m.loop = true; f.buffer = win; f.loop = true;
      chainNodes(m, gain(depth), d.delayTime); f.connect(g.gain);
      m.start(t0, off); f.start(t0, off);
      chainNodes(input, d, g, output); srcs.push(m, f);
    });
    return { input, output, stops: srcs };
  }
  FXB.pitch = function (o) {
    const input = gain(1), output = gain(1), s = shifter(o.semis), dry = gain(1), wet = gain(0.5);
    chainNodes(input, s.input); chainNodes(s.output, wet, output); chainNodes(input, dry, output);
    return { input, output, stops: s.stops, apply(v) { smooth(wet.gain, v.mix * 1.1); smooth(dry.gain, 1 - v.mix * 0.4); } };
  };
  FXB.delay = function (o) {
    const input = gain(1), output = gain(1), dry = gain(1), wet = gain(0.35), stops = [];
    let ds = [], fbs = [];
    if (o.kind === 'pingpong') {
      const dl = ctx.createDelay(2), dr = ctx.createDelay(2), fl = biquad('lowpass', 7000, 0.7), fr = biquad('lowpass', 7000, 0.7);
      const pl = ctx.createStereoPanner(), pr = ctx.createStereoPanner(); pl.pan.value = -0.9; pr.pan.value = 0.9;
      const gl = gain(0.4), gr = gain(0.4);
      chainNodes(input, dl, fl, pl, wet); chainNodes(fl, gr, dr, fr, pr, wet); chainNodes(fr, gl, dl);
      ds = [dl, dr]; fbs = [gl, gr];
    } else {
      const d = ctx.createDelay(2), fb = gain(0.4);
      const filt = { digital: biquad('lowpass', 11000, 0.7), analog: biquad('lowpass', 2100, 0.7), tape: biquad('lowpass', 3200, 0.8), mod: biquad('lowpass', 6000, 0.7) }[o.kind];
      const hp = biquad('highpass', o.kind === 'analog' ? 160 : 90, 0.7);
      chainNodes(input, d, filt, hp, wet); chainNodes(hp, fb, d);
      if (o.kind === 'tape' || o.kind === 'mod') {
        const l = osc(o.kind === 'tape' ? 0.55 : 0.9), lg = gain(o.kind === 'tape' ? 0.0016 : 0.0032);
        chainNodes(l, lg, d.delayTime); stops.push(l);
      }
      ds = [d]; fbs = [fb];
    }
    chainNodes(input, dry, output); wet.connect(output);
    return {
      input, output, stops,
      apply(v) {
        const t = 0.06 + Math.pow(v.time, 1.3) * 0.94;
        ds.forEach(d => smooth(d.delayTime, t));
        fbs.forEach(g => smooth(g.gain, v.fb * 0.85));
        smooth(wet.gain, v.mix); smooth(dry.gain, 1 - v.mix * 0.25);
      }
    };
  };
  const irCache = new Map();
  function irBuffer(kind, decay) {
    const key = kind + ':' + decay.toFixed(2);
    if (irCache.has(key)) return irCache.get(key);
    const sr = ctx.sampleRate;
    const sec = { early: 0.05, room: 0.4 + decay * 1.3, hall: 1.4 + decay * 4, plate: 0.9 + decay * 3, spring: 0.8 + decay * 2.2, shimmer: 3 + decay * 5, body: 0.08 }[kind];
    const pw = { early: 3, room: 4, hall: 2.4, plate: 2.8, spring: 3.2, shimmer: 2, body: 5 }[kind];
    const len = Math.max(64, Math.floor(sec * sr)), buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let lp = 0;
      const coef = { hall: 0.45, room: 0.6, spring: 0.7, early: 0.8 }[kind] || 0.9;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, pw);
        lp += coef * ((Math.random() * 2 - 1) - lp);
        let s = lp * env;
        if (kind === 'spring') s += 0.35 * env * Math.sin(2 * Math.PI * (700 + 350 * Math.sin(i / sr * 33)) * i / sr) * (Math.random() * 0.5 + 0.5);
        d[i] = s;
      }
      if (kind === 'room' || kind === 'early') [0.007, 0.013, 0.019, 0.027, 0.034].forEach((t, k) => { const i = Math.floor((t + ch * 0.002) * sr); if (i < len) d[i] += 0.6 / (k + 1); });
    }
    irCache.set(key, buf);
    return buf;
  }
  FXB.reverb = function (o) {
    const input = gain(1), output = gain(1), dry = gain(1), wet = gain(0.3);
    const pre = ctx.createDelay(0.2); pre.delayTime.value = { room: 0.004, hall: 0.028, plate: 0.01, spring: 0.002, shimmer: 0.02 }[o.kind];
    const conv = ctx.createConvolver(), tone = biquad('lowpass', 6000, 0.6), stops = [];
    chainNodes(input, pre, conv, tone, wet, output); chainNodes(input, dry, output);
    if (o.kind === 'shimmer') { const s = shifter(12); chainNodes(pre, s.input); chainNodes(s.output, gain(0.7), conv); stops.push(...s.stops); }
    let last = -1, timer = 0;
    return {
      input, output, stops,
      apply(v) {
        if (Math.abs(v.decay - last) > 0.02) {
          const dec = Math.round(v.decay * 20) / 20; last = v.decay;
          clearTimeout(timer);
          if (!conv.buffer) conv.buffer = irBuffer(o.kind, dec);
          else timer = setTimeout(() => { conv.buffer = irBuffer(o.kind, dec); }, 120);
        }
        smooth(tone.frequency, 1500 * Math.pow(2, v.tone * 3.5));
        smooth(wet.gain, v.mix * 1.3); smooth(dry.gain, 1 - v.mix * 0.3);
      }
    };
  };
  FXB.body = function () {
    const input = gain(1), p1 = biquad('peaking', 105, 1.4), p2 = biquad('peaking', 230, 1.2), hs = biquad('highshelf', 4500);
    const output = gain(1), dry = chainNodes(input, p1, p2, hs);
    dry.connect(output);
    const conv = ctx.createConvolver(); conv.buffer = irBuffer('body', 0.5);
    const bg = gain(0.25); chainNodes(dry, conv, bg, output);
    return { input, output, apply(v) { smooth(p1.gain, v.body * 10); smooth(p2.gain, v.body * 5); smooth(hs.gain, (v.top - 0.5) * 14); smooth(bg.gain, v.body * 0.35); } };
  };

  function makeFx(block, tier) {
    const def = E.FX[block.fx];
    const fx = FXB[def.engine](def.opt || {}, tier);
    fx.vals = Object.assign({}, def.def, block.v || {});
    fx.apply(fx.vals);
    fx.def = def;
    return fx;
  }

  /* ---------- ペダル（バイパス付きユニット） ---------- */
  function buildPedal(p) {
    const input = gain(1), output = gain(1), dry = gain(p.on ? 0 : 1), wet = gain(p.on ? 1 : 0);
    chainNodes(input, dry, output);
    let node = input;
    const fxs = (p.blocks || []).map(b => {
      if (b.on === false) return null;
      const f = makeFx(b, p.tier || 'classic');
      node.connect(f.input); node = f.output;
      return f;
    });
    chainNodes(node, wet, output);
    return {
      input, output, fxs,
      setOn(on) { smooth(dry.gain, on ? 0 : 1); smooth(wet.gain, on ? 1 : 0); },
      dispose() {
        try { output.disconnect(); } catch (e) { /* 切断済み */ }
        fxs.forEach(f => { if (f && f.stops) f.stops.forEach(s => { try { s.stop(); } catch (e) { /* 停止済み */ } }); });
      }
    };
  }
  function buildOut(hasAmp) {
    const mode = outMode === 'auto' ? (hasAmp ? 'line' : 'amp') : outMode;
    if (mode === 'line') { const g = gain(1); return { input: g, output: g, dispose() { g.disconnect(); } }; }
    const voice = instr === 'bass' ? 'bass_amp' : instr === 'acoustic' ? 'aco_pre' : 'amp_clean';
    const f = makeFx({ fx: voice, v: instr === 'electric' ? { gain: 0.3, treble: 0.55 } : {} }, 'mlir');
    return { input: f.input, output: f.output, dispose() { try { f.output.disconnect(); } catch (e) { /* 切断済み */ } } };
  }
  function rebuild() {
    if (!ctx) return;
    chain.forEach(u => u.dispose()); chain = []; live.clear();
    if (outStage) outStage.dispose();
    input.disconnect(); input.connect(dryAnalyser);
    const pedals = audition ? [{ uid: '_aud', on: true, tier: audition.tier, blocks: audition.blocks }] : (bypassAll ? [] : board.pedals);
    let node = input, hasAmp = false;
    pedals.forEach(p => {
      const m = E.byId(p.model);
      const u = buildPedal(Object.assign({ tier: m ? m.tier : 'mlir' }, p));
      node.connect(u.input); node = u.output;
      chain.push(u); live.set(p.uid, u);
      if (p.on && (p.blocks || []).some(b => b.on !== false && E.FX[b.fx].cat === 'amp')) hasAmp = true;
    });
    outStage = buildOut(hasAmp);
    node.connect(outStage.input); outStage.output.connect(master);
  }

  /* ---------- 公開API ---------- */
  A.init = function () {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC({ latencyHint: 'interactive' });
      input = gain(1); master = gain(0.8);
      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -4; limiter.ratio.value = 20; limiter.attack.value = 0.002; limiter.release.value = 0.12; limiter.knee.value = 0;
      analyser = ctx.createAnalyser(); analyser.fftSize = 4096; analyser.smoothingTimeConstant = 0.82;
      dryAnalyser = ctx.createAnalyser(); dryAnalyser.fftSize = 4096; dryAnalyser.smoothingTimeConstant = 0.82;
      drumBus = gain(0.55); loopBus = gain(1);
      chainNodes(master, limiter, analyser, ctx.destination);
      drumBus.connect(limiter); loopBus.connect(limiter);
      buses.electric = gain(1); chainNodes(buses.electric, biquad('peaking', 2600, 1.2, 5), biquad('lowpass', 6500, 0.8), input);
      buses.bass = gain(1); chainNodes(buses.bass, biquad('lowpass', 2800, 0.7), input);
      buses.acoustic = gain(1); chainNodes(buses.acoustic, biquad('peaking', 120, 1, 4), biquad('peaking', 2800, 1, -2), biquad('highshelf', 6000, 0.7, 4), input);
      capture = ctx.createScriptProcessor(4096, 2, 2);
      capture.onaudioprocess = onCapture;
      master.connect(capture); chainNodes(capture, gain(0), ctx.destination);
      rebuild();
      A.ctx = ctx; A.analyser = analyser; A.dryAnalyser = dryAnalyser;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  A.ready = () => !!ctx;
  A.setBoard = function (b) { board = b; if (!audition) rebuild(); };
  A.setInstr = function (k) { if (k !== instr) { instr = k; rebuild(); } };
  A.getInstr = () => instr;
  A.setOutMode = function (m) { outMode = m; rebuild(); };
  A.setBypassAll = function (b) { bypassAll = b; rebuild(); };
  A.setVolume = v => { if (ctx) smooth(master.gain, v); };
  A.setPedalOn = function (uid, on) {
    const p = board.pedals.find(x => x.uid === uid);
    if (p && outMode === 'auto' && (p.blocks || []).some(b => b.on !== false && E.FX[b.fx].cat === 'amp')) { rebuild(); return; }
    const u = live.get(uid); if (u) u.setOn(on);
  };
  A.setBlock = function (uid, i, vals) {
    const u = live.get(uid); if (!u) return;
    const f = u.fxs[i]; if (!f) return;
    Object.assign(f.vals, vals); f.apply(f.vals);
  };
  A.audition = function (blocks, tier, phrase, opts) {
    A.init();
    audition = { blocks: blocks.map(b => ({ fx: b.fx, v: b.v, on: true })), tier: tier || 'mlir' };
    const ph = E.PHRASES[phrase];
    instr = (opts && opts.instr) || (ph && ph.instr) || instr;
    rebuild();
    if (phrase && !(opts && opts.noPlay)) A.play(phrase, Object.assign({ loop: true }, opts || {}));
  };
  A.endAudition = function () { if (audition) { audition = null; rebuild(); } };
  A.inAudition = () => !!audition;

  /* ---------- 外部入力（自分のギター・音声ファイル） ---------- */
  let micSrc = null, micStream = null, fileSrc = null;
  A.startInput = async function () {
    A.init();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('この環境では音声入力が使えません');
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    micSrc = ctx.createMediaStreamSource(micStream);
    micSrc.connect(input);
  };
  A.stopInput = function () {
    if (micSrc) { micSrc.disconnect(); micSrc = null; }
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
  };
  A.inputOn = () => !!micSrc;
  A.playFile = async function (file) {
    A.init();
    A.stopFile();
    const ab = await file.arrayBuffer();
    const buf = await ctx.decodeAudioData(ab);
    fileSrc = ctx.createBufferSource(); fileSrc.buffer = buf; fileSrc.loop = true;
    fileSrc.connect(input); fileSrc.start();
  };
  A.stopFile = function () { if (fileSrc) { try { fileSrc.stop(); } catch (e) { /* 停止済み */ } fileSrc.disconnect(); fileSrc = null; } };
  A.fileOn = () => !!fileSrc;

  /* ---------- チューナー ---------- */
  const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const tbuf = new Float32Array(4096);
  A.detectPitch = function () {
    if (!ctx) return null;
    dryAnalyser.getFloatTimeDomainData(tbuf);
    const n = tbuf.length; let rms = 0;
    for (let i = 0; i < n; i++) rms += tbuf[i] * tbuf[i];
    if (Math.sqrt(rms / n) < 0.01) return null;
    const sr = ctx.sampleRate, minL = Math.floor(sr / 1000), maxL = Math.floor(sr / 38);
    const cs = new Float32Array(maxL + 1);
    let bestC = 0;
    for (let lag = minL; lag <= maxL; lag++) {
      let c = 0;
      for (let i = 0; i < n - maxL; i++) c += tbuf[i] * tbuf[i + lag];
      cs[lag] = c; if (c > bestC) bestC = c;
    }
    if (bestC <= 0) return null;
    let best = -1;
    for (let lag = minL + 1; lag < maxL; lag++) {
      if (cs[lag] >= 0.86 * bestC && cs[lag] >= cs[lag - 1] && cs[lag] >= cs[lag + 1]) { best = lag; break; }
    }
    if (best < 0) return null;
    const a = cs[best - 1], b = cs[best], c2 = cs[best + 1], den = a - 2 * b + c2;
    const f = sr / (best + (den ? 0.5 * (a - c2) / den : 0));
    const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m);
    return { hz: f, note: NOTE[(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1), cents: Math.round((m - r) * 100) };
  };

  /* ---------- リズム ---------- */
  const PAT = {
    '8beat': { div: 4, k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    '16beat': { div: 4, k: 'x.....x...x.....', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx' },
    'shuffle': { div: 3, k: 'x.....x.....', s: '...x.....x..', h: 'x.xx.xx.xx.x' },
    'halftime': { div: 4, k: 'x.........x.....', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' }
  };
  const rhythm = { on: false, free: false, pat: '8beat', bpm: 100, next: 0, step: 0, timer: 0 };
  let noise = null;
  function noiseBuf() {
    if (noise) return noise;
    const len = ctx.sampleRate; noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noise;
  }
  function hit(type, t, vel) {
    if (type === 'k') {
      const o = ctx.createOscillator(), g = gain(0);
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      chainNodes(o, g, drumBus); o.start(t); o.stop(t + 0.4);
    } else {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf();
      const g = gain(0), f = biquad('highpass', type === 's' ? 1400 : 7000, 0.7);
      const dur = type === 's' ? 0.18 : 0.045;
      g.gain.setValueAtTime(vel * (type === 's' ? 0.7 : 0.3), t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      chainNodes(s, f, g, drumBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
      if (type === 's') {
        const o = ctx.createOscillator(), og = gain(0); o.type = 'triangle'; o.frequency.value = 190;
        og.gain.setValueAtTime(vel * 0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        chainNodes(o, og, drumBus); o.start(t); o.stop(t + 0.1);
      }
    }
  }
  function rhythmTick() {
    const p = PAT[rhythm.pat], spb = 60 / rhythm.bpm, stepT = spb / p.div, n = p.k.length;
    while (rhythm.next < ctx.currentTime + 0.15) {
      const i = rhythm.step % n, accent = i % p.div === 0 ? 1 : 0.7;
      if (p.k[i] === 'x') hit('k', rhythm.next, 0.9);
      if (p.s[i] === 'x') hit('s', rhythm.next, 0.85);
      if (p.h[i] === 'x') hit('h', rhythm.next, accent);
      rhythm.step++; rhythm.next += stepT;
    }
  }
  function rhythmStart(t0, bpm) {
    clearInterval(rhythm.timer);
    rhythm.bpm = bpm || rhythm.bpm; rhythm.next = t0; rhythm.step = 0;
    rhythm.timer = setInterval(rhythmTick, 30); rhythmTick();
  }
  function rhythmStop() { clearInterval(rhythm.timer); rhythm.timer = 0; }
  A.setRhythm = function (on, pat, bpm) {
    A.init();
    rhythm.on = on; if (pat) rhythm.pat = pat; if (bpm) rhythm.bpm = bpm;
    if (!on) { rhythm.free = false; rhythmStop(); return; }
    if (playing) { rhythm.free = false; rhythmStart(ctx.currentTime + 0.05, playing.bpm); }
    else { rhythm.free = true; rhythmStart(ctx.currentTime + 0.05, rhythm.bpm); }
  };
  A.rhythmOn = () => rhythm.on;

  /* ---------- ルーパー ---------- */
  const LP = { state: 'empty', data: null, len: 0, src: null, start: 0, chunks: [], got: 0, max: 60 };
  function onCapture(e) {
    if (LP.state !== 'rec' && LP.state !== 'dub') return;
    const L = e.inputBuffer.getChannelData(0), R = e.inputBuffer.getChannelData(1);
    LP.chunks.push([new Float32Array(L), new Float32Array(R), e.playbackTime - L.length / ctx.sampleRate]);
    LP.got += L.length;
    if (LP.state === 'rec' && LP.got >= LP.max * ctx.sampleRate) finishRec();
    else if (LP.state === 'dub' && LP.got >= LP.len) finishDub();
  }
  function startLoop(offset) {
    if (LP.src) { try { LP.src.stop(); } catch (e) { /* 停止済み */ } }
    const buf = ctx.createBuffer(2, LP.len, ctx.sampleRate);
    buf.copyToChannel(LP.data[0], 0); buf.copyToChannel(LP.data[1], 1);
    LP.src = ctx.createBufferSource(); LP.src.buffer = buf; LP.src.loop = true;
    LP.src.connect(loopBus); LP.src.start(ctx.currentTime, offset || 0);
  }
  function finishRec() {
    const total = LP.chunks.reduce((s, c) => s + c[0].length, 0);
    if (total < ctx.sampleRate * 0.3) { LP.state = 'empty'; LP.chunks = []; notifyLoop(); return; }
    LP.data = [new Float32Array(total), new Float32Array(total)];
    let o = 0; LP.chunks.forEach(c => { LP.data[0].set(c[0], o); LP.data[1].set(c[1], o); o += c[0].length; });
    LP.len = total; LP.chunks = [];
    LP.start = ctx.currentTime; startLoop(0);
    LP.state = 'play'; notifyLoop();
  }
  function finishDub() {
    const sr = ctx.sampleRate, lenS = LP.len / sr;
    LP.chunks.forEach(c => {
      let off = Math.round((((c[2] - LP.start) % lenS) + lenS) % lenS * sr);
      for (let i = 0; i < c[0].length; i++) { const j = (off + i) % LP.len; LP.data[0][j] += c[0][i]; LP.data[1][j] += c[1][i]; }
    });
    LP.chunks = [];
    const pos = (((ctx.currentTime - LP.start) % lenS) + lenS) % lenS;
    startLoop(pos);
    LP.state = 'play'; notifyLoop();
  }
  function notifyLoop() { if (A.onloop) A.onloop(A.looperInfo()); }
  A.looperInfo = () => ({ state: LP.state, sec: LP.len && ctx ? LP.len / ctx.sampleRate : 0, rec: ctx ? LP.got / ctx.sampleRate : 0, max: LP.max });
  A.setLooperMax = s => { LP.max = s; };
  A.looper = function (action) {
    A.init();
    if (action === 'main') {
      if (LP.state === 'empty') { LP.state = 'rec'; LP.chunks = []; LP.got = 0; }
      else if (LP.state === 'rec') finishRec();
      else if (LP.state === 'play') { LP.state = 'dub'; LP.chunks = []; LP.got = 0; }
      else if (LP.state === 'dub') finishDub();
      else if (LP.state === 'stopped') { LP.start = ctx.currentTime; startLoop(0); LP.state = 'play'; }
    } else if (action === 'stop') {
      if (LP.state === 'rec') finishRec();
      if (LP.src) { try { LP.src.stop(); } catch (e) { /* 停止済み */ } LP.src = null; }
      if (LP.data) LP.state = 'stopped';
    } else if (action === 'clear') {
      if (LP.src) { try { LP.src.stop(); } catch (e) { /* 停止済み */ } LP.src = null; }
      LP.state = 'empty'; LP.data = null; LP.len = 0; LP.chunks = [];
    }
    notifyLoop();
  };
})(window.EFL);

// Every sound is made here, in code. Nothing plays before the visitor presses something.
export function buildSound() {
  let ac, out, music, fx, noise, eng, on = false, muted = false, timer, beat = 0, nextAt = 0, seedling = 1; const layers = {};
  const rnd = () => ((seedling = (seedling * 16807) % 2147483647) / 2147483647);
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const osc = (type, f, t, d, peak, to, a = .005, bend) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + d * .7); env(g, t, a, peak, d); o.connect(g).connect(to); o.start(t); o.stop(t + a + d + .05); };
  const hiss = (t, d, peak, to, f = 1800, q = .7, type = 'bandpass', f2) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(g, t, .008, peak, d); s.connect(b).connect(g).connect(to); s.start(t, rnd()); s.stop(t + d + .1); };
  // a plucked string, worked out once per note
  const plucks = {}; const pluck = (f, t, v, to) => { const k = Math.round(f); if (!plucks[k]) { const n = ac.sampleRate * 1.6 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), p = Math.round(ac.sampleRate / f); for (let i = 0; i < p; i++) d[i] = rnd() * 2 - 1; for (let i = p; i < n; i++) d[i] = (d[i - p] + d[i - p + 1 < i ? i - p + 1 : i - p]) * .4975; for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / 4000); plucks[k] = b; } const s = ac.createBufferSource(), g = G(v, to); s.buffer = plucks[k]; s.connect(g); s.start(t); };

  const D = 146.83, SC = [0, 2, 4, 7, 9, 12, 14, 16, 19]; const note = (i, o = 0) => D * 2 ** ((SC[((i % 9) + 9) % 9] + 12 * o) / 12);
  const TUNE = [4, -1, 5, 4, 2, -1, 1, 2, 4, -1, 7, 5, 4, 2, 1, -1, 0, -1, 2, 4, 5, -1, 4, 2, 1, -1, 2, 1, 0, -1, -1, -1], BASS = [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, -1, 0, 4, -1, 3, -1];
  const tick = () => {
    if (!on) return; const S = 60 / 96 / 2; if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
    while (nextAt < ac.currentTime + .35) {
      const b = beat % 32, t = nextAt + (b % 2 ? S * .14 : 0);
      if (b % 8 === 0) { osc('sine', 82, t, .5, .5, layers.drum, .003, 52); } if ([3, 6, 11, 14].includes(b % 16)) osc('sine', 210, t, .16, .26, layers.drum, .002, 150); if (b % 2 === 1 || b % 8 === 4) hiss(t, .05, .06, layers.drum, 5200, 1);
      const n = TUNE[b]; if (n >= 0) pluck(note(n, 1), t, .34, layers.pluck); const ba = BASS[b % 16]; if (ba >= 0) osc('triangle', note(ba, -1), t, .42, .34, layers.bass, .01);
      if (b % 16 === 8) [7, 5, 8].forEach((x, i) => osc('sine', note(x, 2), t + i * S * 1, 1.6, .05, layers.bells, .004));
      beat++; nextAt += S;
    }
  };
  const bird = () => { if (!on) return; const t = ac.currentTime + rnd() * 2, f = 2300 + rnd() * 1500; for (let i = 0; i < 2 + rnd() * 3; i++) osc('sine', f * (1 + rnd() * .1), t + i * .13, .07, .018, layers.birds, .01, f * (.8 + rnd() * .5)); };

  let kind = 'auto';
  const api = {
    get on() { return on; },
    start() {
      if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(ac.destination); out = G(muted ? 0 : .8, comp); music = G(.55, out); fx = G(.9, out);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const k of ['drone', 'drum', 'pluck', 'bass', 'bells', 'birds']) layers[k] = G(0, music); layers.birds.gain.value = 1;
      { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.connect(layers.drone); [D / 2, D / 2 * 1.003, D * .75, D].forEach((q, i) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(G([.10, .10, .05, .05][i], f)); o.start(); }); layers.drone.gain.setTargetAtTime(.55, ac.currentTime, 2.5); }
      { // the engine: a single cylinder thump under a rasp
        const f = ac.createBiquadFilter(), g = G(0, fx), a = ac.createOscillator(), b = ac.createOscillator(), am = ac.createOscillator(), ag = ac.createGain(), chop = G(.6, g); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 2; a.type = 'sawtooth'; b.type = 'square'; am.type = 'square'; a.connect(G(.32, f)); b.connect(G(.16, f)); f.connect(chop); am.connect(ag); ag.gain.value = .4; ag.connect(chop.gain); [a, b, am].forEach((o) => o.start()); const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = G(0, fx); n.buffer = noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 900; n.connect(nf).connect(ng); n.start(); eng = { a, b, am, f, g, ng, nf }; }
      on = true; timer = setInterval(tick, 120); setInterval(bird, 2600);
    },
    mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .05); },
    pause(p) { if (ac) (p ? ac.suspend() : ac.resume()); },
    /** v: speed, go: throttle, slip: tyre slide, dirt: off the road */
    /** auto: a single cylinder. x3: a smooth four. models: no engine, only a faint whine and the tyres */
    vehicle(k) { kind = k; },
    engine(v, go, slip, dirt) { if (!on) return; const t = ac.currentTime; if (kind !== 'auto') { const S = kind === 'models', f = S ? 90 + v * 26 : 34 + (v % 5.6) * 5.2 + v * 1.1 + go * 8; eng.a.frequency.setTargetAtTime(f * 2, t, .08); eng.b.frequency.setTargetAtTime(f * (S ? 2.01 : 1), t, .08); eng.am.frequency.setTargetAtTime(S ? 0 : f * 2, t, .08); eng.f.frequency.setTargetAtTime(S ? 700 + v * 60 : 220 + v * 26 + go * 150, t, .08); eng.g.gain.setTargetAtTime(S ? Math.min(.012, v * .0012) : .055 + go * .045, t, .1); eng.nf.frequency.setTargetAtTime(slip > .1 ? 1500 : 520, t, .05); eng.ng.gain.setTargetAtTime(Math.min(.16, slip * .15 + dirt * Math.min(1, v / 6) * .07 + v * .0028), t, .06); return; } const f = 23 + v * 3.6 + go * 5; eng.a.frequency.setTargetAtTime(f * 2, t, .07); eng.b.frequency.setTargetAtTime(f, t, .07); eng.am.frequency.setTargetAtTime(f / 2, t, .07); eng.f.frequency.setTargetAtTime(300 + v * 45 + go * 260, t, .08); eng.g.gain.setTargetAtTime(.10 + go * .07, t, .1); eng.nf.frequency.setTargetAtTime(slip > .1 ? 1500 : 420, t, .05); eng.ng.gain.setTargetAtTime(Math.min(.16, slip * .15 + dirt * Math.min(1, v / 6) * .07 + v * .0018), t, .06); },
    silence() { if (on) { eng.g.gain.setTargetAtTime(0, ac.currentTime, .2); eng.ng.gain.setTargetAtTime(0, ac.currentTime, .1); } },
    /** which instruments play, from 0 to 1 each */
    layers(o) { if (on) for (const k in o) layers[k].gain.setTargetAtTime(o[k], ac.currentTime, 1.6); },
    /** four tunes: the plain double toot first, the others are earned */
    horn(k = 0) { if (!on) return; const t = ac.currentTime + .01; [[[0, .10, 1], [.16, .24, 1]], [[0, .09, 1], [.12, .09, 1.26], [.24, .09, 1.5], [.36, .26, 2]], [[0, .12, 1], [.15, .12, .75], [.30, .06, 1], [.39, .06, 1], [.48, .24, 1.33]], [[0, .07, 1.5], [.09, .07, 1.26], [.18, .07, 1.5], [.27, .07, 1.26], [.36, .30, 1]]][k % 4].forEach(([d, l, m]) => [392 * m, 494 * m, 588 * m].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t + d); o.frequency.linearRampToValueAtTime(f, t + d + .03); b.type = 'bandpass'; b.frequency.value = 1100; b.Q.value = .8; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime([.17, .12, .07][i], t + d + .012); g.gain.setValueAtTime([.17, .12, .07][i], t + d + l); g.gain.linearRampToValueAtTime(0, t + d + l + .05); o.connect(b).connect(g).connect(fx); o.start(t + d); o.stop(t + d + l + .1); })); },
    bump(k) { if (!on) return; const t = ac.currentTime; osc('sine', 110, t, .22, .5 * k, fx, .002, 48); hiss(t, .14, .22 * k, fx, 900, .8); [523, 787].forEach((f) => osc('triangle', f * (1 + rnd() * .04), t, .3, .035 * k, fx)); },
    /** hammering, then a thud as the new stage settles */
    build() { if (!on) return; const t = ac.currentTime; [0, .17, .34, .62, .79, .96, 1.24, 1.41].forEach((d, i) => { osc('triangle', 610 + (i % 3) * 90, t + d, .07, .17, fx, .001, 240); hiss(t + d, .03, .10, fx, 3000, 1); }); osc('sine', 96, t + 1.72, .4, .5, fx, .003, 44); hiss(t + 1.72, .3, .14, fx, 700, .7); },
    knock() { if (on) osc('triangle', 260 + rnd() * 160, ac.currentTime, .09, .16, fx, .001, 130); },
    splash() { if (on) { hiss(ac.currentTime, .5, .3, fx, 2600, .5, 'bandpass', 700); } },
    flutter() { if (on) for (let i = 0; i < 9; i++) hiss(ac.currentTime + i * .055, .04, .10, fx, 1500 + i * 60, 1.4); },
    moo() { if (!on) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(118, t); o.frequency.linearRampToValueAtTime(150, t + .3); o.frequency.linearRampToValueAtTime(98, t + 1.2); f.type = 'bandpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + .35); f.frequency.linearRampToValueAtTime(300, t + 1.2); f.Q.value = 2.2; env(g, t, .12, .5, 1.1); o.connect(f).connect(g).connect(fx); o.start(t); o.stop(t + 1.5); },
    bark() { if (on) [0, .19].forEach((d) => osc('sawtooth', 420, ac.currentTime + d, .09, .13, fx, .004, 210)); },
    metro(k) { if (on && k > .02) { eng.metro ||= (() => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = G(0, fx); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 320; s.connect(f).connect(g); s.start(); return g; })(); eng.metro.gain.setTargetAtTime(k * .5, ac.currentTime, .2); } else if (eng?.metro) eng.metro.gain.setTargetAtTime(0, ac.currentTime, .4); },
    rain(k) { if (!on) return; eng.rain ||= (() => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = G(0, fx); s.buffer = noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 1400; s.connect(f).connect(g); s.start(); return g; })(); eng.rain.gain.setTargetAtTime(k * .07, ac.currentTime, .8); },
    /** one note of the tune, for calls answered in time */
    note(i) { if (on) { pluck(note([0, 2, 4, 3, 5, 4, 2, 0][i % 8], 1), ac.currentTime, .5, fx); } },
    shift(ok) { if (on) { osc('square', ok ? 150 : 90, ac.currentTime, .07, .10, fx, .002, 60); hiss(ac.currentTime + .03, ok ? .10 : .22, .16, fx, ok ? 2600 : 900, .8); } },
    /** a telephone, twice */
    ring() { if (!on) return; const t = ac.currentTime; for (const a of [0, .42]) for (let i = 0; i < 6; i++) osc('sine', i % 2 ? 980 : 780, t + a + i * .05, .06, .10, fx, .003); },
    ding(i = 0) { if (on) [0, 4, 7].slice(0, 2 + (i > 1)).forEach((s, k) => osc('sine', 660 * 2 ** ((s + i * 2) / 12), ac.currentTime + k * .05, .9, .16, fx, .003)); },
    whoosh(d = .6, k = .2) { if (on) hiss(ac.currentTime, d, k, fx, 400, .6, 'bandpass', 1900); },
    pop() { if (on) osc('sine', 520, ac.currentTime, .09, .12, fx, .002, 880); },
    fanfare() { if (on) [0, 2, 4, 5, 7, 8].forEach((n, i) => pluck(note(n, 1), ac.currentTime + i * .10, .5, fx)); },
  };
  return api;
}

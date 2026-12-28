// Sound: the shot, the whistle of the bullet and the hit, all made in the browser (no audio files).
// Browsers stay silent until the first tap, click or key, so sound starts there unless the visitor muted it.
{
  const cache = new WeakMap(), noise = a => { let b = cache.get(a); if (!b) { b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; cache.set(a, b); } return b; };
  const env = (a, t, peak, up, down) => { const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + up + down); return g; };
  const hiss = (a, o, t, type, f0, f1, q, peak, up, down) => { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = env(a, t, peak, up, down); s.buffer = noise(a); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + up + down); s.connect(f).connect(g).connect(o); s.start(t, Math.random()); s.stop(t + up + down + .05); };
  const tone = (a, o, t, type, f0, f1, peak, up, down) => { const s = a.createOscillator(), g = env(a, t, peak, up, down); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + up + down); s.connect(g).connect(o); s.start(t); s.stop(t + up + down + .05); };
  const make = {
    shot(a, o, t) { hiss(a, o, t, 'highpass', 1800, 900, .5, 1.1, .001, .06); hiss(a, o, t, 'lowpass', 5200, 220, .8, 1.5, .002, .5); tone(a, o, t, 'sine', 170, 42, 1.3, .002, .4); hiss(a, o, t + .05, 'lowpass', 1300, 180, .4, .5, .02, 1.9); hiss(a, o, t + .17, 'bandpass', 900, 320, .7, .24, .01, .5); make.whizz(a, o, t + .07); },
    whizz(a, o, t) { hiss(a, o, t, 'bandpass', 6200, 1300, 9, 2.6, .09, 1.25); tone(a, o, t, 'sine', 3900, 1250, .13, .08, 1.15); },
    hit(a, o, t) { hiss(a, o, t, 'highpass', 2600, 4200, .6, .8, .001, .16); hiss(a, o, t, 'lowpass', 2400, 160, .9, 1.2, .001, .45); tone(a, o, t, 'sine', 210, 48, 1.1, .001, .3); [2310, 3470, 5120, 6890].forEach((f, i) => tone(a, o, t + .012 * i, 'sine', f, f * .985, .1 / (1 + i * .5), .001, .5 - i * .07)); for (let i = 0; i < 9; i++) hiss(a, o, t + .07 + i * .045 + (i % 3) * .013, 'bandpass', 4200 + i * 531 % 3100, 5200, 14, .5 * (1 - i / 11), .001, .06); }
  };
  // more one-shots: a rifle burst, blast, smoke, shield, gun change, thunder, siren, the Warden
  Object.assign(make, {
    gun(a, o, t) { hiss(a, o, t, 'highpass', 2200, 1200, .5, .5, .001, .05); hiss(a, o, t, 'lowpass', 4200, 300, .8, .8, .001, .16); tone(a, o, t, 'sine', 150, 48, .7, .001, .13); hiss(a, o, t + .03, 'lowpass', 1100, 240, .4, .12, .01, .4); },
    ping(a, o, t) { tone(a, o, t, 'triangle', 2600, 2300, .16, .001, .12); hiss(a, o, t, 'bandpass', 5200, 3800, 6, .4, .001, .07); },
    boom(a, o, t) { hiss(a, o, t, 'lowpass', 3000, 70, .7, 1.7, .003, 1.3); tone(a, o, t, 'sine', 95, 26, 1.5, .004, .9); hiss(a, o, t + .08, 'bandpass', 700, 140, .6, .5, .05, 1.8); for (let i = 0; i < 7; i++) hiss(a, o, t + .2 + i * .09, 'bandpass', 2200 + i * 613 % 2600, 1500, 9, .22 * (1 - i / 9), .001, .06); },
    smoke(a, o, t) { tone(a, o, t, 'square', 320, 110, .12, .001, .07); hiss(a, o, t + .05, 'bandpass', 5200, 1500, .8, .5, .12, 2.2); },
    shield(a, o, t) { tone(a, o, t, 'sine', 240, 940, .24, .02, .34); tone(a, o, t, 'triangle', 480, 1880, .07, .02, .4); hiss(a, o, t, 'bandpass', 900, 4200, 3, .3, .05, .35); },
    clack(a, o, t) { for (const [d, f] of [[0, 2100], [.1, 1300], [.17, 2700]]) { hiss(a, o, t + d, 'bandpass', f * 1.6, f, 3, .9, .001, .045); tone(a, o, t + d, 'square', f * .16, f * .1, .1, .001, .035); } },
    thunder(a, o, t) { hiss(a, o, t, 'highpass', 1500, 500, .5, .22, .01, .3); hiss(a, o, t + .05, 'lowpass', 700, 60, .6, 1.1, .12, 3.4); hiss(a, o, t + .7, 'lowpass', 280, 50, .6, .8, .3, 2.6); },
    siren(a, o, t) { for (let i = 0; i < 3; i++) { tone(a, o, t + i * .72, 'sawtooth', 330, 640, .1, .06, .5); tone(a, o, t + i * .72, 'square', 333, 646, .05, .06, .5); } },
    growl(a, o, t) { tone(a, o, t, 'sawtooth', 58, 31, .6, .1, 1.7); tone(a, o, t, 'sawtooth', 61, 33, .5, .1, 1.7); hiss(a, o, t, 'bandpass', 420, 90, 2, .9, .12, 1.7); },
    hurt(a, o, t) { tone(a, o, t, 'sine', 130, 40, 1, .002, .3); hiss(a, o, t, 'lowpass', 900, 120, .8, .8, .002, .3); },
    win(a, o, t) { [294, 370, 440, 587, 740].forEach((f, i) => { tone(a, o, t + i * .11, 'sawtooth', f, f, .11, .01, .5); tone(a, o, t + i * .11, 'triangle', f * 2, f * 2, .08, .01, .4); }); },
    rocket(a, o, t) { tone(a, o, t, 'sine', 900, 3100, .07, .05, .75); hiss(a, o, t, 'bandpass', 1800, 5200, 4, .3, .06, .7); },
    burst(a, o, t) { tone(a, o, t, 'sine', 130, 34, 1.1, .002, .4); hiss(a, o, t, 'lowpass', 2400, 120, .7, 1, .002, .6); for (let i = 0; i < 12; i++) hiss(a, o, t + .25 + i * .06 + (i * 7 % 5) * .012, 'bandpass', 5200 + i * 733 % 2600, 4200, 8, .32 * (1 - i / 14), .001, .035); },
    cracker(a, o, t) { hiss(a, o, t, 'highpass', 1500, 900, .6, .8, .001, .07); hiss(a, o, t, 'lowpass', 2600, 400, .8, .8, .001, .09); tone(a, o, t, 'triangle', 320, 90, .35, .001, .06); },
    letgo(a, o, t) { tone(a, o, t, 'square', 420, 180, .16, .001, .05); hiss(a, o, t, 'bandpass', 2600, 1500, 4, .8, .001, .07); },
    fall(a, o, t) { hiss(a, o, t, 'bandpass', 260, 1900, 1.1, 1.1, 1.5, .5); hiss(a, o, t, 'lowpass', 240, 700, .7, .9, 1.4, .5); },
    land(a, o, t) { tone(a, o, t, 'sine', 110, 32, 1.5, .002, .5); hiss(a, o, t, 'lowpass', 900, 90, .7, 1.4, .002, .5); hiss(a, o, t + .05, 'bandpass', 2400, 700, .8, .4, .02, .7); },
    charge(a, o, t) { tone(a, o, t, 'sawtooth', 120, 720, .1, .4, .25); }
  });
  const pads = {}, LOUD = { gun: 1.7, ping: 3, shield: 3, hurt: 2.6, siren: 1.5, charge: 1.6, win: 1.7, thunder: 1.5 };
  let ac = null, out = null, air = null, want = true; try { want = localStorage.getItem('rs-mute') !== '1'; } catch {}
  const live = () => want && ac?.state === 'running', tell = () => { document.documentElement.classList.toggle('snd-on', !!live()); document.querySelector('#snd')?.setAttribute('aria-pressed', !!live()); };
  const wake = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return Promise.resolve(); if (!ac) { ac = new C(); out = ac.createGain(); out.gain.value = .9; const k = ac.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 8; k.attack.value = .001; out.connect(k).connect(ac.destination); ac.onstatechange = tell; } return ac.resume().then(tell, () => {}); };
  const save = () => { try { localStorage.setItem('rs-mute', want ? '0' : '1'); } catch {} };
  // the air around the bullet: runs while it flies, silent when the page stands still
  const lay = () => { const g = ac.createGain(), s = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), og = ac.createGain(), l = ac.createBiquadFilter(), lg = ac.createGain(); g.gain.value = 0; s.buffer = noise(ac); s.loop = true; f.type = 'bandpass'; f.Q.value = 10; o.type = 'sine'; og.gain.value = .05; l.type = 'lowpass'; l.frequency.value = 480; lg.gain.value = .22; s.connect(f).connect(g); s.connect(l).connect(lg).connect(g); o.connect(og).connect(g); g.connect(out); s.start(); o.start(); return { g, f, o }; };
  // ---------- rain, drone hum and music: they run on their own and only their loudness changes ----------
  const bus = {}, chan = (n, build) => bus[n] ||= (() => { const g = ac.createGain(); g.gain.value = 0; g.connect(out); build(g); return g; })();
  const level = (n, v, build, k = .4) => { if (!live() || !bus[n] && v < .01) return; chan(n, build).gain.setTargetAtTime(v, ac.currentTime, k); };
  const rainy = g => { const s = ac.createBufferSource(), h = ac.createBiquadFilter(), l = ac.createBiquadFilter(); s.buffer = noise(ac); s.loop = true; h.type = 'highpass'; h.frequency.value = 900; l.type = 'lowpass'; l.frequency.value = 6500; s.connect(h).connect(l).connect(g); s.start(); };
  const hummy = g => { for (const [f, v] of [[92, .5], [139, .35], [187, .22], [371, .1]]) { const o = ac.createOscillator(), q = ac.createGain(), w = ac.createOscillator(), d = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; q.gain.value = v * .3; w.frequency.value = 5 + f / 60; d.gain.value = f * .018; w.connect(d).connect(o.frequency); const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 900; o.connect(l).connect(q).connect(g); o.start(); w.start(); } };
  const hums = {}; let mood = .3, step = 0, at = 0, tick = 0;
  const NOTE = [36.7, 36.7, 36.7, 43.65, 36.7, 36.7, 38.9, 34.65], bar = () => { // a pulse, then drums, then a tense line, as the mood rises
    if (!live()) { at = 0; return; } const g = chan('music', () => {}), S = 60 / 104 / 4; if (at < ac.currentTime) at = ac.currentTime + .06;
    while (at < ac.currentTime + .28) { const i = step % 16, b = NOTE[(step >> 4) % 8], t = at; step++; at += S;
      if (i % 2 === 0 || mood > .65) { const s = ac.createOscillator(), f = ac.createBiquadFilter(), e = env(ac, t, i % 4 ? .34 : .6, .006, S * 1.5); s.type = 'sawtooth'; s.frequency.value = b * 2; f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(180 + mood * 900, t); f.frequency.exponentialRampToValueAtTime(110, t + S * 1.4); s.connect(f).connect(e).connect(g); s.start(t); s.stop(t + S * 2); }
      if (mood > .4 && (i === 0 || i === 6 || i === 10)) tone(ac, g, t, 'sine', 120, 38, 1.1, .002, .26);
      if (mood > .4 && (i === 4 || i === 12)) { hiss(ac, g, t, 'bandpass', 1900, 900, .7, .7, .001, .16); tone(ac, g, t, 'triangle', 190, 90, .4, .001, .12); }
      if (mood > .55 && i % 2) hiss(ac, g, t, 'highpass', 7000, 8000, .6, .13, .001, .04);
      if (mood > .85 && (i === 0 || i === 3 || i === 6 || i === 11)) tone(ac, g, t, 'square', b * (i === 11 ? 8.48 : i === 6 ? 9.5 : 8), b * 8, .1, .01, S * 1.6);
      if (i === 0 && (step >> 4) % 2) for (const m of [4, 4.76, 6]) tone(ac, g, t, 'triangle', b * m, b * m, .1, .5, S * 26); } };
  setInterval(() => { if (document.hidden) { if (live()) for (const n in bus) bus[n].gain.setTargetAtTime(0, ac.currentTime, .05); return; } bar(); level('music', .17, () => {}, .8); level('hum', Math.min(.95, Object.values(hums).reduce((a, b) => a + b, 0)), hummy, .18); if (tick++ % 4 === 0) level('rain', drip, rainy, .7); }, 110); let drip = 0;
  window.Sfx = { make, live, get ctx() { return ac; }, get out() { return out; },
    play(n) { if (!live()) return; let o = out; const v = LOUD[n]; if (v) { o = pads[n]; if (!o) { o = pads[n] = ac.createGain(); o.gain.value = v; o.connect(out); } } make[n](ac, o, ac.currentTime + .005); },
    fly(level, hz) { if (!live() || !air && level < .02) return; air ||= lay(); const t = ac.currentTime; air.g.gain.setTargetAtTime(level * .9, t, level > .02 ? .04 : .14); air.f.frequency.setTargetAtTime(hz, t, .05); air.o.frequency.setTargetAtTime(hz * .82, t, .05); },
    rain(v) { drip = v; }, hum(who, v) { hums[who] = v; }, mood(v) { mood = v; },
    on() { want = true; save(); return wake(); }, off() { want = false; save(); if (ac) { air?.g.gain.setTargetAtTime(0, ac.currentTime, .02); for (const n in bus) bus[n].gain.setTargetAtTime(0, ac.currentTime, .02); } tell(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) air?.g.gain.setTargetAtTime(0, ac.currentTime, .02); });
  for (const e of ['click', 'touchend', 'keydown']) addEventListener(e, v => { if (want && !live() && !v.target.closest?.('#snd,#hear')) wake(); }, { passive: true });
}

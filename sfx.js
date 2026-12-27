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
  let ac = null, out = null, air = null, want = true; try { want = localStorage.getItem('rs-mute') !== '1'; } catch {}
  const live = () => want && ac?.state === 'running', tell = () => { document.documentElement.classList.toggle('snd-on', !!live()); document.querySelector('#snd')?.setAttribute('aria-pressed', !!live()); };
  const wake = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return Promise.resolve(); if (!ac) { ac = new C(); out = ac.createGain(); out.gain.value = .9; const k = ac.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 8; k.attack.value = .001; out.connect(k).connect(ac.destination); ac.onstatechange = tell; } return ac.resume().then(tell, () => {}); };
  const save = () => { try { localStorage.setItem('rs-mute', want ? '0' : '1'); } catch {} };
  // the air around the bullet: runs while it flies, silent when the page stands still
  const lay = () => { const g = ac.createGain(), s = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), og = ac.createGain(), l = ac.createBiquadFilter(), lg = ac.createGain(); g.gain.value = 0; s.buffer = noise(ac); s.loop = true; f.type = 'bandpass'; f.Q.value = 10; o.type = 'sine'; og.gain.value = .05; l.type = 'lowpass'; l.frequency.value = 480; lg.gain.value = .22; s.connect(f).connect(g); s.connect(l).connect(lg).connect(g); o.connect(og).connect(g); g.connect(out); s.start(); o.start(); return { g, f, o }; };
  window.Sfx = { make, live, get ctx() { return ac; }, get out() { return out; },
    play(n) { if (live()) make[n](ac, out, ac.currentTime + .005); },
    fly(level, hz) { if (!live() || !air && level < .02) return; air ||= lay(); const t = ac.currentTime; air.g.gain.setTargetAtTime(level * .9, t, level > .02 ? .04 : .14); air.f.frequency.setTargetAtTime(hz, t, .05); air.o.frequency.setTargetAtTime(hz * .82, t, .05); },
    on() { want = true; save(); return wake(); }, off() { want = false; save(); air?.g.gain.setTargetAtTime(0, ac.currentTime, .02); tell(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) air?.g.gain.setTargetAtTime(0, ac.currentTime, .02); });
  for (const e of ['click', 'touchend', 'keydown']) addEventListener(e, v => { if (want && !live() && !v.target.closest?.('#snd,#hear')) wake(); }, { passive: true });
}

// Procedural WebAudio: engine hum, spray hiss, scoop splash, warning tones. M mutes.
export function createAudioEngine() {
  let ctx = null, engine = null, muted = false;
  function ensure() {
    if (ctx || typeof AudioContext === 'undefined') return;
    ctx = new AudioContext();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 72;
    const gain = ctx.createGain(); gain.gain.value = 0.025;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engine.connect(filter).connect(gain).connect(ctx.destination); engine.start();
  }
  function blip(freq, dur = 0.12, type = 'sine', vol = 0.06) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    start: ensure,
    setThrottle(t) { if (engine && !muted) engine.frequency.value = 58 + t * 74; },
    spray() { blip(880, 0.08, 'triangle', 0.03); },
    scoop() { blip(330, 0.25, 'sine', 0.07); blip(495, 0.3, 'sine', 0.05); },
    warn() { blip(196, 0.22, 'square', 0.045); },
    good() { blip(659, 0.14); setTimeout(() => blip(988, 0.2), 110); },
    toggleMute() { muted = !muted; if (engine) engine.frequency.value = muted ? 0 : 80; return muted; },
    get muted() { return muted; },
  };
}

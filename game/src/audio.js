// audio.js — all sound effects are synthesised with WebAudio, no audio files.
// One clear job: tiny synth blips (kick, whistle, cheer, click, horn).
export function createAudio() {
  let ctx = null;
  let muted = false;
  let cheerNodes = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    click() { tone(660, 0.06, 'square', 0.08); },
    kick(power = 0.5) {
      noise(0.09, 0.25 + power * 0.3, 900);
      tone(120, 0.1, 'sine', 0.3 + power * 0.3, 55);
    },
    pass() { noise(0.06, 0.16, 1400); tone(220, 0.07, 'sine', 0.12, 140); },
    bounce() { tone(180, 0.05, 'sine', 0.1, 90); },
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i++) {
        setTimeout(() => tone(2350, 0.28, 'square', 0.1), i * 340);
      }
    },
    cheer() {
      noise(1.6, 0.4, 2400);
      tone(523, 0.5, 'triangle', 0.08, 784);
    },
    goalHorn() {
      tone(196, 0.9, 'sawtooth', 0.14, 196);
      tone(294, 0.9, 'sawtooth', 0.1, 294);
      setTimeout(() => this.cheer(), 120);
    },
    startCrowd() {
      const c = ensure();
      if (!c || muted || cheerNodes) return;
      const len = c.sampleRate;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 700;
      f.Q.value = 0.6;
      const g = c.createGain();
      g.gain.value = 0.035;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
      cheerNodes = { src, g };
    },
    setCrowdExcite(level) {
      if (cheerNodes) cheerNodes.g.gain.value = 0.035 + level * 0.12;
    },
  };
}

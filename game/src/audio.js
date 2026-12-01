// Emberwood — every sound is synthesized with WebAudio, no audio files.
// One job: short named effects (chop, pickup, craft, eat, hurt, howl) plus a
// crackling fire bed whose loudness follows the nearest campfire.
export function createAudio() {
  const bank = {
    ctx: null,
    fireGain: null,
    fireLevel: 0,
    muted: false,
  };

  function ensureContext() {
    if (bank.ctx) return bank.ctx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      bank.ctx = new Ctx();
    } catch {
      return null;
    }
    return bank.ctx;
  }

  /** Call from any real user gesture so the browser lets sound play. */
  function unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (bank.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    } catch {
      // Sound is garnish; a failed blip never breaks the game.
    }
  }

  function noiseBurst(duration, volume, filterFreq) {
    if (bank.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
    } catch {
      // Ignore audio failures.
    }
  }

  /** Start the looping fire crackle; call setFireLevel each frame. */
  function startFireBed() {
    const ctx = ensureContext();
    if (!ctx || bank.fireGain) return;
    try {
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        // Brown-ish noise: a slow random walk reads as a fire bed.
        last = (last + (Math.random() * 2 - 1) * 0.08) * 0.985;
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      bank.fireGain = ctx.createGain();
      bank.fireGain.gain.value = 0;
      source.connect(filter).connect(bank.fireGain).connect(ctx.destination);
      source.start();
    } catch {
      bank.fireGain = null;
    }
  }

  function setFireLevel(level) {
    bank.fireLevel = level;
    if (bank.fireGain && bank.ctx) {
      bank.fireGain.gain.setTargetAtTime(level * 0.14, bank.ctx.currentTime, 0.4);
    }
  }

  return {
    unlock,
    startFireBed,
    setFireLevel,
    chop: () => { noiseBurst(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.25, 70); },
    pickup: () => tone(620, 0.12, 'sine', 0.22, 940),
    craft: () => { tone(330, 0.1, 'square', 0.14); setTimeout(() => tone(495, 0.14, 'square', 0.14), 90); },
    eat: () => { tone(300, 0.09, 'sine', 0.25, 520); setTimeout(() => tone(420, 0.1, 'sine', 0.2, 640), 110); },
    hurt: () => { tone(220, 0.25, 'sawtooth', 0.25, 90); noiseBurst(0.15, 0.3, 500); },
    swing: () => noiseBurst(0.12, 0.16, 1800),
    wolfDie: () => tone(180, 0.5, 'sawtooth', 0.2, 50),
    howl: () => { tone(520, 0.9, 'sine', 0.12, 780); setTimeout(() => tone(780, 0.7, 'sine', 0.09, 520), 350); },
    dawn: () => { tone(392, 0.3, 'sine', 0.15); setTimeout(() => tone(523, 0.4, 'sine', 0.15), 220); },
    bird: () => { tone(2400, 0.09, 'sine', 0.05, 3100); setTimeout(() => tone(2800, 0.07, 'sine', 0.04, 2200), 120); },
    click: () => tone(700, 0.06, 'sine', 0.15, 900),
    gameOver: () => { tone(330, 0.5, 'triangle', 0.2, 165); setTimeout(() => tone(220, 0.8, 'triangle', 0.18, 110), 400); },
  };
}

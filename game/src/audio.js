// Synthesised sounds, no audio files: a soft pluck for planting, a patter for
// watering, a chime for harvest, a ding for coins, and a little arpeggio when
// the day ends. Everything is made with one oscillator and a gain envelope.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') void context.resume();
    return context;
  }

  /** One short tone: frequency, seconds, shape and loudness. */
  function tone(freq, seconds, type, gain) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const now = ctx.currentTime;
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  }

  /** A patter of short noise bursts, like water falling on soil. */
  function patter() {
    const ctx = ensure();
    if (ctx === null || muted) return;
    for (let i = 0; i < 6; i += 1) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 900 + Math.random() * 700;
      const now = ctx.currentTime + i * 0.05;
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.connect(amp).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    plant() { tone(320, 0.12, 'triangle', 0.12); tone(480, 0.1, 'triangle', 0.07); },
    water() { patter(); },
    harvest() { tone(660, 0.14, 'sine', 0.12); tone(880, 0.2, 'sine', 0.1); },
    coin() { tone(990, 0.1, 'square', 0.05); tone(1320, 0.16, 'square', 0.05); },
    dayEnd() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.09), i * 90)); },
    season() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.09), i * 110)); },
    error() { tone(160, 0.15, 'sawtooth', 0.05); },
  };
}

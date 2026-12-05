/**
 * Pure Web Audio API ethereal sound synthesizer for The Astral Whale City.
 * Zero external files required.
 */
export function createAudioEngine() {
  let ctx = null;
  let enabled = false;
  let masterGain = null;
  let ambientNode = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);
      setupAmbientOcean();
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  function setupAmbientOcean() {
    // Filtered pink-ish noise for gentle starlit sea breeze
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.14;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.22;

    noise.connect(filter);
    filter.connect(ambGain);
    ambGain.connect(masterGain);
    noise.start();
    ambientNode = noise;
  }

  function toggle() {
    ensureContext();
    enabled = !enabled;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(enabled ? 0.55 : 0.0, now, 0.25);
    return enabled;
  }

  function playTone(freq, duration = 1.2, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
    if (!enabled || !ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playWhaleSong() {
    if (!enabled) return;
    playTone(138, 2.4, 'sine', 0.22, 184, 0);
    playTone(207, 2.6, 'triangle', 0.09, 165, 0.25);
    playTone(276, 1.9, 'sine', 0.07, 220, 0.5);
  }

  function playCrystalArpeggio() {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => playTone(n, 1.3, 'sine', 0.11, null, i * 0.09));
  }

  function playBell() {
    if (!enabled) return;
    playTone(440, 2.0, 'sine', 0.16, null, 0);
    playTone(880, 1.6, 'triangle', 0.07, null, 0.02);
    playTone(1320, 1.1, 'sine', 0.04, null, 0.04);
  }

  function playWaterDrop() {
    if (!enabled) return;
    const base = 420 + Math.random() * 240;
    playTone(base, 0.45, 'sine', 0.14, base * 1.48, 0);
  }

  function playChime() {
    if (!enabled) return;
    const notes = [587.33, 739.99, 880.0];
    notes.forEach((n, i) => playTone(n, 0.9, 'sine', 0.12, null, i * 0.07));
  }

  function playCatPurrChime() {
    if (!enabled) return;
    playTone(698.46, 0.35, 'triangle', 0.11, 932.33, 0);
    playTone(1046.5, 0.55, 'sine', 0.1, 880, 0.14);
  }

  function playFestivalFanfare() {
    if (!enabled) return;
    playWhaleSong();
    const chord = [523.25, 659.25, 783.99, 987.77, 1318.5, 1567.98];
    chord.forEach((n, i) => playTone(n, 2.4, 'sine', 0.11, null, i * 0.12));
  }

  return {
    toggle,
    isEnabled: () => enabled,
    playWhaleSong,
    playCrystalArpeggio,
    playBell,
    playWaterDrop,
    playChime,
    playCatPurrChime,
    playFestivalFanfare
  };
}

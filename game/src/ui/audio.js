// Sound made on the spot with Web Audio (no files): the plop of a lure, the splash of a fish,
// the tick of the reel, the twang of a snapped line and the coin chime of a sale.
// It starts on the first key or click, as browsers require, and M mutes it.

export function createAudio() {
  let ac = null;
  let muted = false;
  function ready() {
    if (muted) return null;
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ac = new Ctx();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function noise(duration, freq, gain) {
    const a = ready();
    if (!a) return;
    const buffer = a.createBuffer(1, Math.floor(a.sampleRate * duration), a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const src = a.createBufferSource();
    src.buffer = buffer;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = a.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(a.destination);
    src.start();
  }
  function tone(freq, duration, gain, type = 'sine', slide = 0) {
    const a = ready();
    if (!a) return;
    const osc = a.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + duration);
    const g = a.createGain();
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + duration);
    osc.connect(g).connect(a.destination);
    osc.start();
    osc.stop(a.currentTime + duration);
  }
  return {
    unlock: ready,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(cue) {
      if (cue === 'plop') { noise(0.18, 900, 0.35); tone(420, 0.12, 0.12, 'sine', -200); }
      else if (cue === 'nibble') tone(660, 0.06, 0.05, 'triangle');
      else if (cue === 'bite') { noise(0.25, 1400, 0.4); tone(300, 0.2, 0.15, 'sine', -150); }
      else if (cue === 'hook') { tone(180, 0.15, 0.25, 'square', 120); noise(0.3, 2000, 0.4); }
      else if (cue === 'tick') tone(2200, 0.025, 0.04, 'square');
      else if (cue === 'splash') noise(0.45, 1800, 0.5);
      else if (cue === 'snap') { tone(900, 0.35, 0.2, 'sawtooth', -700); noise(0.2, 3000, 0.3); }
      else if (cue === 'land') { noise(0.5, 1500, 0.5); [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.25, 0.12, 'triangle'), 120 + i * 90)); }
      else if (cue === 'warn') tone(220, 0.25, 0.12, 'triangle', -60);
    },
  };
}

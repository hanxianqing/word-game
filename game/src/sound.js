// Tiny sounds, synthesized with WebAudio — no audio files, no network.
let audioContext = null;
let muted = false;

function context() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

/** One short blip at a frequency, for a given length in seconds. */
export function blip(frequency = 660, length = 0.07, type = 'sine', volume = 0.08) {
  if (muted) return;
  const ctx = context();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + length);
}

export const sounds = {
  pick() { blip(520, 0.05); },
  unpick() { blip(360, 0.05); },
  score() { blip(660, 0.07); setTimeout(() => blip(880, 0.09), 70); },
  hot() { blip(990, 0.08, 'triangle'); setTimeout(() => blip(1320, 0.1, 'triangle'), 80); },
  bad() { blip(180, 0.12, 'sawtooth', 0.05); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.12), i * 110)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.14), i * 130)); },
};

export function setMuted(value) { muted = value; }

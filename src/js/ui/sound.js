/* ui/sound.js — synthesised sound effects. */

let context = null;
let enabled = true;

export function setSoundEnabled(value) {
  enabled = Boolean(value);
}

export function isSoundEnabled() {
  return enabled;
}

function audioContext() {
  if (context) return context;
  const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

function blip({ frequency, duration = 0.08, type = 'sine', gain = 0.045 }) {
  if (!enabled) return;
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const oscillator = ctx.createOscillator();
  const amplifier = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.connect(amplifier);
  amplifier.connect(ctx.destination);
  const now = ctx.currentTime;
  amplifier.gain.setValueAtTime(gain, now);
  amplifier.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export function playFlip() {
  blip({ frequency: 430, duration: 0.07, gain: 0.04 });
}

export function playMatch() {
  blip({ frequency: 660, duration: 0.09, gain: 0.05 });
  setTimeout(() => blip({ frequency: 880, duration: 0.11, gain: 0.045 }), 95);
}

export function playMiss() {
  blip({ frequency: 196, duration: 0.13, type: 'triangle', gain: 0.035 });
}

export function playWin() {
  [523, 659, 784, 1047].forEach((frequency, i) => {
    setTimeout(() => blip({ frequency, duration: 0.15, gain: 0.05 }), i * 115);
  });
}

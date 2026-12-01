// Verdant Acres — tiny WebAudio synth. No audio files, no network: every
// sound is an oscillator envelope started on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
  if (ctx && m) ctx.suspend();
  if (ctx && !m) ctx.resume();
}

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.06, 'sine', 0.12); },
  plant() { tone(320, 0.12, 'triangle', 0.16, 0, 520); tone(520, 0.1, 'sine', 0.1, 0.06); },
  water() { tone(900, 0.18, 'sine', 0.1, 0, 300); tone(700, 0.16, 'sine', 0.08, 0.08, 240); },
  harvest() { tone(523, 0.09, 'triangle', 0.16); tone(659, 0.09, 'triangle', 0.16, 0.07); tone(784, 0.14, 'triangle', 0.18, 0.14); },
  coin() { tone(988, 0.08, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, 0.07); },
  error() { tone(180, 0.16, 'sawtooth', 0.1, 0, 120); },
  spray() { tone(1400, 0.12, 'sawtooth', 0.05, 0, 500); },
  shovel() { tone(220, 0.1, 'triangle', 0.14, 0, 90); },
  day() { tone(392, 0.12, 'sine', 0.12); tone(523, 0.12, 'sine', 0.12, 0.1); tone(659, 0.2, 'sine', 0.12, 0.2); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.13)); },
};

// All sound is synthesised with the Web Audio API — no audio files, no
// network. Every call is guarded, so the game is silent (never broken)
// before the first user gesture or in the screenshot scenes.
let ctx = null;
let muted = false;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.32;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, endFreq, dur, type, vol, when = 0) {
  if (!ctx || muted || !master) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted || !master) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  shoot() {
    tone(720, 340, 0.07, 'square', 0.05);
  },
  explosion(big) {
    noise(big ? 0.45 : 0.25, big ? 0.5 : 0.3, big ? 900 : 1400);
    tone(big ? 160 : 220, 40, big ? 0.4 : 0.25, 'sawtooth', 0.22);
  },
  shard(combo) {
    const base = 660 + Math.min(combo, 24) * 28;
    tone(base, base * 1.5, 0.12, 'sine', 0.14);
    tone(base * 2, base * 2.4, 0.08, 'sine', 0.05, 0.03);
  },
  graze() {
    tone(1180, 1560, 0.09, 'triangle', 0.12);
  },
  dash() {
    noise(0.14, 0.16, 2600);
    tone(300, 900, 0.14, 'sine', 0.1);
  },
  hit() {
    noise(0.3, 0.4, 700);
    tone(110, 45, 0.35, 'sawtooth', 0.3);
  },
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.12, i * 0.07));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.28, 'triangle', 0.16, i * 0.16));
  },
  start() {
    [262, 392, 523, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.1, i * 0.06));
  },
};

// Lazy Web Audio API synthesizer for cute pet chirps, obstacle alerts, and Mambo jingles.

let audioCtx = null;

function ensureCtx() {
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(freq = 880, durationSec = 0.09, type = 'sine', gainLevel = 0.08) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(gainLevel, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playPetChirp(enabled = true) {
  if (!enabled) return;
  playTone(980, 0.07, 'triangle', 0.07);
  setTimeout(() => playTone(1320, 0.09, 'triangle', 0.07), 75);
}

export function playAlertBeep(enabled = true) {
  if (!enabled) return;
  playTone(620, 0.11, 'square', 0.05);
}

export function playMamboJingle(enabled = true) {
  if (!enabled) return;
  const notes = [659, 784, 987, 1318];
  notes.forEach((f, idx) => {
    setTimeout(() => playTone(f, 0.08, 'triangle', 0.065), idx * 95);
  });
}

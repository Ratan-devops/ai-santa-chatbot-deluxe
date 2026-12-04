let audioCtx = null;
let ambientNodes = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playNote(ctx, freq, startOffset, duration, gainPeak = 0.04) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playWishSendChime(enabled) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playNote(ctx, 783.99, 0, 0.22, 0.035);
    playNote(ctx, 1046.5, 0.09, 0.3, 0.04);
  } catch {
    // ignore
  }
}

export function playSantaReplyChime(enabled) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playNote(ctx, 659.25, 0, 0.22, 0.03);
    playNote(ctx, 783.99, 0.09, 0.25, 0.035);
    playNote(ctx, 1046.5, 0.18, 0.42, 0.04);
  } catch {
    // ignore
  }
}

/**
 * Starts a soft warm winter chord ambient pad using Web Audio oscillators.
 */
export function startAmbientSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx || ambientNodes) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.022, ctx.currentTime + 1.2);
    master.connect(ctx.destination);

    // Warm Cmaj9 soft winter chord (C4, E4, G4, D5)
    const freqs = [261.63, 329.63, 392.0, 587.33];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, ctx.currentTime);
      osc.connect(filter);
      filter.connect(master);
      osc.start();
      return osc;
    });

    ambientNodes = { ctx, master, oscs };
  } catch {
    // ignore
  }
}

export function stopAmbientSound() {
  if (!ambientNodes) return;
  try {
    const { ctx, master, oscs } = ambientNodes;
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
    }, 380);
  } catch {
    // ignore
  } finally {
    ambientNodes = null;
  }
}

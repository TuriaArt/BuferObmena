let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = 0.6;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume * 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function configureSound(isEnabled: boolean, vol: number) {
  enabled = isEnabled;
  volume = vol;
  if (master && ctx) {
    master.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)) * 0.5, ctx.currentTime, 0.05);
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, peak: number, endFreq?: number) {
  const c = ensureCtx();
  if (!c || !master) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(start: number, dur: number, filterFreq: number, peak: number, sweepTo?: number) {
  const c = ensureCtx();
  if (!c || !master) return;
  const t0 = c.currentTime + start;
  const bufferSize = Math.floor(c.sampleRate * dur);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sounds = {
  copy() {
    if (!enabled) return;
    // Crystal water-drop chime
    tone(1318.5, 0, 0.22, 'sine', 0.28, 1760);
    tone(2637, 0.02, 0.18, 'sine', 0.09);
    tone(2349.3, 0.07, 0.34, 'sine', 0.2);
  },
  incoming() {
    if (!enabled) return;
    tone(1174.66, 0, 0.25, 'sine', 0.16);
    tone(1567.98, 0.08, 0.38, 'sine', 0.14);
  },
  pin() {
    if (!enabled) return;
    tone(880, 0, 0.1, 'triangle', 0.18, 1320);
    tone(1760, 0.035, 0.16, 'sine', 0.12);
  },
  click() {
    if (!enabled) return;
    tone(1600, 0, 0.035, 'sine', 0.07, 900);
  },
  clear() {
    if (!enabled) return;
    noiseBurst(0, 0.48, 2400, 0.14, 350);
    tone(880, 0, 0.35, 'sine', 0.12, 330);
  },
  shutter() {
    if (!enabled) return;
    noiseBurst(0, 0.055, 4200, 0.4);
    noiseBurst(0.085, 0.09, 2800, 0.35);
    tone(2400, 0, 0.04, 'triangle', 0.08, 1200);
  },
  open() {
    if (!enabled) return;
    tone(523.25, 0, 0.22, 'sine', 0.09, 783.99);
    noiseBurst(0, 0.25, 1200, 0.05, 3000);
  },
};

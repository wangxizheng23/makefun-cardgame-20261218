// Tiny Web Audio synth: every sound is generated from oscillators and noise buffers.
// No audio files, no network. The context is created lazily on the first user gesture.

import { STORAGE_KEY_MUTE } from './config.js';

const SUIT_NOTES = {
  ember: [330, 440],
  wave: [392, 523],
  leaf: [440, 587],
  star: [587, 784],
};

export class Sfx {
  constructor() {
    this.muted = false;
    this.ctx = null;
    try {
      this.muted = localStorage.getItem(STORAGE_KEY_MUTE) === '1';
    } catch {
      this.muted = false;
    }
  }

  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }

  toggle() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_KEY_MUTE, this.muted ? '1' : '0');
    } catch {
      // storage unavailable: mute still applies for this session
    }
    if (!this.muted) this.click();
    return this.muted;
  }

  tone(freq, dur, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (opts.delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t0 + dur);
    }
    const vol = opts.vol ?? 0.1;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  noise(dur, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (opts.delay || 0);
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filter || 1400, t0);
    if (opts.filterTo) filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.filterTo), t0 + dur);
    const gain = ctx.createGain();
    const vol = opts.vol ?? 0.12;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  }

  click() {
    this.tone(620, 0.06, { type: 'square', vol: 0.05, slideTo: 880 });
  }

  hover() {
    this.tone(880, 0.035, { type: 'sine', vol: 0.025 });
  }

  card(suit, enemy = false) {
    const notes = SUIT_NOTES[suit] || [440, 587];
    const base = enemy ? 0.72 : 1;
    this.tone(notes[0] * base, 0.11, { type: 'triangle', vol: 0.075 });
    this.tone(notes[1] * base, 0.14, { type: 'triangle', vol: 0.06, delay: 0.05 });
  }

  damage(amount = 1) {
    const heavy = amount >= 8;
    this.noise(heavy ? 0.24 : 0.12, { vol: heavy ? 0.16 : 0.1, filter: heavy ? 1800 : 1100, filterTo: 220 });
    this.tone(heavy ? 170 : 220, heavy ? 0.24 : 0.12, { type: 'sawtooth', vol: 0.08, slideTo: 55 });
  }

  block() {
    this.tone(300, 0.07, { type: 'square', vol: 0.05 });
  }

  shield() {
    this.tone(420, 0.09, { type: 'sine', vol: 0.06, slideTo: 640 });
    this.tone(640, 0.12, { type: 'triangle', vol: 0.04, delay: 0.05 });
  }

  heal() {
    this.tone(440, 0.13, { type: 'sine', vol: 0.06 });
    this.tone(554, 0.13, { type: 'sine', vol: 0.06, delay: 0.07 });
    this.tone(659, 0.18, { type: 'sine', vol: 0.06, delay: 0.14 });
  }

  curse() {
    this.tone(180, 0.16, { type: 'square', vol: 0.04, slideTo: 120 });
    this.tone(150, 0.18, { type: 'sawtooth', vol: 0.03, delay: 0.06, slideTo: 95 });
  }

  combo() {
    this.tone(523, 0.08, { type: 'triangle', vol: 0.07 });
    this.tone(659, 0.09, { type: 'triangle', vol: 0.07, delay: 0.06 });
    this.tone(988, 0.16, { type: 'triangle', vol: 0.07, delay: 0.12 });
  }

  energy() {
    this.tone(740, 0.09, { type: 'sine', vol: 0.06, slideTo: 1100 });
  }

  endTurn() {
    this.tone(494, 0.1, { type: 'triangle', vol: 0.06 });
    this.tone(370, 0.16, { type: 'triangle', vol: 0.06, delay: 0.08 });
  }

  enemyTurn() {
    this.tone(196, 0.16, { type: 'sawtooth', vol: 0.04 });
    this.tone(147, 0.2, { type: 'sawtooth', vol: 0.04, delay: 0.1 });
  }

  reward() {
    [523, 659, 784, 1047].forEach((f, i) => {
      this.tone(f, 0.18, { type: 'triangle', vol: 0.07, delay: i * 0.09 });
    });
  }

  pick() {
    this.tone(784, 0.1, { type: 'triangle', vol: 0.07 });
    this.tone(1047, 0.16, { type: 'triangle', vol: 0.07, delay: 0.07 });
  }

  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      this.tone(f, 0.3, { type: 'triangle', vol: 0.08, delay: i * 0.11 });
    });
    this.tone(1319, 0.55, { type: 'sine', vol: 0.06, delay: 0.55 });
  }

  lose() {
    [392, 330, 262, 196].forEach((f, i) => {
      this.tone(f, 0.34, { type: 'sawtooth', vol: 0.05, delay: i * 0.16, slideTo: f * 0.86 });
    });
  }

  pause() {
    this.tone(523, 0.08, { type: 'sine', vol: 0.05 });
    this.tone(392, 0.1, { type: 'sine', vol: 0.05, delay: 0.07 });
  }

  error() {
    this.tone(140, 0.11, { type: 'square', vol: 0.05, slideTo: 110 });
  }
}

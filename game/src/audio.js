// audio.js — tiny synthesised sound effects for Verdant Acres.
// Every sound is a WebAudio oscillator, so the game ships no audio files.
// The context is created lazily on the first user gesture; headless or
// muted runs simply stay silent and never throw.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create (or reuse) the audio context. Safe to call before any gesture. */
  ensure() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
    }
    return this.ctx;
  }

  /** One short tone: frequency slide from `from` to `to` over `dur` seconds. */
  tone(from, to, dur, type, gain) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
      g.gain.setValueAtTime(gain || 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {
      // Audio is decoration; a failure must never break the game.
    }
  }

  /** A soft thud when a seed goes into the soil. */
  plant() {
    this.tone(320, 140, 0.12, 'triangle', 0.09);
  }

  /** A falling splash while the watering can pours. */
  water() {
    this.tone(900, 300, 0.25, 'sine', 0.06);
    this.tone(1400, 500, 0.18, 'sine', 0.04);
  }

  /** A bright pop when a crop is picked. */
  harvest() {
    this.tone(520, 780, 0.1, 'square', 0.05);
    this.tone(780, 1040, 0.12, 'square', 0.05);
  }

  /** Two-note chime when coins arrive at market. */
  coin() {
    this.tone(880, 880, 0.08, 'sine', 0.07);
    setTimeout(() => this.tone(1318, 1318, 0.14, 'sine', 0.07), 90);
  }

  /** A low buzz for a failed action (no seeds, can empty, ...). */
  error() {
    this.tone(160, 110, 0.15, 'sawtooth', 0.05);
  }

  /** A gentle rising arpeggio when a day ends. */
  dayEnd() {
    this.tone(440, 440, 0.1, 'triangle', 0.06);
    setTimeout(() => this.tone(554, 554, 0.1, 'triangle', 0.06), 100);
    setTimeout(() => this.tone(659, 659, 0.16, 'triangle', 0.06), 200);
  }

  /** A rustle when a weed is pulled out. */
  weed() {
    this.tone(220, 90, 0.14, 'triangle', 0.07);
  }
}

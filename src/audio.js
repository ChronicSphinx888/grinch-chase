// Self-contained Web Audio API sound effects (zero external assets)

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuffer = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) this.unlock();
    return this.muted;
  }

  _ready() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    return true;
  }

  _createNoiseBuffer() {
    const len = this.ctx.sampleRate * 0.4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buf;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.14, delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, filterFreq, q = 1.0, gainPeak = 0.08, delay = 0, filterType = 'bandpass') {
    if (!this._ready() || !this._noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  step() {
    this._noise(0.06, 950 + Math.random() * 450, 1.4, 0.032, 0, 'bandpass');
  }

  dash() {
    this._noise(0.24, 1500, 0.8, 0.09, 0, 'highpass');
    this._tone(240, 620, 0.22, 'triangle', 0.11);
    this._tone(480, 980, 0.18, 'sine', 0.06, 0.04);
  }

  throwSnowball() {
    this._noise(0.12, 2200, 1.2, 0.07, 0, 'bandpass');
    this._tone(520, 260, 0.11, 'triangle', 0.07);
  }

  snowballHit() {
    this._noise(0.18, 1200, 0.9, 0.12, 0, 'bandpass');
    this._tone(740, 320, 0.12, 'square', 0.07);
    this._tone(980, 1320, 0.14, 'sine', 0.09, 0.06);
  }

  tagGrinch() {
    // Festive celebratory bell chord + comic boing
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(n, n * 1.01, 0.28, 'triangle', 0.12, i * 0.045);
    });
    this._tone(260, 680, 0.16, 'sawtooth', 0.055);
    this._noise(0.16, 1800, 0.9, 0.07, 0, 'bandpass');
  }

  pickupPresent() {
    this._tone(659.25, 659.25, 0.1, 'sine', 0.11, 0);
    this._tone(880, 880, 0.12, 'sine', 0.11, 0.07);
    this._tone(1174.66, 1174.66, 0.22, 'triangle', 0.12, 0.14);
  }

  pickupCocoa() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, i) => {
      this._tone(n, n * 1.02, 0.18, 'triangle', 0.09, i * 0.05);
    });
  }

  pickupSnowballs() {
    this._noise(0.14, 2400, 1.8, 0.06, 0, 'bandpass');
    this._tone(600, 900, 0.12, 'sine', 0.08);
    this._tone(820, 1120, 0.12, 'sine', 0.08, 0.06);
  }

  grinchLaugh() {
    const pitches = [340, 300, 270, 235];
    pitches.forEach((p, i) => {
      this._tone(p, p * 0.85, 0.09, 'sawtooth', 0.04, i * 0.1);
      this._tone(p * 1.4, p * 1.1, 0.08, 'triangle', 0.035, i * 0.1 + 0.02);
    });
  }

  iceSlip() {
    this._tone(900, 320, 0.22, 'sine', 0.09);
    this._tone(420, 1180, 0.18, 'triangle', 0.07, 0.12);
  }

  ornamentBump() {
    this._tone(180, 75, 0.18, 'triangle', 0.16);
    this._tone(520, 280, 0.12, 'sine', 0.07);
  }

  victory() {
    const melody = [
      [523.25, 0.0, 0.16],
      [659.25, 0.14, 0.16],
      [783.99, 0.28, 0.16],
      [1046.5, 0.44, 0.32],
      [783.99, 0.68, 0.16],
      [1046.5, 0.84, 0.5],
    ];
    melody.forEach(([f, d, dur]) => {
      this._tone(f, f, dur, 'triangle', 0.13, d);
      this._tone(f * 2, f * 2, dur * 0.9, 'sine', 0.05, d);
    });
  }

  gameOver() {
    const notes = [
      [392, 0.0, 0.22],
      [349.23, 0.2, 0.22],
      [329.63, 0.4, 0.24],
      [261.63, 0.64, 0.48],
    ];
    notes.forEach(([f, d, dur]) => {
      this._tone(f, f * 0.97, dur, 'triangle', 0.11, d);
    });
  }
}

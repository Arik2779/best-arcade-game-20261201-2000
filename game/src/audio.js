// Synthesised sound effects for VOID HARVEST (WebAudio, no audio files).
// Every effect is built from oscillators and filtered noise at call time, so
// the game ships zero sound assets and makes zero network requests.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.enabled = true;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) { this.enabled = false; return; }
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.enabled = false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freqFrom, freqTo, duration, type, volume, delay = 0) {
    if (!this.enabled || this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noise(duration, volume, filterFreq, delay = 0) {
    if (!this.enabled || this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }

  laser() { this.tone(920, 180, 0.12, 'square', 0.16); }
  enemyLaser() { this.tone(420, 140, 0.16, 'sawtooth', 0.08); }
  explosion(big = false) {
    this.noise(big ? 0.5 : 0.28, big ? 0.5 : 0.3, big ? 900 : 1400);
    this.tone(big ? 160 : 220, 40, big ? 0.45 : 0.25, 'triangle', 0.3);
  }
  pickup(comboStep = 0) {
    const base = 520 + Math.min(comboStep, 12) * 40;
    this.tone(base, base * 1.6, 0.09, 'sine', 0.22);
    this.tone(base * 2, base * 2.4, 0.07, 'sine', 0.1, 0.05);
  }
  hit() { this.noise(0.18, 0.4, 700); this.tone(140, 50, 0.25, 'sawtooth', 0.3); }
  powerup() {
    this.tone(440, 440, 0.08, 'sine', 0.2);
    this.tone(660, 660, 0.08, 'sine', 0.2, 0.08);
    this.tone(880, 880, 0.14, 'sine', 0.22, 0.16);
  }
  waveStart() {
    this.tone(330, 330, 0.1, 'triangle', 0.2);
    this.tone(495, 495, 0.1, 'triangle', 0.2, 0.1);
    this.tone(660, 660, 0.18, 'triangle', 0.22, 0.2);
  }
  gameOver() {
    this.tone(392, 392, 0.22, 'triangle', 0.25);
    this.tone(311, 311, 0.22, 'triangle', 0.25, 0.22);
    this.tone(233, 180, 0.5, 'triangle', 0.25, 0.44);
  }
}

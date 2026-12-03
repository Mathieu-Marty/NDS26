import { settings, onSetting } from './settings.js';

// Musique 100 % procédurale (Web Audio) : un step-sequencer par salle, zéro fichier.
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = { Am: [57, 60, 64], F: [53, 57, 60], C: [48, 52, 55], G: [55, 59, 62], Dm: [50, 53, 57], Bb: [46, 50, 53], Em: [52, 55, 59], Fm: [53, 56, 60] };

const STYLES = {
  hall: { bpm: 76, steps: 16, play(a, s, t, bar) {
    const ch = CHORDS[['Am', 'F', 'C', 'G'][bar % 4]];
    if (s === 0) a.pad(t, ch.map((n) => midi(n)), a.bar * 0.95, 0.05);
    if (s % 4 === 2) a.tone(t, midi(ch[(s / 4 | 0) % 3] + 12), 0.4, 'triangle', 0.05);
  } },
  frenchtouch: { bpm: 122, steps: 16, play(a, s, t, bar) {
    const ch = CHORDS[['Dm', 'Am', 'Bb', 'C'][bar % 4]];
    if (s % 4 === 0) a.kick(t, 0.5);
    if (s % 4 === 2) a.hat(t, 0.08);
    if (s % 4 === 2) a.tone(t, midi(ch[0] - 24), 0.18, 'sawtooth', 0.12, 500);
    if ([3, 6, 11, 14].includes(s)) {
      const sweep = 700 + 600 * Math.sin((bar * 16 + s) / 20);
      for (const n of ch) a.tone(t, midi(n), 0.16, 'sawtooth', 0.05, sweep);
    }
  } },
  scroll: { bpm: 140, steps: 16, play(a, s, t, bar) {
    if (s === 0 || s === 10) a.tone(t, midi(bar % 2 ? 33 : 36), a.step * 6, 'sine', 0.35, 0, 0.6);
    if (s === 0 || s === 7) a.kick(t, 0.5);
    if (s === 8) a.snare(t, 0.25);
    if (s % 2 === 0) a.hat(t, 0.05);
    if (s >= 13) { a.hat(t, 0.04); a.hat(t + a.step / 2, 0.04); }
    const bell = [72, 0, 0, 75, 0, 0, 77, 0, 75, 0, 0, 0, 70, 0, 0, 0][s];
    if (bell && bar % 2 === 0) a.tone(t, midi(bell), 0.5, 'sine', 0.05);
  } },
  optim: { bpm: 120, steps: 16, play(a, s, t) {
    if (s % 4 === 0) a.tone(t, midi(57), 0.25, 'square', 0.06, 1200);
  } },
  musette: { bpm: 170, steps: 12, play(a, s, t, bar) {
    const ch = CHORDS[['C', 'G', 'G', 'C', 'F', 'C', 'G', 'C'][bar % 8]];
    if (s === 0) a.tone(t, midi(ch[0] - 12), 0.3, 'triangle', 0.18);
    if (s === 4 || s === 8) for (const n of ch) a.tone(t, midi(n), 0.18, 'square', 0.025, 1800);
    const mel = [76, 79, 0, 77, 76, 0, 74, 72, 0, 74, 76, 0, 79, 81, 79, 77, 76, 74, 72, 0, 0, 67, 72, 76];
    if (s % 2 === 0) { const n = mel[(bar % 4) * 6 + s / 2]; if (n) a.accordion(t, midi(n), a.step * 1.8); }
  } },
  darkwave: { bpm: 118, steps: 16, play(a, s, t, bar) {
    const root = [45, 45, 41, 43][bar % 4];
    if (s % 4 === 0) a.kick(t, 0.45);
    if (s === 4 || s === 12) a.snare(t, 0.18);
    if (s % 2 === 1) a.hat(t, 0.03);
    a.tone(t, midi(root - 12 + (s % 8 === 6 ? 12 : 0)), a.step * 0.9, 'sawtooth', 0.07, 420);
    if (s === 0) a.pad(t, [midi(root + 12), midi(root + 15), midi(root + 19)], a.bar * 0.9, 0.025);
  } },
  cornell: { bpm: 60, steps: 16, play(a, s, t) {
    if (s === 0) a.pad(t, [midi(52), midi(59), midi(64)], a.bar * 0.95, 0.03);
    if (s === 8) a.tone(t, midi(76), 1.2, 'sine', 0.03);
  } },
  shop: { bpm: 90, steps: 16, play(a, s, t, bar) {
    const ch = CHORDS[['C', 'Am', 'F', 'G'][bar % 4]];
    if (s === 0 || s === 8) for (const n of ch) a.tone(t, midi(n + 12), 0.9, 'sine', 0.05);
    if (s === 0 || s === 10) a.kick(t, 0.2);
    if (s % 4 === 2) a.hat(t, 0.03);
  } },
};

class AudioEngine {
  constructor() { this.ctx = null; this.style = null; this.pending = 'hall'; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.music = this.ctx.createGain(); this.music.connect(this.master);
    this.fx = this.ctx.createGain(); this.fx.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, len);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    onSetting(() => this.applyVolumes());
    this.stepIdx = 0; this.barIdx = 0; this.next = this.ctx.currentTime + 0.1;
    this.setStyle(this.pending, true);
    setInterval(() => this.schedule(), 25);
  }

  // Bourdonnement du secteur à 50 Hz (+ harmonique), niveau selon la tension.
  setHum(level) {
    if (!this.ctx) return;
    if (!this.hum) {
      this.hum = this.ctx.createGain(); this.hum.gain.value = 0; this.hum.connect(this.master);
      for (const [f, v] of [[50, 1], [100, 0.5], [150, 0.15]]) {
        const o = this.ctx.createOscillator(); o.frequency.value = f;
        const g = this.ctx.createGain(); g.gain.value = v; o.connect(g); g.connect(this.hum); o.start();
      }
    }
    const v = settings.calm ? 0 : level * settings.sfx * 0.05;
    this.hum.gain.setTargetAtTime(v, this.ctx.currentTime, 0.5);
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(settings.mute ? 0 : 1, t, 0.05);
    this.fx.gain.setTargetAtTime(settings.sfx, t, 0.05);
    if (!this.fading) this.music.gain.setTargetAtTime(settings.music, t, 0.05);
  }

  setStyle(name, immediate = false) {
    this.pending = name;
    if (!this.ctx || (name === this.style && !immediate)) return;
    const t = this.ctx.currentTime;
    if (immediate) { this.style = name; return; }
    this.fading = true;
    this.music.gain.cancelScheduledValues(t);
    this.music.gain.setTargetAtTime(0, t, 0.25);
    setTimeout(() => {
      this.style = this.pending; this.stepIdx = 0; this.barIdx = 0;
      this.fading = false;
      this.music.gain.setTargetAtTime(settings.music, this.ctx.currentTime, 0.4);
    }, 900);
  }

  schedule() {
    const st = STYLES[this.style];
    if (!st || this.ctx.state !== 'running') return;
    this.step = 60 / (st.bpm * (this.tempo || 1)) / 4; this.bar = this.step * st.steps;
    while (this.next < this.ctx.currentTime + 0.12) {
      if (!this.fading) st.play(this, this.stepIdx, this.next, this.barIdx);
      this.next += this.step;
      if (++this.stepIdx >= st.steps) { this.stepIdx = 0; this.barIdx++; }
    }
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
  }

  env(t, peak, dur, out, attack = 0.005) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    return g;
  }

  tone(t, freq, dur, type = 'sine', vol = 0.1, cutoff = 0, glideTo = 0, out = this.music) {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(freq * glideTo, t + dur);
    let node = this.env(t, vol, dur, out);
    if (cutoff) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.connect(node); node = f; }
    o.connect(node); o.start(t); o.stop(t + dur + 0.05);
  }

  pad(t, freqs, dur, vol) {
    for (const f of freqs) for (const det of [-6, 6]) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      o.connect(lp); lp.connect(this.env(t, vol / 2, dur, this.music, dur * 0.3));
      o.start(t); o.stop(t + dur + 0.05);
    }
  }

  accordion(t, freq, dur) {
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 6;
    const depth = this.ctx.createGain(); depth.gain.value = 4; lfo.connect(depth);
    for (const det of [-8, 8]) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det;
      depth.connect(o.detune);
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.8;
      o.connect(bp); bp.connect(this.env(t, 0.07, dur, this.music, 0.03));
      o.start(t); o.stop(t + dur + 0.05);
    }
    lfo.start(t); lfo.stop(t + dur + 0.05);
  }

  noiseHit(t, dur, vol, type, freq, out = this.music) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    s.connect(f); f.connect(this.env(t, vol, dur, out, 0.002));
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  kick(t, vol) { this.tone(t, 150, 0.25, 'sine', vol, 0, 0.27); }
  snare(t, vol) { this.noiseHit(t, 0.18, vol, 'highpass', 1200); this.tone(t, 190, 0.1, 'triangle', vol / 2); }
  hat(t, vol) { this.noiseHit(t, 0.04, vol, 'highpass', 7000); }

  sfx(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, o = this.fx;
    const T = (f, d, type, v, g) => this.tone(t, f, d, type, v, 0, g, o);
    switch (name) {
      case 'step': this.noiseHit(t, 0.06, 0.08, 'lowpass', 600, o); break;
      case 'jump': T(300, 0.15, 'square', 0.06, 2); break;
      case 'wizz': for (let i = 0; i < 6; i++) this.tone(t + i * 0.06, i % 2 ? 900 : 600, 0.06, 'square', 0.08, 0, 0, o); break;
      case 'fragment': [0, 4, 7, 12, 16].forEach((n, i) => this.tone(t + i * 0.08, midi(72 + n), 0.5, 'sine', 0.15, 0, 0, o)); break;
      case 'door': this.noiseHit(t, 1.2, 0.2, 'lowpass', 300, o); T(80, 1.2, 'sawtooth', 0.08, 0.5); break;
      case 'ding': T(1320, 0.8, 'sine', 0.15); break;
      case 'glitch': for (let i = 0; i < 8; i++) this.tone(t + i * 0.04, 200 + Math.random() * 1500, 0.04, 'square', 0.06, 0, 0, o); break;
      case 'rage': T(220, 0.6, 'sawtooth', 0.12, 0.4); this.noiseHit(t, 0.4, 0.08, 'bandpass', 800, o); break;
      case 'pq': for (let i = 0; i < 6; i++) this.noiseHit(t + i * 0.09, 0.08, 0.15, 'lowpass', 900, o); break;
      case 'click': T(800, 0.05, 'square', 0.05); break;
      case 'win': [0, 4, 7, 12].forEach((n, i) => this.tone(t + i * 0.15, midi(67 + n), 0.6, 'triangle', 0.15, 0, 0, o)); break;
      case 'minitel': this.tone(t, 1300, 0.5, 'sine', 0.08, 0, 0, o); this.tone(t + 0.5, 2100, 0.6, 'sine', 0.08, 0, 0, o); break;
      case 'modem': for (let i = 0; i < 10; i++) this.tone(t + i * 0.09, [1200, 2400, 980, 1650][i % 4], 0.09, 'square', 0.04, 0, 0, o); this.noiseHit(t + 0.9, 0.6, 0.06, 'bandpass', 1800, o); break;
      case 'laser': T(1400, 0.12, 'square', 0.05, 0.3); break;
      case 'tube': for (let i = 0; i < 8; i++) this.tone(t + i * 0.5, midi(57), 0.25, 'square', 0.06, 1200, 0, o); break;
      case 'hit': T(160, 0.2, 'sawtooth', 0.1, 0.5); break;
      case 'bonus': T(880, 0.15, 'triangle', 0.1, 2); break;
      default: break;
    }
  }
}

export const audio = new AudioEngine();

// Coupe la musique (effet « Silence total » du Lasergame) sans toucher aux réglages.
audio.setMusicMute = function setMusicMute(on) {
  if (!this.ctx || this.fading || this.silenced === on) return;
  this.silenced = on;
  this.music.gain.setTargetAtTime(on ? 0 : settings.music, this.ctx.currentTime, 0.1);
};

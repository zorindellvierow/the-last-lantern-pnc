// All sound in The Last Lantern is synthesised with WebAudio — no audio
// files, no network. Four little instruments: a click, a pour, a match
// strike and a win chime.

export function makeSoundBus() {
  const bus = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
  };
  return bus;
}

function tone(bus, freq, dur, type, gain, when = 0, slideTo = null) {
  if (!bus.ctx || bus.muted) return;
  const t0 = bus.ctx.currentTime + when;
  const osc = bus.ctx.createOscillator();
  const amp = bus.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(bus.ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(bus, dur, gain, filterFreq, when = 0) {
  if (!bus.ctx || bus.muted) return;
  const t0 = bus.ctx.currentTime + when;
  const len = Math.max(1, Math.floor(bus.ctx.sampleRate * dur));
  const buf = bus.ctx.createBuffer(1, len, bus.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = bus.ctx.createBufferSource();
  src.buffer = buf;
  const filt = bus.ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = filterFreq;
  const amp = bus.ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filt).connect(amp).connect(bus.ctx.destination);
  src.start(t0);
}

export const sfx = {
  click(bus) {
    bus.ensure();
    tone(bus, 660, 0.07, 'triangle', 0.12);
  },
  take(bus) {
    bus.ensure();
    tone(bus, 520, 0.08, 'triangle', 0.12);
    tone(bus, 780, 0.1, 'triangle', 0.1, 0.07);
  },
  pour(bus) {
    bus.ensure();
    noiseBurst(bus, 0.7, 0.16, 900);
    tone(bus, 300, 0.5, 'sine', 0.05, 0.05, 170);
  },
  strike(bus) {
    bus.ensure();
    noiseBurst(bus, 0.16, 0.28, 5200);
    tone(bus, 1900, 0.09, 'square', 0.05, 0.02, 900);
  },
  win(bus) {
    bus.ensure();
    [523, 659, 784, 1047].forEach((f, i) => tone(bus, f, 0.5, 'sine', 0.14, i * 0.14));
  },
  denied(bus) {
    bus.ensure();
    tone(bus, 220, 0.12, 'sawtooth', 0.05, 0, 160);
  },
};

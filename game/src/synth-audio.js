// Every sound is synthesized at run time with the Web Audio API: no audio
// files, no downloads. The context is created on the player's first click,
// which is what browsers require.

export class SynthAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
      this.noise = this.makeNoiseBuffer();
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  makeNoiseBuffer() {
    const length = this.context.sampleRate * 1.2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.4;
    }
    return buffer;
  }

  get now() {
    return this.context ? this.context.currentTime : 0;
  }

  tone(frequency, duration, { type = 'sine', gain = 0.2, slideTo = null, delay = 0, attack = 0.005 } = {}) {
    if (!this.context) return;
    const start = this.now + delay;
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  burst(duration, { gain = 0.25, filter = 900, q = 0.9, delay = 0, sweepTo = null } = {}) {
    if (!this.context || !this.noise) return;
    const start = this.now + delay;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const band = this.context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(filter, start);
    if (sweepTo !== null) band.frequency.exponentialRampToValueAtTime(Math.max(60, sweepTo), start + duration);
    band.Q.value = q;
    const amp = this.context.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(band).connect(amp).connect(this.master);
    source.start(start);
    source.stop(start + duration + 0.03);
  }

  breakBlock(blockId) {
    this.unlock();
    const pitch = 620 + (blockId % 5) * 90;
    this.burst(0.16, { gain: 0.3, filter: pitch, q: 0.7, sweepTo: pitch * 0.45 });
    this.tone(150 - (blockId % 3) * 18, 0.1, { type: 'triangle', gain: 0.16 });
  }

  placeBlock(blockId) {
    this.unlock();
    this.tone(260 + (blockId % 4) * 45, 0.09, { type: 'triangle', gain: 0.18, slideTo: 180 });
    this.burst(0.06, { gain: 0.1, filter: 2400, q: 0.5 });
  }

  collectShard() {
    this.unlock();
    for (let i = 0; i < 4; i += 1) {
      this.tone(880 * Math.pow(1.25, i), 0.34, { type: 'sine', gain: 0.16, delay: i * 0.075 });
      this.tone(1320 * Math.pow(1.25, i), 0.22, { type: 'sine', gain: 0.06, delay: i * 0.075 });
    }
  }

  flipGravity() {
    this.unlock();
    this.burst(0.55, { gain: 0.24, filter: 260, q: 1.4, sweepTo: 2400 });
    this.tone(120, 0.5, { type: 'sine', gain: 0.2, slideTo: 420 });
    this.tone(600, 0.4, { type: 'sine', gain: 0.07, slideTo: 190, delay: 0.12 });
  }

  hurt() {
    this.unlock();
    this.tone(240, 0.32, { type: 'sawtooth', gain: 0.16, slideTo: 70 });
    this.burst(0.24, { gain: 0.18, filter: 400, q: 0.8, sweepTo: 120 });
  }

  win() {
    this.unlock();
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((frequency, i) => {
      this.tone(frequency, 0.7, { type: 'triangle', gain: 0.15, delay: i * 0.13 });
      this.tone(frequency * 2, 0.4, { type: 'sine', gain: 0.05, delay: i * 0.13 });
    });
  }

  lose() {
    this.unlock();
    [392, 329.63, 261.63, 196].forEach((frequency, i) => {
      this.tone(frequency, 0.5, { type: 'triangle', gain: 0.15, delay: i * 0.18 });
    });
  }

  click() {
    this.unlock();
    this.tone(660, 0.07, { type: 'square', gain: 0.08 });
  }
}

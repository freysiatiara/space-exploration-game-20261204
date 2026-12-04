// Synthesised sound: no audio files, everything is built with WebAudio.
// Thrust hum, scan ping, discovery chime, win and lose stingers.
export function createAudio() {
  const engine = {
    ctx: null, muted: false, thrustGain: null, thrustOsc: null,
    /** Create the context on the first user gesture; safe to call often. */
    ensure() {
      if (engine.ctx) {
        if (engine.ctx.state === 'suspended') engine.ctx.resume();
        return;
      }
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        engine.ctx = new Ctx();
        const noise = engine.ctx.createBuffer(1, engine.ctx.sampleRate, engine.ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
        const source = engine.ctx.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        const filter = engine.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        engine.thrustGain = engine.ctx.createGain();
        engine.thrustGain.gain.value = 0;
        source.connect(filter).connect(engine.thrustGain).connect(engine.ctx.destination);
        source.start();
        engine.thrustOsc = engine.ctx.createOscillator();
        engine.thrustOsc.type = 'sawtooth';
        engine.thrustOsc.frequency.value = 52;
        const oscGain = engine.ctx.createGain();
        oscGain.gain.value = 0;
        engine.thrustOsc.connect(oscGain).connect(engine.thrustGain);
        engine.thrustOsc.start();
        engine.thrustOscGain = oscGain;
      } catch {
        engine.ctx = null;
      }
    },
    /** Thrust hum follows the throttle: 0 silent, 1 full burn. */
    setThrust(level) {
      if (!engine.ctx || !engine.thrustGain) return;
      const target = engine.muted ? 0 : level * 0.05;
      engine.thrustGain.gain.setTargetAtTime(target, engine.ctx.currentTime, 0.08);
      if (engine.thrustOscGain) {
        engine.thrustOscGain.gain.setTargetAtTime(engine.muted ? 0 : level * 0.4, engine.ctx.currentTime, 0.08);
      }
    },
    /** A short tone. `when` is seconds from now. */
    tone(freq, dur, type, vol, when) {
      if (!engine.ctx || engine.muted) return;
      const t0 = engine.ctx.currentTime + (when || 0);
      const osc = engine.ctx.createOscillator();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const gain = engine.ctx.createGain();
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(engine.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },
    ping() { engine.tone(880, 0.5, 'sine', 0.1); engine.tone(1320, 0.4, 'sine', 0.06, 0.08); },
    discovery() {
      engine.tone(523, 0.35, 'triangle', 0.14);
      engine.tone(659, 0.35, 'triangle', 0.14, 0.1);
      engine.tone(784, 0.5, 'triangle', 0.14, 0.2);
      engine.tone(1047, 0.7, 'sine', 0.1, 0.3);
    },
    click() { engine.tone(660, 0.08, 'square', 0.05); },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => engine.tone(f, 0.6, 'triangle', 0.13, i * 0.13));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => engine.tone(f, 0.55, 'sawtooth', 0.07, i * 0.16));
    },
  };
  return engine;
}

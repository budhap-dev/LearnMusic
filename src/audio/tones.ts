// Sounds made from arithmetic, so there are no recordings to download or license.
// Each function returns samples between -1 and 1.

/** Deterministic noise, so a note sounds the same every time. */
function noise(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 31 - 1;
  };
}

function normalise(samples: Float32Array, peak = 0.9): Float32Array {
  const loudest = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
  return loudest === 0 ? samples : samples.map((sample) => (sample * peak) / loudest);
}

/** A plucked string: a burst of noise going round a loop that slowly softens it (Karplus-Strong). */
export function pluckedString(frequency: number, sampleRate: number, seconds = 3): Float32Array {
  const out = new Float32Array(Math.floor(seconds * sampleRate));
  const random = noise(Math.round(frequency * 100));

  // The averaging filter adds half a sample of delay. An all-pass filter makes up
  // the rest of the fraction, which keeps high notes in tune.
  const loop = sampleRate / frequency - 0.5;
  const whole = Math.floor(loop - 0.2);
  const fraction = loop - whole;
  const tune = (1 - fraction) / (1 + fraction);
  // Lower strings ring for longer.
  const loss = 0.001 ** (1 / (frequency * (frequency < 200 ? 4.5 : 3.2)));

  const line = new Float32Array(whole);
  let previous = 0;
  for (let i = 0; i < whole; i++) {
    previous = 0.45 * previous + 0.55 * random();
    line[i] = previous;
  }
  // Plucking near the bridge removes some harmonics and sounds more like a guitar.
  const pluck = Math.max(1, Math.floor(whole * 0.18));
  const excitation = line.map((sample, i) => sample - (line[(i + whole - pluck) % whole] ?? 0));
  const mean = excitation.reduce((sum, sample) => sum + sample, 0) / whole;
  line.set(excitation.map((sample) => sample - mean));

  let last = 0;
  let passIn = 0;
  let passOut = 0;
  for (let i = 0; i < out.length; i++) {
    const at = i % whole;
    const sample = line[at] ?? 0;
    out[i] = sample;
    const averaged = loss * 0.5 * (sample + last);
    last = sample;
    passOut = tune * averaged + passIn - tune * passOut;
    passIn = averaged;
    line[at] = passOut;
  }
  return normalise(out);
}

/** A string touched by a resting finger: the same pluck, stopped almost at once. */
export function mutedString(frequency: number, sampleRate: number): Float32Array {
  const ring = pluckedString(frequency, sampleRate, 0.18);
  return normalise(ring.map((sample, i) => sample * Math.exp((-38 * i) / sampleRate)));
}

/** A struck piano string: overtones that fade at different speeds. */
export function pianoNote(frequency: number, sampleRate: number, seconds = 3): Float32Array {
  const out = new Float32Array(Math.floor(seconds * sampleRate));
  const brightness = frequency < 200 ? 0.75 : 0.55;
  for (let n = 1; n <= 9; n++) {
    // Real strings are slightly stiff, which stretches the overtones.
    const partial = frequency * n * Math.sqrt(1 + 0.0003 * n * n);
    if (partial > sampleRate / 2.5) break;
    const level = brightness ** (n - 1) / n ** 0.4;
    const decay = (0.9 + frequency / 600) * (1 + 0.45 * (n - 1));
    const step = (2 * Math.PI * partial) / sampleRate;
    for (let i = 0; i < out.length; i++) {
      const t = i / sampleRate;
      out[i]! += level * Math.exp(-decay * t) * Math.sin(step * i);
    }
  }
  const attack = Math.floor(0.004 * sampleRate);
  for (let i = 0; i < attack; i++) out[i]! *= i / attack;
  return normalise(out);
}

/** A metronome click. The first beat of a bar is higher. */
export function click(sampleRate: number, strong: boolean): Float32Array {
  const frequency = strong ? 1760 : 1175;
  return new Float32Array(Math.floor(0.05 * sampleRate)).map((_, i) => {
    const t = i / sampleRate;
    return 0.8 * Math.exp(-90 * t) * Math.sin(2 * Math.PI * frequency * t);
  });
}

/** A bass drum: a low tone that falls quickly. */
export function kick(sampleRate: number): Float32Array {
  const out = new Float32Array(Math.floor(0.3 * sampleRate));
  let turn = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sampleRate;
    turn += (2 * Math.PI * (48 + 95 * Math.exp(-32 * t))) / sampleRate;
    out[i] = Math.exp(-14 * t) * Math.sin(turn);
  }
  return normalise(out);
}

/** A snare drum: a short low tone under a burst of noise. */
export function snare(sampleRate: number): Float32Array {
  const random = noise(7);
  return normalise(
    new Float32Array(Math.floor(0.2 * sampleRate)).map((_, i) => {
      const t = i / sampleRate;
      return 0.6 * Math.exp(-24 * t) * random() + 0.5 * Math.exp(-30 * t) * Math.sin(2 * Math.PI * 185 * t);
    }),
  );
}

/** A closed cymbal: a very short hiss, with the low part of the noise removed. */
export function hat(sampleRate: number): Float32Array {
  const random = noise(11);
  let last = 0;
  return normalise(
    new Float32Array(Math.floor(0.06 * sampleRate)).map((_, i) => {
      const sample = random();
      const high = sample - last;
      last = sample;
      return high * Math.exp((-75 * i) / sampleRate);
    }),
  );
}

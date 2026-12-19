import { openStrings } from './guitar.ts';
import { frequency } from './notes.ts';

/** The lowest and highest notes to look for, in hertz. Wide enough for a badly tuned guitar. */
const LOWEST = 55;
const HIGHEST = 1000;
/** How much one cycle must look like the next, from 0 to 1. Noise and chords score lower. */
const CLEAR = 0.9;
/** Quieter than this is the room, not a string. */
const SILENCE = 0.001;

/**
 * The frequency of a single note, or null if there is not a clear one.
 * This is the McLeod pitch method: compare the sound with a later copy of itself, and
 * take the first delay where the two match almost as well as they ever do.
 */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  const longest = Math.ceil(sampleRate / LOWEST);
  const shortest = Math.floor(sampleRate / HIGHEST);
  const window = samples.length - longest - 1;
  if (window < longest) throw new Error(`${samples.length} samples are too few to find a low note`);

  let energy = 0;
  for (const sample of samples) energy += sample * sample;
  if (Math.sqrt(energy / samples.length) < SILENCE) return null;

  // 1 where the copy matches perfectly, 0 for no match, below 0 for opposite.
  const match = new Float32Array(longest + 2);
  for (let delay = 0; delay < match.length; delay++) {
    let same = 0;
    let total = 0;
    for (let i = 0; i < window; i++) {
      const a = samples[i]!;
      const b = samples[i + delay]!;
      same += a * b;
      total += a * a + b * b;
    }
    match[delay] = total > 0 ? (2 * same) / total : 0;
  }

  // The best delay in each stretch above zero, after the first one, which is the start.
  const peaks: number[] = [];
  let delay = 1;
  while (delay < longest && match[delay]! > 0) delay++;
  let best = 0;
  for (; delay <= longest; delay++) {
    if (match[delay]! <= 0) {
      if (best) peaks.push(best);
      best = 0;
    } else if (delay >= shortest && match[delay]! > match[delay - 1]! && match[delay]! >= match[delay + 1]!) {
      if (!best || match[delay]! > match[best]!) best = delay;
    }
  }
  if (best) peaks.push(best);

  const highest = Math.max(0, ...peaks.map((peak) => match[peak]!));
  if (highest < CLEAR) return null;
  const peak = peaks.find((at) => match[at]! >= highest * 0.93)!;

  // The true peak is between samples. Fit a curve through the three nearest points.
  const [a, b, c] = [match[peak - 1]!, match[peak]!, match[peak + 1]!];
  const bend = a - 2 * b + c;
  return sampleRate / (peak + (bend === 0 ? 0 : (a - c) / (2 * bend)));
}

/** How far apart two frequencies are. 100 cents is one fret. Positive is too high. */
export const centsFrom = (heard: number, target: number) => 1200 * Math.log2(heard / target);

/** The open string nearest to a frequency, counted 6 to 1. */
export function nearestString(heard: number): number {
  const distances = openStrings.map((note) => Math.abs(centsFrom(heard, frequency(note))));
  return 6 - distances.indexOf(Math.min(...distances));
}

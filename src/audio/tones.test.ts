import { describe, expect, it } from 'vitest';
import { frequency } from '../music/notes.ts';
import { click, hat, kick, mutedString, pianoNote, pluckedString, snare } from './tones.ts';

const RATE = 44100;

/** Finds the pitch by seeing which shift makes the wave line up with itself. */
function pitchOf(samples: Float32Array, expected: number): number {
  const start = Math.floor(RATE * 0.15);
  const size = 6000;
  const score = (lag: number) => {
    let sum = 0;
    for (let i = start; i < start + size; i++) sum += samples[i]! * samples[i + lag]!;
    return sum;
  };
  // Look at many periods at once, for accuracy.
  const periods = 8;
  const centre = Math.round((periods * RATE) / expected);
  let best = centre;
  for (let lag = centre - 12; lag <= centre + 12; lag++) if (score(lag) > score(best)) best = lag;
  const [a, b, c] = [score(best - 1), score(best), score(best + 1)];
  return (periods * RATE) / (best + (a - c) / (2 * (a - 2 * b + c)));
}

const cents = (a: number, b: number) => Math.abs(1200 * Math.log2(a / b));

describe('pluckedString', () => {
  // Students tune by these, so they have to be right.
  it.each(['E2', 'A2', 'D3', 'G3', 'B3', 'E4', 'G4'])('is in tune at %s', (note) => {
    const target = frequency(note);
    expect(cents(pitchOf(pluckedString(target, RATE, 1), target), target)).toBeLessThan(4);
  });

  it('fades away', () => {
    const samples = pluckedString(196, RATE, 3);
    const peak = (from: number) =>
      Math.max(...samples.slice(from * RATE, (from + 0.1) * RATE).map(Math.abs));
    expect(peak(2.8)).toBeLessThan(peak(0) / 5);
  });
});

describe('pianoNote', () => {
  it.each(['C3', 'C4', 'G4', 'E5'])('is in tune at %s', (note) => {
    const target = frequency(note);
    expect(cents(pitchOf(pianoNote(target, RATE, 1), target), target)).toBeLessThan(5);
  });
});

it('a muted string stops almost at once', () => {
  const samples = mutedString(196, RATE);
  const peak = (from: number) => Math.max(...samples.slice(from * RATE, (from + 0.02) * RATE).map(Math.abs));
  expect(peak(0.1)).toBeLessThan(peak(0) / 10);
});

it.each([
  ['kick', kick],
  ['snare', snare],
  ['hat', hat],
])('the %s is heard at once and has faded by the end', (_, drum) => {
  const samples = drum(RATE);
  const peak = (part: Float32Array) => Math.max(...part.map(Math.abs));
  expect(peak(samples.slice(0, RATE * 0.02))).toBeGreaterThan(0.5);
  expect(peak(samples.slice(-RATE * 0.005))).toBeLessThan(0.05);
});

it('never goes past full volume', () => {
  for (const samples of [pluckedString(82, RATE, 1), mutedString(82, RATE), pianoNote(262, RATE, 1), click(RATE, true), kick(RATE), snare(RATE), hat(RATE)]) {
    expect(Math.max(...samples.map(Math.abs))).toBeLessThanOrEqual(1);
  }
});
